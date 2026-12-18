import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Eye, Pencil, Trash2, Loader2, BrainCircuit } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { SearchFilterBar } from '@/components/shared/SearchFilterBar';
import { DataTable, Column } from '@/components/shared/DataTable';
import { Modal } from '@/components/shared/Modal';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { Avatar } from '@/components/shared/Avatar';
import { apiFetch, AuthUser, PatientItem } from '@/lib/api';

const patientSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  age: z.coerce.number().min(0, 'Min age 0').max(120, 'Max age 120'),
  gender: z.enum(['Male', 'Female', 'Other']),
  phone: z.string().min(7, 'Valid phone number is required'),
  email: z.string().email('Invalid email').or(z.literal('')).optional(),
  blood_group: z.string().optional(),
  height: z.union([z.coerce.number().min(30).max(250), z.literal('')]).optional(),
  weight: z.union([z.coerce.number().min(1).max(300), z.literal('')]).optional(),
  emergency_contact: z.string().optional(),
  address: z.string().optional(),
  doctor_id: z.string().optional(),
});

type PatientForm = z.infer<typeof patientSchema>;

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const PatientsPage: React.FC = () => {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientItem[]>([]);
  const [doctors, setDoctors] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<PatientItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PatientItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<PatientForm>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      name: '', age: 35, gender: 'Male', phone: '', email: '',
      blood_group: 'O+', height: '', weight: '', emergency_contact: '', address: '', doctor_id: '',
    },
  });

  const watchedHeight = Number(form.watch('height'));
  const watchedWeight = Number(form.watch('weight'));
  const liveBmi = watchedHeight > 0 && watchedWeight > 0
    ? (watchedWeight / Math.pow(watchedHeight / 100, 2)).toFixed(1)
    : null;

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [patRes, docRes] = await Promise.all([
        apiFetch<{ items: PatientItem[] }>('/api/patients'),
        apiFetch<{ items: AuthUser[] }>('/api/doctors'),
      ]);
      setPatients(patRes.items);
      setDoctors(docRes.items);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load patients.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    return patients.filter((p) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.patient_code.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        (p.email && p.email.toLowerCase().includes(q));
      const matchGender = !filters.gender || p.gender === filters.gender;
      const matchRisk = !filters.risk || p.latest_risk === filters.risk;
      const matchBlood = !filters.blood_group || p.blood_group === filters.blood_group;
      return matchSearch && matchGender && matchRisk && matchBlood;
    });
  }, [patients, search, filters]);

  const handleSearch = useCallback((q: string) => setSearch(q), []);
  const handleFilterChange = useCallback((f: Record<string, string>) => setFilters(f), []);

  const openAdd = () => {
    setEditingPatient(null);
    form.reset({
      name: '', age: 35, gender: 'Male', phone: '', email: '',
      blood_group: 'O+', height: '', weight: '', emergency_contact: '', address: '', doctor_id: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: PatientItem) => {
    setEditingPatient(p);
    form.reset({
      name: p.name,
      age: p.age,
      gender: p.gender,
      phone: p.phone,
      email: p.email || '',
      blood_group: p.blood_group || '',
      height: p.height ?? '',
      weight: p.weight ?? '',
      emergency_contact: p.emergency_contact || '',
      address: p.address || '',
      doctor_id: p.doctor_id ? String(p.doctor_id) : '',
    });
    setModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await apiFetch<{ message: string }>(`/api/patients/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      setPatients((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      toast.success(res.message);
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete patient.');
    }
  };

  const onSubmit = async (data: PatientForm) => {
    try {
      setSubmitting(true);
      const payload = {
        ...data,
        height: data.height === '' ? null : Number(data.height),
        weight: data.weight === '' ? null : Number(data.weight),
        doctor_id: data.doctor_id ? Number(data.doctor_id) : null,
      };

      if (editingPatient) {
        const res = await apiFetch<{ item: PatientItem; message: string }>(`/api/patients/${editingPatient.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setPatients((prev) => prev.map((p) => (p.id === editingPatient.id ? res.item : p)));
        toast.success(res.message);
      } else {
        const res = await apiFetch<{ item: PatientItem; message: string }>('/api/patients', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setPatients((prev) => [res.item, ...prev]);
        toast.success(res.message);
      }
      setModalOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save patient.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns: Column<PatientItem>[] = [
    {
      key: 'name',
      header: 'Patient',
      sortable: true,
      render: (p) => (
        <div className="flex items-center gap-3">
          <Avatar name={p.name} size="md" />
          <div className="min-w-0">
            <p className="font-semibold truncate">{p.name}</p>
            <p className="text-xs text-text-secondary">{p.patient_code}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'age',
      header: 'Age / Gender',
      sortable: true,
      render: (p) => <span className="whitespace-nowrap">{p.age}y · {p.gender} {p.blood_group ? `(${p.blood_group})` : ''}</span>,
    },
    {
      key: 'bmi',
      header: 'BMI',
      sortable: true,
      render: (p) => <span>{p.bmi ? `${p.bmi} kg/m²` : '—'}</span>,
    },
    {
      key: 'doctor_name',
      header: 'Clinician',
      sortable: true,
      render: (p) => <span className="text-xs sm:text-sm whitespace-nowrap">{p.doctor_name}</span>,
    },
    {
      key: 'latest_risk',
      header: 'Risk Level',
      render: (p) => <RiskBadge level={p.latest_risk} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right whitespace-nowrap',
      render: (p) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => navigate(`/patients/${p.id}`)}
            title="View Profile"
            aria-label={`View ${p.name}`}
            className="p-1.5 rounded-lg hover:bg-primary-500/10 text-text-secondary hover:text-primary-600 transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate(`/ai-prediction?patientId=${p.id}`)}
            title="Run AI Prediction"
            aria-label={`AI predict ${p.name}`}
            className="p-1.5 rounded-lg hover:bg-emerald-500/10 text-text-secondary hover:text-emerald-600 transition-colors"
          >
            <BrainCircuit className="w-4 h-4" />
          </button>
          <button
            onClick={() => openEdit(p)}
            title="Edit Patient"
            aria-label={`Edit ${p.name}`}
            className="p-1.5 rounded-lg hover:bg-amber-500/10 text-text-secondary hover:text-amber-600 transition-colors"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={() => setDeleteTarget(p)}
            title="Delete Patient"
            aria-label={`Delete ${p.name}`}
            className="p-1.5 rounded-lg hover:bg-red-500/10 text-text-secondary hover:text-danger-500 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Patient Management"
        description="Register, search, and monitor patient profiles across the platform"
        breadcrumbs={[{ label: 'Home' }, { label: 'Patients' }]}
        action={{ label: 'Add Patient', icon: <Plus className="w-4 h-4" />, onClick: openAdd }}
      />

      <SearchFilterBar
        onSearch={handleSearch}
        onFilterChange={handleFilterChange}
        placeholder="Search by name, patient code (PAT-...), phone, or email..."
        filters={[
          { key: 'risk', label: 'Risk', options: ['Low', 'Medium', 'High'].map((r) => ({ label: `${r} Risk`, value: r })) },
          { key: 'gender', label: 'Gender', options: ['Male', 'Female', 'Other'].map((g) => ({ label: g, value: g })) },
          { key: 'blood_group', label: 'Blood Group', options: BLOOD_GROUPS.map((b) => ({ label: b, value: b })) },
        ]}
        className="mb-6"
      />

      <DataTable
        data={filtered}
        columns={columns}
        isLoading={loading}
        onRowClick={(p) => navigate(`/patients/${p.id}`)}
        pageSize={8}
        emptyMessage="No patients match your search criteria."
      />

      {/* Add / Edit Patient Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPatient ? `Edit ${editingPatient.name}` : 'Register New Patient'}
        description="Complete the clinical registration profile below"
        maxWidth="2xl"
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-sm font-medium border border-border dark:border-border-dark hover:bg-background transition-colors">
              Cancel
            </button>
            <button
              onClick={form.handleSubmit(onSubmit)}
              disabled={submitting}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-primary-500 text-white hover:bg-primary-600 flex items-center gap-2 disabled:opacity-70"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingPatient ? 'Save Changes' : 'Register Patient'}
            </button>
          </>
        }
      >
        <form className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[65vh] overflow-y-auto pr-1">
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-text-secondary mb-1 block">Full Name *</label>
            <input {...form.register('name')} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            {form.formState.errors.name && <p className="text-xs text-danger-500 mt-1">{form.formState.errors.name.message}</p>}
          </div>

          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Age *</label>
            <input {...form.register('age')} type="number" className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            {form.formState.errors.age && <p className="text-xs text-danger-500 mt-1">{form.formState.errors.age.message}</p>}
          </div>

          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Gender *</label>
            <select {...form.register('gender')} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Phone Number *</label>
            <input {...form.register('phone')} type="tel" className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            {form.formState.errors.phone && <p className="text-xs text-danger-500 mt-1">{form.formState.errors.phone.message}</p>}
          </div>

          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Email</label>
            <input {...form.register('email')} type="email" className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            {form.formState.errors.email && <p className="text-xs text-danger-500 mt-1">{form.formState.errors.email.message}</p>}
          </div>

          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Blood Group</label>
            <select {...form.register('blood_group')} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
              <option value="">Select Blood Group</option>
              {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Assigned Doctor</label>
            <select {...form.register('doctor_id')} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
              <option value="">Auto / Unassigned</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Height (cm)</label>
            <input {...form.register('height')} type="number" step="0.1" placeholder="175" className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>

          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 flex items-center justify-between">
              <span>Weight (kg)</span>
              {liveBmi && <span className="text-primary-500 font-semibold">Live BMI: {liveBmi}</span>}
            </label>
            <input {...form.register('weight')} type="number" step="0.1" placeholder="72" className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>

          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Emergency Contact</label>
            <input {...form.register('emergency_contact')} type="tel" className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>

          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">Address</label>
            <input {...form.register('address')} className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Patient Record"
        description="This will also remove all associated medical records and AI predictions."
        footer={
          <>
            <button onClick={() => setDeleteTarget(null)} className="px-4 py-2 rounded-xl text-sm border border-border dark:border-border-dark">Cancel</button>
            <button onClick={confirmDelete} className="px-4 py-2 rounded-xl text-sm font-semibold bg-danger-500 text-white hover:bg-red-600">Delete</button>
          </>
        }
      >
        <p className="text-sm text-text-secondary">
          Confirm deletion of <strong className="text-text-primary dark:text-text-primary-dark">{deleteTarget?.name}</strong> ({deleteTarget?.patient_code})?
        </p>
      </Modal>
    </div>
  );
};
