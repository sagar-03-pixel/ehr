import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Users,
  Stethoscope,
  FileText,
  BrainCircuit,
  ArrowRight,
  RefreshCw,
  UserPlus,
  Activity,
  BarChart3
} from 'lucide-react';
import { toast } from 'sonner';
import { KpiCard } from '@/components/shared/KpiCard';
import { DataTable, Column } from '@/components/shared/DataTable';
import { CardSkeleton, ChartSkeleton } from '@/components/shared/Skeleton';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { Avatar } from '@/components/shared/Avatar';
import { staggerContainer } from '@/lib/motion-variants';
import { apiFetch, PatientItem, PredictionItem } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Filler, Tooltip, Legend);

interface DashboardResponse {
  patients: number;
  doctors: number;
  pending_doctors: number;
  records: number;
  predictions: number;
  high_risk_count: number;
  risk_distribution: Record<string, number>;
  visits_trend: {
    labels: string[];
    visits: number[];
    predictions: number[];
  };
  recent_patients: PatientItem[];
  recent_predictions: PredictionItem[];
}

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<DashboardResponse | null>(null);

  const fetchDashboard = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      const res = await apiFetch<DashboardResponse>('/api/dashboard');
      setData(res);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const trendChartData = {
    labels: data?.visits_trend.labels || [],
    datasets: [
      {
        label: 'Clinical Visits',
        data: data?.visits_trend.visits || [],
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.12)',
        fill: true,
        tension: 0.4,
      },
      {
        label: 'AI Screenings',
        data: data?.visits_trend.predictions || [],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.08)',
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const riskChartData = {
    labels: ['Low Risk', 'Medium Risk', 'High Risk'],
    datasets: [
      {
        data: [
          data?.risk_distribution.Low || 0,
          data?.risk_distribution.Medium || 0,
          data?.risk_distribution.High || 0,
        ],
        backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
        borderWidth: 0,
      },
    ],
  };

  const columns: Column<PatientItem>[] = [
    {
      key: 'name',
      header: 'Patient',
      sortable: true,
      render: (p) => (
        <div className="flex items-center gap-3">
          <Avatar name={p.name} size="sm" />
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
      render: (p) => <span className="whitespace-nowrap">{p.age}y · {p.gender}</span>,
    },
    {
      key: 'doctor_name',
      header: 'Assigned Clinician',
      sortable: true,
      render: (p) => <span className="text-xs sm:text-sm">{p.doctor_name}</span>,
    },
    {
      key: 'latest_risk',
      header: 'AI Risk',
      render: (p) => <RiskBadge level={p.latest_risk} />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Actions Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-5 shadow-soft">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Live Clinical Sync
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold mt-1">
            Welcome back, {user?.name || 'Clinician'}
          </h2>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
            {data ? `${data.high_risk_count} high-risk patients flagged for follow-up across ${data.patients} active records.` : 'Loading live clinical overview...'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/patients')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary-500 text-white text-xs font-semibold hover:bg-primary-600 transition-colors shadow-sm"
          >
            <UserPlus className="w-3.5 h-3.5" /> Patients
          </button>
          <button
            onClick={() => navigate('/ai-prediction')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border dark:border-border-dark hover:bg-background dark:hover:bg-background-dark text-xs font-semibold transition-colors"
          >
            <BrainCircuit className="w-3.5 h-3.5 text-primary-500" /> AI Screening
          </button>
          <button
            onClick={() => navigate('/analytics')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border dark:border-border-dark hover:bg-background dark:hover:bg-background-dark text-xs font-semibold transition-colors"
          >
            <BarChart3 className="w-3.5 h-3.5 text-emerald-500" /> Analytics
          </button>
          <button
            onClick={() => fetchDashboard(true)}
            disabled={refreshing}
            aria-label="Refresh dashboard"
            className="p-2 rounded-xl border border-border dark:border-border-dark hover:bg-background dark:hover:bg-background-dark transition-colors"
          >
            <RefreshCw className={`w-4 h-4 text-text-secondary ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <motion.div variants={staggerContainer} initial="initial" animate="animate" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <KpiCard
            label="Total Patients"
            value={data?.patients || 0}
            icon={Users}
            iconColor="bg-primary-500/10 text-primary-500"
          />
          <KpiCard
            label="Active Doctors"
            value={data?.doctors || 0}
            icon={Stethoscope}
            iconColor="bg-emerald-500/10 text-emerald-500"
          />
          <KpiCard
            label="Medical Records"
            value={data?.records || 0}
            icon={FileText}
            iconColor="bg-amber-500/10 text-amber-500"
          />
          <KpiCard
            label="AI Risk Assessments"
            value={data?.predictions || 0}
            icon={BrainCircuit}
            iconColor="bg-rose-500/10 text-rose-500"
          />
        </motion.div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {loading ? (
          <>
            <div className="lg:col-span-2"><ChartSkeleton height="h-72" /></div>
            <ChartSkeleton height="h-72" />
          </>
        ) : (
          <>
            <div className="lg:col-span-2 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft">
              <h3 className="text-lg font-bold text-text-primary dark:text-text-primary-dark mb-4">Clinical Activity & AI Screenings</h3>
              <div className="h-56">
                <Line
                  data={trendChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'top', labels: { color: '#64748b', boxWidth: 12 } } },
                    scales: {
                      y: { beginAtZero: true, ticks: { precision: 0, color: '#64748b' }, grid: { color: 'rgba(148,163,184,0.1)' } },
                      x: { grid: { display: false }, ticks: { color: '#64748b' } },
                    },
                  }}
                />
              </div>
            </div>

            <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft">
              <h3 className="text-lg font-bold text-text-primary dark:text-text-primary-dark mb-4">AI Risk Distribution</h3>
              <div className="h-56 flex items-center justify-center">
                <Doughnut
                  data={riskChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12, color: '#64748b' } } },
                    cutout: '65%',
                  }}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Recent Patients + Recent AI Predictions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold text-text-primary dark:text-text-primary-dark">Recent Patients</h3>
            <Link to="/patients" className="text-xs font-semibold text-primary-600 dark:text-primary-400 flex items-center gap-1 hover:underline">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <DataTable
            data={data?.recent_patients || []}
            columns={columns}
            isLoading={loading}
            onRowClick={(p) => navigate(`/patients/${p.id}`)}
            pageSize={5}
            emptyMessage="No patients registered yet."
          />
        </div>

        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-text-primary dark:text-text-primary-dark">Recent AI Screenings</h3>
            <Link to="/ai-prediction" className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline">
              Run AI
            </Link>
          </div>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 animate-pulse">
                  <div className="w-10 h-10 rounded-full bg-border/60" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-32 bg-border/60 rounded" />
                    <div className="h-2 w-20 bg-border/60 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : (data?.recent_predictions.length || 0) === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">No AI assessments recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {data?.recent_predictions.map((pred) => (
                <button
                  key={pred.id}
                  onClick={() => navigate(`/patients/${pred.patient_id}`)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-background dark:hover:bg-background-dark transition-colors text-left"
                >
                  <div className="p-2 rounded-xl bg-primary-500/10 text-primary-500 flex-shrink-0">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-text-primary dark:text-text-primary-dark truncate">
                      {pred.patient_name}
                    </p>
                    <p className="text-xs text-text-secondary truncate">
                      {pred.probability}% confidence · {pred.prediction_result}
                    </p>
                  </div>
                  <RiskBadge level={pred.risk_level} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
