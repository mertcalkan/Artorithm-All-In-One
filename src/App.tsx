import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Landing from "./pages/Landing";
import NotFound from "./pages/NotFound";
import { ModuleDetail } from "./pages/ModuleDetail";
import { ScrollToTop } from "@/components/ScrollToTop";
import { TargetDetail } from "@/pages/TargetDetail";
import { useEffect, useState } from "react";
import GuidePage from "./pages/Guide";
import GuideDetailPage from "./pages/GuideDetail";
import Auth from "./pages/Auth";  
import Kesfet from "./pages/Kesfet";
import { supabase } from "@/lib/supabase";
import { GameModules } from "./pages/DemoModules";
import { GamePlayer, ReactGameEmbed } from "./pages/GamePlayer";

const queryClient = new QueryClient();

const ScrollToHashElement = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const timeoutId = setTimeout(() => {
        const element = document.getElementById(hash.replace("#", ""));
        if (element) element.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
      return () => clearTimeout(timeoutId);
    } else { window.scrollTo(0, 0); }
  }, [pathname, hash]);
  return null;
};

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const [isChecking, setIsChecking] = useState(true);
  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) navigate("/kesfet", { replace: true });
      else setIsChecking(false);
    };
    checkUser();
  }, [navigate]);
  if (isChecking) return <div className="min-h-screen bg-white" />;
  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToHashElement />
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<PublicRoute><Landing /></PublicRoute>} />
            <Route path="/rehber" element={<PublicRoute><GuidePage /></PublicRoute>} />
            <Route path="/giris" element={<PublicRoute><Auth /></PublicRoute>} />
            <Route path="/kesfet" element={<Kesfet />} />
            <Route path="/oyunlar/:id" element={<GameModules />} />
            <Route path="/modul/:id" element={<ModuleDetail />} />
            <Route path="/hedef/:slug" element={<TargetDetail />} />
            <Route path="/rehber/:id/" element={< GuideDetailPage />} />
            
            {/* GÜNCELLENEN ROTA: Artık moduleId bilgisini de alıyor */}
            <Route path="/oyun-basla/:moduleId/:gameSlug" element={<GamePlayer />} />
            <Route path="/embed/react-game/:gameSlug" element={<ReactGameEmbed />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;