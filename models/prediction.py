from datetime import datetime
import json
from extensions import db

class Prediction(db.Model):
    __tablename__ = 'predictions'

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id', ondelete='CASCADE'), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    prediction_result = db.Column(db.String(50), nullable=False) # e.g. "Diabetic" or "Non-Diabetic"
    risk_level = db.Column(db.String(20), nullable=False) # Low, Medium, High
    probability = db.Column(db.Float, nullable=False) # e.g. 85.5
    input_data = db.Column(db.Text, nullable=False) # JSON string of inputs
    recommendation = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    @property
    def get_input_dict(self):
        try:
            return json.loads(self.input_data)
        except Exception:
            return {}

    def __repr__(self):
        return f"<Prediction #{self.id} Patient:{self.patient_id} Result:{self.prediction_result} Risk:{self.risk_level}>"
