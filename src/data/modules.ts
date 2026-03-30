export interface Module {
  id: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  features: string[];
  image: string;
  accent: string;
  status: "active" | "soon";
}

export const modulesData: Module[] = [
  {
    id: "bilissel-gelisim",
    title: "Bilişsel Çocuk Gelişim Modülü",
    shortDescription: "Dikkat, hafıza ve mantık becerilerini güçlendiren interaktif içerikler.",
    fullDescription: "Bu modül, çocukların zihinsel süreçlerini oyun yoluyla keşfetmelerini sağlar. Dikkat testleri, hafıza kartları ve mantıksal akıl yürütme oyunları ile bilişsel kapasiteyi eğlenceli bir şekilde artırmayı hedefler.",
    features: ["3-6 Yaş İçin her yaş aralığına özel oyunlar", "Milli Eğitim Bakanlığı Bilişsel Gelişim kazanımına uygun", "Çocuk Gelişim uzmanlarıyla geliştirildi"],
    image: "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&q=80&w=1200",
    accent: "bg-[#DEC8FE]",
    status: "active"
  },
  {
    id: "durtu-kontrol",
    title: "Dürtü Kontrol Modülü",
    shortDescription: "Öz denetim ve odaklanma becerilerini geliştiren pedagojik oyunlar.",
    fullDescription: "Dürtü Kontrol Modülü, çocukların ani tepkilerini yönetmeyi ve sabırlı olmayı öğrendikleri özel bir deneyim sunar. Pedagojik oyunlar eşliğinde öz denetim becerileri geliştirilir.",
    features: ["Sabır Egzersizleri", "Duygu Yönetimi", "Odaklanma Pratikleri"],
    image: "https://images.unsplash.com/photo-1485546246426-74dc88dec4d9?auto=format&fit=crop&q=80&w=1200",
    accent: "bg-emerald-500",
    status: "active"
  },
  {
    id: "sanat-modulu",
    title: "Sanat Modülü",
    shortDescription: "Hayal gücünü besleyen dijital boyama ve yaratıcılık aktiviteleri.",
    fullDescription: "Sanat Modülü, çocukların hayal gücünü besleyen etkileşimleri , sanat akımlarının kontrollü oyunlaştırmayla entegrasyonu ve yaratıcılık aktiviteleri ile sanatsal becerilerini keşfetmelerini sağlar.",
    features: ["Sanat akımlarının eğlenceli hali", "Yaratıcılığı destekleyici", "Sanat eğitmenleriyle iş birliği içinde hazırlandı"],
    image: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&q=80&w=1200",
    accent: "bg-rose-500",
    status: "active"
  },
  {
    id: "ingilizce-modulu",
    title: "İngilizce Modülü",
    shortDescription: "Eğlenceli karakterler eşliğinde temel dil ve konuşma pratikleri.",
    fullDescription: "İngilizce Modülü, eğlenceli karakterler eşliğinde çocukların temel dil becerilerini ve konuşma pratiklerini oyunlaştırarak öğrenmelerine yardımcı olur.",
    features: ["Temel Kelimeler", "3-8 yaş çocuklar için uygun", "Kamera etkileşlimli"],
    image: "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=1200",
    accent: "bg-teal-500",
    status: "active"
  },
  {
    id: "matematik-modulu",
    title: "Matematik Modülü",
    shortDescription: "Sayılar dünyasını keşfedeceğimiz modülümüz yakında sizlerle!",
    fullDescription: "Sayılar dünyasını keşfedeceğimiz bu modül yakında sizlerle olacak!",
    features: ["Oyunlaştırılmış Matematik konseptleri", "Hikayeli yaratıcı senaryolar", "İlkokul - Ortaokul seviyesi için özel olarak tasarlandı"],
    image: "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&q=80&w=1200",
    accent: "bg-slate-400",
    status: "soon"
  }
];