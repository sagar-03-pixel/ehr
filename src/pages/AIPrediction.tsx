import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { RefreshCw, CheckCircle2, AlertCircle, BrainCircuit, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/PageHeader';
import { ConfidenceGauge } from '@/components/shared/ConfidenceGauge';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { GaugeSkeleton } from '@/components/shared/Skeleton';
import { apiFetch, ContributingFactor, PatientItem, PredictionItem } from '@/lib/api';
import { staggerContainer, slideUp } from '@/lib/motion-variants';
import { cn } from '@/lib/utils';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

interface FormParams {
  pregnancies: number;
  glucose: number;
  blood_pressure: number;
  skin_thickness: number;
  insulin: number;
  bmi: number;
  diabetes_pedigree: number;
  age: number;
}

const PARAMETER_META: {
  key: keyof FormParams;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
}[] = [
  { key: 'glucose', label: 'Plasma Glucose', min: 50, max: 300, step: 1, unit: 'mg/dL' },
  { key: 'bmi', label: 'Body Mass Index', min: 14, max: 55, step: 0.1, unit: 'kg/m²' },
  { key: 'blood_pressure', label: 'Diastolic BP', min: 40, max: 140, step: 1, unit: 'mmHg' },
  { key: 'insulin', label: '2h Serum Insulin', min: 15, max: 400, step: 1, unit: 'μU/mL' },
  { key: 'age', label: 'Patient Age', min: 18, max: 100, step: 1, unit: 'yrs' },
  { key: 'diabetes_pedigree', label: 'Pedigree Function', min: 0.05, max: 2.5, step: 0.01, unit: '' },
  { key: 'skin_thickness', label: 'Skin Fold Thickness', min: 10, max: 70, step: 1, unit: 'mm' },
  { key: 'pregnancies', label: 'Pregnancies', min: 0, max: 15, step: 1, unit: '' },
];

export const AIPredictionPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [patients, setPatients] = useState<PatientItem[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [history, setHistory] = useState<PredictionItem[]>([]);
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [running, setRunning] = useState(false);

  const [params, setParams] = useState<FormParams>({
    pregnancies: 0,
    glucose: 148,
    blood_pressure: 82,
    skin_thickness: 28,
    insulin: 135,
    bmi: 28.4,
    diabetes_pedigree: 0.52,
    age: 48,
  });

  const [latestResult, setLatestResult] = useState<{
    probability: number;
    risk_level: 'Low' | 'Medium' | 'High';
    result: string;
    factors: ContributingFactor[];
    recommendations: string[];
  } | null>(null);

  const applyPatientDefaults = useCallback((patient: PatientItem) => {
    const bpParts = (patient.latest_vitals?.blood_pressure || '120/80').split('/');
    const diastolic = Number(bpParts[1]) || 80;
    setParams({
      pregnancies: 0,
      glucose: patient.latest_vitals?.sugar_level || 120,
      blood_pressure: diastolic,
      skin_thickness: 25,
      insulin: 110,
      bmi: patient.bmi || 26.5,
      diabetes_pedigree: 0.45,
      age: patient.age,
    });
  }, []);

  const loadInitial = useCallback(async () => {
    try {
      const [patRes, histRes] = await Promise.all([
        apiFetch<{ items: PatientItem[] }>('/api/patients'),
        apiFetch<{ items: PredictionItem[] }>('/api/predictions'),
      ]);
      setPatients(patRes.items);
      setHistory(histRes.items);

      const paramId = searchParams.get('patientId');
      const target =
        patRes.items.find((p) => String(p.id) === paramId) || patRes.items[0];
      if (target) {
        setSelectedPatientId(String(target.id));
        applyPatientDefaults(target);
      }

      if (histRes.items.length > 0) {
        const first = histRes.items[0];
        setLatestResult({
          probability: first.probability,
          risk_level: first.risk_level,
          result: first.prediction_result,
          factors: [
            { key: 'glucose', factor: `Glucose (${first.input_data.glucose ?? 140} mg/dL)`, importance: 88, value: first.input_data.glucose ?? 140, elevated: (first.input_data.glucose ?? 0) >= 140 },
            { key: 'bmi', factor: `BMI (${first.input_data.bmi ?? 27} kg/m²)`, importance: 74, value: first.input_data.bmi ?? 27, elevated: (first.input_data.bmi ?? 0) >= 30 },
            { key: 'age', factor: `Age (${first.input_data.age ?? 45} yrs)`, importance: 62, value: first.input_data.age ?? 45, elevated: (first.input_data.age ?? 0) >= 45 },
            { key: 'insulin', factor: `Insulin (${first.input_data.insulin ?? 110} μU/mL)`, importance: 54, value: first.input_data.insulin ?? 110, elevated: false },
          ],
          recommendations: first.recommendation ? [first.recommendation] : [],
        });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load AI engine data.');
    }
  }, [searchParams, applyPatientDefaults]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const handlePatientChange = (id: string) => {
    setSelectedPatientId(id);
    const p = patients.find((x) => String(x.id) === id);
    if (p) applyPatientDefaults(p);
  };

  const runPrediction = async () => {
    if (!selectedPatientId) {
      toast.error('Please select a patient first.');
      return;
    }
    try {
      setRunning(true);
      const res = await apiFetch<{
        prediction: PredictionItem;
        contributing_factors: ContributingFactor[];
        recommendations: string[];
      }>('/api/predict', {
        method: 'POST',
        body: JSON.stringify({
          patient_id: Number(selectedPatientId),
          ...params,
        }),
      });
      setLatestResult({
        probability: res.prediction.probability,
        risk_level: res.prediction.risk_level,
        result: res.prediction.prediction_result,
        factors: res.contributing_factors,
        recommendations: res.recommendations,
      });
      setHistory((prev) => [res.prediction, ...prev]);
      toast.success(`AI Analysis complete: ${res.prediction.risk_level} Risk (${res.prediction.probability}%)`);
    } catch (err: any) {
      toast.error(err?.message || 'Prediction failed.');
    } finally {
      setRunning(false);
    }
  };

  const selectedPatient = patients.find((p) => String(p.id) === selectedPatientId);
  const filteredHistory = riskFilter === 'ALL' ? history : history.filter((h) => h.risk_level === riskFilter);

  const factorChart = {
    labels: (latestResult?.factors || []).map((f) => f.factor),
    datasets: [
      {
        label: 'Risk Weight %',
        data: (latestResult?.factors || []).map((f) => f.importance),
        backgroundColor: (latestResult?.factors || []).map((f) =>
          f.importance >= 75 ? '#ef4444' : f.importance >= 50 ? '#f59e0b' : '#3b82f6'
        ),
        borderRadius: 6,
        barThickness: 16,
      },
    ],
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Disease Risk Engine"
        description="RandomForest clinical risk stratification backed by real-time patient biomarkers"
        breadcrumbs={[{ label: 'Home' }, { label: 'AI Prediction' }]}
        action={{
          label: running ? 'Analyzing...' : 'Run AI Analysis',
          icon: <BrainCircuit className="w-4 h-4" />,
          onClick: runPrediction,
          variant: 'primary',
        }}
      />

      {/* Interactive Input Panel */}
      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex-1 max-w-md">
            <label className="text-xs font-semibold text-text-secondary mb-1.5 block">Select Patient</label>
            <select
              value={selectedPatientId}
              onChange={(e) => handlePatientChange(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-border dark:border-border-dark bg-background dark:bg-background-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.patient_code}) — {p.age}y {p.gender}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <Sparkles className="w-4 h-4 text-primary-500" />
            <span>Adjust sliders to simulate clinical biomarkers or use synced vitals</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PARAMETER_META.map((meta) => (
            <div key={meta.key} className="p-3.5 rounded-xl bg-background dark:bg-background-dark border border-border dark:border-border-dark">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-text-secondary">{meta.label}</span>
                <span className="font-bold text-primary-600 dark:text-primary-400">
                  {params[meta.key]} {meta.unit}
                </span>
              </div>
              <input
                type="range"
                min={meta.min}
                max={meta.max}
                step={meta.step}
                value={params[meta.key]}
                onChange={(e) => setParams((prev) => ({ ...prev, [meta.key]: Number(e.target.value) }))}
                className="w-full accent-primary-500 cursor-pointer"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Results Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 sm:p-8 shadow-soft flex flex-col items-center justify-center">
          {running ? (
            <GaugeSkeleton />
          ) : latestResult ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center w-full">
              <ConfidenceGauge
                value={Math.round(latestResult.probability)}
                label={`${latestResult.result}`}
                size={250}
              />
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <RiskBadge level={latestResult.risk_level} />
                {selectedPatient && <span className="text-sm font-medium text-text-secondary">{selectedPatient.name}</span>}
              </div>
            </motion.div>
          ) : (
            <p className="text-sm text-text-secondary">Run an AI risk assessment to view confidence gauge.</p>
          )}
        </div>

        <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft">
          <h3 className="text-lg font-bold mb-4">Biomarker Contributing Factors</h3>
          {running ? (
            <div className="h-64 flex items-center justify-center">
              <RefreshCw className="w-8 h-8 text-primary-500 animate-spin" />
            </div>
          ) : (
            <div className="h-64">
              <Bar
                data={factorChart}
                options={{
                  indexAxis: 'y' as const,
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    x: { max: 100, grid: { color: 'rgba(148,163,184,0.1)' }, ticks: { color: '#64748b' } },
                    y: { grid: { display: false }, ticks: { color: '#64748b', font: { size: 11 } } },
                  },
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Recommendations */}
      {!running && latestResult && latestResult.recommendations.length > 0 && (
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl p-6 shadow-soft"
        >
          <h3 className="text-lg font-bold mb-4">Clinical Recommendations</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {latestResult.recommendations.map((rec, i) => (
              <motion.div
                key={i}
                variants={slideUp}
                className="flex items-start gap-3 p-3.5 rounded-xl bg-background dark:bg-background-dark border border-border dark:border-border-dark"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm">{rec}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Prediction Audit Log */}
      <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl shadow-soft overflow-hidden">
        <div className="px-6 py-4 border-b border-border dark:border-border-dark flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold">Prediction Audit History</h3>
            <p className="text-xs text-text-secondary">Logged RandomForest assessments across patients</p>
          </div>
          <div className="flex gap-1.5">
            {['ALL', 'High', 'Medium', 'Low'].map((lvl) => (
              <button
                key={lvl}
                onClick={() => setRiskFilter(lvl)}
                className={cn(
                  'px-3 py-1 rounded-lg text-xs font-semibold transition-colors',
                  riskFilter === lvl ? 'bg-primary-500 text-white' : 'bg-background dark:bg-background-dark text-text-secondary'
                )}
              >
                {lvl === 'ALL' ? 'All' : `${lvl} Risk`}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-background dark:bg-background-dark/50 text-text-secondary border-b border-border dark:border-border-dark">
              <tr>
                <th className="px-6 py-3">Patient</th>
                <th className="px-6 py-3">Classification</th>
                <th className="px-6 py-3">Probability</th>
                <th className="px-6 py-3">Risk Level</th>
                <th className="px-6 py-3">Clinician</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border dark:divide-border-dark">
              {filteredHistory.slice(0, 12).map((item) => (
                <tr key={item.id} className="hover:bg-background/50 dark:hover:bg-background-dark/40">
                  <td className="px-6 py-3.5">
                    <p className="font-semibold">{item.patient_name}</p>
                    <p className="text-xs text-text-secondary">{item.patient_code}</p>
                  </td>
                  <td className="px-6 py-3.5 font-medium">{item.prediction_result}</td>
                  <td className="px-6 py-3.5 font-bold">{item.probability}%</td>
                  <td className="px-6 py-3.5"><RiskBadge level={item.risk_level} /></td>
                  <td className="px-6 py-3.5 text-xs text-text-secondary">{item.doctor_name}</td>
                </tr>
              ))}
              {filteredHistory.length === 0 && (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-text-secondary">No predictions logged for this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="flex items-start gap-2 p-4 rounded-xl bg-amber-500/5 border border-amber-500/20">
        <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-text-secondary">
          This AI-assisted analysis is for clinical decision support only and does not constitute a medical diagnosis.
          Always verify results with clinical judgment and established diagnostic labs.
        </p>
      </div>
    </div>
  );
};
