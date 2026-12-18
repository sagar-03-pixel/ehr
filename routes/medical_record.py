from flask import Blueprint, render_template, redirect, url_for, flash, request
from flask_login import login_required, current_user
from extensions import db
from models import MedicalRecord, Patient
from forms.record_forms import MedicalRecordForm

record_bp = Blueprint('record', __name__)

@record_bp.route('/patients/<int:patient_id>/records/new', methods=['GET', 'POST'])
@login_required
def create(patient_id):
    patient = Patient.query.get_or_404(patient_id)
    form = MedicalRecordForm()

    if form.validate_on_submit():
        record = MedicalRecord(
            patient_id=patient.id,
            doctor_id=current_user.id if current_user.is_doctor else (patient.doctor_id or 1),
            visit_date=form.visit_date.data,
            symptoms=form.symptoms.data.strip(),
            diagnosis=form.diagnosis.data.strip(),
            medicines=form.medicines.data.strip() if form.medicines.data else None,
            blood_pressure=form.blood_pressure.data.strip() if form.blood_pressure.data else None,
            sugar_level=form.sugar_level.data,
            temperature=form.temperature.data,
            heart_rate=form.heart_rate.data,
            doctor_notes=form.doctor_notes.data.strip() if form.doctor_notes.data else None,
            treatment_plan=form.treatment_plan.data.strip() if form.treatment_plan.data else None
        )
        db.session.add(record)
        db.session.commit()
        flash('Medical record added successfully.', 'success')
        return redirect(url_for('patient.show', patient_id=patient.id))

    return render_template('records/create.html', form=form, patient=patient)

@record_bp.route('/records/<int:record_id>')
@login_required
def show(record_id):
    record = MedicalRecord.query.get_or_404(record_id)
    return render_template('records/show.html', record=record)
