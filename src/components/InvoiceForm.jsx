import { Calendar, Hash, Clock, PoundSterling, Download, CheckCircle2, RotateCcw, Plus, Minus } from 'lucide-react';
import confetti from 'canvas-confetti';
import { motion as Motion } from 'framer-motion';

const NumberStepper = ({ value, onChange, step = 0.5, icon, label }) => {
    const StepperIcon = icon;

    const handleIncrement = () => {
        const current = parseFloat(value) || 0;
        onChange((current + step).toString());
    };

    const handleDecrement = () => {
        const current = parseFloat(value) || 0;
        if (current - step >= 0) {
            onChange((current - step).toString());
        }
    };

    return (
        <Motion.div
            className="input-group"
            variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}
        >
            <label className="input-label mb-2">{label}</label>
            <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-1.5 ring-1 ring-transparent focus-within:ring-indigo-500/50 transition-all">
                <Motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={handleDecrement}
                    className="w-10 h-10 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 active:bg-white/20 text-slate-300 transition-colors cursor-pointer touch-manipulation"
                >
                    <Minus className="w-4 h-4" />
                </Motion.button>

                <div className="flex-1 relative text-center">
                    <StepperIcon className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400 opacity-50" />
                    <input
                        type="number"
                        min="0"
                        inputMode="decimal"
                        step={step}
                        value={value || ''}
                        onChange={(e) => onChange(e.target.value)}
                        className="w-full bg-transparent border-none text-center text-xl font-bold text-white focus:ring-0 p-0 font-mono focus:outline-none"
                    />
                </div>

                <Motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={handleIncrement}
                    className="w-10 h-10 flex items-center justify-center rounded-lg bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white shadow-lg shadow-indigo-500/20 transition-all cursor-pointer touch-manipulation"
                >
                    <Plus className="w-4 h-4" />
                </Motion.button>
            </div>
        </Motion.div>
    );
};

export function InvoiceForm({ data, errorMessage, isSaving, onChange, onSave, onCancel, fileName }) {

    const handleSaveAndConfetti = async () => {
        const didSave = await onSave();
        if (!didSave) return;

        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            disableForReducedMotion: true
        });
    };

    // Date picker helper
    const openPicker = (e) => {
        try {
            e.target.showPicker();
        } catch {
            // Fallback for browsers not supporting showPicker.
        }
    };

    const container = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const item = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 }
    };

    return (
        <Motion.div
            className="glass-card flex flex-col relative pb-36 md:pb-8"
            variants={container}
            initial="hidden"
            animate="visible"
        >
            <div className="space-y-8">
                <Motion.div
                    variants={item}
                    className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-white/5"
                >
                    <div className="flex items-center gap-3 overflow-hidden">
                        <div className="p-2 rounded-xl bg-indigo-500/20 shrink-0">
                            <CheckCircle2 className="w-5 h-5 text-indigo-400" />
                        </div>
                        <span className="font-medium text-slate-200 truncate text-sm md:text-base">{fileName}</span>
                    </div>
                    <Motion.button
                        type="button"
                        whileHover={{ scale: 1.1, rotate: 180 }}
                        whileTap={{ scale: 0.9 }}
                        transition={{ duration: 0.3 }}
                        onClick={onCancel}
                        className="shrink-0 p-2 rounded-lg text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                        title="Change File"
                    >
                        <RotateCcw className="w-5 h-5" />
                    </Motion.button>
                </Motion.div>

                <Motion.div variants={item}>
                    <div className="section-label">Invoice Details</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="input-group">
                            <label className="input-label" htmlFor="invoice-number">Invoice Number</label>
                            <div className="relative">
                                <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 z-10" />
                                <Motion.input
                                    whileFocus={{ scale: 1.02, backgroundColor: 'rgba(255,255,255,0.08)' }}
                                    id="invoice-number"
                                    type="number"
                                    min="1"
                                    value={data.invoiceNumber || ''}
                                    onChange={(e) => onChange('invoiceNumber', e.target.value)}
                                    className="input-field !pl-12"
                                    placeholder="001"
                                />
                            </div>
                        </div>

                        <div className="input-group">
                            <label className="input-label" htmlFor="invoice-date">Invoice Date</label>
                            <div className="relative">
                                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 pointer-events-none z-10" />
                                <Motion.input
                                    whileFocus={{ scale: 1.02, backgroundColor: 'rgba(255,255,255,0.08)' }}
                                    id="invoice-date"
                                    type="date"
                                    value={data.invoiceDate || ''}
                                    onChange={(e) => onChange('invoiceDate', e.target.value)}
                                    onClick={openPicker}
                                    className="input-field !pl-12 appearance-none cursor-pointer"
                                />
                            </div>
                        </div>
                    </div>
                </Motion.div>

                <Motion.div variants={item}>
                    <div className="section-label">Time Period</div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="input-group">
                            <label className="input-label text-xs md:text-sm">Period Start</label>
                            <Motion.input
                                whileFocus={{ scale: 1.02, backgroundColor: 'rgba(255,255,255,0.08)' }}
                                id="period-start"
                                type="date"
                                value={data.periodStart || ''}
                                onChange={(e) => onChange('periodStart', e.target.value)}
                                onClick={openPicker}
                                className="input-field text-sm md:text-base appearance-none cursor-pointer text-center"
                            />
                        </div>
                        <div className="input-group">
                            <label className="input-label text-xs md:text-sm">Period End</label>
                            <Motion.input
                                whileFocus={{ scale: 1.02, backgroundColor: 'rgba(255,255,255,0.08)' }}
                                id="period-end"
                                type="date"
                                value={data.periodEnd || ''}
                                onChange={(e) => onChange('periodEnd', e.target.value)}
                                onClick={openPicker}
                                className="input-field text-sm md:text-base appearance-none cursor-pointer text-center"
                            />
                        </div>
                    </div>
                </Motion.div>

                <Motion.div variants={item}>
                    <div className="section-label">Work Log</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <NumberStepper
                            label="Hours Worked"
                            value={data.hours}
                            onChange={(val) => onChange('hours', val)}
                            step={0.5}
                            icon={Clock}
                        />
                        <NumberStepper
                            label="Hourly Rate (£)"
                            value={data.rate}
                            onChange={(val) => onChange('rate', val)}
                            step={1} // Maybe 1.0 increments for rate?
                            icon={PoundSterling}
                        />
                    </div>
                </Motion.div>

                <Motion.div
                    variants={item}
                    className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 rounded-2xl p-6 border border-indigo-500/20 text-center"
                    whileHover={{ scale: 1.02 }}
                >
                    <div className="text-xs font-bold text-indigo-300 uppercase tracking-widest mb-2">Earned</div>
                    <div className="text-5xl font-bold text-white tracking-tighter drop-shadow-lg">
                        £{(parseFloat(data.hours || 0) * parseFloat(data.rate || 0)).toFixed(2)}
                    </div>
                </Motion.div>

                {errorMessage ? (
                    <Motion.div
                        variants={item}
                        className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100"
                    >
                        {errorMessage}
                    </Motion.div>
                ) : null}

            </div>

            <Motion.div
                variants={item}
                className="sticky-action-bar absolute bottom-0 left-0 right-0 p-4 pt-12 bg-gradient-to-t from-[#050507] via-[#050507] to-transparent z-20 md:relative md:bg-none md:p-0 md:mt-8"
            >
                <Motion.button
                    type="button"
                    onClick={handleSaveAndConfetti}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.95 }}
                    disabled={isSaving}
                    className="btn btn-primary w-full py-4 text-lg shadow-xl shadow-indigo-500/20 transition-all disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <Download className="w-5 h-5" />
                    <span>{isSaving ? 'Saving...' : 'Save & Download'}</span>
                </Motion.button>
            </Motion.div>
        </Motion.div>
    );
}
