from flask import Blueprint, render_template, jsonify
from flask_login import login_required
from sqlalchemy import func
from extensions import db
from models import Patient, MedicalRecord, Prediction, User

analytics_bp = Blueprint('analytics', __name__, url_prefix='/analytics')

@analytics_bp.route('/')
@login_required
def index():
    total_patients = Patient.query.count()
    total_records = MedicalRecord.query.count()
    total_predictions = Prediction.query.count()
    high_risk_count = Prediction.query.filter_by(risk_level='High').count()

    return render_template('analytics/index.html',
                           total_patients=total_patients,
                           total_records=total_records,
                           total_predictions=total_predictions,
                           high_risk_count=high_risk_count)

@analytics_bp.route('/api/gender-distribution')
@login_required
def gender_distribution():
    results = db.session.query(Patient.gender, func.count(Patient.id)).group_by(Patient.gender).all()
    labels = [r[0] for r in results]
    counts = [r[1] for r in results]
    return jsonify({'labels': labels, 'data': counts})

@analytics_bp.route('/api/risk-distribution')
@login_required
def risk_distribution():
    results = db.session.query(Prediction.risk_level, func.count(Prediction.id)).group_by(Prediction.risk_level).all()
    # Ensure all risk categories exist
    risk_dict = {'Low': 0, 'Medium': 0, 'High': 0}
    for r in results:
        risk_dict[r[0]] = r[1]
    return jsonify({'labels': list(risk_dict.keys()), 'data': list(risk_dict.values())})

@analytics_bp.route('/api/age-distribution')
@login_required
def age_distribution():
    patients = Patient.query.all()
    brackets = {'< 30': 0, '30 - 45': 0, '46 - 60': 0, '60+': 0}
    for p in patients:
        if p.age < 30:
            brackets['< 30'] += 1
        elif p.age <= 45:
            brackets['30 - 45'] += 1
        elif p.age <= 60:
            brackets['46 - 60'] += 1
        else:
            brackets['60+'] += 1
    return jsonify({'labels': list(brackets.keys()), 'data': list(brackets.values())})

@analytics_bp.route('/api/doctor-stats')
@login_required
def doctor_stats():
    doctors = User.query.filter_by(role='doctor').all()
    labels = []
    patient_counts = []
    prediction_counts = []
    for d in doctors:
        labels.append(d.name)
        patient_counts.append(Patient.query.filter_by(doctor_id=d.id).count())
        prediction_counts.append(Prediction.query.filter_by(doctor_id=d.id).count())

    return jsonify({
        'labels': labels,
        'patients': patient_counts,
        'predictions': prediction_counts
    })
