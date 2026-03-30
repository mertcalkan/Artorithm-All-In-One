import os
import shutil

# Kinestetik oyunların ana dizini
BASE_DIR = r"D:\Vs Code\Github\Artorithm-All-In-One\public\games\kinestetik"

# Mevcut klasör kategorileri
AGE_FOLDERS = ["36-48", "48-60", "60-72"]

# gamesData.ts verisinden çıkarılan Oyun Adı (Slug) -> Hedef Yaş Kategorisi eşleştirmesi
GAME_MAPPINGS = {
    # 3-4 yaş -> 36-48
    "vucut-pozisyonuna-gore-top-yakalama": "36-48",
    "vucut-ve-el-pozisyonuna-gore-toplari-dagitma": "36-48",
    "flip-coin-body-position": "36-48",
    "kamerali-puzzle-guncel": "36-48",
    "el-takibiyle-robot-hareket-ettirme": "36-48",
    "kamera-etkilesimli-top-tutma": "36-48",
    "parmak-kontroluyle-basketbol": "36-48",
    "etkilesimli-top-tutma": "36-48",
    "ufleyerek-kara-hindiba-hareket-ettirme": "36-48",
    "ekrana-nesne-goster": "36-48",

    # 4-5 yaş -> 48-60
    "vucut-konumuna-gore-floor-lava-kacis-oyunu": "48-60",
    "sepete-meyve-ekleme-vucut-kontrolu": "48-60",
    "body-pose-cat-or-dog-voice": "48-60",
    "parmak-pozisyonuna-gore-gunduz-gece": "48-60",
    "el-hareketleriyle-3d-maskot-googly": "48-60",
    "el-takibi-ile-araba-surme-js": "48-60",
    "el-takipli-bulut-yagmur-oyunu": "48-60",
    "goz-takipli-kedi-koruma-oyunu": "48-60",
    "kamera-etkilesimi-ile-kafa-topu": "48-60",
    "ekrana-renk-goster": "48-60",

    # 5-6 yaş -> 60-72
    "flappy-bird-kanat-cirpmali": "60-72",
    "vucut-takipli-futbol-oyunu": "60-72",
    "el-hareketleriyle-nokta-yakalama": "60-72",
    "el-takibiyle-minecraft": "60-72",
    "el-takipli-kukla-calisan": "60-72",
    "hangi-obje-nerede-kullanilir": "60-72",
    "su-damlalari-etkilesimli-oyun": "60-72",
    "etkilesimli-hokey": "60-72",
    "vucut-kontroluyle-ucus": "60-72",
}

def organize_folders():
    print("Oyun klasörleri düzenleniyor...\n" + "-"*40)
    moved_count = 0
    
    # 36-48, 48-60 ve 60-72 klasörlerini sırayla gez
    for current_age in AGE_FOLDERS:
        current_dir = os.path.join(BASE_DIR, current_age)
        
        if not os.path.exists(current_dir):
            continue

        # İçindeki oyun klasörlerine bak
        for item in os.listdir(current_dir):
            item_path = os.path.join(current_dir, item)
            
            # Sadece klasörleri işle
            if os.path.isdir(item_path):
                # Bu oyun listede var mı?
                if item in GAME_MAPPINGS:
                    target_age = GAME_MAPPINGS[item]
                    target_dir = os.path.join(BASE_DIR, target_age)
                    target_path = os.path.join(target_dir, item)
                    
                    # Eğer oyun zaten doğru yerdeyse bir şey yapma
                    if current_age == target_age:
                        continue
                        
                    # Hedef klasör (yaş kategorisi) yoksa oluştur
                    os.makedirs(target_dir, exist_ok=True)
                    
                    # Oyun hedef klasörde halihazırda yoksa taşı
                    if not os.path.exists(target_path):
                        shutil.move(item_path, target_path)
                        print(f"✅ Taşındı: {item} ({current_age} -> {target_age})")
                        moved_count += 1
                    else:
                        # Oyun hedefte var ama şu anki klasörde de kalıntısı (kopyası) varsa temizle
                        print(f"⚠️ Zaten mevcut: {item} ({target_age} içinde var). Eski kopya ({current_age}) siliniyor...")
                        shutil.rmtree(item_path)
                else:
                    # Eşleştirme listemizde olmayan klasörler
                    pass

    print("-" * 40)
    print(f"İşlem tamamlandı! Toplam {moved_count} oyun doğru kategoriye taşındı.")

if __name__ == "__main__":
    organize_folders()