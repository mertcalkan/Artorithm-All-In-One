class Bridge {
    constructor(num, radius) {
        this.bodies = []; 
        this.num = num; 
        this.radius = radius; 
        this.createBridge();
    }
    
    createBridge() {
        for (let i = 0; i < this.num; i++) {
            this.bodies[i] = Matter.Bodies.circle(0, 0, this.radius, {
                friction: 0.1,
                restitution: 0.2, // Zıplama etkisi düşük
                density: 0.05,
                collisionFilter: { group: -1 } 
            });
        }

        this.chains = Matter.Composite.create();
        Matter.Composite.add(this.chains, this.bodies);
        
        // --- GÜNCELLEME: YÜKSEK HIZ KONTROLÜ ---
        let options = {
            stiffness: 0.1, // Daha esnek (0.4 -> 0.1), sert tepkileri azaltır
            damping: 0.5,   // Yüksek sönümleme (0.1 -> 0.5), ani hızlanma enerjisini yutar
            length: 10,     
            render: { visible: false }
        }
        
        Matter.Composites.chain(this.chains, 0, 0, 0, 0, options);
        Matter.Composite.add(engine.world, [this.chains]);
    }
    
    display() {
        stroke(0);       
        strokeWeight(2);
        fill(255);       
        
        for (let i = 0; i < this.bodies.length; i++) {
            let pos = this.bodies[i].position;
            
            if (i < this.bodies.length - 1) {
                let nextPos = this.bodies[i + 1].position;
                line(pos.x, pos.y, nextPos.x, nextPos.y);
            }
            
            ellipse(pos.x, pos.y, this.radius * 2, this.radius * 2);
        }
    }

    updatePositions(thumb, index) {
        if(this.bodies.length > 0) {
            Matter.Body.setPosition(this.bodies[0], {x: thumb.x, y: thumb.y});
            Matter.Body.setPosition(this.bodies[this.bodies.length-1], {x: index.x, y: index.y});
            
            // Hızı sıfırlayarak savrulmayı önlüyoruz
            Matter.Body.setVelocity(this.bodies[0], {x: 0, y: 0});
            Matter.Body.setVelocity(this.bodies[this.bodies.length-1], {x: 0, y: 0});
        }
    }

    reset() {
        if(this.bodies.length > 0) {
            Matter.Body.setPosition(this.bodies[0], {x: -1000, y: -1000});
        }
    }
}