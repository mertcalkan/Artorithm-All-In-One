class Bridge {
  constructor(num, radius, length, x1, y1, x2, y2) {
    this.bodies = [];
    this.num = num;
    this.radius = radius;
    this.length = length;
    
    this.initialize(x1, y1, x2, y2);
  }

  initialize(x1, y1, x2, y2) {
    // A group ensures bridge parts don't collide with each other
    let group = Body.nextGroup(true);
    let options = {
      friction: 0.4,
      collisionFilter: { group: group },
      render: { fillStyle: '#2b67af' } // Just for debugging
    };
    
    // Create the chain links
    for (let i = 0; i < this.num; i++) {
      // Calculate initial x position for each link
      let x = x1 + (x2 - x1) * (i / (this.num - 1));
      let y = y1 + (y2 - y1) * (i / (this.num - 1));
      this.bodies[i] = Bodies.circle(x, y, this.radius, options);
    }

    this.chains = Composite.create();
    Composite.add(this.chains, this.bodies);

    // Add constraints (links) between all bodies
    for (let i = 0; i < this.num - 1; i++) {
      let constraint = Constraint.create({
        bodyA: this.bodies[i],
        bodyB: this.bodies[i + 1],
        stiffness: 0.8, // Fairly stiff rope
        length: this.length
      });
      Composite.add(this.chains, constraint);
    }

    // --- KEY CHANGE ---
    // Make the end bodies static, so they don't fall.
    // We will move them manually using Body.setPosition().
    Body.setStatic(this.bodies[0], true);
    Body.setStatic(this.bodies[this.bodies.length - 1], true);

    Composite.add(engine.world, [this.chains]);
  }

  display() {
    stroke(0);
    strokeWeight(3);
    
    // Draw constraints (lines)
    let constraints = Composite.allConstraints(this.chains);
    for (let c of constraints) {
      if (c.bodyA && c.bodyB) { // Ensure constraint is valid
         let p1 = c.bodyA.position;
         let p2 = c.bodyB.position;
         line(p1.x, p1.y, p2.x, p2.y);
      }
    }

    // Draw bodies (circles)
    noStroke();
    for (let b of this.bodies) {
      fill(255);
      ellipse(b.position.x, b.position.y, this.radius * 2, this.radius * 2);
    }
  }
}