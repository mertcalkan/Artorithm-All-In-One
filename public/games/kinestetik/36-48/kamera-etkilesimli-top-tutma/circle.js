class Circle {
    constructor(colorHex) {
        let x = random(width * 0.2, width * 0.8);
        let y = -50; 
        
        this.r = 25; 
        this.c = colorHex;
        this.caughtTimer = 0; 
        
        this.body = Matter.Bodies.circle(x, y, this.r, {
            // --- FİZİK GÜNCELLEMESİ: YAVAŞLATMA ---
            restitution: 0.4, // Top daha az zıplayacak (0.6 -> 0.4)
            frictionAir: 0.08, // HAVA SÜRTÜNMESİ ARTIRILDI (0.02 -> 0.08). Top artık havada süzülür gibi yavaş hareket edecek.
            density: 0.005
        });
        
        Matter.Composite.add(engine.world, this.body);
    }
    
    display() {
        let pos = this.body.position;
        let angle = this.body.angle;

        push();
        translate(pos.x, pos.y);
        rotate(angle);
        
        fill(this.c);
        stroke(255);
        strokeWeight(3);
        ellipse(0, 0, this.r * 2, this.r * 2);
        
        // Parlama efekti
        noStroke();
        fill(255, 255, 255, 100);
        ellipse(-this.r/3, -this.r/3, this.r/2.5, this.r/2.5);
        pop();
    }
    
    checkStatus() {
        let pos = this.body.position;
        
        if (pos.y > height + 50) {
            return 'failed';
        }
        return 'active';
    }
    
    removeCircle() {
        Matter.Composite.remove(engine.world, this.body);
    }
}