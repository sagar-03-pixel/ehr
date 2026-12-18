from datetime import datetime
import uuid
from extensions import db

class Patient(db.Model):
    __tablename__ = 'patients'

    id = db.Column(db.Integer, primary_key=True)
    patient_code = db.Column(db.String(20), unique=True, nullable=False, default=lambda: f"PAT-{uuid.uuid4().hex[:8].upper()}")
    name = db.Column(db.String(100), nullable=False)
    age = db.Column(db.Integer, nullable=False)
    gender = db.Column(db.String(10), nullable=False) # Male, Female, Other
    phone = db.Column(db.String(20), nullable=False)
    email = db.Column(db.String(120), nullable=True)
    address = db.Column(db.Text, nullable=True)
    blood_group = db.Column(db.String(5), nullable=True) # A+, O+, B-, etc.
    height = db.Column(db.Float, nullable=True) # in cm
    weight = db.Column(db.Float, nullable=True) # in kg
    emergency_contact = db.Column(db.String(20), nullable=True)
    doctor_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    medical_records = db.relationship('MedicalRecord', backref='patient', cascade='all, delete-orphan', lazy=True, order_by='desc(MedicalRecord.visit_date)')
    predictions = db.relationship('Prediction', backref='patient', cascade='all, delete-orphan', lazy=True, order_by='desc(Prediction.created_at)')

    @property
    def bmi(self):
        if self.height and self.weight and self.height > 0:
            height_m = self.height / 100.0
            return round(self.weight / (height_m ** 2), 1)
        return None

    def __repr__(self):
        return f"<Patient {self.patient_code} - {self.name}>"
