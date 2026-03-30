function setup() {
  createCanvas(400, 400);
  noStroke();
}

function draw() {
  background(245, 255, 200); // light yellow background

  // --- Body ---
  fill(255, 120, 0);
  rect(100, 170, 200, 120);

  // --- Head ---
  rect(220, 90, 100, 100);

  // --- Legs ---
  fill(150, 100, 70);
  rect(120, 290, 30, 50);
  rect(170, 290, 30, 50);
  rect(220, 290, 30, 50);
  rect(270, 290, 30, 50);

  // --- Tail ---
  rect(60, 200, 40, 30);

  // --- Ears ---
  fill(180, 120, 90);
  triangle(230, 90, 260, 50, 290, 90);
  triangle(310, 90, 340, 50, 370, 90);

  // --- Eyes ---
  fill(255);
  ellipse(250, 130, 32, 32);
  ellipse(290, 130, 32, 32);

  fill(0);
  ellipse(250, 130, 20, 20);
  ellipse(290, 130, 20, 20);

  // --- Nose ---
  fill(200, 150, 120);
  triangle(270, 150, 260, 170, 280, 170);

  // --- Chest circle ---
  fill(255, 210, 0);
  ellipse(270, 190, 30, 30);
}
