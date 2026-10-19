
import sys
from getpass import getpass
from pathlib import Path

from pydantic import EmailStr, TypeAdapter
from sqlalchemy import func, select

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.user import User, UserRole


def main():
    print("ARCHIFY DEVELOPMENT ADMIN SETUP")

    full_name = input("Admin full name: ").strip()
    email = input("Admin email: ").strip().lower()
    password = getpass("Admin password: ")
    confirm_password = getpass("Confirm password: ")

    if not 2 <= len(full_name) <= 120:
        raise ValueError("Full name must contain 2 to 120 characters")

    email = str(TypeAdapter(EmailStr).validate_python(email))

    if len(password) < 8 or len(password.encode("utf-8")) > 72:
        raise ValueError("Password must contain 8 to 72 bytes")

    if password != confirm_password:
        raise ValueError("Passwords do not match")

    with SessionLocal() as db:
        existing = db.scalar(
            select(User).where(func.lower(User.email) == email)
        )

        if existing is not None:
            raise ValueError("This email is already registered")

        admin = User(
            full_name=full_name,
            email=email,
            phone=None,
            hashed_password=hash_password(password),
            role=UserRole.ADMIN,
            is_active=True,
            is_verified=True,
        )

        db.add(admin)
        db.commit()
        db.refresh(admin)

        print("\nDevelopment admin created successfully")
        print("Role:", admin.role.value)
        print("Active:", admin.is_active)
        print("Verified:", admin.is_verified)


if __name__ == "__main__":
    main()
