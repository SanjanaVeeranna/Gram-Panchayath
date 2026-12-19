"""Auth on top of Supabase Auth.

The frontend logs in with a plain "User ID", but Supabase Auth identifies users
by email. We therefore map each User ID to a synthetic, role-scoped email
(e.g. ravi -> ravi@member.gramconnect.example.com), so the same User ID can
exist once as a Panchayat member and once as an SHG user. The role is stored in
`app_metadata` (only the server can set it) and re-checked on every request.
"""
from fastapi import APIRouter, Depends, HTTPException

from ..schemas import LoginBody, SignupBody
from ..security import CurrentUser, ROLE_MEMBER, ROLE_SHG, get_current_user
from ..supabase_client import get_admin_client, new_anon_client

EMAIL_DOMAIN = "gramconnect.example.com"


def _email(role: str, user_id: str) -> str:
    return f"{user_id.strip().lower()}@{role}.{EMAIL_DOMAIN}"


def build_auth_router(role: str) -> APIRouter:
    router = APIRouter()

    @router.post("/signup", status_code=201)
    def signup(body: SignupBody):
        try:
            get_admin_client().auth.admin.create_user(
                {
                    "email": _email(role, body.userId),
                    "password": body.password,
                    "email_confirm": True,  # no email is ever sent; userId is the login
                    "user_metadata": {"full_name": body.fullName, "user_id": body.userId},
                    "app_metadata": {"role": role},
                }
            )
        except Exception as exc:  # noqa: BLE001
            msg = str(exc).lower()
            if "already" in msg or "registered" in msg or "exists" in msg:
                raise HTTPException(status_code=409, detail="This User ID is already taken.") from exc
            if "password" in msg:
                raise HTTPException(status_code=422, detail="Password is too weak. Use at least 6 characters.") from exc
            raise HTTPException(status_code=502, detail="Could not create the account. Please try again.") from exc
        return {"message": "Account created"}

    @router.post("/login")
    def login(body: LoginBody):
        try:
            res = new_anon_client().auth.sign_in_with_password(
                {"email": _email(role, body.userId), "password": body.password}
            )
        except Exception as exc:  # noqa: BLE001
            raise HTTPException(status_code=401, detail="Invalid User ID or Password.") from exc
        user, session = res.user, res.session
        if not user or not session or (user.app_metadata or {}).get("role") != role:
            raise HTTPException(status_code=401, detail="Invalid User ID or Password.")
        meta = user.user_metadata or {}
        return {
            "token": session.access_token,
            "user": {"userId": meta.get("user_id", body.userId), "fullName": meta.get("full_name", "")},
        }

    @router.get("/me")
    def me(user: CurrentUser = Depends(get_current_user)):
        if user.role != role:
            raise HTTPException(status_code=403, detail="You are not authorized to do this.")
        return {"user": {"userId": user.user_id, "fullName": user.full_name}}

    return router


member_router = build_auth_router(ROLE_MEMBER)
shg_router = build_auth_router(ROLE_SHG)
