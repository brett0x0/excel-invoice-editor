import { useCallback, useState } from 'react';
import { Upload } from 'lucide-react';
import { motion as Motion } from 'framer-motion';

export function FileUpload({ errorMessage, isProcessing, onFileUpload }) {
    const [isDragging, setIsDragging] = useState(false);

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        setIsDragging(false);
        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            onFileUpload(files[0]);
        }
    }, [onFileUpload]);

    const handleDragOver = useCallback((e) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleChange = useCallback((e) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            onFileUpload(files[0]);
        }
    }, [onFileUpload]);

    return (
        <Motion.div
            className="upload-zone group relative overflow-hidden"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            animate={isDragging ? { scale: 1.05, borderColor: 'rgba(99, 102, 241, 0.5)', backgroundColor: 'rgba(99, 102, 241, 0.1)' } : { scale: 1, borderColor: 'rgba(255, 255, 255, 0.1)', backgroundColor: 'transparent' }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
        >
            <input
                type="file"
                accept=".xlsx"
                className="hidden"
                id="file-upload"
                onChange={handleChange}
                disabled={isProcessing}
            />
            <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center w-full h-full relative z-10"
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
            >
                <Motion.div
                    className="p-6 rounded-full bg-white/5 mb-6 group-hover:bg-indigo-500/20 transition-colors"
                    animate={isDragging ? { scale: 1.2, rotate: 180 } : { scale: 1, rotate: 0 }}
                >
                    <Upload className="w-10 h-10 text-slate-400" />
                </Motion.div>
                <h3 className="text-xl font-semibold mb-2 text-white text-center px-4">Drop your wage slip here</h3>
                <p className="text-slate-500 text-center px-4">{isProcessing ? 'Opening workbook...' : 'Tap to choose your slip file'}</p>
                {errorMessage ? (
                    <p className="mt-4 mx-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 text-center">
                        {errorMessage}
                    </p>
                ) : null}
            </label>

            {isDragging && (
                <Motion.div
                    layoutId="drag-pulse"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-indigo-500/10 z-0"
                />
            )}
        </Motion.div>
    );
}
