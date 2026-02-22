
import React from 'react';
import { Clock, Hash, Calendar } from 'lucide-react';
import { Estimate, EstimateUnit } from '../types';

interface EstimationFormProps {
    estimate?: Estimate;
    onChange: (estimate: Estimate) => void;
}

const EstimationForm: React.FC<EstimationFormProps> = ({ estimate, onChange }) => {
    const units = [
        { id: EstimateUnit.HOURS, icon: Clock, label: 'Horas' },
        { id: EstimateUnit.DAYS, icon: Calendar, label: 'Dias (8h)' },
        { id: EstimateUnit.STORY_POINTS, icon: Hash, label: 'Story Points' },
    ];

    const handleValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = parseFloat(e.target.value) || 0;
        const unit = estimate?.unit || EstimateUnit.HOURS;
        updateEstimate(value, unit);
    };

    const handleUnitChange = (unit: EstimateUnit) => {
        const value = estimate?.value || 0;
        updateEstimate(value, unit);
    };

    const updateEstimate = (value: number, unit: EstimateUnit) => {
        let normalized = value;
        if (unit === EstimateUnit.DAYS) normalized = value * 8;
        if (unit === EstimateUnit.STORY_POINTS) normalized = value * 4; // Simplified SP conversion

        onChange({
            value,
            unit,
            normalizedValueHours: normalized
        });
    };

    return (
        <div className="space-y-4">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">
                Estimativa de Esforço
            </label>

            <div className="flex gap-2">
                <input
                    type="number"
                    value={estimate?.value || ''}
                    onChange={handleValueChange}
                    placeholder="0"
                    className="w-24 px-4 py-3 bg-slate-900/50 border border-slate-700/50 rounded-xl text-white font-black outline-none focus:border-blue-500 transition-all"
                />

                <div className="flex bg-slate-900/50 p-1 rounded-xl border border-slate-700/50 gap-1 flex-1">
                    {units.map(({ id, icon: Icon, label }) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => handleUnitChange(id)}
                            className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${estimate?.unit === id
                                    ? 'bg-blue-600 text-white shadow-lg'
                                    : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
                                }`}
                        >
                            <Icon size={14} />
                            <span className="hidden sm:inline">{label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {estimate && estimate.value > 0 && (
                <p className="text-[9px] font-bold text-slate-500 italic">
                    Normalizado: ~{estimate.normalizedValueHours} horas de trabalho.
                </p>
            )}
        </div>
    );
};

export default EstimationForm;
