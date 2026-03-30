import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import obfuscator from 'vite-plugin-javascript-obfuscator'
// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    obfuscator({
      include: ['src/**/*.js', 'src/**/*.jsx', 'src/**/*.ts', 'src/**/*.tsx'],
      exclude: [/node_modules/],
      apply: 'build', // Sadece build alındığında çalışır, geliştirme sürecini yavaşlatmaz
      options: {
        compact: true,
        controlFlowFlattening: true, // Kodun akışını bozar, takibini zorlaştırır
        deadCodeInjection: true, // Araya sahte kodlar ekler
        stringArray: true,
        stringArrayEncoding: ['base64'], // Metinleri şifreler
        disableConsoleOutput: true, // Console.log'ları kapatır
      }
    })
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
