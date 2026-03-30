import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export const InteractiveFeatures = () => {
  // Kart verileri ve renkleri birebir korunuyor
  const features = [
    {
      title: "Hareketli Oyunlar",
      description:
        "El ve vücut kontrolüyle oynanan oyunlar çocukların çok hoşuna gidiyor; aynı zamanda el-göz koordinasyonunu ve motor becerilerini destekliyor!",
      bgColor: "bg-[#DEC8FE]", // Purple 100
      textColor: "text-artorithm-black",
      iconBg: "bg-white/90",
      decor: "spiral",
    },
    {
      title: "Yaratıcı Modüller",
      description:
        "Sanat, yabancı dil ve farklı alanlardaki oyunlarla çocukların gelişimini destekliyor, hayal gücünü ve öğrenme isteğini güçlendiriyoruz!",
      bgColor: "bg-[#704FE6]", // Purple 300
      textColor: "text-white",
      iconBg: "bg-white/20",
      decor: "wave",
    },
    {
      title: "Oyunla Öğren",
      description:
        "Çocukların oyun oynarken yeni bilgiler edinmesini ve güvenle keşfetmesini sağlayan eğlenceli bir öğrenme ekosistemi sunuyoruz!",
      bgColor: "bg-[#FFD25D]", // Yellow 100
      textColor: "text-artorithm-black",
      iconBg: "bg-white/90",
      decor: "dots",
    },
  ];

  return (
   <section className="py-16 bg-white font-corporate overflow-hidden">
      <div className="container mx-auto px-6">
        {/* Başlık ve Türkçe Etiketler */}
        <div className="flex flex-col md:flex-row justify-between items-start mb-16 relative">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-4xl md:text-5xl font-medium text-artorithm-black leading-[1.1]">
              <span className="italic font-semibold text-artorithm-purple-300">
                Etkileşimli
              </span>{" "}
              <br />
              özelliklerimiz
            </h2>
          </motion.div>

          <div className="hidden md:flex relative w-64 h-32 mt-4">
            <motion.div
              animate={{ y: [0, -8, 0], rotate: -15 }}
              transition={{ duration: 4, repeat: Infinity }}
              className="absolute top-0 right-24 bg-artorithm-purple-100 text-artorithm-purple-300 px-6 py-2 rounded-full text-sm font-bold shadow-sm"
            >
              #eğlenceli
            </motion.div>
            <motion.div
              animate={{ y: [0, 8, 0], rotate: 10 }}
              transition={{ duration: 5, repeat: Infinity, delay: 1 }}
              className="absolute top-10 right-0 bg-artorithm-yellow-100 text-black px-6 py-2 rounded-full text-sm font-normal shadow-sm"
            >
              #keyifli
            </motion.div>
            <motion.div
              animate={{ x: [0, -5, 0], rotate: -5 }}
              transition={{ duration: 6, repeat: Infinity, delay: 0.5 }}
              className="absolute bottom-2 right-16 bg-artorithm-purple-300 text-white px-6 py-2 rounded-full text-sm font-bold shadow-sm"
            >
              #mutlu
            </motion.div>
          </div>
        </div>

        {/* Kartlar */}
        <div className="grid md:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.2 }}
              className={cn(
                "relative p-8 rounded-[3.5rem] h-[400px] flex flex-col justify-end overflow-hidden group shadow-lg",
                feature.bgColor,
              )}
            >
              {/* 16 Köşeli Yumuşatılmış Yıldız */}
              <div className="absolute top-8 left-8 z-20">
                <div
                  className={cn(
                    "w-16 h-16 flex items-center justify-center relative",
                    feature.iconBg,
                  )}
                  style={{
                    clipPath:
                      "polygon(50% 0%, 57% 4%, 69% 5%, 75% 12%, 85% 15%, 88% 25%, 98% 31%, 94% 41%, 100% 50%, 94% 59%, 98% 69%, 88% 75%, 85% 85%, 75% 88%, 69% 95%, 57% 96%, 50% 100%, 43% 96%, 31% 95%, 25% 88%, 15% 85%, 12% 75%, 2% 69%, 6% 59%, 0% 50%, 6% 41%, 2% 31%, 12% 25%, 15% 15%, 25% 12%, 31% 5%, 43% 4%)",
                  }}
                ></div>
              </div>

              {/* Arka Plan Şekilleri */}
              {feature.decor === "spiral" && (
                <div className="absolute top-4 -right-12 opacity-60">
                  <svg width="200" height="200" viewBox="0 0 100 100">
                    {[45, 35, 25, 15].map((r, i) => (
                      <circle
                        key={i}
                        cx="50"
                        cy="50"
                        r={r}
                        stroke="#704FE6" // Marka Moru (Purple 300)
                        strokeWidth="2.5"
                        fill="none"
                        // GÜNCELLEME: Opacity dinamikliği kaldırıldı, tek renk sağlandı.
                      />
                    ))}
                  </svg>
                </div>
              )}

              {feature.decor === "wave" && (
                <div className="absolute top-8 -right-8 opacity-40 rotate-[15deg]">
                  <svg
                    width="150"
                    height="150"
                    viewBox="0 0 100 100"
                    fill="white"
                  >
                    <path d="M10,20 L20,10 L30,20 L40,10 L50,20 L60,10 L70,20 L80,10 L90,20 L90,80 L10,80 Z" />
                  </svg>
                </div>
              )}

              {feature.decor === "dots" && (
                <div className="absolute top-10 right-8 opacity-50">
                  <div className="grid grid-cols-6 gap-2">
                    {[...Array(36)].map((_, i) => (
                      <div
                        key={i}
                        className="w-1.5 h-1.5 rounded-full bg-white"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* İçerik Yazıları */}
              <div className={cn("relative z-10 space-y-3", feature.textColor)}>
                <h4 className="text-3xl font-semibold leading-tight tracking-tight">
                  {feature.title.split(" ")[0]} <br />
                  <span className="italic font-medium opacity-90">
                    {feature.title.split(" ")[1]}
                  </span>
                </h4>
                <p className="text-base opacity-80 max-w-[240px] font-medium leading-snug">
                  {feature.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};