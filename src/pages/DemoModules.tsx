import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useParams, Link } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { ArrowLeft, LogOut, Sun, Moon, User, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { FakeLoader } from "@/components/FakeLoader";
import { moduleMeta, filterCategories, gamesData } from "@/data/gamesData";
import { useTheme } from "@/hooks/useTheme";

const FloatingShapes = ({ themeClasses }: { themeClasses: any }) => (
  <div className="fixed inset-0 pointer-events-none overflow-hidden select-none z-0">
    <motion.div animate={{ x: [-20, 20, -20], y: [-20, 20, -20], rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: "linear" }} className={cn("absolute -top-[5%] -left-[5%] w-[15vw] h-[15vw] rounded-full border-[6px] transition-colors duration-500", themeClasses.shapeBorderPrimary)} />
    <motion.div animate={{ x: [20, -20, 20], y: [20, -20, 20], rotate: -360 }} transition={{ duration: 45, repeat: Infinity, ease: "linear" }} className={cn("absolute -bottom-[5%] -right-[5%] w-[18vw] h-[18vw] transition-colors duration-500", themeClasses.shapeBgYellow)} style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
    <motion.div animate={{ scale: [1, 1.1, 1], opacity: [1, 1, 1] }} transition={{ duration: 35, repeat: Infinity, ease: "easeInOut" }} className={cn("absolute top-[10%] -right-[2%] w-[10vw] h-[10vw] transition-colors duration-500", themeClasses.shapeTextPurple)}> <svg viewBox="0 0 24 24" fill="currentColor"> <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" /> </svg> </motion.div>
    <motion.div animate={{ rotate: 45, x: [-10, 10, -10] }} transition={{ duration: 50, repeat: Infinity, ease: "linear" }} className={cn("absolute bottom-[15%] -left-[3%] w-[12vw] h-[12vw] border-[6px] transition-colors duration-500 rounded-[3rem]", themeClasses.shapeBorderYellow)} />
  </div>
);

export const GameModules = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  
  // MERKEZİ TEMA
  const { isDarkMode, setIsDarkMode, themeClasses } = useTheme();

  const [ageGroup, setAgeGroup] = useState(() => {
    const savedAge = localStorage.getItem("artorithm-ageGroup");
    return savedAge ? savedAge : "5-6 yaş";
  });
  const [isAgeSelectOpen, setIsAgeSelectOpen] = useState(false);

  const moduleId = id || "ingilizce";
  const currentMeta = moduleMeta[moduleId] || moduleMeta.ingilizce;
  const currentFilters = filterCategories[moduleId] || filterCategories.ingilizce;
  const [activeFilter, setActiveFilter] = useState<string>(currentFilters[0]?.slug || "");

  useEffect(() => {
    if (currentFilters.length > 0) setActiveFilter(currentFilters[0].slug);
  }, [moduleId]);

  useEffect(() => {
    localStorage.setItem("artorithm-ageGroup", ageGroup);
  }, [ageGroup]);

  const allGamesInFilter = gamesData[activeFilter] || [];
  const currentGames = allGamesInFilter.filter((game: any) => game.ages?.includes(ageGroup));

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/");
      } else {
        setUser(session.user);
        setTimeout(() => setIsPageLoading(false), 800);
      }
    };
    checkUser();
  }, [navigate]);

  const handleLogout = async () => {
    setIsPageLoading(true);
    await supabase.auth.signOut();
    setTimeout(() => { navigate("/", { replace: true }); }, 2000);
  };

  if (isPageLoading) return <FakeLoader />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={cn("min-h-screen transition-colors duration-500 font-corporate relative overflow-hidden", themeClasses.page)}>
      <FloatingShapes themeClasses={themeClasses} />

      <nav className={cn( "sticky top-0 z-50 w-full px-4 md:px-12 flex items-center justify-between border-b py-4 shadow-sm transition-colors", themeClasses.nav )}>
        <Link to="/kesfet" className="flex items-center gap-2 md:gap-3 group shrink-0">
          <div className="grid grid-cols-2 gap-0.5 md:gap-1 group-hover:rotate-12 transition-transform duration-300">
            <div className={cn("w-2.5 h-2.5 md:w-3.5 md:h-3.5", isDarkMode ? "bg-artorithm-purple-100" : "bg-artorithm-purple-300")} style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
            <div className={cn("w-2.5 h-2.5 md:w-3.5 md:h-3.5 rounded-tl-full", isDarkMode ? "bg-artorithm-yellow-100" : "bg-artorithm-yellow-200")} />
            <div className={cn("w-2.5 h-2.5 md:w-3.5 md:h-3.5", isDarkMode ? "bg-artorithm-purple-100" : "bg-artorithm-purple-300")} />
            <div className={cn("w-2.5 h-2.5 md:w-3.5 md:h-3.5 rounded-full", isDarkMode ? "bg-artorithm-purple-100" : "bg-artorithm-purple-300")} />
          </div>
          <span className={cn("text-lg md:text-3xl font-bold transition-colors", themeClasses.textPrimary)}> Artorithm </span>
        </Link>

        <div className="flex items-center gap-2 md:gap-4">
          <Button variant="ghost" size="icon" onClick={() => setIsDarkMode(!isDarkMode)} className={cn("rounded-full transition-all w-8 h-8 md:w-10 md:h-10", themeClasses.themeBtn)}>
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </Button>
          <div className={cn("hidden md:flex items-center gap-2 px-4 py-1.5 rounded-full border transition-colors", themeClasses.userPill)}>
            <User size={16} /> <span className="text-sm font-bold">{user?.user_metadata?.full_name || "Mert Calkan"}</span>
          </div>
          <div className="relative">
            <button onClick={() => setIsAgeSelectOpen(!isAgeSelectOpen)} className={cn("flex items-center gap-1 md:gap-2 pl-3 pr-2 md:pl-5 md:pr-4 py-1.5 md:py-2 rounded-full border text-xs md:text-sm font-bold transition-all min-w-[85px] md:min-w-[120px] justify-between shadow-sm", themeClasses.dropdownBtn)}>
              <span className="truncate">{ageGroup}</span> <ChevronDown size={12} className={cn("transition-transform duration-300 shrink-0", isAgeSelectOpen && "rotate-180")} />
            </button>
            <AnimatePresence>
              {isAgeSelectOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsAgeSelectOpen(false)} />
                  <motion.div initial={{ opacity: 0, y: -10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.95 }} className={cn("absolute top-full right-0 mt-3 w-full min-w-[110px] md:min-w-[130px] rounded-[1.2rem] md:rounded-[1.5rem] border shadow-2xl overflow-hidden z-20 p-1 md:p-1.5", themeClasses.dropdown)}>
                    {["3-4 yaş", "4-5 yaş", "5-6 yaş", "6-8 yaş"].map((option) => (
                      <button key={option} onClick={() => { setAgeGroup(option); setIsAgeSelectOpen(false); }} className={cn("w-full text-left px-3 py-2 md:px-4 md:py-2.5 text-xs md:text-sm font-bold rounded-lg md:rounded-xl transition-all mb-0.5 last:mb-0", ageGroup === option ? themeClasses.dropdownItemActive : themeClasses.dropdownItemHover)}>
                        {option}
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
          <Button onClick={handleLogout} className="rounded-full px-3 md:px-6 bg-artorithm-purple-300 hover:bg-artorithm-purple-200 text-white font-bold flex items-center gap-2 h-8 md:h-10 text-xs md:text-sm shadow-sm transition-all active:scale-95">
            <span className="hidden xs:inline">Çıkış Yap</span> <LogOut size={14} className="md:w-4 md:h-4" />
          </Button>
        </div>
      </nav>

      <main className="relative z-10 max-w-7xl mx-auto px-6 py-10">
        <div className="mb-8 flex flex-col items-start gap-6">
          <button onClick={() => navigate("/kesfet")} className={cn("flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm transition-all shadow-sm", themeClasses.backButton)}>
            <ArrowLeft size={18} /> Geri Dön
          </button>
          <div>
            <h2 className={cn("text-3xl md:text-5xl font-bold tracking-tight mb-3", themeClasses.textPrimary)}> {currentMeta.title} </h2>
            <p className={cn("text-base md:text-lg font-medium max-w-2xl", themeClasses.textSecondary)}> {currentMeta.description} </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mb-10">
          {currentFilters.map((filter: any) => (
            <button key={filter.id} onClick={() => setActiveFilter(filter.slug)} className={cn("px-5 py-2.5 rounded-full font-bold text-sm transition-all whitespace-nowrap shadow-sm", activeFilter === filter.slug ? themeClasses.filterActive : themeClasses.filterHover)}>
              {filter.title}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={activeFilter} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {currentGames.length > 0 ? (
              currentGames.map((item: any) => (
                <motion.div key={item.id} onClick={() => item.route && navigate(item.route)} whileHover={{ y: -8, transition: { duration: 0.1, ease: "linear" } }} className={cn("group cursor-pointer rounded-[2.5rem] overflow-hidden shadow-sm hover:shadow-xl flex flex-col h-[240px] border transition-all duration-300", themeClasses.cardBg)}>
                  <div className="h-[168px] shrink-0 p-2 flex items-center justify-center relative w-full overflow-hidden">
                    <img src={item.image} alt={item.title} className="w-full h-full object-cover rounded-[1.5rem] transform group-hover:scale-105 transition-transform duration-300 shadow-sm" />
                  </div>
                  <div className="flex-1 px-8 pb-4 flex flex-col justify-center">
                    <h3 className={cn("font-bold text-l mb-0.5 truncate", themeClasses.textPrimary)}> {item.title} </h3>
                    <p className={cn("text-xs font-semibold", themeClasses.textSecondary)}> {item.count} </p>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="col-span-full py-12 text-center">
                <p className={cn("text-lg font-medium", themeClasses.textSecondary)}> Bu kategoriye yakında yeni oyunlar eklenecek! </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </motion.div>
  );
};

export default GameModules;