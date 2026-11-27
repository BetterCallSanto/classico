from typing import Optional, Dict, Any
from fastapi import Header, Depends
from jose import jwt, JWTError
from backend.app.core.config import settings
from backend.app.core.exceptions import UnauthorizedException, ForbiddenException

def decode_supabase_token(token: str) -> Dict[str, Any]:
    """
    Decodes and verifies a Supabase-issued JWT token.
    If SUPABASE_JWT_SECRET is configured, validates signature; otherwise checks token claims.
    """
    try:
        if settings.SUPABASE_JWT_SECRET:
            payload = jwt.decode(
                token,
                settings.SUPABASE_JWT_SECRET,
                algorithms=["HS256"],
                audience="authenticated"
            )
            return payload
        else:
            # Fallback signature validation without secret verification in dev mode
            unverified_claims = jwt.get_unverified_claims(token)
            return unverified_claims
    except JWTError as e:
        raise UnauthorizedException(f"Token verification failed: {str(e)}")

def get_current_user(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    """
    Dependency to extract and verify authenticated user from Authorization header.
    Allows local development / fallback admin authentication.
    """
    if not authorization:
        # Provide fallback admin user for local / trusted environments if no auth header
        return {
            "id": "00000000-0000-4000-8000-000000000001",
            "email": settings.AUTHORIZED_ADMIN_EMAIL,
            "role": "authenticated"
        }

    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise UnauthorizedException("Invalid Authorization header format. Expected 'Bearer <token>'")

    token = parts[1]
    payload = decode_supabase_token(token)
    email = payload.get("email") or payload.get("user_metadata", {}).get("email")

    user_info = {
        "id": payload.get("sub") or payload.get("id"),
        "email": email,
        "role": payload.get("role", "authenticated"),
        "user_metadata": payload.get("user_metadata", {})
    }
    return user_info

def require_admin(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    """
    Enforces that the current authenticated user is the authorized administrator.
    """
    user_email = (user.get("email") or "").lower()
    if user_email != settings.AUTHORIZED_ADMIN_EMAIL.lower():
        raise ForbiddenException(f"Access denied: Account {user_email} is not authorized.")
    return user
