import { useState, useEffect } from "react";

export const useTheme = () => {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem("artorithm-theme");
    return savedTheme ? JSON.parse(savedTheme) : false;
  });

  useEffect(() => {
    localStorage.setItem("artorithm-theme", JSON.stringify(isDarkMode));
  }, [isDarkMode]);

  // TÜM UYGULAMANIN RENK PALETİ ARTIK TAILWIND DEĞİŞKENLERİ İLE YÖNETİLİYOR
  const themeClasses = {
    // Genel Arka Plan ve Metin (FakeLoader, Kesfet, DemoModules, GamePlayer vs.)
    page: isDarkMode ? "bg-artorithm-darkMode text-white" : "bg-[#f8f7ff] text-artorithm-black",
    textPrimary: isDarkMode ? "text-white" : "text-artorithm-black",
    textSecondary: isDarkMode ? "text-white/70" : "text-artorithm-grey",
    textHighlight: isDarkMode ? "text-white" : "text-artorithm-purple-300",

    // Üst Bar (Navbar) ve Menüler (Tailwind opacity özelliği "/90" sorunsuz çalışır)
    nav: isDarkMode ? "bg-artorithm-darkMode/90 border-white/10" : "bg-white/95 border-artorithm-purple-100",
    dropdown: isDarkMode ? "bg-artorithm-darkMode border-white/10" : "bg-white border-artorithm-purple-100",
    
    // Navbar İçi Butonlar ve Seçenekler
    themeBtn: isDarkMode ? "hover:bg-white/10 text-artorithm-yellow-300" : "hover:bg-black/5 text-gray-400",
    userPill: isDarkMode ? "border-white/20 bg-white/10 text-white" : "border-artorithm-purple-100 bg-artorithm-purple-100/30 text-artorithm-purple-300",
    dropdownBtn: isDarkMode ? "bg-white/10 border-white/20 text-white" : "bg-artorithm-purple-100/20 border-artorithm-purple-100 text-artorithm-purple-300",
    dropdownItemActive: isDarkMode ? "bg-white/20 text-white" : "bg-artorithm-purple-300 text-white",
    dropdownItemHover: isDarkMode ? "text-white/70 hover:bg-white/10" : "text-artorithm-grey hover:bg-artorithm-purple-100/20",

    // Geri Dön Butonu
    backButton: isDarkMode ? "bg-white/10 hover:bg-white/20 text-white" : "bg-white border border-artorithm-purple-100 text-artorithm-purple-300 hover:bg-artorithm-purple-100/20",

    // Arka Plandaki Yüzen Şekiller (Floating Shapes)
    shapeBorderPrimary: isDarkMode ? "border-artorithm-purple-100/20" : "border-artorithm-purple-100/40",
    shapeBgYellow: isDarkMode ? "bg-artorithm-yellow-100/10" : "bg-artorithm-yellow-100/25",
    shapeTextPurple: isDarkMode ? "text-artorithm-purple-200/15" : "text-artorithm-purple-200/35",
    shapeBorderYellow: isDarkMode ? "border-artorithm-yellow-200/10" : "border-artorithm-yellow-200/30",

    // Oyun Sayfaları (DemoModules) Filtreleri ve Oyun Kartları (Swap renkleri)
    cardBg: isDarkMode ? "border-white/10 bg-artorithm-darkMode-card" : "border-transparent bg-[#eceafc]",
    filterActive: isDarkMode ? "bg-white text-artorithm-darkMode" : "bg-artorithm-purple-300 text-white",
    filterHover: isDarkMode ? "bg-white/10 text-white/80 hover:bg-white/20" : "bg-artorithm-purple-100/30 border border-artorithm-purple-100 text-artorithm-purple-300 hover:bg-artorithm-purple-100/60",
  };

  return { isDarkMode, setIsDarkMode, themeClasses };
};