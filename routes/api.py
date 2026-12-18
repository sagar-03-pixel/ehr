import json
import os
from datetime import date, datetime, timedelta
from functools import wraps

from flask import Blueprint, current_app, jsonify, request, send_file
from flask_login import current_user, login_required, login_user, logout_user
from sqlalchemy import func

from ai.predict import get_model_and_scaler, predict_disease_risk
from extensions import csrf, db
from models import MedicalRecord, Patient, Prediction, User

api_bp = Blueprint('api', __name__, url_prefix='/api')
csrf.exempt(api_bp)


def _api_admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not current_user.is_authenticated:
            return jsonify({'success': False, 'message': 'Authentication required.'}), 401
        if not current_user.is_admin:
            return jsonify({'success': False, 'message': 'Administrator privileges required.'}), 403
        return fn(*args, **kwargs)

    return wrapper


def _serialize_user(user: User) -> dict:
    return {
        'id': user.id,
        'name': user.name,
        'email': user.email,
        'role': user.role,
        'is_approved': bool(user.is_approved),
        'created_at': user.created_at.isoformat() if user.created_at else None,
    }


def _serialize_record(record: MedicalRecord) -> dict:
    return {
        'id': record.id,
        'patient_id': record.patient_id,
        'patient_name': record.patient.name if record.patient else 'Unknown',
        'patient_code': record.patient.patient_code if record.patient else '',
        'doctor_id': record.doctor_id,
        'doctor_name': record.doctor.name if record.doctor else 'Unknown',
        'visit_date': record.visit_date.isoformat() if record.visit_date else None,
        'symptoms': record.symptoms,
        'diagnosis': record.diagnosis,
        'medicines': record.medicines or '',
        'blood_pressure': record.blood_pressure or '',
        'sugar_level': record.sugar_level,
        'temperature': record.temperature,
        'heart_rate': record.heart_rate,
        'doctor_notes': record.doctor_notes or '',
        'treatment_plan': record.treatment_plan or '',
        'created_at': record.created_at.isoformat() if record.created_at else None,
    }


def _serialize_prediction(pred: Prediction) -> dict:
    return {
        'id': pred.id,
        'patient_id': pred.patient_id,
        'patient_name': pred.patient.name if pred.patient else 'Unknown',
        'patient_code': pred.patient.patient_code if pred.patient else '',
        'doctor_id': pred.doctor_id,
        'doctor_name': pred.doctor.name if pred.doctor else 'Unknown',
        'prediction_result': pred.prediction_result,
        'risk_level': pred.risk_level,
        'probability': round(float(pred.probability), 1),
        'input_data': pred.get_input_dict,
        'recommendation': pred.recommendation or '',
        'created_at': pred.created_at.isoformat() if pred.created_at else None,
    }


def _serialize_patient(patient: Patient, include_details: bool = False) -> dict:
    latest_pred = patient.predictions[0] if patient.predictions else None
    latest_rec = patient.medical_records[0] if patient.medical_records else None

    data = {
        'id': patient.id,
        'patient_code': patient.patient_code,
        'name': patient.name,
        'age': patient.age,
        'gender': patient.gender,
        'phone': patient.phone,
        'email': patient.email or '',
        'address': patient.address or '',
        'blood_group': patient.blood_group or '',
        'height': patient.height,
        'weight': patient.weight,
        'bmi': patient.bmi,
        'emergency_contact': patient.emergency_contact or '',
        'doctor_id': patient.doctor_id,
        'doctor_name': patient.assigned_doctor.name if patient.assigned_doctor else 'Unassigned',
        'latest_risk': latest_pred.risk_level if latest_pred else 'Low',
        'latest_probability': round(float(latest_pred.probability), 1) if latest_pred else None,
        'latest_diagnosis': latest_rec.diagnosis if latest_rec else 'Routine Evaluation',
        'last_visit': latest_rec.visit_date.isoformat() if latest_rec and latest_rec.visit_date else (
            patient.created_at.date().isoformat() if patient.created_at else None
        ),
        'latest_vitals': {
            'blood_pressure': latest_rec.blood_pressure if latest_rec and latest_rec.blood_pressure else '120/80',
            'sugar_level': latest_rec.sugar_level if latest_rec and latest_rec.sugar_level is not None else 100,
            'temperature': latest_rec.temperature if latest_rec and latest_rec.temperature is not None else 98.6,
            'heart_rate': latest_rec.heart_rate if latest_rec and latest_rec.heart_rate is not None else 74,
        },
        'records_count': len(patient.medical_records),
        'predictions_count': len(patient.predictions),
        'created_at': patient.created_at.isoformat() if patient.created_at else None,
    }

    if include_details:
        data['medical_records'] = [_serialize_record(r) for r in patient.medical_records]
        data['predictions'] = [_serialize_prediction(p) for p in patient.predictions]

    return data


def _parse_float(val, default=None):
    if val is None or val == '':
        return default
    try:
        return float(val)
    except (ValueError, TypeError):
        return default


def _parse_int(val, default=None):
    if val is None or val == '':
        return default
    try:
        return int(float(val))
    except (ValueError, TypeError):
        return default


def _parse_date(val):
    if not val:
        return date.today()
    if isinstance(val, date):
        return val
    try:
        return datetime.strptime(str(val)[:10], '%Y-%m-%d').date()
    except ValueError:
        return date.today()


# ---------------------------------------------------------------------------
# Health Check
# ---------------------------------------------------------------------------

@api_bp.route('/health', methods=['GET'])
def health_check():
    db_ok = True
    try:
        db.session.execute(db.text('SELECT 1'))
    except Exception:
        db_ok = False

    model_ok = True
    try:
        get_model_and_scaler()
    except Exception:
        model_ok = False

    status = 'ok' if (db_ok and model_ok) else 'degraded'
    return jsonify({
        'status': status,
        'database': 'connected' if db_ok else 'error',
        'model_loaded': model_ok,
    }), 200 if db_ok else 500


# ---------------------------------------------------------------------------
# Authentication & Profile
# ---------------------------------------------------------------------------

@api_bp.route('/login', methods=['POST'])
def api_login():
    data = request.get_json(silent=True) or {}
    email = (data.get('email') or '').lower().strip()
    password = data.get('password') or ''
    remember = bool(data.get('remember', False))

    if not email or not password:
        return jsonify({'success': False, 'message': 'Email and password are required.'}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({'success': False, 'message': 'Invalid email or password.'}), 401

    if not user.is_approved:
        return jsonify({
            'success': False,
            'message': 'Your doctor account is pending administrator approval.'
        }), 403

    login_user(user, remember=remember)
    user_data = _serialize_user(user)
    return jsonify({
        'success': True,
        'role': user.role,
        'name': user.name,
        'user': user_data,
    })


@api_bp.route('/register', methods=['POST'])
def api_register():
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip()
    email = (data.get('email') or '').lower().strip()
    password = data.get('password') or ''

    if len(name) < 2:
        return jsonify({'success': False, 'message': 'Name must be at least 2 characters.'}), 400
    if not email or '@' not in email:
        return jsonify({'success': False, 'message': 'Please provide a valid email address.'}), 400
    if len(password) < 6:
        return jsonify({'success': False, 'message': 'Password must be at least 6 characters.'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'success': False, 'message': 'An account with this email already exists.'}), 409

    user = User(
        name=name,
        email=email,
        role='doctor',
        is_approved=True,
    )
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    return jsonify({
        'success': True,
        'message': 'Doctor account created successfully! You can now sign in.',
        'user': _serialize_user(user),
    }), 201


@api_bp.route('/logout', methods=['POST'])
def api_logout():
    if current_user.is_authenticated:
        logout_user()
    return jsonify({'success': True, 'message': 'Logged out successfully.'})


@api_bp.route('/me', methods=['GET'])
def api_me():
    if not current_user.is_authenticated:
        return jsonify({'authenticated': False, 'user': None}), 401
    return jsonify({'authenticated': True, 'user': _serialize_user(current_user)})


@api_bp.route('/profile', methods=['PUT'])
@login_required
def api_update_profile():
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip()
    email = (data.get('email') or '').lower().strip()

    if len(name) < 2:
        return jsonify({'success': False, 'message': 'Name must be at least 2 characters.'}), 400
    if not email or '@' not in email:
        return jsonify({'success': False, 'message': 'Valid email is required.'}), 400

    existing = User.query.filter(User.email == email, User.id != current_user.id).first()
    if existing:
        return jsonify({'success': False, 'message': 'Email is already in use by another account.'}), 409

    current_user.name = name
    current_user.email = email
    db.session.commit()
    return jsonify({'success': True, 'message': 'Profile updated successfully.', 'user': _serialize_user(current_user)})


@api_bp.route('/password', methods=['PUT'])
@login_required
def api_change_password():
    data = request.get_json(silent=True) or {}
    current_pw = data.get('current_password') or ''
    new_pw = data.get('new_password') or ''

    if not current_user.check_password(current_pw):
        return jsonify({'success': False, 'message': 'Current password is incorrect.'}), 400
    if len(new_pw) < 6:
        return jsonify({'success': False, 'message': 'New password must be at least 6 characters.'}), 400

    current_user.set_password(new_pw)
    db.session.commit()
    return jsonify({'success': True, 'message': 'Password updated successfully.'})


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------

@api_bp.route('/dashboard', methods=['GET'])
@login_required
def api_dashboard():
    total_patients = Patient.query.count()
    total_doctors = User.query.filter_by(role='doctor', is_approved=True).count()
    pending_doctors = User.query.filter_by(role='doctor', is_approved=False).count()
    total_records = MedicalRecord.query.count()
    total_predictions = Prediction.query.count()
    high_risk_count = Prediction.query.filter_by(risk_level='High').count()

    # Risk distribution
    risk_rows = db.session.query(Prediction.risk_level, func.count(Prediction.id)).group_by(Prediction.risk_level).all()
    risk_dist = {'Low': 0, 'Medium': 0, 'High': 0}
    for level, count in risk_rows:
        if level in risk_dist:
            risk_dist[level] = count

    # Gender distribution
    gender_rows = db.session.query(Patient.gender, func.count(Patient.id)).group_by(Patient.gender).all()
    gender_dist = {g: c for g, c in gender_rows}

    # Activity / Visits trend across last 6 months from records + predictions
    today = date.today()
    month_buckets = []
    for offset in range(5, -1, -1):
        # Simple month subtraction
        year = today.year
        month = today.month - offset
        while month <= 0:
            month += 12
            year -= 1
        label = date(year, month, 1).strftime('%b')
        month_buckets.append((year, month, label))

    all_records = MedicalRecord.query.all()
    all_predictions = Prediction.query.all()

    trend_labels = [b[2] for b in month_buckets]
    trend_visits = []
    trend_predictions = []
    for y, m, _ in month_buckets:
        rec_c = sum(1 for r in all_records if r.visit_date and r.visit_date.year == y and r.visit_date.month == m)
        pred_c = sum(1 for p in all_predictions if p.created_at and p.created_at.year == y and p.created_at.month == m)
        trend_visits.append(rec_c)
        trend_predictions.append(pred_c)

    recent_patients = Patient.query.order_by(Patient.created_at.desc()).limit(6).all()
    recent_predictions = Prediction.query.order_by(Prediction.created_at.desc()).limit(5).all()
    recent_records = MedicalRecord.query.order_by(MedicalRecord.visit_date.desc(), MedicalRecord.id.desc()).limit(5).all()

    return jsonify({
        'patients': total_patients,
        'doctors': total_doctors,
        'pending_doctors': pending_doctors,
        'records': total_records,
        'predictions': total_predictions,
        'high_risk_count': high_risk_count,
        'risk_distribution': risk_dist,
        'gender_distribution': gender_dist,
        'visits_trend': {
            'labels': trend_labels,
            'visits': trend_visits,
            'predictions': trend_predictions,
        },
        'recent_patients': [_serialize_patient(p) for p in recent_patients],
        'recent_predictions': [_serialize_prediction(p) for p in recent_predictions],
        'recent_records': [_serialize_record(r) for r in recent_records],
    })


# ---------------------------------------------------------------------------
# Patients CRUD & Doctors Lookup
# ---------------------------------------------------------------------------

@api_bp.route('/doctors', methods=['GET'])
@login_required
def api_doctors_list():
    doctors = User.query.filter_by(role='doctor', is_approved=True).order_by(User.name.asc()).all()
    return jsonify({'items': [_serialize_user(d) for d in doctors]})


@api_bp.route('/patients', methods=['GET'])
@login_required
def api_patients_list():
    search = (request.args.get('q') or '').strip()
    gender = (request.args.get('gender') or '').strip()
    risk = (request.args.get('risk') or '').strip()
    doctor_id = request.args.get('doctor_id', type=int)

    query = Patient.query
    if search:
        like = f'%{search}%'
        query = query.filter(
            (Patient.name.ilike(like))
            | (Patient.patient_code.ilike(like))
            | (Patient.phone.ilike(like))
            | (Patient.email.ilike(like))
        )
    if gender in ('Male', 'Female', 'Other'):
        query = query.filter(Patient.gender == gender)
    if doctor_id:
        query = query.filter(Patient.doctor_id == doctor_id)

    patients = query.order_by(Patient.created_at.desc()).all()
    serialized = [_serialize_patient(p) for p in patients]

    if risk in ('Low', 'Medium', 'High'):
        serialized = [p for p in serialized if p['latest_risk'] == risk]

    return jsonify({'items': serialized, 'total': len(serialized)})


@api_bp.route('/patients', methods=['POST'])
@login_required
def api_patients_create():
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip()
    age = _parse_int(data.get('age'))
    gender = (data.get('gender') or 'Male').strip()
    phone = (data.get('phone') or '').strip()

    if len(name) < 2:
        return jsonify({'success': False, 'message': 'Patient name must be at least 2 characters.'}), 400
    if age is None or age < 0 or age > 120:
        return jsonify({'success': False, 'message': 'Age must be between 0 and 120.'}), 400
    if gender not in ('Male', 'Female', 'Other'):
        return jsonify({'success': False, 'message': 'Invalid gender selection.'}), 400
    if len(phone) < 7:
        return jsonify({'success': False, 'message': 'Valid phone number is required.'}), 400

    doc_id = _parse_int(data.get('doctor_id'))
    if not doc_id and current_user.is_doctor:
        doc_id = current_user.id

    patient = Patient(
        name=name,
        age=age,
        gender=gender,
        phone=phone,
        email=(data.get('email') or '').strip() or None,
        address=(data.get('address') or '').strip() or None,
        blood_group=(data.get('blood_group') or '').strip() or None,
        height=_parse_float(data.get('height')),
        weight=_parse_float(data.get('weight')),
        emergency_contact=(data.get('emergency_contact') or '').strip() or None,
        doctor_id=doc_id,
    )
    db.session.add(patient)
    db.session.commit()

    return jsonify({
        'success': True,
        'message': f'Patient {patient.name} registered successfully.',
        'item': _serialize_patient(patient),
    }), 201


@api_bp.route('/patients/<int:patient_id>', methods=['GET'])
@login_required
def api_patient_detail(patient_id):
    patient = Patient.query.get_or_404(patient_id)
    return jsonify({'item': _serialize_patient(patient, include_details=True)})


@api_bp.route('/patients/<int:patient_id>', methods=['PUT'])
@login_required
def api_patient_update(patient_id):
    patient = Patient.query.get_or_404(patient_id)
    data = request.get_json(silent=True) or {}

    name = (data.get('name') if 'name' in data else patient.name) or ''
    name = name.strip()
    age = _parse_int(data.get('age'), patient.age)
    gender = (data.get('gender') if 'gender' in data else patient.gender) or patient.gender
    phone = (data.get('phone') if 'phone' in data else patient.phone) or ''
    phone = phone.strip()

    if len(name) < 2:
        return jsonify({'success': False, 'message': 'Patient name must be at least 2 characters.'}), 400
    if age is None or age < 0 or age > 120:
        return jsonify({'success': False, 'message': 'Age must be between 0 and 120.'}), 400
    if gender not in ('Male', 'Female', 'Other'):
        return jsonify({'success': False, 'message': 'Invalid gender selection.'}), 400
    if len(phone) < 7:
        return jsonify({'success': False, 'message': 'Valid phone number is required.'}), 400

    patient.name = name
    patient.age = age
    patient.gender = gender
    patient.phone = phone
    if 'email' in data:
        patient.email = (data.get('email') or '').strip() or None
    if 'address' in data:
        patient.address = (data.get('address') or '').strip() or None
    if 'blood_group' in data:
        patient.blood_group = (data.get('blood_group') or '').strip() or None
    if 'height' in data:
        patient.height = _parse_float(data.get('height'))
    if 'weight' in data:
        patient.weight = _parse_float(data.get('weight'))
    if 'emergency_contact' in data:
        patient.emergency_contact = (data.get('emergency_contact') or '').strip() or None
    if 'doctor_id' in data:
        patient.doctor_id = _parse_int(data.get('doctor_id'))

    db.session.commit()
    return jsonify({
        'success': True,
        'message': f'Patient {patient.name} updated successfully.',
        'item': _serialize_patient(patient, include_details=True),
    })


@api_bp.route('/patients/<int:patient_id>', methods=['DELETE'])
@login_required
def api_patient_delete(patient_id):
    patient = Patient.query.get_or_404(patient_id)
    name = patient.name
    db.session.delete(patient)
    db.session.commit()
    return jsonify({'success': True, 'message': f'Patient {name} deleted.'})


# ---------------------------------------------------------------------------
# Medical Records CRUD
# ---------------------------------------------------------------------------

@api_bp.route('/records', methods=['GET'])
@login_required
def api_records_list():
    search = (request.args.get('q') or '').strip().lower()
    patient_id = request.args.get('patient_id', type=int)

    query = MedicalRecord.query
    if patient_id:
        query = query.filter(MedicalRecord.patient_id == patient_id)

    records = query.order_by(MedicalRecord.visit_date.desc(), MedicalRecord.id.desc()).all()
    items = [_serialize_record(r) for r in records]

    if search:
        items = [
            r for r in items
            if search in r['diagnosis'].lower()
            or search in r['symptoms'].lower()
            or search in r['patient_name'].lower()
            or search in r['patient_code'].lower()
            or search in r['medicines'].lower()
        ]

    return jsonify({'items': items, 'total': len(items)})


@api_bp.route('/records', methods=['POST'])
@login_required
def api_records_create():
    data = request.get_json(silent=True) or {}
    patient_id = _parse_int(data.get('patient_id'))
    if not patient_id:
        return jsonify({'success': False, 'message': 'Patient selection is required.'}), 400

    patient = Patient.query.get_or_404(patient_id)
    symptoms = (data.get('symptoms') or '').strip()
    diagnosis = (data.get('diagnosis') or '').strip()

    if len(symptoms) < 3:
        return jsonify({'success': False, 'message': 'Symptoms must be at least 3 characters.'}), 400
    if len(diagnosis) < 3:
        return jsonify({'success': False, 'message': 'Diagnosis must be at least 3 characters.'}), 400

    doctor_id = current_user.id if current_user.is_doctor else (patient.doctor_id or current_user.id)

    record = MedicalRecord(
        patient_id=patient.id,
        doctor_id=doctor_id,
        visit_date=_parse_date(data.get('visit_date')),
        symptoms=symptoms,
        diagnosis=diagnosis,
        medicines=(data.get('medicines') or '').strip() or None,
        blood_pressure=(data.get('blood_pressure') or '').strip() or None,
        sugar_level=_parse_float(data.get('sugar_level')),
        temperature=_parse_float(data.get('temperature')),
        heart_rate=_parse_int(data.get('heart_rate')),
        doctor_notes=(data.get('doctor_notes') or '').strip() or None,
        treatment_plan=(data.get('treatment_plan') or '').strip() or None,
    )
    db.session.add(record)
    db.session.commit()

    return jsonify({
        'success': True,
        'message': 'Medical record saved successfully.',
        'item': _serialize_record(record),
    }), 201


@api_bp.route('/records/<int:record_id>', methods=['PUT'])
@login_required
def api_records_update(record_id):
    record = MedicalRecord.query.get_or_404(record_id)
    data = request.get_json(silent=True) or {}

    if 'visit_date' in data:
        record.visit_date = _parse_date(data.get('visit_date'))
    if 'symptoms' in data:
        val = (data.get('symptoms') or '').strip()
        if len(val) < 3:
            return jsonify({'success': False, 'message': 'Symptoms must be at least 3 characters.'}), 400
        record.symptoms = val
    if 'diagnosis' in data:
        val = (data.get('diagnosis') or '').strip()
        if len(val) < 3:
            return jsonify({'success': False, 'message': 'Diagnosis must be at least 3 characters.'}), 400
        record.diagnosis = val
    if 'medicines' in data:
        record.medicines = (data.get('medicines') or '').strip() or None
    if 'blood_pressure' in data:
        record.blood_pressure = (data.get('blood_pressure') or '').strip() or None
    if 'sugar_level' in data:
        record.sugar_level = _parse_float(data.get('sugar_level'))
    if 'temperature' in data:
        record.temperature = _parse_float(data.get('temperature'))
    if 'heart_rate' in data:
        record.heart_rate = _parse_int(data.get('heart_rate'))
    if 'doctor_notes' in data:
        record.doctor_notes = (data.get('doctor_notes') or '').strip() or None
    if 'treatment_plan' in data:
        record.treatment_plan = (data.get('treatment_plan') or '').strip() or None

    db.session.commit()
    return jsonify({
        'success': True,
        'message': 'Medical record updated.',
        'item': _serialize_record(record),
    })


@api_bp.route('/records/<int:record_id>', methods=['DELETE'])
@login_required
def api_records_delete(record_id):
    record = MedicalRecord.query.get_or_404(record_id)
    db.session.delete(record)
    db.session.commit()
    return jsonify({'success': True, 'message': 'Medical record deleted.'})


# ---------------------------------------------------------------------------
# AI Disease Risk Prediction & History
# ---------------------------------------------------------------------------

@api_bp.route('/predict', methods=['POST'])
@login_required
def api_predict():
    data = request.get_json(silent=True) or {}
    patient_id = _parse_int(data.get('patient_id'))
    if not patient_id:
        return jsonify({'success': False, 'message': 'Please select a patient.'}), 400

    patient = Patient.query.get_or_404(patient_id)

    input_dict = {
        'pregnancies': _parse_int(data.get('pregnancies'), 0),
        'glucose': _parse_float(data.get('glucose'), 120.0),
        'blood_pressure': _parse_float(data.get('blood_pressure'), 75.0),
        'skin_thickness': _parse_float(data.get('skin_thickness'), 22.0),
        'insulin': _parse_float(data.get('insulin'), 90.0),
        'bmi': _parse_float(data.get('bmi'), patient.bmi or 25.0),
        'diabetes_pedigree': _parse_float(data.get('diabetes_pedigree'), 0.45),
        'age': _parse_int(data.get('age'), patient.age),
    }

    result_data = predict_disease_risk(input_dict)

    prediction = Prediction(
        patient_id=patient.id,
        doctor_id=current_user.id if current_user.is_doctor else (patient.doctor_id or current_user.id),
        prediction_result=result_data['result'],
        risk_level=result_data['risk_level'],
        probability=result_data['probability'],
        input_data=json.dumps(input_dict),
        recommendation=result_data['recommendation'],
    )
    db.session.add(prediction)
    db.session.commit()

    return jsonify({
        'success': True,
        'message': 'AI risk assessment completed and saved.',
        'prediction': _serialize_prediction(prediction),
        'contributing_factors': result_data['contributing_factors'],
        'recommendations': result_data['recommendations'],
    }), 201


@api_bp.route('/predictions', methods=['GET'])
@login_required
def api_predictions_history():
    risk = (request.args.get('risk') or '').strip()
    patient_id = request.args.get('patient_id', type=int)

    query = Prediction.query
    if risk in ('Low', 'Medium', 'High'):
        query = query.filter_by(risk_level=risk)
    if patient_id:
        query = query.filter_by(patient_id=patient_id)

    preds = query.order_by(Prediction.created_at.desc()).all()
    return jsonify({'items': [_serialize_prediction(p) for p in preds], 'total': len(preds)})


# ---------------------------------------------------------------------------
# Analytics
# ---------------------------------------------------------------------------

@api_bp.route('/analytics', methods=['GET'])
@login_required
def api_analytics():
    range_param = request.args.get('range', 'all')
    risk_filter = request.args.get('risk', 'all')

    cutoff = None
    if range_param == '7d':
        cutoff = datetime.utcnow() - timedelta(days=7)
    elif range_param == '30d':
        cutoff = datetime.utcnow() - timedelta(days=30)
    elif range_param == '90d':
        cutoff = datetime.utcnow() - timedelta(days=90)

    patients = Patient.query.all()
    records_q = MedicalRecord.query
    preds_q = Prediction.query

    if cutoff:
        records_q = records_q.filter(MedicalRecord.created_at >= cutoff)
        preds_q = preds_q.filter(Prediction.created_at >= cutoff)

    if risk_filter in ('Low', 'Medium', 'High'):
        preds_q = preds_q.filter(Prediction.risk_level == risk_filter)

    records = records_q.all()
    predictions = preds_q.all()

    total_patients = len(patients)
    total_records = len(records)
    total_predictions = len(predictions)
    high_risk_count = sum(1 for p in predictions if p.risk_level == 'High')
    high_risk_rate = round((high_risk_count / total_predictions) * 100, 1) if total_predictions else 0.0

    bmis = [p.bmi for p in patients if p.bmi is not None]
    avg_bmi = round(sum(bmis) / len(bmis), 1) if bmis else 0.0

    sugars = [r.sugar_level for r in records if r.sugar_level is not None]
    avg_glucose = round(sum(sugars) / len(sugars), 1) if sugars else 0.0

    # Gender breakdown
    gender_counts = {}
    for p in patients:
        gender_counts[p.gender] = gender_counts.get(p.gender, 0) + 1

    # Risk breakdown
    risk_counts = {'Low': 0, 'Medium': 0, 'High': 0}
    for pr in predictions:
        if pr.risk_level in risk_counts:
            risk_counts[pr.risk_level] += 1

    # Age brackets
    age_brackets = {'< 30': 0, '30 - 45': 0, '46 - 60': 0, '60+': 0}
    for p in patients:
        if p.age < 30:
            age_brackets['< 30'] += 1
        elif p.age <= 45:
            age_brackets['30 - 45'] += 1
        elif p.age <= 60:
            age_brackets['46 - 60'] += 1
        else:
            age_brackets['60+'] += 1

    # Doctor workload
    doctors = User.query.filter_by(role='doctor', is_approved=True).all()
    doctor_labels = []
    doctor_patients = []
    doctor_records = []
    doctor_predictions = []
    for d in doctors:
        doctor_labels.append(d.name)
        doctor_patients.append(Patient.query.filter_by(doctor_id=d.id).count())
        doctor_records.append(sum(1 for r in records if r.doctor_id == d.id))
        doctor_predictions.append(sum(1 for pr in predictions if pr.doctor_id == d.id))

    # Monthly trend (last 6 months)
    today = date.today()
    months = []
    for offset in range(5, -1, -1):
        y = today.year
        m = today.month - offset
        while m <= 0:
            m += 12
            y -= 1
        months.append((y, m, date(y, m, 1).strftime('%b %Y')))

    visits_timeline = {
        'labels': [m[2] for m in months],
        'records': [
            sum(1 for r in records if r.visit_date and r.visit_date.year == y and r.visit_date.month == m)
            for y, m, _ in months
        ],
        'predictions': [
            sum(1 for pr in predictions if pr.created_at and pr.created_at.year == y and pr.created_at.month == m)
            for y, m, _ in months
        ],
    }

    return jsonify({
        'kpis': {
            'total_patients': total_patients,
            'total_records': total_records,
            'total_predictions': total_predictions,
            'high_risk_count': high_risk_count,
            'high_risk_rate': high_risk_rate,
            'avg_bmi': avg_bmi,
            'avg_glucose': avg_glucose,
        },
        'gender_distribution': {
            'labels': list(gender_counts.keys()) or ['Male', 'Female'],
            'data': list(gender_counts.values()) or [0, 0],
        },
        'risk_distribution': {
            'labels': list(risk_counts.keys()),
            'data': list(risk_counts.values()),
        },
        'age_distribution': {
            'labels': list(age_brackets.keys()),
            'data': list(age_brackets.values()),
        },
        'doctor_stats': {
            'labels': doctor_labels,
            'patients': doctor_patients,
            'records': doctor_records,
            'predictions': doctor_predictions,
        },
        'visits_timeline': visits_timeline,
    })


# ---------------------------------------------------------------------------
# Notifications (Derived from Live Clinical Events)
# ---------------------------------------------------------------------------

@api_bp.route('/notifications', methods=['GET'])
@login_required
def api_notifications():
    items = []

    high_risk_preds = (
        Prediction.query.filter_by(risk_level='High')
        .order_by(Prediction.created_at.desc())
        .limit(4)
        .all()
    )
    for pr in high_risk_preds:
        patient_name = pr.patient.name if pr.patient else 'Patient'
        patient_code = pr.patient.patient_code if pr.patient else ''
        items.append({
            'id': f'pred-{pr.id}',
            'title': 'High Diabetes Risk Alert',
            'message': f'{patient_name} ({patient_code}) scored {round(pr.probability, 1)}% risk probability.',
            'time': pr.created_at.strftime('%b %d, %H:%M') if pr.created_at else 'Recent',
            'read': False,
            'type': 'alert',
            'link': f'/patients/{pr.patient_id}',
        })

    elevated_records = (
        MedicalRecord.query.filter(MedicalRecord.sugar_level >= 150)
        .order_by(MedicalRecord.visit_date.desc())
        .limit(3)
        .all()
    )
    for rec in elevated_records:
        patient_name = rec.patient.name if rec.patient else 'Patient'
        items.append({
            'id': f'rec-{rec.id}',
            'title': 'Elevated Blood Glucose Logged',
            'message': f'{patient_name} recorded {rec.sugar_level} mg/dL ({rec.diagnosis}).',
            'time': rec.visit_date.strftime('%b %d, %Y') if rec.visit_date else 'Recent',
            'read': False,
            'type': 'lab',
            'link': f'/patients/{rec.patient_id}',
        })

    if current_user.is_admin:
        pending_docs = User.query.filter_by(role='doctor', is_approved=False).all()
        for doc in pending_docs:
            items.append({
                'id': f'doc-{doc.id}',
                'title': 'Pending Doctor Approval',
                'message': f'{doc.name} ({doc.email}) is awaiting admin approval.',
                'time': doc.created_at.strftime('%b %d') if doc.created_at else 'Pending',
                'read': False,
                'type': 'system',
                'link': '/admin',
            })

    return jsonify({'items': items})


# ---------------------------------------------------------------------------
# Admin Management Endpoints
# ---------------------------------------------------------------------------

@api_bp.route('/admin/doctors', methods=['GET'])
@login_required
@_api_admin_required
def api_admin_doctors():
    doctors = User.query.filter_by(role='doctor').order_by(User.created_at.desc()).all()
    items = []
    for d in doctors:
        item = _serialize_user(d)
        item['patients_count'] = Patient.query.filter_by(doctor_id=d.id).count()
        item['records_count'] = MedicalRecord.query.filter_by(doctor_id=d.id).count()
        item['predictions_count'] = Prediction.query.filter_by(doctor_id=d.id).count()
        items.append(item)
    return jsonify({'items': items})


@api_bp.route('/admin/doctors/<int:doctor_id>/approve', methods=['POST'])
@login_required
@_api_admin_required
def api_admin_approve_doctor(doctor_id):
    doctor = User.query.get_or_404(doctor_id)
    if doctor.role != 'doctor':
        return jsonify({'success': False, 'message': 'Only doctor accounts can be modified here.'}), 400

    data = request.get_json(silent=True) or {}
    if 'is_approved' in data:
        doctor.is_approved = bool(data['is_approved'])
    else:
        doctor.is_approved = True

    db.session.commit()
    status_word = 'approved' if doctor.is_approved else 'set to pending'
    return jsonify({
        'success': True,
        'message': f'{doctor.name} has been {status_word}.',
        'item': _serialize_user(doctor),
    })


@api_bp.route('/admin/doctors/<int:doctor_id>', methods=['DELETE'])
@login_required
@_api_admin_required
def api_admin_delete_doctor(doctor_id):
    doctor = User.query.get_or_404(doctor_id)
    if doctor.id == current_user.id or doctor.role != 'doctor':
        return jsonify({'success': False, 'message': 'Cannot delete this account.'}), 400

    # Unassign patients safely instead of breaking foreign keys
    Patient.query.filter_by(doctor_id=doctor.id).update({'doctor_id': None})
    name = doctor.name
    db.session.delete(doctor)
    db.session.commit()
    return jsonify({'success': True, 'message': f'Doctor account {name} deleted.'})


@api_bp.route('/admin/backup', methods=['GET'])
@login_required
@_api_admin_required
def api_admin_backup():
    db_path = os.path.join(current_app.root_path, 'database', 'ehr.db')
    if os.path.exists(db_path):
        return send_file(db_path, as_attachment=True, download_name='ehr_backup.db')
    return jsonify({'success': False, 'message': 'SQLite database file not found.'}), 404
