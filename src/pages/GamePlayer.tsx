import { useEffect, useState, Suspense, lazy } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { FakeLoader } from "@/components/FakeLoader";
import { useTheme } from "@/hooks/useTheme";
import p5 from "p5";
// React tabanlı sanat modülleri dinamik yükleme
const VanGoghLegofy = lazy(() => import("@/games/sanat/VanGoghLegofy"));
const PopArt = lazy(() => import("@/games/sanat/PopArt"));
const PollockPainting = lazy(() => import("@/games/sanat/PollockPainting"));
const KeithHaring = lazy(() => import("@/games/sanat/KeithHaring"));
const CubistFace = lazy(() => import("@/games/sanat/CubistFace"));
const KandinskySound = lazy(() => import("@/games/sanat/KandinskySound"));
const MondrianComposition = lazy(() => import("@/games/sanat/MondrianComposition"));
const PuppetMasterPage = lazy(() => import("@/games/sanat/modes/PuppetMasterPage"));

const REACT_GAMES_REGISTRY: Record<string, any> = {
  "van-gogh-legofy": VanGoghLegofy,
  "pop-art": PopArt,
  "pollock-painting": PollockPainting,
  "keith-haring": KeithHaring,
  "cubist-face": CubistFace,
  "kandinsky-sound": KandinskySound,
  "mondrian-composition": MondrianComposition,
  "puppet-master-page": PuppetMasterPage,
};

const AGE_FOLDER_MAP: Record<string, string> = {
  "3-4 yaş": "36-48",
  "4-5 yaş": "48-60",
  "5-6 yaş": "60-72",
  "6-8 yaş": "72-96"
};

const FloatingShapes = ({ themeClasses }: { themeClasses: any }) => (
  <div className="fixed inset-0 pointer-events-none overflow-hidden select-none z-0">
    <motion.div animate={{ x: [-20, 20, -20], y: [-20, 20, -20], rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: "linear" }} className={cn("absolute -top-[5%] -left-[5%] w-[15vw] h-[15vw] rounded-full border-[6px] transition-colors duration-500", themeClasses.shapeBorderPrimary)} />
    <motion.div animate={{ x: [20, -20, 20], y: [20, -20, 20], rotate: -360 }} transition={{ duration: 45, repeat: Infinity, ease: "linear" }} className={cn("absolute -bottom-[5%] -right-[5%] w-[18vw] h-[18vw] transition-colors duration-500", themeClasses.shapeBgYellow)} style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
    <motion.div animate={{ scale: [1, 1.1, 1], opacity: [1, 1, 1] }} transition={{ duration: 35, repeat: Infinity, ease: "easeInOut" }} className={cn("absolute top-[10%] -right-[2%] w-[10vw] h-[10vw] transition-colors duration-500", themeClasses.shapeTextPurple)}> <svg viewBox="0 0 24 24" fill="currentColor"> <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" /> </svg> </motion.div>
    <motion.div animate={{ rotate: 45, x: [-10, 10, -10] }} transition={{ duration: 50, repeat: Infinity, ease: "linear" }} className={cn("absolute bottom-[15%] -left-[3%] w-[12vw] h-[12vw] border-[6px] transition-colors duration-500 rounded-[3rem]", themeClasses.shapeBorderYellow)} />
  </div>
);

// YENİ: React oyununu sarmalayan ve içindeki gereksiz geri butonlarını gizleyen yapı
export const ReactGameEmbed = () => {
  const { gameSlug } = useParams();
  if (!gameSlug) return <FakeLoader />;

  const GameComponent = REACT_GAMES_REGISTRY[gameSlug];
  if (!GameComponent) return <div className="text-white flex items-center justify-center h-screen bg-black">Oyun Bulunamadı</div>;

  return (
    <div className="w-screen h-screen overflow-hidden bg-black m-0 p-0 absolute inset-0 iframe-embed-wrapper">
      <style>{`
        /* Iframe içinde çalışan React oyunlarının kendi "Geri Dön" butonlarını gizliyoruz. */
        /* Böylece kullanıcı sadece ana ekranın üstündeki Geri Dön butonunu kullanır ve Inception engellenir. */
        .iframe-embed-wrapper button:has(svg.lucide-arrow-left) {
          display: none !important;
        }
      `}</style>
      <Suspense fallback={<FakeLoader />}>
        <GameComponent />
      </Suspense>
    </div>
  );
};

export const GamePlayer = () => {
  const { moduleId, gameSlug } = useParams();
  const navigate = useNavigate();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const { themeClasses } = useTheme();

  const [ageGroup] = useState(() => {
    return localStorage.getItem("artorithm-ageGroup") || "5-6 yaş";
  });

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F12" || (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "J")) || (e.ctrlKey && e.key === "U")) {
        e.preventDefault();
      }
    };
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => console.log(err));
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  };

  if (!gameSlug || !moduleId) return <FakeLoader />;

  let activeAgeFolder = AGE_FOLDER_MAP[ageGroup] || "60-72";
  
  // YENİ MANTIK 1: Oyunun React oyunu olup olmadığını kayıt defterinden anlıyoruz
  const isReactGame = !!REACT_GAMES_REGISTRY[gameSlug];
  
  // YENİ MANTIK 2: HTML Sanat oyunları (fall-pinch vb.) klasör ağacında sadece 36-48 içinde var.
  // 404 hatası verip Inception'a (React App'in iframe'de açılmasına) sebep olmaması için klasörü sabitliyoruz.
  if (moduleId === "sanat" && !isReactGame) {
     activeAgeFolder = "36-48"; 
  }

  // React oyunuysa embed rotasını, HTML ise doğrudan index.html yolunu kullan
  const iframeUrl = isReactGame 
    ? `/embed/react-game/${gameSlug}` 
    : `/games/${moduleId}/${activeAgeFolder}/${gameSlug}/index.html`;

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      className={cn("h-screen w-screen flex flex-col overflow-hidden transition-colors duration-500 font-corporate relative", themeClasses.page)}
    >
      <FloatingShapes themeClasses={themeClasses} />

      {!isFullscreen && (
        <header className={cn(
          "h-20 px-6 flex items-center justify-between border-b shadow-sm shrink-0 relative z-[100] backdrop-blur-md", 
          themeClasses.nav
        )}>
          {/* ANA GERİ DÖN BUTONU */}
          <button onClick={() => navigate(-1)} className={cn("flex items-center gap-2 px-6 py-2.5 rounded-full font-bold text-sm transition-all", themeClasses.backButton)}>
            <ArrowLeft size={18} /> Geri Dön
          </button>
          <span className="font-bold text-lg opacity-80 select-none">Atölye</span>
          <button onClick={toggleFullscreen} className="flex items-center gap-2 px-6 py-2.5 rounded-full font-bold text-sm transition-all bg-artorithm-purple-300 hover:bg-artorithm-purple-200 text-white shadow-lg">
            <Maximize2 size={18} /> Tam Ekran
          </button>
        </header>
      )}

      <main className={cn("flex-1 relative w-full flex items-center justify-center z-10", isFullscreen ? "p-0" : "p-4 md:p-8")}>
        <div className={cn(
          "w-full h-full relative overflow-hidden shadow-2xl transition-all duration-300 flex items-center justify-center bg-white", 
          !isFullscreen && "max-w-7xl max-h-[85vh] rounded-[2.5rem] border-4 border-white/20", 
          isFullscreen && "w-screen h-screen rounded-none border-0"
        )}>
          <iframe 
            src={iframeUrl} 
            scrolling="no" 
            style={{ overflow: 'hidden', touchAction: 'none' }} 
            className="absolute inset-0 w-full h-full border-0 bg-white" 
            title={`${gameSlug} Oyunu`} 
            sandbox="allow-scripts allow-same-origin allow-downloads"
            allow="camera; microphone; fullscreen; display-capture" 
          />
        </div>
      </main>
    </motion.div>
  );
};