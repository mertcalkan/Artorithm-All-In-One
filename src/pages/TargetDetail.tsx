import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { targetsData } from "@/data/targets";
import { modulesData } from "@/data/modules";
import { cn } from "@/lib/utils";
import { ScrollToTop } from "@/components/ScrollToTop";

const BRAND_PURPLE = "#654bd1";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.2, delayChildren: 0.1 }
  }
};

const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: [0.33, 1, 0.68, 1] }
  }
};

const charVariants = {
  hidden: { y: "110%", opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { duration: 0.6, ease: [0.33, 1, 0.68, 1] }
  }
};

export const TargetDetail = () => {
  const { slug } = useParams();
  const target = targetsData.find((t) => t.slug === slug);
  const suitableModules = modulesData.filter((mod) =>
    target?.suitableModuleIds.includes(mod.id)
  );

  if (!target) return null;

  const renderWavyText = (text: string) => (
    <motion.span
      variants={{ visible: { transition: { staggerChildren: 0.03 } } }}
      className="inline-block"
    >
      {text.split(" ").map((word, wordIndex) => (
        <span
          key={wordIndex}
          className="inline-block whitespace-nowrap mr-[0.3em]"
        >
          {word.split("").map((char, charIndex) => (
            <span
              key={charIndex}
              className="overflow-hidden inline-block relative top-[0.1em]"
            >
              <motion.span
                variants={charVariants}
                className="inline-block pb-[0.1em]"
              >
                {char}
              </motion.span>
            </span>
          ))}
        </span>
      ))}
    </motion.span>
  );

  return (
    <div className="min-h-screen bg-white font-corporate overflow-hidden">
      <ScrollToTop />
      <Navbar />

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-white pt-16 pb-20 lg:min-h-[80vh] flex items-center z-0">
          <motion.div
            className="container mx-auto px-6 relative z-20"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <div className="grid lg:grid-cols-12 gap-16 items-center">
              {/* Left Column */}
              <div className="lg:col-span-6 text-left space-y-10">
                <motion.h1 className="text-4xl md:text-6xl lg:text-7xl font-medium text-black leading-none tracking-tight">
                  <div className="block">{renderWavyText(target.title)}</div>

                  {target.suffix && (
                    <div
                      className="block lowercase font-semibold mt-[-0.1em]"
                      style={{ color: BRAND_PURPLE, fontSize: "0.85em" }}
                    >
                      {renderWavyText(target.suffix)}
                    </div>
                  )}
                </motion.h1>

                <motion.div variants={fadeInUp} className="space-y-10">
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold tracking-widest text-artorithm-purple-300 uppercase">
                      HEDEFİMİZ
                    </h3>
                    <div className="text-lg text-black/70 leading-relaxed max-w-xl">
                      <p>{target.goal}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-sm font-bold tracking-widest text-artorithm-purple-300 uppercase">
                      DEĞERİMİZ
                    </h3>
                    <div className="text-lg text-black/70 leading-relaxed max-w-xl">
                      <p>{target.valueDescription}</p>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Right Column */}
              <div className="lg:col-span-6 flex justify-center lg:justify-end relative">
                <div className="relative w-full max-w-[500px] aspect-square flex items-center justify-center">
                  <div
                    className="absolute inset-0 z-0 transform scale-[1.2] opacity-10 pointer-events-none"
                    style={{ color: BRAND_PURPLE }}
                  >
                    <svg
                      viewBox="0 0 200 200"
                      className="w-full h-full"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        fill="currentColor"
                        d="M39.7,-66.1C52.3,-58.5,63.9,-48.2,72.1,-35.5C80.3,-22.8,85.1,-7.6,83.9,7.3C82.7,22.1,75.5,36.7,65.3,48.1C55.1,59.5,41.8,67.8,27.6,73.7C13.3,79.6,-1.9,83.1,-16.6,80.3C-31.3,77.5,-45.5,68.3,-57.3,56.6C-69.1,44.9,-78.5,30.6,-82.7,15.2C-86.9,-0.2,-85.9,-16.8,-78.4,-30.7C-70.9,-44.6,-56.8,-55.8,-42.8,-62.8C-28.8,-69.8,-14.4,-72.6,-0.3,-72.1C13.8,-71.6,27.1,-73.8,39.7,-66.1Z"
                        transform="translate(100 100)"
                      />
                    </svg>
                  </div>

                  <motion.img
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.8, delay: 0.3 }}
                    src={target.image}
                    alt={target.title}
                    className="w-full h-full object-contain relative z-10 drop-shadow-2xl rounded-[4rem]"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Modules Section */}
        <section className="py-20 bg-white">
          <div className="container mx-auto px-6">
            <h2 className="text-3xl md:text-4xl font-medium text-artorithm-black mb-12">
              Hangi{" "}
              <span className="italic font-semibold text-artorithm-purple-300">
                modüller uygundur?
              </span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {suitableModules.map((mod, index) => (
                <motion.div
                  key={mod.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className={cn(
                    "flex flex-col h-[440px] bg-[#f5f5f5] rounded-[2rem] overflow-hidden border border-gray-200/50 shadow-sm hover:shadow-md transition-all duration-300 group"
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
                        to={mod.status === "soon" ? "#" : `/modul/${mod.id}`}
                        className={cn(
                          "flex items-center gap-2 font-bold text-sm md:text-base transition-colors",
                          mod.status === "soon"
                            ? "text-gray-300 cursor-not-allowed"
                            : "text-artorithm-purple-300 hover:text-artorithm-purple-200"
                        )}
                      >
                        {mod.status === "soon" ? "Hazırlanıyor" : "İncele"}
                        <div
                          className={cn(
                            "p-1.5 rounded-full",
                            mod.status === "soon"
                              ? "bg-gray-100 text-gray-400"
                              : "bg-artorithm-purple-300 text-white"
                          )}
                        >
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
      </main>

      <ContactSection />
    </div>
  );
};