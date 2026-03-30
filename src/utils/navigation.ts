// utils/navigation.ts
export const getLocalizedHash = (key: string, language: "tr" | "en") => {
  const map: Record<string, { tr: string; en: string }> = {
    home: { tr: "anasayfa", en: "home" },
    features: { tr: "ozellikler", en: "features" },
    blog: { tr: "blog", en: "blog" },
    faq: { tr: "sss", en: "faq" },
    contact: { tr: "iletisim", en: "contact" },
  };
  return map[key]?.[language] || key;
};