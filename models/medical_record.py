from datetime import datetime, date
from extensions import db

class MedicalRecord(db.Model):
    __tablename__ = 'medical_records'

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id', ondelete='CASCADE'), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    visit_date = db.Column(db.Date, nullable=False, default=date.today)
    symptoms = db.Column(db.Text, nullable=False)
    diagnosis = db.Column(db.Text, nullable=False)
    medicines = db.Column(db.Text, nullable=True)
    blood_pressure = db.Column(db.String(20), nullable=True) # e.g. "120/80"
    sugar_level = db.Column(db.Float, nullable=True) # e.g. mg/dL
    temperature = db.Column(db.Float, nullable=True) # e.g. °F / °C
    heart_rate = db.Column(db.Integer, nullable=True) # bpm
    doctor_notes = db.Column(db.Text, nullable=True)
    treatment_plan = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<MedicalRecord #{self.id} Patient:{self.patient_id} Date:{self.visit_date}>"
