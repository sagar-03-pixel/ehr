import json
from flask import Blueprint, render_template, redirect, url_for, flash, request
from flask_login import login_required, current_user
from extensions import db
from models import Patient, Prediction
from forms.prediction_forms import DiseasePredictionForm
from ai.predict import predict_disease_risk

ai_bp = Blueprint('ai', __name__)

@ai_bp.route('/predict', methods=['GET', 'POST'])
@login_required
def predict():
    form = DiseasePredictionForm()
    patients = Patient.query.order_by(Patient.name.asc()).all()
    form.patient_id.choices = [(p.id, f"{p.name} ({p.patient_code}) - Age: {p.age}") for p in patients]

    # Pre-select patient if provided in query string
    selected_patient_id = request.args.get('patient_id', type=int)
    if selected_patient_id and request.method == 'GET':
        form.patient_id.data = selected_patient_id
        target_patient = Patient.query.get(selected_patient_id)
        if target_patient:
            form.age.data = target_patient.age

    prediction_result = None

    if form.validate_on_submit():
        patient = Patient.query.get_or_404(form.patient_id.data)

        input_dict = {
            'pregnancies': form.pregnancies.data,
            'glucose': form.glucose.data,
            'blood_pressure': form.blood_pressure.data,
            'skin_thickness': form.skin_thickness.data,
            'insulin': form.insulin.data,
            'bmi': form.bmi.data,
            'diabetes_pedigree': form.diabetes_pedigree.data,
            'age': form.age.data
        }

        # Execute AI inference
        result_data = predict_disease_risk(input_dict)

        # Log prediction to database
        new_prediction = Prediction(
            patient_id=patient.id,
            doctor_id=current_user.id if current_user.is_doctor else (patient.doctor_id or 1),
            prediction_result=result_data['result'],
            risk_level=result_data['risk_level'],
            probability=result_data['probability'],
            input_data=json.dumps(input_dict),
            recommendation=result_data['recommendation']
        )
        db.session.add(new_prediction)
        db.session.commit()

        flash('AI Disease Risk Analysis complete and logged to patient history.', 'success')
        prediction_result = {
            'patient': patient,
            'prediction': new_prediction,
            'data': result_data,
            'input_data': input_dict
        }

    return render_template('ai/predict.html', form=form, result=prediction_result)

@ai_bp.route('/predict/history')
@login_required
def history():
    page = request.args.get('page', 1, type=int)
    risk_filter = request.args.get('risk', '').strip()

    query = Prediction.query
    if risk_filter in ['Low', 'Medium', 'High']:
        query = query.filter_by(risk_level=risk_filter)

    pagination = query.order_by(Prediction.created_at.desc()).paginate(page=page, per_page=10)
    return render_template('ai/history.html', pagination=pagination, risk_filter=risk_filter)
