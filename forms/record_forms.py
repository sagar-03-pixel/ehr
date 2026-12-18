from flask_wtf import FlaskForm
from wtforms import StringField, FloatField, IntegerField, TextAreaField, DateField, SubmitField
from wtforms.validators import DataRequired, Optional, Length, NumberRange
from datetime import date

class MedicalRecordForm(FlaskForm):
    visit_date = DateField('Visit Date', default=date.today, validators=[DataRequired()])
    symptoms = TextAreaField('Chief Symptoms & Complaints', validators=[DataRequired(), Length(min=3)])
    diagnosis = TextAreaField('Clinical Diagnosis', validators=[DataRequired(), Length(min=3)])
    medicines = TextAreaField('Prescription / Medications', validators=[Optional()])
    blood_pressure = StringField('Blood Pressure (mmHg, e.g. 120/80)', validators=[Optional(), Length(max=20)])
    sugar_level = FloatField('Blood Sugar Level (mg/dL)', validators=[Optional(), NumberRange(min=20, max=600)])
    temperature = FloatField('Body Temperature (°F)', validators=[Optional(), NumberRange(min=90, max=110)])
    heart_rate = IntegerField('Heart Rate (bpm)', validators=[Optional(), NumberRange(min=30, max=220)])
    doctor_notes = TextAreaField('Doctor Clinical Notes', validators=[Optional()])
    treatment_plan = TextAreaField('Treatment & Follow-up Plan', validators=[Optional()])
    submit = SubmitField('Save Medical Record')
