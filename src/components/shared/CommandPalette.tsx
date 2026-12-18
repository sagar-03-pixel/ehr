import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Users, FileText, BrainCircuit, BarChart3, Settings, LayoutDashboard, ShieldCheck, X } from 'lucide-react';
import { apiFetch, PatientItem } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from './Avatar';
import { RiskBadge } from './RiskBadge';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

const QUICK_ROUTES = [
  { label: 'Dashboard Overview', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Patient Management', path: '/patients', icon: Users },
  { label: 'Medical Records', path: '/records', icon: FileText },
  { label: 'AI Risk Prediction Engine', path: '/ai-prediction', icon: BrainCircuit },
  { label: 'Clinical Analytics', path: '/analytics', icon: BarChart3 },
  { label: 'Settings & Preferences', path: '/settings', icon: Settings },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [patients, setPatients] = useState<PatientItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const data = await apiFetch<{ items: PatientItem[] }>(`/api/patients?q=${encodeURIComponent(query)}`);
        if (active) setPatients(data.items.slice(0, 5));
      } catch {
        if (active) setPatients([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isOpen, query]);

  const routes = React.useMemo(() => {
    const base = user?.role === 'admin'
      ? [...QUICK_ROUTES, { label: 'Admin Command Center', path: '/admin', icon: ShieldCheck }]
      : QUICK_ROUTES;
    if (!query.trim()) return base;
    const q = query.toLowerCase();
    return base.filter((r) => r.label.toLowerCase().includes(q));
  }, [query, user]);

  const go = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.16 }}
            className="relative w-full max-w-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl shadow-soft-hover overflow-hidden z-10"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border dark:border-border-dark">
              <Search className="w-4 h-4 text-text-secondary flex-shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search patients by name, code, phone, or jump to a page..."
                className="flex-1 bg-transparent text-sm text-text-primary dark:text-text-primary-dark placeholder:text-text-secondary focus:outline-none"
              />
              <button onClick={onClose} aria-label="Close search" className="p-1 rounded-lg hover:bg-background dark:hover:bg-background-dark">
                <X className="w-4 h-4 text-text-secondary" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
              <div>
                <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                  {loading ? 'Searching patients...' : 'Patients'}
                </p>
                {patients.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-text-secondary">No matching patients found.</p>
                ) : (
                  <div className="space-y-1">
                    {patients.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => go(`/patients/${p.id}`)}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-primary-500/10 text-left transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar name={p.name} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{p.name}</p>
                            <p className="text-xs text-text-secondary truncate">{p.patient_code} · {p.age}y {p.gender}</p>
                          </div>
                        </div>
                        <RiskBadge level={p.latest_risk} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {routes.length > 0 && (
                <div>
                  <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">Navigation</p>
                  <div className="space-y-0.5">
                    {routes.map((r) => {
                      const Icon = r.icon;
                      return (
                        <button
                          key={r.path}
                          onClick={() => go(r.path)}
                          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-background dark:hover:bg-background-dark text-sm font-medium transition-colors"
                        >
                          <Icon className="w-4 h-4 text-primary-500" />
                          <span>{r.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
