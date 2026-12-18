const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL || '';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'doctor';
  is_approved: boolean;
  created_at?: string | null;
}

export interface PatientVitals {
  blood_pressure: string;
  sugar_level: number;
  temperature: number;
  heart_rate: number;
}

export interface MedicalRecordItem {
  id: number;
  patient_id: number;
  patient_name: string;
  patient_code: string;
  doctor_id: number;
  doctor_name: string;
  visit_date: string;
  symptoms: string;
  diagnosis: string;
  medicines: string;
  blood_pressure: string;
  sugar_level: number | null;
  temperature: number | null;
  heart_rate: number | null;
  doctor_notes: string;
  treatment_plan: string;
  created_at?: string | null;
}

export interface PredictionItem {
  id: number;
  patient_id: number;
  patient_name: string;
  patient_code: string;
  doctor_id: number;
  doctor_name: string;
  prediction_result: string;
  risk_level: 'Low' | 'Medium' | 'High';
  probability: number;
  input_data: Record<string, number>;
  recommendation: string;
  created_at?: string | null;
}

export interface PatientItem {
  id: number;
  patient_code: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email: string;
  address: string;
  blood_group: string;
  height: number | null;
  weight: number | null;
  bmi: number | null;
  emergency_contact: string;
  doctor_id: number | null;
  doctor_name: string;
  latest_risk: 'Low' | 'Medium' | 'High';
  latest_probability: number | null;
  latest_diagnosis: string;
  last_visit: string | null;
  latest_vitals: PatientVitals;
  records_count: number;
  predictions_count: number;
  created_at?: string | null;
  medical_records?: MedicalRecordItem[];
  predictions?: PredictionItem[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'alert' | 'appointment' | 'system' | 'lab';
  link?: string;
}

export interface DoctorAdminItem extends AuthUser {
  patients_count: number;
  records_count: number;
  predictions_count: number;
}

export interface ContributingFactor {
  key: string;
  factor: string;
  importance: number;
  value: number;
  elevated: boolean;
}

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${path}`;
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const msg = data?.message || `Request failed (${res.status})`;
    const error = new Error(msg) as Error & { status?: number; data?: any };
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data as T;
}

export function getApiUrl(path: string): string {
  return `${API_BASE}${path}`;
}
