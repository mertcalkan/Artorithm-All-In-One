
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

export const FAQSection = () => {

  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      question: 'Artorithm\'i diğer eğitim platformlarından ayıran nedir?',
      answer: 'Artorithm, çocukları standart ekranların yapamayacağı bir şekilde dahil etmek için hareket takibi ve etkileşimli hikaye anlatımı kullanır.',
    },
    {
      question: 'Artorithm\'e nasıl erişebilirim?',
      answer: 'Platformumuza tablet, dizüstü bilgisayar veya masaüstü bilgisayarlardaki herhangi bir modern web tarayıcısı üzerinden erişebilirsiniz.',
    },
    {
      question: 'Çocukların verilerinin güvenliği nasıl sağlanıyor?',
      answer: 'Tüm içerikler için uçtan uca şifreleme ve pedagojik denetim ile gizliliğe öncelik veriyoruz.',
    },
  ];

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
   <section id="sss" className="py-16 bg-white font-corporate overflow-hidden">
      <div className="container mx-auto px-6">
        <div className="grid lg:grid-cols-12 gap-16 items-start">
          
          <div className="lg:col-span-5 relative pt-4 text-left">
            <motion.h2 
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="text-4xl md:text-5xl font-medium text-artorithm-black leading-[1.1] relative z-10"
            >
              Sıkça <span className="italic font-semibold text-artorithm-purple-300">sorulan</span> <br /> 
              sorular
            </motion.h2>

            {/* GÜNCELLEME: Şekiller artık mobilde gizli (hidden), sadece büyük ekranlarda (lg:flex) görünür */}
            <div className="relative mt-12 hidden lg:flex items-center gap-8">
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="w-24 h-24 bg-[#FFD25D]" 
                style={{ 
                  clipPath: "polygon(50% 0%, 57% 4%, 69% 5%, 75% 12%, 85% 15%, 88% 25%, 98% 31%, 94% 41%, 100% 50%, 94% 59%, 98% 69%, 88% 75%, 85% 85%, 75% 88%, 69% 95%, 57% 96%, 50% 100%, 43% 96%, 31% 95%, 25% 88%, 15% 85%, 12% 75%, 2% 69%, 6% 59%, 0% 50%, 6% 41%, 2% 31%, 12% 25%, 15% 15%, 25% 12%, 31% 5%, 43% 4%)" 
                }}
              />
              <div className="w-32 h-16 bg-[#DEC8FE] opacity-80"
                   style={{ clipPath: "polygon(10% 20%, 20% 10%, 30% 20%, 40% 10%, 50% 20%, 60% 10%, 70% 20%, 80% 10%, 90% 20%, 90% 80%, 10% 80%)" }} />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {faqs.map((faq, index) => (
              <div key={index} className="w-full">
                <button
                  onClick={() => toggleFAQ(index)}
                  // GÜNCELLEME: py-5 olan yükseklik py-3.5 olarak azaltıldı
                  className={cn(
                    "w-full text-left px-8 py-3.5 rounded-full border border-gray-200 bg-white transition-all duration-300 flex items-center justify-between hover:shadow-md group",
                    openIndex === index && "border-artorithm-purple-100 shadow-sm"
                  )}
                >
                  <span className="text-lg font-medium text-artorithm-black pr-4">
                    {faq.question}
                  </span>
                  
                  {/* Daire rengi ve ikon konumu korundu */}
                  <div className="w-10 h-10 rounded-full flex items-center justify-center transition-colors duration-300 flex-shrink-0 bg-[#DEC8FE]/40 text-artorithm-purple-300">
                    {openIndex === index ? <Minus size={18} /> : <Plus size={18} />}
                  </div>
                </button>

                <AnimatePresence>
                  {openIndex === index && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-10 py-5 text-artorithm-grey leading-relaxed text-lg text-left">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};