import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { InsightPanel } from './InsightPanel';
import { useAuth } from '../../context/AuthContext';

export function AppShell() {
    const { isAdmin } = useAuth();

    return (
        <div className="flex min-h-screen" style={{ background: 'var(--bg-base)' }}>
            <Sidebar />
            {/* Main content shifted right by sidebar */}
            <div
                className="flex flex-1 min-h-screen"
                style={{ marginLeft: 'var(--sidebar-width)' }}
            >
                {/* Scrollable main area */}
                <main className="flex-1 min-w-0 overflow-y-auto">
                    <Outlet />
                </main>

                {/* Right insight panel — visible on xl+ screens */}
                <aside className="hidden xl:block insight-panel shrink-0">
                    <InsightPanel isAdmin={isAdmin} />
                </aside>
            </div>
        </div>
    );
}
