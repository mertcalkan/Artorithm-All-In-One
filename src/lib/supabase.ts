import { createClient } from '@supabase/supabase-js';

// Değişkenleri senin verdiğin isimlerle çekiyoruz
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Eksik anahtar kontrolü
if (!supabaseUrl || !supabaseKey) {
  console.error("Supabase bağlantı bilgileri eksik! .env dosyasını kontrol edin.");
}

export const supabase = createClient(supabaseUrl || "", supabaseKey || "");