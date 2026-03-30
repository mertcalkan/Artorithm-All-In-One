// src/data/gamesData.ts

// MODÜL METADATASI
export const moduleMeta: Record<string, { title: string; description: string }> = {
  ingilizce: {
    title: "İngilizce",
    description: "Eğlenceli ve interaktif yöntemlerle temel dil becerileri.",
  },
  "cocuk-gelisim": {
    title: "Çocuk Gelişimi",
    description: "Zeka ve mantık becerilerini artıran oyunlar.",
  },
  kinestetik: {
    title: "Kinestetik Öğrenme",
    description: "Hareket ederek öğrenmeyi sağlayan aktif oyunlar.",
  },
  sanat: {
    title: "Sanat",
    description: "Hayal gücünü ve sanatsal ifadeyi özgür bırakan atölyeler.",
  },
};

// FİLTRE KATEGORİLERİ
export const filterCategories: Record<string, any> = {
  ingilizce: [
    { id: 1, title: "Okuma Becerileri", slug: "okuma-becerileri" },
  ],
  "cocuk-gelisim": [
    { id: 1, title: "Mantıksal Düşünme", slug: "sayisal-mantik" },
    { id: 2, title: "Görsel ve Şekil Tanıma", slug: "gorsel-sekil-tanima" },
    { id: 3, title: "Hafıza ve Puzzle", slug: "hafiza-puzzle" },
    // { id: 4, title: "Duygusal Algı", slug: "duygusal-kavramsal" }
  ],
  kinestetik: [
    { id: 1, title: "Gövde Kontrolü", slug: "govde-kontrolu" },
    { id: 2, title: "El ve Parmak Takibi", slug: "el-takibi" },
    { id: 3, title: "Kamera Etkileşimi", slug: "kamera-etkilesimi" },
  ],
  sanat: [
    { id: 1, title: "Van Gogh", slug: "van-gogh" },
    { id: 2, title: "Jackson Pollock", slug: "pollock" },
    { id: 3, title: "Keith Haring", slug: "keith-haring" },
    { id: 4, title: "Picasso", slug: "picasso" },
    { id: 5, title: "Andy Warhol", slug: "andy-warhol" },
    { id: 6, title: "Piet Mondrian", slug: "mondrian" },
    { id: 7, title: "Kandinsky", slug: "kandinsky" },
  ],
};

// OYUN LİSTESİ
export const gamesData: Record<string, any> = {
  // --- ÇOCUK GELİŞİMİ ---
  "sayisal-mantik": [
    { id: 1, title: "Azlık Çokluk", count: "Karşılaştırma", image: "/assets/mantiksal-dusunme.png", route: "/oyun-basla/cocuk-gelisim/azlik-cokluk", ages: ["3-4 yaş", "4-5 yaş"] },
    { id: 2, title: "Kıyaslama", count: "Ölçme", image: "/assets/kids-learn.jpg", route: "/oyun-basla/cocuk-gelisim/kiyaslama-olcme-ve-karsilastirma", ages: ["3-4 yaş"] },
    { id: 3, title: "Obje Sayma", count: "Sayma Becerisi", image: "/assets/child-discovering.png", route: "/oyun-basla/cocuk-gelisim/obje-sayma", ages: ["3-4 yaş", "4-5 yaş", "5-6 yaş"] },
    { id: 4, title: "Ritmik Sayma", count: "Sıralı Sayma", image: "/assets/mantiksal-dusunme.png", route: "/oyun-basla/cocuk-gelisim/ritmik-sayma", ages: ["3-4 yaş", "4-5 yaş"] },
    { id: 5, title: "Büyüklük Sıralama", count: "Sıralama", image: "/assets/kids-learn.jpg", route: "/oyun-basla/cocuk-gelisim/buyukluk-siralama", ages: ["4-5 yaş"] },
    { id: 6, title: "Nesne Artırma Azaltma", count: "Temel İşlemler", image: "/assets/child-discovering.png", route: "/oyun-basla/cocuk-gelisim/nesneleri-artirma-azaltma", ages: ["4-5 yaş"] },
    { id: 7, title: "Toplama Çıkarma", count: "Matematik", image: "/assets/mantiksal-dusunme.png", route: "/oyun-basla/cocuk-gelisim/toplama-cikarma", ages: ["4-5 yaş", "5-6 yaş"] },
    { id: 8, title: "Sayı Söyleme", count: "Rakam Tanıma", image: "/assets/kids-learn.jpg", route: "/oyun-basla/cocuk-gelisim/sayi-soyleme", ages: ["5-6 yaş"] },
  ],
  "gorsel-sekil-tanima": [
    { id: 101, title: "Örüntüyü Bozan Şekil", count: "Görsel Dikkat", image: "/assets/child-shape.jpg", route: "/oyun-basla/cocuk-gelisim/oruntuyu-bozan-sekli-bulma", ages: ["3-4 yaş"] },
    { id: 102, title: "Prepositions", count: "Konum Algısı", image: "/assets/child-discovering1.png", route: "/oyun-basla/cocuk-gelisim/prepositions", ages: ["3-4 yaş"] },
    { id: 103, title: "Renge Göre Sınıflandırma", count: "Kategorizasyon", image: "/assets/child-shape.jpg", route: "/oyun-basla/cocuk-gelisim/renge-gore-siniflandirma", ages: ["3-4 yaş"] },
    { id: 104, title: "Nesneleri Sınıflandırma", count: "Türe Göre", image: "/assets/child-discovering1.png", route: "/oyun-basla/cocuk-gelisim/nesneleri-siniflandirma", ages: ["4-5 yaş"] },
    { id: 105, title: "Şekil Eşleştirme", count: "Görsel Algı", image: "/assets/child-shape.jpg", route: "/oyun-basla/cocuk-gelisim/sekil-tanima-eslestirme", ages: ["3-4 yaş"] },
    { id: 107, title: "Örüntü Tamamlama", count: "Sıralama Algısı", image: "/assets/child-shape.jpg", route: "/oyun-basla/cocuk-gelisim/oruntuyu-tamamlama", ages: ["4-5 yaş"] },
    { id: 108, title: "Büyük Şekil Yapma", count: "Parçadan Bütüne", image: "/assets/child-discovering1.png", route: "/oyun-basla/cocuk-gelisim/sekillerden-daha-buyuk-sekil-yapma", ages: ["4-5 yaş"] },
    { id: 109, title: "Şekilleri Oluşturma", count: "Çizim ve Algı", image: "/assets/child-shape.jpg", route: "/oyun-basla/cocuk-gelisim/sekilleri-olusturma", ages: ["4-5 yaş"] },
    { id: 110, title: "Yarımdan Bütüne", count: "Tamamlama", image: "/assets/child-shape.jpg", route: "/oyun-basla/cocuk-gelisim/yarimdan-butune", ages: ["4-5 yaş"] },
  ],
  "hafiza-puzzle": [
    { id: 201, title: "Yapboz", count: "Parça Birleştirme", image: "/assets/child-playing-puzzle.jpg", route: "/oyun-basla/cocuk-gelisim/yapboz", ages: ["3-4 yaş", "4-5 yaş"] },
    { id: 202, title: "Eksik Parçayı Bul", count: "Görsel Hafıza", image: "/assets/child-playing-puzzle.jpg", route: "/oyun-basla/cocuk-gelisim/yapboz-eksik-parcayi-bulma", ages: ["3-4 yaş"] },
  ],

  // --- İNGİLİZCE ---
  "okuma-becerileri": [
    { id: 501, title: "Balon Patlatma", count: "ABC Game", image: "/assets/kids-learn.jpg", route: "/oyun-basla/ingilizce/balon-patlatma", ages: ["3-4 yaş"] },
    { id: 502, title: "Numbers", count: "Learning", image: "/assets/kids-learn.jpg", route: "/oyun-basla/ingilizce/sayilar", ages: ["3-4 yaş"] },
    { id: 503, title: "Animals", count: "Vocabulary", image: "/assets/kids-learn.jpg", route: "/oyun-basla/ingilizce/hayvanlar", ages: ["4-5 yaş"] },
    { id: 504, title: "Emotions", count: "Facial Expressions", image: "/assets/child-emotions.png", route: "/oyun-basla/ingilizce/yuz-ifadeleriyle-duygular", ages: ["4-5 yaş"] },
    { id: 505, title: "Bridge Rescue", count: "Interactive", image: "/assets/child-discovering.png", route: "/oyun-basla/ingilizce/kopru-ile-obje-kurtarma", ages: ["5-6 yaş"] },
  ],

  // --- KİNESTETİK ÖĞRENME ---
  "govde-kontrolu": [
    { id: 601, title: "Top Yakalama", count: "Vücut Pozisyonu", image: "/assets/game-thumbnails/body-pose-ball.png", route: "/oyun-basla/kinestetik/vucut-pozisyonuna-gore-top-yakalama", ages: ["3-4 yaş"] },
    { id: 604, title: "Lava Kaçış", count: "Zemin Kontrolü", image: "/assets/game-thumbnails/lavadan-kacis.png", route: "/oyun-basla/kinestetik/vucut-konumuna-gore-floor-lava-kacis-oyunu", ages: ["4-5 yaş"] },
    { id: 605, title: "Meyve Sepeti", count: "Vücut Kontrolü", image: "/assets/game-thumbnails/meyveleri-yakala.png", route: "/oyun-basla/kinestetik/sepete-meyve-ekleme-vucut-kontrolu", ages: ["4-5 yaş"] },
    { id: 606, title: "Body Pose", count: "Doğru Hayvanı Seç", image: "/assets/game-thumbnails/hayvanlari-taniyalim.png", route: "/oyun-basla/kinestetik/body-pose-cat-or-dog-voice", ages: ["4-5 yaş"] },
    { id: 607, title: "Flappy Bird", count: "Kanat Çırpma", image: "/assets/game-thumbnails/wingman.png", route: "/oyun-basla/kinestetik/flappy-bird-kanat-cirpmali", ages: ["5-6 yaş"] },
    
  ],
  "el-takibi": [
    { id: 701, title: "Kameralı Puzzle", count: "AR Etkileşimi", image: "/assets/game-thumbnails/yapboz-tamamla.png", route: "/oyun-basla/kinestetik/kamerali-puzzle-guncel", ages: ["3-4 yaş"] },
    { id: 701, title: "Balon Patlatma", count: "Parmak Takibi", image: "/assets/game-thumbnails/balon-patlatma-oyunu.png", route: "/oyun-basla/kinestetik/balon-patlatma-oyunu", ages: ["3-4 yaş"] },
    { id: 703, title: "Kameralı Top Tutma", count: "Koordinasyon", image: "/assets/game-thumbnails/toplari-yakala.png", route: "/oyun-basla/kinestetik/kamera-etkilesimli-top-tutma", ages: ["3-4 yaş"] },
    { id: 704, title: "Basketbol", count: "Parmak Kontrolü", image: "/assets/game-thumbnails/parmak-kontroluyle-basketbol.png", route: "/oyun-basla/kinestetik/parmak-kontroluyle-basketbol", ages: ["3-4 yaş"] },
    { id: 705, title: "Gündüz Gece", count: "Vücut kontrolü", image: "/assets/game-thumbnails/gunduz-gece.png", route: "/oyun-basla/kinestetik/parmak-pozisyonuna-gore-gunduz-gece", ages: ["4-5 yaş"] },
    { id: 707, title: "Araba Sürme", count: "El Takibi", image: "/assets/game-thumbnails/yumruk-kontroluyle-araba-surme.png", route: "/oyun-basla/kinestetik/el-takibi-ile-araba-surme-js", ages: ["4-5 yaş"] },
    { id: 708, title: "Bulut ve Yağmur", count: "El Takibi", image: "/assets/game-thumbnails/yagmur-yagdirmaca.png", route: "/oyun-basla/kinestetik/el-takipli-bulut-yagmur-oyunu", ages: ["4-5 yaş"] },
    { id: 710, title: "Minecraft", count: "El Takibi", image: "/assets/game-thumbnails/el-kontroluyle-minecraft.png", route: "/oyun-basla/kinestetik/el-takibiyle-minecraft", ages: ["5-6 yaş"] },
    { id: 711, title: "Çalışan Kukla", count: "El Takibi", image: "/assets/game-thumbnails/kuklayi-oynat.png", route: "/oyun-basla/kinestetik/el-takipli-kukla-calisan", ages: ["5-6 yaş"] },
    { id: 712, title: "Eşya Serüveni", count: "El Takibi", image: "/assets/game-thumbnails/esya-seruveni.png", route: "/oyun-basla/kinestetik/hangi-obje-nerede-kullanilir", ages: ["5-6 yaş"] },
    { id: 713, title: "Topu Kurtar", count: "El Takibi", image: "/assets/game-thumbnails/eldivenle-top-kurtar.png", route: "/oyun-basla/kinestetik/el-takibiyle-eldivenle-top-tutma", ages: ["4-5 yaş"] },
    { id: 714, title: "Dart", count: "Parmak Kontrolü", image: "/assets/game-thumbnails/etkilesimli-dart.png", route: "/oyun-basla/kinestetik/kamera-etkilesimli-dart", ages: ["3-4 yaş"] },
    { id: 715, title: "Sepeti Doldur", count: "Parmak Kontrolü", image: "/assets/game-thumbnails/sepeti-doldur.png", route: "/oyun-basla/kinestetik/el-imlecli-meyve-toplama", ages: ["3-4 yaş"] },
    { id: 716, title: "Uçan Meyveleri Avla", count: "El Takibi", image: "/assets/game-thumbnails/ucan-meyveleri-topla.png", route: "/oyun-basla/kinestetik/ucan-meyveleri-avla", ages: ["3-4 yaş"] }
  ],
  "kamera-etkilesimi": [
    { id: 801, title: "Top Tutma", count: "Etkileşimli", image: "/assets/game-thumbnails/yayli-top-firlatma.png", route: "/oyun-basla/kinestetik/etkilesimli-top-tutma", ages: ["3-4 yaş"] },
    { id: 803, title: "Nesneyi göster", count: "3D Kamera", image: "/assets/game-thumbnails/objeleri-goster.png", route: "/oyun-basla/kinestetik/ekrana-nesne-goster", ages: ["3-4 yaş"] },
    { id: 806, title: "Renk göster", count: "3D Kamera", image: "/assets/game-thumbnails/renkleri-goster.png", route: "/oyun-basla/kinestetik/ekrana-renk-goster", ages: ["4-5 yaş"] },
    { id: 807, title: "Cloud Jumper", count: "Kamera Etkileşimi", image: "/assets/game-thumbnails/cloud-jumper.png", route: "/oyun-basla/kinestetik/su-damlalari-etkilesimli-oyun", ages: ["5-6 yaş"] },
    { id: 808, title: "Etkileşimli Hokey", count: "Kamera Etkileşimi", image: "/assets/game-thumbnails/etkilesimli-hokey.png", route: "/oyun-basla/kinestetik/etkilesimli-hokey", ages: ["5-6 yaş"] },
    { id: 809, title: "Vücut Kontrolüyle Uçuş", count: "Kamera Etkileşimi", image: "/assets/game-thumbnails/vucut-kontroluyle-ucus.png", route: "/oyun-basla/kinestetik/vucut-kontroluyle-ucus", ages: ["5-6 yaş"] },
     { id: 810, title: "Muzları Yakala", count: "Kamera Etkileşimi", image: "/assets/game-thumbnails/maymunla-muzu-yakala.png", route: "/oyun-basla/kinestetik/maymunla-muzu-yakala", ages: ["5-6 yaş"] },
  ],

  // --- SANAT MODÜLÜ ---
  "van-gogh": [
    { id: 901, title: "Van Gogh Legofy", count: "Pinch ile Lego Dünyası", image: "/assets/vangogh-portrait.webp", route: "/oyun-basla/sanat/van-gogh-legofy", ages: ["3-4 yaş", "4-5 yaş", "5-6 yaş"] },
  ],
  "pollock": [
    { id: 902, title: "Pollock Boyama", count: "Dokunmatik Soyut Sanat", image: "/assets/Pollock.webp", route: "/oyun-basla/sanat/pollock-painting", ages: ["3-4 yaş", "4-5 yaş", "5-6 yaş"] },
  ],
  "keith-haring": [
    { id: 903, title: "Vücut Pozu", count: "Haring Figürü Ol", image: "/assets/keith-haring.jpg", route: "/oyun-basla/sanat/keith-haring", ages: ["4-5 yaş", "5-6 yaş"] },
    { id: 904, title: "Puppet Master", count: "El ile Kukla Yönet", image: "/assets/Haring.webp", route: "/oyun-basla/sanat/puppet-master-page", ages: ["3-4 yaş", "4-5 yaş", "5-6 yaş"] },
    { id: 905, title: "Fall Pinch", count: "Figürleri Uçur", image: "/assets/haring-heart.png", route: "/oyun-basla/sanat/fall-pinch", ages: ["3-4 yaş", "4-5 yaş", "5-6 yaş"] },
  ],
  "picasso": [
    { id: 906, title: "Kübizm Filtresi", count: "Picasso Yüzü Oluştur", image: "/assets/picasso-portrait.jpg", route: "/oyun-basla/sanat/cubist-face", ages: ["3-4 yaş", "4-5 yaş", "5-6 yaş"] },
  ],
  "andy-warhol": [
    { id: 907, title: "Pop Art Parlama", count: "Objeleri Keşfet", image: "/assets/andy-warhol-portrait.webp", route: "/oyun-basla/sanat/pop-art", ages: ["3-4 yaş", "4-5 yaş", "5-6 yaş"] },
  ],
  "mondrian": [
    { id: 908, title: "Mondrian Kompozisyonu", count: "Pinch ile Eser Yarat", image: "/assets/Kandinsky.jpg", route: "/oyun-basla/sanat/mondrian-composition", ages: ["5-6 yaş"] },
  ],
  "kandinsky": [
    { id: 909, title: "Sesli Kandinsky", count: "Renklerin Sesi", image: "/assets/kandinsly-portrait.jpg", route: "/oyun-basla/sanat/kandinsky-sound", ages: ["3-4 yaş", "4-5 yaş", "5-6 yaş"] },
  ]
};