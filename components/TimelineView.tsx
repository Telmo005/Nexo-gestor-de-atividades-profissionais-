
import React from 'react';
import { Calendar, ChevronLeft, ChevronRight, Filter, Plus } from 'lucide-react';
import { Task, TaskPriority } from '../types';

interface TimelineViewProps {
    tasks: Task[];
}

const TimelineView: React.FC<TimelineViewProps> = ({ tasks }) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();

    return (
        <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
                        <Calendar className="text-blue-500" /> Strategic Roadmap
                    </h2>
                    <p className="text-slate-400 font-medium mt-1">Timeline visualization of project milestones and epic delivery.</p>
                </div>
                <div className="flex gap-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl flex p-1">
                        <button className="p-2 text-slate-500 hover:text-white transition-all"><ChevronLeft size={16} /></button>
                        <div className="px-4 py-2 text-xs font-black uppercase tracking-widest text-white">Q1 - 2026</div>
                        <button className="p-2 text-slate-500 hover:text-white transition-all"><ChevronRight size={16} /></button>
                    </div>
                    <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-500/20 transition-all active:scale-95 flex items-center gap-2">
                        <Plus size={18} /> New Milestone
                    </button>
                </div>
            </div>

            <div className="glass-card overflow-x-auto">
                <div className="min-w-[1000px] p-8">
                    {/* Timeline Header */}
                    <div className="flex gap-0 border-b border-slate-800 mb-8">
                        <div className="w-64 border-r border-slate-800 p-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Epics & Initiatives</div>
                        <div className="flex-1 flex">
                            {months.slice(currentMonth, currentMonth + 4).map(m => (
                                <div key={m} className="flex-1 p-4 text-center text-[10px] font-black text-slate-500 uppercase tracking-widest border-r border-slate-800 last:border-0">{m} 2026</div>
                            ))}
                        </div>
                    </div>

                    {/* Timeline Row Example 1 */}
                    <div className="flex gap-0 group">
                        <div className="w-64 border-r border-slate-800 p-6 flex flex-col justify-center">
                            <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">REQ-1</h5>
                            <p className="text-sm font-black text-white group-hover:text-blue-400 transition-all uppercase leading-tight">Plataforma Base & Auth</p>
                        </div>
                        <div className="flex-1 relative p-6">
                            <div className="absolute top-1/2 -translate-y-1/2 left-[5%] right-[30%] h-8 bg-blue-600/20 border-2 border-blue-500/30 rounded-full flex items-center px-4 shadow-lg shadow-blue-500/10 hover:border-blue-400 transition-all cursor-pointer">
                                <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest">In Implementation</span>
                            </div>
                        </div>
                    </div>

                    {/* Timeline Row Example 2 */}
                    <div className="flex gap-0 group border-t border-slate-800/50">
                        <div className="w-64 border-r border-slate-800 p-6 flex flex-col justify-center">
                            <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">REQ-2</h5>
                            <p className="text-sm font-black text-white group-hover:text-purple-400 transition-all uppercase leading-tight">Data Visualization Hub</p>
                        </div>
                        <div className="flex-1 relative p-6">
                            <div className="absolute top-1/2 -translate-y-1/2 left-[40%] right-[10%] h-8 bg-purple-600/20 border-2 border-purple-500/30 rounded-full flex items-center px-4 shadow-lg shadow-purple-500/10 hover:border-purple-400 transition-all cursor-pointer">
                                <span className="text-[9px] font-black text-purple-400 uppercase tracking-widest">Planned</span>
                            </div>
                        </div>
                    </div>

                    {/* Current Day Marker */}
                    <div className="absolute top-0 bottom-0 left-[25%] w-0.5 bg-blue-500 pointer-events-none opacity-30 shadow-[0_0_15px_rgba(59,130,246,0.5)]">
                        <div className="absolute top-[-10px] left-1/2 -translate-x-1/2 px-2 py-1 bg-blue-600 text-[8px] font-black text-white rounded uppercase">Today</div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-card p-6 bg-emerald-500/5 border-emerald-500/20">
                    <h6 className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-2">Milestone Reached</h6>
                    <p className="text-sm font-bold text-white mb-1">MVP Feature Complete</p>
                    <p className="text-[10px] text-emerald-400/60 font-medium uppercase">Closed on Feb 10, 2026</p>
                </div>
                <div className="glass-card p-6 bg-blue-500/5 border-blue-500/20">
                    <h6 className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-2">Next Milestone</h6>
                    <p className="text-sm font-bold text-white mb-1">QA Engine Release</p>
                    <p className="text-[10px] text-blue-400/60 font-medium uppercase">Due on Mar 30, 2026</p>
                </div>
                <div className="glass-card p-6 bg-purple-500/5 border-purple-500/20">
                    <h6 className="text-[10px] font-black text-purple-500 uppercase tracking-widest mb-2">Strategic Goal</h6>
                    <p className="text-sm font-bold text-white mb-1">Mobile Optimization</p>
                    <p className="text-[10px] text-purple-400/60 font-medium uppercase">Expected Q4 2026</p>
                </div>
            </div>
        </div>
    );
};

export default TimelineView;
