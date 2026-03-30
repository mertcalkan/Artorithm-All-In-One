import { motion } from "framer-motion";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

export const FakeLoader = () => {
  // Merkezi tema sınıflarını çağırıyoruz
  const { themeClasses } = useTheme();

  const syncTransition = {
    duration: 1.1,
    repeat: Infinity,
    ease: [0.76, 0, 0.24, 1], 
    delay: 0,
    repeatDelay: 0.2
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      // bg-white silindi, merkezi sayfa teması eklendi
      className={cn("fixed inset-0 z-[100] flex items-center justify-center transition-colors duration-500", themeClasses.page)}
    >
      <div className="grid grid-cols-2 gap-6 p-4">
        <motion.div animate={{ y: [0, -20, 0], rotate: [0, 180, 0] }} transition={syncTransition} className="w-16 h-16 bg-artorithm-yellow-100 shadow-sm" style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
        <motion.div animate={{ y: [0, -20, 0], rotate: [0, 90, 0] }} transition={syncTransition} className="w-16 h-16 rounded-tl-full bg-artorithm-yellow-200 shadow-sm origin-bottom-right" />
        <motion.div animate={{ y: [0, -20, 0], rotate: [0, -90, 0] }} transition={syncTransition} className="w-16 h-16 bg-artorithm-purple-300 rounded-[12px] shadow-sm" />
        <motion.div animate={{ y: [0, -20, 0], rotate: [0, 360], scale: [1, 1.08, 1] }} transition={syncTransition} className="w-16 h-16 rounded-full bg-artorithm-purple-300 shadow-sm" />
      </div>
    </motion.div>
  );
};