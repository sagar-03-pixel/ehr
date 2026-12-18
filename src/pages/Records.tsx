import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, Printer, Plus, Search, Trash2, Loader2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { Modal } from '@/components/shared/Modal';
import { apiFetch, MedicalRecordItem, PatientItem } from '@/lib/api';
import { cn } from '@/lib/utils';

export const RecordsPage: React.FC = () => {
  const [records, setRecords] = useState<MedicalRecordItem[]>([]);
  const [patients, setPatients] = useState<PatientItem[]>([]);
  const [selected, setSelected] = useState<MedicalRecordItem | null>(null);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [patientFilter, setPatientFilter] = useState<string>('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formState, setFormState] = useState({
    patient_id: '',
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

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [recRes, patRes] = await Promise.all([
        apiFetch<{ items: MedicalRecordItem[] }>('/api/records'),
        apiFetch<{ items: PatientItem[] }>('/api/patients'),
      ]);
      setRecords(recRes.items);
      setPatients(patRes.items);
      if (recRes.items.length > 0) {
        setSelected((prev) => (prev ? recRes.items.find((r) => r.id === prev.id) || recRes.items[0] : recRes.items[0]));
      } else {
        setSelected(null);
      }
      if (patRes.items.length > 0) {
        setFormState((f) => ({ ...f, patient_id: f.patient_id || String(patRes.items[0].id) }));
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load medical records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        r.diagnosis.toLowerCase().includes(q) ||
        r.symptoms.toLowerCase().includes(q) ||
        r.patient_name.toLowerCase().includes(q) ||
        r.patient_code.toLowerCase().includes(q);
      const matchPatient = patientFilter === 'ALL' || String(r.patient_id) === patientFilter;
      return matchSearch && matchPatient;
    });
  }, [records, search, patientFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await apiFetch<{ item: MedicalRecordItem; message: string }>('/api/records', {
        method: 'POST',
        body: JSON.stringify({
          ...formState,
          patient_id: Number(formState.patient_id),
        }),
      });
      toast.success(res.message);
      setCreateOpen(false);
      setFormState((prev) => ({
        ...prev,
        symptoms: '',
        diagnosis: '',
        medicines: '',
        treatment_plan: '',
        doctor_notes: '',
      }));
      setRecords((prev) => [res.item, ...prev]);
      setSelected(res.item);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create medical record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/records/${id}`, { method: 'DELETE' });
      const remaining = records.filter((r) => r.id !== id);
      setRecords(remaining);
      setSelected(remaining[0] || null);
      setMobileShowDetail(false);
      toast.success('Medical record deleted.');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete record.');
    }
  };

  const handleDownload = (rec: MedicalRecordItem) => {
    const content = [
      `AETHERIA EHR — CLINICAL VISIT SUMMARY`,
      `====================================`,
      `Patient: ${rec.patient_name} (${rec.patient_code})`,
      `Clinician: ${rec.doctor_name}`,
      `Visit Date: ${rec.visit_date}`,
      ``,
      `Vitals:`,
      `- Blood Pressure: ${rec.blood_pressure || 'N/A'}`,
      `- Blood Sugar: ${rec.sugar_level ?? 'N/A'} mg/dL`,
      `- Temperature: ${rec.temperature ?? 'N/A'} °F`,
      `- Heart Rate: ${rec.heart_rate ?? 'N/A'} bpm`,
      ``,
      `Symptoms: ${rec.symptoms}`,
      `Diagnosis: ${rec.diagnosis}`,
      `Prescriptions: ${rec.medicines || 'None'}`,
      `Treatment Plan: ${rec.treatment_plan || 'None'}`,
      `Doctor Notes: ${rec.doctor_notes || 'None'}`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EHR_Record_${rec.patient_code}_${rec.visit_date}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title="Medical Records"
        description="Browse, log, and export clinical encounter records"
        breadcrumbs={[{ label: 'Home' }, { label: 'Records' }]}
        action={{ label: 'New Clinical Record', icon: <Plus className="w-4 h-4" />, onClick: () => setCreateOpen(true) }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:h-[calc(100vh-220px)] lg:min-h-[520px]">
        {/* Left Panel — Record List */}
        <div
          className={cn(
            'lg:col-span-2 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl shadow-soft flex flex-col overflow-hidden max-h-[520px] lg:max-h-none',
            mobileShowDetail && 'hidden lg:flex'
          )}
        >
          <div className="p-4 border-b border-border dark:border-border-dark space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search diagnosis, symptoms, patient..."
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <select
              value={patientFilter}
              onChange={(e) => setPatientFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-xs font-medium"
            >
              <option value="ALL">All Patients ({records.length} records)</option>
              {patients.map((p) => (
                <option key={p.id} value={String(p.id)}>{p.name} ({p.patient_code})</option>
              ))}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {loading ? (
              <div className="p-6 text-center text-xs text-text-secondary">Loading clinical records...</div>
            ) : filtered.length === 0 ? (
              <div className="p-6 text-center text-xs text-text-secondary">No medical records match your filter.</div>
            ) : (
              filtered.map((record) => (
                <button
                  key={record.id}
                  onClick={() => {
                    setSelected(record);
                    setMobileShowDetail(true);
                  }}
                  className="relative w-full text-left p-3 rounded-xl transition-colors"
                >
                  {selected?.id === record.id && (
                    <motion.div
                      layoutId="record-highlight"
                      className="absolute inset-0 bg-primary-500/10 dark:bg-primary-500/20 rounded-xl border border-primary-500/20"
                      transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                    />
                  )}
                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-primary-500/10 text-primary-600 dark:text-primary-400">
                        {record.patient_code}
                      </span>
                      <span className="text-[10px] text-text-secondary">{record.visit_date}</span>
                    </div>
                    <p className="text-sm font-semibold text-text-primary dark:text-text-primary-dark line-clamp-1">
                      {record.diagnosis}
                    </p>
                    <p className="text-xs text-text-secondary mt-0.5">{record.patient_name} · {record.doctor_name}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right Panel — Detail */}
        <div
          className={cn(
            'lg:col-span-3 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl shadow-soft flex flex-col overflow-hidden',
            !mobileShowDetail && 'hidden lg:flex'
          )}
        >
          {selected ? (
            <>
              <div className="p-5 sm:p-6 border-b border-border dark:border-border-dark">
                <button
                  onClick={() => setMobileShowDetail(false)}
                  className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-primary-600 mb-3"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to records list
                </button>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-semibold mb-2 bg-primary-500/10 text-primary-600">
                      Visit #{selected.id}
                    </span>
                    <h2 className="text-xl font-bold text-text-primary dark:text-text-primary-dark">{selected.diagnosis}</h2>
                    <p className="text-sm text-text-secondary mt-1">
                      {selected.patient_name} ({selected.patient_code}) · {selected.doctor_name} · {selected.visit_date}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleDownload(selected)}
                      aria-label="Download"
                      className="p-2 rounded-xl border border-border dark:border-border-dark hover:bg-background transition-colors"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => window.print()}
                      aria-label="Print"
                      className="p-2 rounded-xl border border-border dark:border-border-dark hover:bg-background transition-colors"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(selected.id)}
                      aria-label="Delete record"
                      className="p-2 rounded-xl border border-border dark:border-border-dark text-danger-500 hover:bg-red-500/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-4">
                {/* Vitals Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Blood Pressure', val: selected.blood_pressure || 'N/A' },
                    { label: 'Blood Sugar', val: selected.sugar_level != null ? `${selected.sugar_level} mg/dL` : 'N/A' },
                    { label: 'Temperature', val: selected.temperature != null ? `${selected.temperature}°F` : 'N/A' },
                    { label: 'Heart Rate', val: selected.heart_rate != null ? `${selected.heart_rate} bpm` : 'N/A' },
                  ].map((v) => (
                    <div key={v.label} className="bg-background dark:bg-background-dark border border-border dark:border-border-dark rounded-xl p-3">
                      <p className="text-[11px] text-text-secondary">{v.label}</p>
                      <p className="text-sm font-bold mt-0.5">{v.val}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-background dark:bg-background-dark border border-border dark:border-border-dark rounded-xl p-4 space-y-3 text-sm">
                  <div>
                    <p className="text-xs font-semibold text-text-secondary uppercase">Chief Symptoms</p>
                    <p className="mt-1">{selected.symptoms}</p>
                  </div>
                  {selected.medicines && (
                    <div>
                      <p className="text-xs font-semibold text-text-secondary uppercase">Prescriptions</p>
                      <p className="mt-1">{selected.medicines}</p>
                    </div>
                  )}
                  {selected.treatment_plan && (
                    <div>
                      <p className="text-xs font-semibold text-text-secondary uppercase">Treatment Plan</p>
                      <p className="mt-1">{selected.treatment_plan}</p>
                    </div>
                  )}
                  {selected.doctor_notes && (
                    <div>
                      <p className="text-xs font-semibold text-text-secondary uppercase">Clinician Notes</p>
                      <p className="mt-1 text-text-secondary">{selected.doctor_notes}</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <FileText className="w-16 h-16 text-text-secondary/30 mb-4" />
              <p className="text-lg font-semibold text-text-secondary">No record selected</p>
              <p className="text-sm text-text-secondary/70 mt-1">Select a clinical record from the list or add a new visit</p>
            </div>
          )}
        </div>
      </div>

      {/* Create Record Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Log Clinical Visit Record"
        description="Save vitals, diagnosis, and prescriptions directly to the patient EHR"
        maxWidth="2xl"
        footer={
          <>
            <button onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl text-sm border border-border dark:border-border-dark hover:bg-background transition-colors">
              Cancel
            </button>
            <button
              onClick={handleCreate}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-primary-500 text-white hover:bg-primary-600 flex items-center gap-2 disabled:opacity-70"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Record
            </button>
          </>
        }
      >
        <form className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[65vh] overflow-y-auto pr-1">
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Patient *</label>
            <select
              value={formState.patient_id}
              onChange={(e) => setFormState({ ...formState, patient_id: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.patient_code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Visit Date</label>
            <input
              type="date"
              value={formState.visit_date}
              onChange={(e) => setFormState({ ...formState, visit_date: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Blood Pressure</label>
            <input
              value={formState.blood_pressure}
              onChange={(e) => setFormState({ ...formState, blood_pressure: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Blood Sugar (mg/dL)</label>
            <input
              type="number"
              step="0.1"
              value={formState.sugar_level}
              onChange={(e) => setFormState({ ...formState, sugar_level: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Temperature (°F)</label>
            <input
              type="number"
              step="0.1"
              value={formState.temperature}
              onChange={(e) => setFormState({ ...formState, temperature: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Heart Rate (bpm)</label>
            <input
              type="number"
              value={formState.heart_rate}
              onChange={(e) => setFormState({ ...formState, heart_rate: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-text-secondary mb-1 block">Symptoms *</label>
            <textarea
              rows={2}
              value={formState.symptoms}
              onChange={(e) => setFormState({ ...formState, symptoms: e.target.value })}
              placeholder="Chief complaints and observations..."
              className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-text-secondary mb-1 block">Diagnosis *</label>
            <input
              value={formState.diagnosis}
              onChange={(e) => setFormState({ ...formState, diagnosis: e.target.value })}
              placeholder="Primary clinical diagnosis"
              className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-text-secondary mb-1 block">Prescriptions / Medicines</label>
            <textarea
              rows={2}
              value={formState.medicines}
              onChange={(e) => setFormState({ ...formState, medicines: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-text-secondary mb-1 block">Treatment Plan & Notes</label>
            <textarea
              rows={2}
              value={formState.treatment_plan}
              onChange={(e) => setFormState({ ...formState, treatment_plan: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
