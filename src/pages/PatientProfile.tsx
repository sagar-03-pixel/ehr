import React, { useCallback, useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import {
  Pencil,
  Pill,
  Plus,
  Phone,
  Mail,
  MapPin,
  BrainCircuit,
  Activity,
  Loader2,
  Printer
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { TimelineItem } from '@/components/shared/TimelineItem';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { Avatar } from '@/components/shared/Avatar';
import { Modal } from '@/components/shared/Modal';
import { CardSkeleton } from '@/components/shared/Skeleton';
import { apiFetch, PatientItem } from '@/lib/api';
import { cn } from '@/lib/utils';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

const TABS = ['Overview', 'Clinical Visits', 'Prescriptions & Vitals', 'AI Risk History'] as const;
type Tab = typeof TABS[number];

export const PatientProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('Overview');
  const [patient, setPatient] = useState<PatientItem | null>(null);
  const [loading, setLoading] = useState(true);

  // Add record modal state
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [savingRecord, setSavingRecord] = useState(false);
  const [recordForm, setRecordForm] = useState({
    visit_date: new Date().toISOString().split('T')[0],
    symptoms: '',
    diagnosis: '',
    medicines: '',
    blood_pressure: '120/80',
    sugar_level: '110',
    temperature: '98.6',
    heart_rate: '74',
    treatment_plan: '',
    doctor_notes: '',
  });

  // Edit patient modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    age: '',
    phone: '',
    email: '',
    blood_group: '',
    height: '',
    weight: '',
    address: '',
  });

  const loadPatient = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await apiFetch<{ item: PatientItem }>(`/api/patients/${id}`);
      setPatient(res.item);
      setEditForm({
        name: res.item.name,
        age: String(res.item.age),
        phone: res.item.phone,
        email: res.item.email || '',
        blood_group: res.item.blood_group || '',
        height: res.item.height ? String(res.item.height) : '',
        weight: res.item.weight ? String(res.item.weight) : '',
        address: res.item.address || '',
      });
    } catch {
      setPatient(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPatient();
  }, [loadPatient]);

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    try {
      setSavingRecord(true);
      await apiFetch('/api/records', {
        method: 'POST',
        body: JSON.stringify({
          patient_id: patient.id,
          ...recordForm,
        }),
      });
      toast.success('Medical record added to timeline.');
      setRecordModalOpen(false);
      setRecordForm({
        visit_date: new Date().toISOString().split('T')[0],
        symptoms: '',
        diagnosis: '',
        medicines: '',
        blood_pressure: '120/80',
        sugar_level: '110',
        temperature: '98.6',
        heart_rate: '74',
        treatment_plan: '',
        doctor_notes: '',
      });
      await loadPatient();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add medical record.');
    } finally {
      setSavingRecord(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    try {
      setSavingEdit(true);
      await apiFetch(`/api/patients/${patient.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...editForm,
          age: Number(editForm.age),
          height: editForm.height ? Number(editForm.height) : null,
          weight: editForm.weight ? Number(editForm.weight) : null,
        }),
      });
      toast.success('Patient profile updated.');
      setEditModalOpen(false);
      await loadPatient();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update patient.');
    } finally {
      setSavingEdit(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <CardSkeleton />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2"><CardSkeleton /></div>
          <CardSkeleton />
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="text-center py-20">
        <p className="text-text-secondary">Patient not found.</p>
        <Link to="/patients" className="text-primary-600 text-sm font-semibold mt-2 inline-block hover:underline">
          Back to Patients
        </Link>
      </div>
    );
  }

  const records = patient.medical_records || [];
  const predictions = patient.predictions || [];
  const latestPred = predictions[0];

  const sortedRecordsAsc = [...records].reverse();
  const vitalsChart = {
    labels: sortedRecordsAsc.length > 0
      ? sortedRecordsAsc.map((r) => r.visit_date)
      : ['Baseline'],
    datasets: [
      {
        label: 'Blood Glucose (mg/dL)',
        data: sortedRecordsAsc.length > 0
          ? sortedRecordsAsc.map((r) => r.sugar_level ?? 100)
          : [patient.latest_vitals.sugar_level],
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59,130,246,0.12)',
        fill: true,
        tension: 0.4,
      },
    ],
  };

  return (
    <div>
      <PageHeader
        title={patient.name}
        breadcrumbs={[{ label: 'Home' }, { label: 'Patients', href: '/patients' }, { label: patient.patient_code }]}
        action={{
          label: 'Run AI Assessment',
          icon: <BrainCircuit className="w-4 h-4" />,
          onClick: () => navigate(`/ai-prediction?patientId=${patient.id}`),
        }}
      />

      {/* Header Card */}
      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft mb-6">
        <div className="flex flex-col md:flex-row gap-6">
          <Avatar name={patient.name} size="xl" className="rounded-2xl ring-4 ring-primary-500/10" />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-2xl font-extrabold text-text-primary dark:text-text-primary-dark">{patient.name}</h2>
                  <RiskBadge level={patient.latest_risk} />
                </div>
                <p className="text-sm text-text-secondary mt-1">
                  {patient.age} years · {patient.gender} · {patient.blood_group || 'Blood N/A'} · BMI {patient.bmi ?? '—'} · {patient.patient_code}
                </p>
                <div className="flex flex-wrap gap-4 mt-3 text-xs text-text-secondary">
                  <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {patient.phone}</span>
                  {patient.email && <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {patient.email}</span>}
                  {patient.address && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {patient.address}</span>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setEditModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-border dark:border-border-dark hover:bg-background transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  onClick={() => setRecordModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-primary-500 text-white hover:bg-primary-600 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Visit Record
                </button>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-border dark:border-border-dark hover:bg-background transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto mb-6 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark p-1 rounded-xl">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all',
              activeTab === tab
                ? 'bg-primary-500 text-white shadow-sm'
                : 'text-text-secondary hover:text-text-primary'
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === 'Overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft">
            <h3 className="text-lg font-bold mb-4">Glucose Vitals Trend</h3>
            <div className="h-48">
              <Line
                data={vitalsChart}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { grid: { color: 'rgba(148,163,184,0.1)' } }, x: { grid: { display: false } } },
                }}
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              {[
                { label: 'Blood Pressure', value: patient.latest_vitals.blood_pressure },
                { label: 'Heart Rate', value: `${patient.latest_vitals.heart_rate} bpm` },
                { label: 'Blood Sugar', value: `${patient.latest_vitals.sugar_level} mg/dL` },
                { label: 'Temperature', value: `${patient.latest_vitals.temperature}°F` },
              ].map((v) => (
                <div key={v.label} className="bg-background dark:bg-background-dark rounded-xl p-3 text-center">
                  <p className="text-xs text-text-secondary">{v.label}</p>
                  <p className="text-sm font-bold mt-0.5">{v.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div
            onClick={() => navigate(`/ai-prediction?patientId=${patient.id}`)}
            className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft cursor-pointer hover:shadow-soft-hover transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 mb-4">
                <BrainCircuit className="w-5 h-5 text-primary-500" />
                <h3 className="text-lg font-bold">Latest AI Assessment</h3>
              </div>
              <RiskBadge level={patient.latest_risk} className="mb-3" />
              {latestPred ? (
                <>
                  <p className="text-2xl font-extrabold">{latestPred.probability}% <span className="text-xs font-medium text-text-secondary">risk probability</span></p>
                  <p className="text-xs text-text-secondary mt-2 leading-relaxed">{latestPred.recommendation}</p>
                </>
              ) : (
                <p className="text-sm text-text-secondary">No AI risk evaluation run yet for this patient.</p>
              )}
            </div>
            <p className="text-xs text-primary-600 dark:text-primary-400 font-semibold mt-4 group-hover:underline">
              Run new AI assessment →
            </p>
          </div>
        </div>
      )}

      {/* Clinical Visits Timeline */}
      {activeTab === 'Clinical Visits' && (
        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft">
          {records.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-sm text-text-secondary">No clinical visit records found yet.</p>
              <button onClick={() => setRecordModalOpen(true)} className="mt-3 text-sm font-semibold text-primary-600 hover:underline">
                + Add First Medical Record
              </button>
            </div>
          ) : (
            records.map((rec, i) => (
              <TimelineItem
                key={rec.id}
                title={rec.diagnosis}
                subtitle={`${rec.doctor_name} · BP ${rec.blood_pressure || 'N/A'} · Glucose ${rec.sugar_level ?? 'N/A'} mg/dL`}
                date={rec.visit_date}
                icon={Activity}
                iconBg="bg-primary-500 text-white"
                isLast={i === records.length - 1}
              >
                <div className="space-y-1">
                  <p><strong>Symptoms:</strong> {rec.symptoms}</p>
                  {rec.medicines && <p><strong>Rx:</strong> {rec.medicines}</p>}
                  {rec.treatment_plan && <p><strong>Plan:</strong> {rec.treatment_plan}</p>}
                  {rec.doctor_notes && <p className="text-text-secondary">{rec.doctor_notes}</p>}
                </div>
              </TimelineItem>
            ))
          )}
        </div>
      )}

      {/* Prescriptions & Vitals */}
      {activeTab === 'Prescriptions & Vitals' && (
        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft">
          <div className="space-y-3">
            {records.filter((r) => r.medicines).length === 0 ? (
              <p className="text-sm text-text-secondary text-center py-8">No prescriptions logged yet.</p>
            ) : (
              records.filter((r) => r.medicines).map((rec, i) => (
                <motion.div
                  key={rec.id}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-xl bg-background dark:bg-background-dark border border-border dark:border-border-dark"
                >
                  <div className="flex items-start gap-3">
                    <Pill className="w-5 h-5 text-primary-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-semibold">{rec.medicines}</p>
                      <p className="text-xs text-text-secondary">{rec.diagnosis} · Prescribed by {rec.doctor_name}</p>
                    </div>
                  </div>
                  <span className="text-xs text-text-secondary">{rec.visit_date}</span>
                </motion.div>
              ))
            )}
          </div>
        </div>
      )}

      {/* AI Risk History */}
      {activeTab === 'AI Risk History' && (
        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft">
          {predictions.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-sm text-text-secondary">No AI risk predictions logged for this patient.</p>
              <button onClick={() => navigate(`/ai-prediction?patientId=${patient.id}`)} className="mt-3 text-sm font-semibold text-primary-600 hover:underline">
                Run AI Risk Analysis
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {predictions.map((pred) => (
                <div key={pred.id} className="p-4 rounded-xl bg-background dark:bg-background-dark border border-border dark:border-border-dark flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <RiskBadge level={pred.risk_level} />
                      <span className="text-sm font-bold">{pred.prediction_result} ({pred.probability}%)</span>
                    </div>
                    <p className="text-xs text-text-secondary mt-1.5">{pred.recommendation}</p>
                  </div>
                  <span className="text-xs text-text-secondary whitespace-nowrap">
                    {pred.created_at ? new Date(pred.created_at).toLocaleDateString() : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Medical Record Modal */}
      <Modal
        isOpen={recordModalOpen}
        onClose={() => setRecordModalOpen(false)}
        title={`New Clinical Record — ${patient.name}`}
        maxWidth="2xl"
        footer={
          <>
            <button onClick={() => setRecordModalOpen(false)} className="px-4 py-2 rounded-xl text-sm border border-border dark:border-border-dark">Cancel</button>
            <button
              onClick={handleSaveRecord}
              disabled={savingRecord}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-primary-500 text-white hover:bg-primary-600 flex items-center gap-2 disabled:opacity-70"
            >
              {savingRecord && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Record
            </button>
          </>
        }
      >
        <form className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[65vh] overflow-y-auto pr-1">
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Visit Date</label>
            <input type="date" value={recordForm.visit_date} onChange={(e) => setRecordForm({ ...recordForm, visit_date: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Blood Pressure</label>
            <input value={recordForm.blood_pressure} onChange={(e) => setRecordForm({ ...recordForm, blood_pressure: e.target.value })} placeholder="120/80" className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Blood Sugar (mg/dL)</label>
            <input type="number" step="0.1" value={recordForm.sugar_level} onChange={(e) => setRecordForm({ ...recordForm, sugar_level: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Heart Rate (bpm)</label>
            <input type="number" value={recordForm.heart_rate} onChange={(e) => setRecordForm({ ...recordForm, heart_rate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-text-secondary mb-1 block">Symptoms *</label>
            <textarea rows={2} value={recordForm.symptoms} onChange={(e) => setRecordForm({ ...recordForm, symptoms: e.target.value })} placeholder="Describe chief complaints..." className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-text-secondary mb-1 block">Diagnosis *</label>
            <input value={recordForm.diagnosis} onChange={(e) => setRecordForm({ ...recordForm, diagnosis: e.target.value })} placeholder="Clinical diagnosis" className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-text-secondary mb-1 block">Prescriptions / Medications</label>
            <textarea rows={2} value={recordForm.medicines} onChange={(e) => setRecordForm({ ...recordForm, medicines: e.target.value })} placeholder="Medication & dosage" className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-text-secondary mb-1 block">Treatment Plan</label>
            <textarea rows={2} value={recordForm.treatment_plan} onChange={(e) => setRecordForm({ ...recordForm, treatment_plan: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
        </form>
      </Modal>

      {/* Edit Patient Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Edit Patient Details"
        maxWidth="lg"
        footer={
          <>
            <button onClick={() => setEditModalOpen(false)} className="px-4 py-2 rounded-xl text-sm border border-border dark:border-border-dark">Cancel</button>
            <button
              onClick={handleSaveEdit}
              disabled={savingEdit}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-primary-500 text-white hover:bg-primary-600 flex items-center gap-2 disabled:opacity-70"
            >
              {savingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Changes
            </button>
          </>
        }
      >
        <form className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-text-secondary mb-1 block">Full Name</label>
            <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Age</label>
            <input type="number" value={editForm.age} onChange={(e) => setEditForm({ ...editForm, age: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Phone</label>
            <input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Height (cm)</label>
            <input type="number" step="0.1" value={editForm.height} onChange={(e) => setEditForm({ ...editForm, height: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Weight (kg)</label>
            <input type="number" step="0.1" value={editForm.weight} onChange={(e) => setEditForm({ ...editForm, weight: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-text-secondary mb-1 block">Address</label>
            <input value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm" />
          </div>
        </form>
      </Modal>
    </div>
  );
};
