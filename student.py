from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
from security import get_current_user
import uuid
import datetime
from email_utils import send_email

router = APIRouter(prefix="/api/resident", tags=["resident"])

@router.get("/room-details")
def get_room_details(db: Session = Depends(get_db), resident: models.User = Depends(get_current_user)):
    allocation = db.query(models.Allocation).filter(models.Allocation.student_id == resident.id).first()
    if not allocation:
        raise HTTPException(status_code=404, detail="No room allocated yet")
        
    room = allocation.bed_slot.room
    # Get roommates
    roommates_allocs = db.query(models.Allocation).join(models.BedSlot).filter(
        models.BedSlot.room_id == room.id,
        models.Allocation.student_id != resident.id
    ).all()
    
    roommates = [{"name": a.student.name, "bed": a.bed_slot.bed_number} for a in roommates_allocs]
    
    return {
        "room_number": room.room_number,
        "room_type": room.room_type,
        "bed_number": allocation.bed_slot.bed_number,
        "allocated_date": allocation.allocated_date,
        "roommates": roommates
    }

@router.get("/fees", response_model=list[schemas.FeeResponse])
def get_fees(db: Session = Depends(get_db), resident: models.User = Depends(get_current_user)):
    return db.query(models.Fee).filter(models.Fee.student_id == resident.id).all()

@router.post("/fees/{fee_id}/pay")
def simulate_payment(fee_id: int, db: Session = Depends(get_db), resident: models.User = Depends(get_current_user)):
    fee = db.query(models.Fee).filter(models.Fee.id == fee_id, models.Fee.student_id == resident.id).first()
    if not fee:
        raise HTTPException(status_code=404, detail="Fee record not found")
    if fee.is_paid:
        raise HTTPException(status_code=400, detail="Already paid")
        
    fee.is_paid = True
    fee.payment_status = models.PaymentStatusEnum.completed
    fee.transaction_id = "TXN" + str(uuid.uuid4()).split("-")[0].upper()
    fee.paid_date = datetime.datetime.utcnow()
    db.commit()
    
    send_email(
        resident.email,
        "Payment Successful 💳",
        f"""
Hello {resident.name},

Your payment of ₹{fee.hostel_fee + fee.mess_fee + fee.cleaning_fee} for {fee.month} was successful.
Transaction ID: {fee.transaction_id}

Thank you!
HostelHub Team
"""
    )
    
    return {"message": "Payment successful", "transaction_id": fee.transaction_id}

@router.get("/complaints", response_model=list[schemas.ComplaintResponse])
def get_complaints(db: Session = Depends(get_db), resident: models.User = Depends(get_current_user)):
    return db.query(models.Complaint).filter(models.Complaint.student_id == resident.id).all()

@router.post("/complaints", response_model=schemas.ComplaintResponse)
def raise_complaint(complaint: schemas.ComplaintCreate, db: Session = Depends(get_db), resident: models.User = Depends(get_current_user)):
    db_complaint = models.Complaint(**complaint.dict(), student_id=resident.id)
    db.add(db_complaint)
    db.commit()
    db.refresh(db_complaint)
    return db_complaint

@router.get("/notifications", response_model=list[schemas.NotificationResponse])
def get_resident_notifications(db: Session = Depends(get_db), resident: models.User = Depends(get_current_user)):
    # Return broadcast notifications (user_id = None) + personal ones
    from sqlalchemy import or_
    return db.query(models.Notification).filter(
        or_(models.Notification.user_id == None, models.Notification.user_id == resident.id)
    ).order_by(models.Notification.created_at.desc()).all()

@router.post("/notifications/{notif_id}/read")
def mark_notification_read(notif_id: int, db: Session = Depends(get_db), resident: models.User = Depends(get_current_user)):
    notif = db.query(models.Notification).filter(models.Notification.id == notif_id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.is_read = True
    db.commit()
    return {"message": "Marked as read"}

@router.get("/profile")
def get_profile(db: Session = Depends(get_db), resident: models.User = Depends(get_current_user)):
    allocation = db.query(models.Allocation).filter(models.Allocation.student_id == resident.id).first()
    room_info = None
    if allocation:
        room = allocation.bed_slot.room
        room_info = {
            "room_number": room.room_number,
            "room_type": room.room_type,
            "bed_number": allocation.bed_slot.bed_number,
        }
    return {
        "id": resident.id,
        "resident_id": resident.resident_id,
        "name": resident.name,
        "email": resident.email,
        "phone": resident.phone,
        "address": resident.address,
        "allergies": resident.allergies,
        "room": room_info,
        "created_at": str(resident.created_at),
        "resident_category": resident.resident_category,
        "college_name": resident.college_name,
        "company_name": resident.company_name,
        "guest_days": resident.guest_days
    }
@router.put("/profile")
def update_profile(profile_data: schemas.UserBase, db: Session = Depends(get_db), resident: models.User = Depends(get_current_user)):
    for key, value in profile_data.dict().items():
        if key == "email": continue # Prevent email change via this endpoint for safety
        setattr(resident, key, value)
    db.commit()
    return {"message": "Profile updated"}
