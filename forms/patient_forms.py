from flask_wtf import FlaskForm
from wtforms import StringField, IntegerField, FloatField, SelectField, TextAreaField, SubmitField
from wtforms.validators import DataRequired, Email, Length, Optional, NumberRange

class PatientForm(FlaskForm):
    name = StringField('Full Name', validators=[DataRequired(), Length(min=2, max=100)])
    age = IntegerField('Age', validators=[DataRequired(), NumberRange(min=0, max=120)])
    gender = SelectField('Gender', choices=[('Male', 'Male'), ('Female', 'Female'), ('Other', 'Other')], validators=[DataRequired()])
    phone = StringField('Phone Number', validators=[DataRequired(), Length(min=7, max=20)])
    email = StringField('Email Address', validators=[Optional(), Email(), Length(max=120)])
    address = TextAreaField('Residential Address', validators=[Optional(), Length(max=500)])
    blood_group = SelectField('Blood Group', choices=[
        ('', 'Select Blood Group'),
        ('A+', 'A+'), ('A-', 'A-'),
        ('B+', 'B+'), ('B-', 'B-'),
        ('AB+', 'AB+'), ('AB-', 'AB-'),
        ('O+', 'O+'), ('O-', 'O-')
    ], validators=[Optional()])
    height = FloatField('Height (cm)', validators=[Optional(), NumberRange(min=30, max=250)])
    weight = FloatField('Weight (kg)', validators=[Optional(), NumberRange(min=1, max=300)])
    emergency_contact = StringField('Emergency Contact', validators=[Optional(), Length(max=20)])
    doctor_id = SelectField('Assigned Doctor', coerce=int, validators=[Optional()])
    submit = SubmitField('Save Patient Details')
