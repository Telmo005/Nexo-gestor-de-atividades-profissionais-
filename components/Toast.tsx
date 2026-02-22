
import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { Alert } from '../types';

interface ToastProps {
    alerts: Alert[];
    onRemove: (id: string) => void;
}

const Toast: React.FC<ToastProps> = ({ alerts, onRemove }) => {
    return (
        <div className="fixed bottom-8 right-8 z-[9999] flex flex-col gap-3 pointer-events-none">
            <AnimatePresence>
                {alerts.filter(a => !a.read).map((alert) => (
                    <ToastItem key={alert.id} alert={alert} onRemove={onRemove} />
                ))}
            </AnimatePresence>
        </div>
    );
};

interface ToastItemProps {
    alert: Alert;
    onRemove: (id: string) => void;
}

const ToastItem: React.FC<ToastItemProps> = ({ alert, onRemove }) => {
    // useEffect(() => {
    //     const timer = setTimeout(() => {
    //         onRemove(alert.id);
    //     }, 5000);
    //     return () => clearTimeout(timer);
    // }, [alert.id, onRemove]);

    const config = {
        success: { icon: <CheckCircle className="w-5 h-5 text-emerald-400" />, bg: 'bg-emerald-950/90', border: 'border-emerald-500/30' },
        error: { icon: <AlertCircle className="w-5 h-5 text-rose-400" />, bg: 'bg-rose-950/90', border: 'border-rose-500/30' },
        warning: { icon: <AlertTriangle className="w-5 h-5 text-amber-400" />, bg: 'bg-amber-950/90', border: 'border-amber-500/30' },
        info: { icon: <Info className="w-5 h-5 text-blue-400" />, bg: 'bg-blue-950/90', border: 'border-blue-500/30' },
    };

    const { icon, bg, border } = config[alert.type] || config.info;

    return (
        <motion.div
            initial={{ opacity: 0, x: 100, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.9 }}
            className={`pointer-events-auto min-w-[320px] max-w-md ${bg} ${border} border backdrop-blur-xl p-5 rounded-2xl shadow-2xl flex gap-4 items-start relative overflow-hidden`}
        >
            <div className="shrink-0 mt-0.5">{icon}</div>
            <div className="flex-1 pr-6">
                <h4 className="text-xs font-black text-white uppercase tracking-widest mb-1">{alert.title}</h4>
                <p className="text-xs text-slate-300 font-bold leading-relaxed">{alert.message}</p>
            </div>
            <button
                onClick={() => onRemove(alert.id)}
                className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
            >
                <X className="w-4 h-4" />
            </button>

        </motion.div>
    );
};

export default Toast;
