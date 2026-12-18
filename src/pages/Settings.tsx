import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon, Loader2, User as UserIcon, Shield, Bell, Palette, Users, Check } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { Avatar } from '@/components/shared/Avatar';
import { ACCENT_OPTIONS, useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, AuthUser } from '@/lib/api';
import { cn } from '@/lib/utils';
import { fadeIn } from '@/lib/motion-variants';

const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: UserIcon },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'team', label: 'Clinical Team', icon: Users },
] as const;

type Section = typeof SECTIONS[number]['id'];

const NOTIF_SETTINGS = [
  { id: 'critical', label: 'Critical Lab Alerts', desc: 'Immediate alerts for elevated glucose or BP values', default: true },
  { id: 'ai', label: 'AI High-Risk Flags', desc: 'Notify when RandomForest predicts High Diabetes Risk', default: true },
  { id: 'system', label: 'System Updates', desc: 'Platform maintenance and database backup alerts', default: false },
];

export const SettingsPage: React.FC = () => {
  const { isDark, toggleTheme, accent, setAccent } = useTheme();
  const { user, setUser } = useAuth();
  const [activeSection, setActiveSection] = useState<Section>('profile');
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });
  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
  });
  const [notifs, setNotifs] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('ehr-notif-prefs');
      if (saved) return JSON.parse(saved);
    } catch {
      /* ignore */
    }
    return Object.fromEntries(NOTIF_SETTINGS.map((n) => [n.id, n.default]));
  });
  const [doctors, setDoctors] = useState<AuthUser[]>([]);

  useEffect(() => {
    if (user) {
      setProfile({ name: user.name, email: user.email });
    }
  }, [user]);

  useEffect(() => {
    if (activeSection === 'team') {
      apiFetch<{ items: AuthUser[] }>('/api/doctors')
        .then((res) => setDoctors(res.items))
        .catch(() => setDoctors([]));
    }
  }, [activeSection]);

  const handleSave = async () => {
    try {
      setSaving(true);
      if (activeSection === 'profile') {
        const res = await apiFetch<{ user: AuthUser; message: string }>('/api/profile', {
          method: 'PUT',
          body: JSON.stringify(profile),
        });
        setUser(res.user);
        toast.success(res.message);
      } else if (activeSection === 'security') {
        const res = await apiFetch<{ message: string }>('/api/password', {
          method: 'PUT',
          body: JSON.stringify(passwords),
        });
        setPasswords({ current_password: '', new_password: '' });
        toast.success(res.message);
      } else if (activeSection === 'notifications') {
        localStorage.setItem('ehr-notif-prefs', JSON.stringify(notifs));
        toast.success('Notification preferences saved.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Manage your profile, security credentials, and workspace appearance"
        breadcrumbs={[{ label: 'Home' }, { label: 'Settings' }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sub-nav */}
        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-3 shadow-soft flex lg:flex-col gap-1 overflow-x-auto h-fit">
          {SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={cn(
                  'flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap',
                  activeSection === section.id
                    ? 'bg-primary-500/10 text-primary-600 dark:text-primary-400'
                    : 'text-text-secondary hover:bg-background dark:hover:bg-background-dark hover:text-text-primary'
                )}
              >
                <Icon className="w-4 h-4" />
                {section.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="lg:col-span-3 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft">
          <AnimatePresence mode="wait">
            <motion.div key={activeSection} variants={fadeIn} initial="initial" animate="animate" exit="exit">
              {activeSection === 'profile' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-bold">Profile Settings</h3>
                  <div className="flex items-center gap-4">
                    <Avatar name={profile.name || 'User'} size="xl" className="rounded-2xl ring-4 ring-primary-500/10" />
                    <div>
                      <p className="text-base font-bold">{profile.name}</p>
                      <p className="text-xs text-text-secondary capitalize">{user?.role} account</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-text-secondary mb-1 block">Full Name</label>
                      <input
                        value={profile.name}
                        onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-secondary mb-1 block">Email Address</label>
                      <input
                        type="email"
                        value={profile.email}
                        onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'security' && (
                <div className="space-y-5">
                  <h3 className="text-lg font-bold">Change Password</h3>
                  <div className="space-y-4 max-w-md">
                    <div>
                      <label className="text-xs font-medium text-text-secondary mb-1 block">Current Password</label>
                      <input
                        type="password"
                        value={passwords.current_password}
                        onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })}
                        placeholder="••••••••"
                        className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-text-secondary mb-1 block">New Password (min 6 chars)</label>
                      <input
                        type="password"
                        value={passwords.new_password}
                        onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
                        placeholder="••••••••"
                        className="w-full px-3 py-2 rounded-lg border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'notifications' && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold">Notification Preferences</h3>
                  {NOTIF_SETTINGS.map((n) => (
                    <div key={n.id} className="flex items-center justify-between gap-4 p-4 rounded-xl bg-background dark:bg-background-dark border border-border dark:border-border-dark">
                      <div>
                        <p className="text-sm font-semibold">{n.label}</p>
                        <p className="text-xs text-text-secondary mt-0.5">{n.desc}</p>
                      </div>
                      <button
                        onClick={() => setNotifs((prev) => ({ ...prev, [n.id]: !prev[n.id] }))}
                        aria-label={`Toggle ${n.label}`}
                        className={cn(
                          'relative w-11 h-6 rounded-full transition-colors flex-shrink-0',
                          notifs[n.id] ? 'bg-primary-500' : 'bg-border dark:bg-border-dark'
                        )}
                      >
                        <motion.span
                          animate={{ x: notifs[n.id] ? 20 : 2 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                          className="absolute top-0.5 left-0 w-5 h-5 rounded-full bg-white shadow"
                        />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {activeSection === 'appearance' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-bold">Appearance & Theme</h3>
                  <div className="flex items-center justify-between p-4 rounded-xl bg-background dark:bg-background-dark border border-border dark:border-border-dark">
                    <div className="flex items-center gap-3">
                      {isDark ? <Moon className="w-5 h-5 text-primary-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
                      <div>
                        <p className="text-sm font-semibold">Dark Mode</p>
                        <p className="text-xs text-text-secondary">{isDark ? 'Dark theme active' : 'Light theme active'}</p>
                      </div>
                    </div>
                    <button
                      onClick={toggleTheme}
                      aria-label="Toggle dark mode"
                      className={cn(
                        'relative w-11 h-6 rounded-full transition-colors',
                        isDark ? 'bg-primary-500' : 'bg-border'
                      )}
                    >
                      <motion.span
                        animate={{ x: isDark ? 20 : 2 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                        className="absolute top-0.5 left-0 w-5 h-5 rounded-full bg-white shadow"
                      />
                    </button>
                  </div>

                  <div>
                    <p className="text-sm font-semibold mb-3">Primary Accent Color</p>
                    <div className="flex flex-wrap gap-3">
                      {ACCENT_OPTIONS.map((opt) => (
                        <button
                          key={opt.key}
                          onClick={() => {
                            setAccent(opt.key);
                            toast.success(`Theme accent updated to ${opt.key}`);
                          }}
                          aria-label={`Accent color ${opt.key}`}
                          className={cn(
                            'w-10 h-10 rounded-xl flex items-center justify-center transition-transform hover:scale-105 border-2',
                            accent === opt.key ? 'border-text-primary dark:border-white scale-105' : 'border-transparent'
                          )}
                          style={{ backgroundColor: opt.color }}
                        >
                          {accent === opt.key && <Check className="w-4 h-4 text-white" />}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'team' && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold">Approved Clinical Team</h3>
                  <div className="space-y-2">
                    {doctors.length === 0 ? (
                      <p className="text-sm text-text-secondary">No approved doctors found.</p>
                    ) : (
                      doctors.map((d) => (
                        <div key={d.id} className="flex items-center justify-between p-3.5 rounded-xl bg-background dark:bg-background-dark border border-border dark:border-border-dark">
                          <div className="flex items-center gap-3">
                            <Avatar name={d.name} size="sm" />
                            <div>
                              <p className="text-sm font-semibold">{d.name}</p>
                              <p className="text-xs text-text-secondary">{d.email}</p>
                            </div>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            Active
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {['profile', 'security', 'notifications'].includes(activeSection) && (
            <div className="mt-6 pt-6 border-t border-border dark:border-border-dark flex justify-end">
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-500 text-white font-semibold text-sm hover:bg-primary-600 transition-colors disabled:opacity-70"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Changes
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
