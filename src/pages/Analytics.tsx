import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { CardSkeleton, ChartSkeleton } from '@/components/shared/Skeleton';
import { apiFetch } from '@/lib/api';
import { scaleIn, staggerContainer } from '@/lib/motion-variants';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Filler, Tooltip, Legend);

interface AnalyticsPayload {
  kpis: {
    total_patients: number;
    total_records: number;
    total_predictions: number;
    high_risk_count: number;
    high_risk_rate: number;
    avg_bmi: number;
    avg_glucose: number;
  };
  gender_distribution: { labels: string[]; data: number[] };
  risk_distribution: { labels: string[]; data: number[] };
  age_distribution: { labels: string[]; data: number[] };
  doctor_stats: { labels: string[]; patients: number[]; records: number[]; predictions: number[] };
  visits_timeline: { labels: string[]; records: number[]; predictions: number[] };
}

export const AnalyticsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiFetch<AnalyticsPayload>(
        `/api/analytics?range=${encodeURIComponent(dateRange)}&risk=${encodeURIComponent(riskFilter)}`
      );
      setAnalytics(data);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [dateRange, riskFilter]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const exportCsv = () => {
    if (!analytics) return;
    const rows = [
      ['Metric', 'Value'],
      ['Total Patients', String(analytics.kpis.total_patients)],
      ['Clinical Visits', String(analytics.kpis.total_records)],
      ['AI Screenings', String(analytics.kpis.total_predictions)],
      ['High Risk Rate (%)', String(analytics.kpis.high_risk_rate)],
      ['Average BMI', String(analytics.kpis.avg_bmi)],
      ['Average Glucose (mg/dL)', String(analytics.kpis.avg_glucose)],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ehr_analytics_${dateRange}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Analytics report exported as CSV.');
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#64748b', boxWidth: 12 } } },
    scales: {
      y: { beginAtZero: true, ticks: { precision: 0, color: '#64748b' }, grid: { color: 'rgba(148,163,184,0.1)' } },
      x: { grid: { display: false }, ticks: { color: '#64748b' } },
    },
  };

  const timelineChartData = {
    labels: analytics?.visits_timeline.labels || [],
    datasets: [
      {
        label: 'Clinical Visits',
        data: analytics?.visits_timeline.records || [],
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59,130,246,0.12)',
        fill: true,
        tension: 0.4,
      },
      {
        label: 'AI Screenings',
        data: analytics?.visits_timeline.predictions || [],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16,185,129,0.08)',
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const doctorChartData = {
    labels: analytics?.doctor_stats.labels || [],
    datasets: [
      { label: 'Patients', data: analytics?.doctor_stats.patients || [], backgroundColor: '#3b82f6', borderRadius: 6 },
      { label: 'Visits', data: analytics?.doctor_stats.records || [], backgroundColor: '#10b981', borderRadius: 6 },
      { label: 'AI Runs', data: analytics?.doctor_stats.predictions || [], backgroundColor: '#f59e0b', borderRadius: 6 },
    ],
  };

  const ageChartData = {
    labels: analytics?.age_distribution.labels || [],
    datasets: [
      {
        data: analytics?.age_distribution.data || [],
        backgroundColor: ['#60a5fa', '#3b82f6', '#2563eb', '#1e3a8a'],
        borderWidth: 0,
      },
    ],
  };

  const riskGenderChartData = {
    labels: analytics?.risk_distribution.labels || [],
    datasets: [
      {
        label: 'Patients by Risk',
        data: analytics?.risk_distribution.data || [],
        backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
        borderRadius: 8,
      },
    ],
  };

  const kpiCards = analytics
    ? [
        { label: 'Registered Patients', value: analytics.kpis.total_patients, sub: `Avg BMI ${analytics.kpis.avg_bmi} kg/m²` },
        { label: 'Clinical Encounters', value: analytics.kpis.total_records, sub: `Avg Glucose ${analytics.kpis.avg_glucose} mg/dL` },
        { label: 'AI Assessments', value: analytics.kpis.total_predictions, sub: `${analytics.kpis.high_risk_count} high-risk flagged` },
        { label: 'High-Risk Rate', value: `${analytics.kpis.high_risk_rate}%`, sub: 'Among AI screenings' },
      ]
    : [];

  return (
    <div>
      <PageHeader
        title="Clinical Analytics"
        description="Real-time population health insights and clinician workload metrics"
        breadcrumbs={[{ label: 'Home' }, { label: 'Analytics' }]}
        action={{ label: 'Export CSV', icon: <Download className="w-4 h-4" />, onClick: exportCsv }}
      />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="px-4 py-2 rounded-xl border border-border dark:border-border-dark bg-surface dark:bg-surface-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="all">All Time</option>
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="90d">Last 90 Days</option>
        </select>
        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="px-4 py-2 rounded-xl border border-border dark:border-border-dark bg-surface dark:bg-surface-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="all">All Risk Tiers</option>
          <option value="Low">Low Risk</option>
          <option value="Medium">Medium Risk</option>
          <option value="High">High Risk</option>
        </select>
      </div>

      {/* KPI Strip */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <motion.div variants={staggerContainer} initial="initial" animate="animate" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {kpiCards.map((kpi) => (
            <motion.div
              key={kpi.label}
              variants={scaleIn}
              className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-5 shadow-soft"
            >
              <p className="text-xs font-medium text-text-secondary">{kpi.label}</p>
              <p className="text-2xl font-extrabold mt-1">{kpi.value}</p>
              <p className="text-xs text-text-secondary mt-2">{kpi.sub}</p>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Chart Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <ChartSkeleton key={i} height="h-72" />)
        ) : (
          <>
            <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft">
              <h3 className="text-lg font-bold mb-4">Clinical Visits & AI Screenings</h3>
              <div className="h-56"><Line data={timelineChartData} options={chartOptions} /></div>
            </div>
            <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft">
              <h3 className="text-lg font-bold mb-4">Clinician Workload Breakdown</h3>
              <div className="h-56"><Bar data={doctorChartData} options={chartOptions} /></div>
            </div>
            <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft">
              <h3 className="text-lg font-bold mb-4">Patient Age Demographics</h3>
              <div className="h-56">
                <Doughnut
                  data={ageChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom', labels: { color: '#64748b', boxWidth: 12 } } },
                    cutout: '60%',
                  }}
                />
              </div>
            </div>
            <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft">
              <h3 className="text-lg font-bold mb-4">AI Risk Classification Counts</h3>
              <div className="h-56">
                <Bar data={riskGenderChartData} options={{ ...chartOptions, plugins: { legend: { display: false } } }} />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
