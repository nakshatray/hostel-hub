from database import SessionLocal, engine
from sqlalchemy import text
import models

def seed():
    db = SessionLocal()
    try:
        # Clear existing data
        print("Clearing existing rooms and beds...")
        db.execute(text("SET FOREIGN_KEY_CHECKS = 0"))
        db.execute(text("TRUNCATE TABLE bed_slots"))
        db.execute(text("TRUNCATE TABLE rooms"))
        db.execute(text("SET FOREIGN_KEY_CHECKS = 1"))
        db.commit()
        # Blocks: A (Female), B (Male)
        blocks = [
            {"name": "A", "gender": "Female"},
            {"name": "B", "gender": "Male"}
        ]
        
        # Room Types and Floors
        types = [
            {"type": "Single Sharing", "floor": 3, "capacity": 1, "price": 8000},
            {"type": "Dual Sharing", "floor": 2, "capacity": 2, "price": 6000},
            {"type": "4 Members Sharing", "floor": 1, "capacity": 4, "price": 4500}
        ]
        
        for block in blocks:
            for t in types:
                # Create 5 rooms per type per block
                for i in range(1, 6):
                    room_no = f"{block['name']}{t['floor']}{i:02d}"
                    
                    # Randomize AC and Status for variety
                    is_ac = True if i % 2 == 0 else False
                    status = models.RoomStatusEnum.available
                    if i == 4: status = models.RoomStatusEnum.reserved
                    if i == 5: status = models.RoomStatusEnum.maintenance

                    room = models.Room(
                        room_number=room_no,
                        room_type=t['type'],
                        capacity=t['capacity'],
                        price_per_bed=t['price'] + (1000 if is_ac else 0),
                        block=block['name'],
                        floor=t['floor'],
                        gender_target=block['gender'],
                        is_ac=is_ac,
                        status=status
                    )
                    db.add(room)
                    db.flush()
                    
                    # Add Bed Slots
                    for b in range(1, t['capacity'] + 1):
                        bed = models.BedSlot(room_id=room.id, bed_number=b)
                        db.add(bed)
        
        db.commit()
        print("Success: Fresh rooms and beds seeded!")
    except Exception as e:
        db.rollback()
        print(f"Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed()
