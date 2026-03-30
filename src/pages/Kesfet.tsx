import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { LogOut, Palette, Brain, Sun, Moon, ArrowUpRight, Calculator, User, Zap, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { FakeLoader } from "@/components/FakeLoader";
import { useTheme } from "@/hooks/useTheme";

const FloatingShapes = ({ themeClasses }: { themeClasses: any }) => (
  <div className="fixed inset-0 pointer-events-none overflow-hidden select-none z-0">
    <motion.div animate={{ x: [-20, 20, -20], y: [-20, 20, -20], rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: "linear" }} className={cn("absolute -top-[5%] -left-[5%] w-[15vw] h-[15vw] rounded-full border-[6px] transition-colors duration-500", themeClasses.shapeBorderPrimary)} />
    <motion.div animate={{ x: [20, -20, 20], y: [20, -20, 20], rotate: -360 }} transition={{ duration: 45, repeat: Infinity, ease: "linear" }} className={cn("absolute -bottom-[5%] -right-[5%] w-[18vw] h-[18vw] transition-colors duration-500", themeClasses.shapeBgYellow)} style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
    <motion.div animate={{ scale: [1, 1.1, 1], opacity: [1, 1, 1] }} transition={{ duration: 35, repeat: Infinity, ease: "easeInOut" }} className={cn("absolute top-[10%] -right-[2%] w-[10vw] h-[10vw] transition-colors duration-500", themeClasses.shapeTextPurple)}> <svg viewBox="0 0 24 24" fill="currentColor"> <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" /> </svg> </motion.div>
    <motion.div animate={{ rotate: 45, x: [-10, 10, -10] }} transition={{ duration: 50, repeat: Infinity, ease: "linear" }} className={cn("absolute bottom-[15%] -left-[3%] w-[12vw] h-[12vw] border-[6px] transition-colors duration-500 rounded-[3rem]", themeClasses.shapeBorderYellow)} />
  </div>
);

const modules = [
  // YENİ: darkBg değeri "bg-artorithm-darkMode-childCard" olarak güncellendi
  { id: "cocuk-gelisim", title: "Çocuk gelişimi", description: "Zeka ve mantık becerilerini artıran oyunlar.", icon: <Brain className="w-5 h-5 md:w-6 md:h-6" />, bgColor: "bg-artorithm-purple-100", darkBg: "bg-artorithm-purple-200", iconBg: "bg-artorithm-purple-300/40", textColor: "text-artorithm-black", darkTextColor: "text-white", decor: "spiral", gridSpan: "col-span-1" },
  
  { id: "kinestetik", title: "Kinestetik Öğrenme", description: "Hareket ederek öğrenmeyi sağlayan aktif oyunlar.", icon: <Zap className="w-5 h-5 md:w-6 md:h-6" />, bgColor: "bg-artorithm-purple-300", darkBg: "bg-[#704FE6]", iconBg: "bg-artorithm-purple-200/30", textColor: "text-white", decor: "wave", gridSpan: "col-span-1" },
  { id: "ingilizce", title: "İngilizce", description: "Eğlenceli ve interaktif yöntemlerle temel dil becerileri.", icon: <span className="font-black text-[10px] md:text-xs">ABC</span>, bgColor: "bg-artorithm-yellow-100", darkBg: "bg-[#FFB802]", iconBg: "bg-white/70", textColor: "text-artorithm-black", decor: "dots", gridSpan: "col-span-1" },
  { id: "sanat", title: "Sanat", description: "Hayal gücünü ve sanatsal ifadeyi özgür bırakan atölyeler.", icon: <Palette className="w-5 h-5 md:w-6 md:h-6" />, bgColor: "bg-artorithm-purple-100/50", darkBg: "bg-artorithm-darkMode-card", iconBg: "bg-artorithm-purple-200/20", textColor: "text-artorithm-black", darkTextColor: "text-white", decor: "abstract-stars", gridSpan: "col-span-1 md:col-span-2" },
  { id: "matematik", title: "Matematik", description: "Sayıları ve mantıksal düşünmeyi sevdiren eğlenceli dünyası.", status: "soon", icon: <Calculator className="w-5 h-5 md:w-6 md:h-6" />, bgColor: "bg-gray-200", darkBg: "bg-[#F3F4F6]", iconBg: "bg-white/40", textColor: "text-gray-500", darkTextColor: "text-artorithm-black", decor: "none", gridSpan: "col-span-2 md:col-span-1" }
];

const Kesfet = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  
  // MERKEZİ TEMA SİSTEMİ ÇAĞRILDI
  const { isDarkMode, setIsDarkMode, themeClasses } = useTheme();

  const [ageGroup, setAgeGroup] = useState(() => {
    const savedAge = localStorage.getItem("artorithm-ageGroup");
    return savedAge ? savedAge : "5-6 yaş"; 
  });

  useEffect(() => {
    localStorage.setItem("artorithm-ageGroup", ageGroup);
  }, [ageGroup]);
  const [isAgeSelectOpen, setIsAgeSelectOpen] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(() => window.location.hash.includes("access_token"));

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        if (!isPageLoading) navigate("/");
      } else {
        setUser(session.user);
        if (isPageLoading) setTimeout(() => setIsPageLoading(false), 5000);
      }
    };
    checkUser();
  }, [navigate, isPageLoading]);

  const handleLogout = async () => {
    setIsPageLoading(true);
    await supabase.auth.signOut();
    setTimeout(() => { navigate("/", { replace: true }); }, 2000);
  };

  if (isPageLoading) return <FakeLoader />;

  const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.2 } } };
  const cardVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 }, hover: { y: -6, scale: 1.02 } };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} className={cn("min-h-screen transition-colors duration-500 font-corporate relative overflow-hidden", themeClasses.page)}>
      <FloatingShapes themeClasses={themeClasses} />
      <nav className={cn("sticky top-0 z-50 w-full px-4 md:px-12 flex items-center justify-between border-b py-4 shadow-sm transition-colors", themeClasses.nav)}>
        <Link to="/" className="flex items-center gap-2 md:gap-3 group shrink-0">
          <div className="grid grid-cols-2 gap-0.5 md:gap-1 group-hover:rotate-12 transition-transform duration-300">
            <div className={cn("w-2.5 h-2.5 md:w-3.5 md:h-3.5", isDarkMode ? "bg-artorithm-purple-100" : "bg-artorithm-purple-300")} style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
            <div className={cn("w-2.5 h-2.5 md:w-3.5 md:h-3.5 rounded-tl-full", isDarkMode ? "bg-artorithm-yellow-100" : "bg-artorithm-yellow-200")} />
            <div className={cn("w-2.5 h-2.5 md:w-3.5 md:h-3.5", isDarkMode ? "bg-artorithm-purple-100" : "bg-artorithm-purple-300")} />
            <div className={cn("w-2.5 h-2.5 md:w-3.5 md:h-3.5 rounded-full", isDarkMode ? "bg-artorithm-purple-100" : "bg-artorithm-purple-300")} />
          </div>
          <span className={cn("text-lg md:text-3xl font-bold transition-colors", themeClasses.textPrimary)}> Artorithm </span>
        </Link>
        <div className="flex items-center gap-2 md:gap-4">
          <Button variant="ghost" size="icon" onClick={() => setIsDarkMode(!isDarkMode)} className={cn("rounded-full transition-all w-8 h-8 md:w-10 md:h-10", themeClasses.themeBtn)}> {isDarkMode ? <Sun size={18} /> : <Moon size={18} />} </Button>
          <div className={cn("hidden md:flex items-center gap-2 px-4 py-1.5 rounded-full border transition-colors", themeClasses.userPill)}> <User size={16} /> <span className="text-sm font-bold">{user?.user_metadata?.full_name || "Mert Calkan"}</span> </div>
          <div className="relative">
            <button onClick={() => setIsAgeSelectOpen(!isAgeSelectOpen)} className={cn("flex items-center gap-1 md:gap-2 pl-3 pr-2 md:pl-5 md:pr-4 py-1.5 md:py-2 rounded-full border text-xs md:text-sm font-bold transition-all min-w-[85px] md:min-w-[120px] justify-between shadow-sm", themeClasses.dropdownBtn)}> <span className="truncate">{ageGroup}</span> <ChevronDown size={12} className={cn("transition-transform duration-300 shrink-0", isAgeSelectOpen && "rotate-180")} /> </button>
            <AnimatePresence> {isAgeSelectOpen && ( <> <div className="fixed inset-0 z-10" onClick={() => setIsAgeSelectOpen(false)} /> 
              <motion.div initial={{ opacity: 0, y: -10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.95 }} className={cn("absolute top-full right-0 mt-3 w-full min-w-[110px] md:min-w-[130px] rounded-[1.2rem] md:rounded-[1.5rem] border shadow-2xl overflow-hidden z-20 p-1 md:p-1.5", themeClasses.dropdown)}> 
                {["3-4 yaş", "4-5 yaş", "5-6 yaş", "6-8 yaş"].map((option) => ( 
                  <button key={option} onClick={() => { setAgeGroup(option); setIsAgeSelectOpen(false); }} className={cn("w-full text-left px-3 py-2 md:px-4 md:py-2.5 text-xs md:text-sm font-bold rounded-lg md:rounded-xl transition-all mb-0.5 last:mb-0", ageGroup === option ? themeClasses.dropdownItemActive : themeClasses.dropdownItemHover)} > {option} </button> 
                ))} 
              </motion.div> </> )} 
            </AnimatePresence>
          </div>
          <Button onClick={handleLogout} className="rounded-full px-3 md:px-6 bg-artorithm-purple-300 hover:bg-artorithm-purple-200 text-white font-bold flex items-center gap-2 h-8 md:h-10 text-xs md:text-sm shadow-sm transition-all active:scale-95"> <span className="hidden xs:inline">Çıkış Yap</span> <LogOut size={14} className="md:w-4 md:h-4" /> </Button>
        </div>
      </nav>
      <main className="relative z-10 max-w-6xl mx-auto px-6 md:px-8 py-10 md:py-16">
        <header className="mb-10 md:mb-16 text-left"> <motion.h1 initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3, duration: 0.8 }} className={cn("text-3xl md:text-5xl font-medium tracking-tight", themeClasses.textPrimary)}> Neyi <br /> <span className="relative inline-block"> <span className={cn("italic font-semibold relative z-10", themeClasses.textHighlight)}>keşfetmek</span> <svg className="absolute left-0 -bottom-1 md:-bottom-2 w-full h-3 md:h-4 text-artorithm-yellow-200 pointer-events-none z-0" viewBox="0 0 200 20" fill="none" preserveAspectRatio="none"> <path d="M2 10 Q 30 18, 60 10 T 120 10 T 180 10" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /> </svg> </span> istersin? </motion.h1> </header>
        
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6 relative z-10">
          {modules.map((mod) => (
            <motion.div key={mod.id} variants={cardVariants} whileHover={mod.status !== "soon" ? "hover" : undefined} transition={{ duration: 0.1, ease: "linear" }} className={cn("relative p-5 md:p-8 rounded-[1.5rem] md:rounded-[2.8rem] min-h-[165px] md:min-h-[220px] flex flex-col justify-end overflow-hidden group transition-all shadow-sm border border-transparent", isDarkMode ? (mod.darkBg || mod.bgColor) : mod.bgColor, mod.gridSpan, mod.status === "soon" ? "opacity-70 grayscale" : "cursor-pointer hover:shadow-xl")} onClick={() => mod.status !== "soon" && navigate(`/oyunlar/${mod.id}`)}>
              <div className="absolute top-4 left-4 md:top-6 md:left-6 z-20"> <div className={cn("w-11 h-11 md:w-16 md:h-16 aspect-square flex-shrink-0 flex items-center justify-center transition-all duration-500 shadow-inner", mod.iconBg)} style={{ clipPath: "polygon(50% 0%, 57% 4%, 69% 5%, 75% 12%, 85% 15%, 88% 25%, 98% 31%, 94% 41%, 100% 50%, 94% 59%, 98% 69%, 88% 75%, 85% 85%, 75% 88%, 69% 95%, 57% 96%, 50% 100%, 43% 96%, 31% 95%, 25% 88%, 15% 85%, 12% 75%, 2% 69%, 6% 59%, 0% 50%, 6% 41%, 2% 31%, 12% 25%, 15% 15%, 25% 12%, 31% 5%, 43% 4%)" }} > <div className={cn("transition-transform group-hover:scale-110", isDarkMode ? (mod.darkTextColor || mod.textColor) : mod.textColor)}> {mod.icon} </div> </div> </div>
              <div className="absolute top-2 -right-6 md:top-4 md:-right-8 opacity-40 scale-50 md:scale-100"> 
                <svg width="160" height="160" viewBox="0 0 100 100" className={cn(isDarkMode ? (mod.id === "ingilizce" ? "text-white/80" : mod.id === "kinestetik" ? "text-white/60" : "text-white/20") : (mod.id === "kinestetik" ? "text-white/60" : mod.id === "ingilizce" ? "text-yellow-600" : "text-artorithm-purple-300"))}> 
                  {mod.decor === "spiral" && [42, 32, 22].map((r, i) => ( <circle key={i} cx="50" cy="50" r={r} stroke="currentColor" strokeWidth="2.5" fill="none" /> ))} 
                  {mod.decor === "wave" && ( <path d="M10,20 L20,10 L30,20 L40,10 L50,20 L60,10 L70,20 L80,10 L90,20 L90,80 L10,80 Z" fill="currentColor" opacity="0.6" transform="rotate(15 50 50) translate(0 10)" /> )} 
                  {mod.decor === "dots" && ( <g transform="translate(20 20)"> {[...Array(16)].map((_, i) => ( <circle key={i} cx={(i % 4) * 15} cy={Math.floor(i / 4) * 15} r="3" fill="currentColor" /> ))} </g> )} 
                  {mod.decor === "abstract-stars" && ( <g> <path d="M50 20 L53 28 L61 28 L55 33 L57 41 L50 36 L43 41 L45 33 L39 28 L47 28 Z" fill="currentColor" /> <circle cx="25" cy="45" r="5" fill="currentColor" opacity="0.5" /> <path d="M75 55 L77 61 L83 61 L78 65 L80 71 L75 67 L70 71 L72 65 L67 61 L73 61 Z" fill="currentColor" opacity="0.7" /> </g> )} 
                </svg> 
              </div>
              <div className={cn("relative z-10 flex items-center justify-between gap-2", isDarkMode ? (mod.darkTextColor || mod.textColor) : mod.textColor)}> <div> <h3 className="text-sm md:text-2xl font-bold tracking-tight mb-0.5">{mod.title}</h3> <p className="text-[9px] md:text-xs font-normal opacity-70 leading-snug line-clamp-2 max-w-[180px]"> {mod.description} </p> {mod.status === "soon" && <span className="text-[8px] md:text-[10px] font-black opacity-60 uppercase tracking-widest mt-1 block">Çok Yakında</span>} </div> {mod.status !== "soon" && ( <div className="p-1 md:p-2.5 rounded-full bg-white/30 backdrop-blur-sm group-hover:bg-white group-hover:text-artorithm-purple-300 transition-all shadow-sm self-end"> <ArrowUpRight size={14} className="md:w-5 md:h-5" /> </div> )} </div>
            </motion.div>
          ))}
        </motion.div>
      </main>
    </motion.div>
  );
};

export default Kesfet;