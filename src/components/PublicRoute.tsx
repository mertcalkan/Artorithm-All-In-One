import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";

export const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        // Oturum varsa milisaniyelik görüntü vermeden doğrudan yönlendir
        navigate("/kesfet", { replace: true });
      } else {
        setIsChecking(false);
      }
    };
    checkUser();
  }, [navigate]);

  if (isChecking) return <div className="min-h-screen bg-white" />;
  return <>{children}</>;
};