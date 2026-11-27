import random
from fastapi import APIRouter, Depends, status, Query, Body
from typing import List, Optional, Dict, Any
from backend.app.schemas.learntrack import (
    JourneyCreate, JourneyUpdate, DailyLogCreate, DailyLogUpdate,
    ShortNoteCreate, ShortNoteUpdate, CodeSnippetCreate, CodeSnippetUpdate,
    AttachmentCreate, SwapLogsRequest
)
from backend.app.database.dependencies import get_db, get_admin_db
from backend.app.core.security import require_admin
from backend.app.core.exceptions import AppException, NotFoundException

router = APIRouter(prefix="/lt", tags=["LearnTrack Module"])

# Helper to refresh days count on journey
async def refresh_journey_days_count(admin_db, journey_id: str):
    try:
        count_res = admin_db.table("lt_daily_logs").select("id", count="exact").eq("journey_id", journey_id).execute()
        count = count_res.count if hasattr(count_res, "count") and count_res.count is not None else len(count_res.data or [])
        admin_db.table("lt_journeys").update({"days_logged": count}).eq("id", journey_id).execute()
    except Exception as e:
        pass

# --- JOURNEYS ---
@router.get("/journeys")
async def list_journeys(db=Depends(get_db)):
    """Fetch all learning journeys ordered by creation date."""
    try:
        res = db.table("lt_journeys").select("*").order("created_at", desc=True).execute()
        return {"success": True, "data": res.data or []}
    except Exception as e:
        return {"success": True, "data": []}

@router.get("/journeys/summary")
async def get_journeys_summary(db=Depends(get_db)):
    """Get journeys summary dictionary mapped by lowercase name."""
    try:
        res = db.table("lt_journeys").select("id, name, days_logged").execute()
        summary_map = {}
        for j in (res.data or []):
            if j.get("name"):
                summary_map[j["name"].strip().lower()] = j
        return {"success": True, "data": summary_map}
    except Exception as e:
        return {"success": True, "data": {}}

@router.get("/journeys/{journey_id}")
async def get_journey(journey_id: str, db=Depends(get_db)):
    """Fetch single journey by ID."""
    try:
        res = db.table("lt_journeys").select("*").eq("id", journey_id).single().execute()
        return {"success": True, "data": res.data}
    except Exception as e:
        raise NotFoundException("Journey not found")

@router.post("/journeys", status_code=status.HTTP_201_CREATED)
async def create_journey(
    payload: JourneyCreate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Create a new learning journey or find existing by name."""
    clean_name = payload.name.strip()
    try:
        # Check existing
        all_j = admin_db.table("lt_journeys").select("*").execute()
        existing = next(
            (j for j in (all_j.data or []) if (j.get("name") or "").strip().lower() == clean_name.lower()),
            None
        )
        if existing:
            return {"success": True, "data": existing}

        record = {
            "name": clean_name,
            "description": payload.description.strip() if payload.description else None,
            "days_logged": 0
        }
        res = admin_db.table("lt_journeys").insert([record]).execute()
        return {"success": True, "data": res.data[0] if res.data else record}
    except Exception as e:
        raise AppException(message=f"Failed to create journey: {str(e)}")

@router.put("/journeys/{journey_id}")
async def update_journey(
    journey_id: str,
    payload: JourneyUpdate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Update journey details."""
    updates = {}
    if payload.name is not None:
        updates["name"] = payload.name.strip()
    if payload.description is not None:
        updates["description"] = payload.description.strip() if payload.description else None

    try:
        res = admin_db.table("lt_journeys").update(updates).eq("id", journey_id).execute()
        return {"success": True, "data": res.data[0] if res.data else updates}
    except Exception as e:
        raise AppException(message=f"Failed to update journey: {str(e)}")

@router.delete("/journeys/{journey_id}")
async def delete_journey(
    journey_id: str,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Delete a journey and all its logs."""
    try:
        admin_db.table("lt_journeys").delete().eq("id", journey_id).execute()
        return {"success": True, "message": "Journey deleted"}
    except Exception as e:
        raise AppException(message=f"Failed to delete journey: {str(e)}")

@router.post("/journeys/{journey_id}/reset-revision")
async def reset_journey_revision(
    journey_id: str,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Reset all short notes in a journey to is_revised = false."""
    try:
        logs_res = admin_db.table("lt_daily_logs").select("id").eq("journey_id", journey_id).execute()
        log_ids = [l["id"] for l in (logs_res.data or [])]
        if log_ids:
            admin_db.table("lt_short_notes").update({"is_revised": False}).in_("log_id", log_ids).execute()
        return {"success": True, "message": "Journey revision reset successfully"}
    except Exception as e:
        raise AppException(message=f"Failed to reset journey revision: {str(e)}")

# --- DAILY LOGS ---
@router.get("/logs")
async def list_daily_logs(journey_id: str = Query(...), db=Depends(get_db)):
    """Fetch daily logs for a journey with short notes, code snippets, and attachments."""
    try:
        res = db.table("lt_daily_logs")\
            .select("*, lt_short_notes(*), lt_code_snippets(*), lt_attachments(*)")\
            .eq("journey_id", journey_id)\
            .order("day_number", desc=False)\
            .order("created_at", desc=False)\
            .execute()

        logs = res.data or []
        for log in logs:
            if "lt_short_notes" in log and log["lt_short_notes"]:
                log["lt_short_notes"].sort(key=lambda n: n.get("order_index", 0) or 0)
        return {"success": True, "data": logs}
    except Exception as e:
        return {"success": True, "data": []}

@router.post("/logs", status_code=status.HTTP_201_CREATED)
async def create_daily_log(
    payload: DailyLogCreate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Create a new daily log and refresh days_logged counter."""
    record = {
        "journey_id": payload.journey_id,
        "day_number": int(payload.day_number),
        "title": payload.title.strip() if payload.title else f"Day {payload.day_number}",
        "description": payload.description.strip() if payload.description else None,
        "log_date": str(payload.log_date) if payload.log_date else None,
        "code_snippets_enabled": bool(payload.code_snippets_enabled)
    }
    try:
        res = admin_db.table("lt_daily_logs").insert([record]).execute()
        created = res.data[0] if res.data else record
        await refresh_journey_days_count(admin_db, payload.journey_id)
        return {"success": True, "data": created}
    except Exception as e:
        raise AppException(message=f"Failed to create daily log: {str(e)}")

@router.put("/logs/{log_id}")
async def update_daily_log(
    log_id: str,
    payload: DailyLogUpdate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Update daily log."""
    updates = {}
    if payload.day_number is not None:
        updates["day_number"] = int(payload.day_number)
    if payload.title is not None:
        updates["title"] = payload.title.strip()
    if payload.description is not None:
        updates["description"] = payload.description.strip() if payload.description else None
    if payload.log_date is not None:
        updates["log_date"] = str(payload.log_date)
    if payload.code_snippets_enabled is not None:
        updates["code_snippets_enabled"] = bool(payload.code_snippets_enabled)

    try:
        res = admin_db.table("lt_daily_logs").update(updates).eq("id", log_id).execute()
        return {"success": True, "data": res.data[0] if res.data else updates}
    except Exception as e:
        raise AppException(message=f"Failed to update daily log: {str(e)}")

@router.delete("/logs/{log_id}")
async def delete_daily_log(
    log_id: str,
    journey_id: Optional[str] = Query(None),
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Delete daily log and update journey count."""
    try:
        admin_db.table("lt_daily_logs").delete().eq("id", log_id).execute()
        if journey_id:
            await refresh_journey_days_count(admin_db, journey_id)
        return {"success": True, "message": "Log deleted"}
    except Exception as e:
        raise AppException(message=f"Failed to delete log: {str(e)}")

@router.post("/logs/swap")
async def swap_daily_logs(
    payload: SwapLogsRequest,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Swap two daily logs day numbers safely using a temporary integer."""
    try:
        log_a = admin_db.table("lt_daily_logs").select("*").eq("id", payload.log_a_id).single().execute().data
        log_b = admin_db.table("lt_daily_logs").select("*").eq("id", payload.log_b_id).single().execute().data

        day_a = log_a["day_number"]
        day_b = log_b["day_number"]
        temp_day = 90000 + random.randint(100, 9999)

        admin_db.table("lt_daily_logs").update({"day_number": temp_day}).eq("id", log_a["id"]).execute()
        admin_db.table("lt_daily_logs").update({"day_number": day_a}).eq("id", log_b["id"]).execute()
        admin_db.table("lt_daily_logs").update({"day_number": day_b}).eq("id", log_a["id"]).execute()

        return {"success": True, "message": "Days swapped successfully"}
    except Exception as e:
        raise AppException(message=f"Failed to swap daily logs: {str(e)}")

@router.post("/logs/{log_id}/reset-revision")
async def reset_day_revision(
    log_id: str,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Reset all short notes for a single day to is_revised = false."""
    try:
        admin_db.table("lt_short_notes").update({"is_revised": False}).eq("log_id", log_id).execute()
        return {"success": True, "message": "Day revision reset successfully"}
    except Exception as e:
        raise AppException(message=f"Failed to reset day revision: {str(e)}")

# --- SHORT NOTES ---
@router.post("/short-notes", status_code=status.HTTP_201_CREATED)
async def create_short_note(
    payload: ShortNoteCreate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Add a new short revision note to a day log."""
    record = {
        "log_id": payload.log_id,
        "content": payload.content.strip(),
        "is_revised": bool(payload.is_revised),
        "order_index": payload.order_index or 0
    }
    try:
        res = admin_db.table("lt_short_notes").insert([record]).execute()
        return {"success": True, "data": res.data[0] if res.data else record}
    except Exception as e:
        raise AppException(message=f"Failed to create short note: {str(e)}")

@router.put("/short-notes/{note_id}")
async def update_short_note(
    note_id: str,
    payload: ShortNoteUpdate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Update content or revised state for a note."""
    updates = {}
    if payload.content is not None:
        updates["content"] = payload.content.strip()
    if payload.is_revised is not None:
        updates["is_revised"] = bool(payload.is_revised)
    if payload.order_index is not None:
        updates["order_index"] = payload.order_index

    try:
        res = admin_db.table("lt_short_notes").update(updates).eq("id", note_id).execute()
        return {"success": True, "data": res.data[0] if res.data else updates}
    except Exception as e:
        raise AppException(message=f"Failed to update short note: {str(e)}")

@router.delete("/short-notes/{note_id}")
async def delete_short_note(
    note_id: str,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Delete a short note."""
    try:
        admin_db.table("lt_short_notes").delete().eq("id", note_id).execute()
        return {"success": True, "message": "Note deleted"}
    except Exception as e:
        raise AppException(message=f"Failed to delete short note: {str(e)}")

@router.put("/short-notes/reorder")
async def reorder_short_notes(
    notes: List[Dict[str, Any]] = Body(...),
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Batch reorder short notes by updating order_index."""
    try:
        for idx, n in enumerate(notes):
            n_id = n.get("id")
            if n_id and not str(n_id).startswith("draft-"):
                admin_db.table("lt_short_notes").update({"order_index": idx}).eq("id", n_id).execute()
        return {"success": True, "message": "Short notes reordered"}
    except Exception as e:
        raise AppException(message=f"Failed to reorder notes: {str(e)}")

# --- CODE SNIPPETS ---
@router.post("/code-snippets", status_code=status.HTTP_201_CREATED)
async def create_code_snippet(
    payload: CodeSnippetCreate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Create a code snippet for a log."""
    record = {
        "log_id": payload.log_id,
        "title": payload.title.strip() if payload.title else "untitled",
        "language": payload.language or "java",
        "code": payload.code or "",
        "editor_height": payload.editor_height or 300
    }
    try:
        res = admin_db.table("lt_code_snippets").insert([record]).execute()
        return {"success": True, "data": res.data[0] if res.data else record}
    except Exception as e:
        raise AppException(message=f"Failed to create code snippet: {str(e)}")

@router.put("/code-snippets/{snippet_id}")
async def update_code_snippet(
    snippet_id: str,
    payload: CodeSnippetUpdate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Update snippet content, title, or language."""
    updates = {}
    if payload.title is not None:
        updates["title"] = payload.title.strip()
    if payload.language is not None:
        updates["language"] = payload.language
    if payload.code is not None:
        updates["code"] = payload.code
    if payload.editor_height is not None:
        updates["editor_height"] = payload.editor_height

    try:
        res = admin_db.table("lt_code_snippets").update(updates).eq("id", snippet_id).execute()
        return {"success": True, "data": res.data[0] if res.data else updates}
    except Exception as e:
        raise AppException(message=f"Failed to update code snippet: {str(e)}")

@router.delete("/code-snippets/{snippet_id}")
async def delete_code_snippet(
    snippet_id: str,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Delete a code snippet."""
    try:
        admin_db.table("lt_code_snippets").delete().eq("id", snippet_id).execute()
        return {"success": True, "message": "Code snippet deleted"}
    except Exception as e:
        raise AppException(message=f"Failed to delete code snippet: {str(e)}")

# --- ATTACHMENTS ---
@router.post("/attachments", status_code=status.HTTP_201_CREATED)
async def create_attachment(
    payload: AttachmentCreate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Attach a file, image, documentation link, or YouTube video to a day log."""
    record = {
        "log_id": payload.log_id,
        "attachment_type": payload.attachment_type,
        "file_name": payload.file_name,
        "file_url": payload.file_url,
        "link_url": payload.link_url
    }
    try:
        res = admin_db.table("lt_attachments").insert([record]).execute()
        return {"success": True, "data": res.data[0] if res.data else record}
    except Exception as e:
        raise AppException(message=f"Failed to create attachment: {str(e)}")

@router.delete("/attachments/{attachment_id}")
async def delete_attachment(
    attachment_id: str,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Delete an attachment."""
    try:
        admin_db.table("lt_attachments").delete().eq("id", attachment_id).execute()
        return {"success": True, "message": "Attachment deleted"}
    except Exception as e:
        raise AppException(message=f"Failed to delete attachment: {str(e)}")

# --- GLOBAL SEARCH ---
@router.get("/search")
async def search_learntrack(query: str = Query(""), db=Depends(get_db)):
    """Search journeys, daily logs, and short notes globally."""
    q = query.strip().lower()
    if not q:
        return {"success": True, "data": {"journeys": [], "topics": [], "notes": []}}

    try:
        journeys_res = db.table("lt_journeys").select("id, name, description, days_logged").execute()
        journeys = journeys_res.data or []
        j_map = {j["id"]: j for j in journeys}

        matching_journeys = [
            j for j in journeys
            if q in (j.get("name") or "").lower() or q in (j.get("description") or "").lower()
        ]

        logs_res = db.table("lt_daily_logs").select("id, journey_id, day_number, title, description, lt_short_notes(id, content)").execute()
        logs = logs_res.data or []

        matching_topics = []
        matching_notes = []

        for log in logs:
            journey = j_map.get(log.get("journey_id"))
            if not journey:
                continue

            title = log.get("title", "")
            desc = log.get("description", "")
            day_num = log.get("day_number", 0)

            title_match = q in title.lower()
            desc_match = q in (desc or "").lower()
            day_match = f"day {day_num}" in q or f"day-{day_num}" in q

            if title_match or desc_match or day_match:
                matching_topics.push({
                    "log": log,
                    "journey": journey,
                    "title": title,
                    "dayNumber": day_num,
                    "snippet": desc if desc_match else None,
                    "matchType": "Title" if title_match else ("Day" if day_match else "Description")
                })

            for note in (log.get("lt_short_notes") or []):
                content = note.get("content", "")
                if q in content.lower():
                    matching_notes.append({
                        "note": note,
                        "log": log,
                        "journey": journey,
                        "dayNumber": day_num,
                        "dayTitle": title,
                        "content": content
                    })

        return {
            "success": True,
            "data": {
                "journeys": matching_journeys,
                "topics": matching_topics,
                "notes": matching_notes
            }
        }
    except Exception as e:
        return {"success": True, "data": {"journeys": [], "topics": [], "notes": []}}
