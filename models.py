from sqlalchemy import Column, Integer, String, Boolean, Float, ForeignKey, DateTime, Enum, Date, Text
from sqlalchemy.orm import relationship
import enum
from database import Base
import datetime

class RoleEnum(str, enum.Enum):
    admin = "admin"
    student = "student"

class StatusEnum(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
    resolved = "resolved"
    in_progress = "in_progress"

class RoomStatusEnum(str, enum.Enum):
    available = "available"
    occupied = "occupied"
    reserved = "reserved"
    maintenance = "maintenance"

class ResidentCategoryEnum(str, enum.Enum):
    student = "student"
    employee = "employee"
    guest = "guest"

class PaymentStatusEnum(str, enum.Enum):
    pending = "pending"
    completed = "completed"
    failed = "failed"

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    resident_id = Column(String(50), unique=True, index=True, nullable=True) # RES001, null for admins
    name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    phone = Column(String(20), nullable=False)
    address = Column(Text, nullable=True)
    allergies = Column(Text, nullable=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(Enum(RoleEnum), default=RoleEnum.student)
    is_super_admin = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Resident Category System
    resident_category = Column(Enum(ResidentCategoryEnum), nullable=True)
    # Student specific
    college_name = Column(String(200), nullable=True)
    department = Column(String(100), nullable=True)
    semester_year = Column(String(50), nullable=True)
    college_id = Column(String(100), nullable=True)
    # Employee specific
    company_name = Column(String(200), nullable=True)
    employee_id = Column(String(100), nullable=True)
    work_location = Column(String(200), nullable=True)
    shift_timing = Column(String(100), nullable=True)
    # Guest specific
    guest_days = Column(Integer, nullable=True)
    check_in_date = Column(Date, nullable=True)
    check_out_date = Column(Date, nullable=True)
    purpose_of_stay = Column(String(200), nullable=True)
    id_proof_type = Column(String(100), nullable=True)

    allocations = relationship("Allocation", back_populates="student")
    fees = relationship("Fee", back_populates="student")
    complaints = relationship("Complaint", back_populates="student")

class Room(Base):
    __tablename__ = "rooms"
    id = Column(Integer, primary_key=True, index=True)
    room_number = Column(String(20), unique=True, index=True, nullable=False) # A101, B202
    room_type = Column(String(50), nullable=False) # Single Sharing, Dual Sharing, 4 Members Sharing
    capacity = Column(Integer, nullable=False)
    price_per_bed = Column(Float, nullable=False)
    block = Column(String(10), nullable=False, default="A") # A or B
    floor = Column(Integer, nullable=False, default=1)
    gender_target = Column(String(10), nullable=False, default="Female") # Male or Female
    is_ac = Column(Boolean, default=True)
    status = Column(Enum(RoomStatusEnum), default=RoomStatusEnum.available)
    
    bed_slots = relationship("BedSlot", back_populates="room")

class BedSlot(Base):
    __tablename__ = "bed_slots"
    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    bed_number = Column(Integer, nullable=False) # 1, 2, 3, 4
    is_occupied = Column(Boolean, default=False)

    room = relationship("Room", back_populates="bed_slots")
    allocation = relationship("Allocation", back_populates="bed_slot", uselist=False)

class Application(Base):
    __tablename__ = "applications"
    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(String(50), unique=True, index=True, nullable=False) # APP001
    name = Column(String(100), nullable=False)
    email = Column(String(100), nullable=False)
    phone = Column(String(20), nullable=False)
    gender = Column(String(10), nullable=False, default="Female")
    address = Column(Text, nullable=False)
    room_preference = Column(String(50), nullable=False)
    preferred_room_id = Column(Integer, ForeignKey("rooms.id"), nullable=True)
    emergency_contact_name = Column(String(100), nullable=True)
    emergency_contact_phone = Column(String(20), nullable=True)
    relationship = Column(String(50), nullable=True)
    allergies = Column(Text, nullable=True)
    status = Column(Enum(StatusEnum), default=StatusEnum.pending)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Resident Category System
    resident_category = Column(Enum(ResidentCategoryEnum), nullable=False, default=ResidentCategoryEnum.student)
    # Student specific
    college_name = Column(String(200), nullable=True)
    department = Column(String(100), nullable=True)
    semester_year = Column(String(50), nullable=True)
    college_id = Column(String(100), nullable=True)
    # Employee specific
    company_name = Column(String(200), nullable=True)
    employee_id = Column(String(100), nullable=True)
    work_location = Column(String(200), nullable=True)
    shift_timing = Column(String(100), nullable=True)
    # Guest specific
    guest_days = Column(Integer, nullable=True)
    check_in_date = Column(Date, nullable=True)
    check_out_date = Column(Date, nullable=True)
    purpose_of_stay = Column(String(200), nullable=True)
    id_proof_type = Column(String(100), nullable=True)

class Allocation(Base):
    __tablename__ = "allocations"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    bed_slot_id = Column(Integer, ForeignKey("bed_slots.id"), unique=True, nullable=False)
    allocated_date = Column(DateTime, default=datetime.datetime.utcnow)

    student = relationship("User", back_populates="allocations")
    bed_slot = relationship("BedSlot", back_populates="allocation")

class Fee(Base):
    __tablename__ = "fees"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    month = Column(String(20), nullable=False) # e.g., "January 2026"
    hostel_fee = Column(Float, nullable=False)
    mess_fee = Column(Float, nullable=False)
    cleaning_fee = Column(Float, nullable=False)
    is_paid = Column(Boolean, default=False)
    transaction_id = Column(String(100), nullable=True)
    paid_date = Column(DateTime, nullable=True)
    
    # Advanced Payment Tracking
    payment_method = Column(String(100), nullable=True)
    payment_status = Column(Enum(PaymentStatusEnum), default=PaymentStatusEnum.pending)
    receipt_url = Column(String(255), nullable=True)

    student = relationship("User", back_populates="fees")

class Complaint(Base):
    __tablename__ = "complaints"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    status = Column(Enum(StatusEnum), default=StatusEnum.pending)
    admin_remark = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    student = relationship("User", back_populates="complaints")

class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True) # Null for broadcast
    title = Column(String(100), nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class MessMenu(Base):
    __tablename__ = "mess_menu"
    id = Column(Integer, primary_key=True, index=True)
    day_of_week = Column(String(20), unique=True, nullable=False) # Monday, Tuesday...
    breakfast = Column(Text, nullable=False)
    lunch = Column(Text, nullable=False)
    snack = Column(Text, nullable=False)
    dinner = Column(Text, nullable=False)
