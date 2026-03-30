function setup() {
  createCanvas(400, 400);
  stroke(0);
  strokeWeight(4);
}

function draw() {
  background(255);

  // --- Body ---
  fill(0, 200, 240);
  rect(120, 80, 160, 180);

  // --- Ears (top triangles) ---
  fill(255, 190, 0);
  triangle(140, 80, 180, 30, 220, 80);
  triangle(200, 80, 240, 30, 280, 80);

  // --- Wings ---
  fill(255, 120, 200);
  triangle(120, 120, 40, 240, 120, 260);
  triangle(280, 120, 360, 240, 280, 260);

  // --- Eyes ---
  fill(255);
  ellipse(180, 150, 45, 45);
  ellipse(220, 150, 45, 45);

  fill(0);
  ellipse(180, 150, 18, 18);
  ellipse(220, 150, 18, 18);

  // --- Beak ---
  fill(255, 160, 0);
  triangle(200, 170, 180, 210, 220, 210);

  // --- Feet ---
  fill(255, 60, 0);
  rect(145, 260, 50, 40);
  rect(205, 260, 50, 40);
}
