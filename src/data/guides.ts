export interface GuideContent {
  type: "paragraph" | "image";
  text?: string;
  src?: string;
  alt?: string;
}

export interface Guide {
  id: string;
  title: string;
  description: string;
  image: string;
  accent: string;
  isPremium?: boolean; // Premium kontrolü
  content: GuideContent[];
}

export const guidesData: Guide[] = [
  {
    id: "mobil-uygulama-olarak-kullanma",
    title: "Artorithm'i Mobil Uygulama Olarak Kullanma",
    description: "Artorithm'i mobil veya tablet cihazınızda nasıl kullanabilirsiniz?",
    image: "/assets/hero-images/family-playing-games.jpg",
    accent: "bg-[#DEC8FE]",
    content: [
      { type: "paragraph", text: "Artorithm'i mobil cihazınızda uygulama gibi kullanmak için 'Ana Ekrana Ekle' özelliğinden yararlanabilirsiniz." },
      { type: "image", src: "/assets/hero-images/kid-playing-letters.jpg", alt: "Mobil kullanım görseli" },
      { type: "paragraph", text: "Safari veya Chrome tarayıcınızın ayarlar menüsünden 'Ana Ekrana Ekle' butonuna basarak logoyu telefonunuza taşıyabilirsiniz." },
     { type: "image", src: "/assets/hero-images/kid-playing-letters.jpg", alt: "Mobil kullanım görseli" },
    ]
  },
  {
    id: "sistem-gereksinimleri",
    title: "Sistem Gereksinimleri",
    description: "Kamera etkileşimli modülleri kullanabilmek için gerekli sistem gereksinimleri.",
    image: "/assets/hero-images/kid-with-teacher.jpg",
    accent: "bg-[#704FE6]",
    content: [
      { type: "paragraph", text: "Etkileşimli modüllerimiz gerçek zamanlı hareket takibi yaptığı için tarayıcınızın kamera erişimine izin vermeniz gerekmektedir." },
      { type: "paragraph", text: "Önerilen tarayıcılar: Google Chrome (V80+), Safari (14+) veya Microsoft Edge." }
    ]
  },
  {
    id: "uygulamada-kontrolleri-yonetme",
    title: "Uygulamada Kontrolleri Yönetme",
    description: "Kamera kaynağını / yön tuşlarını başka bir cihazdan yöneterek uygulamayı kullanma rehberi.",
    image: "/assets/hero-images/kid-playing-number.png",
    accent: "bg-[#FFD25D]",
    isPremium: true, // Premium olarak işaretlendi
    content: [
      { type: "paragraph", text: "Premium bir özellik olan uzaktan kontrol paneli sayesinde, uygulamayı bir televizyonda açıp komutları telefonunuzdan gönderebilirsiniz." },
      { type: "image", src: "/assets/hero-images/kid-playing-number.png", alt: "Kontrol paneli yönetimi" },
      { type: "paragraph", text: "Aynı hesapla iki cihazda oturum açtıktan sonra 'Yönetici Modu'nu aktif ederek yön tuşlarını kullanmaya başlayabilirsiniz." }
    ]
  }
];