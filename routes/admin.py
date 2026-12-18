import os
from flask import Blueprint, render_template, redirect, url_for, flash, request, send_file, current_app
from flask_login import login_required, current_user
from extensions import db
from models import User, Patient, MedicalRecord, Prediction
from services.auth_service import admin_required

admin_bp = Blueprint('admin', __name__, url_prefix='/admin')

@admin_bp.route('/dashboard')
@login_required
@admin_required
def dashboard():
    total_doctors = User.query.filter_by(role='doctor').count()
    pending_doctors = User.query.filter_by(role='doctor', is_approved=False).count()
    total_patients = Patient.query.count()
    total_records = MedicalRecord.query.count()
    total_predictions = Prediction.query.count()
    
    recent_doctors = User.query.filter_by(role='doctor').order_by(User.created_at.desc()).limit(5).all()
    recent_patients = Patient.query.order_by(Patient.created_at.desc()).limit(5).all()

    return render_template('admin/dashboard.html',
                           total_doctors=total_doctors,
                           pending_doctors=pending_doctors,
                           total_patients=total_patients,
                           total_records=total_records,
                           total_predictions=total_predictions,
                           recent_doctors=recent_doctors,
                           recent_patients=recent_patients)

@admin_bp.route('/doctors')
@login_required
@admin_required
def doctors():
    search_query = request.args.get('q', '').strip()
    query = User.query.filter_by(role='doctor')
    if search_query:
        query = query.filter((User.name.ilike(f'%{search_query}%')) | (User.email.ilike(f'%{search_query}%')))
    
    doctors_list = query.order_by(User.created_at.desc()).all()
    return render_template('admin/doctors.html', doctors=doctors_list, search_query=search_query)

@admin_bp.route('/doctors/approve/<int:doctor_id>', methods=['POST'])
@login_required
@admin_required
def approve_doctor(doctor_id):
    doctor = User.query.get_or_404(doctor_id)
    if doctor.role == 'doctor':
        doctor.is_approved = True
        db.session.commit()
        flash(f'Doctor account for {doctor.name} approved successfully.', 'success')
    return redirect(url_for('admin.doctors'))

@admin_bp.route('/doctors/delete/<int:doctor_id>', methods=['POST'])
@login_required
@admin_required
def delete_doctor(doctor_id):
    doctor = User.query.get_or_404(doctor_id)
    if doctor.role == 'doctor':
        db.session.delete(doctor)
        db.session.commit()
        flash(f'Doctor account {doctor.name} deleted.', 'info')
    return redirect(url_for('admin.doctors'))

@admin_bp.route('/patients')
@login_required
@admin_required
def patients():
    page = request.args.get('page', 1, type=int)
    patients_pagination = Patient.query.order_by(Patient.created_at.desc()).paginate(page=page, per_page=10)
    return render_template('admin/patients.html', pagination=patients_pagination)

@admin_bp.route('/backup')
@login_required
@admin_required
def backup_database():
    db_path = os.path.join(current_app.root_path, 'database', 'ehr.db')
    if os.path.exists(db_path):
        return send_file(db_path, as_attachment=True, download_name='ehr_backup.db')
    else:
        flash('Database file not found for backup download.', 'danger')
        return redirect(url_for('admin.dashboard'))

@admin_bp.route('/settings')
@login_required
@admin_required
def settings():
    return render_template('admin/settings.html')
