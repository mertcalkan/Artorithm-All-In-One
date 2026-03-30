// src/data/targets.ts
export interface TargetCategory {
  slug: string;
  title: string;
  goal: string;
  valueDescription: string;
  image: string; // Dinamik resim yolu için yeni eklenen alan
  suitableModuleIds: string[];
}

export const targetsData: TargetCategory[] = [
  {
    slug: "anaokullari-icin",
    title: "Anaokulları İçin",
    goal: "Okul öncesi dönemdeki çocukların merak duygusunu teknolojiyle harmanlayarak bilişsel ve motor becerilerini zirveye taşımayı hedefliyoruz. Bu süreçte oyun temelli öğrenme modellerini kullanarak çocukların dünyayı güvenli bir şekilde keşfetmelerine kapı aralıyoruz.",
    valueDescription: "Anaokulu müfredatına tam uyumlu modüllerimizle, ekran süresini pasif bir izleme eyleminden çıkarıp aktif bir üretim ve öğrenme deneyimine dönüştürüyoruz. Eğitmenler için hazırladığımız gelişim panelleri ile her çocuğun potansiyelini veriye dayalı olarak takip etme imkanı sunuyoruz.",
    image: "/assets/learn-by-practice2.png", // Her kategoriye özel resim
    suitableModuleIds: ["bilissel-gelisim", "sanat-modulu" , "ingilizce-modulu"]
  },
  {
    slug: "okullar-icin",
    title: "Okullar İçin",
    goal: "Eğitim teknolojilerini sınıf içine entegre ederek hem interaktif hem de kalıcı öğrenme ortamları yaratmayı amaçlıyoruz. Geleneksel eğitim yöntemlerini hareket takibi ve dijital modüllerle destekleyerek dersleri daha eğlenceli hale getiriyoruz.",
    valueDescription: "Öğrencilerin odaklanma sürelerini artırırken, sosyal ve akademik gelişimlerine pedagojik açıdan güçlü katkılar sağlıyoruz. Müfredatla paralel ilerleyen içeriklerimiz sayesinde öğretmenlerin iş yükünü azaltıyor ve öğrencilerin derse katılım motivasyonunu en üst seviyeye çıkarıyoruz.",
    image: "/assets/okul-hero.png", 
    suitableModuleIds: ["bilissel-gelisim", "ingilizce-modulu", "matematik-modulu"]
  },
  {
    slug: "sanat-atolyeleri-icin",
    title: "Sanat Atölyeleri İçin",
    goal: "Sanatı dijitalle buluşturarak çocukların yaratıcılık sınırlarını zorlamasını sağlamak.",
    valueDescription: "Atölye çalışmalarını zenginleştiren interaktif sanat modüllerimizle, çocukların renk, form ve kompozisyon algısını eğlenceli oyunlarla geliştiriyoruz.",
    image: "/assets/kid-art.png",
    suitableModuleIds: ["sanat-modulu"]
  },
  {
    slug: "matematik-kurslari-icin",
    title: "Matematik Kursları İçin",
    goal: "Soyut matematik kavramlarını somutlaştırarak sayısal zekayı oyunla güçlendirmek.",
    valueDescription: "Karmaşık mantık işlemlerini hareketli oyunlara dönüştürerek matematiği korkulan bir ders olmaktan çıkarıp, keyifli bir keşif yolculuğu haline getiriyoruz.",
    image: "/assets/kid-math2.png",
    suitableModuleIds: ["matematik-modulu", "bilissel-gelisim"]
  },
  // src/data/targets.ts içindeki ilgili bölüm
{
  slug: "rehabilitasyon-merkezleri-icin",
  title: "Rehabilitasyon Merkezleri İçin",
  goal: "Özel gereksinimli çocukların dikkat sürelerini güçlendirerek, dürtüsel tepkilerini kontrol altına almalarını ve odaklanma becerilerini maksimize etmelerini hedefliyoruz. Bu süreçte, interaktif dijital modüllerle bilişsel gelişimi desteklerken bireyin dikkatini toplamasına yardımcı olacak oyunlaştırılmış bir ekosistem sunuyoruz.",
  valueDescription: "Dürtü kontrolü üzerine yoğunlaşan içeriklerimizle, bireylerin sabır ve öz-denetim mekanizmalarını bilimsel temelli yaklaşımlarla güçlendiriyoruz. Seansları daha ilgi çekici hale getirerek, uzmanların ilerleme süreçlerini anlık verilerle takip etmelerine ve dikkat dağınıklığını minimize etmelerine olanak tanıyoruz.",
  image: "/assets/kid-bored.png", 
  suitableModuleIds: ["bilissel-gelisim", "durtu-kontrol"] 
}
];