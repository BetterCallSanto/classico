import re
from fastapi import APIRouter, Depends, status, Query, Body
from typing import List, Optional, Dict, Any
from pydantic import BaseModel
from backend.app.schemas.topics import TopicCreate, TopicUpdate, VideoReferenceCreate, TopicReorderRequest
from backend.app.database.dependencies import get_db, get_admin_db
from backend.app.core.security import require_admin
from backend.app.core.exceptions import AppException, NotFoundException

router = APIRouter(tags=["Topics & Video References"])

def extract_youtube_id(url: str) -> Optional[str]:
    if not url:
        return None
    match = re.search(r"(?:v=|\/)([0-9A-Za-z_-]{11}).*", url)
    return match.group(1) if match else None

class LikeToggleResponse(BaseModel):
    is_liked: bool

# --- TOPICS ---
@router.get("/topics")
async def list_topics(subject_id: Optional[str] = Query(None), db=Depends(get_db)):
    """Fetch topics with nested video_references and trainers."""
    try:
        query = db.table("topics").select("*, video_references(*, trainers(*))").order("display_order", desc=False).order("created_at", desc=False)
        if subject_id and subject_id != "all":
            query = query.eq("subject_id", subject_id)
        res = query.execute()
        return {"success": True, "data": res.data or []}
    except Exception as e:
        return {"success": True, "data": []}

@router.post("/topics", status_code=status.HTTP_201_CREATED)
async def create_topic(
    payload: TopicCreate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Create a new topic with its nested primary, secondary, and tertiary video references."""
    topic_record = {
        "subject_id": payload.subject_id,
        "title": payload.title.strip(),
        "description": payload.description.strip() if payload.description else None,
        "notes": payload.notes.strip() if payload.notes else None,
        "learning_flow": payload.learning_flow or [],
        "display_order": payload.display_order or 0,
        "code_snippets_enabled": bool(payload.code_snippets_enabled),
        "code_snippets": payload.code_snippets or []
    }
    try:
        topic_res = admin_db.table("topics").insert([topic_record]).execute()
        if not topic_res.data:
            raise AppException(message="Failed to insert topic")
        created_topic = topic_res.data[0]

        # Insert video references if present
        if payload.references:
            valid_refs = []
            for idx, r in enumerate(payload.references):
                if r.youtube_url and r.youtube_url.strip():
                    valid_refs.append({
                        "topic_id": created_topic["id"],
                        "tier": r.tier or str(idx + 1),
                        "priority": "liked" if r.is_liked else "normal",
                        "is_liked": bool(r.is_liked),
                        "youtube_url": r.youtube_url.strip(),
                        "youtube_video_id": extract_youtube_id(r.youtube_url.strip()),
                        "trainer_id": r.trainer_id or None,
                        "notes": r.notes.strip() if r.notes else None,
                        "timestamp_hint": r.timestamp_hint.strip() if r.timestamp_hint else None
                    })
            if valid_refs:
                admin_db.table("video_references").insert(valid_refs).execute()

        return {"success": True, "data": created_topic}
    except Exception as e:
        raise AppException(message=f"Failed to create topic: {str(e)}")

@router.put("/topics/{topic_id}")
async def update_topic(
    topic_id: str,
    payload: TopicUpdate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Update topic and replace its video references."""
    updates = {}
    if payload.title is not None:
        updates["title"] = payload.title.strip()
    if payload.subject_id is not None:
        updates["subject_id"] = payload.subject_id
    if payload.description is not None:
        updates["description"] = payload.description.strip() if payload.description else None
    if payload.notes is not None:
        updates["notes"] = payload.notes.strip() if payload.notes else None
    if payload.learning_flow is not None:
        updates["learning_flow"] = payload.learning_flow
    if payload.display_order is not None:
        updates["display_order"] = payload.display_order
    if payload.code_snippets_enabled is not None:
        updates["code_snippets_enabled"] = bool(payload.code_snippets_enabled)
    if payload.code_snippets is not None:
        updates["code_snippets"] = payload.code_snippets

    try:
        topic_res = admin_db.table("topics").update(updates).eq("id", topic_id).execute()
        updated_topic = topic_res.data[0] if topic_res.data else updates

        # Replace video references if passed
        if payload.references is not None:
            admin_db.table("video_references").delete().eq("topic_id", topic_id).execute()
            valid_refs = []
            for idx, r in enumerate(payload.references):
                if r.youtube_url and r.youtube_url.strip():
                    valid_refs.append({
                        "topic_id": topic_id,
                        "tier": r.tier or str(idx + 1),
                        "priority": "liked" if r.is_liked else "normal",
                        "is_liked": bool(r.is_liked),
                        "youtube_url": r.youtube_url.strip(),
                        "youtube_video_id": extract_youtube_id(r.youtube_url.strip()),
                        "trainer_id": r.trainer_id or None,
                        "notes": r.notes.strip() if r.notes else None,
                        "timestamp_hint": r.timestamp_hint.strip() if r.timestamp_hint else None
                    })
            if valid_refs:
                admin_db.table("video_references").insert(valid_refs).execute()

        return {"success": True, "data": updated_topic}
    except Exception as e:
        raise AppException(message=f"Failed to update topic: {str(e)}")

@router.patch("/topics/{topic_id}/flow")
async def update_topic_learning_flow(
    topic_id: str,
    points: List[str] = Body(..., embed=True),
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Update only learning flow points for a topic."""
    try:
        res = admin_db.table("topics").update({"learning_flow": points}).eq("id", topic_id).execute()
        return {"success": True, "data": res.data[0] if res.data else points}
    except Exception as e:
        raise AppException(message=f"Failed to update learning flow: {str(e)}")

@router.patch("/topics/{topic_id}/snippets")
async def update_topic_code_snippets(
    topic_id: str,
    payload: Dict[str, Any] = Body(...),
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Update code snippets configuration for a topic."""
    updates = {}
    if "code_snippets_enabled" in payload:
        updates["code_snippets_enabled"] = bool(payload["code_snippets_enabled"])
    if "code_snippets" in payload:
        updates["code_snippets"] = payload["code_snippets"]

    try:
        res = admin_db.table("topics").update(updates).eq("id", topic_id).execute()
        return {"success": True, "data": res.data[0] if res.data else updates}
    except Exception as e:
        raise AppException(message=f"Failed to update code snippets: {str(e)}")

@router.delete("/topics/{topic_id}")
async def delete_topic(
    topic_id: str,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Delete a topic and its references."""
    try:
        admin_db.table("topics").delete().eq("id", topic_id).execute()
        return {"success": True, "message": "Topic deleted successfully"}
    except Exception as e:
        raise AppException(message=f"Failed to delete topic: {str(e)}")

@router.put("/topics/reorder")
async def reorder_topics(
    payload: List[Dict[str, Any]] = Body(...),
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Batch reorder topics by updating display_order sequentially."""
    try:
        for idx, item in enumerate(payload):
            t_id = item.get("id")
            if t_id:
                admin_db.table("topics").update({"display_order": idx}).eq("id", t_id).execute()
        return {"success": True, "message": "Topics reordered successfully"}
    except Exception as e:
        raise AppException(message=f"Failed to reorder topics: {str(e)}")

# --- VIDEO REFERENCES ---
@router.patch("/video-references/{ref_id}/like")
async def toggle_video_like(
    ref_id: str,
    payload: Dict[str, Any] = Body(...),
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Toggle like state on a video reference."""
    current_liked = bool(payload.get("current_liked", False))
    new_liked = not current_liked
    try:
        admin_db.table("video_references").update({
            "is_liked": new_liked,
            "priority": "liked" if new_liked else "normal"
        }).eq("id", ref_id).execute()
        return {"success": True, "data": {"is_liked": new_liked}}
    except Exception as e:
        raise AppException(message=f"Failed to toggle video like: {str(e)}")

@router.post("/video-references", status_code=status.HTTP_201_CREATED)
async def add_single_video_reference(
    payload: VideoReferenceCreate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Quick-add a single video reference to an existing topic."""
    try:
        count_res = admin_db.table("video_references").select("id").eq("topic_id", payload.topic_id).execute()
        tier = str(len(count_res.data or []) + 1)

        record = {
            "topic_id": payload.topic_id,
            "tier": tier,
            "youtube_url": payload.youtube_url.strip(),
            "youtube_video_id": extract_youtube_id(payload.youtube_url.strip()),
            "trainer_id": payload.trainer_id or None,
            "timestamp_hint": payload.timestamp_hint.strip() if payload.timestamp_hint else None,
            "is_liked": bool(payload.is_liked),
            "priority": "liked" if payload.is_liked else "normal"
        }
        res = admin_db.table("video_references").insert([record]).execute()
        return {"success": True, "data": res.data[0] if res.data else record}
    except Exception as e:
        raise AppException(message=f"Failed to add video reference: {str(e)}")
