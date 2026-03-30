import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";

const GoogleIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <g transform="matrix(1, 0, 0, 1, 27.009001, -39.23851)">
      <path fill="#4285F4" d="M -3.264 51.509 C -3.264 50.719 -3.334 49.969 -3.454 49.239 L -14.754 49.239 L -14.754 53.749 L -8.284 53.749 C -8.574 55.229 -9.424 56.479 -10.684 57.329 L -10.684 60.329 L -6.824 60.329 C -4.564 58.239 -3.264 55.159 -3.264 51.509 Z" />
      <path fill="#34A853" d="M -14.754 63.239 C -11.514 63.239 -8.804 62.159 -6.824 60.329 L -10.684 57.329 C -11.764 58.049 -13.134 58.489 -14.754 58.489 C -17.884 58.489 -20.534 56.379 -21.484 53.529 L -25.464 53.529 L -25.464 56.619 C -23.494 60.539 -19.444 63.239 -14.754 63.239 Z" />
      <path fill="#FBBC05" d="M -21.484 53.529 C -21.734 52.809 -21.864 52.039 -21.864 51.239 C -21.864 50.439 -21.734 49.669 -21.484 48.949 L -21.484 45.859 L -25.464 45.859 C -26.284 47.479 -26.754 49.299 -26.754 51.239 C -26.754 53.179 -26.284 54.999 -25.464 56.619 L -21.484 53.529 Z" />
      <path fill="#EA4335" d="M -14.754 43.989 C -12.984 43.989 -11.424 44.599 -10.174 45.789 L -6.704 42.319 C -8.804 40.359 -11.514 39.239 -14.754 39.239 C -19.444 39.239 -23.494 41.939 -25.464 45.859 L -21.484 48.949 C -20.534 46.099 -17.884 43.989 -14.754 43.989 Z" />
    </g>
  </svg>
);

const Auth = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [birthYear, setBirthYear] = useState("");

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        navigate("/kesfet", { replace: true });
      } else {
        setIsCheckingAuth(false);
      }
    };
    checkSession();
  }, [navigate]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      toast({ title: "Giriş Hatası", description: "Email veya şifre hatalı.", variant: "destructive" });
      setLoading(false);
    } else {
      navigate("/kesfet");
    }
  };

  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/kesfet` }
    });
    if (error) toast({ title: "Google Giriş Hatası", description: error.message, variant: "destructive" });
  };

  if (isCheckingAuth) return <div className="min-h-screen bg-gray-50" />;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-6 sm:px-6 lg:px-8 font-corporate relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div className="absolute w-[30vw] h-[30vw] bg-artorithm-purple-300/15 top-[-5%] left-[-10%]" animate={{ rotate: [25, 40, 25], y: [0, "2vh", 0] }} transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }} style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
      </div>
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <Link to="/" className="flex items-center justify-center gap-3 mb-6 group">
          <div className="grid grid-cols-2 gap-1 group-hover:rotate-12 transition-transform duration-300">
            <div className="w-4 h-4 bg-artorithm-purple-300" style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
            <div className="w-4 h-4 rounded-tl-full bg-artorithm-yellow-200" />
            <div className="w-4 h-4 bg-artorithm-purple-300" />
            <div className="w-4 h-4 rounded-full bg-artorithm-purple-300" />
          </div>
          <span className="text-3xl font-bold text-artorithm-black">Artorithm</span>
        </Link>
      </div>
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-white py-8 px-4 shadow-xl border border-gray-100 sm:rounded-[2.5rem] sm:px-10">
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8 bg-gray-100 rounded-2xl p-1">
              <TabsTrigger value="login" className="rounded-xl font-bold data-[state=active]:bg-white">Giriş Yap</TabsTrigger>
              <TabsTrigger value="signup" className="rounded-xl font-bold data-[state=active]:bg-white">Kayıt Ol</TabsTrigger>
            </TabsList>
            <TabsContent value="login" className="space-y-6">
              <Button onClick={handleGoogleLogin} variant="outline" className="w-full h-12 rounded-2xl border-2 flex items-center gap-3 font-semibold">
                <GoogleIcon className="w-5 h-5" /> Google ile Giriş Yap
              </Button>
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-gray-200"></span></div>
                <div className="relative flex justify-center text-sm uppercase"><span className="bg-white px-4 text-gray-400 font-medium">Veya email ile devam et</span></div>
              </div>
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label>E-posta Adresi</Label>
                  <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="adiniz@mail.com" required className="h-12 rounded-xl border-2" />
                </div>
                <div className="space-y-2">
                  <Label>Şifre</Label>
                  <Input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="••••••••" required className="h-12 rounded-xl border-2" />
                </div>
                <Button disabled={loading} className="w-full h-12 rounded-2xl bg-artorithm-purple-300 hover:bg-artorithm-purple-200 font-bold">
                  {loading ? "Giriş Yapılıyor..." : "Giriş Yap"}
                </Button>
              </form>
            </TabsContent>
            <TabsContent value="signup" className="space-y-4">
               {/* Kayıt Ol formu buraya gelecek... */}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default Auth;