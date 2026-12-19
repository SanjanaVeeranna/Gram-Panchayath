from functools import lru_cache

from supabase import Client, create_client

from .config import get_settings


@lru_cache
def get_admin_client() -> Client:
    """Service-role client: DB, storage and auth-admin. Never call sign_in on it
    (that would swap its credentials for a user's and drop admin rights)."""
    s = get_settings()
    return create_client(s.supabase_url, s.supabase_service_role_key)


def new_anon_client() -> Client:
    """Throwaway client for password verification at login."""
    s = get_settings()
    return create_client(s.supabase_url, s.supabase_anon_key)
