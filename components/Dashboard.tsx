
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell
} from 'recharts';
import { CheckCircle, Clock, AlertCircle, TrendingUp, Layers } from 'lucide-react';
import { Task, TaskStatus, Requirement, TestCase, Risk } from '../types';
import OverdueSection from './OverdueSection';

interface DashboardProps {
    tasks: Task[];
    onTaskClick: (task: Task) => void;
    requirements?: Requirement[];
    testCases?: TestCase[];
    risks?: Risk[];
}

const Dashboard: React.FC<DashboardProps> = ({ tasks, onTaskClick, requirements = [], testCases = [], risks = [] }) => {
    const stats = useMemo(() => {
        const total = tasks.length;
        const completed = tasks.filter(t => t.status === TaskStatus.DONE || t.status === TaskStatus.RESOLVED).length;

        const statusData = [
            { name: 'To Do', value: tasks.filter(t => t.status === TaskStatus.TODO || t.status === TaskStatus.TO_RESOLVE).length },
            { name: 'Doing', value: tasks.filter(t => t.status === TaskStatus.DOING || t.status === TaskStatus.IN_PROGRESS).length },
            { name: 'Testing', value: tasks.filter(t => t.status === TaskStatus.WAITING_FEEDBACK).length },
            { name: 'Done', value: completed },
        ];

        const priorityData = [
            { name: 'Low', count: tasks.filter(t => t.priority === 'LOW').length },
            { name: 'Medium', count: tasks.filter(t => t.priority === 'MEDIUM').length },
            { name: 'High', count: tasks.filter(t => t.priority === 'HIGH').length },
            { name: 'Critical', count: tasks.filter(t => t.priority === 'CRITICAL').length },
        ];

        return { total, completed, statusData, priorityData };
    }, [tasks]);

    const COLORS = ['#3b82f6', '#f59e0b', '#ef4444', '#10b981'];

    const reqStats = useMemo(() => {
        const approved = requirements.filter(r => r.status === 'Approved' || r.status === 'Implemented' || r.status === 'Verified').length;
        return `${approved} Approved`;
    }, [requirements]);

    const testStats = useMemo(() => {
        const ready = testCases.filter(t => t.status === 'Ready').length;
        return `${ready} Ready`;
    }, [testCases]);

    const riskStats = useMemo(() => {
        const high = risks.filter(r => r.score >= 15).length;
        return `${high} High`;
    }, [risks]);

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pb-10">
            <div className="col-span-1 md:col-span-2 lg:col-span-4">
                <OverdueSection tasks={tasks} onTaskClick={onTaskClick} />
            </div>

            {/* Stat Cards */}
            {[
                { label: 'Total Tasks', value: stats.total, icon: Layers, color: '#3b82f6' },
                { label: 'Requirements', value: reqStats, icon: TrendingUp, color: '#10b981' },
                { label: 'Test Cases', value: testStats, icon: CheckCircle, color: '#8b5cf6' },
                { label: 'Active Risks', value: riskStats, icon: AlertCircle, color: '#ef4444' },
            ].map((stat, i) => (
                <motion.div
                    key={i}
                    className="glass-card p-6"
                    whileHover={{ y: -5 }}
                >
                    <div className="flex justify-between items-center">
                        <div>
                            <p className="text-slate-400 text-[10px] mb-2 font-black uppercase tracking-widest">{stat.label}</p>
                            <h3 className="text-2xl font-black text-white">{stat.value}</h3>
                        </div>
                        <div style={{ background: `${stat.color}15`, color: stat.color }} className="p-3 rounded-2xl">
                            <stat.icon size={24} />
                        </div>
                    </div>
                </motion.div>
            ))}

            {/* Charts */}
            <div className="glass-card col-span-1 md:col-span-2 p-8 h-[400px]">
                <h4 className="mb-6 text-xs font-black uppercase tracking-widest text-slate-400">Status Distribution</h4>
                <div className="h-[90%] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats.statusData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                            <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={10} fontWeight={700} tickLine={false} axisLine={false} />
                            <YAxis stroke="var(--text-secondary)" fontSize={10} fontWeight={700} tickLine={false} axisLine={false} />
                            <Tooltip
                                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: 'white', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)' }}
                            />
                            <Bar dataKey="value" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={40} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="glass-card col-span-1 md:col-span-2 p-8 h-[400px]">
                <h4 className="mb-6 text-xs font-black uppercase tracking-widest text-slate-400">Priority Breakdown</h4>
                <div className="h-[90%] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={stats.priorityData}
                                innerRadius={80}
                                outerRadius={110}
                                paddingAngle={8}
                                dataKey="count"
                                stroke="none"
                            >
                                {stats.priorityData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: 'white', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)' }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Project Health Progress */}
            <div className="glass-card col-span-1 md:col-span-2 lg:col-span-4 p-8">
                <div className="flex justify-between items-center mb-5">
                    <h4 className="m-0 text-xs font-black uppercase tracking-widest text-slate-400">Project Health</h4>
                    <TrendingUp size={18} className="text-emerald-500" />
                </div>
                <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(stats.completed / (stats.total || 1)) * 100}%` }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full"
                    />
                </div>
                <div className="flex justify-between mt-3">
                    <p className="text-slate-400 text-[11px] font-bold m-0">
                        Delivery Progress: <span className="text-white ml-1">{Math.round((stats.completed / (stats.total || 1)) * 100)}%</span>
                    </p>
                    <p className="text-slate-400 text-[11px] font-bold m-0">
                        Requirements Met: <span className="text-white ml-1">{requirements.filter(r => r.status === 'Implemented' || r.status === 'Verified').length} / {requirements.length}</span>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
