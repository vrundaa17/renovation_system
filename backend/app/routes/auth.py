from fastapi import APIRouter, Depends, Header, HTTPException

from app.schemas import LoginIn, RegisterIn
from app.services.auth import (
    authenticate, create_session, create_user, end_session, user_from_token,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _token_from_header(authorization):
    if authorization and authorization.startswith("Bearer "):
        return authorization[len("Bearer "):].strip()
    return None


def current_user(authorization: str | None = Header(default=None)):
    """Route dependency: the signed-in user, or a 401 error."""
    user = user_from_token(_token_from_header(authorization))
    if not user:
        raise HTTPException(401, "Please sign in.")
    return user


@router.post("/register")
def register(body: RegisterIn):
    """Create an account and sign in."""
    if "@" not in body.email:
        raise HTTPException(400, "Enter a valid email address.")
    if len(body.password) < 8:
        raise HTTPException(400, "Password must be at least 8 characters.")
    try:
        user = create_user(body.email, body.password, body.name.strip() or body.email)
    except ValueError as e:
        raise HTTPException(400, str(e))
    return {"token": create_session(user["id"]), "user": user}


@router.post("/login")
def login(body: LoginIn):
    """Sign in with email and password."""
    row = authenticate(body.email, body.password)
    if not row:
        raise HTTPException(401, "Email or password is incorrect.")
    user = {"id": row["id"], "email": row["email"], "name": row["name"]}
    return {"token": create_session(user["id"]), "user": user}


@router.post("/logout")
def logout(authorization: str | None = Header(default=None)):
    """Sign out. The token stops working immediately."""
    token = _token_from_header(authorization)
    if token:
        end_session(token)
    return {"message": "Signed out."}


@router.get("/me")
def me(user=Depends(current_user)):
    """The signed-in user."""
    return {"user": user}