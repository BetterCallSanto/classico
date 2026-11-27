from fastapi import Depends
from supabase import Client
from backend.app.database.supabase import get_supabase, get_supabase_admin

def get_db() -> Client:
    """Standard database access dependency."""
    return get_supabase()

def get_admin_db() -> Client:
    """Privileged admin database access dependency."""
    return get_supabase_admin()
