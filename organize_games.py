import os
import re
import shutil

def slugify(text):
    # Türkçe karakter çevirimi
    tr_map = {
        'ç': 'c', 'ğ': 'g', 'ı': 'i', 'i': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u',
        'Ç': 'c', 'Ğ': 'g', 'İ': 'i', 'I': 'i', 'Ö': 'o', 'Ş': 's', 'Ü': 'u'
    }
    for tr_char, en_char in tr_map.items():
        text = text.replace(tr_char, en_char)
    
    # Küçük harfe çevirme ve özel karakterleri temizleme
    text = text.lower()
    text = re.sub(r'[^a-z0-9]+', '-', text)
    return text.strip('-')

base_dir = r"D:\Vs Code\GitHub\Artorithm Projeleri\Artorithm-All-In-One\public\games"

# Sadece bu modüllerdeki oyunları düzenleyip taşıyacağız
modules_to_process = ['ingilizce', 'kinestetik']
age_groups = ['36-48', '48-60', '60-72']

print("Oyunlar yaş gruplarına paylaştırılıyor ve isimlendiriliyor...")

for module in modules_to_process:
    module_path = os.path.join(base_dir, module)
    
    if not os.path.exists(module_path):
        print(f"⚠️ Klasör bulunamadı atlanıyor: {module_path}")
        continue
        
    # Yaş klasörlerinin var olduğundan emin olalım
    for age in age_groups:
        age_path = os.path.join(module_path, age)
        if not os.path.exists(age_path):
            os.makedirs(age_path)
            
    # Modül içindeki tüm dosya/klasörleri al
    items = os.listdir(module_path)
    
    # Zaten yaş grubu olan klasörleri filtrele, sadece oyun klasörlerini bul
    game_folders = [
        item for item in items 
        if os.path.isdir(os.path.join(module_path, item)) and item not in age_groups
    ]
    
    # Oyunları yaş gruplarına eşit/sırayla dağıt (Round-Robin mantığı)
    for index, game_folder in enumerate(game_folders):
        old_game_path = os.path.join(module_path, game_folder)
        
        # Yeni dosya adını (slug) oluştur
        new_name = slugify(game_folder)
        
        # Hangi yaş grubuna gideceğini belirle (0, 1, 2, 0, 1, 2... şeklinde döner)
        target_age = age_groups[index % len(age_groups)]
        target_age_path = os.path.join(module_path, target_age)
        
        # Yeni tam yolu oluştur
        new_game_path = os.path.join(target_age_path, new_name)
        
        try:
            # Klasörü hedef yaş grubunun içine yeni ismiyle taşı
            shutil.move(old_game_path, new_game_path)
            print(f"✅ Taşındı: [{module}] '{game_folder}' -> '{target_age}/{new_name}'")
        except PermissionError:
            print(f"❌ Hata: '{game_folder}' kullanımda. Klasörün açık olmadığından emin ol.")
        except Exception as e:
            print(f"⚠️ Beklenmedik hata ('{game_folder}'): {e}")

print("İşlem tamamlandı!")