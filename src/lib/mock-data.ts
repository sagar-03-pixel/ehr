export interface Patient {
  id: string;
  name: string;
  avatar: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  bloodType: string;
  phone: string;
  email: string;
  address: string;
  department: string;
  lastVisit: string;
  condition: string;
  status: 'Active' | 'Critical' | 'Stable' | 'Discharged';
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  vitals: {
    bp: string;
    pulse: number;
    glucose: number;
    temp: number;
    weight: number;
    height: number;
  };
}

export interface MedicalRecordItem {
  id: string;
  patientId: string;
  patientName: string;
  type: 'Lab' | 'Prescription' | 'Imaging' | 'Visit Note';
  title: string;
  date: string;
  doctor: string;
  summary: string;
  fileSize?: string;
  tags: string[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'alert' | 'appointment' | 'system' | 'lab';
}

export const MOCK_PATIENTS: Patient[] = [
  {
    id: 'PAT-1001',
    name: 'Eleanor Vance',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    age: 58,
    gender: 'Female',
    bloodType: 'A+',
    phone: '+1 (555) 234-5678',
    email: 'eleanor.vance@example.com',
    address: '742 Evergreen Terrace, Springfield, IL',
    department: 'Endocrinology',
    lastVisit: '2026-07-22',
    condition: 'Type 2 Diabetes Mellitus',
    status: 'Critical',
    riskLevel: 'Critical',
    vitals: { bp: '142/92', pulse: 88, glucose: 210, temp: 98.6, weight: 78.5, height: 165 }
  },
  {
    id: 'PAT-1002',
    name: 'Marcus Holloway',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    age: 42,
    gender: 'Male',
    bloodType: 'O+',
    phone: '+1 (555) 345-6789',
    email: 'marcus.h@example.com',
    address: '1048 Mission St, San Francisco, CA',
    department: 'Cardiology',
    lastVisit: '2026-07-20',
    condition: 'Essential Hypertension',
    status: 'Stable',
    riskLevel: 'Medium',
    vitals: { bp: '130/84', pulse: 74, glucose: 110, temp: 98.4, weight: 85.0, height: 180 }
  },
  {
    id: 'PAT-1003',
    name: 'Sophia Chen',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    age: 29,
    gender: 'Female',
    bloodType: 'B-',
    phone: '+1 (555) 456-7890',
    email: 'sophia.chen@example.com',
    address: '88 Tech Blvd, Austin, TX',
    department: 'Neurology',
    lastVisit: '2026-07-23',
    condition: 'Migraine with Aura',
    status: 'Active',
    riskLevel: 'Low',
    vitals: { bp: '118/76', pulse: 68, glucose: 95, temp: 98.2, weight: 62.0, height: 168 }
  },
  {
    id: 'PAT-1004',
    name: 'David Miller',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    age: 67,
    gender: 'Male',
    bloodType: 'AB+',
    phone: '+1 (555) 567-8901',
    email: 'david.m@example.com',
    address: '350 Fifth Ave, New York, NY',
    department: 'Pulmonology',
    lastVisit: '2026-07-18',
    condition: 'COPD Stage II',
    status: 'Critical',
    riskLevel: 'High',
    vitals: { bp: '138/88', pulse: 92, glucose: 145, temp: 99.1, weight: 91.2, height: 175 }
  },
  {
    id: 'PAT-1005',
    name: 'Amara Okafor',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    age: 35,
    gender: 'Female',
    bloodType: 'O-',
    phone: '+1 (555) 678-9012',
    email: 'amara.o@example.com',
    address: '120 Peachtree St, Atlanta, GA',
    department: 'Obstetrics',
    lastVisit: '2026-07-24',
    condition: 'Routine Prenatal Care',
    status: 'Active',
    riskLevel: 'Low',
    vitals: { bp: '115/72', pulse: 72, glucose: 88, temp: 98.6, weight: 68.0, height: 170 }
  }
];

export const MOCK_RECORDS: MedicalRecordItem[] = [
  {
    id: 'REC-901',
    patientId: 'PAT-1001',
    patientName: 'Eleanor Vance',
    type: 'Lab',
    title: 'Comprehensive Metabolic Panel & HbA1c',
    date: '2026-07-22',
    doctor: 'Dr. Sarah Jenkins',
    summary: 'Fasting glucose 210 mg/dL, HbA1c 8.9%. Elevated serum creatinine noted.',
    fileSize: '2.4 MB',
    tags: ['Lab Result', 'HbA1c', 'Diabetes']
  },
  {
    id: 'REC-902',
    patientId: 'PAT-1001',
    patientName: 'Eleanor Vance',
    type: 'Prescription',
    title: 'Metformin 1000mg & Insulin Glargine Adjustment',
    date: '2026-07-22',
    doctor: 'Dr. Sarah Jenkins',
    summary: 'Increase Metformin to 1000mg BID. Add 10 units Insulin Glargine at bedtime.',
    fileSize: '450 KB',
    tags: ['Prescription', 'Medication']
  },
  {
    id: 'REC-903',
    patientId: 'PAT-1002',
    patientName: 'Marcus Holloway',
    type: 'Imaging',
    title: 'Echocardiogram 2D Doppler Study',
    date: '2026-07-20',
    doctor: 'Dr. Robert Vance',
    summary: 'Normal LVEF (62%). Mild left ventricular hypertrophy secondary to chronic HTN.',
    fileSize: '18.5 MB',
    tags: ['Cardiac', 'Ultrasound', 'ECHO']
  },
  {
    id: 'REC-904',
    patientId: 'PAT-1003',
    patientName: 'Sophia Chen',
    type: 'Visit Note',
    title: 'Neurology Consultation & Symptom Log Review',
    date: '2026-07-23',
    doctor: 'Dr. Anita Patel',
    summary: 'Migraine frequency reduced from 4/month to 1/month post-prophylaxis.',
    fileSize: '820 KB',
    tags: ['Consultation', 'Neurology']
  }
];

export const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'N-1',
    title: 'Critical Lab Alert',
    message: 'Eleanor Vance (PAT-1001) HbA1c level exceeds threshold (8.9%).',
    time: '5 mins ago',
    read: false,
    type: 'alert'
  },
  {
    id: 'N-2',
    title: 'AI Risk Re-classification',
    message: 'David Miller elevated to High Risk due to worsening COPD oxygen saturation.',
    time: '25 mins ago',
    read: false,
    type: 'alert'
  },
  {
    id: 'N-3',
    title: 'Upcoming Appointment',
    message: 'Dr. Jenkins has 3 scheduled consultations starting in 30 minutes.',
    time: '1 hour ago',
    read: true,
    type: 'appointment'
  }
];

export const MOCK_APPOINTMENTS = [
  { id: 'APP-1', time: '09:00 AM', patientName: 'Eleanor Vance', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', department: 'Endocrinology', status: 'Confirmed' },
  { id: 'APP-2', time: '10:30 AM', patientName: 'Marcus Holloway', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80', department: 'Cardiology', status: 'In Progress' },
  { id: 'APP-3', time: '01:15 PM', patientName: 'Amara Okafor', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80', department: 'Obstetrics', status: 'Waiting' },
  { id: 'APP-4', time: '03:00 PM', patientName: 'Sophia Chen', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80', department: 'Neurology', status: 'Scheduled' }
];

export const CHART_VISITS_TREND = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
  datasets: [
    {
      label: 'Patient Visits',
      data: [420, 480, 510, 490, 560, 620, 680],
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      fill: true,
      tension: 0.4
    }
  ]
};

export const CHART_DEPARTMENT_DIST = {
  labels: ['Cardiology', 'Endocrinology', 'Neurology', 'Pulmonology', 'Obstetrics'],
  datasets: [
    {
      data: [28, 22, 18, 16, 16],
      backgroundColor: ['#3b82f6', '#60a5fa', '#10b981', '#f59e0b', '#8b5cf6'],
      borderWidth: 0
    }
  ]
};

export const CHART_ANALYTICS = {
  visitsOverTime: {
    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    datasets: [
      { label: 'This Month', data: [145, 162, 178, 195], borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.1)', fill: true, tension: 0.4 },
      { label: 'Last Month', data: [130, 148, 155, 168], borderColor: '#94a3b8', borderDash: [5, 5], fill: false, tension: 0.4 }
    ]
  },
  revenueByDept: {
    labels: ['Cardiology', 'Endocrinology', 'Neurology', 'Pulmonology', 'Obstetrics'],
    datasets: [{ label: 'Revenue ($K)', data: [85, 72, 58, 64, 48], backgroundColor: '#3b82f6', borderRadius: 8 }]
  },
  demographics: {
    labels: ['18-30', '31-45', '46-60', '61-75', '75+'],
    datasets: [{ data: [15, 28, 32, 18, 7], backgroundColor: ['#60a5fa', '#3b82f6', '#2563eb', '#1d4ed8', '#1e3a8a'], borderWidth: 0 }]
  },
  appointmentTypes: {
    labels: ['Consultation', 'Follow-up', 'Procedure', 'Lab Review', 'Telehealth'],
    datasets: [
      { label: 'Scheduled', data: [45, 38, 22, 18, 12], backgroundColor: '#3b82f6' },
      { label: 'Completed', data: [42, 35, 20, 16, 10], backgroundColor: '#10b981' },
      { label: 'Cancelled', data: [3, 3, 2, 2, 2], backgroundColor: '#ef4444' }
    ]
  }
};

export const AI_CONTRIBUTING_FACTORS = [
  { factor: 'HbA1c Level (8.9%)', importance: 92 },
  { factor: 'Fasting Glucose (210 mg/dL)', importance: 88 },
  { factor: 'BMI (28.8)', importance: 72 },
  { factor: 'Family History', importance: 65 },
  { factor: 'Sedentary Lifestyle', importance: 58 },
  { factor: 'Age (58 years)', importance: 45 }
];

export const AI_RECOMMENDATIONS = [
  'Schedule endocrinology follow-up within 2 weeks',
  'Adjust Metformin dosage and monitor glucose daily',
  'Refer to nutritionist for diabetes management plan',
  'Order repeat HbA1c in 3 months',
  'Consider continuous glucose monitoring (CGM)'
];

export const MEDICAL_HISTORY = [
  { id: 'MH-1', type: 'diagnosis', title: 'Type 2 Diabetes Mellitus', subtitle: 'Dr. Sarah Jenkins — Endocrinology', date: '2024-03-15', detail: 'Initial diagnosis confirmed via fasting glucose >126 mg/dL and HbA1c 7.2%.' },
  { id: 'MH-2', type: 'visit', title: 'Quarterly Check-up', subtitle: 'Dr. Sarah Jenkins — Endocrinology', date: '2025-01-20', detail: 'HbA1c improved to 7.8%. Patient reports improved diet adherence.' },
  { id: 'MH-3', type: 'procedure', title: 'Diabetic Retinopathy Screening', subtitle: 'Dr. Lisa Wong — Ophthalmology', date: '2025-06-10', detail: 'Mild non-proliferative retinopathy detected. Follow-up in 6 months.' },
  { id: 'MH-4', type: 'diagnosis', title: 'Diabetic Nephropathy — Stage 2', subtitle: 'Dr. Sarah Jenkins — Endocrinology', date: '2026-05-05', detail: 'Microalbuminuria detected. ACE inhibitor initiated.' },
  { id: 'MH-5', type: 'visit', title: 'Critical Lab Review', subtitle: 'Dr. Sarah Jenkins — Endocrinology', date: '2026-07-22', detail: 'HbA1c elevated to 8.9%. Medication adjustment required.' }
];

export const ANALYTICS_KPIS = [
  { label: 'Total Visits', value: 680, change: 12.4, isUp: true },
  { label: 'Revenue', value: 327, prefix: '$', suffix: 'K', change: 8.2, isUp: true },
  { label: 'New Patients', value: 48, change: -3.1, isUp: false },
  { label: 'Avg. Wait Time', value: 14, suffix: ' min', change: -15.0, isUp: true }
];

export const CURRENT_USER = {
  name: 'Dr. Sarah Jenkins',
  role: 'Chief Endocrinologist',
  avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&auto=format&fit=crop&q=80',
  email: 'sarah.jenkins@aetheria.health'
};
