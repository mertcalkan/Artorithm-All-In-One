import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Globe,
  MessageSquare,
  BookOpen,
  GalleryThumbnails,
  Mail,
  Instagram,
  Loader2,
  ArrowRight,
  MousePointerClick,
  Settings,
} from "lucide-react";
import { SettingsModal } from "../components/SettingsModal";
import { useProcessing } from "../context/ProcessingContext";

// --- I18N & TRANSLATIONS ---
const translations = {
  en: {
    aboutTitle: "Art, Code, and the Future of Childhood Creativity",
    aboutP1: "In traditional art education, children are given a brush and canvas. In the digital age, we can offer them something more: the logic of code. Creative coding is not about replacing the paintbrush; it is about adding a new, powerful tool to the art box.",
    aboutP2: 'When a child learns to code a generative drawing, they are not just making a picture. They are learning systems, patterns, and the beauty of procedural logic. They are exploring "what if" scenarios—what if the color changed with the sound of my voice? What if the lines multiplied with every click?',
    aboutP3: "This gallery is a testament to that idea. It explores classic art through interactive, computational lenses, inviting children to deconstruct, to build, and to see the masterpieces of the past as a living, breathing starting point for their own creativity.",
    medium: "Medium",
    dimensions: "Dimensions",
    contactTitle: "Get in Touch",
    contactText: "Interested in collaborating or learning more about creative coding in education? Reach out directly.",
    footerText: "This website was created by",
    viewButton: "Tap to Enter",
    settingsTitle: "Settings",
  },
  tr: {
    aboutTitle: "Sanat, Kod ve Çocuk Yaratıcılığının Geleceği",
    aboutP1: "Geleneksel sanat eğitiminde çocuklara bir fırça ve tuval verilir. Dijital çağda onlara daha fazlasını sunabiliriz: kodun mantığını. Yaratıcı kodlama, boya fırçasının yerini almakla ilgili değildir; sanat kutusuna yeni ve güçlü bir araç eklemekle ilgilidir.",
    aboutP2: 'Bir çocuk üretken bir çizimi kodlamayı öğrendiğinde, sadece bir resim yapmaz. Sistemleri, kalıpları ve prosedürel mantığın güzelliğini öğrenir. "Ya olursa" senaryolarını keşfederler—ya sesimin tonuyla renk değişseydi? Ya her tıklamada çizgiler çoğalsaydı?',
    aboutP3: "Bu galeri, bu fikrin bir kanıtıdır. Klasik sanatı interaktif, algoritmik mercekler aracılığıyla keşfeder; çocukları parçalarına ayırmaya, inşa etmeye ve geçmişin şaheserlerini kendi yaratıcılıkları için yaşayan, nefes alan bir başlangıç noktası olarak görmeye davet eder.",
    medium: "Materyal",
    dimensions: "Boyutlar",
    contactTitle: "İletişime Geçin",
    contactText: "Eğitimde yaratıcı kodlama hakkında daha fazla bilgi edinmek veya işbirliği yapmak ister misiniz? Doğrudan ulaşın.",
    footerText: "Bu web sitesi",
    footerSuffix: "tarafından yapılmıştır.",
    viewButton: "Deneyimi Başlat",
    settingsTitle: "Ayarlar",
  },
};

// --- DATA MODEL ---
interface Artwork {
  id: number;
  title: string;
  artist: string;
  artistPortrait: string;
  years: string;
  description: { en: string; tr: string };
  image: string;
  medium: string;
  dimensions: string;
  route: string;
}

const artworks: Artwork[] = [
  {
    id: 0,
    title: "The Starry Night",
    artist: "Vincent van Gogh",
    artistPortrait: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Vincent_van_Gogh_-_Self-Portrait_-_Google_Art_Project.jpg/800px-Vincent_van_Gogh_-_Self-Portrait_-_Google_Art_Project.jpg",
    years: "1853 - 1890",
    description: {
      en: '"I look at the stars and with all my being feel that I am a part of one of these stars."',
      tr: '"Yıldızlara bakıyorum ve tüm benliğimle o yıldızlardan birinin parçası olduğumu hissediyorum."',
    },
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg/1280px-Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg",
    medium: "Oil on canvas",
    dimensions: "29 × 36 1/4 in.",
    route: "/van-gogh-legofy",
  },
  {
    id: 1,
    title: "Pop Art",
    artist: "Andy Warhol",
    artistPortrait: "/assets/andy-warhol.webp",
    years: "1842 - 1910",
    description: {
      en: '"A reflection on the slow and resistant nature of societal change."',
      tr: '"Toplumsal değişimin yavaş ve dirençli doğası üzerine bir yansıma."',
    },
    image: "/assets/andy-warhol-portrait.webp",
    medium: "Oil on canvas",
    dimensions: "87 x 48 in.",
    route: "/pop-art",
  },
  {
    id: 2,
    title: "Girl with a Mandolin",
    artist: "Pablo Picasso",
    artistPortrait: "/assets/picasso.jpg",
    years: "1881 - 1973",
    description: {
      en: '"Art washes away from the soul the dust of everyday life."',
      tr: '"Sanat, ruhu günlük hayatın tozundan arındırır."',
    },
    image: "/assets/picasso-portrait.jpg",
    medium: "Oil on canvas",
    dimensions: "39 x 29 in.",
    route: "/cubist-face",
  },
  {
    id: 3,
    title: "Composition 7",
    artist: "Wassily Kandinsky",
    artistPortrait: "/assets/Kandinsky.jpg",
    years: "1866 - 1944",
    description: {
      en: '"Colour is the keyboard, the eyes are the hammers, the soul is the piano with many strings."',
      tr: '"Renk klavyedir, gözler çekiçlerdir, ruh ise çok telli bir piyanodur."',
    },
    image: "/assets/kandinsly-portrait.jpg",
    medium: "Oil on canvas",
    dimensions: "78 x 118 in.",
    route: "/kandinsky",
  },
  {
    id: 4,
    title: "No. 5, 1948",
    artist: "Jackson Pollock",
    artistPortrait: "/assets/Pollock.webp",
    years: "1912 - 1956",
    description: {
      en: '"The painting has a life of its own. I try to let it come through."',
      tr: '"Resmin kendine ait bir hayatı var. Onun ortaya çıkmasına izin vermeye çalışıyorum."',
    },
    image: "/assets/pollock-portrait-2.jpg",
    medium: "Oil on fiberboard",
    dimensions: "96 x 48 in.",
    route: "/pollock",
  },
  {
    id: 6,
    title: "Crack is Wack",
    artist: "Keith Haring",
    artistPortrait: "/assets/Haring.webp",
    years: "1958 - 1990",
    description: {
      en: '"Art is for everybody."',
      tr: '"Sanat herkes içindir."',
    },
    image: "/assets/keith-haring.jpg",
    medium: "Mural, latex paint on concrete",
    dimensions: "Handball court wall",
    route: "/haring",
  },
];

const museumBackgroundUrl = "https://t3.ftcdn.net/jpg/00/55/58/52/360_F_55585258_s6eZmsDKxK132KC6LE3U1BE3HAduZ8lH.jpg";
const SECTIONS = ["about", "gallery", "contact"];
const ANIMATION_DURATION = 700;

export default function Gallery() {
  const navigate = useNavigate();
  // Artık sadece görsel şeyler için context'e ihtiyacımız yok, SettingsModal hallediyor.
  // Ama myPeerId vs. gerekirse diye hook durabilir.
  const { } = useProcessing();
  
  const [lang, setLang] = useState<"en" | "tr">("tr");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeNav, setActiveNav] = useState("about");
  const isScrolling = useRef(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);
  const lastNavTime = useRef(0);
  const [isNavigating, setIsNavigating] = useState(false);
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);

  // Settings Popup State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const t = translations[lang];
  const currentArtwork = artworks[currentIndex];

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      setIsLandscape(window.innerWidth > window.innerHeight);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleNavigate = (direction: "next" | "prev") => {
     if (isNavigating) return;
     const now = Date.now();
     if (now - lastNavTime.current < ANIMATION_DURATION) return;
     lastNavTime.current = now;
 
     setCurrentIndex((prevIndex) => {
       if (direction === "next") return (prevIndex + 1) % artworks.length;
       else return (prevIndex - 1 + artworks.length) % artworks.length;
     });
  };

  const handleViewProject = (route: string) => {
    if (isNavigating) return;
    setIsNavigating(true);
    setTimeout(() => { navigate(route); }, 1500);
  };
  
  const handleTouchStart = (e: React.TouchEvent) => {
    if (isNavigating || activeNav !== "gallery") return;
    const firstTouch = e.touches[0];
    setTouchStart({ x: firstTouch.clientX, y: firstTouch.clientY });
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart || activeNav !== "gallery") { setTouchStart(null); return; }
    const firstTouch = e.changedTouches[0];
    const deltaX = firstTouch.clientX - touchStart.x;
    const deltaY = firstTouch.clientY - touchStart.y;
    setTouchStart(null);
    if (Math.abs(deltaX) < 10 && Math.abs(deltaY) < 10) return;
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 50) {
        if (deltaX < 0) handleNavigate("next"); else handleNavigate("prev");
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeNav !== "gallery") return;
      if (e.key === "ArrowLeft") handleNavigate("prev");
      else if (e.key === "ArrowRight") handleNavigate("next");
      else if (e.key === "Enter") handleViewProject(currentArtwork.route);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeNav, currentArtwork, isNavigating]);

  const handleNavClick = (e: React.MouseEvent, sectionId: string) => {
      e.preventDefault();
      const targetElement = document.getElementById(sectionId);
      if (targetElement) {
        isScrolling.current = true;
        setActiveNav(sectionId);
        targetElement.scrollIntoView({ behavior: "smooth" });
        setTimeout(() => { isScrolling.current = false; }, 1000);
      }
  };

  const getCardStyle = (index: number) => {
    const total = artworks.length;
    let offset = index - currentIndex;
    if (offset > total / 2) offset -= total;
    else if (offset < -total / 2) offset += total;

    const isCenter = offset === 0;
    const isVisible = Math.abs(offset) <= (isMobile ? 1 : 2);
    if (!isVisible) return { display: "none" };

    const baseTranslateX = isMobile ? (isLandscape ? 300 : 170) : 300;
    const baseTranslateZ = isMobile ? 250 : 450;
    const baseRotateY = isMobile ? -20 : -25;

    return {
      transform: `translateX(${offset * baseTranslateX}px) translateZ(${-Math.abs(offset) * baseTranslateZ}px) rotateY(${offset * baseRotateY}deg) scale(${isCenter ? 1 : 0.75})`,
      opacity: isCenter ? 1 : 0.5,
      zIndex: 10 - Math.abs(offset),
      filter: isCenter ? "blur(0px)" : "blur(4px)",
    };
  };

  return (
    <div
      className="h-screen w-screen bg-stone-900 text-white overflow-hidden fixed inset-0"
      style={{ backgroundImage: `url(${museumBackgroundUrl})`, backgroundSize: "cover", backgroundPosition: "center" }}
    >
      <div className="fixed inset-0 bg-black/50 backdrop-blur-md" />

      {/* --- TOP RIGHT CONTROLS --- */}
      {/* MANTIKSAL YAPI:
         1. Desktop & Mobile Portrait: Flex-row. Settings(Order 1), Lang(Order 2). (Settings Sol, Lang Sağ)
         2. Mobile Landscape: Flex-col. Settings(Order 2), Lang(Order 1). (Lang Üst, Settings Alt)
      */}
      <div className={`fixed top-4 right-4 z-50 pt-safe flex transition-all
        ${isMobile && isLandscape ? 'flex-col items-end gap-2' : 'flex-row items-center gap-3'}
      `}>
        
        {/* SETTINGS BUTTON */}
        <button
          onClick={() => setIsSettingsOpen(true)}
          className={`flex items-center justify-center gap-2 rounded-full bg-white/10 backdrop-blur-md ring-1 ring-white/20 transition-all hover:bg-white/20 
            ${isMobile && isLandscape ? 'order-2 h-8 w-8' : 'order-1 h-8 md:h-10 w-8 md:w-10'}`} 
          title={t.settingsTitle}
        >
          <Settings size={18} className="text-white" />
        </button>

        {/* LANGUAGE BUTTON */}
        <button
          onClick={() => setLang(lang === "en" ? "tr" : "en")}
          className={`flex items-center justify-center gap-2 rounded-full bg-white/10 px-2 md:px-4 backdrop-blur-md ring-1 ring-white/20 transition-all hover:bg-white/20 
            ${isMobile && isLandscape ? 'order-1 h-8 w-16' : 'order-2 h-8 md:h-10 w-16 md:w-20'}`}
        >
          <Globe size={14} className="md:w-4 md:h-4" />
          <span className="font-medium text-xs md:text-sm">{lang === "en" ? "TR" : "EN"}</span>
        </button>
      </div>

      {/* --- SETTINGS MODAL BİLEŞENİ --- */}
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />

      {/* Sidebar - SOLDAKİ 3'LÜ İKON */}
      <div className="fixed top-1/2 left-2 md:left-4 -translate-y-1/2 z-50">
        <div className="flex flex-col gap-2 rounded-full bg-white/10 p-1.5 md:p-2 backdrop-blur-md ring-1 ring-white/20">
          {[
            { id: "about", icon: BookOpen },
            { id: "gallery", icon: GalleryThumbnails },
            { id: "contact", icon: MessageSquare },
          ].map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => handleNavClick(e, item.id)}
              className={`flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-full transition-all duration-500 ${
                activeNav === item.id
                  ? "bg-white/30 scale-110 shadow-[0_0_15px_rgba(255,255,255,0.3)]"
                  : "hover:bg-white/10 opacity-70 hover:opacity-100"
              }`}
            >
              <item.icon className="w-5 h-5" />
            </a>
          ))}
        </div>
      </div>

      {/* Main Scroll Container */}
      <div id="main-scroll-container" className="relative z-10 h-full w-full overflow-y-auto scroll-smooth no-scrollbar">
        <style>
          {`#main-scroll-container::-webkit-scrollbar { display: none; }
            .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            .pt-safe { padding-top: env(safe-area-inset-top); }
            .pb-safe { padding-bottom: env(safe-area-inset-bottom); }
          `}
        </style>

        {/* ABOUT */}
        <section
          id="about"
          className="flex items-center justify-center min-h-screen px-4"
        >
          <div className="max-w-2xl text-center p-6 md:p-8 rounded-3xl bg-black/30 backdrop-blur-md ring-1 ring-white/10 mt-10 md:mt-0">
            <h1 className="text-2xl md:text-5xl font-bold mb-4 md:mb-8 bg-gradient-to-r from-white via-stone-200 to-stone-400 bg-clip-text text-transparent inline-block">
              {t.aboutTitle}
            </h1>
            <div className="space-y-4 text-sm md:text-xl leading-relaxed opacity-90 font-light">
              <p>{t.aboutP1}</p>
              <p className="hidden md:block">{t.aboutP2}</p>
              <p className="hidden md:block">{t.aboutP3}</p>
            </div>
          </div>
        </section>

        {/* GALLERY */}
        <section
          id="gallery"
          className="flex items-center justify-center min-h-screen relative overflow-hidden w-full"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Kart Container */}
          <div className={`relative w-full flex items-center justify-center
             ${isMobile && isLandscape ? 'h-[100vh]' : 'h-[60vh]'} 
             md:h-[600px] mt-[-30px] md:mt-0`}
          >
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{
                perspective: "1500px",
                transformStyle: "preserve-3d",
              }}
            >
              {artworks.map((artwork, index) => (
                <div
                  key={artwork.id}
                  onClick={(e) => {
                    if (index === currentIndex) { handleViewProject(artwork.route); } 
                    else { setCurrentIndex(index); }
                  }}
                  className={`absolute transition-all duration-700 ease-out cursor-pointer
                    ${isMobile && isLandscape 
                        ? 'w-[65vw] max-w-[550px] h-[70vh]'
                        : 'w-[85vw] h-[55vh]'
                    }
                    md:w-[640px] md:h-[480px]
                  `}
                  style={getCardStyle(index)}
                >
                  <div className="relative w-full h-full rounded-[24px] md:rounded-[40px] shadow-2xl overflow-hidden bg-gray-900 ring-1 ring-white/30 group">
                    <img src={artwork.image} alt={artwork.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    
                    {index === currentIndex && (
                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent flex flex-col justify-end p-5 md:p-8">
                        <div className="mb-2 md:mb-4">
                          <h3 className={`font-bold mb-1 shadow-black drop-shadow-lg leading-tight ${isMobile && isLandscape ? 'text-xl' : 'text-xl md:text-4xl'}`}>
                            {artwork.title}
                          </h3>
                          <p className={`opacity-90 italic font-light leading-snug drop-shadow-md ${isMobile && isLandscape ? 'text-xs line-clamp-1' : 'text-xs md:text-lg line-clamp-3'}`}>
                            {artwork.description[lang]}
                          </p>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-1">
                          <div className={`hidden md:flex gap-4 text-xs md:text-sm opacity-70`}>
                            <p><span className="font-semibold">{t.medium}:</span> {artwork.medium}</p>
                          </div>
                          <div className={`flex items-center justify-center gap-2 bg-white/20 backdrop-blur-md border border-white/40 text-white rounded-full font-semibold shadow-lg z-50 ${isMobile && isLandscape ? 'w-full py-2.5 text-sm' : 'w-full md:w-auto px-6 py-3 md:py-3 text-sm md:text-lg'} hover:bg-white hover:text-black transition-all duration-300`}>
                            {isNavigating ? <Loader2 className="w-4 h-4 animate-spin" /> : <><span>{t.viewButton}</span>{isMobile ? <MousePointerClick className="w-4 h-4"/> : <ArrowRight className="w-5 h-5" />}</>}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          {/* Controls */}
          <div className={`absolute z-50 w-full px-4 flex flex-col items-center pb-safe transition-all duration-300 ${isMobile && isLandscape ? 'bottom-2 scale-90 opacity-80 hover:opacity-100' : 'bottom-6 md:bottom-12'}`}>
            <div className={`flex items-center gap-2 md:gap-4 rounded-full bg-white/10 px-3 py-1.5 md:px-5 md:py-3 backdrop-blur-xl ring-1 ring-white/20 shadow-2xl`}>
              {currentArtwork && (
                <>
                  <img src={currentArtwork.artistPortrait} alt={currentArtwork.artist} className="w-8 h-8 md:w-14 md:h-14 rounded-full object-cover ring-2 ring-white/30" />
                  <div className="max-w-[120px] md:max-w-none text-left">
                    <h4 className="font-bold text-xs md:text-lg truncate leading-tight">{currentArtwork.artist}</h4>
                    <p className="text-[10px] md:text-sm opacity-70 leading-tight">{currentArtwork.years}</p>
                  </div>
                </>
              )}
              <div className="flex gap-1 md:gap-2 ml-2 md:ml-6 pl-2 md:pl-6 border-l border-white/10">
                <button onClick={(e) => { e.stopPropagation(); handleNavigate("prev"); }} className="p-1.5 md:p-3 hover:bg-white/10 rounded-full transition-colors active:scale-95"><ChevronLeft size={20} className="md:w-6 md:h-6" /></button>
                <button onClick={(e) => { e.stopPropagation(); handleNavigate("next"); }} className="p-1.5 md:p-3 hover:bg-white/10 rounded-full transition-colors active:scale-95"><ChevronRight size={20} className="md:w-6 md:h-6" /></button>
              </div>
            </div>
            <div className="flex justify-center gap-1.5 mt-2 md:mt-4">
              {artworks.map((_, index) => ( <button key={index} onClick={() => setCurrentIndex(index)} className={`h-1 rounded-full transition-all duration-300 ${index === currentIndex ? "w-4 md:w-8 bg-white" : "w-1 md:w-1.5 bg-white/30 hover:bg-white/50"}`} /> ))}
            </div>
          </div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="flex flex-col items-center justify-center min-h-screen px-6 md:px-8 relative">
          <div className="max-w-md w-full text-center p-8 md:p-12 rounded-[2rem] md:rounded-[3rem] bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-lg ring-1 ring-white/10 shadow-2xl mx-4">
            <MessageSquare className="w-12 h-12 md:w-16 md:h-16 mx-auto mb-6 opacity-80" />
            <h2 className="text-3xl md:text-4xl font-bold mb-4">{t.contactTitle}</h2>
            <div className="flex flex-col gap-4">
              <a href="mailto:artorithm20@gmail.com" className="flex items-center justify-center gap-3 py-3 md:py-4 px-8 rounded-2xl bg-white/10 hover:bg-white/20 ring-1 ring-white/20 transition-all duration-300 group"><Mail className="w-5 h-5 group-hover:scale-110 transition-transform" /><span className="font-semibold">Email</span></a>
              <a href="https://instagram.com/art.orithm" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-3 py-3 md:py-4 px-8 rounded-2xl bg-gradient-to-r from-purple-500/20 to-orange-500/20 hover:from-purple-500/30 hover:to-orange-500/30 ring-1 ring-white/20 transition-all duration-300 group"><Instagram className="w-5 h-5 group-hover:scale-110 transition-transform" /><span className="font-semibold">Instagram</span></a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}