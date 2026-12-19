from dataclasses import dataclass

from fastapi import Depends, Header, HTTPException

from .supabase_client import get_admin_client

ROLE_MEMBER = "member"
ROLE_SHG = "shg"


@dataclass
class CurrentUser:
    id: str
    role: str
    user_id: str
    full_name: str


def _extract_token(authorization: str | None) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Please login first.")
    token = authorization[7:].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Please login first.")
    return token


def get_current_user(authorization: str | None = Header(default=None)) -> CurrentUser:
    token = _extract_token(authorization)
    try:
        res = get_admin_client().auth.get_user(token)
        user = res.user if res else None
    except Exception:
        user = None
    if user is None:
        raise HTTPException(status_code=401, detail="Session expired. Please login again.")
    app_meta = user.app_metadata or {}
    meta = user.user_metadata or {}
    return CurrentUser(
        id=user.id,
        role=app_meta.get("role", ""),
        user_id=meta.get("user_id", ""),
        full_name=meta.get("full_name", ""),
    )


def require_roles(*roles: str):
    def dep(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if user.role not in roles:
            raise HTTPException(status_code=403, detail="You are not authorized to do this.")
        return user

    return dep


require_member = require_roles(ROLE_MEMBER)
require_member_or_shg = require_roles(ROLE_MEMBER, ROLE_SHG)
