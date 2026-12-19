import secrets

from fastapi import APIRouter, Depends, HTTPException

from ..schemas import GroupBody
from ..security import CurrentUser, require_member, require_member_or_shg
from ..supabase_client import get_admin_client

router = APIRouter()
TABLE = "groups"


def to_api(r: dict) -> dict:
    return {
        "id": r["id"],
        "name": r["name"],
        "leaderName": r["leader_name"],
        "leaderPhone": r["leader_phone"],
        "members": r.get("members") or [],
        "bankAccountNumber": r.get("bank_account_number") or "",
        "accountOpenDate": r.get("account_open_date") or "",
        "loanTaken": float(r.get("loan_taken") or 0),
        "loanPaid": float(r.get("loan_paid") or 0),
        "loanPending": float(r.get("loan_pending") or 0),
        "loanPurpose": r.get("loan_purpose") or "",
        "createdAt": r["created_at"],
    }


@router.get("")
def list_groups(_: CurrentUser = Depends(require_member_or_shg)):
    res = get_admin_client().table(TABLE).select("*").order("created_at", desc=True).execute()
    return {"groups": [to_api(r) for r in res.data]}


@router.post("", status_code=201)
def create_group(body: GroupBody, user: CurrentUser = Depends(require_member_or_shg)):
    row = {
        "id": f"SHG-{secrets.token_hex(4).upper()}",
        "name": body.name.strip(),
        "leader_name": body.leaderName.strip(),
        "leader_phone": body.leaderPhone,
        "members": [m.model_dump() for m in body.members],
        "bank_account_number": body.bankAccountNumber.strip(),
        "account_open_date": body.accountOpenDate or None,
        "loan_taken": body.loanTaken,
        "loan_paid": body.loanPaid,
        "loan_pending": body.loanPending,
        "loan_purpose": body.loanPurpose.strip(),
        "created_by": user.id,
    }
    res = get_admin_client().table(TABLE).insert(row).execute()
    return {"group": to_api(res.data[0])}


@router.delete("/{group_id}")
def delete_group(group_id: str, _: CurrentUser = Depends(require_member)):
    res = get_admin_client().table(TABLE).delete().eq("id", group_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Group not found.")
    return {"message": "Deleted"}
