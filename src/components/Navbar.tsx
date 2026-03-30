import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

export const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { name: "Hakkımızda", path: "#hakkimizda" },
    { name: "Modüllerimiz", path: "#modullerimiz" },
    { name: "Rehber", path: "/rehber" }, // YENİ: Rehber seçeneği eklendi
    { name: "S.S.S.", path: "#sss" },
    { name: "İletişim", path: "#iletisim" },
  ];

  // Navigasyon Mantığı Güncellendi
  const getNavPath = (path: string) => {
    // Eğer yol bir sayfa rotasıysa (başında / varsa) doğrudan o yolu döndür
    if (path.startsWith("/")) return path;

    // İletişim her zaman mevcut sayfada kaydırma yapar
    if (path === "#iletisim") return "#iletisim";

    // Diğer hash linkleri: Ana sayfadaysak sadece ID'yi, değilsek /#ID formatını döndürür
    return pathname === "/" ? path : `/${path}`;
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full transition-all duration-500 font-corporate",
        scrolled
          ? "bg-white/95 backdrop-blur-md border-b border-gray-100 py-3 shadow-sm"
          : "bg-white py-5",
      )}
    >
      <div className="container mx-auto px-6 lg:px-12 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="grid grid-cols-2 gap-1 group-hover:rotate-12 transition-transform duration-300">
            <div
              className="w-3.5 h-3.5 bg-artorithm-purple-300"
              style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }}
            />
            <div className="w-3.5 h-3.5 rounded-tl-full bg-artorithm-yellow-200" />
            <div className="w-3.5 h-3.5 bg-artorithm-purple-300" />
            <div className="w-3.5 h-3.5 rounded-full bg-artorithm-purple-300" />
          </div>
          <span className="text-2xl lg:text-3xl font-bold text-artorithm-black">
            Artorithm
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-12">
          {navLinks.map((link) => (
            <a
              key={link.path}
              href={getNavPath(link.path)}
              className="text-lg font-semibold text-artorithm-black/70 hover:text-artorithm-purple-300 transition-colors"
            >
              {link.name}
            </a>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-6">
          <Link to="/giris">
            <Button className="rounded-full bg-transparent border-2 border-artorithm-purple-300 text-artorithm-purple-300 hover:bg-artorithm-purple-300/5 font-semibold px-8 text-base h-11 transition-all">
              Ücretsiz Dene
            </Button>
          </Link>
        </div>

        <button
          className="lg:hidden p-2.5 rounded-full bg-gray-50 text-artorithm-black"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* MOBİL MENÜ */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden absolute top-full left-0 w-full bg-white border-t border-gray-100 shadow-2xl overflow-hidden"
          >
            <div className="p-8 space-y-8 flex flex-col">
              <nav className="flex flex-col gap-6">
                {navLinks.map((link) => (
                  <a
                    key={link.path}
                    href={getNavPath(link.path)}
                    className="text-2xl font-semibold text-artorithm-black tracking-tight"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {link.name}
                  </a>
                ))}
              </nav>

              {/* ÜCRETSİZ DENE BUTONU: Navigasyon listesinden aşağıya çekildi */}
              <div className="pt-12">
                <Link to="/giris" className="w-full block">
                  <Button className="w-full rounded-2xl bg-transparent border-2 border-artorithm-purple-300 text-artorithm-purple-300 hover:bg-artorithm-purple-300/5 py-6 text-lg font-bold h-auto shadow-sm">
                    Ücretsiz Dene
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
