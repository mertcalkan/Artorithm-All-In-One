import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ContactSection } from "@/components/ContactSection";
import { guidesData } from "@/data/guides";

const GuideDetailPage = () => {
  const { id } = useParams();
  const guide = guidesData.find((g) => g.id === id);

  if (!guide) return <div className="p-20 text-center">Rehber bulunamadı.</div>;

  return (
    <div className="min-h-screen bg-white font-corporate">
      <Navbar />
      <main className="py-20">
        <div className="container mx-auto px-6 max-w-4xl">
          <Link to="/rehber" className="inline-flex items-center gap-2 text-artorithm-grey hover:text-artorithm-purple-300 mb-12 font-semibold">
            <ArrowLeft size={20} /> Rehberlere Dön
          </Link>

          {/* BAŞLIK BOYUTU: Küçültüldü (text-4xl md:text-6xl -> text-3xl md:text-5xl) */}
          <h1 className="text-3xl md:text-5xl font-bold text-artorithm-black mb-10 leading-tight">
            {guide.title}
          </h1>
          
          {/* ESNEK İÇERİK YAPISI: Paragraf ve Resimleri sıralı basar */}
          <div className="space-y-12">
            {guide.content.map((item, index) => (
              <div key={index}>
                {item.type === "paragraph" ? (
                  /* METİN BOYUTU: Küçültüldü (text-xl md:text-2xl -> text-lg md:text-xl) */
                  <p className="text-lg md:text-xl text-artorithm-grey leading-relaxed">
                    {item.text}
                  </p>
                ) : (
                  <div className="my-12">
                    <img 
                      src={item.src} 
                      alt={item.alt} 
                      className="w-full rounded-[3rem] shadow-2xl border border-gray-100 object-cover max-h-[600px]" 
                    />
                    {item.alt && <span className="text-sm text-gray-400 mt-4 block text-center italic">{item.alt}</span>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>
      <ContactSection />
    </div>
  );
};

export default GuideDetailPage;