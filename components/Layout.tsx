import React from 'react';
import { motion } from 'framer-motion';
import {
    LayoutDashboard,
    Layers,
    Kanban,
    Calendar,
    Terminal,
    FolderKanban,
    Settings,
    Search,
    Bell,
    ChevronLeft,
    CheckCircle2,
    AlertCircle,
    BarChart2,
    Ticket
} from 'lucide-react';


import { AppView, User } from '../types';

interface LayoutProps {
    children: React.ReactNode;
    currentView: AppView;
    onViewChange: (view: AppView) => void;
    searchValue: string;
    onSearchChange: (value: string) => void;
    currentUser: User | null;
    userFilter?: string | null;
    onUserFilterChange?: (userId: string | null) => void;
    users?: User[];
    unreadCount?: number;
    projectFilter?: string | null;
    onProjectFilterChange?: (projectId: string | null) => void;
    projects?: { id: string, name: string }[];
}

const Layout: React.FC<LayoutProps> = ({
    children,
    currentView,
    onViewChange,
    searchValue,
    onSearchChange,
    currentUser,
    userFilter,
    onUserFilterChange,
    users = [],
    unreadCount = 0,
    projectFilter,
    onProjectFilterChange,
    projects = []
}) => {
    const navItems = [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'backlog', label: 'Backlog', icon: Layers },
        { id: 'kanban', label: 'Board', icon: Kanban },
        { id: 'timeline', label: 'Timeline', icon: Calendar },
        { id: 'projects', label: 'Projects', icon: FolderKanban },
        { id: 'requirements', label: 'Requirements', icon: Layers },
        { id: 'test-center', label: 'QA / Test Center', icon: CheckCircle2 },
        { id: 'risk-register', label: 'Risk Register', icon: AlertCircle },
        { id: 'reporting', label: 'Analytics / Reports', icon: BarChart2 },
        { id: 'commands', label: 'Command Hub', icon: Terminal },
        { id: 'osticket', label: 'osTicket Integration', icon: Ticket },

        { id: 'alerts', label: 'Notificações', icon: Bell },
        { id: 'profile', label: 'O Meu Perfil', icon: Settings },
    ];

    return (
        <div style={{ display: 'flex' }}>
            <motion.aside
                className="sidebar"
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                transition={{ type: 'spring', damping: 20 }}
            >
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '40px', padding: '0 12px' }}>
                    <div style={{
                        width: '40px',
                        height: '40px',
                        background: 'var(--accent-gradient)',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: '16px',
                        boxShadow: 'var(--shadow-glow)'
                    }}>
                        <Layers size={24} color="white" />
                    </div>
                    <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, tracking: '-0.02em', background: 'linear-gradient(to right, #fff, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Nexo</h2>
                </div>

                <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {navItems.map((item) => (
                        <div
                            key={item.id}
                            className={`nav-item ${currentView === item.id ? 'active' : ''}`} // Logic handled in index.css
                            onClick={() => onViewChange(item.id as AppView)}
                        >
                            <item.icon size={20} />
                            <span>{item.label}</span>
                        </div>
                    ))}
                </nav>

                <div className="nav-item mt-auto">
                    <Settings size={20} />
                    <span>Configurações</span>
                </div>
            </motion.aside>

            <main className="main-content">
                <header className="glass-card mb-8 flex flex-col md:flex-row items-center justify-between p-4 sticky top-4 z-50 gap-4">
                    <div className="flex items-center bg-white/5 px-4 py-2.5 rounded-xl border border-white/10 w-full md:w-[320px]">
                        <Search size={18} className="text-slate-400" />
                        <input
                            type="text"
                            value={searchValue}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder="Pesquisar..."
                            className="bg-transparent border-none text-slate-200 ml-3 outline-none w-full text-sm placeholder:text-slate-500"
                        />
                    </div>

                    <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                        {/* Project Filter Dropdown */}
                        {projects && projects.length > 0 && onProjectFilterChange && (
                            <div className="flex items-center bg-slate-800/50 rounded-xl px-3 py-2 border border-slate-700/50">
                                <span className="text-xs font-bold text-slate-500 mr-2 uppercase tracking-wider hidden sm:inline">Projeto:</span>
                                <select
                                    value={projectFilter || ''}
                                    onChange={(e) => onProjectFilterChange(e.target.value || null)}
                                    className="bg-transparent text-sm font-bold text-slate-200 outline-none cursor-pointer border-none focus:ring-0 max-w-[120px] sm:max-w-none"
                                >
                                    <option value="" className="bg-slate-900 text-slate-400">Todos Projetos</option>
                                    {projects.map(p => (
                                        <option key={p.id} value={p.id} className="bg-slate-900 text-white">{p.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* User Filter Dropdown */}
                        {users && users.length > 0 && onUserFilterChange && (
                            <div className="flex items-center bg-slate-800/50 rounded-xl px-3 py-2 border border-slate-700/50">
                                <span className="text-xs font-bold text-slate-500 mr-2 uppercase tracking-wider hidden sm:inline">Filtrar:</span>
                                <select
                                    value={userFilter || ''}
                                    onChange={(e) => onUserFilterChange(e.target.value || null)}
                                    className="bg-transparent text-sm font-bold text-slate-200 outline-none cursor-pointer border-none focus:ring-0 max-w-[120px] sm:max-w-none"
                                >
                                    <option value="" className="bg-slate-900 text-slate-400">Todos</option>
                                    <option value="unassigned" className="bg-slate-900 text-amber-400 font-black">⚠️ Sem Responsável</option>
                                    {users.map(user => (
                                        <option key={user.id} value={user.id} className="bg-slate-900 text-white">{user.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="flex items-center gap-4">
                            <div
                                onClick={() => onViewChange('alerts')}
                                className="relative cursor-pointer hover:text-white transition-colors text-slate-400 p-2 hover:bg-slate-800 rounded-xl group"
                            >
                                <Bell size={20} />
                                {unreadCount > 0 && (
                                    <>
                                        <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-[8px] font-black text-white border-2 border-slate-900 group-hover:scale-110 transition-transform z-10">
                                            {unreadCount}
                                        </span>
                                        <span className="absolute inset-0 rounded-xl bg-red-500/20 animate-ping pointer-events-none" />
                                    </>
                                )}
                            </div>
                            <div
                                onClick={() => onViewChange('profile')}
                                className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-bold text-sm text-white shadow-lg shadow-blue-500/20 overflow-hidden cursor-pointer"
                            >
                                {currentUser?.avatarUrl ? (
                                    <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
                                ) : (
                                    currentUser?.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'U'
                                )}
                            </div>
                        </div>
                    </div>
                </header>
                <motion.div
                    key={currentView}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    style={{ marginTop: '24px' }}
                >
                    {children}
                </motion.div>
            </main>
        </div>
    );
};

export default Layout;
