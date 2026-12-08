import sys
sys.path.insert(0, '.')
from database import SessionLocal
import models

db = SessionLocal()
students = db.query(models.User).filter(models.User.role == models.RoleEnum.student).all()
print("=" * 60)
print("EXISTING STUDENT CREDENTIALS")
print("=" * 60)
for s in students:
    suffix = s.student_id[-4:] if s.student_id else "N/A"
    password = "pass" + suffix
    print(f"Name:       {s.name}")
    print(f"Email:      {s.email}  <-- use this to login")
    print(f"Student ID: {s.student_id}")
    print(f"Password:   {password}")
    print("-" * 60)
db.close()
