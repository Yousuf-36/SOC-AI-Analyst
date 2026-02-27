/**
 * Stub pages wired to admin routes.
 * Placeholder panels — real implementations come later.
 */
import { Server, Database, Cpu, Users, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

function StubPage({ icon: Icon, label, sub }: { icon: React.ElementType; label: string; sub: string }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="flex h-full min-h-[60vh] flex-col items-center justify-center gap-4"
        >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl"
                style={{ background: 'rgba(37,99,235,0.12)', border: '1px solid rgba(37,99,235,0.22)' }}>
                <Icon size={26} style={{ color: '#60A5FA' }} />
            </div>
            <div className="text-center">
                <p className="text-[18px] font-bold" style={{ color: 'var(--t-text-primary)' }}>{label}</p>
                <p className="mt-1 text-[12px]" style={{ color: 'var(--t-text-muted)' }}>{sub}</p>
            </div>
            <span className="rounded px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest"
                style={{ background: 'rgba(37,99,235,0.08)', border: '1px solid rgba(37,99,235,0.15)', color: '#60A5FA' }}>
                Coming in next sprint
            </span>
        </motion.div>
    );
}

export function ApiHealthPage() { return <div className="p-6"><StubPage icon={Server} label="API Health Monitor" sub="Real-time API gateway status, uptime SLAs, and error rates" /></div>; }
export function DatabasePage() { return <div className="p-6"><StubPage icon={Database} label="Database Analytics" sub="Query performance, connection pool, and storage metrics" /></div>; }
export function MlEnginePage() { return <div className="p-6"><StubPage icon={Cpu} label="ML Engine Config" sub="Model versioning, accuracy monitoring, and retraining controls" /></div>; }
export function AdminUsersPage() { return <div className="p-6"><StubPage icon={Users} label="User Management" sub="RBAC assignments, account provisioning, and access control" /></div>; }
export function AdminAuditPage() { return <div className="p-6"><StubPage icon={FileText} label="Full Audit Logs" sub="All system and analyst activity with export options" /></div>; }
