import os
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, accuracy_score
import joblib

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DATASET_PATH = os.path.join(BASE_DIR, 'datasets', 'diabetes.csv')
MODEL_DIR = os.path.join(BASE_DIR, 'trained_models')
MODEL_PATH = os.path.join(MODEL_DIR, 'model.pkl')
SCALER_PATH = os.path.join(MODEL_DIR, 'scaler.pkl')

def generate_synthetic_dataset():
    """Generates a robust diabetes dataset if not already present."""
    os.makedirs(os.path.dirname(DATASET_PATH), exist_ok=True)
    np.random.seed(42)
    n_samples = 600

    pregnancies = np.random.randint(0, 10, n_samples)
    glucose = np.random.normal(120, 35, n_samples).clip(60, 260)
    blood_pressure = np.random.normal(72, 14, n_samples).clip(40, 130)
    skin_thickness = np.random.normal(25, 10, n_samples).clip(10, 60)
    insulin = np.random.normal(100, 50, n_samples).clip(15, 350)
    bmi = np.random.normal(31, 6, n_samples).clip(16, 55)
    diabetes_pedigree = np.random.exponential(0.4, n_samples).clip(0.08, 2.4)
    age = np.random.randint(21, 80, n_samples)

    # Risk score synthesis based on clinical correlations
    risk_score = (
        (glucose > 140) * 2.5 +
        (bmi > 30) * 1.5 +
        (age > 45) * 1.2 +
        (diabetes_pedigree > 0.5) * 1.0 +
        (insulin > 150) * 1.0 +
        (blood_pressure > 85) * 0.8 +
        np.random.normal(0, 1.0, n_samples)
    )
    outcome = (risk_score > 3.2).astype(int)

    df = pd.DataFrame({
        'pregnancies': pregnancies,
        'glucose': np.round(glucose, 1),
        'blood_pressure': np.round(blood_pressure, 1),
        'skin_thickness': np.round(skin_thickness, 1),
        'insulin': np.round(insulin, 1),
        'bmi': np.round(bmi, 1),
        'diabetes_pedigree': np.round(diabetes_pedigree, 3),
        'age': age,
        'outcome': outcome
    })

    df.to_csv(DATASET_PATH, index=False)
    print(f"[+] Synthetic dataset generated at {DATASET_PATH} ({n_samples} records)")
    return df

def train_and_save_model():
    if not os.path.exists(DATASET_PATH):
        df = generate_synthetic_dataset()
    else:
        df = pd.read_csv(DATASET_PATH)

    X = df[['pregnancies', 'glucose', 'blood_pressure', 'skin_thickness', 'insulin', 'bmi', 'diabetes_pedigree', 'age']]
    y = df['outcome']

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    clf = RandomForestClassifier(n_estimators=120, max_depth=10, random_state=42)
    clf.fit(X_train_scaled, y_train)

    y_pred = clf.predict(X_test_scaled)
    acc = accuracy_score(y_test, y_pred)
    print(f"[+] Model Training Complete! Accuracy: {acc * 100:.2f}%")
    print(classification_report(y_test, y_pred))

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(clf, MODEL_PATH)
    joblib.dump(scaler, SCALER_PATH)
    print(f"[+] Model saved to {MODEL_PATH}")
    print(f"[+] Scaler saved to {SCALER_PATH}")
    return acc

if __name__ == '__main__':
    train_and_save_model()
