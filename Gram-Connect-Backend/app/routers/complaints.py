import secrets
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from ..schemas import FeedbackBody
from ..security import CurrentUser, require_member
from ..storage import delete_folder, ext_for, read_image, upload_image
from ..supabase_client import get_admin_client

router = APIRouter()
TABLE = "complaints"

MSG_PENDING = "Complaint is waiting for review by Gram Panchayat Members."
MSG_ACCEPTED = "Complaint Accepted by Gram Panchayat Members"
MSG_SOLVED = "Complaint solved by Gram Panchayat Members"


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _new_id() -> str:
    return f"GC-{datetime.now().strftime('%Y%m%d')}-{secrets.token_hex(3).upper()[:5]}"


def to_api(r: dict) -> dict:
    """DB row (snake_case) -> the camelCase shape the React app expects."""
    out = {
        "id": r["id"],
        "category": r["category"],
        "categoryKey": r.get("category_key"),
        "icon": r.get("icon"),
        "description": r["description"],
        "address": r.get("address") or "",
        "latitude": r.get("latitude"),
        "longitude": r.get("longitude"),
        "photo": r["photo_url"],
        "status": r["status"],
        "statusMessage": r.get("status_message") or "",
        "submittedAt": r["submitted_at"],
        "acceptedAt": r.get("accepted_at"),
        "solvedAt": r.get("solved_at"),
        "solvedPhoto": r.get("solved_photo_url"),
        "resolution": r.get("resolution"),
    }
    if r.get("feedback_rating") is not None:
        out["feedback"] = {
            "rating": r["feedback_rating"],
            "comment": r.get("feedback_comment") or "",
            "submittedAt": r.get("feedback_at"),
        }
    return out


def _get_or_404(complaint_id: str) -> dict:
    res = get_admin_client().table(TABLE).select("*").eq("id", complaint_id).limit(1).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    return res.data[0]


@router.get("")
def list_complaints():
    res = get_admin_client().table(TABLE).select("*").order("submitted_at", desc=True).execute()
    return {"complaints": [to_api(r) for r in res.data]}


@router.post("", status_code=201)
async def create_complaint(
    category: Annotated[str, Form(min_length=1, max_length=100)],
    description: Annotated[str, Form(min_length=1, max_length=2000)],
    photo: Annotated[UploadFile | None, File()] = None,
    categoryKey: Annotated[str, Form(max_length=50)] = "",
    icon: Annotated[str, Form(max_length=16)] = "",
    address: Annotated[str, Form(max_length=500)] = "",
    latitude: Annotated[float | None, Form(ge=-90, le=90)] = None,
    longitude: Annotated[float | None, Form(ge=-180, le=180)] = None,
):
    description, address = description.strip(), address.strip()
    if not description:
        raise HTTPException(status_code=422, detail="Please describe the problem.")
    if not address and (latitude is None or longitude is None):
        raise HTTPException(status_code=422, detail="Please enter an address or capture your location.")
    image = await read_image(photo)

    cid = _new_id()
    # The photo is optional; the column is NOT NULL, so "no photo" is stored as "".
    url = upload_image(f"{cid}/problem.{ext_for(image[1])}", *image) if image else ""
    row = {
        "id": cid,
        "category": category.strip(),
        "category_key": categoryKey or None,
        "icon": icon or None,
        "description": description,
        "address": address,
        "latitude": latitude,
        "longitude": longitude,
        "photo_url": url,
        "status": "Pending",
        "status_message": MSG_PENDING,
    }
    res = get_admin_client().table(TABLE).insert(row).execute()
    return {"complaint": to_api(res.data[0])}


def _transition(complaint_id: str, required: str, changes: dict, conflict_msg: str) -> dict:
    """Conditional update: succeeds only while the complaint is still in `required`."""
    res = (
        get_admin_client().table(TABLE).update(changes).eq("id", complaint_id).eq("status", required).execute()
    )
    if res.data:
        return res.data[0]
    _get_or_404(complaint_id)  # raises 404 if it doesn't exist
    raise HTTPException(status_code=409, detail=conflict_msg)


@router.post("/{complaint_id}/accept")
def accept_complaint(complaint_id: str, user: CurrentUser = Depends(require_member)):
    row = _transition(
        complaint_id,
        "Pending",
        {"status": "Accepted", "status_message": MSG_ACCEPTED, "accepted_at": _now(), "accepted_by": user.id},
        "Only pending complaints can be accepted.",
    )
    return {"complaint": to_api(row)}


@router.post("/{complaint_id}/solve")
async def solve_complaint(
    complaint_id: str,
    solvedPhoto: Annotated[UploadFile | None, File()] = None,
    resolution: Annotated[str, Form(max_length=1000)] = "",
    user: CurrentUser = Depends(require_member),
):
    current = _get_or_404(complaint_id)
    if current["status"] != "Accepted":
        raise HTTPException(status_code=409, detail="Only accepted complaints can be marked as solved.")
    image = await read_image(solvedPhoto)
    url = upload_image(f"{complaint_id}/solved.{ext_for(image[1])}", *image) if image else None
    row = _transition(
        complaint_id,
        "Accepted",
        {
            "status": "Solved",
            "status_message": MSG_SOLVED,
            "solved_at": _now(),
            "solved_photo_url": url,
            "resolution": resolution.strip(),
        },
        "Only accepted complaints can be marked as solved.",
    )
    return {"complaint": to_api(row)}


@router.delete("/{complaint_id}")
def delete_complaint(complaint_id: str, user: CurrentUser = Depends(require_member)):
    _get_or_404(complaint_id)
    get_admin_client().table(TABLE).delete().eq("id", complaint_id).execute()
    delete_folder(complaint_id)
    return {"message": "Deleted"}


@router.post("/{complaint_id}/feedback")
def submit_feedback(complaint_id: str, body: FeedbackBody):
    res = (
        get_admin_client()
        .table(TABLE)
        .update({"feedback_rating": body.rating, "feedback_comment": body.comment.strip(), "feedback_at": _now()})
        .eq("id", complaint_id)
        .eq("status", "Solved")
        .is_("feedback_rating", "null")
        .execute()
    )
    if res.data:
        return {"complaint": to_api(res.data[0])}
    current = _get_or_404(complaint_id)
    if current["status"] != "Solved":
        raise HTTPException(status_code=409, detail="Feedback is allowed only after the complaint is solved.")
    raise HTTPException(status_code=409, detail="Feedback has already been submitted.")
