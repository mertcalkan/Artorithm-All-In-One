class Smiley {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    // Face 
    this.faceSize = size - size/5;

    // Eyes 
    this.xEye = map(random(35, 45), 0, 45, 0, 45/200*this.faceSize); 
    this.yEye = map(random(25, 35), 0, 35, 0, 35/200*this.faceSize);
    this.eyeSize = map(random(25, 35), 0, 35, 0, 35/200*this.faceSize);
    this.blackEyeSize = this.eyeSize/2;
    
    // Nose
    this.xNose = map(random(15, 20), 0, 20, 0, 20/200*this.faceSize);
    this.yNose = map(random(30, 50), 0, 50, 0, 50/200*this.faceSize);
    
    // Mouth
    this.xAnchor = map(random(20, 50), 0, 50, 0, 50/200*this.faceSize);
    this.yAnchor = map(random(20, 40), 0, 40, 0, 40/200*this.faceSize); 
    this.xControl = map(random(30, 40), 0, 40, 0, 40/200*this.faceSize);
    this.yControl = map(random(60, 70), 0, 70, 0, 70/200*this.faceSize);

    this.pt1 = createVector(-this.xAnchor, this.yAnchor);
    this.pt2 = createVector(-this.xControl, this.yControl);
    this.pt3 = createVector(this.xControl, this.yControl);
    this.pt4 = createVector(this.xAnchor, this.yAnchor);
    
    // Color
    let colors = ["#abcd5e", "#14976b", "#2b67af", "#62b6de", "#f589a3", "#ef562f", "#fc8405", "#f9d531"];
    this.c = colors[floor(random(7))];
  }
  
  display() {
    push();
    noStroke();
    translate(this.x, this.y);
    // Face 
    fill(this.c);
    ellipse(0, 0, this.faceSize, this.faceSize);

    // Eyes
    fill(255);
    ellipse(-this.xEye, -this.yEye, this.eyeSize, this.eyeSize); 
    ellipse(this.xEye, -this.yEye, this.eyeSize, this.eyeSize); 
    fill(0);
    ellipse(-this.xEye, -this.yEye, this.blackEyeSize, this.blackEyeSize); 
    ellipse(this.xEye, -this.yEye, this.blackEyeSize, this.blackEyeSize); 

    // Nose
    rect(0, 0, this.xNose, this.yNose, 20);

    // Mouth
    noFill();
    stroke(0);
    bezier(this.pt1.x, this.pt1.y, this.pt2.x, this.pt2.y, this.pt3.x, this.pt3.y, this.pt4.x, this.pt4.y);
    pop();
    
  }
}