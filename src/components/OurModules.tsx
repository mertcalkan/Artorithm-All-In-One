import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { modulesData } from "@/data/modules"; // Harici veri

export const Modullerimiz = () => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const container = scrollRef.current;
      const firstCard = container.children[0] as HTMLElement;
      const cardWidth = firstCard.offsetWidth;
      const gap = 32;
      const scrollStep = cardWidth + gap;
      
      const currentIndex = Math.round(container.scrollLeft / scrollStep);
      const targetIndex = direction === "left" ? currentIndex - 1 : currentIndex + 1;
      
      container.scrollTo({
        left: targetIndex * scrollStep,
        behavior: "smooth"
      });
    }
  };

  return (
   <section className="py-16 bg-white font-corporate overflow-hidden" id="modullerimiz" >
      <div className="container mx-auto px-6">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
          <div className="space-y-4 text-left">
            <h2 className="text-4xl md:text-5xl font-medium text-artorithm-black leading-[1.1] tracking-tight">
              Öğrenme <br />
              <span className="italic font-semibold text-artorithm-purple-300">modüllerimiz</span>
            </h2>
          </div>

          <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end">
            <Link 
              to="/moduller" 
              className="group flex items-center gap-2 text-artorithm-grey font-semibold hover:text-artorithm-purple-300 transition-colors"
            >
              Tümünü gör
              <div className="bg-artorithm-purple-300 text-white p-2 rounded-full group-hover:bg-artorithm-purple-200 transition-all">
                <ArrowUpRight size={18} />
              </div>
            </Link>
            
            <div className="flex gap-2">
              <button onClick={() => scroll("left")} className="p-3 rounded-full border border-gray-200 bg-white hover:bg-gray-50 transition-colors shadow-sm">
                <ChevronLeft size={24} className="text-gray-600" />
              </button>
              <button onClick={() => scroll("right")} className="p-3 rounded-full border border-gray-200 bg-white hover:bg-gray-50 transition-colors shadow-sm">
                <ChevronRight size={24} className="text-gray-600" />
              </button>
            </div>
          </div>
        </div>

        <div 
          ref={scrollRef}
          className="flex gap-8 overflow-x-auto no-scrollbar pb-8 snap-x snap-mandatory scroll-smooth"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {/* Veri dosyasından çekilen modüller döngüsü */}
          {modulesData.map((mod, index) => (
            <motion.div
              key={mod.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className={cn(
                "snap-start flex flex-col h-[440px] bg-[#f5f5f5] rounded-[2rem] overflow-hidden border border-gray-200/50 shadow-sm hover:shadow-md transition-all duration-300 group",
                "min-w-full md:min-w-[calc(50%-16px)] lg:min-w-[calc(33.333%-22px)] xl:min-w-[calc(25%-24px)]"
              )}
            >
              <div className="relative h-48 overflow-hidden">
                <img 
                  src={mod.image} 
                  alt={mod.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className={cn("absolute inset-0 opacity-10", mod.accent)} />
                {mod.status === "soon" && (
                  <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm text-gray-500 text-[10px] font-bold px-3 py-1 rounded-full z-10 border border-gray-100">
                    YAKINDA
                  </div>
                )}
              </div>

              <div className="p-8 flex flex-col flex-1 justify-between">
                <div className="space-y-3">
                  <h3 className="text-xl md:text-2xl font-semibold text-artorithm-black leading-tight">
                    {mod.title}
                  </h3>
                  <p className="text-sm md:text-base text-artorithm-grey leading-relaxed line-clamp-2">
                    {mod.shortDescription}
                  </p>
                </div>
                
                <div className="pt-4">
                  <Link 
                    // Dinamik rota yönlendirmesi
                    to={mod.status === "soon" ? "#" : `/modul/${mod.id}`}
                    className={cn(
                      "flex items-center gap-2 font-bold text-sm md:text-base transition-colors",
                      mod.status === "soon" ? "text-gray-300 cursor-not-allowed" : "text-artorithm-purple-300 hover:text-artorithm-purple-200"
                    )}
                  >
                    {mod.status === "soon" ? "Hazırlanıyor" : "İncele"}
                    <div className={cn(
                      "p-1.5 rounded-full",
                      mod.status === "soon" ? "bg-gray-100 text-gray-400" : "bg-artorithm-purple-300 text-white"
                    )}>
                      <ArrowUpRight size={14} />
                    </div>
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
};