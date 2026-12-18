from flask_wtf import FlaskForm
from wtforms import SelectField, IntegerField, FloatField, SubmitField
from wtforms.validators import DataRequired, NumberRange

class DiseasePredictionForm(FlaskForm):
    patient_id = SelectField('Select Patient', coerce=int, validators=[DataRequired()])
    pregnancies = IntegerField('Pregnancies (Number of times pregnant)', default=0, validators=[NumberRange(min=0, max=20)])
    glucose = FloatField('Glucose Level (Fasting/Plasma Glucose mg/dL)', default=120, validators=[DataRequired(), NumberRange(min=0, max=400)])
    blood_pressure = FloatField('Diastolic Blood Pressure (mm Hg)', default=70, validators=[DataRequired(), NumberRange(min=0, max=200)])
    skin_thickness = FloatField('Triceps Skin Fold Thickness (mm)', default=20, validators=[NumberRange(min=0, max=100)])
    insulin = FloatField('2-Hour Serum Insulin (mu U/ml)', default=80, validators=[NumberRange(min=0, max=900)])
    bmi = FloatField('Body Mass Index (BMI kg/m²)', default=25.0, validators=[DataRequired(), NumberRange(min=10.0, max=70.0)])
    diabetes_pedigree = FloatField('Diabetes Pedigree Function (Family History Factor 0.0 - 2.5)', default=0.47, validators=[DataRequired(), NumberRange(min=0.0, max=3.0)])
    age = IntegerField('Age (years)', default=45, validators=[DataRequired(), NumberRange(min=1, max=120)])
    submit = SubmitField('Run AI Disease Risk Analysis')
