import re
from fastapi import APIRouter, Depends, status
from typing import List, Optional
from backend.app.schemas.subjects import SubjectCreate, SubjectResponse, TrainerCreate, TrainerUpdate, TrainerResponse
from backend.app.database.dependencies import get_db, get_admin_db
from backend.app.core.security import require_admin
from backend.app.core.exceptions import AppException, NotFoundException

router = APIRouter(tags=["Subjects & Trainers"])

def slugify(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    return text.strip("-")

# --- SUBJECTS / TECHNOLOGIES ---
@router.get("/subjects")
async def list_subjects(db=Depends(get_db)):
    """List all subjects ordered by display_order."""
    try:
        res = db.table("subjects").select("*").order("display_order", desc=False).execute()
        return {"success": True, "data": res.data or []}
    except Exception as e:
        return {"success": True, "data": []}

@router.post("/subjects", status_code=status.HTTP_201_CREATED)
async def create_subject(
    payload: SubjectCreate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Create a new technology subject."""
    slug = slugify(payload.name)
    record = {
        "name": payload.name.strip(),
        "slug": slug,
        "description": payload.description.strip() if payload.description else None,
        "icon": payload.icon or "Code",
        "color": payload.color or "#6366F1",
        "display_order": payload.display_order or 0
    }
    try:
        res = admin_db.table("subjects").insert([record]).execute()
        return {"success": True, "data": res.data[0] if res.data else record}
    except Exception as e:
        raise AppException(message=f"Failed to create subject: {str(e)}")

@router.delete("/subjects/{subject_id}")
async def delete_subject(
    subject_id: str,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Cascade delete a subject and all associated topics and references."""
    try:
        admin_db.table("subjects").delete().eq("id", subject_id).execute()
        return {"success": True, "message": "Subject deleted successfully"}
    except Exception as e:
        raise AppException(message=f"Failed to delete subject: {str(e)}")

# --- TRAINERS ---
@router.get("/trainers")
async def list_trainers(db=Depends(get_db)):
    """Fetch all trainers ordered by name."""
    try:
        res = db.table("trainers").select("*").order("name", desc=False).execute()
        return {"success": True, "data": res.data or []}
    except Exception as e:
        return {"success": True, "data": []}

@router.post("/trainers", status_code=status.HTTP_201_CREATED)
async def create_trainer(
    payload: TrainerCreate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Add a new technical trainer."""
    record = {
        "name": payload.name.strip(),
        "avatar_url": payload.avatar_url.strip() if payload.avatar_url else None,
        "role": payload.role.strip() if payload.role else "Technical Trainer"
    }
    try:
        res = admin_db.table("trainers").insert([record]).execute()
        return {"success": True, "data": res.data[0] if res.data else record}
    except Exception as e:
        raise AppException(message=f"Failed to create trainer: {str(e)}")

@router.put("/trainers/{trainer_id}")
async def update_trainer(
    trainer_id: str,
    payload: TrainerUpdate,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Update trainer details."""
    updates = {}
    if payload.name is not None:
        updates["name"] = payload.name.strip()
    if payload.avatar_url is not None:
        updates["avatar_url"] = payload.avatar_url
    if payload.role is not None:
        updates["role"] = payload.role.strip()

    try:
        res = admin_db.table("trainers").update(updates).eq("id", trainer_id).execute()
        return {"success": True, "data": res.data[0] if res.data else updates}
    except Exception as e:
        raise AppException(message=f"Failed to update trainer: {str(e)}")

@router.delete("/trainers/{trainer_id}")
async def delete_trainer(
    trainer_id: str,
    admin=Depends(require_admin),
    admin_db=Depends(get_admin_db)
):
    """Delete trainer."""
    try:
        admin_db.table("trainers").delete().eq("id", trainer_id).execute()
        return {"success": True, "message": "Trainer deleted successfully"}
    except Exception as e:
        raise AppException(message=f"Failed to delete trainer: {str(e)}")
