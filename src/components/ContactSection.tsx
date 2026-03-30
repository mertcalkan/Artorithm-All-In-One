import { useLocation } from "react-router-dom"; // Navigasyon kontrolü için eklendi
import { Instagram, Mail } from "lucide-react";

export const ContactSection = () => {
  const { pathname } = useLocation(); // Mevcut sayfa yolunu alıyoruz

  // Navigasyon Mantığı: Navbar ile birebir aynı davranış
  const getNavPath = (path: string) => {
    // İletişim her zaman mevcut sayfada kaydırma yapar
    if (path === "#iletisim") return "#iletisim"; 
    
    // Ana sayfadaysak sadece ID'yi, değilsek /#ID formatını döndürür
    return pathname === "/" ? path : `/${path}`;
  };

  const footerLinkColumns = [
    {
      links: [
        { title: "Hakkımızda", href: "#hakkimizda" },
        { title: "Modüllerimiz", href: "#modullerimiz" },
        { title: "S.S.S.", href: "#sss" },
        { title: "İletişim", href: "#iletisim" },
      ],
    },
    {
      links: [
        { title: "Anaokulları için", href: `/hedef/anaokullari-icin` },
        { title: "Rehabilitasyon Merkezleri için", href: `/hedef/rehabilitasyon-merkezleri-icin` },
      ],
    },
    {
      links: [
        { title: "Sanat Atölyeleri için", href: `/hedef/sanat-atolyeleri-icin` },
        { title: "Matematik Kursları için", href: `/hedef/matematik-kurslari-icin` },
      ],
    },
  ];

  const socialLinks = [{ Icon: Instagram, href: "https://instagram.com/art.orithm" }];

  return (
    <footer id="iletisim" className="py-16 bg-white font-corporate border-t border-gray-100">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 items-start">
          
          {/* LOGO Bölümü */}
          <div className="lg:col-span-4 space-y-8">
            <div className="flex items-center gap-3">
              <div className="grid grid-cols-2 gap-1">
                <div className="w-4 h-4 bg-artorithm-purple-300" style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
                <div className="w-4 h-4 rounded-tl-full bg-artorithm-yellow-200" />
                <div className="w-4 h-4 bg-artorithm-purple-300" /> 
                <div className="w-4 h-4 rounded-full bg-artorithm-purple-300" />
              </div>
              <h2 className="text-3xl font-bold text-artorithm-black tracking-tight">Artorithm</h2>
            </div>
          </div>

          {/* Link Kolonları */}
          <div className="lg:col-span-5 grid grid-cols-2 md:grid-cols-3 gap-8">
            {footerLinkColumns.map((col, idx) => (
              <ul key={idx} className="space-y-4">
                {col.links.map((link) => (
                  <li key={link.title}>
                    <a 
                      // Link davranışı Navbar ile senkronize edildi
                      href={link.href.startsWith('#') ? getNavPath(link.href) : link.href} 
                      className="text-gray-500 hover:text-artorithm-purple-300 transition-colors font-medium"
                    >
                      {link.title}
                    </a>
                  </li>
                ))}
              </ul>
            ))}
          </div>

          {/* Sosyal Medya */}
          <div className="lg:col-span-3 flex justify-start lg:justify-end gap-4">
            {socialLinks.map(({ Icon, href }, idx) => (
              <a key={idx} href={href} target="_blank" rel="noopener noreferrer" className="w-12 h-12 rounded-full border border-artorithm-purple-200 flex items-center justify-center text-artorithm-purple-300 hover:bg-artorithm-purple-300 hover:text-white transition-all duration-300">
                <Icon size={20} />
              </a>
            ))}
          </div>
        </div>

        {/* Alt Bilgi Barı */}
        <div className="mt-16 pt-8 border-t border-gray-50 flex flex-col md:flex-row justify-between items-center gap-6 text-sm text-gray-400">
          <p>© {new Date().getFullYear()} Artorithm Edu. Tüm hakları saklıdır.</p>
          <div className="flex flex-wrap justify-center gap-6">
            <a href="mailto:artorithm20@gmail.com" className="hover:text-artorithm-purple-300 flex items-center gap-2 transition-colors">
              <Mail size={16} /> artorithm20@gmail.com
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};