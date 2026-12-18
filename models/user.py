from datetime import datetime
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash
from extensions import db

class User(UserMixin, db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='doctor') # 'admin' or 'doctor'
    is_approved = db.Column(db.Boolean, default=True) # Admin approves doctors
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    patients = db.relationship('Patient', backref='assigned_doctor', lazy=True, foreign_keys='Patient.doctor_id')
    medical_records = db.relationship('MedicalRecord', backref='doctor', lazy=True, foreign_keys='MedicalRecord.doctor_id')
    predictions = db.relationship('Prediction', backref='doctor', lazy=True, foreign_keys='Prediction.doctor_id')

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    @property
    def is_admin(self):
        return self.role == 'admin'

    @property
    def is_doctor(self):
        return self.role == 'doctor'

    def __repr__(self):
        return f"<User {self.email} ({self.role})>"
