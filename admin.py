from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from email_utils import send_email
import models
import schemas
from security import get_current_admin, get_password_hash
import uuid

router = APIRouter(prefix="/api/admin", tags=["admin"])

@router.get("/residents")
def get_all_residents(db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    residents = db.query(models.User).filter(models.User.role == models.RoleEnum.student).all()
    result = []
    for s in residents:
        allocation = db.query(models.Allocation).filter(models.Allocation.student_id == s.id).first()
        room_info = None
        if allocation:
            room = allocation.bed_slot.room
            room_info = {
                "room_number": room.room_number,
                "room_type": room.room_type,
                "bed_number": allocation.bed_slot.bed_number,
            }
        result.append({
            "id": s.id,
            "name": s.name,
            "email": s.email,
            "phone": s.phone,
            "resident_id": s.resident_id,
            "room": room_info,
            "created_at": str(s.created_at),
            "resident_category": s.resident_category,
            "college_name": s.college_name,
            "company_name": s.company_name,
            "guest_days": s.guest_days
        })
    return result

@router.get("/dashboard")
def get_dashboard_stats(db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    total_residents = db.query(models.User).filter(models.User.role == models.RoleEnum.student).count()
    total_apps = db.query(models.Application).count()
    pending_apps = db.query(models.Application).filter(models.Application.status == models.StatusEnum.pending).count()
    pending_complaints = db.query(models.Complaint).filter(models.Complaint.status == models.StatusEnum.pending).count()
    
    # Calculate bed stats
    total_beds = db.query(models.BedSlot).count()
    occupied_beds = db.query(models.BedSlot).filter(models.BedSlot.is_occupied == True).count()
    
    # Revenue stats
    total_revenue = db.query(models.Fee).filter(models.Fee.is_paid == True).all()
    revenue_sum = sum(f.hostel_fee + f.mess_fee + f.cleaning_fee for f in total_revenue)
    
    # Room Occupancy Map Data
    rooms = db.query(models.Room).all()
    occupancy_map = []
    for r in rooms:
        beds = db.query(models.BedSlot).filter(models.BedSlot.room_id == r.id).all()
        bed_data = []
        for b in beds:
            resident_name = None
            if b.is_occupied:
                alloc = db.query(models.Allocation).filter(models.Allocation.bed_slot_id == b.id).first()
                if alloc:
                    resident_name = alloc.student.name
            bed_data.append({
                "bed_number": b.bed_number,
                "is_occupied": b.is_occupied,
                "student_name": resident_name
            })
        occupancy_map.append({
            "room_number": r.room_number,
            "room_type": r.room_type,
            "beds": bed_data
        })
    
    return {
        "total_residents": total_residents,
        "total_applications": total_apps,
        "pending_applications": pending_apps,
        "pending_complaints": pending_complaints,
        "revenue": revenue_sum,
        "beds": {
            "total": total_beds,
            "occupied": occupied_beds,
            "available": total_beds - occupied_beds
        },
        "occupancy_map": occupancy_map
    }

@router.post("/rooms", response_model=schemas.RoomResponse)
def create_room(room: schemas.RoomCreate, db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    db_room = models.Room(**room.dict())
    db.add(db_room)
    db.commit()
    db.refresh(db_room)
    
    # Automatically generate bed slots
    for i in range(1, room.capacity + 1):
        bed = models.BedSlot(room_id=db_room.id, bed_number=i)
        db.add(bed)
    db.commit()
    return db_room

@router.get("/applications", response_model=list[schemas.ApplicationResponse])
def get_applications(db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    return db.query(models.Application).all()

@router.post("/applications/{app_id}/approve")
def approve_application(app_id: int, db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app or app.status != models.StatusEnum.pending:
        raise HTTPException(status_code=400, detail="Invalid application")
    
    # Find available bed
    available_bed = None
    if app.preferred_room_id:
        available_bed = db.query(models.BedSlot).filter(
            models.BedSlot.room_id == app.preferred_room_id, 
            models.BedSlot.is_occupied == False
        ).first()
    
    if not available_bed:
        # Fallback to preferred room type if specific room is full or not selected
        rooms = db.query(models.Room).filter(models.Room.room_type == app.room_preference).all()
        for room in rooms:
            bed = db.query(models.BedSlot).filter(models.BedSlot.room_id == room.id, models.BedSlot.is_occupied == False).first()
            if bed:
                available_bed = bed
                break
            
    if not available_bed:
        raise HTTPException(status_code=400, detail="No available beds in the preferred room or type")
        
    # Generate resident credentials
    res_id = "RES" + str(uuid.uuid4()).split("-")[0].upper()
    password = "pass" + res_id[-4:] # Simple generated password
    hashed_password = get_password_hash(password)
    
    new_resident = models.User(
        resident_id=res_id,
        name=app.name,
        email=app.email,
        phone=app.phone,
        address=app.address,
        allergies=app.allergies,
        hashed_password=hashed_password,
        role=models.RoleEnum.student,
        resident_category=app.resident_category,
        college_name=app.college_name,
        department=app.department,
        semester_year=app.semester_year,
        college_id=app.college_id,
        company_name=app.company_name,
        employee_id=app.employee_id,
        work_location=app.work_location,
        shift_timing=app.shift_timing,
        guest_days=app.guest_days,
        check_in_date=app.check_in_date,
        check_out_date=app.check_out_date,
        purpose_of_stay=app.purpose_of_stay,
        id_proof_type=app.id_proof_type
    )
    db.add(new_resident)
    db.commit()
    db.refresh(new_resident)
    
    # Generate immediate fee for guest
    if app.resident_category == models.ResidentCategoryEnum.guest:
        days = app.guest_days or 1
        guest_fee = models.Fee(
            student_id=new_resident.id,
            month=f"Temp Stay ({days} days)",
            hostel_fee=available_bed.room.price_per_bed * days,
            mess_fee=0.0,
            cleaning_fee=0.0
        )
        db.add(guest_fee)
    
    # Allocate bed
    allocation = models.Allocation(student_id=new_resident.id, bed_slot_id=available_bed.id)
    available_bed.is_occupied = True
    db.add(allocation)
    
    # Update app
    app.status = models.StatusEnum.approved
    db.commit()
    send_email(
    app.email,
    "Hostel Room Approved 🎉",
    f"""
Hello {app.name},

Congratulations! Your hostel application has been approved.

Your Login Credentials:

Resident ID: {res_id}
Password: {password}

Room Number: {available_bed.room.room_number}
Bed Number: {available_bed.bed_number}

You can login using:
- your Email
OR
- your Resident ID

Welcome to HostelHub 🎉
"""
)
    
    return {
        "message": "Approved",
        "resident_id": res_id,
        "email": app.email,
        "password": password,
        "room": available_bed.room.room_number,
        "bed": available_bed.bed_number
    }

@router.get("/fees")
def get_all_fees(db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    fees = db.query(models.Fee).all()
    result = []
    for fee in fees:
        result.append({
            "id": fee.id,
            "resident_id": fee.student_id,
            "resident_name": fee.student.name if fee.student else "Unknown",
            "resident_email": fee.student.email if fee.student else "",
            "month": fee.month,
            "hostel_fee": fee.hostel_fee,
            "mess_fee": fee.mess_fee,
            "cleaning_fee": fee.cleaning_fee,
            "transaction_id": fee.transaction_id,
            "payment_method": fee.payment_method,
            "payment_status": fee.payment_status,
            "receipt_url": fee.receipt_url,
            "paid_date": str(fee.paid_date) if fee.paid_date else None,
        })
    return result

@router.post("/fees/generate")
def generate_fees(db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    import datetime
    current_month = datetime.datetime.utcnow().strftime("%B %Y")
    
    residents = db.query(models.User).filter(
        models.User.role == models.RoleEnum.student,
        models.User.resident_category != models.ResidentCategoryEnum.guest
    ).all()
    count = 0
    for resident in residents:
        # Check if fee already exists for this month
        existing = db.query(models.Fee).filter(models.Fee.student_id == resident.id, models.Fee.month == current_month).first()
        if not existing:
            allocation = db.query(models.Allocation).filter(models.Allocation.student_id == resident.id).first()
            hostel_fee = allocation.bed_slot.room.price_per_bed if allocation else 5000.0
            
            fee = models.Fee(
                student_id=resident.id,
                month=current_month,
                hostel_fee=hostel_fee,
                mess_fee=3000.0,
                cleaning_fee=500.0
            )
            db.add(fee)
            count += 1
            
    db.commit()
    return {"message": f"Generated fees for {count} residents for {current_month}"}

@router.get("/complaints", response_model=list[schemas.ComplaintResponse])
def get_all_complaints(db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    return db.query(models.Complaint).all()

@router.post("/complaints/{complaint_id}/resolve")
def resolve_complaint(complaint_id: int, remark: str, db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    complaint = db.query(models.Complaint).filter(models.Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
        
    complaint.status = models.StatusEnum.resolved
    complaint.admin_remark = remark
    db.commit()
    return {"message": "Complaint resolved successfully"}

@router.post("/applications/{app_id}/reject")
def reject_application(app_id: int, db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    app = db.query(models.Application).filter(models.Application.id == app_id).first()
    if not app or app.status != models.StatusEnum.pending:
        raise HTTPException(status_code=400, detail="Invalid application or already processed")
    app.status = models.StatusEnum.rejected
    db.commit()
    return {"message": "Application rejected"}

# ── Notifications ──────────────────────────────────────────────────────────────

@router.get("/notifications", response_model=list[schemas.NotificationResponse])
def get_all_notifications(db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    return db.query(models.Notification).order_by(models.Notification.created_at.desc()).all()

@router.post("/notifications", response_model=schemas.NotificationResponse)
def send_notification(notification: schemas.NotificationCreate, db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    db_notif = models.Notification(
        user_id=None,           # None = broadcast to all residents
        title=notification.title,
        message=notification.message
    )
    db.add(db_notif)
    db.commit()
    db.refresh(db_notif)
    return db_notif

@router.delete("/notifications/{notif_id}")
def delete_notification(notif_id: int, db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    notif = db.query(models.Notification).filter(models.Notification.id == notif_id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    db.delete(notif)
    db.commit()
    return {"message": "Notification deleted"}

# ── Mess Menu ──────────────────────────────────────────────────────────────────

@router.get("/mess", response_model=list[schemas.MessMenuResponse])
def get_mess_menu(db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    return db.query(models.MessMenu).all()

@router.post("/mess", response_model=schemas.MessMenuResponse)
def upsert_mess_menu(menu: schemas.MessMenuCreate, db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    existing = db.query(models.MessMenu).filter(models.MessMenu.day_of_week == menu.day_of_week).first()
    if existing:
        for field, value in menu.dict().items():
            setattr(existing, field, value)
        db.commit()
        db.refresh(existing)
        return existing
    db_menu = models.MessMenu(**menu.dict())
    db.add(db_menu)
    db.commit()
    db.refresh(db_menu)
    return db_menu
# ── New Admin Management Endpoints ──────────────────────────────────────────────

@router.delete("/rooms/{room_id}")
def delete_room(room_id: int, db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    room = db.query(models.Room).filter(models.Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    
    # Check if any bed is occupied
    occupied = db.query(models.BedSlot).filter(models.BedSlot.room_id == room_id, models.BedSlot.is_occupied == True).first()
    if occupied:
        raise HTTPException(status_code=400, detail="Cannot delete room with occupied beds")
        
    db.query(models.BedSlot).filter(models.BedSlot.room_id == room_id).delete()
    db.delete(room)
    db.commit()
    return {"message": "Room deleted"}

@router.put("/residents/{resident_id}")
def update_resident(resident_id: int, resident_data: schemas.UserBase, db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    resident = db.query(models.User).filter(models.User.id == resident_id, models.User.role == models.RoleEnum.student).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")
        
    for key, value in resident_data.dict().items():
        setattr(resident, key, value)
    db.commit()
    return {"message": "Resident updated"}

@router.delete("/residents/{resident_id}")
def remove_resident(resident_id: int, db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin)):
    resident = db.query(models.User).filter(models.User.id == resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")
        
    # Free up allocation
    alloc = db.query(models.Allocation).filter(models.Allocation.student_id == resident_id).first()
    if alloc:
        bed = db.query(models.BedSlot).filter(models.BedSlot.id == alloc.bed_slot_id).first()
        if bed:
            bed.is_occupied = False
        db.delete(alloc)
        
    resident.is_active = False
    db.commit()
    return {"message": "Resident deactivated successfully"}
