import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, Clock, Trash2, Download, Users, FileText, BrainCircuit, Server } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { KpiCard } from '@/components/shared/KpiCard';
import { Avatar } from '@/components/shared/Avatar';
import { Modal } from '@/components/shared/Modal';
import { apiFetch, DoctorAdminItem, getApiUrl } from '@/lib/api';
import { cn } from '@/lib/utils';

export const AdminPage: React.FC = () => {
  const [doctors, setDoctors] = useState<DoctorAdminItem[]>([]);
  const [stats, setStats] = useState({ patients: 0, doctors: 0, pending_doctors: 0, records: 0, predictions: 0 });
  const [health, setHealth] = useState<{ status: string; database: string; model_loaded: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<DoctorAdminItem | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [docsRes, dashRes, healthRes] = await Promise.all([
        apiFetch<{ items: DoctorAdminItem[] }>('/api/admin/doctors'),
        apiFetch<any>('/api/dashboard'),
        apiFetch<any>('/api/health'),
      ]);
      setDoctors(docsRes.items);
      setStats({
        patients: dashRes.patients,
        doctors: dashRes.doctors,
        pending_doctors: dashRes.pending_doctors,
        records: dashRes.records,
        predictions: dashRes.predictions,
      });
      setHealth(healthRes);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load admin console.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleApproval = async (doc: DoctorAdminItem) => {
    try {
      const nextState = !doc.is_approved;
      const res = await apiFetch<{ message: string }>(`/api/admin/doctors/${doc.id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ is_approved: nextState }),
      });
      toast.success(res.message);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update doctor status.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await apiFetch<{ message: string }>(`/api/admin/doctors/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      toast.success(res.message);
      setDeleteTarget(null);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete doctor.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Command Center"
        description="Manage clinician approvals, platform health, and database backups"
        breadcrumbs={[{ label: 'Home' }, { label: 'Admin Portal' }]}
        action={{
          label: 'Download DB Backup',
          icon: <Download className="w-4 h-4" />,
          onClick: () => {
            window.open(getApiUrl('/api/admin/backup'), '_blank');
          },
          variant: 'primary',
        }}
      />

      {/* System Health Banner */}
      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-5 shadow-soft flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary-500/10 text-primary-500">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold">Platform Status: {health?.status === 'ok' ? 'Operational' : 'Checking...'}</p>
            <p className="text-xs text-text-secondary">
              Database: {health?.database || '—'} · RandomForest ML Model: {health?.model_loaded ? 'Loaded & Ready' : 'Standby'}
            </p>
          </div>
        </div>
        <span className={cn(
          'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold',
          health?.status === 'ok' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/10 text-amber-600'
        )}>
          <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
          {health?.status === 'ok' ? 'Healthy' : 'Initializing'}
        </span>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Registered Patients" value={stats.patients} icon={Users} iconColor="bg-primary-500/10 text-primary-500" />
        <KpiCard label="Approved Doctors" value={stats.doctors} icon={ShieldCheck} iconColor="bg-emerald-500/10 text-emerald-500" />
        <KpiCard label="Pending Approvals" value={stats.pending_doctors} icon={Clock} iconColor="bg-amber-500/10 text-amber-500" />
        <KpiCard label="Total AI Predictions" value={stats.predictions} icon={BrainCircuit} iconColor="bg-rose-500/10 text-rose-500" />
      </div>

      {/* Clinician Management Table */}
      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl shadow-soft overflow-hidden">
        <div className="px-6 py-4 border-b border-border dark:border-border-dark flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">Doctor Accounts & Access Control</h3>
            <p className="text-xs text-text-secondary">Approve pending clinicians or manage active staff accounts</p>
          </div>
          <span className="text-xs font-semibold text-text-secondary">{doctors.length} doctors</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-background dark:bg-background-dark/50 text-text-secondary border-b border-border dark:border-border-dark">
              <tr>
                <th className="px-6 py-3.5">Clinician</th>
                <th className="px-6 py-3.5">Workload</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border dark:divide-border-dark">
              {loading ? (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-text-secondary">Loading clinicians...</td></tr>
              ) : doctors.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-text-secondary">No doctor accounts found.</td></tr>
              ) : (
                doctors.map((doc) => (
                  <tr key={doc.id} className="hover:bg-background/50 dark:hover:bg-background-dark/40 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={doc.name} size="sm" />
                        <div>
                          <p className="font-semibold">{doc.name}</p>
                          <p className="text-xs text-text-secondary">{doc.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-text-secondary whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 mr-3"><Users className="w-3.5 h-3.5" /> {doc.patients_count} pts</span>
                      <span className="inline-flex items-center gap-1 mr-3"><FileText className="w-3.5 h-3.5" /> {doc.records_count} recs</span>
                      <span className="inline-flex items-center gap-1"><BrainCircuit className="w-3.5 h-3.5" /> {doc.predictions_count} AI</span>
                    </td>
                    <td className="px-6 py-4">
                      {doc.is_approved ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400">
                          <Clock className="w-3.5 h-3.5" /> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => toggleApproval(doc)}
                        className={cn(
                          'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                          doc.is_approved
                            ? 'border border-border dark:border-border-dark hover:bg-background text-text-secondary'
                            : 'bg-emerald-500 text-white hover:bg-emerald-600'
                        )}
                      >
                        {doc.is_approved ? 'Revoke' : 'Approve'}
                      </button>
                      <button
                        onClick={() => setDeleteTarget(doc)}
                        aria-label={`Delete ${doc.name}`}
                        className="p-1.5 rounded-lg text-danger-500 hover:bg-red-500/10 transition-colors align-middle"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Doctor Account"
        description="Assigned patients will be safely unassigned rather than deleted."
        footer={
          <>
            <button onClick={() => setDeleteTarget(null)} className="px-4 py-2 rounded-xl text-sm border border-border dark:border-border-dark">Cancel</button>
            <button onClick={confirmDelete} className="px-4 py-2 rounded-xl text-sm font-semibold bg-danger-500 text-white hover:bg-red-600">Delete Account</button>
          </>
        }
      >
        <p className="text-sm text-text-secondary">
          Are you sure you want to permanently remove <strong className="text-text-primary dark:text-text-primary-dark">{deleteTarget?.name}</strong>?
        </p>
      </Modal>
    </div>
  );
};
