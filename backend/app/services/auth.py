import hashlib
import hmac
import secrets
import uuid
from datetime import datetime, timedelta

from app.db import get_conn

ITERATIONS = 200_000
SESSION_DAYS = 30


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ITERATIONS)
    return f"{salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    salt_hex, digest_hex = stored.split("$")
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), ITERATIONS)
    return hmac.compare_digest(digest.hex(), digest_hex)


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create_user(email: str, password: str, name: str) -> dict:
    email = email.strip().lower()
    with get_conn() as conn:
        exists = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if exists:
            raise ValueError("An account with this email already exists.")
        user_id = uuid.uuid4().hex
        conn.execute(
            "INSERT INTO users (id, email, name, password_hash, created) VALUES (?, ?, ?, ?, ?)",
            (user_id, email, name, hash_password(password),
             datetime.now().isoformat(timespec="seconds")),
        )
    return {"id": user_id, "email": email, "name": name}


def authenticate(email: str, password: str):
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, email, name, password_hash FROM users WHERE email = ?",
            (email.strip().lower(),),
        ).fetchone()
    if row and verify_password(password, row["password_hash"]):
        return row
    return None


def create_session(user_id: str) -> str:
    token = secrets.token_urlsafe(32)
    expires = (datetime.now() + timedelta(days=SESSION_DAYS)).isoformat(timespec="seconds")
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)",
            (_token_hash(token), user_id, expires),
        )
    return token


def user_from_token(token: str | None):
    if not token:
        return None
    with get_conn() as conn:
        row = conn.execute(
            """SELECT users.id, users.email, users.name, sessions.expires
               FROM sessions JOIN users ON users.id = sessions.user_id
               WHERE sessions.token_hash = ?""",
            (_token_hash(token),),
        ).fetchone()
    if not row or row["expires"] < datetime.now().isoformat(timespec="seconds"):
        return None
    return {"id": row["id"], "email": row["email"], "name": row["name"]}


def end_session(token: str) -> None:
    with get_conn() as conn:
        conn.execute("DELETE FROM sessions WHERE token_hash = ?", (_token_hash(token),))