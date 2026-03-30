  // Renkler
  let brown = color(139, 69, 19);
  let darkBrown = color(100, 50, 10);
  let light = color(255);
  let pink = color(255, 180, 180);

  // GÖVDE
  fill(brown);
  daire(0, 100, 100, 120); // gövde

  // GÖBEK
  fill(210, 160, 120);
  daire(0, 110, 50, 70); // göbek kısmı

  // AYAKLAR
  fill(brown);
  daire(-25, 175, 30, 20); // sol ayak
  daire(25, 175, 30, 20);  // sağ ayak

  // KOLLAR
  fill(brown);
  daire(-55, 90, 25, 50); // sol kol
  daire(55, 90, 25, 50);  // sağ kol

  // KULAKLAR
  fill(brown);
  daire(-50, -80, 40, 40); // sol kulak
  daire(50, -80, 40, 40);  // sağ kulak

  fill(210, 160, 120); // kulak içi
  daire(-50, -80, 20, 20);
  daire(50, -80, 20, 20);

  // KAFA
  fill(brown);
  daire(0, 0, 120, 120); // kafa

  // GÖZLER
  fill(light);
  daire(-25, -15, 20, 20); // sol göz beyazı
  daire(25, -15, 20, 20);  // sağ göz beyazı

  fill(0); 
  daire(-25, -15, 8, 8); // sol göz bebeği
  daire(25, -15, 8, 8);  // sağ göz bebeği

  // BURUN
  fill(darkBrown);
  daire(0, 20, 50, 30); // burun tabanı

  fill(0);
  daire(0, 20, 10, 10); // burun noktası

  // PEMBE YANAKLAR (isteğe bağlı)
  fill(pink);
  daire(-35, 10, 15, 10);
  daire(35, 10, 15, 10);