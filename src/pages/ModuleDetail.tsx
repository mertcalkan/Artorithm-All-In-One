import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Play, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { modulesData } from "@/data/modules"; // Veriyi içe aktar
import { cn } from "@/lib/utils";
import { useEffect } from "react";

export const ModuleDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  // URL'deki ID ile eşleşen modülü bul
  const module = modulesData.find((m) => m.id === id);

  // Eğer modül bulunamazsa ana sayfaya veya 404'e yönlendir
  useEffect(() => {
    if (!module) {
      navigate("/");
    }
  }, [module, navigate]);

  if (!module) return null;

  return (
    <div className="min-h-screen bg-white font-corporate">
      <Navbar language="tr" />

      <main className="py-16">
        <div className="container mx-auto px-6">
          
 <Link 
  to="/#modullerimiz" 
  className="inline-flex items-center gap-2 text-artorithm-grey hover:text-artorithm-purple-300 transition-colors mb-12 font-semibold"
>
  <ArrowLeft size={20} />
  Modüllere Dön
</Link>

          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Resim Alanı */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative"
            >
              <div className={cn(
                "relative w-full aspect-[4/3] rounded-[4rem] overflow-hidden shadow-2xl z-10 border border-gray-100",
                module.accent
              )}>
                <img 
                  src={module.image} 
                  alt={module.title}
                  className="w-full h-full object-cover mix-blend-multiply opacity-80"
                />
                <button className="absolute inset-0 m-auto w-20 h-20 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center text-artorithm-purple-300 hover:scale-110 transition-transform shadow-xl">
                  <Play size={32} fill="currentColor" />
                </button>
              </div>
              
              <div 
                className="absolute -top-8 -left-8 w-24 h-24 bg-artorithm-yellow-200 -z-0 opacity-50"
                style={{ clipPath: "polygon(50% 0%, 57% 4%, 69% 5%, 75% 12%, 85% 15%, 88% 25%, 98% 31%, 94% 41%, 100% 50%, 94% 59%, 98% 69%, 88% 75%, 85% 85%, 75% 88%, 69% 95%, 57% 96%, 50% 100%, 43% 96%, 31% 95%, 25% 88%, 15% 85%, 12% 75%, 2% 69%, 6% 59%, 0% 50%, 6% 41%, 2% 31%, 12% 25%, 15% 15%, 25% 12%, 31% 5%, 43% 4%)" }}
              />
            </motion.div>

            {/* İçerik Alanı */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <div className="space-y-4">
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-medium text-artorithm-black leading-[1.1]">
                  {module.title.split(" ")[0]} <br />
                  <span className="italic font-semibold text-artorithm-purple-300">
                    {module.title.split(" ").slice(1).join(" ")}
                  </span>
                </h1>
                <p className="text-xl text-artorithm-grey leading-relaxed">
                  {module.fullDescription}
                </p>
              </div>

              <div className="grid gap-4">
                {module.features.map((feature, idx) => (
                  <div key={idx} className="flex items-center gap-4 text-lg font-semibold text-artorithm-black">
                    <div className="bg-artorithm-purple-100 p-2 rounded-xl text-artorithm-purple-300">
                      <CheckCircle2 size={24} />
                    </div>
                    {feature}
                  </div>
                ))}
              </div>

              <div className="pt-6">
                <button className="px-12 py-5 bg-artorithm-purple-300 text-white rounded-full text-xl font-bold shadow-lg hover:bg-artorithm-purple-200 transition-all active:scale-95">
                  Hemen Başla
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </main>

      <ContactSection />
    </div>
  );
};