/**
 * App.tsx — Role-based routing hub.
 *
 * /login          → LoginPage (public)
 * /admin/*        → AdminLayout  (protected, admin only)
 * /analyst/*      → AnalystLayout (protected, analyst only)
 * /               → redirects based on role
 */
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// ── Layouts ────────────────────────────────────────────────────────
import { AdminLayout } from './layouts/admin/AdminLayout';
import { AnalystLayout } from './layouts/analyst/AnalystLayout';

// ── Pages ──────────────────────────────────────────────────────────
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import {
    ApiHealthPage, DatabasePage, MlEnginePage,
    AdminUsersPage, AdminAuditPage
} from './pages/admin/AdminStubs';

import AnalystDashboard from './pages/analyst/AnalystDashboard';
import {
    AnalystAlertsPage, AnalystIngestPage, HuntPage
} from './pages/analyst/AnalystStubs';
import AlertDetailPage from './pages/AlertDetailPage';

/* ─── Route guards ──────────────────────────────────────────────── */

/** Redirect to login if not authenticated; else render child routes. */
function RequireAuth() {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div style={{ minHeight: '100vh', background: '#07070d', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{
                        width: 36, height: 36, border: '2px solid rgba(245,158,11,0.4)',
                        borderTopColor: '#F59E0B', borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite',
                        margin: '0 auto 12px',
                    }} />
                    <p style={{ color: '#4B5563', fontSize: 12, fontFamily: 'Inter, sans-serif' }}>Loading SOC System…</p>
                </div>
            </div>
        );
    }
    return user ? <Outlet /> : <Navigate to="/login" replace />;
}

/** Admin-only guard: redirects analysts to their layout. */
function RequireAdmin() {
    const { isAdmin } = useAuth();
    return isAdmin ? <Outlet /> : <Navigate to="/analyst/dashboard" replace />;
}

/** Analyst-only guard: redirects admins to their layout. */
function RequireAnalyst() {
    const { isAdmin } = useAuth();
    return !isAdmin ? <Outlet /> : <Navigate to="/admin/dashboard" replace />;
}

/** Root redirect: send user to correct role-based home. */
function RoleRedirect() {
    const { user, isAdmin } = useAuth();
    if (!user) return <Navigate to="/login" replace />;
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/analyst/dashboard'} replace />;
}

/* ─── App ─────────────────────────────────────────────────────────── */
export default function App() {
    return (
        <Routes>
            {/* Public */}
            <Route path="/login" element={<LoginPage />} />

            {/* Protected root */}
            <Route element={<RequireAuth />}>

                {/* ── ADMIN routes ── */}
                <Route element={<RequireAdmin />}>
                    <Route element={<AdminLayout />}>
                        <Route path="/admin/dashboard" element={<AdminDashboard />} />
                        <Route path="/admin/api-health" element={<ApiHealthPage />} />
                        <Route path="/admin/database" element={<DatabasePage />} />
                        <Route path="/admin/ml-engine" element={<MlEnginePage />} />
                        <Route path="/admin/users" element={<AdminUsersPage />} />
                        <Route path="/admin/audit" element={<AdminAuditPage />} />
                    </Route>
                </Route>

                {/* ── ANALYST routes ── */}
                <Route element={<RequireAnalyst />}>
                    <Route element={<AnalystLayout />}>
                        <Route path="/analyst/dashboard" element={<AnalystDashboard />} />
                        <Route path="/analyst/alerts" element={<AnalystAlertsPage />} />
                        <Route path="/analyst/alerts/:id" element={<AlertDetailPage />} />
                        <Route path="/analyst/hunt" element={<HuntPage />} />
                        <Route path="/analyst/ingest" element={<AnalystIngestPage />} />
                    </Route>
                </Route>

                {/* Role-based root redirect */}
                <Route path="/" element={<RoleRedirect />} />
                <Route path="/dashboard" element={<RoleRedirect />} />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<RoleRedirect />} />
        </Routes>
    );
}
