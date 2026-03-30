import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { ArrowUpRight, Crown } from "lucide-react"; // Crown ikonu premium için
import { cn } from "@/lib/utils";
import { guidesData } from "@/data/guides";

const GuidePage = () => {
  return (
    <div className="min-h-screen bg-white font-corporate">
      <Navbar />
      <main className="py-20">
        <div className="container mx-auto px-6">
          <h1 className="text-4xl md:text-5xl font-medium mb-12">
            Kullanım <span className="italic font-semibold text-artorithm-purple-300">Rehberi</span>
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {guidesData.map((guide, index) => (
              <motion.div key={guide.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}>
                <Link to={`/rehber/${guide.id}`} className="flex flex-col h-[440px] bg-[#f5f5f5] rounded-[2rem] overflow-hidden border border-gray-200/50 shadow-sm hover:shadow-md transition-all group">
                  <div className="relative h-48 overflow-hidden">
                    <img src={guide.image} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                    <div className={cn("absolute inset-0 opacity-10", guide.accent)} />
                    {/* Premium Rozeti */}
                    {guide.isPremium && (
                      <div className="absolute top-4 right-4 bg-artorithm-yellow-100 text-artorithm-black text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-artorithm-yellow-200">
                        <Crown size={10} /> PREMIUM
                      </div>
                    )}
                  </div>
                  <div className="p-8 flex flex-col flex-1 justify-between">
                    <div className="space-y-3">
                      <h3 className="text-xl md:text-2xl font-semibold text-artorithm-black">{guide.title}</h3>
                      <p className="text-sm text-artorithm-grey line-clamp-2">{guide.description}</p>
                    </div>
                    <div className="pt-4 flex items-center gap-2 font-bold text-artorithm-purple-300">
                      Rehberi Oku <div className="p-1.5 rounded-full bg-artorithm-purple-300 text-white"><ArrowUpRight size={14} /></div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </main>
      <ContactSection />
    </div>
  );
};

export default GuidePage;