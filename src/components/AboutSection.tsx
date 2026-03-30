import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

// İsimlendirilmiş dışa aktarım (Named Export) hatayı çözer
export const Hakkimizda = () => {
  // Animasyon varyantları
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.3 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.8, ease: "easeOut" }
    }
  };

  return (
    <section 
      id="hakkimizda" 
     className="py-16 bg-white font-corporate overflow-hidden" // Figtree fontu
    >
      <div className="container mx-auto px-6">
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="grid lg:grid-cols-12 gap-12 items-center"
        >
          
          {/* Sol Taraf: Başlık ve Marka Vurgusu */}
          <div className="lg:col-span-5 relative">
            <motion.div variants={itemVariants} className="relative z-10">
              <h2 className="text-sm font-bold tracking-[0.2em] uppercase mb-4 text-artorithm-purple-300">
                Hakkımızda
              </h2>
              <h3 className="text-4xl md:text-5xl font-medium text-artorithm-black leading-[1.1] mb-8">
                Geleceğin yaratıcı <br /> 
                bireylerini <br />
                <span className="italic font-semibold text-artorithm-purple-200">birlikte yetiştirelim</span>
              </h3>
            </motion.div>

            {/* Dekoratif Sarı Arka Plan */}
            <motion.div 
              animate={{ rotate: -15, scale: [1, 1.05, 1] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-12 -left-12 w-48 h-48 bg-artorithm-yellow-100/20 rounded-full blur-3xl -z-10"
            />
          </div>

          {/* Sağ Taraf: Metin İçeriği */}
          <div className="lg:col-span-7 space-y-6">
            <motion.div variants={itemVariants} className="space-y-6 text-lg text-artorithm-grey leading-relaxed">
              <p>
                <span className="font-semibold text-artorithm-black">Artorithm</span>, 
                çocukların güvenli ekran eşliğinde yaratıcı oyunlar oynamalarını sağlayan bir platformdur. 
                Amacımız, çocukların özgün oyunlarla büyümesini desteklemek ve teknolojiyi güvenli bir şekilde 
                deneyim etmelerini sağlamaktır. Velilere, öğretmenlere ve çocuklara katkı sunmayı hedefleyen 
                bu uygulama için her gün gelişmeye devam ediyoruz.
              </p>
              
              <p>
                Çocukların hayal gücünü besleyen interaktif içerikler, eğlenceli öğrenme deneyimleri ve 
                pedagojik açıdan desteklenmiş oyunlarla onların gelişim yolculuğuna eşlik ediyoruz. 
                Özel olarak geliştirilmiş modüllerle çocukların bilişsel, sosyal ve duygusal gelişimlerine 
                katkı sağlamayı amaçlıyoruz.
              </p>
            </motion.div>

            {/* Vurgulu Kutu - Mor 100 Tonu */}
            <motion.div 
              variants={itemVariants}
              className="p-8 bg-artorithm-purple-100/30 rounded-[2.5rem] border border-artorithm-purple-100 mt-8 shadow-sm"
            >
              <p className="text-artorithm-purple-300 font-medium ">
                "Artorithm, yalnızca pixellerden oluşan bir oyun alanı değil; aynı zamanda çocukların kendilerini 
                ifade edebilecekleri, keşifler yapabilecekleri ve güvenle büyüyebilecekleri bir öğrenme ekosistemidir."
              </p>
            </motion.div>

            <motion.p variants={itemVariants} className="text-lg text-artorithm-grey leading-relaxed">
              Çocukların merak duygusunu canlı tutan, öğrenmeyi oyunla birleştiren ve ailelerin gönül rahatlığıyla 
              tercih edebileceği bir ortam sunuyoruz. Artorithm, geleceğin yaratıcı bireylerini yetiştirmek için 
              teknolojiyi eğlenceli, güvenli ve öğretici bir araç haline getiriyor.
            </motion.p>
          </div>

        </motion.div>
      </div>
    </section>
  );
};