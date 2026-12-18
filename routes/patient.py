from flask import Blueprint, render_template, redirect, url_for, flash, request
from flask_login import login_required, current_user
from extensions import db
from models import Patient, User
from forms.patient_forms import PatientForm

patient_bp = Blueprint('patient', __name__, url_prefix='/patients')

@patient_bp.route('/')
@login_required
def index():
    search = request.args.get('q', '').strip()
    page = request.args.get('page', 1, type=int)

    query = Patient.query
    if search:
        query = query.filter(
            (Patient.name.ilike(f'%{search}%')) |
            (Patient.patient_code.ilike(f'%{search}%')) |
            (Patient.phone.ilike(f'%{search}%')) |
            (Patient.email.ilike(f'%{search}%'))
        )
    
    pagination = query.order_by(Patient.created_at.desc()).paginate(page=page, per_page=8)
    return render_template('patients/index.html', pagination=pagination, search=search)

@patient_bp.route('/new', methods=['GET', 'POST'])
@login_required
def create():
    form = PatientForm()
    # Populate doctor dropdown choices
    doctors = User.query.filter_by(role='doctor', is_approved=True).all()
    form.doctor_id.choices = [(0, 'Select Doctor (Optional)')] + [(d.id, d.name) for d in doctors]

    if form.validate_on_submit():
        doc_id = form.doctor_id.data if form.doctor_id.data != 0 else (current_user.id if current_user.is_doctor else None)
        patient = Patient(
            name=form.name.data.strip(),
            age=form.age.data,
            gender=form.gender.data,
            phone=form.phone.data.strip(),
            email=form.email.data.strip() if form.email.data else None,
            address=form.address.data.strip() if form.address.data else None,
            blood_group=form.blood_group.data if form.blood_group.data else None,
            height=form.height.data,
            weight=form.weight.data,
            emergency_contact=form.emergency_contact.data.strip() if form.emergency_contact.data else None,
            doctor_id=doc_id
        )
        db.session.add(patient)
        db.session.commit()
        flash(f'Patient {patient.name} registered successfully with Code: {patient.patient_code}', 'success')
        return redirect(url_for('patient.show', patient_id=patient.id))

    return render_template('patients/create.html', form=form)

@patient_bp.route('/<int:patient_id>')
@login_required
def show(patient_id):
    patient = Patient.query.get_or_404(patient_id)
    return render_template('patients/show.html', patient=patient)

@patient_bp.route('/<int:patient_id>/edit', methods=['GET', 'POST'])
@login_required
def edit(patient_id):
    patient = Patient.query.get_or_404(patient_id)
    form = PatientForm(obj=patient)
    doctors = User.query.filter_by(role='doctor', is_approved=True).all()
    form.doctor_id.choices = [(0, 'Select Doctor (Optional)')] + [(d.id, d.name) for d in doctors]

    if request.method == 'GET':
        form.doctor_id.data = patient.doctor_id or 0

    if form.validate_on_submit():
        patient.name = form.name.data.strip()
        patient.age = form.age.data
        patient.gender = form.gender.data
        patient.phone = form.phone.data.strip()
        patient.email = form.email.data.strip() if form.email.data else None
        patient.address = form.address.data.strip() if form.address.data else None
        patient.blood_group = form.blood_group.data if form.blood_group.data else None
        patient.height = form.height.data
        patient.weight = form.weight.data
        patient.emergency_contact = form.emergency_contact.data.strip() if form.emergency_contact.data else None
        patient.doctor_id = form.doctor_id.data if form.doctor_id.data != 0 else None

        db.session.commit()
        flash(f'Patient details for {patient.name} updated.', 'success')
        return redirect(url_for('patient.show', patient_id=patient.id))

    return render_template('patients/edit.html', form=form, patient=patient)

@patient_bp.route('/<int:patient_id>/delete', methods=['POST'])
@login_required
def delete(patient_id):
    patient = Patient.query.get_or_404(patient_id)
    name = patient.name
    db.session.delete(patient)
    db.session.commit()
    flash(f'Patient {name} deleted.', 'info')
    return redirect(url_for('patient.index'))
