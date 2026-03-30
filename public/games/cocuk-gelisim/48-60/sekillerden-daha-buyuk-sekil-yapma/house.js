function setup() {
  createCanvas(400, 400);
  stroke(0);
  strokeWeight(4);
}

function draw() {
  background(200, 230, 255); // sky

  // --- House body (rectangle) ---
  fill(240, 180, 120);
  rect(120, 180, 160, 140);

  // --- Roof (triangle) ---
  fill(200, 80, 60);
  triangle(100, 180, 200, 100, 300, 180);

  // --- Door (square) ---
  fill(150, 90, 60);
  rect(185, 240, 50, 50);

  // --- Window (circle) ---
  fill(180, 220, 255);
  ellipse(160, 240, 40, 40);
}
