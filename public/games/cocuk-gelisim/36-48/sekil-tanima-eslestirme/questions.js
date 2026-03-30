// questions.js

// --- BÖLÜM 1: EMOJİLERLE TEMEL KAVRAMLAR ---
const level1Questions = [
    {
        text: "Aşağıdakilerden hangisi KARE şeklindedir?",
        image: null,
        options: [
            { content: '🖼️', isCorrect: true }, // Çerçeve
            { content: '🥚', isCorrect: false },
            { content: '⚠️', isCorrect: false },
            { content: '🚲', isCorrect: false }
        ]
    },
    {
        text: "Hangisi KARE değildir?",
        image: null,
        options: [
            { content: '🍊', isCorrect: true }, 
            { content: '📅', isCorrect: false }, 
            { content: '🔳', isCorrect: false }, 
            { content: '🟫', isCorrect: false } 
        ]
    },
    {
        text: "Aşağıdakilerden hangisi DAİRE şeklindedir?",
        image: null,
        options: [
            { content: '💿', isCorrect: true }, 
            { content: '📱', isCorrect: false },
            { content: '📐', isCorrect: false },
            { content: '📺', isCorrect: false }
        ]
    },
    {
        text: "Hangisi DAİRE değildir?",
        image: null,
        options: [
            { content: '🥪', isCorrect: true }, 
            { content: '⛔', isCorrect: false }, 
            { content: '🍩', isCorrect: false }, 
            { content: '📀', isCorrect: false } 
        ]
    },
    {
        text: "Aşağıdakilerden hangisi ÜÇGEN şeklindedir?",
        image: null,
        options: [
            { content: '⚠️', isCorrect: true }, 
            { content: '🚪', isCorrect: false },
            { content: '🌞', isCorrect: false },
            { content: '📒', isCorrect: false }
        ]
    },
    {
        text: "Hangisi ÜÇGEN değildir?",
        image: null,
        options: [
            { content: '🎈', isCorrect: true }, 
            { content: '📐', isCorrect: false }, 
            { content: '🔺', isCorrect: false }, 
            { content: '⛺', isCorrect: false } 
        ]
    },
    {
        text: "Aşağıdakilerden hangisi DİKDÖRTGEN şeklindedir?",
        image: null,
        options: [
            { content: '📺', isCorrect: true }, 
            { content: '💿', isCorrect: false },
            { content: '🔺', isCorrect: false },
            { content: '🧿', isCorrect: false }
        ]
    },
    {
        text: "Hangisi DİKDÖRTGEN değildir?",
        image: null,
        options: [
            { content: '🎡', isCorrect: true }, 
            { content: '🚪', isCorrect: false }, 
            { content: '💶', isCorrect: false }, 
            { content: '💳', isCorrect: false } 
        ]
    }
];

// --- BÖLÜM 2: GERÇEK HAYAT NESNELERİ ---
const realLifeQuestions = [
    {
        text: "Resimdeki portakal hangi şekildedir?",
        image: "./assets/dairePortakal.png", 
        options: [
            { content: 'Daire', isCorrect: true },
            { content: 'Kare', isCorrect: false },
            { content: 'Üçgen', isCorrect: false },
            { content: 'Dikdörtgen', isCorrect: false }
        ]
    },
    {
        text: "Bu trafik levhası hangi şekildedir?",
        image: "./assets/trafikLevha.webp", 
        options: [
            { content: 'Üçgen', isCorrect: true },
            { content: 'Daire', isCorrect: false },
            { content: 'Kare', isCorrect: false },
            { content: 'Dikdörtgen', isCorrect: false }
        ]
    },
    {
        text: "Resimdeki hediye kutusu hangi şekildedir?",
        image: "./assets/giftBox.png", 
        options: [
            { content: 'Kare', isCorrect: true },
            { content: 'Daire', isCorrect: false },
            { content: 'Dikdörtgen', isCorrect: false },
            { content: 'Üçgen', isCorrect: false }
        ]
    },
    {
        text: "Resimdeki televizyon hangi şekildedir?",
        image: "./assets/rectangleTV.png", 
        options: [
            { content: 'Dikdörtgen', isCorrect: true },
            { content: 'Kare', isCorrect: false },
            { content: 'Daire', isCorrect: false },
            { content: 'Üçgen', isCorrect: false }
        ]
    },
    {
        text: "Bu satranç tahtası hangi şekildedir?",
        image: "./assets/chessBoard.svg", 
        options: [
            { content: 'Kare', isCorrect: true },
            { content: 'Dikdörtgen', isCorrect: false },
            { content: 'Daire', isCorrect: false },
            { content: 'Üçgen', isCorrect: false }
        ]
    }
];

// --- BÖLÜM 3: SOYUT ŞEKİL TANIMA (Bu ne şeklidir?) ---
const abstractQuestions = [
    {
        text: "Bu şeklin adı nedir?",
        image: "./assets/sekil-kare.png", 
        options: [
            { content: 'Kare', isCorrect: true },
            { content: 'Üçgen', isCorrect: false },
            { content: 'Daire', isCorrect: false },
            { content: 'Dikdörtgen', isCorrect: false }
        ]
    },
    {
        text: "Bu şeklin adı nedir?",
        image: "./assets/sekil-daire.png", 
        options: [
            { content: 'Daire', isCorrect: true },
            { content: 'Kare', isCorrect: false },
            { content: 'Üçgen', isCorrect: false },
            { content: 'Dikdörtgen', isCorrect: false }
        ]
    },
    {
        text: "Bu şeklin adı nedir?",
        image: "./assets/sekil-ucgen.png", 
        options: [
            { content: 'Üçgen', isCorrect: true },
            { content: 'Daire', isCorrect: false },
            { content: 'Kare', isCorrect: false },
            { content: 'Dikdörtgen', isCorrect: false }
        ]
    },
    {
        text: "Bu şeklin adı nedir?",
        image: "./assets/sekil-dikdortgen.png", 
        options: [
            { content: 'Dikdörtgen', isCorrect: true },
            { content: 'Kare', isCorrect: false },
            { content: 'Daire', isCorrect: false },
            { content: 'Üçgen', isCorrect: false }
        ]
    }
];

// --- BÖLÜM 4: GÖRSEL SEÇENEKLİ SORULAR (Hangisi X şeklidir?) ---
const visualOptionQuestions = [
    {
        text: "Aşağıdakilerden hangisi KARE şeklidir?",
        image: null,
        options: [
            { content: '<img src="./assets/sekil-kare.png">', isCorrect: true },
            { content: '<img src="./assets/sekil-daire.png">', isCorrect: false },
            { content: '<img src="./assets/sekil-ucgen.png">', isCorrect: false },
            { content: '<img src="./assets/sekil-dikdortgen.png">', isCorrect: false }
        ]
    },
    {
        text: "Aşağıdakilerden hangisi DAİRE şeklidir?",
        image: null,
        options: [
            { content: '<img src="./assets/sekil-daire.png">', isCorrect: true },
            { content: '<img src="./assets/sekil-kare.png">', isCorrect: false },
            { content: '<img src="./assets/sekil-ucgen.png">', isCorrect: false },
            { content: '<img src="./assets/sekil-dikdortgen.png">', isCorrect: false }
        ]
    },
    {
        text: "Aşağıdakilerden hangisi ÜÇGEN şeklidir?",
        image: null,
        options: [
            { content: '<img src="./assets/sekil-ucgen.png">', isCorrect: true },
            { content: '<img src="./assets/sekil-daire.png">', isCorrect: false },
            { content: '<img src="./assets/sekil-kare.png">', isCorrect: false },
            { content: '<img src="./assets/sekil-dikdortgen.png">', isCorrect: false }
        ]
    },
    {
        text: "Aşağıdakilerden hangisi DİKDÖRTGEN şeklidir?",
        image: null,
        options: [
            { content: '<img src="./assets/sekil-dikdortgen.png">', isCorrect: true },
            { content: '<img src="./assets/sekil-kare.png">', isCorrect: false },
            { content: '<img src="./assets/sekil-daire.png">', isCorrect: false },
            { content: '<img src="./assets/sekil-ucgen.png">', isCorrect: false }
        ]
    }
];