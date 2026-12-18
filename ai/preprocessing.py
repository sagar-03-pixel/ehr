import numpy as np
import pandas as pd

FEATURE_COLUMNS = [
    'pregnancies', 'glucose', 'blood_pressure', 
    'skin_thickness', 'insulin', 'bmi', 
    'diabetes_pedigree', 'age'
]

def clean_input_features(input_dict):
    """
    Cleans and extracts feature DataFrame from input dictionary.
    Returns a pandas DataFrame of shape (1, 8) with feature column names.
    """
    data = {}
    for col in FEATURE_COLUMNS:
        val = input_dict.get(col, 0.0)
        try:
            val = float(val)
        except (ValueError, TypeError):
            val = 0.0
        data[col] = [val]
    return pd.DataFrame(data)

