from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, date
from models import RoleEnum, StatusEnum, RoomStatusEnum, ResidentCategoryEnum, PaymentStatusEnum

# Users
class UserBase(BaseModel):
    name: str
    email: EmailStr
    phone: str
    address: Optional[str] = None
    resident_id: Optional[str] = None
    allergies: Optional[str] = None
    
    # Category
    resident_category: Optional[ResidentCategoryEnum] = None
    college_name: Optional[str] = None
    department: Optional[str] = None
    semester_year: Optional[str] = None
    college_id: Optional[str] = None
    company_name: Optional[str] = None
    employee_id: Optional[str] = None
    work_location: Optional[str] = None
    shift_timing: Optional[str] = None
    guest_days: Optional[int] = None
    check_in_date: Optional[date] = None
    check_out_date: Optional[date] = None
    purpose_of_stay: Optional[str] = None
    id_proof_type: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    resident_id: Optional[str]
    role: RoleEnum
    created_at: datetime
    class Config:
        orm_mode = True

# Auth
class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class LoginData(BaseModel):
    email: EmailStr
    password: str

# Rooms
class RoomBase(BaseModel):
    room_number: str
    room_type: str
    capacity: int
    price_per_bed: float
    block: str
    floor: int
    gender_target: str
    is_ac: bool
    status: RoomStatusEnum

class RoomCreate(RoomBase):
    pass

class RoomResponse(RoomBase):
    id: int
    available_beds: int = 0
    class Config:
        orm_mode = True

# Applications
class ApplicationBase(BaseModel):
    name: str
    email: EmailStr
    phone: str
    gender: str
    address: str
    room_preference: str
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    relationship: Optional[str] = None
    allergies: Optional[str] = None
    
    # Category specific
    resident_category: ResidentCategoryEnum = ResidentCategoryEnum.student
    college_name: Optional[str] = None
    department: Optional[str] = None
    semester_year: Optional[str] = None
    college_id: Optional[str] = None
    company_name: Optional[str] = None
    employee_id: Optional[str] = None
    work_location: Optional[str] = None
    shift_timing: Optional[str] = None
    guest_days: Optional[int] = None
    check_in_date: Optional[date] = None
    check_out_date: Optional[date] = None
    purpose_of_stay: Optional[str] = None
    id_proof_type: Optional[str] = None

class ApplicationCreate(ApplicationBase):
    preferred_room_id: Optional[int] = None

class ApplicationResponse(ApplicationBase):
    id: int
    application_id: str
    preferred_room_id: Optional[int]
    status: StatusEnum
    created_at: datetime
    class Config:
        orm_mode = True

# Fees
class FeeBase(BaseModel):
    month: str
    hostel_fee: float
    mess_fee: float
    cleaning_fee: float
    is_paid: bool = False
    transaction_id: Optional[str] = None
    payment_method: Optional[str] = None
    payment_status: PaymentStatusEnum = PaymentStatusEnum.pending
    receipt_url: Optional[str] = None

class FeeCreate(FeeBase):
    student_id: int

class FeeResponse(FeeBase):
    id: int
    student_id: int
    paid_date: Optional[datetime] = None
    class Config:
        orm_mode = True

# Complaints
class ComplaintBase(BaseModel):
    title: str
    description: str

class ComplaintCreate(ComplaintBase):
    pass

class ComplaintResponse(ComplaintBase):
    id: int
    status: StatusEnum
    admin_remark: Optional[str]
    created_at: datetime
    class Config:
        orm_mode = True

# Notifications
class NotificationCreate(BaseModel):
    title: str
    message: str

class NotificationResponse(BaseModel):
    id: int
    title: str
    message: str
    is_read: bool
    created_at: datetime
    class Config:
        orm_mode = True

# Mess Menu
class MessMenuBase(BaseModel):
    day_of_week: str
    breakfast: str
    lunch: str
    snack: str
    dinner: str

class MessMenuCreate(MessMenuBase):
    pass

class MessMenuResponse(MessMenuBase):
    id: int
    class Config:
        orm_mode = True
