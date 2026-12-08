import asyncio
import models
from database import engine, SessionLocal
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def init_db():
    print("Dropping existing tables...")
    models.Base.metadata.drop_all(bind=engine)
    print("Creating database tables...")
    models.Base.metadata.create_all(bind=engine)
    print("Tables created successfully.")

    db = SessionLocal()
    try:
        # Check if super admin exists
        super_admin = db.query(models.User).filter(models.User.email == "admin@hostel.com").first()
        if not super_admin:
            hashed_password = pwd_context.hash("admin123")
            admin = models.User(
                name="Super Admin",
                email="admin@hostel.com",
                phone="1234567890",
                hashed_password=hashed_password,
                role=models.RoleEnum.admin,
                is_super_admin=True
            )
            db.add(admin)
            db.commit()
            print("Super Admin created: email='admin@hostel.com', password='admin123'")
        else:
            print("Super Admin already exists.")
    finally:
        db.close()

if __name__ == "__main__":
    init_db()
