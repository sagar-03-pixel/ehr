import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Bell,
  Menu,
  Sun,
  Moon,
  User,
  Settings,
  LogOut,
  AlertTriangle,
  Calendar,
  FlaskConical,
  RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, NotificationItem } from '@/lib/api';
import { Avatar } from '@/components/shared/Avatar';
import { CommandPalette } from '@/components/shared/CommandPalette';
import { staggerContainer, slideUp } from '@/lib/motion-variants';

interface TopNavProps {
  onMenuClick: () => void;
}

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/admin': 'Admin Portal',
  '/patients': 'Patient Management',
  '/records': 'Medical Records',
  '/ai-prediction': 'AI Prediction',
  '/analytics': 'Analytics',
  '/settings': 'Settings'
};

const NOTIF_ICONS = {
  alert: AlertTriangle,
  appointment: Calendar,
  system: Bell,
  lab: FlaskConical
};

export const TopNav: React.FC<TopNavProps> = ({ onMenuClick }) => {
  const { isDark, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});

  const loadNotifications = useCallback(async () => {
    try {
      const data = await apiFetch<{ items: NotificationItem[] }>('/api/notifications');
      setNotifications(data.items);
    } catch {
      /* ignore transient fetch errors */
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications, location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const unreadCount = notifications.filter((n) => !readIds[n.id]).length;

  const pageTitle =
    location.pathname.startsWith('/patients/') && location.pathname !== '/patients'
      ? 'Patient Profile'
      : PAGE_TITLES[location.pathname] || 'Aetheria EHR';

  const handleLogout = async () => {
    await logout();
    toast.info('Logged out successfully.');
    navigate('/login');
  };

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-30 transition-all duration-300 border-b',
          scrolled
            ? 'bg-surface/85 dark:bg-surface-dark/85 backdrop-blur-lg border-border dark:border-border-dark shadow-soft'
            : 'bg-surface dark:bg-surface-dark border-border/50 dark:border-border-dark/50'
        )}
      >
        <div className="flex items-center justify-between px-4 lg:px-8 h-16 gap-3">
          {/* Left */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onMenuClick}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-xl hover:bg-background dark:hover:bg-background-dark transition-colors flex-shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-text-primary dark:text-text-primary-dark truncate">{pageTitle}</h1>
          </div>

          {/* Right */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {/* Global Search */}
            <button
              onClick={() => setPaletteOpen(true)}
              aria-label="Global search"
              className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl border border-border dark:border-border-dark bg-background dark:bg-background-dark text-xs text-text-secondary dark:text-text-secondary-dark hover:border-primary-500/50 transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search patients...</span>
              <kbd className="hidden md:inline ml-2 px-1.5 py-0.5 rounded bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-[10px] font-mono">⌘K</kbd>
            </button>

            {/* Quick Theme Toggle */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl hover:bg-background dark:hover:bg-background-dark transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-text-secondary" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  setUserOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-xl hover:bg-background dark:hover:bg-background-dark transition-colors"
              >
                <Bell className="w-5 h-5 text-text-secondary dark:text-text-secondary-dark" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-danger-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl shadow-soft-hover z-50 overflow-hidden"
                    >
                      <div className="px-4 py-3 border-b border-border dark:border-border-dark flex items-center justify-between">
                        <h3 className="text-sm font-bold text-text-primary dark:text-text-primary-dark">Clinical Alerts</h3>
                        <button
                          onClick={loadNotifications}
                          aria-label="Refresh alerts"
                          className="p-1 rounded-lg hover:bg-background dark:hover:bg-background-dark text-text-secondary"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <motion.div variants={staggerContainer} initial="initial" animate="animate" className="max-h-80 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="p-6 text-center text-xs text-text-secondary">All clear — no active clinical alerts.</div>
                        ) : (
                          notifications.map((n) => {
                            const Icon = NOTIF_ICONS[n.type] || Bell;
                            const isRead = Boolean(readIds[n.id]);
                            return (
                              <motion.div
                                key={n.id}
                                variants={slideUp}
                                className={cn(
                                  'flex gap-3 px-4 py-3 hover:bg-background dark:hover:bg-background-dark transition-colors cursor-pointer border-b border-border/50 dark:border-border-dark/50 last:border-0',
                                  !isRead && 'bg-primary-50/30 dark:bg-primary-950/20'
                                )}
                                onClick={() => {
                                  setReadIds((prev) => ({ ...prev, [n.id]: true }));
                                  setNotifOpen(false);
                                  if (n.link) navigate(n.link);
                                }}
                              >
                                <div className="relative flex-shrink-0">
                                  <div className="p-2 rounded-lg bg-primary-500/10">
                                    <Icon className="w-4 h-4 text-primary-500" />
                                  </div>
                                  {!isRead && <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-primary-500" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-semibold text-text-primary dark:text-text-primary-dark">{n.title}</p>
                                  <p className="text-[11px] text-text-secondary dark:text-text-secondary-dark mt-0.5 line-clamp-2">{n.message}</p>
                                  <p className="text-[10px] text-text-secondary/70 mt-1">{n.time}</p>
                                </div>
                              </motion.div>
                            );
                          })
                        )}
                      </motion.div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* User Menu */}
            <div className="relative">
              <button
                onClick={() => { setUserOpen(!userOpen); setNotifOpen(false); }}
                aria-label="User menu"
                className="flex items-center gap-2 p-1 rounded-xl hover:bg-background dark:hover:bg-background-dark transition-colors"
              >
                <Avatar name={user?.name || 'User'} size="sm" className="ring-2 ring-primary-500/20" />
              </button>

              <AnimatePresence>
                {userOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setUserOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      className="absolute right-0 top-full mt-2 w-60 max-w-[calc(100vw-2rem)] bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl shadow-soft-hover z-50 overflow-hidden py-1"
                    >
                      <div className="px-4 py-3 border-b border-border dark:border-border-dark">
                        <p className="text-sm font-semibold text-text-primary dark:text-text-primary-dark truncate">{user?.name}</p>
                        <p className="text-xs text-text-secondary dark:text-text-secondary-dark truncate">{user?.email}</p>
                      </div>
                      {[
                        { icon: User, label: 'Profile', action: () => navigate('/settings') },
                        { icon: Settings, label: 'Settings', action: () => navigate('/settings') },
                        { icon: isDark ? Sun : Moon, label: isDark ? 'Light Mode' : 'Dark Mode', action: toggleTheme },
                        { icon: LogOut, label: 'Logout', action: handleLogout, danger: true }
                      ].map((item) => (
                        <button
                          key={item.label}
                          onClick={() => { setUserOpen(false); item.action(); }}
                          className={cn(
                            'flex items-center gap-3 w-full px-4 py-2.5 text-sm hover:bg-background dark:hover:bg-background-dark transition-colors',
                            item.danger ? 'text-danger-500' : 'text-text-primary dark:text-text-primary-dark'
                          )}
                        >
                          <item.icon className="w-4 h-4 opacity-80" />
                          {item.label}
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      <CommandPalette isOpen={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
};
