// --- Game Data (20 Levels) ---
/*
    Sözdizimi: 'sekil-renk'
    Sekiller: square, circle, triangle, star, rectangle, checkered
*/
const levels = [
    // --- LEVEL 1-5: Basit 2'li Örüntüler ve Renk Farklılıkları ---
    {
        id: 1,
        // Kırmızı Kare - Mavi Kare. Bozan: Sarı
        sequence: ['square-red', 'square-blue', 'square-red', 'square-blue', 'square-yellow', 'square-blue'],
        correctIndex: 0, 
        options: [{ type: 'square-yellow' }, { type: 'square-red' }, { type: 'square-blue' }, { type: 'triangle-yellow' }]
    },
    {
        id: 2,
        // Kare - Daire. Bozan: Üçgen
        sequence: ['square-green', 'circle-green', 'square-green', 'circle-green', 'triangle-green', 'circle-green'],
        correctIndex: 2,
        options: [{ type: 'square-green' }, { type: 'circle-green' }, { type: 'triangle-green' }, { type: 'star-green' }]
    },
    {
        id: 3,
        // Yıldız - Üçgen. Bozan: Kare
        sequence: ['star-orange', 'triangle-blue', 'star-orange', 'square-blue', 'star-orange', 'triangle-blue'],
        correctIndex: 1,
        options: [{ type: 'star-orange' }, { type: 'square-blue' }, { type: 'triangle-blue' }, { type: 'rectangle-blue' }]
    },
    {
        id: 4,
        // Kare - Dikdörtgen. Bozan: Daire
        sequence: ['square-purple', 'rectangle-purple', 'square-purple', 'rectangle-purple', 'square-purple', 'circle-purple'],
        correctIndex: 3,
        options: [{ type: 'square-purple' }, { type: 'rectangle-purple' }, { type: 'triangle-purple' }, { type: 'circle-purple' }]
    },
    {
        id: 5,
        // Hepsi Mavi Daire, Biri Kırmızı.
        sequence: ['circle-blue', 'circle-blue', 'circle-red', 'circle-blue', 'circle-blue', 'circle-blue'],
        correctIndex: 0,
        options: [{ type: 'circle-red' }, { type: 'circle-blue' }, { type: 'square-red' }, { type: 'star-blue' }]
    },

    // --- LEVEL 6-10: Şekil ve 3'lü Örüntüye Geçiş ---
    {
        id: 6,
        // Kare Dizisi: Mavi-Mavi-Turuncu. Bozan: Yeşil
        sequence: ['square-blue', 'square-blue', 'square-orange', 'square-blue', 'square-blue', 'square-green'],
        correctIndex: 2,
        options: [{ type: 'square-orange' }, { type: 'square-blue' }, { type: 'square-green' }, { type: 'square-red' }]
    },
    {
        id: 7,
        // A-B-C (Kırmızı-Yeşil-Mavi). Bozan: Sarı
        sequence: ['square-red', 'square-green', 'square-blue', 'square-red', 'square-yellow', 'square-blue'],
        correctIndex: 1,
        options: [{ type: 'square-red' }, { type: 'square-yellow' }, { type: 'square-blue' }, { type: 'square-green' }]
    },
    {
        id: 8,
        // Üçgen - Daire - Kare. Bozan: Yıldız
        sequence: ['triangle-orange', 'circle-orange', 'square-orange', 'triangle-orange', 'star-orange', 'square-orange'],
        correctIndex: 3,
        options: [{ type: 'triangle-orange' }, { type: 'circle-orange' }, { type: 'square-orange' }, { type: 'star-orange' }]
    },
    {
        id: 9,
        // Damalı Desenler. Bozan: Düz Renk
        sequence: ['checkered-standard', 'square-blue', 'checkered-standard', 'square-blue', 'square-red', 'square-blue'],
        correctIndex: 2,
        options: [{ type: 'square-red' }, { type: 'checkered-standard' }, { type: 'square-blue' }, { type: 'triangle-red' }]
    },
    {
        id: 10,
        // Geometrik: Dikdörtgen - Dikdörtgen - Kare. Bozan: Daire
        sequence: ['rectangle-green', 'rectangle-green', 'square-green', 'rectangle-green', 'rectangle-green', 'circle-green'],
        correctIndex: 3,
        options: [{ type: 'rectangle-green' }, { type: 'square-green' }, { type: 'circle-green' }, { type: 'star-green' }]
    },

    // --- LEVEL 11-15: Dikkat Gerektiren Renk ve Şekil Karışımları ---
    {
        id: 11,
        // Mor Yıldız - Sarı Yıldız. Bozan: Mor Üçgen
        sequence: ['star-purple', 'star-yellow', 'star-purple', 'star-yellow', 'triangle-purple', 'star-yellow'],
        correctIndex: 2,
        options: [{ type: 'star-purple' }, { type: 'star-yellow' }, { type: 'triangle-purple' }, { type: 'square-purple' }]
    },
    {
        id: 12,
        // 3'lü Renk: Kırmızı-Mavi-Yeşil. Bozan: Kırmızı-Mavi-SARI
        sequence: ['circle-red', 'circle-blue', 'circle-green', 'circle-red', 'circle-blue', 'circle-yellow'],
        correctIndex: 0,
        options: [{ type: 'circle-yellow' }, { type: 'circle-green' }, { type: 'circle-red' }, { type: 'circle-blue' }]
    },
    {
        id: 13,
        // Şekil Tekrarı: 2 Üçgen, 1 Kare. Bozan: 1 Daire
        sequence: ['triangle-blue', 'triangle-blue', 'square-blue', 'triangle-blue', 'triangle-blue', 'circle-blue'],
        correctIndex: 3,
        options: [{ type: 'square-blue' }, { type: 'triangle-blue' }, { type: 'circle-blue' }, { type: 'rectangle-blue' }]
    },
    {
        id: 14,
        // Turuncu Kare, Kırmızı Kare, Mavi Kare. Bozan: Yeşil
        sequence: ['square-orange', 'square-red', 'square-blue', 'square-orange', 'square-red', 'square-green'],
        correctIndex: 1,
        options: [{ type: 'square-blue' }, { type: 'square-green' }, { type: 'square-orange' }, { type: 'square-red' }]
    },
    {
        id: 15,
        // Dikdörtgen - Daire. Bozan: Dikdörtgen - KARE
        sequence: ['rectangle-red', 'circle-red', 'rectangle-red', 'circle-red', 'rectangle-red', 'square-red'],
        correctIndex: 2,
        options: [{ type: 'circle-red' }, { type: 'square-red' }, { type: 'rectangle-red' }, { type: 'triangle-red' }]
    },

    // --- LEVEL 16-20: Zorlu Final Seviyeleri ---
    {
        id: 16,
        // Hepsi Yıldız: Sarı, Turuncu, Kırmızı. Bozan: Mavi
        sequence: ['star-yellow', 'star-orange', 'star-red', 'star-yellow', 'star-orange', 'star-blue'],
        correctIndex: 3,
        options: [{ type: 'star-red' }, { type: 'star-blue' }, { type: 'star-yellow' }, { type: 'star-orange' }]
    },
    {
        id: 17,
        // Karışık Şekil: Kare, Daire, Üçgen, Yıldız (Sıralı). Bozan: Daire yerine Kare
        sequence: ['square-green', 'circle-green', 'triangle-green', 'star-green', 'square-green', 'square-green'],
        correctIndex: 1,
        options: [{ type: 'circle-green' }, { type: 'square-green' }, { type: 'triangle-green' }, { type: 'star-green' }]
    },
    {
        id: 18,
        // Renk Cümbüşü: Mavi, Kırmızı, Sarı, Mor. Bozan: Turuncu
        sequence: ['circle-blue', 'circle-red', 'circle-yellow', 'circle-purple', 'circle-blue', 'circle-orange'],
        correctIndex: 3,
        options: [{ type: 'circle-orange' }, { type: 'circle-red' }, { type: 'circle-yellow' }, { type: 'circle-purple' }]
    },
    {
        id: 19,
        // Damalı vs Düz: Damalı, Düz, Damalı, Düz. Bozan: Damalı, Damalı
        sequence: ['checkered-standard', 'square-orange', 'checkered-standard', 'square-orange', 'checkered-standard', 'checkered-standard'],
        correctIndex: 0,
        options: [{ type: 'checkered-standard' }, { type: 'square-orange' }, { type: 'circle-orange' }, { type: 'triangle-orange' }]
    },
    {
        id: 20,
        // Final: Gökkuşağı Kareleri. Kırmızı-Turuncu-Sarı-Yeşil-Mavi-MOR(Bozan:Kırmızı)
        sequence: ['square-red', 'square-orange', 'square-yellow', 'square-green', 'square-blue', 'square-red'],
        correctIndex: 2,
        options: [{ type: 'square-purple' }, { type: 'square-red' }, { type: 'square-red' }, { type: 'square-blue' }]
    }
];