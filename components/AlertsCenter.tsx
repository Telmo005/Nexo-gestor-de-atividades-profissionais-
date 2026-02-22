import React from 'react';
import { Bell, Trash2, Info, AlertTriangle, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert } from '../types';

interface AlertsCenterProps {
    alerts: Alert[];
    onDelete: (id: string) => void;
    onClearAll: () => void;
}

const AlertsCenter: React.FC<AlertsCenterProps> = ({ alerts, onDelete, onClearAll }) => {
    const getIcon = (type: Alert['type']) => {
        switch (type) {
            case 'info': return <Info size={18} className="text-blue-400" />;
            case 'warning': return <AlertTriangle size={18} className="text-amber-400" />;
            case 'error': return <AlertCircle size={18} className="text-rose-400" />;
            case 'success': return <CheckCircle size={18} className="text-emerald-400" />;
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-500">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-2xl font-black text-slate-800 tracking-tight">Centro de Notificações</h2>
                    <p className="text-sm text-slate-500 font-bold mt-1 uppercase tracking-widest opacity-60">Alertas e atualizações do sistema</p>
                </div>
                {alerts.length > 0 && (
                    <button
                        onClick={onClearAll}
                        className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-rose-500 transition-all flex items-center gap-2"
                    >
                        Limpar Tudo <Trash2 size={12} />
                    </button>
                )}
            </div>

            <div className="space-y-4">
                {alerts.map(alert => (
                    <div key={alert.id} className="bg-white border border-slate-100 p-6 rounded-[1.5rem] shadow-sm flex gap-6 group hover:shadow-md transition-all">
                        <div className={`shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center ${alert.type === 'info' ? 'bg-blue-50' :
                                alert.type === 'warning' ? 'bg-amber-50' :
                                    alert.type === 'error' ? 'bg-rose-50' : 'bg-emerald-50'
                            }`}>
                            {getIcon(alert.type)}
                        </div>
                        <div className="flex-1">
                            <div className="flex justify-between items-start mb-1">
                                <h4 className="text-sm font-black text-slate-900">{alert.title}</h4>
                                <span className="text-[9px] font-black text-slate-400 uppercase">{new Date(alert.timestamp).toLocaleString('pt-PT')}</span>
                            </div>
                            <p className="text-xs text-slate-500 font-medium leading-relaxed">{alert.message}</p>
                        </div>
                        <button
                            onClick={() => onDelete(alert.id)}
                            className="opacity-0 group-hover:opacity-100 p-2 hover:bg-slate-50 rounded-xl text-slate-300 hover:text-rose-500 transition-all"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                ))}

                {alerts.length === 0 && (
                    <div className="bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-[2rem] p-20 flex flex-col items-center justify-center text-slate-400">
                        <Bell size={48} className="mb-4 opacity-10" />
                        <p className="font-black uppercase tracking-widest text-xs">Sem notificações no momento</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AlertsCenter;
