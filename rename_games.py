import os
import re
import shutil

def slugify(text):
    tr_map = {
        'ç': 'c', 'ğ': 'g', 'ı': 'i', 'i': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u',
        'Ç': 'c', 'Ğ': 'g', 'İ': 'i', 'I': 'i', 'Ö': 'o', 'Ş': 's', 'Ü': 'u'
    }
    for tr_char, en_char in tr_map.items():
        text = text.replace(tr_char, en_char)
    
    text = text.lower()
    text = re.sub(r'[^a-z0-9]+', '-', text)
    return text.strip('-')

base_dir = r"D:\Vs Code\GitHub\Artorithm Projeleri\Artorithm-All-In-One\public\games"

print("Klasör isimleri düzenleniyor...")

for age_folder in os.listdir(base_dir):
    age_path = os.path.join(base_dir, age_folder)
    
    if os.path.isdir(age_path):
        for game_folder in os.listdir(age_path):
            game_path = os.path.join(age_path, game_folder)
            
            if os.path.isdir(game_path):
                new_name = slugify(game_folder)
                new_path = os.path.join(age_path, new_name)
                
                if game_path != new_path:
                    try:
                        os.rename(game_path, new_path)
                        print(f"✅ Başarılı: '{game_folder}' -> '{new_name}'")
                    except PermissionError:
                        print(f"❌ Hata: '{game_folder}' kullanımda veya erişim engellendi.")
                    except Exception as e:
                        print(f"⚠️ Beklenmedik hata ('{game_folder}'): {e}")

print("İşlem tamamlandı!")