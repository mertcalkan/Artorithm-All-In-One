import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Hakkimizda } from "@/components/AboutSection";
import { Modullerimiz } from "@/components/OurModules";
import { InteractiveFeatures } from "@/components/InteractiveFeatures";
import { EnjoyableMaterials } from "@/components/EnjoyableMaterials";
import { FAQSection } from "@/components/FAQSection";
import { ContactSection } from "@/components/ContactSection";

const Landing = () => {
  const navigate = useNavigate();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        navigate("/kesfet", { replace: true });
      } else {
        setIsCheckingAuth(false);
      }
    };
    checkUser();
  }, [navigate]);

  if (isCheckingAuth) return <div className="min-h-screen bg-white" />;

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <Hero />
        <Hakkimizda />
        <Modullerimiz />
        <InteractiveFeatures />
        <EnjoyableMaterials />
        <FAQSection />
      </main>
      <ContactSection />
    </div>
  );
};

export default Landing;