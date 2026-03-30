const questions = [
  {
    // Tip 1: Soru görsel, cevaplar metin
    question: "Resimde kaç hayvan görüyorsun?",
    questionImage: "assets/2pigs.png",
    options: ["1", "2", "3"],
    answer: "2"
  },
  {
    // Tip 2: Soru metin, cevaplar görsel
    question: "3 hayvan olan resmi seçiniz",
    options: [
      { image: "assets/8chicken.png", value: "1" },
      { image: "assets/3kopek.jpg", value: "3" },
      { image: "assets/2pigs.png", value: "2" }
    ],
    answer: "3"
  },
  {
    question: "Resimde kaç hayvan var?",
    questionImage: "assets/6cats.png",
    options: ["2", "4", "6"],
    answer: "6"
  },
  {
    question: "5 hayvan olan resmi seçiniz",
    options: [
      { image: "assets/5ducks.png", value: "5" },
      { image: "assets/3kopek.jpg", value: "3" },
      { image: "assets/8chicken.png", value: "8" }
    ],
    answer: "5"
  }
];