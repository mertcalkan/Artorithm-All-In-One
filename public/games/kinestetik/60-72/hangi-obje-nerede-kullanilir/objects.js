// --- SES DOSYALARI ---
const audioPaths = {
    questions: [
        'assets/assistant/question1.mp3',
        'assets/assistant/question2.mp3',
        'assets/assistant/question3.mp3'
    ],
    congrats: [
        'assets/assistant/congrats1.mp3',
        'assets/assistant/congrats2.mp3'
    ],
    tryAgain: 'assets/assistant/tryagain.mp3'
};

// --- OYUN VERİLERİ ---
const gameItems = [
    // KIYAFETLER
    { image: 'assets/kiyafetler/atki.png', expectedWords: ['atkı', 'atki'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/ayakkabi.png', expectedWords: ['ayakkabı', 'ayakkabi'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/bere.png', expectedWords: ['bere', 'şapka', 'sapka'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/bot.png', expectedWords: ['bot', 'çizme', 'cizme'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/cap-sapka.png', expectedWords: ['şapka', 'sapka', 'kasket'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/corap.png', expectedWords: ['çorap', 'corap'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/elbise.png', expectedWords: ['elbise'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/eldiven.png', expectedWords: ['eldiven'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/fotur-sapka.png', expectedWords: ['şapka', 'fötr', 'sapka'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/gomlek.png', expectedWords: ['gömlek', 'gomlek'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/gunes-gozlugu.png', expectedWords: ['gözlük', 'güneş gözlüğü', 'gozluk'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/kazak.png', expectedWords: ['kazak'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/kemer.png', expectedWords: ['kemer'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/kravat.png', expectedWords: ['kravat'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/mont.png', expectedWords: ['mont', 'ceket'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/pantolon.png', expectedWords: ['pantolon'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/pijama.png', expectedWords: ['pijama'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/sort.png', expectedWords: ['şort', 'sort'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/terlik.png', expectedWords: ['terlik'], category: 'kiyafet' },
    { image: 'assets/kiyafetler/tisort.png', expectedWords: ['tişört', 'tisort', 'tshirt'], category: 'kiyafet' },

    // MUTFAK MALZEMELERİ
    { image: 'assets/mutfak-malzemeler/bardak.png', expectedWords: ['bardak', 'kupa'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/blender.png', expectedWords: ['blender', 'karıştırıcı'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/buyuk-firin.png', expectedWords: ['fırın', 'firin'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/catal.png', expectedWords: ['çatal', 'catal'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/caydanlik.png', expectedWords: ['çaydanlık', 'caydanlik'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/ekmek-sepeti.png', expectedWords: ['sepet', 'ekmek sepeti'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/havan.png', expectedWords: ['havan'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/huni.png', expectedWords: ['huni'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/kase.png', expectedWords: ['kase', 'tabak'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/kasik.png', expectedWords: ['kaşık', 'kasik'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/kepce.png', expectedWords: ['kepçe', 'kepce'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/kesme-tahtasi.png', expectedWords: ['kesme tahtası', 'tahta'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/knife.png', expectedWords: ['bıçak', 'bicak'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/mikrodalga.png', expectedWords: ['mikrodalga'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/mikser.png', expectedWords: ['mikser', 'çırpıcı'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/oklava.png', expectedWords: ['oklava'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/onluk.png', expectedWords: ['önlük', 'onluk'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/rendeleyici.png', expectedWords: ['rende'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/sise-acacagi.png', expectedWords: ['şişe açacağı', 'açacak'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/spatula.png', expectedWords: ['spatula'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/tabak.png', expectedWords: ['tabak'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/tava.png', expectedWords: ['tava'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/tencere.png', expectedWords: ['tencere'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/teneke-acacagi.png', expectedWords: ['konserve açacağı', 'açacak'], category: 'mutfak' },
    { image: 'assets/mutfak-malzemeler/tost-makinesi.png', expectedWords: ['tost makinesi'], category: 'mutfak' },

    // SINIF NESNELERİ
    { image: 'assets/sınıf-nesneleri/aciolcer.png', expectedWords: ['açıölçer', 'iletki'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/board.png', expectedWords: ['tahta', 'yazı tahtası'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/cetvel.png', expectedWords: ['cetvel'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/duvar-saati.png', expectedWords: ['saat', 'duvar saati'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/gezegen-kkure.png', expectedWords: ['küre', 'dünya'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/hesap-makinesi.png', expectedWords: ['hesap makinesi'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/kalemlik.png', expectedWords: ['kalemlik', 'kalem kutusu'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/kalemtras.png', expectedWords: ['kalemtıraş', 'kalemtras'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/kitap.png', expectedWords: ['kitap', 'okuma kitabı'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/kursun-kalem.png', expectedWords: ['kalem', 'kurşun kalem'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/makas.png', expectedWords: ['makas'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/not-defteri.png', expectedWords: ['defter', 'not defteri'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/pergel.png', expectedWords: ['pergel'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/saat.png', expectedWords: ['saat', 'masa saati'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/silgi.png', expectedWords: ['silgi'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/sira.png', expectedWords: ['sıra', 'masa'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/sirt-cantasi.png', expectedWords: ['çanta', 'sırt çantası'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/tebesir.png', expectedWords: ['tebeşir', 'tebesir'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/wastebin.png', expectedWords: ['çöp', 'çöp kutusu'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/yapistirici.png', expectedWords: ['yapıştırıcı', 'yapistirici', 'bant'], category: 'sinif' },
    { image: 'assets/sınıf-nesneleri/zimba.png', expectedWords: ['zımba', 'zimba'], category: 'sinif' }
];