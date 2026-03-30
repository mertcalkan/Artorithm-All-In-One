import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { TypeAnimation } from "react-type-animation";
import { cn } from "@/lib/utils";

const BRAND_PURPLE = "#654bd1";
const BRAND_YELLOW = "#FFC107";

const BackgroundDecorations = () => {
  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none">
      {/* Sarı Şekiller - Kompozisyonun enerjisi korunuyor */}
      <div className="absolute top-[8%] right-[3%] opacity-20" style={{ color: BRAND_YELLOW }}>
        <svg width="80" height="25" viewBox="0 0 150 40" fill="none">
          <path d="M0 20 Q 37.5 0, 75 20 T 150 20" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
        </svg>
      </div>

      <motion.div 
        animate={{ scale: [0.8, 1.2, 0.8], opacity: [0.1, 0.3, 0.1] }}
        transition={{ duration: 4, repeat: Infinity }}
        className="absolute top-[12%] left-[45%] z-10 hidden lg:block" 
        style={{ color: BRAND_YELLOW }}
      >
        <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
        </svg>
      </motion.div>

      <div className="absolute bottom-[12%] left-[6%] opacity-20 rotate-45" style={{ color: BRAND_YELLOW }}>
        <svg width="50" height="15" viewBox="0 0 150 40" fill="none">
          <path d="M0 20 Q 37.5 0, 75 20 T 150 20" stroke="currentColor" strokeWidth="10" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
};

export const Hero = () => {

  const imageParticles = [
    { id: 1, size: "w-4 h-4", left: "-6%", top: "15%", delay: 0 },
    { id: 2, size: "w-3 h-3", right: "2%", top: "-4%", delay: 1.5 },
    { id: 3, size: "w-5 h-5", left: "10%", bottom: "-6%", delay: 0.8 },
    { id: 4, size: "w-2 h-2", right: "-4%", bottom: "25%", delay: 2.2 },
  ];

  const containerVariants = {
    visible: { transition: { staggerChildren: 0.5 } }
  };

  const letterContainerVariants = {
    visible: { transition: { staggerChildren: 0.03 } }
  };

  const charVariants = {
    hidden: { y: "110%", opacity: 0 },
    visible: { 
      y: 0, 
      opacity: 1,
      transition: { duration: 0.6, ease: [0.33, 1, 0.68, 1] } 
    }
  };

  const renderWavyText = (text: string) => (
    <motion.span variants={letterContainerVariants} className="inline-block">
      {text.split(" ").map((word, wordIndex) => (
        <span key={wordIndex} className="inline-block whitespace-nowrap mr-[0.3em]">
          {word.split("").map((char, charIndex) => (
            <span key={charIndex} className="overflow-hidden inline-block relative top-[0.1em]">
              <motion.span variants={charVariants} className="inline-block pb-[0.1em]">
                {char}
              </motion.span>
            </span>
          ))}
        </span>
      ))}
    </motion.span>
  );

  return (
    <section
      id="anasayfa"
      className="relative overflow-hidden bg-white font-corporate pt-16 pb-20 lg:min-h-[85vh] flex items-center z-0"
    >
      <BackgroundDecorations />

      <div className="container mx-auto px-6 relative z-20">
        <div className="grid lg:grid-cols-12 gap-16 items-center">
          
          <div className="lg:col-span-6 text-left space-y-8">
            <motion.h1 
              // MESAFE GÜNCELLEMESİ: 
              // Referans koddaki leading-[1.1] değeri tüm ekranlar için uygulandı
              className={cn(
                "text-4xl md:text-6xl lg:text-7xl font-medium text-black leading-[1.1] tracking-tight"
              )}
              initial="hidden"
              animate="visible"
              variants={containerVariants}
            >
              <div className="block">{renderWavyText("Çocuklar için")}</div>
              
              <div className="overflow-hidden"> 
                <motion.span 
                  variants={charVariants}
                  className="inline-block min-h-[1.1em] font-semibold italic relative" 
                  style={{ color: BRAND_PURPLE }}
                >
                  <TypeAnimation
                    sequence={['yaratıcı', 2000, 'bilişsel', 2000, 'etkileşimli', 2000, 'yardımcı', 2000]}
                    wrapper="span"
                    speed={50}
                    repeat={Infinity}
                    cursor={true}
                  />
                </motion.span>
              </div>

              <div className="block">{renderWavyText("öğrenme deneyimleri")}</div>
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.6, duration: 0.8 }}
              className="text-xl text-black/60 font-normal max-w-lg leading-relaxed"
            >
              Geleceğin dünyasını hareketle, sanatla ve teknolojiyle keşfedin.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.9 }}
              className="pt-2" 
            >
              <Link to={`/ucretsiz-dene`}>
                <Button 
                  className="rounded-full text-white hover:opacity-90 font-semibold px-12 h-14 text-xl transition-all shadow-lg active:scale-95 shadow-brandPurple/20"
                  style={{ backgroundColor: "#704fe6" }}
                >
                  Ücretsiz Dene
                </Button>
              </Link>
            </motion.div>
          </div>

          <div className="lg:col-span-6 flex justify-center lg:justify-end relative">
            <div className="relative w-full max-w-[550px] aspect-square flex items-center justify-center">
              
              {/* Mor Yıldız - Sadece masaüstünde korunuyor */}
              <motion.div 
                animate={{ rotate: 360, scale: [1, 1.2, 1], opacity: [0.2, 0.5, 0.2] }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                className="absolute top-[10%] left-[-10%] z-30 hidden lg:block" 
                style={{ color: BRAND_PURPLE }}
              >
                <svg width="45" height="45" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
                </svg>
              </motion.div>

              {/* Mor Parçacıklar */}
              {imageParticles.map((p) => (
                <motion.div
                  key={p.id}
                  className={`absolute ${p.size} rounded-full z-20`}
                  style={{ left: p.left, right: p.right, top: p.top, bottom: p.bottom, backgroundColor: BRAND_PURPLE }}
                  animate={{ scale: [0, 1.2, 0], opacity: [0, 0.4, 0] }}
                  transition={{ duration: 5, repeat: Infinity, delay: p.delay }}
                />
              ))}

              {/* Sarı Daire İçinde Yıldız */}
              <motion.div
                className="absolute z-20 rounded-full flex items-center justify-center"
                style={{ 
                  width: '60px', 
                  height: '60px', 
                  backgroundColor: BRAND_YELLOW, 
                  right: '5%', 
                  bottom: '10%',
                  boxShadow: `0 4px 12px ${BRAND_YELLOW}60`
                }}
                animate={{ scale: [1, 1.15, 1], rotate: [0, 15, 0], y: [0, -10, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              >
                <svg width="32" height="32" viewBox="0 0 24 24" fill={BRAND_PURPLE}>
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              </motion.div>

              {/* Arka Plan Blob */}
              <div className="absolute inset-0 z-0 transform scale-[1.2] opacity-10 pointer-events-none" style={{ color: BRAND_PURPLE }}>
                <svg viewBox="0 0 200 200" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                  <path fill="currentColor" d="M44.7,-76.4C58.9,-69.2,71.8,-57.1,80.3,-42.6C88.8,-28.1,92.9,-11.1,90.6,4.8C88.3,20.8,79.6,35.7,69.3,48.3C59,61,47.1,71.3,33.5,78.3C19.9,85.3,4.5,89,-11.3,88.3C-27.1,87.7,-43.3,82.7,-56.8,73.6C-70.3,64.5,-81.1,51.3,-87.9,36.4C-94.7,21.5,-97.5,4.9,-95.1,-10.7C-92.7,-26.3,-85.1,-41,-74.3,-52.4C-63.5,-63.8,-49.5,-71.9,-35.8,-79.3C-22.1,-86.7,-8.7,-93.3,2.9,-97.8C14.5,-102.3,29,-104.7,44.7,-76.4Z" transform="translate(100 100)" />
                </svg>
              </div>
              
              <motion.img
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                src="/assets/image.png"
                alt="Artorithm Çocuk Gelişim Deneyimi"
                className="w-full h-full object-contain relative z-10 drop-shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-[4rem]"
              />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};