function setup() {
  createCanvas(400, 400);
  noStroke();
}

function draw() {
  background(220, 255, 60); // yellow background

  // --- Head (triangle) ---
  fill(0, 220, 0);
  triangle(
    width / 2, 230,     // bottom point
    130, 100,           // left top
    270, 100            // right top
  );

  // --- Ears ---
  fill(0, 220, 0);
  ellipse(120, 90, 100, 100);
  ellipse(280, 90, 100, 100);

  fill(240, 180, 160);
  ellipse(120, 90, 55, 55);
  ellipse(280, 90, 55, 55);

  // --- Eyes ---
  fill(255);
  ellipse(180, 150, 25, 25);
  ellipse(220, 150, 25, 25);

  fill(0);
  ellipse(180, 150, 12, 12);
  ellipse(220, 150, 12, 12);

  // --- Nose ---
  fill(240, 180, 160);
  ellipse(width / 2, 230, 50, 50);

  // --- Whiskers ---
  stroke(210, 120, 40);
  strokeWeight(6);

  line(140, 220, 40, 200);
  line(140, 240, 40, 240);
  line(140, 260, 40, 280);

  line(260, 220, 360, 200);
  line(260, 240, 360, 240);
  line(260, 260, 360, 280);

  noStroke();
}
