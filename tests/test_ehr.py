import pytest
from app import create_app
from extensions import db
from models import User, Patient
from ai.predict import predict_disease_risk


@pytest.fixture
def app():
    app = create_app('testing')
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def seeded_users(app):
    with app.app_context():
        admin = User(name='System Admin', email='admin@ehr.com', role='admin', is_approved=True)
        admin.set_password('Admin@123')
        doctor = User(name='Dr. Sarah Smith', email='dr.smith@ehr.com', role='doctor', is_approved=True)
        doctor.set_password('Doctor@123')
        pending = User(name='Dr. Pending', email='pending@ehr.com', role='doctor', is_approved=False)
        pending.set_password('Doctor@123')
        db.session.add_all([admin, doctor, pending])
        db.session.commit()
        return {'admin_id': admin.id, 'doctor_id': doctor.id, 'pending_id': pending.id}


def test_user_password_hashing(app):
    with app.app_context():
        u = User(name='Test Doctor', email='test@hospital.com', role='doctor')
        u.set_password('Secret123')
        assert u.password_hash != 'Secret123'
        assert u.check_password('Secret123') is True
        assert u.check_password('WrongPass') is False


def test_patient_bmi_calculation(app):
    with app.app_context():
        p = Patient(name='Test Patient', age=30, gender='Male', phone='1234567890', height=180.0, weight=80.0)
        assert p.bmi == 24.7


def test_ai_prediction_engine():
    input_data = {
        'pregnancies': 1,
        'glucose': 180,
        'blood_pressure': 90,
        'skin_thickness': 30,
        'insulin': 160,
        'bmi': 32.5,
        'diabetes_pedigree': 0.8,
        'age': 52,
    }
    result = predict_disease_risk(input_data)
    assert 'result' in result
    assert result['risk_level'] in ['Low', 'Medium', 'High']
    assert 0.0 <= result['probability'] <= 100.0
    assert len(result['contributing_factors']) > 0
    assert len(result['recommendations']) > 0


def test_login_page_loads(client):
    response = client.get('/login')
    assert response.status_code == 200
    assert b'EHR Portal Login' in response.data


def test_health_endpoint(client):
    res = client.get('/api/health')
    assert res.status_code == 200
    data = res.get_json()
    assert data['status'] == 'ok'
    assert data['database'] == 'connected'
    assert data['model_loaded'] is True


def test_api_auth_flow_and_rbac(client, seeded_users):
    # Unauthenticated check
    me_res = client.get('/api/me')
    assert me_res.status_code == 401

    # Pending doctor blocked
    pend_res = client.post('/api/login', json={'email': 'pending@ehr.com', 'password': 'Doctor@123'})
    assert pend_res.status_code == 403

    # Register new doctor
    reg_res = client.post('/api/register', json={
        'name': 'Dr. Alex Rivera',
        'email': 'alex@ehr.com',
        'password': 'Password123',
    })
    assert reg_res.status_code == 201

    # Login as doctor
    login_res = client.post('/api/login', json={'email': 'alex@ehr.com', 'password': 'Password123'})
    assert login_res.status_code == 200
    assert login_res.get_json()['role'] == 'doctor'

    # Doctor cannot access admin endpoints
    admin_res = client.get('/api/admin/doctors')
    assert admin_res.status_code == 403

    # Logout
    client.post('/api/logout')
    assert client.get('/api/me').status_code == 401


def test_patients_records_ai_and_analytics_crud(client, seeded_users):
    # Login as doctor
    client.post('/api/login', json={'email': 'dr.smith@ehr.com', 'password': 'Doctor@123'})

    # Create patient
    create_pat = client.post('/api/patients', json={
        'name': 'Jane Clinical',
        'age': 46,
        'gender': 'Female',
        'phone': '+1 555-9000',
        'blood_group': 'A+',
        'height': 165,
        'weight': 76,
    })
    assert create_pat.status_code == 201
    patient = create_pat.get_json()['item']
    pid = patient['id']
    assert patient['bmi'] == 27.9

    # Update patient
    upd_pat = client.put(f'/api/patients/{pid}', json={'weight': 74})
    assert upd_pat.status_code == 200
    assert upd_pat.get_json()['item']['bmi'] == 27.2

    # Create medical record
    create_rec = client.post('/api/records', json={
        'patient_id': pid,
        'symptoms': 'Fatigue and elevated thirst',
        'diagnosis': 'Pre-Diabetic Monitoring',
        'blood_pressure': '132/84',
        'sugar_level': 156,
        'heart_rate': 78,
    })
    assert create_rec.status_code == 201
    rid = create_rec.get_json()['item']['id']

    # Run AI Prediction
    pred_res = client.post('/api/predict', json={
        'patient_id': pid,
        'pregnancies': 1,
        'glucose': 156,
        'blood_pressure': 84,
        'skin_thickness': 26,
        'insulin': 140,
        'bmi': 27.2,
        'diabetes_pedigree': 0.55,
        'age': 46,
    })
    assert pred_res.status_code == 201
    pred_data = pred_res.get_json()
    assert pred_data['prediction']['risk_level'] in ['Low', 'Medium', 'High']
    assert len(pred_data['contributing_factors']) > 0

    # Dashboard, Analytics & Notifications
    dash = client.get('/api/dashboard')
    assert dash.status_code == 200
    assert dash.get_json()['patients'] == 1

    analytics = client.get('/api/analytics')
    assert analytics.status_code == 200
    assert analytics.get_json()['kpis']['total_predictions'] == 1

    notifs = client.get('/api/notifications')
    assert notifs.status_code == 200

    # Delete record & patient
    assert client.delete(f'/api/records/{rid}').status_code == 200
    assert client.delete(f'/api/patients/{pid}').status_code == 200


def test_admin_doctor_approval(client, seeded_users):
    client.post('/api/login', json={'email': 'admin@ehr.com', 'password': 'Admin@123'})
    docs_res = client.get('/api/admin/doctors')
    assert docs_res.status_code == 200
    assert len(docs_res.get_json()['items']) == 2

    pending_id = seeded_users['pending_id']
    approve_res = client.post(f'/api/admin/doctors/{pending_id}/approve', json={'is_approved': True})
    assert approve_res.status_code == 200
    assert approve_res.get_json()['item']['is_approved'] is True
