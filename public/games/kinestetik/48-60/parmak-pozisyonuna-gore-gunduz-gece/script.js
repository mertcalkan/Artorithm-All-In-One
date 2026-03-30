// --- UYGULAMA DURUMU ---
let currentMode = 'hand'; // hand, head, pinch
let currentTime = 12; // 0 - 24
let targetTime = 12;

// Medya ve Takip Değişkenleri
let video;
let handsData = [];
let facesData = [];
let isModelsLoaded = false;
let isGameStarted = false;

// Pinch Mantığı
let isPinched = false;
let isDayToggle = true; 

// --- THREE.JS KURULUMU ---
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x87ceeb, 0.015);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 6, 18);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// --- GLSL GÖKYÜZÜ SHADER ---
const skyGeo = new THREE.SphereGeometry(100, 32, 15);
const skyMat = new THREE.ShaderMaterial({
  uniforms: { timeOfDay: { value: 12.0 } },
  vertexShader: `
    varying vec3 vWorldPosition;
    void main() {
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float timeOfDay;
    varying vec3 vWorldPosition;
    void main() {
      vec3 direction = normalize(vWorldPosition);
      vec3 nightTop = vec3(0.01, 0.01, 0.08);
      vec3 nightBot = vec3(0.05, 0.05, 0.15);
      vec3 dayTop = vec3(0.2, 0.5, 0.9);
      vec3 dayBot = vec3(0.6, 0.8, 1.0);
      vec3 sunsetTop = vec3(0.3, 0.2, 0.5);
      vec3 sunsetBot = vec3(1.0, 0.4, 0.1);

      float t = mod(timeOfDay, 24.0) / 24.0; 
      float h = smoothstep(-0.2, 0.5, direction.y);

      vec3 color;
      if(t < 0.25 || t > 0.75) {
         color = mix(nightBot, nightTop, h);
         float starVal = fract(sin(dot(direction.xy, vec2(12.9898, 78.233))) * 43758.5453);
         if(starVal > 0.995 && direction.y > 0.0) color += vec3(1.0);
      } else if(t > 0.35 && t < 0.65) {
         color = mix(dayBot, dayTop, h);
      } else {
         float blend = (t < 0.5) ? smoothstep(0.25, 0.35, t) : smoothstep(0.75, 0.65, t);
         vec3 midColor = mix(sunsetBot, sunsetTop, h);
         vec3 targetColor = (t < 0.5) ? mix(dayBot, dayTop, h) : mix(dayBot, dayTop, h);
         color = mix(midColor, targetColor, blend);
      }
      gl_FragColor = vec4(color, 1.0);
    }
  `,
  side: THREE.BackSide
});
const sky = new THREE.Mesh(skyGeo, skyMat);
scene.add(sky);

// --- AYDINLATMA ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffee, 1.5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 1024;
sunLight.shadow.mapSize.height = 1024;
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 150;
sunLight.shadow.camera.left = -20;
sunLight.shadow.camera.right = 20;
sunLight.shadow.camera.top = 20;
sunLight.shadow.camera.bottom = -20;
scene.add(sunLight);

// --- GÖKYÜZÜ OBJELERİ ---
const celestialGroup = new THREE.Group();
scene.add(celestialGroup);

const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 32), new THREE.MeshBasicMaterial({ color: 0xffdd00 }));
const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(3, 32, 32), new THREE.MeshBasicMaterial({ color: 0xdddddd }));
celestialGroup.add(sunMesh);
celestialGroup.add(moonMesh);

// --- BULUTLAR ---
const clouds = [];
const cloudMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.8,
  metalness: 0.1
});
const cloudSphereGeo = new THREE.SphereGeometry(1, 16, 16);

function createCloud(x, y, z) {
  const cloud = new THREE.Group();
  
  const positions = [
    [0, 0, 0, 1.5], [-1.2, 0.2, 0, 1.2], [1.2, 0.2, 0, 1.2],
    [0, 0.5, 0.8, 1], [0, 0.5, -0.8, 1], [-0.6, -0.3, 0.5, 0.9],
    [0.6, -0.3, 0.5, 0.9]
  ];

  positions.forEach(([cx, cy, cz, scale]) => {
    const sphere = new THREE.Mesh(cloudSphereGeo, cloudMat);
    sphere.position.set(cx, cy, cz);
    sphere.scale.setScalar(scale);
    sphere.castShadow = true;
    cloud.add(sphere);
  });
  
  cloud.position.set(x, y, z);
  cloud.scale.setScalar(1.2); 
  scene.add(cloud);
  clouds.push(cloud);
}
createCloud(-15, 12, -20);
createCloud(10, 15, -25);
createCloud(25, 10, -15);
createCloud(-25, 14, -10);

// --- ÇEVRE MATERYALLERİ & OPTİMİZASYON ---
const grassMat = new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 1.0 });
const roadMat = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.9 });
const houseMat = new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.8 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.9 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
const treeLeafPineMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, flatShading: true });
const treeLeafRoundMat = new THREE.MeshStandardMaterial({ color: 0x43a047, flatShading: true });

const windowMaterials = []; 

const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), grassMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Yol ve Yol Çizgileri
const roadGroup = new THREE.Group();
const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 200), roadMat);
road.rotation.x = -Math.PI / 2;
road.position.y = 0.05;
road.receiveShadow = true;
roadGroup.add(road);

const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
for(let i = -100; i < 100; i += 4) {
  const line = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 2), lineMat);
  line.rotation.x = -Math.PI / 2;
  line.position.set(0, 0.06, i);
  roadGroup.add(line);
}
scene.add(roadGroup);

const environmentGroup = new THREE.Group();
scene.add(environmentGroup);

function createHouse(x, z, rotationY = 0) {
  const house = new THREE.Group();
  
  const body = new THREE.Mesh(new THREE.BoxGeometry(3, 2.5, 3), houseMat);
  body.position.y = 1.25;
  body.castShadow = true; body.receiveShadow = true;
  house.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 2, 4), roofMat);
  roof.position.y = 3.5;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  house.add(roof);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.5, 0.5), roofMat);
  chimney.position.set(0.8, 3.2, -0.5);
  chimney.castShadow = true;
  house.add(chimney);

  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.5), woodMat);
  door.position.set(0, 0.75, 1.51);
  house.add(door);

  const winMat = new THREE.MeshStandardMaterial({ color: 0x87ceeb, roughness: 0.2 });
  windowMaterials.push(winMat);
  
  const win1 = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), winMat);
  win1.position.set(-0.8, 1.5, 1.51);
  const win2 = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), winMat);
  win2.position.set(0.8, 1.5, 1.51);
  house.add(win1, win2);

  house.position.set(x, 0, z);
  house.rotation.y = rotationY;
  environmentGroup.add(house);
}

function createTree(x, z, type = 'pine') {
  const tree = new THREE.Group();
  
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.5, 6), woodMat);
  trunk.position.y = 0.75;
  trunk.rotation.z = (Math.random() - 0.5) * 0.2; 
  trunk.castShadow = true;
  tree.add(trunk);

  if (type === 'pine') {
    const leaves = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3, 7), treeLeafPineMat);
    leaves.position.y = 2.5;
    leaves.castShadow = true;
    tree.add(leaves);
  } else {
    const leaves1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2), treeLeafRoundMat);
    leaves1.position.y = 2.2;
    leaves1.castShadow = true;
    const leaves2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9), treeLeafRoundMat);
    leaves2.position.set(0.6, 2.8, -0.4);
    leaves2.castShadow = true;
    tree.add(leaves1, leaves2);
  }

  tree.position.set(x, 0, z);
  environmentGroup.add(tree);
}

// --- YENİ ALANLAR: Tel Çitli Panyalı Basketbol Sahası ve Park ---
function createBasketballCourt(x, z) {
  const courtGroup = new THREE.Group();
  
  // Zemin
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 14), new THREE.MeshStandardMaterial({color: 0xcc5500, roughness: 0.9}));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.06;
  floor.receiveShadow = true;
  courtGroup.add(floor);
  
  // Pota Direği
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 4), new THREE.MeshStandardMaterial({color: 0x888888}));
  pole.position.set(0, 2, -6.5);
  pole.castShadow = true;
  
  // Panya Zemin (Ana beyaz tahta)
  const board = new THREE.Mesh(new THREE.BoxGeometry(2, 1.4, 0.1), new THREE.MeshStandardMaterial({color: 0xffffff}));
  board.position.set(0, 3.5, -6.4);
  board.castShadow = true;
  
  // Panya Kırmızı Çerçevesi (Sadece Dış Çizgiler)
  const redMat = new THREE.MeshBasicMaterial({color: 0xff0000});
  const borderTop = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.11), redMat);
  borderTop.position.set(0, 3.6, -6.4);
  const borderBot = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.11), redMat);
  borderBot.position.set(0, 3.0, -6.4);
  const borderLeft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.65, 0.11), redMat);
  borderLeft.position.set(-0.4, 3.3, -6.4);
  const borderRight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.65, 0.11), redMat);
  borderRight.position.set(0.4, 3.3, -6.4);
  
  // Pota Çemberi
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 8, 16), new THREE.MeshStandardMaterial({color: 0xff0000}));
  hoop.rotation.x = Math.PI / 2;
  hoop.position.set(0, 3.0, -6.0);
  
  // Pota Filesi (Net)
  const netGeo = new THREE.CylinderGeometry(0.4, 0.25, 0.6, 12, 4, true);
  const netMat = new THREE.MeshBasicMaterial({color: 0xffffff, wireframe: true, transparent: true, opacity: 0.8});
  const net = new THREE.Mesh(netGeo, netMat);
  net.position.set(0, 2.7, -6.0);
  
  courtGroup.add(pole, board, borderTop, borderBot, borderLeft, borderRight, hoop, net);

  // Tel Çitler (Çok daha sık ve gerçekçi wireframe deseni ile)
  const fenceH = 4;
  const wireMat = new THREE.MeshBasicMaterial({color: 0x666666, wireframe: true, transparent: true, opacity: 0.4});
  const solidMat = new THREE.MeshStandardMaterial({color: 0x444444}); 
  
  const backFence = new THREE.Mesh(new THREE.PlaneGeometry(10, fenceH, 40, 16), wireMat);
  backFence.position.set(0, fenceH/2, -7);
  
  const sideFenceGeo = new THREE.PlaneGeometry(14, fenceH, 56, 16);
  const leftFence = new THREE.Mesh(sideFenceGeo, wireMat);
  leftFence.rotation.y = Math.PI / 2;
  leftFence.position.set(-5, fenceH/2, 0);
  
  const rightFence = new THREE.Mesh(sideFenceGeo, wireMat);
  rightFence.rotation.y = -Math.PI / 2;
  rightFence.position.set(5, fenceH/2, 0);
  
  // Çit Direkleri
  const postGeo = new THREE.CylinderGeometry(0.05, 0.05, fenceH);
  const post1 = new THREE.Mesh(postGeo, solidMat); post1.position.set(-5, fenceH/2, -7);
  const post2 = new THREE.Mesh(postGeo, solidMat); post2.position.set(5, fenceH/2, -7);
  const post3 = new THREE.Mesh(postGeo, solidMat); post3.position.set(-5, fenceH/2, 7);
  const post4 = new THREE.Mesh(postGeo, solidMat); post4.position.set(5, fenceH/2, 7);
  
  courtGroup.add(backFence, leftFence, rightFence, post1, post2, post3, post4);

  courtGroup.position.set(x, 0, z);
  environmentGroup.add(courtGroup);
}

function createPark(x, z) {
  const parkGroup = new THREE.Group();
  
  // Kum Zemin (Dairesel / Eliptik Formda)
  const floorGeo = new THREE.CircleGeometry(8, 32);
  const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({color: 0xeedc82, roughness: 1}));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.06;
  floor.scale.set(1.2, 1.0, 1.0); // Elips görünümü vermek için X ekseninde biraz uzatıyoruz
  floor.receiveShadow = true;
  parkGroup.add(floor);
  
  // Oturma Bankları Oluşturucu
  function createBench(bx, bz, rotY) {
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 0.8), woodMat);
    seat.position.set(0, 0.5, 0);
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.8, 0.1), woodMat);
    back.position.set(0, 0.9, -0.4);
    back.castShadow = true;
    const legMat = new THREE.MeshStandardMaterial({color: 0x222222});
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.8), legMat);
    leg1.position.set(-1, 0.25, 0);
    const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.8), legMat);
    leg2.position.set(1, 0.25, 0);
    bench.add(seat, back, leg1, leg2);
    bench.position.set(bx, 0, bz);
    bench.rotation.y = rotY;
    parkGroup.add(bench);
  }
  
  // Görünür noktalara bank yerleşimi
  createBench(-4, 4, Math.PI / 8); 
  createBench(4, 4, -Math.PI / 8);
  createBench(0, 6, 0);
  
  // Kıvrımlı Kaydırak
  const slideGroup = new THREE.Group();
  const slidePoints = [];
  for (let i = 0; i <= Math.PI * 3; i += 0.2) {
      slidePoints.push(new THREE.Vector3(Math.cos(i) * 1.2, 3.5 - (i / (Math.PI * 3)) * 3, Math.sin(i) * 1.2));
  }
  const slideCurve = new THREE.CatmullRomCurve3(slidePoints);
  const slideGeo = new THREE.TubeGeometry(slideCurve, 64, 0.4, 16, false);
  const slideMesh = new THREE.Mesh(slideGeo, new THREE.MeshStandardMaterial({color: 0xff3333}));
  slideMesh.castShadow = true;
  
  const centerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.5), new THREE.MeshStandardMaterial({color: 0x888888}));
  centerPole.position.y = 1.75;
  
  const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.5, 0.1), new THREE.MeshStandardMaterial({color: 0x4444ff}));
  ladder.position.set(-1.2, 1.75, 0);
  
  slideGroup.add(slideMesh, centerPole, ladder);
  slideGroup.position.set(-3, 0, -3);
  parkGroup.add(slideGroup);
  
  // Salıncak
  const swingGroup = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({color: 0x228822});
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4), frameMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.y = 3;
  
  const legGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.5);
  const leg1 = new THREE.Mesh(legGeo, frameMat); leg1.rotation.x = Math.PI / 8; leg1.position.set(-1.8, 1.5, 0.5);
  const leg2 = new THREE.Mesh(legGeo, frameMat); leg2.rotation.x = -Math.PI / 8; leg2.position.set(-1.8, 1.5, -0.5);
  const leg3 = new THREE.Mesh(legGeo, frameMat); leg3.rotation.x = Math.PI / 8; leg3.position.set(1.8, 1.5, 0.5);
  const leg4 = new THREE.Mesh(legGeo, frameMat); leg4.rotation.x = -Math.PI / 8; leg4.position.set(1.8, 1.5, -0.5);
  
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.6), new THREE.MeshStandardMaterial({color: 0xee2222}));
  seat.position.y = 0.8;
  const ropeGeo = new THREE.CylinderGeometry(0.02, 0.02, 2.2);
  const rope1 = new THREE.Mesh(ropeGeo, new THREE.MeshStandardMaterial({color: 0xdddddd})); rope1.position.set(-0.5, 1.9, 0);
  const rope2 = new THREE.Mesh(ropeGeo, new THREE.MeshStandardMaterial({color: 0xdddddd})); rope2.position.set(0.5, 1.9, 0);
  
  swingGroup.add(topBar, leg1, leg2, leg3, leg4, seat, rope1, rope2);
  swingGroup.position.set(4, 0, -3);
  parkGroup.add(swingGroup);
  
  // Tahterevalli
  const seesawGroup = new THREE.Group();
  const seesawBase = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1, 4), new THREE.MeshStandardMaterial({color: 0x333333}));
  seesawBase.position.y = 0.5;
  seesawBase.rotation.y = Math.PI / 4;
  const plank = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 4.5), new THREE.MeshStandardMaterial({color: 0xffaa00}));
  plank.position.y = 1;
  plank.rotation.x = Math.PI / 12; // Eğik duruş
  
  const handleGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.6);
  const h1 = new THREE.Mesh(handleGeo, new THREE.MeshStandardMaterial({color: 0x222222})); h1.rotation.z = Math.PI/2; h1.position.set(0, 0.2, 1.8);
  const h2 = new THREE.Mesh(handleGeo, new THREE.MeshStandardMaterial({color: 0x222222})); h2.rotation.z = Math.PI/2; h2.position.set(0, 0.2, -1.8);
  plank.add(h1, h2);
  
  seesawGroup.add(seesawBase, plank);
  seesawGroup.position.set(0, 0, 1);
  parkGroup.add(seesawGroup);
  
  parkGroup.position.set(x, 0, z);
  environmentGroup.add(parkGroup);
}

// Şehir ve Doğa Dizilimi
createHouse(-6, -5, Math.PI / 8);
createHouse(6, -8, -Math.PI / 6);
createHouse(-8, -15, Math.PI / 4);
createHouse(7, -18, 0);

createTree(-4, -2, 'round');
createTree(-3, -8, 'pine');
createTree(4, -3, 'pine');
createTree(9, -6, 'round');
createTree(-12, -7, 'pine');
createTree(-10, -18, 'round');
createTree(10, -12, 'pine');

// Yeni eklentiler sahneye yerleştiriliyor
createBasketballCourt(-18, 5); 
createPark(18, 5);

// --- HAREKETLİ ARABALAR ---
const cars = [];
function createCar(lane, colorHex, zPos) {
  const car = new THREE.Group();
  
  const body = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 4.5), new THREE.MeshStandardMaterial({color: colorHex, roughness: 0.4}));
  body.position.y = 0.6;
  body.castShadow = true;
  car.add(body);
  
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 2.5), new THREE.MeshStandardMaterial({color: 0x222222})); 
  roof.position.set(0, 1.35, -0.2);
  roof.castShadow = true;
  car.add(roof);
  
  const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.2, 16);
  const wheelMat = new THREE.MeshStandardMaterial({color: 0x111111});
  const wx = 1.05, wy = 0.4, wz = 1.4;
  const wOffsets = [[wx, wy, wz], [-wx, wy, wz], [wx, wy, -wz], [-wx, wy, -wz]];
  wOffsets.forEach(pos => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(...pos);
    car.add(w);
  });
  
  const headlightMat = new THREE.MeshStandardMaterial({color: 0xffffee, emissive: 0x000000});
  const taillightMat = new THREE.MeshStandardMaterial({color: 0xff0000, emissive: 0x000000});
  
  const hl1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.1), headlightMat);
  hl1.position.set(0.6, 0.6, 2.26);
  const hl2 = hl1.clone(); hl2.position.x = -0.6;
  
  const tl1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.1), taillightMat);
  tl1.position.set(0.6, 0.6, -2.26);
  const tl2 = tl1.clone(); tl2.position.x = -0.6;
  
  car.add(hl1, hl2, tl1, tl2);
  
  car.userData = { 
    lane: lane, 
    speed: 0.3 + Math.random() * 0.1, 
    headlights: [hl1, hl2], 
    taillights: [tl1, tl2] 
  };
  
  car.position.set(lane === 1 ? 2.2 : -2.2, 0, zPos);
  if (lane === -1) car.rotation.y = Math.PI;
  
  scene.add(car);
  cars.push(car);
}

createCar(1, 0xcc0000, -30); 
createCar(1, 0x0055ff, 40);  
createCar(-1, 0x00aa00, 15); 
createCar(-1, 0xffaa00, 70); 


// --- MEDIAPIPE VE VİDEO KURULUMU ---
function setupTracking() {
  video = document.getElementById('video');
  video.classList.add('game-camera'); 
  video.classList.remove('hidden');

  const handsModel = new Hands({locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
  }});
  handsModel.setOptions({
    maxNumHands: 1, // El çırpma kaldırıldığı için tekrar tek el takibine çekildi
    modelComplexity: 1,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
  });
  handsModel.onResults((results) => {
    if (results.multiHandLandmarks) {
      handsData = results.multiHandLandmarks;
    } else {
      handsData = [];
    }
  });

  const faceMeshModel = new FaceMesh({locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
  }});
  faceMeshModel.setOptions({
    maxNumFaces: 1,
    refineLandmarks: false,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
  });
  faceMeshModel.onResults((results) => {
    if (results.multiFaceLandmarks) {
      facesData = results.multiFaceLandmarks;
    } else {
      facesData = [];
    }
  });

  const cameraUtil = new Camera(video, {
    onFrame: async () => {
      await handsModel.send({image: video});
      await faceMeshModel.send({image: video});
    },
    width: 640,
    height: 480
  });

  cameraUtil.start().then(() => {
    console.log("MediaPipe Modelleri Başarıyla Yüklendi ve Çalışıyor.");
    isModelsLoaded = true;
  });
}

// --- OYUN DÖNGÜSÜ ---
function animate() {
  requestAnimationFrame(animate);

  if (isGameStarted) {
    handleGestureLogic();
    
    currentTime = THREE.MathUtils.lerp(currentTime, targetTime, 0.05);
    skyMat.uniforms.timeOfDay.value = currentTime;
    
    const timeRatio = currentTime / 24;
    const angle = (timeRatio * Math.PI * 2) - Math.PI / 2;
    
    const radius = 60;
    sunMesh.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, -30);
    moonMesh.position.set(Math.cos(angle + Math.PI) * radius, Math.sin(angle + Math.PI) * radius, -30);
    sunLight.position.copy(sunMesh.position);

    const brightness = Math.max(0.1, Math.sin(angle));
    ambientLight.intensity = brightness * 0.6 + 0.1;
    sunLight.intensity = brightness * 1.5;
    
    const isNight = currentTime < 6 || currentTime > 18;
    const windowGlow = isNight ? 1.0 : 0.0;
    
    windowMaterials.forEach(mat => {
      mat.emissive.setHex(isNight ? 0xffcc00 : 0x000000);
      mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, windowGlow, 0.1);
    });

    clouds.forEach((cloud, index) => {
      cloud.position.x += 0.01 + (index * 0.005);
      if(cloud.position.x > 40) cloud.position.x = -40;
    });

    cars.forEach(car => {
      car.position.z += car.userData.lane * car.userData.speed;
      
      if (car.userData.lane === 1 && car.position.z > 120) car.position.z = -120;
      if (car.userData.lane === -1 && car.position.z < -120) car.position.z = 120;
      
      car.userData.headlights.forEach(hl => {
        hl.material.emissive.setHex(0xffffee);
        hl.material.emissiveIntensity = THREE.MathUtils.lerp(hl.material.emissiveIntensity, windowGlow, 0.1);
      });
      car.userData.taillights.forEach(tl => {
        tl.material.emissive.setHex(0xff0000);
        tl.material.emissiveIntensity = THREE.MathUtils.lerp(tl.material.emissiveIntensity, windowGlow, 0.1);
      });
    });

    if (currentMode === 'hand' || currentMode === 'head') {
      const indicator = document.getElementById('time-indicator');
      const percentage = (currentTime / 24) * 100;
      indicator.style.left = `${percentage}%`;
    }
  }

  renderer.render(scene, camera);
}

// --- GESTURE KONTROLLERİ ---
function handleGestureLogic() {
  if (currentMode === 'hand' && handsData.length > 0) {
    const indexFinger = handsData[0][8]; 
    if (indexFinger) {
      let mirroredX = 1 - indexFinger.x;
      targetTime = THREE.MathUtils.clamp(mirroredX * 24, 0, 24);
    }
  } 
  else if (currentMode === 'head' && facesData.length > 0) {
    const nose = facesData[0][1]; 
    if (nose) {
      let mirroredX = 1 - nose.x;
      targetTime = THREE.MathUtils.clamp(mirroredX * 24, 0, 24);
    }
  } 
  else if (currentMode === 'pinch' && handsData.length > 0) {
    const thumb = handsData[0][4]; 
    const index = handsData[0][8]; 
    
    if (thumb && index) {
      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 480;
      
      const dx = (thumb.x - index.x) * vw;
      const dy = (thumb.y - index.y) * vh;
      const dist = Math.hypot(dx, dy);
      
      if (dist < 30 && !isPinched) {
        isPinched = true;
        toggleDayNight();
      } else if (dist > 50) {
        isPinched = false;
      }
    }
  }
}

function toggleDayNight() {
  isDayToggle = !isDayToggle;
  targetTime = isDayToggle ? 12 : 0;
}

// --- UI ETKİLEŞİMLERİ ---
document.getElementById('btn-start').addEventListener('click', () => {
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('game-ui').classList.remove('hidden');
  setupTracking();
  isGameStarted = true;
});

document.getElementById('btn-settings').addEventListener('click', () => {
  document.getElementById('settings-modal').classList.remove('hidden');
});

document.getElementById('btn-close-settings').addEventListener('click', () => {
  document.getElementById('settings-modal').classList.add('hidden');
  
  const selectedMode = document.querySelector('input[name="control-mode"]:checked').value;
  currentMode = selectedMode;
  
  const timeBar = document.getElementById('time-bar-container');
  
  if (currentMode === 'pinch') {
    timeBar.classList.add('hidden');
    targetTime = isDayToggle ? 12 : 0;
  } else {
    timeBar.classList.remove('hidden');
  }
});

// Yeni Eklenen: Nasıl Oynanır Modal Etkileşimleri
document.getElementById('btn-how-to').addEventListener('click', () => {
  document.getElementById('how-to-modal').classList.remove('hidden');
});

document.getElementById('btn-close-how-to').addEventListener('click', () => {
  document.getElementById('how-to-modal').classList.add('hidden');
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();