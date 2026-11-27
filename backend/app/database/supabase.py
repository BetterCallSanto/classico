from typing import Optional
from supabase import create_client, Client
from backend.app.core.config import settings

_supabase_client: Optional[Client] = None
_supabase_admin_client: Optional[Client] = None

def get_supabase() -> Client:
    """
    Returns an initialized Supabase client with the public anon key.
    If SUPABASE_URL is not set, a placeholder client or safe dummy is initialized.
    """
    global _supabase_client
    if _supabase_client is None:
        url = settings.SUPABASE_URL or "https://placeholder-project.supabase.co"
        key = settings.SUPABASE_ANON_KEY or "placeholder-anon-key"
        _supabase_client = create_client(url, key)
    return _supabase_client

def get_supabase_admin() -> Client:
    """
    Returns an initialized Supabase client with service role key for privileged operations.
    Falls back to anon key if service role key is not configured.
    """
    global _supabase_admin_client
    if _supabase_admin_client is None:
        url = settings.SUPABASE_URL or "https://placeholder-project.supabase.co"
        key = settings.SUPABASE_SERVICE_ROLE_KEY or settings.SUPABASE_ANON_KEY or "placeholder-service-key"
        _supabase_admin_client = create_client(url, key)
    return _supabase_admin_client
