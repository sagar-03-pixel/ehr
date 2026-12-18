import json
from datetime import date, datetime, timedelta
from extensions import db
from models import User, Patient, MedicalRecord, Prediction

def seed_database():
    """Seeds the database with admin, doctors, patients, medical records, and sample predictions."""
    db.create_all()

    # 1. Admin User
    admin = User.query.filter_by(email='admin@ehr.com').first()
    if not admin:
        admin = User(
            name='System Administrator',
            email='admin@ehr.com',
            role='admin',
            is_approved=True
        )
        admin.set_password('Admin@123')
        db.session.add(admin)
        print("[+] Admin user created: admin@ehr.com / Admin@123")

    # 2. Doctors
    doc1 = User.query.filter_by(email='dr.smith@ehr.com').first()
    if not doc1:
        doc1 = User(
            name='Dr. Sarah Smith',
            email='dr.smith@ehr.com',
            role='doctor',
            is_approved=True
        )
        doc1.set_password('Doctor@123')
        db.session.add(doc1)
        print("[+] Doctor created: dr.smith@ehr.com / Doctor@123")

    doc2 = User.query.filter_by(email='dr.johnson@ehr.com').first()
    if not doc2:
        doc2 = User(
            name='Dr. Robert Johnson',
            email='dr.johnson@ehr.com',
            role='doctor',
            is_approved=True
        )
        doc2.set_password('Doctor@123')
        db.session.add(doc2)
        print("[+] Doctor created: dr.johnson@ehr.com / Doctor@123")

    doc3 = User.query.filter_by(email='dr.patel@ehr.com').first()
    if not doc3:
        doc3 = User(
            name='Dr. Anita Patel',
            email='dr.patel@ehr.com',
            role='doctor',
            is_approved=False # Pending admin approval demonstration
        )
        doc3.set_password('Doctor@123')
        db.session.add(doc3)
        print("[+] Unapproved Doctor created: dr.patel@ehr.com")

    db.session.commit()

    # Fetch references
    doctor_smith = User.query.filter_by(email='dr.smith@ehr.com').first()
    doctor_johnson = User.query.filter_by(email='dr.johnson@ehr.com').first()

    # 3. Patients
    if Patient.query.count() == 0:
        p1 = Patient(
            patient_code='PAT-1001',
            name='John Doe',
            age=48,
            gender='Male',
            phone='+1 555-0192',
            email='johndoe@example.com',
            address='123 Elm St, Springfield',
            blood_group='O+',
            height=178.0,
            weight=86.5,
            emergency_contact='+1 555-0193',
            doctor_id=doctor_smith.id
        )
        p2 = Patient(
            patient_code='PAT-1002',
            name='Emily Davis',
            age=34,
            gender='Female',
            phone='+1 555-0283',
            email='emily.davis@example.com',
            address='456 Oak Ave, Metropolis',
            blood_group='A+',
            height=162.0,
            weight=58.0,
            emergency_contact='+1 555-0284',
            doctor_id=doctor_smith.id
        )
        p3 = Patient(
            patient_code='PAT-1003',
            name='Michael Brown',
            age=62,
            gender='Male',
            phone='+1 555-0374',
            email='mbrown@example.com',
            address='789 Pine Rd, Gotham',
            blood_group='B+',
            height=172.0,
            weight=92.0,
            emergency_contact='+1 555-0375',
            doctor_id=doctor_johnson.id
        )
        p4 = Patient(
            patient_code='PAT-1004',
            name='Sophia Martinez',
            age=29,
            gender='Female',
            phone='+1 555-0465',
            email='smartinez@example.com',
            address='321 Maple Dr, Star City',
            blood_group='AB-',
            height=168.0,
            weight=61.0,
            emergency_contact='+1 555-0466',
            doctor_id=doctor_johnson.id
        )
        p5 = Patient(
            patient_code='PAT-1005',
            name='James Wilson',
            age=55,
            gender='Male',
            phone='+1 555-0556',
            email='jwilson@example.com',
            address='654 Cedar Ln, Central City',
            blood_group='O-',
            height=180.0,
            weight=88.0,
            emergency_contact='+1 555-0557',
            doctor_id=doctor_smith.id
        )

        db.session.add_all([p1, p2, p3, p4, p5])
        db.session.commit()
        print("[+] 5 Sample patients created")

        # 4. Medical Records
        r1 = MedicalRecord(
            patient_id=p1.id,
            doctor_id=doctor_smith.id,
            visit_date=date.today() - timedelta(days=15),
            symptoms='Frequent urination, excessive thirst, persistent fatigue',
            diagnosis='Type 2 Diabetes Mellitus - Early Stage',
            medicines='Metformin 500mg (twice daily after meals), Multivitamin 1 tab daily',
            blood_pressure='135/88',
            sugar_level=168.0,
            temperature=98.6,
            heart_rate=78,
            doctor_notes='Patient advised lifestyle modification, low carbohydrate diet, 30 min daily walk.',
            treatment_plan='Recheck fasting blood sugar in 4 weeks. Monitor BP weekly.'
        )

        r2 = MedicalRecord(
            patient_id=p2.id,
            doctor_id=doctor_smith.id,
            visit_date=date.today() - timedelta(days=5),
            symptoms='Mild seasonal fever, runny nose',
            diagnosis='Upper Respiratory Tract Infection',
            medicines='Paracetamol 500mg as needed, Cetirizine 10mg at night',
            blood_pressure='118/75',
            sugar_level=92.0,
            temperature=100.2,
            heart_rate=72,
            doctor_notes='Patient resting well, adequate hydration advised.',
            treatment_plan='Symptomatic treatment for 5 days.'
        )

        r3 = MedicalRecord(
            patient_id=p3.id,
            doctor_id=doctor_johnson.id,
            visit_date=date.today() - timedelta(days=2),
            symptoms='Blurred vision, fatigue, slow healing minor cuts',
            diagnosis='Uncontrolled Diabetes Mellitus with Mild Hypertension',
            medicines='Metformin 1000mg twice daily, Amlodipine 5mg morning',
            blood_pressure='145/92',
            sugar_level=215.0,
            temperature=98.4,
            heart_rate=84,
            doctor_notes='High blood sugar levels noted. Referred to ophthalmologist for eye exam.',
            treatment_plan='Strict diet chart provided. Follow-up visit in 2 weeks.'
        )

        db.session.add_all([r1, r2, r3])
        db.session.commit()
        print("[+] Sample medical records created")

        # 5. Predictions
        pred1 = Prediction(
            patient_id=p1.id,
            doctor_id=doctor_smith.id,
            prediction_result='Diabetic',
            risk_level='High',
            probability=84.2,
            input_data=json.dumps({
                "pregnancies": 0, "glucose": 168, "blood_pressure": 88,
                "skin_thickness": 28, "insulin": 140, "bmi": 27.3,
                "diabetes_pedigree": 0.65, "age": 48
            }),
            recommendation='High Diabetes Risk detected. Recommend HbA1c test, fasting blood sugar evaluation, and immediate endocrinologist consultation.'
        )

        pred2 = Prediction(
            patient_id=p2.id,
            doctor_id=doctor_smith.id,
            prediction_result='Non-Diabetic',
            risk_level='Low',
            probability=14.5,
            input_data=json.dumps({
                "pregnancies": 1, "glucose": 92, "blood_pressure": 75,
                "skin_thickness": 20, "insulin": 85, "bmi": 22.1,
                "diabetes_pedigree": 0.25, "age": 34
            }),
            recommendation='Low Diabetes Risk. Maintain balanced diet, routine physical activity, and annual preventive checkups.'
        )

        pred3 = Prediction(
            patient_id=p3.id,
            doctor_id=doctor_johnson.id,
            prediction_result='Diabetic',
            risk_level='High',
            probability=91.8,
            input_data=json.dumps({
                "pregnancies": 0, "glucose": 215, "blood_pressure": 92,
                "skin_thickness": 35, "insulin": 210, "bmi": 31.1,
                "diabetes_pedigree": 0.82, "age": 62
            }),
            recommendation='High Diabetes Risk detected. Recommend HbA1c test, glucose tolerance test, strict dietary controls, and pharmacological management.'
        )

        db.session.add_all([pred1, pred2, pred3])
        db.session.commit()
        print("[+] Sample predictions logged")

def export_sql_schema():
    """Generates database/schema.sql file based on model metadata."""
    import os
    from database_schema_gen import generate_schema
    # Will be called via CLI script
