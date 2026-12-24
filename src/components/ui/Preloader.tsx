import { motion, AnimatePresence } from 'framer-motion';

interface PreloaderProps {
  visible: boolean;
  progress: number;
  herName: string;
}

export function Preloader({ visible, progress, herName }: PreloaderProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F7F4EF] px-6 text-center text-[#181615]"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-[#6D2932] mb-3">
            {herName && herName !== 'My Love' ? `Personal Edition — ${herName}` : 'Personal Edition'}
          </p>
          <p className="font-serif text-2xl sm:text-3xl font-normal text-[#181615] mb-6">
            Curating the archive
          </p>

          <div className="h-[1px] w-48 overflow-hidden bg-[#181615]/15">
            <motion.div
              className="h-full bg-[#181615]"
              initial={{ width: '0%' }}
              animate={{ width: `${Math.min(100, Math.round(progress))}%` }}
              transition={{ duration: 0.2 }}
            />
          </div>
          <span className="mt-3 text-[10px] tracking-[0.26em] text-[#6E6761]">
            {Math.min(100, Math.round(progress))}%
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
