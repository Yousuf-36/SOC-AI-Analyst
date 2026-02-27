/**
 * AlertDetailPage — full-width detail view with left-border severity accent
 * and structured two-column layout.
 */
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { alertsApi } from '../services/api';
import { SeverityBadge, severityBorderClass } from '../components/ui/SeverityBadge';
import { StatusBadge } from '../components/ui/StatusBadge';
import {
    ArrowLeft, AlertTriangle, Brain, Shield, FileText,
    Save, Loader2, Network, Clock
} from 'lucide-react';
import type { Alert, AlertStatus } from '../types';
import clsx from 'clsx';

const STATUS_OPTIONS: AlertStatus[] = ['Open', 'Investigating', 'Closed'];

function FieldRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
    return (
        <div className="flex flex-col gap-0.5">
            <p className="label-xs">{label}</p>
            <p className={clsx('text-[12px] font-medium text-white', mono && 'font-mono text-cyan-400')}>{value}</p>
        </div>
    );
}

function Section({ title, icon: Icon, iconColor = 'text-slate-400', children }: {
    title: string; icon: React.ElementType; iconColor?: string; children: React.ReactNode;
}) {
    return (
        <div className="rounded-md border" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
                <Icon size={13} className={iconColor} />
                <p className="text-[12px] font-semibold text-white">{title}</p>
            </div>
            <div className="p-4">
                {children}
            </div>
        </div>
    );
}

export default function AlertDetailPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [alert, setAlert] = useState<Alert | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [notes, setNotes] = useState('');
    const [selectedStatus, setSelectedStatus] = useState<AlertStatus>('Open');
    const [saveSuccess, setSaveSuccess] = useState(false);

    useEffect(() => {
        if (!id) return;
        setIsLoading(true);
        alertsApi.get(Number(id))
            .then(res => {
                setAlert(res.data);
                setNotes(res.data.analyst_notes || '');
                setSelectedStatus(res.data.status);
            })
            .catch(() => navigate('/alerts'))
            .finally(() => setIsLoading(false));
    }, [id, navigate]);

    const handleSave = async () => {
        if (!id) return;
        setIsSaving(true);
        try {
            const res = await alertsApi.update(Number(id), { status: selectedStatus, analyst_notes: notes });
            setAlert(res.data);
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(false), 2500);
        } catch (err) {
            console.error(err);
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex h-48 items-center justify-center">
                <Loader2 size={20} className="animate-spin text-violet-400" />
            </div>
        );
    }
    if (!alert) return null;

    const sevBorder = severityBorderClass(alert.predicted_severity);

    return (
        <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="p-5 space-y-4 max-w-4xl"
        >
            {/* ── Back ── */}
            <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-1.5 text-[11px] text-slate-500 hover:text-white transition-colors duration-150"
            >
                <ArrowLeft size={13} />
                Back to Alerts
            </button>

            {/* ── Header ── */}
            <div className={clsx('rounded-md border-l-2 pl-4 py-3 pr-4 rounded-r-md', sevBorder)}
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>#{alert.id}</span>
                    <SeverityBadge severity={alert.predicted_severity} />
                    <StatusBadge status={alert.status} />
                    {alert.is_anomaly && (
                        <span className="inline-flex items-center gap-1 rounded-sm border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-red-400">
                            <AlertTriangle size={9} />
                            Anomaly
                        </span>
                    )}
                </div>
                <h1 className="text-[16px] font-bold leading-snug text-white">{alert.event_type}</h1>
                <p className="label-sm mt-1 flex items-center gap-1">
                    <Clock size={10} />
                    {new Date(alert.created_at).toLocaleString()}
                </p>
            </div>

            {/* ── Two-column layout ── */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

                {/* Network details */}
                <Section title="Network Details" icon={Network} iconColor="text-cyan-500">
                    <div className="grid grid-cols-2 gap-3">
                        <FieldRow label="Source IP" value={alert.source_ip} mono />
                        <FieldRow label="Destination IP" value={alert.destination_ip} mono />
                        <FieldRow label="Port" value={String(alert.port ?? 'N/A')} />
                        <FieldRow label="Timestamp" value={alert.timestamp ? new Date(alert.timestamp).toLocaleString() : 'N/A'} />
                    </div>
                </Section>

                {/* AI metrics */}
                <Section title="AI Analysis" icon={Brain} iconColor="text-violet-400">
                    <div className="grid grid-cols-3 gap-3 mb-4">
                        {[
                            { label: 'Confidence', value: alert.confidence_score != null ? `${(alert.confidence_score * 100).toFixed(1)}%` : 'N/A' },
                            { label: 'Anomaly Score', value: alert.anomaly_score?.toFixed(4) ?? 'N/A' },
                            { label: 'Is Anomaly', value: alert.is_anomaly ? 'YES' : 'NO' },
                        ].map(({ label, value }) => (
                            <div key={label} className="rounded p-2" style={{ background: 'var(--bg-raised)' }}>
                                <p className="label-xs mb-1">{label}</p>
                                <p className="font-mono text-[13px] font-bold text-white">{value}</p>
                            </div>
                        ))}
                    </div>

                    {alert.threat_summary && (
                        <div className="mb-3">
                            <p className="label-xs mb-1.5 flex items-center gap-1">
                                <Shield size={9} />
                                Threat Summary
                            </p>
                            <p className="rounded p-3 text-[11px] leading-relaxed text-slate-300"
                                style={{ background: 'var(--bg-raised)' }}>
                                {alert.threat_summary}
                            </p>
                        </div>
                    )}
                </Section>
            </div>

            {/* ── Recommended actions ── */}
            {alert.recommended_action && (
                <Section title="Recommended Actions" icon={Shield} iconColor="text-emerald-500">
                    <div className="space-y-1">
                        {alert.recommended_action.split('\n').filter(Boolean).map((line, i) => (
                            <div key={i} className="flex items-start gap-2">
                                <span className="mt-0.5 h-4 w-4 shrink-0 rounded text-center text-[8px] font-bold text-violet-400"
                                    style={{ background: 'var(--bg-raised)' }}>
                                    {i + 1}
                                </span>
                                <p className="text-[11px] leading-relaxed text-slate-300">{line.replace(/^\d+\.\s*/, '')}</p>
                            </div>
                        ))}
                    </div>
                </Section>
            )}

            {/* ── Raw log ── */}
            <Section title="Raw Log" icon={FileText} iconColor="text-slate-500">
                <pre className="overflow-x-auto rounded p-3 font-mono text-[10px] leading-relaxed text-emerald-400 whitespace-pre-wrap"
                    style={{ background: 'rgba(0,0,0,0.4)' }}>
                    {alert.raw_log}
                </pre>
            </Section>

            {/* ── Analyst panel ── */}
            <Section title="Analyst Notes & Status" icon={FileText} iconColor="text-amber-500">
                <div className="space-y-3">
                    {/* Status buttons */}
                    <div>
                        <p className="label-xs mb-2">Update Status</p>
                        <div className="flex gap-1.5">
                            {STATUS_OPTIONS.map(s => (
                                <button
                                    key={s}
                                    onClick={() => setSelectedStatus(s)}
                                    className={clsx(
                                        'rounded px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition-all duration-150 border',
                                        selectedStatus === s
                                            ? 'bg-violet-600/25 border-violet-500/40 text-violet-300'
                                            : 'text-slate-500 hover:text-white'
                                    )}
                                    style={selectedStatus !== s ? { borderColor: 'var(--border)', background: 'var(--bg-raised)' } : {}}
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Notes textarea */}
                    <div>
                        <p className="label-xs mb-2">Investigation Notes</p>
                        <textarea
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                            placeholder="Add your investigation notes…"
                            rows={4}
                            className="w-full resize-none rounded p-3 text-[12px] text-white placeholder-[#4a4a6a] focus:outline-none"
                            style={{ background: 'var(--bg-raised)', border: '1px solid var(--border)' }}
                        />
                    </div>

                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className={clsx(
                            'flex items-center gap-2 rounded px-4 py-2 text-[12px] font-semibold transition-all duration-150',
                            saveSuccess
                                ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-violet-700 hover:bg-violet-600 text-white',
                            isSaving && 'opacity-60 cursor-not-allowed'
                        )}
                    >
                        {isSaving
                            ? <Loader2 size={13} className="animate-spin" />
                            : <Save size={13} />}
                        {saveSuccess ? 'Saved' : 'Save Changes'}
                    </button>
                </div>
            </Section>
        </motion.div>
    );
}
