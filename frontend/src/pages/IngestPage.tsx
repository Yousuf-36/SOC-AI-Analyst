/**
 * IngestPage — alert ingestion form.
 * Clean enterprise form layout with structured field groups.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { alertsApi } from '../services/api';
import { PlusCircle, Loader2, CheckCircle2, AlertCircle, Info, RotateCcw } from 'lucide-react';
import clsx from 'clsx';

const EVENT_TYPES = [
    'SSH Brute Force', 'SQL Injection Attempt', 'Port Scan', 'XSS Attempt',
    'RCE Attempt', 'Malware Download', 'Data Exfiltration', 'Failed Login',
    'Unauthorized Access', 'DNS Enumeration', 'HTTP Flood', 'Lateral Movement',
    'Privilege Escalation', 'Policy Violation', 'Suspicious Process', 'Other',
];

interface FormState {
    source_ip: string; destination_ip: string; event_type: string;
    port: string; raw_log: string; timestamp: string;
}

const INITIAL: FormState = {
    source_ip: '', destination_ip: '', event_type: EVENT_TYPES[0],
    port: '', raw_log: '', timestamp: '',
};

const inputCls = clsx(
    'w-full rounded px-3 py-2 text-[12px] text-white placeholder-[#4a4a6a]',
    'focus:outline-none transition-colors duration-150',
);

const inputStyle = {
    background: 'var(--bg-raised)',
    border: '1px solid var(--border)',
};

function FieldLabel({ children, required = true }: { children: React.ReactNode; required?: boolean }) {
    return (
        <label className="block label-xs mb-1.5">
            {children}
            {required && <span className="ml-1 text-red-500">*</span>}
        </label>
    );
}

export default function IngestPage() {
    const navigate = useNavigate();
    const [form, setForm] = useState<FormState>(INITIAL);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [successId, setSuccessId] = useState<number | null>(null);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessId(null);
        setIsLoading(true);
        try {
            const payload = {
                source_ip: form.source_ip,
                destination_ip: form.destination_ip,
                event_type: form.event_type,
                port: form.port ? parseInt(form.port) : undefined,
                raw_log: form.raw_log,
                timestamp: form.timestamp || undefined,
            };
            const res = await alertsApi.create(payload);
            setSuccessId(res.data.id);
            setForm(INITIAL);
        } catch (err: any) {
            setError(err?.response?.data?.detail || 'Ingestion failed. Verify your input and try again.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="p-5 max-w-3xl space-y-4">

            {/* ── Header ── */}
            <div>
                <h1 className="text-[18px] font-bold tracking-tight text-white">Ingest Security Alert</h1>
                <p className="label-sm mt-0.5">
                    Submit a raw security event for AI-powered triage, severity classification, and anomaly detection.
                </p>
            </div>

            {/* ── Info strip ── */}
            <div className="flex items-start gap-2.5 rounded-md px-3 py-2.5"
                style={{ background: 'rgba(96,165,250,0.06)', border: '1px solid rgba(96,165,250,0.15)' }}>
                <Info size={12} className="mt-0.5 shrink-0 text-blue-400" />
                <p className="text-[11px] leading-relaxed text-blue-300/80">
                    On submit, the AI engine runs <strong>RandomForest severity classification</strong>,{' '}
                    <strong>IsolationForest anomaly detection</strong>, and generates a{' '}
                    <strong>threat summary</strong> with recommended actions.
                </p>
            </div>

            {/* ── Success / Error banners ── */}
            <AnimatePresence>
                {successId && (
                    <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="flex items-center justify-between rounded-md px-4 py-3"
                        style={{ background: 'rgba(52,211,153,0.07)', border: '1px solid rgba(52,211,153,0.2)' }}
                    >
                        <div className="flex items-center gap-2">
                            <CheckCircle2 size={14} className="text-emerald-400" />
                            <span className="text-[12px] font-medium text-emerald-300">
                                Alert #{successId} ingested and processed.
                            </span>
                        </div>
                        <button
                            onClick={() => navigate(`/alerts/${successId}`)}
                            className="rounded px-3 py-1 text-[10px] font-semibold text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                            style={{ border: '1px solid rgba(52,211,153,0.25)' }}
                        >
                            View Alert →
                        </button>
                    </motion.div>
                )}
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="flex items-start gap-2.5 rounded-md px-4 py-3"
                        style={{ background: 'rgba(220,38,38,0.07)', border: '1px solid rgba(220,38,38,0.2)' }}
                    >
                        <AlertCircle size={13} className="mt-0.5 shrink-0 text-red-400" />
                        <p className="text-[12px] text-red-400">{error}</p>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── Form ── */}
            <form
                onSubmit={handleSubmit}
                className="rounded-md border space-y-4 p-5"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}
            >
                {/* Row 1: IPs */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <FieldLabel>Source IP</FieldLabel>
                        <input name="source_ip" value={form.source_ip} onChange={handleChange}
                            placeholder="192.168.1.100" required
                            className={inputCls} style={inputStyle} />
                    </div>
                    <div>
                        <FieldLabel>Destination IP</FieldLabel>
                        <input name="destination_ip" value={form.destination_ip} onChange={handleChange}
                            placeholder="10.0.0.5" required
                            className={inputCls} style={inputStyle} />
                    </div>
                </div>

                {/* Row 2: Event type + Port */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <FieldLabel>Event Type</FieldLabel>
                        <select name="event_type" value={form.event_type} onChange={handleChange}
                            required className={inputCls} style={inputStyle}>
                            {EVENT_TYPES.map(t => (
                                <option key={t} value={t} style={{ background: '#0b0b13' }}>{t}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <FieldLabel required={false}>Port</FieldLabel>
                        <input name="port" type="number" value={form.port} onChange={handleChange}
                            placeholder="22"
                            className={inputCls} style={inputStyle} />
                    </div>
                </div>

                {/* Row 3: Timestamp */}
                <div>
                    <FieldLabel required={false}>Timestamp</FieldLabel>
                    <input name="timestamp" type="datetime-local" value={form.timestamp} onChange={handleChange}
                        className={inputCls} style={inputStyle} />
                </div>

                {/* Row 4: Raw log */}
                <div>
                    <FieldLabel>Raw Log</FieldLabel>
                    <textarea
                        name="raw_log" value={form.raw_log} onChange={handleChange}
                        placeholder="Paste the raw security log output here…"
                        required rows={7}
                        className={clsx(inputCls, 'font-mono resize-none leading-relaxed')}
                        style={inputStyle}
                    />
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1">
                    <button
                        id="ingest-submit"
                        type="submit"
                        disabled={isLoading}
                        className={clsx(
                            'flex items-center gap-2 rounded px-5 py-2 text-[12px] font-semibold text-white',
                            'bg-violet-700 hover:bg-violet-600 transition-colors duration-150',
                            isLoading && 'opacity-60 cursor-not-allowed'
                        )}
                    >
                        {isLoading
                            ? <Loader2 size={13} className="animate-spin" />
                            : <PlusCircle size={13} />}
                        {isLoading ? 'Processing…' : 'Ingest & Analyse'}
                    </button>
                    <button
                        type="button"
                        onClick={() => { setForm(INITIAL); setError(''); setSuccessId(null); }}
                        className="flex items-center gap-1.5 rounded px-4 py-2 text-[11px] text-slate-500 hover:text-white transition-colors duration-150"
                        style={{ border: '1px solid var(--border)' }}
                    >
                        <RotateCcw size={11} />
                        Reset
                    </button>
                </div>
            </form>
        </div>
    );
}
