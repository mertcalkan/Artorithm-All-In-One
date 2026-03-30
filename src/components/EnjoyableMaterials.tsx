import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

export const EnjoyableMaterials = () => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1, 
      transition: { staggerChildren: 0.3 } 
    }
  };

  const textVariants = {
    hidden: { opacity: 0, x: -30 },
    visible: { 
      opacity: 1, 
      x: 0, 
      transition: { duration: 0.8, ease: "easeOut" } 
    }
  };

  const pillVariants = {
    hidden: { opacity: 0, x: 50 },
    visible: (i: number) => ({
      opacity: 1,
      x: 0,
      transition: { delay: i * 0.2, duration: 0.8, ease: "easeOut" }
    })
  };

  return (
    // Eski hali: <section className="py-24 bg-white ...">
<section className="py-16 bg-white font-corporate overflow-hidden">
      <div className="container mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          
          {/* Sol Taraf: Metin İçeriği */}
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="space-y-8"
          >
            <motion.h2 
              variants={textVariants}
              className="text-4xl md:text-5xl font-medium text-artorithm-black leading-[1.1] tracking-tight"
            >
              Sunulan öğrenme <br /> 
              materyalleri çocuklar için <br />
              <span className="relative inline-block">
                <span className="italic font-semibold text-artorithm-purple-300 relative z-10">eğlencelidir</span>
                
                {/* El çizimi dalgalı alt çizgi */}
                <svg 
                  className="absolute left-0 -bottom-3 w-full h-6 text-artorithm-yellow-200 pointer-events-none z-0" 
                  viewBox="0 0 200 20" 
                  fill="none" 
                  preserveAspectRatio="none"
                >
                  <path 
                    d="M2 10 Q 30 18, 60 10 T 120 10 T 180 10" 
                    stroke="currentColor" 
                    strokeWidth="5" 
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </motion.h2>

            <motion.p 
              variants={textVariants}
              className="text-xl text-artorithm-grey max-w-lg leading-relaxed"
            >
              Merak etmeyin! Çocuklarınız, anlaşılması kolay ve eğlenceli materyallerimizle öğrenirken keyifli vakit geçirecekler.
            </motion.p>

            <motion.div variants={textVariants}>
              <Link to="/daha-fazla-bilgi">
                <button className="group flex items-center gap-3 px-8 py-4 rounded-full border-2 border-artorithm-purple-200 text-artorithm-purple-300 font-semibold hover:bg-artorithm-purple-300 hover:text-white transition-all duration-300">
                  Daha fazla bilgi
                  <div className="bg-artorithm-purple-300 text-white p-1 rounded-full group-hover:bg-white group-hover:text-artorithm-purple-300 transition-colors">
                    <ArrowUpRight size={20} />
                  </div>
                </button>
              </Link>
            </motion.div>
          </motion.div>

          {/* Sağ Taraf: Pill Yapıları ve Görseller */}
          <div className="relative space-y-6 flex flex-col items-center lg:items-end">
            
            {/* 1. Pill */}
            <motion.div 
              custom={0} variants={pillVariants}
              className="relative w-full max-w-[400px] h-32 bg-[#DEC8FE] rounded-full flex items-center px-12"
            >
              <img src="/assets/happyKid.png" alt="Gülen çocuk" className="absolute -top-8 left-12 h-40 object-contain z-10" />
              <div className="absolute -top-4 -right-4 w-20 h-20 bg-artorithm-yellow-100" 
                   style={{ clipPath: "polygon(50% 0%, 57% 4%, 69% 5%, 75% 12%, 85% 15%, 88% 25%, 98% 31%, 94% 41%, 100% 50%, 94% 59%, 98% 69%, 88% 75%, 85% 85%, 75% 88%, 69% 95%, 57% 96%, 50% 100%, 43% 96%, 31% 95%, 25% 88%, 15% 85%, 12% 75%, 2% 69%, 6% 59%, 0% 50%, 6% 41%, 2% 31%, 12% 25%, 15% 15%, 25% 12%, 31% 5%, 43% 4%)" }} />
            </motion.div>

            {/* 2. Pill - GÜNCELLEME: İçindeki dekoratif wave şekli kaldırıldı */}
            <motion.div 
              custom={1} variants={pillVariants}
              className="relative w-full max-w-[450px] h-32 bg-[#704FE6] rounded-full flex items-center justify-end px-12"
            >
              <img src="/assets/child-discovering1.png" alt="Öğrenen çocuk" className="h-44 object-contain mb-8 z-10" />
            </motion.div>

            {/* 3. Pill */}
            <motion.div 
              custom={2} variants={pillVariants}
              className="relative w-full max-w-[420px] h-32 bg-[#FFD25D] rounded-full flex items-center px-16"
            >
              <img src="/assets/homework.png" alt="Keşfeden çocuk" className="absolute -top-12 left-12 h-44 object-contain z-10" />
              <div className="absolute -bottom-6 -right-2 opacity-80 text-artorithm-purple-300">
                <svg width="120" height="120" viewBox="0 0 100 100">
                  {/* Halkalar tek renk olarak korunuyor */}
                  {[40, 30, 20, 10].map((r, i) => (
                    <circle 
                      key={i} 
                      cx="50" 
                      cy="50" 
                      r={r} 
                      stroke="currentColor" 
                      strokeWidth="2" 
                      fill="none" 
                    />
                  ))}
                </svg>
              </div>
            </motion.div>

          </div>
        </div>
      </div>
    </section>
  );
};