class GameObject {
  constructor(name, img) {
    this.name = name;
    this.img = img; // This is now a p5.Graphics buffer (the masked image)
    let x = random(width * 0.2, width * 0.8); 
    let y = -40; 
    
    // Boyutlar artık p5.Graphics buffer'ından (90x90) geliyor
    this.w = this.img.width;
    this.h = this.img.height;
    this.r = this.w / 2; // Radius is half the width
    
    this.done = false;

    this.body = Bodies.circle(x, y, this.r, { 
      restitution: 0.6,
      friction: 0.3,
      angle: random(-PI / 4, PI / 4)
    });

    // *** DEĞİŞİKLİK: Hız önemli ölçüde azaltıldı ***
    // random(0.5, 1) idi
    let velocity = Vector.create(random(-0.5, 0.5), random(0.2, 0.4));
    Body.setVelocity(this.body, velocity);
    
    Composite.add(engine.world, this.body);
  }

 display() {
    let pos = this.body.position;
    let angle = this.body.angle;

    push();
    // --- HATA BURADAYDI ---
    // ESKİ HALİ: translate(pos.x, pos.Y); 
    // YENİ HALİ (Düzeltilmiş):
    translate(pos.x, pos.y);
    // -----------------------
    rotate(angle);
    imageMode(CENTER);
    image(this.img, 0, 0, this.w, this.h);
    pop();
  }

  checkDone() {
    // Nesne ekranın altına tamamen çıktıysa
    if (this.body.position.y > height + this.r) {
      this.done = true;
      this.remove(); 
      // handleMiss'i çağırır. 
      // handleMiss (sketch.js'de) durumun 'OBJECT_FALLING' olup olmadığını kontrol eder.
      handleMiss(); 
    }
  }

  remove() {
    Composite.remove(engine.world, this.body);
  }
}