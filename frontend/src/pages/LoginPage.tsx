/**
 * LoginPage — SOC Immersive Role-First Access Gate
 *
 * Flow:
 *   1. Full-screen looping video background (role-bg.mp4) plays from load
 *   2. Role Gateway: Admin / Analyst cards — no login form visible
 *   3. Selecting role → video subtle zoom, card transitions, login form fades in
 *   4. Login errors (401) are caught and displayed — no silent redirects
 *   5. "Back to role selection" resets without reload
 *
 * Auth logic is untouched — only presentation layer.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Shield, Eye, EyeOff, AlertCircle, Loader2, Lock,
    ChevronLeft, Cpu, Network,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/* ─── Role config ────────────────────────────────────────────────────── */
type Role = 'admin' | 'analyst' | null;

const ROLE_CFG = {
    admin: {
        label: 'Admin Access',
        subtitle: 'System Command & Control',
        Icon: Cpu,
        accent: '#2563EB',
        accentRgb: '37,99,235',
        accentDim: 'rgba(37,99,235,0.13)',
        accentBorder: 'rgba(37,99,235,0.4)',
        accentGlow: 'rgba(37,99,235,0.12)',
        btnFrom: '#1d4ed8',
        btnTo: '#2563eb',
        hint: 'Administrative ops · infrastructure audit · ML oversight',
        placeholder: 'admin',
        credHint: 'admin / Admin123',
    },
    analyst: {
        label: 'Analyst Access',
        subtitle: 'SOC Threat Operations',
        Icon: Network,
        accent: '#F59E0B',
        accentRgb: '245,158,11',
        accentDim: 'rgba(245,158,11,0.13)',
        accentBorder: 'rgba(245,158,11,0.4)',
        accentGlow: 'rgba(245,158,11,0.12)',
        btnFrom: '#b45309',
        btnTo: '#d97706',
        hint: 'Alert triage · threat intel · incident response',
        placeholder: 'analyst_01',
        credHint: 'analyst / Analyst123',
    },
} as const;

/* ─── Parallax hook ──────────────────────────────────────────────────── */
function useParallax(maxPx = 3) {
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const cur = useRef({ x: 0, y: 0 });
    const tgt = useRef({ x: 0, y: 0 });
    const raf = useRef<number | null>(null);

    useEffect(() => {
        const onMove = (e: MouseEvent) => {
            tgt.current.x = ((e.clientX / window.innerWidth) - 0.5) * maxPx * 2;
            tgt.current.y = ((e.clientY / window.innerHeight) - 0.5) * maxPx * 2;
        };
        window.addEventListener('mousemove', onMove);
        const tick = () => {
            cur.current.x += (tgt.current.x - cur.current.x) * 0.05;
            cur.current.y += (tgt.current.y - cur.current.y) * 0.05;
            setOffset({ x: +cur.current.x.toFixed(3), y: +cur.current.y.toFixed(3) });
            raf.current = requestAnimationFrame(tick);
        };
        raf.current = requestAnimationFrame(tick);
        return () => {
            window.removeEventListener('mousemove', onMove);
            if (raf.current) cancelAnimationFrame(raf.current);
        };
    }, [maxPx]);

    return offset;
}

/* ─── Live clock / status bar ────────────────────────────────────────── */
function SystemStatus({ role }: { role: Role }) {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const t = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(t);
    }, []);

    const dotColor = role ? ROLE_CFG[role].accent : '#22c55e';

    return (
        <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.3 }}
            style={{
                position: 'fixed', top: 16, right: 20, zIndex: 200,
                display: 'flex', alignItems: 'center', gap: 10,
                fontSize: 10, fontFamily: "'JetBrains Mono', monospace",
                color: 'rgba(255,255,255,0.38)', letterSpacing: '0.07em',
                userSelect: 'none',
            }}
        >
            <span style={{
                width: 6, height: 6, borderRadius: '50%',
                background: dotColor,
                boxShadow: `0 0 7px ${dotColor}`,
                display: 'block',
                animation: 'statusBlink 2.4s ease-in-out infinite',
                transition: 'background 0.5s, box-shadow 0.5s',
            }} />
            <span style={{ color: dotColor, fontWeight: 600, transition: 'color 0.5s' }}>
                SYSTEM OPERATIONAL
            </span>
            <span style={{ opacity: 0.4 }}>·</span>
            <span>{now.toLocaleTimeString('en-US', { hour12: false })}</span>
        </motion.div>
    );
}

/* ─── Background video + overlay stack ──────────────────────────────── */
function VideoBackground({
    roleSelected, parallax,
}: {
    roleSelected: boolean;
    parallax: { x: number; y: number };
}) {
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        // Ensure video keeps playing even if browser pauses it
        const v = videoRef.current;
        if (!v) return;
        v.play().catch(() => { /* autoplay blocked silently */ });
    }, []);

    return (
        /* Outermost wrapper: clips overflow so zoom doesn't bleed */
        <div style={{ position: 'fixed', inset: 0, zIndex: 0, overflow: 'hidden' }}>

            {/* ── Video layer ── */}
            <motion.video
                ref={videoRef}
                autoPlay muted loop playsInline
                animate={{ scale: roleSelected ? 1.04 : 1 }}
                transition={{ duration: 0.65, ease: [0.4, 0, 0.2, 1] }}
                style={{
                    position: 'absolute',
                    top: `calc(-3px + ${parallax.y}px)`,
                    left: `calc(-3px + ${parallax.x}px)`,
                    width: 'calc(100% + 6px)',
                    height: 'calc(100% + 6px)',
                    objectFit: 'cover',
                    willChange: 'transform',
                    pointerEvents: 'none',
                }}
            >
                <source src="/role-bg.mp4" type="video/mp4" />
            </motion.video>

            {/* ── Layer 1: Dark gradient overlay for readability ── */}
            <div style={{
                position: 'absolute', inset: 0,
                background: 'linear-gradient(180deg, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.55) 50%, rgba(0,0,0,0.78) 100%)',
                zIndex: 1,
            }} />

            {/* ── Layer 2: Grid texture ── */}
            <div style={{
                position: 'absolute', inset: 0,
                backgroundImage:
                    'linear-gradient(rgba(255,255,255,0.028) 1px, transparent 1px),' +
                    'linear-gradient(90deg, rgba(255,255,255,0.028) 1px, transparent 1px)',
                backgroundSize: '54px 54px',
                zIndex: 2, opacity: 0.7,
            }} />

            {/* ── Layer 3: Radial glow behind cards ── */}
            <div style={{
                position: 'absolute', inset: 0,
                background: 'radial-gradient(ellipse 55% 45% at 50% 58%, rgba(255,255,255,0.04) 0%, transparent 70%)',
                zIndex: 3,
            }} />

            {/* ── Vignette edge darkening ── */}
            <div style={{
                position: 'absolute', inset: 0,
                background: 'radial-gradient(ellipse 110% 110% at 50% 50%, transparent 38%, rgba(0,0,0,0.55) 100%)',
                zIndex: 4,
            }} />
        </div>
    );
}

/* ─── Role Card ──────────────────────────────────────────────────────── */
function RoleCard({
    roleKey, selectedRole, onSelect,
}: {
    roleKey: 'admin' | 'analyst';
    selectedRole: Role;
    onSelect: (r: 'admin' | 'analyst') => void;
}) {
    const cfg = ROLE_CFG[roleKey];
    const isChosen = selectedRole === roleKey;
    const fadeOut = selectedRole !== null && !isChosen;

    return (
        <motion.button
            onClick={() => onSelect(roleKey)}
            animate={{
                opacity: fadeOut ? 0 : 1,
                scale: fadeOut ? 0.87 : isChosen ? 1.03 : 1,
                y: fadeOut ? 12 : 0,
            }}
            whileHover={!selectedRole ? { scale: 1.02, y: -2 } : {}}
            transition={{ duration: 0.38, ease: [0.4, 0, 0.2, 1] }}
            style={{
                position: 'relative',
                width: 210,
                padding: '26px 22px 22px',
                borderRadius: 18,
                cursor: 'pointer',
                textAlign: 'left',
                outline: 'none',
                border: isChosen
                    ? `1.5px solid ${cfg.accentBorder}`
                    : '1.5px solid rgba(255,255,255,0.10)',
                background: isChosen
                    ? `linear-gradient(145deg, rgba(${cfg.accentRgb},0.16) 0%, rgba(15,23,42,0.90) 100%)`
                    : 'rgba(30,41,59,0.80)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                boxShadow: isChosen
                    ? `0 0 0 1px rgba(${cfg.accentRgb},0.18), 0 8px 36px rgba(0,0,0,0.45), 0 0 28px ${cfg.accentGlow}`
                    : '0 4px 24px rgba(0,0,0,0.35)',
                willChange: 'transform, opacity',
                transition: 'box-shadow 0.28s ease, border-color 0.28s ease, background 0.28s ease',
            }}
        >
            {/* Pulse ring when selected */}
            {isChosen && (
                <motion.div
                    animate={{ opacity: [0.35, 0.7, 0.35] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    style={{
                        position: 'absolute', inset: -1.5, borderRadius: 19,
                        border: `1.5px solid ${cfg.accent}`,
                        pointerEvents: 'none',
                    }}
                />
            )}

            {/* Icon badge */}
            <div style={{
                width: 42, height: 42, borderRadius: 11, marginBottom: 16,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: cfg.accentDim,
                border: `1px solid ${cfg.accentBorder}`,
                boxShadow: isChosen ? `0 0 18px ${cfg.accentGlow}` : 'none',
                transition: 'box-shadow 0.3s ease',
            }}>
                <cfg.Icon size={19} style={{ color: cfg.accent }} strokeWidth={1.5} />
            </div>

            {/* Title */}
            <div style={{
                fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em',
                color: isChosen ? '#fff' : 'rgba(255,255,255,0.85)',
                marginBottom: 3, transition: 'color 0.25s',
            }}>
                {cfg.label}
            </div>

            {/* Subtitle */}
            <div style={{
                fontSize: 10, fontWeight: 600, letterSpacing: '0.05em',
                color: cfg.accent, marginBottom: 12, opacity: 0.9,
            }}>
                {cfg.subtitle}
            </div>

            {/* Hint text */}
            <div style={{
                fontSize: 10, color: 'rgba(255,255,255,0.32)',
                lineHeight: 1.6, letterSpacing: '0.01em',
            }}>
                {cfg.hint}
            </div>

            {/* Bottom accent bar */}
            <div style={{
                position: 'absolute', bottom: 0, left: 16, right: 16,
                height: 1,
                background: `linear-gradient(90deg, transparent, ${cfg.accent}, transparent)`,
                borderRadius: 1,
                opacity: isChosen ? 0.55 : 0,
                transition: 'opacity 0.35s ease',
            }} />
        </motion.button>
    );
}

/* ─── Main page ──────────────────────────────────────────────────────── */
export default function LoginPage() {
    const { login, user } = useAuth();
    const navigate = useNavigate();
    const parallax = useParallax(3);

    // Phase state
    const [selectedRole, setSelectedRole] = useState<Role>(null);
    const [showForm, setShowForm] = useState(false);

    // Form state
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPw, setShowPw] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // Already logged in → redirect
    useEffect(() => {
        if (!user) return;
        navigate(user.role === 'admin' ? '/admin/dashboard' : '/analyst/dashboard', { replace: true });
    }, [user, navigate]);

    const handleRoleSelect = useCallback((role: 'admin' | 'analyst') => {
        setSelectedRole(role);
        setError('');
        // Small delay so card animation completes before form appears
        setTimeout(() => setShowForm(true), 340);
    }, []);

    const handleBack = useCallback(() => {
        setShowForm(false);
        setError('');
        setTimeout(() => setSelectedRole(null), 270);
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(username, password);
            // Redirect handled by useEffect above after user state updates
        } catch (err: any) {
            // The 401 interceptor in api.ts now passes login 401s through here
            const msg =
                err?.response?.data?.detail ||
                (err?.response?.status === 401
                    ? 'Invalid username or password.'
                    : 'Connection error. Is the backend running?');
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    const cfg = selectedRole ? ROLE_CFG[selectedRole] : null;

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            overflow: 'hidden',
            fontFamily: "'Inter', system-ui, sans-serif",
        }}>
            {/* ── Video + overlay stack ── */}
            <VideoBackground roleSelected={selectedRole !== null} parallax={parallax} />

            {/* ── System status (top-right) ── */}
            <SystemStatus role={selectedRole} />

            {/* ── Corner frame decorations ── */}
            {(['tl', 'br'] as const).map(pos => (
                <div key={pos} style={{
                    position: 'fixed',
                    ...(pos === 'tl' ? { top: 0, left: 0 } : { bottom: 0, right: 0 }),
                    width: 72, height: 72,
                    borderTop: pos === 'tl' ? '1px solid rgba(255,255,255,0.08)' : 'none',
                    borderLeft: pos === 'tl' ? '1px solid rgba(255,255,255,0.08)' : 'none',
                    borderBottom: pos === 'br' ? '1px solid rgba(255,255,255,0.08)' : 'none',
                    borderRight: pos === 'br' ? '1px solid rgba(255,255,255,0.08)' : 'none',
                    zIndex: 10, pointerEvents: 'none',
                }} />
            ))}

            {/* ── Main content ── */}
            <div style={{
                position: 'relative', zIndex: 20,
                width: '100%', maxWidth: 520, padding: '0 20px',
            }}>
                {/* Brand header */}
                <motion.div
                    initial={{ opacity: 0, y: -14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                    style={{ textAlign: 'center', marginBottom: 34 }}
                >
                    <div style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        width: 48, height: 48, borderRadius: 14, marginBottom: 14,
                        background: cfg ? cfg.accentDim : 'rgba(255,255,255,0.06)',
                        border: cfg ? `1px solid ${cfg.accentBorder}` : '1px solid rgba(255,255,255,0.1)',
                        boxShadow: cfg ? `0 0 22px ${cfg.accentGlow}` : 'none',
                        transition: 'all 0.45s ease',
                    }}>
                        <Shield size={22} style={{
                            color: cfg ? cfg.accent : 'rgba(255,255,255,0.55)',
                            transition: 'color 0.45s ease',
                        }} strokeWidth={1.5} />
                    </div>
                    <h1 style={{
                        fontSize: 18, fontWeight: 800, color: '#ffffff',
                        letterSpacing: '-0.02em', margin: '0 0 4px',
                    }}>
                        SOC AI Analyst
                    </h1>
                    <p style={{
                        fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.32)',
                        letterSpacing: '0.1em', textTransform: 'uppercase', margin: 0,
                    }}>
                        AI-Powered Threat Intelligence System
                    </p>
                </motion.div>

                {/* ── PHASE 1: Role Gateway ── */}
                <AnimatePresence mode="wait">
                    {!showForm && (
                        <motion.div
                            key="gateway"
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -14, scale: 0.97 }}
                            transition={{ duration: 0.32, ease: [0.4, 0, 0.2, 1] }}
                        >
                            <div style={{ textAlign: 'center', marginBottom: 26 }}>
                                <p style={{
                                    fontSize: 10, fontWeight: 600, letterSpacing: '0.12em',
                                    textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)',
                                    margin: '0 0 7px',
                                }}>Access Gateway</p>
                                <h2 style={{
                                    fontSize: 22, fontWeight: 700, color: '#fff',
                                    letterSpacing: '-0.02em', margin: 0,
                                }}>Select Access Mode</h2>
                            </div>

                            {/* Cards row */}
                            <div style={{
                                display: 'flex', gap: 14,
                                justifyContent: 'center', flexWrap: 'wrap',
                            }}>
                                {(['admin', 'analyst'] as const).map(r => (
                                    <RoleCard
                                        key={r}
                                        roleKey={r}
                                        selectedRole={selectedRole}
                                        onSelect={handleRoleSelect}
                                    />
                                ))}
                            </div>

                            <motion.p
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.55 }}
                                style={{
                                    marginTop: 26, textAlign: 'center',
                                    fontSize: 10, color: 'rgba(255,255,255,0.2)',
                                    letterSpacing: '0.05em',
                                    fontFamily: "'JetBrains Mono', monospace",
                                }}
                            >
                                ⚠&nbsp; Unauthorized access is prohibited and monitored · JWT · RBAC
                            </motion.p>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* ── PHASE 2: Login form ── */}
                <AnimatePresence mode="wait">
                    {showForm && cfg && selectedRole && (
                        <motion.div
                            key="loginform"
                            initial={{ opacity: 0, y: 22, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 14, scale: 0.98 }}
                            transition={{ duration: 0.30, ease: [0.4, 0, 0.2, 1] }}
                        >
                            {/* Back link */}
                            <motion.button
                                onClick={handleBack}
                                whileHover={{ x: -2 }}
                                style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 5,
                                    background: 'none', border: 'none', cursor: 'pointer',
                                    color: 'rgba(255,255,255,0.36)', fontSize: 11,
                                    fontWeight: 500, letterSpacing: '0.03em',
                                    padding: '0 0 18px 2px', fontFamily: 'inherit',
                                }}
                            >
                                <ChevronLeft size={13} strokeWidth={2} />
                                Back to role selection
                            </motion.button>

                            {/* Login card */}
                            <div style={{
                                borderRadius: 18,
                                background: 'rgba(15,23,42,0.88)',
                                backdropFilter: 'blur(14px)',
                                WebkitBackdropFilter: 'blur(14px)',
                                border: `1px solid ${cfg.accentBorder}`,
                                padding: '26px 26px 22px',
                                boxShadow: [
                                    `0 0 0 1px rgba(${cfg.accentRgb},0.07)`,
                                    '0 10px 50px rgba(0,0,0,0.55)',
                                    `0 0 44px ${cfg.accentGlow}`,
                                    'inset 0 1px 0 rgba(255,255,255,0.045)',
                                ].join(', '),
                            }}>

                                {/* Card header */}
                                <div style={{
                                    display: 'flex', alignItems: 'center',
                                    gap: 10, marginBottom: 22,
                                }}>
                                    <div style={{
                                        width: 32, height: 32, borderRadius: 9,
                                        background: cfg.accentDim,
                                        border: `1px solid ${cfg.accentBorder}`,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        flexShrink: 0,
                                    }}>
                                        <cfg.Icon size={15} style={{ color: cfg.accent }} strokeWidth={1.5} />
                                    </div>
                                    <div>
                                        <p style={{
                                            fontSize: 13, fontWeight: 700, color: '#fff',
                                            margin: 0, letterSpacing: '-0.01em',
                                        }}>{cfg.label}</p>
                                        <p style={{
                                            fontSize: 10, color: cfg.accent, margin: 0,
                                            fontWeight: 600, letterSpacing: '0.04em',
                                        }}>{cfg.subtitle}</p>
                                    </div>
                                </div>

                                {/* Error banner */}
                                <AnimatePresence>
                                    {error && (
                                        <motion.div
                                            key="err"
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            style={{ overflow: 'hidden', marginBottom: 16 }}
                                        >
                                            <div style={{
                                                display: 'flex', alignItems: 'flex-start', gap: 8,
                                                padding: '10px 12px', borderRadius: 8,
                                                background: 'rgba(220,38,38,0.09)',
                                                border: '1px solid rgba(220,38,38,0.25)',
                                                fontSize: 11, color: '#fca5a5',
                                                lineHeight: 1.5,
                                            }}>
                                                <AlertCircle size={12} style={{ marginTop: 1, flexShrink: 0 }} />
                                                {error}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* Form */}
                                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

                                    {/* Username */}
                                    <div>
                                        <label style={labelStyle}>Username</label>
                                        <input
                                            id="username"
                                            type="text"
                                            value={username}
                                            onChange={e => setUsername(e.target.value)}
                                            placeholder={cfg.placeholder}
                                            autoComplete="username"
                                            autoFocus
                                            required
                                            style={inputStyle}
                                            onFocus={e => applyFocusStyle(e.target, cfg.accentBorder, cfg.accentRgb)}
                                            onBlur={e => removeFocusStyle(e.target)}
                                        />
                                    </div>

                                    {/* Password */}
                                    <div>
                                        <label style={labelStyle}>Password</label>
                                        <div style={{ position: 'relative' }}>
                                            <input
                                                id="password"
                                                type={showPw ? 'text' : 'password'}
                                                value={password}
                                                onChange={e => setPassword(e.target.value)}
                                                placeholder="••••••••"
                                                autoComplete="current-password"
                                                required
                                                style={{ ...inputStyle, paddingRight: 38 }}
                                                onFocus={e => applyFocusStyle(e.target, cfg.accentBorder, cfg.accentRgb)}
                                                onBlur={e => removeFocusStyle(e.target)}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPw(v => !v)}
                                                tabIndex={-1}
                                                style={{
                                                    position: 'absolute', right: 10,
                                                    top: '50%', transform: 'translateY(-50%)',
                                                    background: 'none', border: 'none', cursor: 'pointer',
                                                    color: 'rgba(255,255,255,0.32)',
                                                    display: 'flex', alignItems: 'center', padding: 4,
                                                }}
                                            >
                                                {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Submit */}
                                    <motion.button
                                        id="login-btn"
                                        type="submit"
                                        disabled={loading}
                                        whileHover={!loading ? { scale: 1.01 } : {}}
                                        whileTap={!loading ? { scale: 0.99 } : {}}
                                        style={{
                                            marginTop: 4, width: '100%',
                                            display: 'flex', alignItems: 'center',
                                            justifyContent: 'center', gap: 8,
                                            padding: '11px 0', borderRadius: 9, border: 'none',
                                            fontSize: 12, fontWeight: 700, color: '#fff',
                                            letterSpacing: '0.05em',
                                            cursor: loading ? 'not-allowed' : 'pointer',
                                            background: loading
                                                ? 'rgba(255,255,255,0.07)'
                                                : `linear-gradient(135deg, ${cfg.btnFrom} 0%, ${cfg.btnTo} 100%)`,
                                            boxShadow: loading
                                                ? 'none'
                                                : `0 4px 18px rgba(${cfg.accentRgb}, 0.38)`,
                                            opacity: loading ? 0.65 : 1,
                                            transition: 'opacity 0.2s, box-shadow 0.2s, background 0.2s',
                                            fontFamily: 'inherit',
                                        }}
                                    >
                                        {loading ? (
                                            <>
                                                <Loader2 size={13} style={{ animation: 'spin 0.75s linear infinite' }} />
                                                Authenticating…
                                            </>
                                        ) : (
                                            <>
                                                <Lock size={13} />
                                                Access System
                                            </>
                                        )}
                                    </motion.button>
                                </form>

                                {/* Credential footer */}
                                <div style={{
                                    display: 'flex', justifyContent: 'space-between',
                                    alignItems: 'center', marginTop: 18, paddingTop: 14,
                                    borderTop: '1px solid rgba(255,255,255,0.06)',
                                    fontSize: 10, fontFamily: "'JetBrains Mono', monospace",
                                    color: 'rgba(255,255,255,0.2)',
                                }}>
                                    <span>JWT · RBAC · AES-256</span>
                                    <span style={{ opacity: 0.75 }}>{cfg.credHint}</span>
                                </div>
                            </div>

                            <p style={{
                                marginTop: 14, textAlign: 'center',
                                fontSize: 10, color: 'rgba(255,255,255,0.18)',
                                letterSpacing: '0.05em',
                                fontFamily: "'JetBrains Mono', monospace",
                            }}>
                                ⚠&nbsp; Unauthorized access is prohibited and monitored
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* ── Global keyframes ── */}
            <style>{`
                @keyframes statusBlink {
                    0%, 100% { opacity: 1; }
                    50%       { opacity: 0.35; }
                }
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to   { transform: rotate(360deg); }
                }
                #username::placeholder,
                #password::placeholder {
                    color: rgba(255,255,255,0.18);
                }
            `}</style>
        </div>
    );
}

/* ─── Shared input styles ────────────────────────────────────────────── */
const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: 10, fontWeight: 600,
    letterSpacing: '0.09em', textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.32)', marginBottom: 6,
};

const inputStyle: React.CSSProperties = {
    width: '100%', boxSizing: 'border-box', borderRadius: 8,
    padding: '10px 12px', fontSize: 13, color: '#fff',
    background: 'rgba(7,11,24,0.75)',
    border: '1px solid rgba(255,255,255,0.09)',
    outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    fontFamily: "'Inter', system-ui, sans-serif",
};

function applyFocusStyle(el: HTMLInputElement, border: string, rgb: string) {
    el.style.borderColor = border;
    el.style.boxShadow = `0 0 0 2.5px rgba(${rgb}, 0.18)`;
}

function removeFocusStyle(el: HTMLInputElement) {
    el.style.borderColor = 'rgba(255,255,255,0.09)';
    el.style.boxShadow = 'none';
}
