from flask import Blueprint, render_template, redirect, url_for, flash
from flask_login import login_required, current_user
from models import Patient, MedicalRecord, Prediction
from services.auth_service import doctor_required

doctor_bp = Blueprint('doctor', __name__, url_prefix='/doctor')

@doctor_bp.route('/dashboard')
@login_required
@doctor_required
def dashboard():
    # Patients assigned to doctor or all patients if unassigned
    my_patients = Patient.query.filter((Patient.doctor_id == current_user.id) | (Patient.doctor_id == None)).order_by(Patient.created_at.desc()).all()
    my_records = MedicalRecord.query.filter_by(doctor_id=current_user.id).order_by(MedicalRecord.visit_date.desc()).all()
    my_predictions = Prediction.query.filter_by(doctor_id=current_user.id).order_by(Prediction.created_at.desc()).all()

    high_risk_predictions = [p for p in my_predictions if p.risk_level == 'High']

    return render_template('doctor/dashboard.html',
                           patients=my_patients[:5],
                           total_patients=len(my_patients),
                           total_records=len(my_records),
                           total_predictions=len(my_predictions),
                           high_risk_count=len(high_risk_predictions),
                           recent_records=my_records[:5],
                           recent_predictions=my_predictions[:5])
