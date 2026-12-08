from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from email_utils import send_email
import models
import schemas
import uuid

router = APIRouter(prefix="/api/public", tags=["public"])

@router.get("/rooms", response_model=list[schemas.RoomResponse])
def get_rooms(db: Session = Depends(get_db)):
    rooms = db.query(models.Room).all()
    for room in rooms:
        available = db.query(models.BedSlot).filter(
            models.BedSlot.room_id == room.id,
            models.BedSlot.is_occupied == False
        ).count()
        room.available_beds = available
    return rooms

@router.get("/mess-menu", response_model=list[schemas.MessMenuResponse])
def get_public_mess_menu(db: Session = Depends(get_db)):
    menu = db.query(models.MessMenu).all()
    return menu

@router.post("/apply", response_model=schemas.ApplicationResponse)
def apply_room(application: schemas.ApplicationCreate, db: Session = Depends(get_db)):
    # Check if application exists for this email
    existing = db.query(models.Application).filter(models.Application.email == application.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="An application with this email already exists.")
        
    if application.resident_category == models.ResidentCategoryEnum.guest:
        if application.check_in_date and application.check_out_date:
            delta = application.check_out_date - application.check_in_date
            application.guest_days = max(1, delta.days)

    app_id = "APP" + str(uuid.uuid4()).split("-")[0].upper()
    db_app = models.Application(
        application_id=app_id,
        **application.dict()
    )
    db.add(db_app)
    db.commit()
    db.refresh(db_app)
    
    send_email(
    application.email,
    "Resident Application Submitted 🏨",
    f"""
Hello {application.name},

Your resident application has been submitted successfully.

Application ID: {app_id}

Please wait for admin approval.

HostelHub Team
"""
)
    return db_app
