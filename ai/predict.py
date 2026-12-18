import os
import joblib
from ai.preprocessing import FEATURE_COLUMNS, clean_input_features

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
MODEL_PATH = os.path.join(BASE_DIR, 'trained_models', 'model.pkl')
SCALER_PATH = os.path.join(BASE_DIR, 'trained_models', 'scaler.pkl')

_model = None
_scaler = None

FEATURE_META = {
    'glucose': {'label': 'Glucose Level', 'unit': 'mg/dL', 'threshold': 140.0, 'scale': 100.0},
    'bmi': {'label': 'Body Mass Index', 'unit': 'kg/m²', 'threshold': 30.0, 'scale': 15.0},
    'age': {'label': 'Patient Age', 'unit': 'yrs', 'threshold': 45.0, 'scale': 30.0},
    'blood_pressure': {'label': 'Diastolic BP', 'unit': 'mmHg', 'threshold': 85.0, 'scale': 35.0},
    'insulin': {'label': 'Serum Insulin', 'unit': 'μU/mL', 'threshold': 150.0, 'scale': 120.0},
    'diabetes_pedigree': {'label': 'Family Pedigree', 'unit': '', 'threshold': 0.5, 'scale': 1.0},
    'skin_thickness': {'label': 'Skin Thickness', 'unit': 'mm', 'threshold': 30.0, 'scale': 25.0},
    'pregnancies': {'label': 'Pregnancies', 'unit': '', 'threshold': 3.0, 'scale': 6.0},
}


def get_model_and_scaler():
    global _model, _scaler
    if _model is None or _scaler is None:
        if not os.path.exists(MODEL_PATH) or not os.path.exists(SCALER_PATH):
            from ai.train_model import train_and_save_model
            train_and_save_model()
        _model = joblib.load(MODEL_PATH)
        _scaler = joblib.load(SCALER_PATH)
    return _model, _scaler


def _compute_contributing_factors(model, input_dict):
    importances = getattr(model, 'feature_importances_', None)
    if importances is None or len(importances) != len(FEATURE_COLUMNS):
        importances = [1.0 / len(FEATURE_COLUMNS)] * len(FEATURE_COLUMNS)

    factors = []
    for idx, col in enumerate(FEATURE_COLUMNS):
        meta = FEATURE_META[col]
        raw_val = float(input_dict.get(col, 0) or 0)
        # Combine model global importance with patient-specific deviation
        base_weight = float(importances[idx]) * 100.0
        elevation = max(0.0, (raw_val - meta['threshold'] * 0.65) / meta['scale'])
        score = min(98.0, max(12.0, round(base_weight * 2.1 + elevation * 38.0, 1)))
        unit_suffix = f" {meta['unit']}" if meta['unit'] else ''
        formatted_val = int(raw_val) if raw_val.is_integer() else round(raw_val, 2)
        factors.append({
            'key': col,
            'factor': f"{meta['label']} ({formatted_val}{unit_suffix})",
            'importance': score,
            'value': formatted_val,
            'elevated': raw_val >= meta['threshold'],
        })

    factors.sort(key=lambda item: item['importance'], reverse=True)
    return factors[:6]


def predict_disease_risk(input_dict):
    """
    Accepts dictionary of input features:
    - pregnancies, glucose, blood_pressure, skin_thickness, insulin, bmi, diabetes_pedigree, age
    Returns dictionary with:
    - result, risk_level, probability, recommendation, recommendations, contributing_factors
    """
    model, scaler = get_model_and_scaler()
    features = clean_input_features(input_dict)
    scaled_features = scaler.transform(features)

    prob_array = model.predict_proba(scaled_features)[0]
    positive_prob = float(prob_array[1]) * 100.0

    if positive_prob < 35.0:
        risk_level = 'Low'
        result = 'Non-Diabetic'
        recommendations = [
            'Maintain a balanced whole-food diet low in refined carbohydrates',
            'Engage in at least 150 minutes of moderate aerobic activity weekly',
            'Schedule routine annual fasting glucose and physical examinations',
            'Continue monitoring weight and blood pressure at regular intervals',
        ]
        recommendation = (
            'Low Diabetes Risk detected. Maintain a healthy balanced diet, exercise regularly '
            '(at least 150 mins/week), and schedule annual routine physical exams.'
        )
    elif positive_prob < 65.0:
        risk_level = 'Medium'
        result = 'Moderate Risk / Pre-Diabetic'
        recommendations = [
            'Order Fasting Blood Sugar (FBS) and Oral Glucose Tolerance Test (OGTT)',
            'Initiate structured dietary plan targeting reduced glycemic load',
            'Schedule follow-up metabolic screening in 3 months',
            'Recommend weight management and supervised physical activity program',
        ]
        recommendation = (
            'Moderate Risk detected. Recommend Fasting Blood Sugar (FBS) & Oral Glucose Tolerance Test (OGTT), '
            'dietary modifications to reduce refined sugars, and weight management consultation.'
        )
    else:
        risk_level = 'High'
        result = 'Diabetic Risk'
        recommendations = [
            'Order immediate HbA1c testing and comprehensive metabolic panel',
            'Schedule urgent endocrinology consultation for glycemic management',
            'Initiate daily blood glucose monitoring and review pharmacotherapy options',
            'Refer to clinical nutritionist and evaluate cardiovascular/renal markers',
        ]
        recommendation = (
            'High Diabetes Risk detected! Recommend immediate HbA1c testing, comprehensive metabolic panel, '
            'strict dietary controls, and consultation with an endocrinologist.'
        )

    return {
        'result': result,
        'risk_level': risk_level,
        'probability': round(positive_prob, 1),
        'recommendation': recommendation,
        'recommendations': recommendations,
        'contributing_factors': _compute_contributing_factors(model, input_dict),
    }
