// js/threeScene.js
import { gameStore } from './gameStore.js';

export class BaseballScene {
  constructor(containerElement) {
    this.container = containerElement;
    
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    
    this.camera = new THREE.PerspectiveCamera(60, this.container.clientWidth / this.container.clientHeight, 0.1, 100);
    this.camera.position.set(0, 2, 4);
    this.camera.lookAt(0, 1, -5);
    
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);
    
    this.glove = null;
    this.pitcher = null;
    this.ball = null;
    this.pitcherParts = null;
    
    this.isGripping = false;
    this.glovePosition = null;
    this.pitchStartTime = 0;
    this.lastGripState = false;
    this.animationFrameId = null;

    this.initScene();
    this.bindEvents();
    
    this.animate = this.animate.bind(this);
    this.animate();
  }

  initScene() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 10, 5);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    this.scene.add(directionalLight);

    this.createBaseballField();
    this.pitcher = this.createPitcher();
    this.glove = this.createGlove();
  }

  updateHandState(position, isGripping) {
    this.glovePosition = position;
    this.isGripping = isGripping;
  }

  resetScene() {
    if (this.ball && this.ball.mesh) {
      this.scene.remove(this.ball.mesh);
      this.ball = null;
    }
    this.resetPitcher();
  }

  triggerPitch() {
    const state = gameStore.getState();
    const animationDelay = 1400; 
    this.pitchStartTime = Date.now() + animationDelay;
    
    const pitchWindupDuration = 1500;
    const ballReleaseTime = animationDelay + pitchWindupDuration * 0.6;
    
    setTimeout(() => {
      if(state.status === 'pitching') {
          this.ball = this.createBall(state.ballSpeed, state.level);
          gameStore.setStatus('flying');
      }
    }, ballReleaseTime);
  }

  createBaseballSeams() {
    const seamGroup = new THREE.Group();
    const seamMaterial = new THREE.MeshStandardMaterial({ color: 0xcc0000, roughness: 0.6 });
    const radius = 0.15;
    const seamRadius = 0.008;
    const segments = 64;
    
    const createSeamCurve = (offset) => {
      const points = [];
      for (let i = 0; i <= segments; i++) {
        const t = (i / segments) * Math.PI * 2;
        const x = radius * Math.cos(t) * Math.cos(t * 0.5 + offset);
        const y = radius * Math.sin(t) * 0.8;
        const z = radius * Math.cos(t) * Math.sin(t * 0.5 + offset);
        
        const len = Math.sqrt(x * x + y * y + z * z);
        const scale = radius / len;
        points.push(new THREE.Vector3(x * scale, y * scale, z * scale));
      }
      const curve = new THREE.CatmullRomCurve3(points, true);
      return new THREE.Mesh(new THREE.TubeGeometry(curve, segments, seamRadius, 8, true), seamMaterial);
    };
    
    seamGroup.add(createSeamCurve(0));
    seamGroup.add(createSeamCurve(Math.PI));
    return seamGroup;
  }

  createBall(speed, currentLevel) {
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 32, 32),
      new THREE.MeshStandardMaterial({ color: 0xf8f8f0, roughness: 0.4, metalness: 0.0 })
    );
    ball.add(this.createBaseballSeams());
    ball.castShadow = true;
    
    let trajectory = 'straight';
    if (currentLevel === 3) trajectory = ['straight', 'curve'][Math.floor(Math.random() * 2)];
    else if (currentLevel > 3) trajectory = ['straight', 'curve', 'random'][Math.floor(Math.random() * 3)];
    
    const startPos = new THREE.Vector3(0, 1.8, -8);
    const endX = (Math.random() - 0.5) * 1.0;
    const endY = 0.8 + Math.random() * 0.8;
    const endPos = new THREE.Vector3(endX, endY, 2);
    
    ball.position.copy(startPos);
    this.scene.add(ball);
    
    let controlPoint;
    if (trajectory === 'curve') {
      controlPoint = new THREE.Vector3((Math.random() - 0.5) * 4, startPos.y + Math.random() * 2, -3);
    } else if (trajectory === 'random') {
      controlPoint = new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 3, -3 + Math.random() * 2);
    }
    
    return { mesh: ball, velocity: new THREE.Vector3(), trajectory, t: 0, startPos, endPos, controlPoint };
  }

  createLimb(radius, length, material) {
    const group = new THREE.Group();
    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 12), material);
    cylinder.castShadow = true;
    group.add(cylinder);
    
    const topSphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8), material);
    topSphere.position.y = length / 2;
    topSphere.castShadow = true;
    group.add(topSphere);
    
    const bottomSphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8), material);
    bottomSphere.position.y = -length / 2;
    bottomSphere.castShadow = true;
    group.add(bottomSphere);
    return group;
  }

  createPitcher() {
    const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xe8beac, roughness: 0.6, metalness: 0.1 });
    const uniformMaterial = new THREE.MeshStandardMaterial({ color: 0x2244aa, roughness: 0.7, metalness: 0.1 });
    const pantsMaterial = new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.8, metalness: 0.0 });
    const capMaterial = new THREE.MeshStandardMaterial({ color: 0x1a3366, roughness: 0.5, metalness: 0.1 });
    const gloveMaterial = new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.9, metalness: 0.0 });
    const shoeMaterial = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6, metalness: 0.2 });
    const beltMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.5 });

    const pitcher = new THREE.Group();
    const hipsPivot = new THREE.Group(); hipsPivot.position.y = 1.0; pitcher.add(hipsPivot);
    const torsoPivot = new THREE.Group(); torsoPivot.position.y = 0; hipsPivot.add(torsoPivot);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.6, 16), uniformMaterial);
    torso.position.y = 0.3; torso.castShadow = true; torsoPivot.add(torso);
    
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), uniformMaterial);
    chest.scale.set(1, 0.8, 0.7); chest.position.y = 0.55; chest.castShadow = true; torsoPivot.add(chest);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 12), skinMaterial);
    neck.position.y = 0.75; neck.castShadow = true; torsoPivot.add(neck);

    const headPivot = new THREE.Group(); headPivot.position.y = 0.85; torsoPivot.add(headPivot);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 24), skinMaterial);
    head.scale.set(1, 1.1, 1); head.castShadow = true; headPivot.add(head);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), capMaterial);
    cap.position.y = 0.02; cap.castShadow = true; headPivot.add(cap);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.02, 16, 1, false, -Math.PI/3, Math.PI * 2/3), capMaterial);
    brim.position.set(0, 0.02, 0.12); brim.rotation.x = -0.3; brim.castShadow = true; headPivot.add(brim);

    const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0x222222 });
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMaterial); leftEye.position.set(-0.05, 0, 0.14); headPivot.add(leftEye);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMaterial); rightEye.position.set(0.05, 0, 0.14); headPivot.add(rightEye);

    const rightShoulderPivot = new THREE.Group(); rightShoulderPivot.position.set(-0.32, 0.55, 0); torsoPivot.add(rightShoulderPivot);
    const rightUpperArm = this.createLimb(0.06, 0.25, uniformMaterial); rightUpperArm.position.y = -0.15; rightShoulderPivot.add(rightUpperArm);
    const rightElbowPivot = new THREE.Group(); rightElbowPivot.position.set(0, -0.32, 0); rightShoulderPivot.add(rightElbowPivot);
    const rightForearm = this.createLimb(0.05, 0.22, skinMaterial); rightForearm.position.y = -0.14; rightElbowPivot.add(rightForearm);
    const rightWristPivot = new THREE.Group(); rightWristPivot.position.set(0, -0.28, 0); rightElbowPivot.add(rightWristPivot);
    const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), skinMaterial);
    rightHand.scale.set(0.8, 1, 0.6); rightHand.position.y = -0.03; rightHand.castShadow = true; rightWristPivot.add(rightHand);

    const leftShoulderPivot = new THREE.Group(); leftShoulderPivot.position.set(0.32, 0.55, 0); torsoPivot.add(leftShoulderPivot);
    const leftUpperArm = this.createLimb(0.06, 0.25, uniformMaterial); leftUpperArm.position.y = -0.15; leftShoulderPivot.add(leftUpperArm);
    const leftElbowPivot = new THREE.Group(); leftElbowPivot.position.set(0, -0.32, 0); leftShoulderPivot.add(leftElbowPivot);
    const leftForearm = this.createLimb(0.05, 0.22, skinMaterial); leftForearm.position.y = -0.14; leftElbowPivot.add(leftForearm);
    const leftWristPivot = new THREE.Group(); leftWristPivot.position.set(0, -0.28, 0); leftElbowPivot.add(leftWristPivot);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), gloveMaterial);
    glove.scale.set(1, 1.2, 0.5); glove.position.y = -0.05; glove.castShadow = true; leftWristPivot.add(glove);
    const pocket = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), new THREE.MeshStandardMaterial({ color: 0x2a1a0a, roughness: 1 }));
    pocket.scale.set(1, 1, 0.3); pocket.position.set(0, 0, 0.04); glove.add(pocket);

    const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.2, 16), pantsMaterial); hips.castShadow = true; hipsPivot.add(hips);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.05, 16), beltMaterial); belt.position.y = 0.08; belt.castShadow = true; hipsPivot.add(belt);

    const rightHipPivot = new THREE.Group(); rightHipPivot.position.set(-0.1, -0.1, 0); hipsPivot.add(rightHipPivot);
    const rightThigh = this.createLimb(0.08, 0.35, pantsMaterial); rightThigh.position.y = -0.22; rightHipPivot.add(rightThigh);
    const rightKneePivot = new THREE.Group(); rightKneePivot.position.set(0, -0.45, 0); rightHipPivot.add(rightKneePivot);
    const rightShin = this.createLimb(0.06, 0.35, pantsMaterial); rightShin.position.y = -0.22; rightKneePivot.add(rightShin);
    const rightFootPivot = new THREE.Group(); rightFootPivot.position.set(0, -0.45, 0); rightKneePivot.add(rightFootPivot);
    const rightFoot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.2), shoeMaterial); rightFoot.position.set(0, -0.03, 0.04); rightFoot.castShadow = true; rightFootPivot.add(rightFoot);

    const leftHipPivot = new THREE.Group(); leftHipPivot.position.set(0.1, -0.1, 0); hipsPivot.add(leftHipPivot);
    const leftThigh = this.createLimb(0.08, 0.35, pantsMaterial); leftThigh.position.y = -0.22; leftHipPivot.add(leftThigh);
    const leftKneePivot = new THREE.Group(); leftKneePivot.position.set(0, -0.45, 0); leftHipPivot.add(leftKneePivot);
    const leftShin = this.createLimb(0.06, 0.35, pantsMaterial); leftShin.position.y = -0.22; leftKneePivot.add(leftShin);
    const leftFootPivot = new THREE.Group(); leftFootPivot.position.set(0, -0.45, 0); leftKneePivot.add(leftFootPivot);
    const leftFoot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.2), shoeMaterial); leftFoot.position.set(0, -0.03, 0.04); leftFoot.castShadow = true; leftFootPivot.add(leftFoot);

    pitcher.position.set(0, 0, -8);
    this.scene.add(pitcher);

    this.pitcherParts = {
      pitcher, hipsPivot, torsoPivot, headPivot,
      rightShoulderPivot, rightElbowPivot, rightWristPivot,
      leftShoulderPivot, leftElbowPivot, leftWristPivot,
      rightHipPivot, rightKneePivot, rightFootPivot,
      leftHipPivot, leftKneePivot, leftFootPivot,
    };

    return pitcher;
  }

  createBaseballField() {
    const grassMaterial = new THREE.MeshStandardMaterial({ color: 0x2d5016, roughness: 0.9 });
    const dirtMaterial = new THREE.MeshStandardMaterial({ color: 0xc4a574, roughness: 0.95 });
    const lineMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const baseMaterial = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.3 });
    const rubberMaterial = new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.4 });
    
    const homeZ = 1.5;
    const moundZ = -8;
    const baseDistance = 22; 
    const diamondCenterZ = homeZ - baseDistance / 2;
    
    const outfield = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), grassMaterial);
    outfield.rotation.x = -Math.PI / 2; outfield.position.y = -0.01; outfield.receiveShadow = true;
    this.scene.add(outfield);
    
    const infieldSize = baseDistance * 1.4; 
    const infield = new THREE.Mesh(new THREE.PlaneGeometry(infieldSize, infieldSize), dirtMaterial);
    infield.rotation.x = -Math.PI / 2; infield.rotation.z = Math.PI / 4; infield.position.set(0, 0.001, diamondCenterZ); infield.receiveShadow = true;
    this.scene.add(infield);
    
    const innerGrassSize = baseDistance * 1.1;
    const innerGrass = new THREE.Mesh(new THREE.PlaneGeometry(innerGrassSize, innerGrassSize), grassMaterial);
    innerGrass.rotation.x = -Math.PI / 2; innerGrass.rotation.z = Math.PI / 4; innerGrass.position.set(0, 0.002, diamondCenterZ); innerGrass.receiveShadow = true;
    this.scene.add(innerGrass);
    
    const homeDirt = new THREE.Mesh(new THREE.CircleGeometry(2.5, 32), dirtMaterial);
    homeDirt.rotation.x = -Math.PI / 2; homeDirt.position.set(0, 0.003, homeZ); homeDirt.receiveShadow = true;
    this.scene.add(homeDirt);
    
    const moundRadius = 3; const moundHeight = 0.25;
    const mound = new THREE.Mesh(new THREE.SphereGeometry(moundRadius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), dirtMaterial);
    mound.scale.y = moundHeight / moundRadius; mound.position.set(0, 0, moundZ); mound.receiveShadow = true;
    this.scene.add(mound);
    
    const rubber = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.15), rubberMaterial);
    rubber.position.set(0, moundHeight + 0.02, moundZ);
    this.scene.add(rubber);
    
    const homePlateShape = new THREE.Shape();
    homePlateShape.moveTo(0, 0.3); homePlateShape.lineTo(0.3, 0.15); homePlateShape.lineTo(0.3, -0.2); homePlateShape.lineTo(-0.3, -0.2); homePlateShape.lineTo(-0.3, 0.15); homePlateShape.closePath();
    const homePlate = new THREE.Mesh(new THREE.ExtrudeGeometry(homePlateShape, { depth: 0.03, bevelEnabled: false }), baseMaterial);
    homePlate.rotation.x = -Math.PI / 2; homePlate.position.set(0, 0.01, homeZ);
    this.scene.add(homePlate);
    
    // DÜZELTME 1: Çökme hatasını gidermek için position zincirlemesi kaldırıldı.
    const createBatterBox = (offsetX) => {
      const boxGroup = new THREE.Group();
      
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.01, 0.06), lineMaterial);
      m1.position.set(0, 0.01, -0.65);
      boxGroup.add(m1);
      
      const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.01, 0.06), lineMaterial);
      m2.position.set(0, 0.01, 0.65);
      boxGroup.add(m2);
      
      const m3 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 1.3), lineMaterial);
      m3.position.set(-0.45, 0.01, 0);
      boxGroup.add(m3);
      
      const m4 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 1.3), lineMaterial);
      m4.position.set(0.45, 0.01, 0);
      boxGroup.add(m4);
      
      boxGroup.position.set(offsetX, 0, homeZ);
      this.scene.add(boxGroup);
    };
    
    createBatterBox(-1.0); createBatterBox(1.0);  
    
    const catcherBoxFront = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.01, 0.06), lineMaterial);
    catcherBoxFront.position.set(0, 0.01, homeZ + 1.0);
    this.scene.add(catcherBoxFront);
    
    const createFoulLine = (angle) => {
      const lineGroup = new THREE.Group();
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 50), lineMaterial);
      line.position.set(0, 0.01, homeZ - 25);
      lineGroup.add(line); lineGroup.position.set(0, 0, homeZ); lineGroup.rotation.y = angle;
      this.scene.add(lineGroup);
    };
    createFoulLine(Math.PI / 4); createFoulLine(-Math.PI / 4); 
    
    const baseGeom = new THREE.BoxGeometry(0.4, 0.06, 0.4);
    const baseDiagonalOffset = baseDistance / Math.sqrt(2);
    
    const firstBase = new THREE.Mesh(baseGeom, baseMaterial); firstBase.position.set(baseDiagonalOffset, 0.03, homeZ - baseDiagonalOffset); this.scene.add(firstBase);
    const secondBase = new THREE.Mesh(baseGeom, baseMaterial); secondBase.rotation.y = Math.PI / 4; secondBase.position.set(0, 0.03, homeZ - baseDistance); this.scene.add(secondBase);
    const thirdBase = new THREE.Mesh(baseGeom, baseMaterial); thirdBase.position.set(-baseDiagonalOffset, 0.03, homeZ - baseDiagonalOffset); this.scene.add(thirdBase);

    const standsMaterial = new THREE.MeshStandardMaterial({ color: 0x4a4a4a, roughness: 0.9, metalness: 0.1 });
    const seatMaterial = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.7, metalness: 0.1 });
    const seatMaterial2 = new THREE.MeshStandardMaterial({ color: 0x8b2323, roughness: 0.7, metalness: 0.1 });
    const wallRadius = 40;
    const standsRadius = 46;

    const wallCurve = new THREE.EllipseCurve(0, diamondCenterZ, wallRadius, wallRadius, Math.PI * 0.15, Math.PI * 0.85, false, 0);
    const wallCatmull = new THREE.CatmullRomCurve3(wallCurve.getPoints(50).map(p => new THREE.Vector3(p.x, 0, p.y)));
    const wall = new THREE.Mesh(new THREE.TubeGeometry(wallCatmull, 50, 2, 8, false), new THREE.MeshStandardMaterial({ color: 0x1a472a, roughness: 0.8 }));
    wall.position.y = 2; this.scene.add(wall);

    const concourseShape = new THREE.Shape();
    concourseShape.absarc(0, 0, standsRadius, Math.PI * 1.1, Math.PI * 1.9, false);
    concourseShape.absarc(0, 0, wallRadius + 2, Math.PI * 1.9, Math.PI * 1.1, true);
    const concourse = new THREE.Mesh(new THREE.ShapeGeometry(concourseShape, 32), standsMaterial);
    concourse.rotation.x = -Math.PI / 2; concourse.position.set(0, 0.01, diamondCenterZ); concourse.receiveShadow = true;
    this.scene.add(concourse);

    const standsHeight = 15; const standsTiers = 5; const tierHeight = standsHeight / standsTiers; const tierDepth = 4;
    const arcStartAngle = Math.PI * 1.12; const arcEndAngle = Math.PI * 1.88; const arcSpan = arcEndAngle - arcStartAngle;
    
    for (let tier = 0; tier < standsTiers; tier++) {
      const tierRadius = standsRadius + tier * tierDepth;
      const tierY = tier * tierHeight;
      
      const tierArcShape = new THREE.Shape();
      tierArcShape.absarc(0, 0, tierRadius + tierDepth, arcStartAngle, arcEndAngle, false);
      tierArcShape.absarc(0, 0, tierRadius, arcEndAngle, arcStartAngle, true);
      
      const platform = new THREE.Mesh(new THREE.ShapeGeometry(tierArcShape, 32), standsMaterial);
      platform.rotation.x = -Math.PI / 2; platform.position.set(0, tierY + 0.1 - 3, diamondCenterZ); platform.receiveShadow = true;
      this.scene.add(platform);
      
      const backWallCurve = new THREE.EllipseCurve(0, diamondCenterZ, tierRadius + tierDepth, tierRadius + tierDepth, arcStartAngle, arcEndAngle, false, 0);
      const backWallSpline = new THREE.CatmullRomCurve3(backWallCurve.getPoints(40).map(p => new THREE.Vector3(p.x, 0, p.y)));
      const backWall = new THREE.Mesh(new THREE.TubeGeometry(backWallSpline, 40, tierHeight / 2, 8, false), standsMaterial);
      backWall.position.y = tierY + tierHeight / 2 - 3; this.scene.add(backWall);
      
      const seatMat = tier % 2 === 0 ? seatMaterial : seatMaterial2;
      for (let row = 0; row < 3; row++) {
        const rowRadius = tierRadius + row * 1.2 + 0.6;
        const numSeats = Math.floor((arcSpan * rowRadius) / 0.8);
        for (let s = 0; s < numSeats; s++) {
          const angle = arcStartAngle + (s / numSeats) * arcSpan;
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.5), seatMat);
          seat.position.set(Math.cos(angle) * rowRadius, tierY + 0.4 - 3, diamondCenterZ + Math.sin(angle) * rowRadius);
          seat.rotation.y = angle + Math.PI / 2; seat.castShadow = true; this.scene.add(seat);
        }
      }
    }
    
    const roofRadius = standsRadius + standsTiers * tierDepth + 2;
    const roofCurve = new THREE.EllipseCurve(0, diamondCenterZ, roofRadius, roofRadius, Math.PI * 1.1, Math.PI * 1.9, false, 0);
    const roofSpline = new THREE.CatmullRomCurve3(roofCurve.getPoints(50).map(p => new THREE.Vector3(p.x, 0, p.y)));
    const roof = new THREE.Mesh(new THREE.TubeGeometry(roofSpline, 50, 1.5, 8, false), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.5, metalness: 0.3 }));
    roof.position.y = standsHeight + 2 - 3; this.scene.add(roof);
    
    for (let i = 0; i < 12; i++) {
      const angle = Math.PI * 1.12 + (i / 11) * (Math.PI * 0.76);
      const pillarRadius = standsRadius + standsTiers * tierDepth;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, standsHeight + 2, 8), new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.6, metalness: 0.2 }));
      pillar.position.set(Math.cos(angle) * pillarRadius, (standsHeight + 2) / 2 - 3, diamondCenterZ + Math.sin(angle) * pillarRadius);
      pillar.castShadow = true; this.scene.add(pillar);
    }
  }

  createGlove() {
    const gloveGroup = new THREE.Group();
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0xA0522D, roughness: 0.75, metalness: 0.02 });
    const darkLeatherMat = new THREE.MeshStandardMaterial({ color: 0x654321, roughness: 0.85, metalness: 0.01 });
    
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 48), leatherMat); body.scale.set(1.0, 0.9, 0.35); gloveGroup.add(body);
    const pocket = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 32), darkLeatherMat); pocket.position.set(0, 0.02, 0.08); pocket.scale.set(0.75, 0.65, 0.15); gloveGroup.add(pocket);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 24), leatherMat); thumb.position.set(-0.35, -0.08, 0.04); thumb.scale.set(0.7, 1.5, 0.55); thumb.rotation.z = Math.PI / 4; gloveGroup.add(thumb);
    const fingers = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 24), leatherMat); fingers.position.set(0.3, 0.08, 0.04); fingers.scale.set(0.65, 1.4, 0.5); fingers.rotation.z = -Math.PI / 5; gloveGroup.add(fingers);
    
    gloveGroup.rotation.x = 0.25;
    const parentMesh = new THREE.Mesh(new THREE.SphereGeometry(0.01, 4, 4), new THREE.MeshBasicMaterial({ visible: false }));
    parentMesh.add(gloveGroup); parentMesh.position.set(0, 1, 1.5);
    this.scene.add(parentMesh); return parentMesh;
  }

  animatePitch(phase) {
    const parts = this.pitcherParts; if (!parts) return;
    const easeInOutQuad = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const easeOutQuad = (t) => 1 - (1 - t) * (1 - t);
    const easeInQuad = (t) => t * t;
    const easeOutBack = (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);
    const lerp = (a, b, t) => a + (b - a) * t;

    const { torsoPivot, rightShoulderPivot, rightElbowPivot, leftShoulderPivot, leftElbowPivot, leftHipPivot, leftKneePivot } = parts;

    if (phase < 0.15) {
      const et = easeInOutQuad(phase / 0.15);
      leftShoulderPivot.rotation.x = lerp(0, -0.8, et); leftElbowPivot.rotation.x = lerp(0, -1.2, et); rightShoulderPivot.rotation.x = lerp(0, -0.8, et); rightElbowPivot.rotation.x = lerp(0, -1.2, et);
    } else if (phase < 0.35) {
      const et = easeOutQuad((phase - 0.15) / 0.2);
      leftHipPivot.rotation.x = lerp(0, -1.8, et); leftKneePivot.rotation.x = lerp(0.1, 1.6, et); torsoPivot.rotation.y = lerp(0, -0.6, et);
    } else if (phase < 0.55) {
      const et = easeInOutQuad((phase - 0.35) / 0.2);
      rightShoulderPivot.rotation.x = lerp(-0.8, -2.5, et); rightElbowPivot.rotation.x = lerp(-1.2, -1.8, et);
    } else if (phase < 0.7) {
      const et = easeInQuad((phase - 0.55) / 0.15);
      leftHipPivot.rotation.x = lerp(-1.8, 0.3, et); leftKneePivot.rotation.x = lerp(1.6, 0.2, et); rightShoulderPivot.rotation.x = lerp(-2.5, -1.5, et); rightElbowPivot.rotation.x = lerp(-1.8, -1.2, et);
    } else if (phase < 0.8) {
      const et = easeOutQuad((phase - 0.7) / 0.1);
      rightShoulderPivot.rotation.x = lerp(-1.5, -0.5, et); rightElbowPivot.rotation.x = lerp(-1.2, -1.0, et);
    } else {
      const et = easeOutBack((phase - 0.8) / 0.2);
      rightShoulderPivot.rotation.x = lerp(-0.5, -0.4, et);
    }
  }

  resetPitcher() {
    if (!this.pitcherParts) return;
    const parts = this.pitcherParts;
    parts.pitcher.rotation.set(0, 0, 0); parts.torsoPivot.rotation.set(0, 0, 0); parts.hipsPivot.rotation.set(0, 0, 0); parts.hipsPivot.position.y = 1.0;
    parts.headPivot.rotation.set(0, 0, 0); parts.rightShoulderPivot.rotation.set(0, 0, 0); parts.rightElbowPivot.rotation.set(0, 0, 0);
    parts.leftShoulderPivot.rotation.set(0, 0, 0); parts.leftElbowPivot.rotation.set(0, 0, 0); parts.leftHipPivot.rotation.set(0, 0, 0);
    parts.leftKneePivot.rotation.set(0, 0, 0); parts.rightHipPivot.rotation.set(0, 0, 0); parts.rightKneePivot.rotation.set(0, 0, 0);
  }

  animate() {
    this.animationFrameId = requestAnimationFrame(this.animate);
    const state = gameStore.getState();

    if (this.glove && this.glovePosition) {
      const targetX = (this.glovePosition.x - 0.5) * 4;
      const targetY = 0.3 + (1 - this.glovePosition.y) * 2.5;
      this.glove.position.x += (targetX - this.glove.position.x) * 0.15;
      this.glove.position.y += (targetY - this.glove.position.y) * 0.15;
      const scale = this.isGripping ? 0.7 : 1;
      this.glove.scale.lerp(new THREE.Vector3(scale, scale, scale), 0.2);
    }

    if (this.pitcherParts) {
      if (state.status === 'pitching' || state.status === 'flying') {
        const elapsed = Date.now() - this.pitchStartTime;
        this.animatePitch(Math.min(Math.max(elapsed / 1500, 0), 1));
      } else if (state.status === 'waiting') {
        this.resetPitcher();
      }
    }

    if (this.ball && state.status === 'flying') {
      this.ball.t += 0.008 * state.ballSpeed;
      if (this.ball.t >= 1) {
        this.ball.mesh.position.y -= 0.1;
        this.ball.mesh.position.z += 0.05;
        
        if (this.ball.mesh.position.y < -1) { 
          this.scene.remove(this.ball.mesh); 
          this.ball = null; 
          gameStore.missBall(); 
        }
      } else {
        const t = this.ball.t;
        if (this.ball.trajectory === 'straight') this.ball.mesh.position.lerpVectors(this.ball.startPos, this.ball.endPos, t);
        else if (this.ball.controlPoint) {
          const t1 = 1 - t;
          this.ball.mesh.position.set(
            t1 * t1 * this.ball.startPos.x + 2 * t1 * t * this.ball.controlPoint.x + t * t * this.ball.endPos.x,
            t1 * t1 * this.ball.startPos.y + 2 * t1 * t * this.ball.controlPoint.y + t * t * this.ball.endPos.y,
            t1 * t1 * this.ball.startPos.z + 2 * t1 * t * this.ball.controlPoint.z + t * t * this.ball.endPos.z
          );
        }
        this.ball.mesh.rotation.x += 0.2; this.ball.mesh.rotation.y += 0.1;
        
        if (this.glove && t > 0.65 && t < 0.98 && this.ball.mesh.position.distanceTo(this.glove.position) < 1.2 && this.isGripping && !this.lastGripState) {
          this.scene.remove(this.ball.mesh); 
          this.ball = null; 
          gameStore.catchBall();
        }
      }
    }

    this.lastGripState = this.isGripping;
    this.renderer.render(this.scene, this.camera);
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    });
  }
}