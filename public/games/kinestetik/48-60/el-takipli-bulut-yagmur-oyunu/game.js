import * as THREE from 'three';

// Game state
const gameState = {
  handPosition: { x: 0, y: 0, z: 0 },
  currentGesture: 'none',
  isRaining: false,
  weatherMode: 'standard', // 'standard', 'thunder', 'snow'
  timeMode: 'day',         // 'day', 'night'
  rainTime: 0,
  trees: []
};

// Three.js setup variables (Yıldızlar ve Lamba eklendi)
let scene, camera, renderer, cloud, tree, rainParticles;
let groundPlane, sunLight, ambientLight;
let snowCover; // Yerde biriken kar katmanı
let stars, lampLight, lampBulb;

// Global shaders array for animation
const globalShaders = [];

function initThreeJS() {
  const canvas = document.getElementById('canvas');

  // Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87CEEB);

  // Camera
  camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.set(0, 5, 18);
  camera.lookAt(0, 3, 0);

  // Renderer
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Lighting
  ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);

  sunLight = new THREE.DirectionalLight(0xfff4e6, 0.8);
  sunLight.position.set(10, 20, 10);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 50;
  sunLight.shadow.camera.left = -20;
  sunLight.shadow.camera.right = 20;
  sunLight.shadow.camera.top = 20;
  sunLight.shadow.camera.bottom = -20;
  scene.add(sunLight);

  // Ground
  const groundGeometry = new THREE.PlaneGeometry(50, 50, 32, 32); 
  const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x7ec850,
    roughness: 0.8
  });
  groundPlane = new THREE.Mesh(groundGeometry, groundMaterial);
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.receiveShadow = true;
  scene.add(groundPlane);

  // Bahçe Ortamını Oluştur (Ev, Çitler, Yol, Kar Örtüsü, Lamba)
  buildGarden();

  // Yıldızları Oluştur (Gece modu için)
  createStars();

  // Create cloud
  createCloud();

  // Create tree (initially small model)
  createTree();

  // Create particle system
  createParticleSystem();

  // Handle window resize
  window.addEventListener('resize', onWindowResize);

  console.log('✓ Three.js initialized');
}

function buildGarden() {
  // 1. Taş Yol
  const pathGeo = new THREE.BoxGeometry(3, 0.1, 15);
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, roughness: 0.9 });
  const path = new THREE.Mesh(pathGeo, pathMat);
  path.position.set(0, 0.05, 5);
  path.receiveShadow = true;
  scene.add(path);

  // 2. Kar Örtüsü (Zeminle uyumlu, tam beyaz (emissive) ve başlangıçta şeffaf)
  const snowGeo = new THREE.PlaneGeometry(50, 50, 32, 32);
  const snowMat = new THREE.MeshStandardMaterial({ 
      color: 0xffffff, 
      emissive: 0x666666, // Gölgelerde grileşmesini önlemek için kendi parlaklığı
      roughness: 0.9, 
      transparent: true, 
      opacity: 0 // İlk başta görünmez
  });
  snowCover = new THREE.Mesh(snowGeo, snowMat);
  snowCover.rotation.x = -Math.PI / 2;
  snowCover.position.y = 0.08; // Yerin hafif üstünde
  snowCover.receiveShadow = true;
  scene.add(snowCover);

  // 3. Ev
  const houseGroup = new THREE.Group();
  
  const bodyGeo = new THREE.BoxGeometry(5, 4, 5);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xfff0dd, roughness: 1.0 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 2;
  body.castShadow = true;
  body.receiveShadow = true;
  houseGroup.add(body);
  
  const roofGeo = new THREE.ConeGeometry(4.5, 3, 4);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xd9534f, roughness: 0.8 });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 5.5;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  houseGroup.add(roof);

  const doorGeo = new THREE.BoxGeometry(1.2, 2.5, 0.1);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x654321 });
  const door = new THREE.Mesh(doorGeo, doorMat);
  door.position.set(0, 1.25, 2.5);
  houseGroup.add(door);

  const winGeo = new THREE.BoxGeometry(1, 1, 0.1);
  const winMat = new THREE.MeshStandardMaterial({ color: 0x87CEEB, roughness: 0.2, metalness: 0.8 });
  
  const win1 = new THREE.Mesh(winGeo, winMat);
  win1.position.set(-1.5, 2, 2.5);
  houseGroup.add(win1);
  
  const win2 = new THREE.Mesh(winGeo, winMat);
  win2.position.set(1.5, 2, 2.5);
  houseGroup.add(win2);

  const chimneyGeo = new THREE.BoxGeometry(0.8, 2, 0.8);
  const chimneyMat = new THREE.MeshStandardMaterial({ color: 0x8b3a3a });
  const chimney = new THREE.Mesh(chimneyGeo, chimneyMat);
  chimney.position.set(1.5, 6, 0);
  houseGroup.add(chimney);

  houseGroup.position.set(-10, 0, -5);
  scene.add(houseGroup);

  // 4. Bahçeyi Çevreleyen Çitler
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const fenceGroup = new THREE.Group();
  
  function addFenceSegment(x, z, rotY) {
      const segment = new THREE.Group();
      const postGeo = new THREE.BoxGeometry(0.2, 1.5, 0.2);
      const post = new THREE.Mesh(postGeo, fenceMat);
      post.position.set(0, 0.75, 0);
      post.castShadow = true;
      segment.add(post);

      const railGeo = new THREE.BoxGeometry(3, 0.1, 0.1);
      const rail1 = new THREE.Mesh(railGeo, fenceMat);
      rail1.position.set(1.5, 1.0, 0);
      segment.add(rail1);

      const rail2 = new THREE.Mesh(railGeo, fenceMat);
      rail2.position.set(1.5, 0.5, 0);
      segment.add(rail2);

      segment.position.set(x, 0, z);
      segment.rotation.y = rotY;
      fenceGroup.add(segment);
  }

  for(let x = -15; x < 15; x += 3) {
      if(x >= -3 && x <= 0) continue; 
      addFenceSegment(x, 15, 0);
  }
  for(let x = -15; x < 15; x += 3) {
      addFenceSegment(x, -15, 0);
  }
  for(let z = -15; z < 15; z += 3) {
      addFenceSegment(-15, z, Math.PI / 2);
  }
  for(let z = -15; z < 15; z += 3) {
      addFenceSegment(15, z, Math.PI / 2);
  }
  scene.add(fenceGroup);

  // 5. Sokak Lambası (Gece Modu İçin Eklendi)
  const lampGroup = new THREE.Group();
  
  // Direk
  const poleGeo = new THREE.CylinderGeometry(0.1, 0.1, 4, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.y = 2;
  pole.castShadow = true;
  lampGroup.add(pole);

  // Ampul
  const bulbGeo = new THREE.SphereGeometry(0.3, 16, 16);
  const bulbMat = new THREE.MeshStandardMaterial({ 
      color: 0xffffff, 
      emissive: 0x000000 // Gündüz yanmıyor
  });
  lampBulb = new THREE.Mesh(bulbGeo, bulbMat);
  lampBulb.position.y = 4.1;
  lampGroup.add(lampBulb);

  // Işık Kaynağı
  lampLight = new THREE.PointLight(0xffddaa, 0, 15); // Başlangıçta kapalı (intensity: 0)
  lampLight.position.set(0, 4.1, 0);
  lampLight.castShadow = true;
  lampGroup.add(lampLight);

  lampGroup.position.set(4, 0, 3); // Bahçede uygun bir konuma yerleştirildi
  scene.add(lampGroup);

  // 6. Performans Dostu GLSL Shader
  groundPlane.material.onBeforeCompile = (shader) => {
      shader.uniforms.time = { value: 0 };
      shader.vertexShader = `
          uniform float time;
          ${shader.vertexShader}
      `.replace(
          `#include <begin_vertex>`,
          `
          #include <begin_vertex>
          float wave = sin(position.x * 0.5 + time) * cos(position.y * 0.5 + time) * 0.15;
          transformed.z += wave; 
          `
      );
      globalShaders.push(shader);
  };

  snowCover.material.onBeforeCompile = (shader) => {
      shader.uniforms.time = { value: 0 };
      shader.vertexShader = `
          uniform float time;
          ${shader.vertexShader}
      `.replace(
          `#include <begin_vertex>`,
          `
          #include <begin_vertex>
          float wave = sin(position.x * 0.5 + time) * cos(position.y * 0.5 + time) * 0.15;
          transformed.z += wave; 
          `
      );
      globalShaders.push(shader);
  };
}

// Yıldız Sistemi (Gece Modu İçin Eklendi)
function createStars() {
    const starGeo = new THREE.BufferGeometry();
    const starCount = 500;
    const posArray = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount * 3; i += 3) {
        posArray[i] = (Math.random() - 0.5) * 100;
        posArray[i + 1] = Math.random() * 40 + 10; // Gökyüzünde yükseklik (10 ile 50 arası)
        posArray[i + 2] = (Math.random() - 0.5) * 100;
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    const starMat = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.15,
        transparent: true,
        opacity: 0.8
    });

    stars = new THREE.Points(starGeo, starMat);
    stars.visible = false; // Başlangıçta gündüz olduğu için kapalı
    scene.add(stars);
}

function createCloud() {
  const cloudGroup = new THREE.Group();

  const sphereGeometry = new THREE.SphereGeometry(1, 16, 16);
  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.8,
    metalness: 0.1
  });

  const positions = [
    [0, 0, 0, 1.5], [-1.2, 0.2, 0, 1.2], [1.2, 0.2, 0, 1.2],
    [0, 0.5, 0.8, 1], [0, 0.5, -0.8, 1], [-0.6, -0.3, 0.5, 0.9],
    [0.6, -0.3, 0.5, 0.9]
  ];

  positions.forEach(([x, y, z, scale]) => {
    const sphere = new THREE.Mesh(sphereGeometry, cloudMaterial);
    sphere.position.set(x, y, z);
    sphere.scale.setScalar(scale);
    sphere.castShadow = true;
    cloudGroup.add(sphere);
  });

  cloudGroup.position.set(0, 8, 0);
  scene.add(cloudGroup);
  cloud = cloudGroup;

  cloud.userData.material = cloudMaterial;
  cloudGroup.scale.setScalar(1.3);
}

function createTree() {
  const treeGroup = new THREE.Group();

  const trunkGeometry = new THREE.CylinderGeometry(0.3, 0.4, 3, 8);
  const trunkMaterial = new THREE.MeshStandardMaterial({
    color: 0x8B4513,
    roughness: 0.9
  });
  const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
  trunk.position.y = 1.5;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  treeGroup.add(trunk);

  const leavesGeometry = new THREE.ConeGeometry(1.5, 3, 8);
  const leavesMaterial = new THREE.MeshStandardMaterial({
    color: 0x2d5016,
    roughness: 0.8
  });
  const leaves = new THREE.Mesh(leavesGeometry, leavesMaterial);
  leaves.position.y = 4;
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  treeGroup.add(leaves);

  treeGroup.userData.growth = 0;
  treeGroup.userData.fullyGrown = false;
  treeGroup.position.set(0, 0, 0);
  treeGroup.scale.setScalar(0.01);
  scene.add(treeGroup);
  tree = treeGroup;
}

// Yağmur / Kar dokusu oluşturucular
function getRainTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 128; 
    const ctx = canvas.getContext('2d');
    ctx.translate(32, 64);

    const bodyGrad = ctx.createLinearGradient(0, -40, 0, 40);
    bodyGrad.addColorStop(0, 'rgba(220,240,255,0.95)');
    bodyGrad.addColorStop(0.6, 'rgba(60,140,255,0.95)');
    bodyGrad.addColorStop(1, 'rgba(30,110,255,0.0)');

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.bezierCurveTo(14, -30, 18, -2, 0, 36);
    ctx.bezierCurveTo(-18, -2, -14, -30, 0, -44);
    ctx.fill();

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    return texture;
}

function getSnowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 64; 
    const ctx = canvas.getContext('2d');
    
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.8)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(32, 32, 32, 0, Math.PI * 2);
    ctx.fill();

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    return texture;
}

function createParticleSystem() {
  const particleCount = 100;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const velocities = new Float32Array(particleCount);
  const sway = new Float32Array(particleCount);
  const swayOffset = new Float32Array(particleCount);
  const startY = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 6;
    positions[i * 3 + 1] = Math.random() * 12 + 5;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 6;
    velocities[i] = 0.18 + Math.random() * 0.12;       
    sway[i] = 0.2 + Math.random() * 0.8;               
    swayOffset[i] = Math.random() * Math.PI * 2;       
    startY[i] = positions[i * 3 + 1];
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 1));
  geometry.setAttribute('sway', new THREE.BufferAttribute(sway, 1));
  geometry.setAttribute('swayOffset', new THREE.BufferAttribute(swayOffset, 1));
  geometry.setAttribute('startY', new THREE.BufferAttribute(startY, 1));

  const material = new THREE.PointsMaterial({
    map: getRainTexture(),
    transparent: true,
    alphaTest: 0.02,
    size: 0.8,
    opacity: 0.98,
    depthWrite: false,
    sizeAttenuation: true,
    blending: THREE.NormalBlending
  });

  rainParticles = new THREE.Points(geometry, material);
  rainParticles.userData = { particleCount };
  rainParticles.visible = false;
  scene.add(rainParticles);
}

// Rastgele Yıldırım/Şimşek Efekti Oluşturma
function triggerLightning() {
    const startPos = cloud.position.clone();
    const endY = 0;
    const points = [];
    let curr = startPos.clone();
    points.push(curr.clone());
    
    // Zigzaglı yıldırım path'i
    while(curr.y > endY) {
        curr.y -= (Math.random() * 1.5 + 0.5);
        curr.x += (Math.random() - 0.5) * 3;
        curr.z += (Math.random() - 0.5) * 3;
        if(curr.y < endY) curr.y = endY;
        points.push(curr.clone());
    }
    
    const path = new THREE.CatmullRomCurve3(points);
    const tubeGeo = new THREE.TubeGeometry(path, 15, 0.08, 6, false);
    const tubeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const lightningMesh = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(lightningMesh);
    
    const strikeLight = new THREE.PointLight(0xffffff, 4, 30);
    strikeLight.position.copy(curr);
    scene.add(strikeLight);

    setTimeout(() => {
        scene.remove(lightningMesh);
        scene.remove(strikeLight);
        tubeGeo.dispose();
        tubeMat.dispose();
        strikeLight.dispose();
    }, 150);
}

function updateParticleAppearance() {
    if(gameState.weatherMode === 'snow') {
        rainParticles.material.map = getSnowTexture();
        rainParticles.material.size = 1.2;
    } else {
        rainParticles.material.map = getRainTexture();
        rainParticles.material.size = 0.8;
    }
    rainParticles.material.needsUpdate = true;
}

// Gündüz / Gece Modunu Güncelle (Lamba ve Yıldızlar eklendi)
function updateTimeMode() {
    if (gameState.timeMode === 'night') {
        scene.background.setHex(0x0a0a2a); // Koyu lacivert gökyüzü
        ambientLight.intensity = 0.2;
        sunLight.intensity = 0.1;
        sunLight.color.setHex(0x88bbff); // Soluk ay ışığı rengi
        
        // Gece modu açıkken
        if (stars) stars.visible = true;
        if (lampLight) lampLight.intensity = 2; // Lambayı yak
        if (lampBulb) lampBulb.material.emissive.setHex(0xffaa00); // Ampulün parlama rengi
    } else {
        scene.background.setHex(0x87CEEB); // Açık mavi gökyüzü
        ambientLight.intensity = 0.6;
        sunLight.intensity = 0.8;
        sunLight.color.setHex(0xfff4e6); // Sıcak güneş rengi
        
        // Gündüz modu açıkken
        if (stars) stars.visible = false;
        if (lampLight) lampLight.intensity = 0; // Lambayı söndür
        if (lampBulb) lampBulb.material.emissive.setHex(0x000000); // Ampul parlamasını kapat
    }
    updateCloudColor();
}

function resetRain() {
  if (!rainParticles) return;
  const positions = rainParticles.geometry.attributes.position.array;
  const velocities = rainParticles.geometry.attributes.velocity.array;
  const sway = rainParticles.geometry.attributes.sway.array;
  const swayOffset = rainParticles.geometry.attributes.swayOffset.array;
  const startY = rainParticles.geometry.attributes.startY.array;
  const pCount = rainParticles.userData.particleCount;
  const cloudPos = cloud.position;

  for (let i = 0; i < pCount; i++) {
    const ix = i * 3;
    positions[ix] = cloudPos.x + (Math.random() - 0.5) * 4;
    positions[ix + 1] = cloudPos.y - (1 + Math.random() * 1.5);
    positions[ix + 2] = cloudPos.z + (Math.random() - 0.5) * 4;
    velocities[i] = 0.16 + Math.random() * 0.14;
    sway[i] = 0.12 + Math.random() * 0.9;
    swayOffset[i] = Math.random() * Math.PI * 2;
    startY[i] = positions[ix + 1];
  }

  rainParticles.geometry.attributes.position.needsUpdate = true;
  rainParticles.geometry.attributes.velocity.needsUpdate = true;
  rainParticles.geometry.attributes.sway.needsUpdate = true;
  rainParticles.geometry.attributes.swayOffset.needsUpdate = true;
  rainParticles.geometry.attributes.startY.needsUpdate = true;
}

function spawnTreeAtCloud() {
  // Kar yağdırma modundaysa ağaç doğmasın
  if(gameState.weatherMode === 'snow') return;

  const newTree = tree.clone(true);
  newTree.position.set(cloud.position.x, 0, cloud.position.z);
  newTree.scale.setScalar(0.01);
  newTree.userData.growth = 0;
  newTree.userData.fullyGrown = false;
  scene.add(newTree);
  gameState.trees.push(newTree);
}

function updateRain(deltaTime) {
  // --- KAR BİRİKME VE YUMUŞAK ERİME MANTIĞI ---
  if (snowCover) {
      if (gameState.weatherMode === 'snow' && gameState.isRaining) {
          // Kar modunda yağıyorsa kar yavaşça birikir (opacity artar)
          snowCover.material.opacity = Math.min(1.0, snowCover.material.opacity + deltaTime * 0.15);
      } else {
          // Kar yağmıyorsa veya mod kardan çıktıysa pürüzsüzce yavaş yavaş erir
          if (snowCover.material.opacity > 0) {
              snowCover.material.opacity = Math.max(0, snowCover.material.opacity - deltaTime * 0.05);
          }
      }
  }

  // Yağmur yoksa gerisini hesaplama
  if (!gameState.isRaining) {
    if (rainParticles && rainParticles.visible) rainParticles.visible = false;
    return;
  }

  if (!rainParticles.visible) rainParticles.visible = true;

  // Şimşek Efekti
  if(gameState.weatherMode === 'thunder' && Math.random() < 0.015) {
      const defaultSkyColor = gameState.timeMode === 'night' ? 0x0a0a2a : 0x87CEEB;
      const defaultSunIntensity = gameState.timeMode === 'night' ? 0.1 : 0.8;
      
      scene.background.setHex(0xaaaaaa);
      sunLight.intensity = 2.5;
      triggerLightning();
      
      setTimeout(() => {
          scene.background.setHex(defaultSkyColor);
          sunLight.intensity = defaultSunIntensity;
      }, 100);
  }

  const cloudPos = cloud.position;
  const t = performance.now() * 0.001; 
  
  const isSnow = gameState.weatherMode === 'snow';
  const speedMultiplier = isSnow ? 25 : 60;
  const swayMultiplier = isSnow ? 15 : 6;

  for (let i = 0, ix = 0; i < rainParticles.userData.particleCount; i++, ix += 3) {
    const positions = rainParticles.geometry.attributes.position.array;
    const velocities = rainParticles.geometry.attributes.velocity.array;
    const sway = rainParticles.geometry.attributes.sway.array;
    const swayOffset = rainParticles.geometry.attributes.swayOffset.array;
    const startYAttr = rainParticles.geometry.attributes.startY.array;

    positions[ix + 1] -= velocities[i] * deltaTime * speedMultiplier; 
    positions[ix] += Math.sin(t * (0.5 + sway[i]) + swayOffset[i]) * 0.01 * (sway[i] * swayMultiplier);
    positions[ix + 2] += Math.cos(t * (0.3 + sway[i] * 0.3) + swayOffset[i]) * 0.005 * (sway[i] * 2);

    if (positions[ix + 1] < 0.0) {
      positions[ix] = cloudPos.x + (Math.random() - 0.5) * 4;
      positions[ix + 1] = cloudPos.y - (1 + Math.random() * 1.5);
      positions[ix + 2] = cloudPos.z + (Math.random() - 0.5) * 4;
      velocities[i] = 0.16 + Math.random() * 0.14;
      sway[i] = 0.12 + Math.random() * 0.9;
      swayOffset[i] = Math.random() * Math.PI * 2;
      startYAttr[i] = positions[ix + 1];
    }
  }

  rainParticles.geometry.attributes.position.needsUpdate = true;
  gameState.rainTime += deltaTime;

  // Ağaçları Büyüt (Mod kar DEĞİLSE)
  if (gameState.weatherMode !== 'snow' && gameState.trees.length > 0) {
    for (let i = 0; i < gameState.trees.length; i++) {
      const tTree = gameState.trees[i];
      if (!tTree.userData.fullyGrown) {
        tTree.userData.growth += deltaTime / 4; 
        const s = Math.min(1, tTree.userData.growth);
        tTree.scale.setScalar(0.01 + s * 0.99);
        if (s >= 1) tTree.userData.fullyGrown = true;
      }
    }
  }
}

function updateCloudPosition() {
  const targetX = gameState.handPosition.x * 10;
  const targetY = 5 + gameState.handPosition.y * 5;
  const targetZ = gameState.handPosition.z * 5;

  cloud.position.x += (targetX - cloud.position.x) * 0.1;
  cloud.position.y += (targetY - cloud.position.y) * 0.1;
  cloud.position.z += (targetZ - cloud.position.z) * 0.1;
}

function updateCloudColor() {
  const material = cloud.userData.material;
  if (gameState.isRaining) {
      if (gameState.weatherMode === 'snow') {
          material.color.setHex(0xffffff); // Kar modunda bulut bembeyaz kalır
      } else if(gameState.weatherMode === 'thunder') {
          material.color.setHex(0x555555); // Koyu gri fırtına bulutu
      } else {
          material.color.setHex(0x808080); // Standart gri bulut
      }
      cloud.scale.setScalar(1.0);
  } else {
      material.color.setHex(0xffffff);
      cloud.scale.setScalar(1.3);
  }
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// MediaPipe Hand Tracking
let hands;
let camera_mediapipe;

async function initMediaPipe() {
  const video = document.getElementById('video');

  hands = new Hands({
    locateFile: (file) => {
      return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
    }
  });

  hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
  });

  hands.onResults(onHandResults);

  camera_mediapipe = new Camera(video, {
    onFrame: async () => {
      await hands.send({ image: video });
    },
    width: 640,
    height: 480
  });

  await camera_mediapipe.start();
  console.log('✓ MediaPipe initialized');
}

function onHandResults(results) {
  if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
    gameState.currentGesture = 'none';
    return;
  }

  const landmarks = results.multiHandLandmarks[0];
  const palmCenter = landmarks[9]; 
  
  // Eksi (-) işareti eklenerek hareketin aynalanması düzeltildi (gerçekteki yön ile ekrandaki yön eşlendi)
  gameState.handPosition.x = -(palmCenter.x - 0.5) * 2; 
  gameState.handPosition.y = -(palmCenter.y - 0.5) * 2;
  gameState.handPosition.z = palmCenter.z;

  const gesture = detectGesture(landmarks);
  if (gesture === 'pinch') {
    if (!gameState.isRaining) {
      gameState.isRaining = true;
      gameState.rainTime = 0;
      resetRain();          
      spawnTreeAtCloud();   
    }
  } else if (gesture !== 'pinch' && gameState.isRaining) {
    gameState.isRaining = false;
  }

  gameState.currentGesture = gesture;
}

function detectGesture(landmarks) {
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];
  const wrist = landmarks[0];

  const dx = thumbTip.x - indexTip.x;
  const dy = thumbTip.y - indexTip.y;
  const dz = thumbTip.z - indexTip.z;
  const pinchDistance = Math.sqrt(dx * dx + dy * dy + dz * dz);

  if (pinchDistance < 0.08) return 'pinch'; 

  const avgFingerDistance =
    (distance(indexTip, wrist) +
      distance(middleTip, wrist) +
      distance(ringTip, wrist) +
      distance(pinkyTip, wrist)) / 4;

  if (avgFingerDistance < 0.2) return 'fist';
  return 'open';
}

function distance(p1, p2) {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  const dz = p1.z - p2.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function updateUI() {
  const gestureText = document.getElementById('gestureText');
  const gestureIndicator = document.getElementById('gestureIndicator');
  const rainTimer = document.getElementById('rainTimer');
  
  // Çimdik modu durumu güncelleniyor (Açık/Kapalı)
  if (gestureText) {
    gestureText.textContent = (gameState.currentGesture === 'pinch') ? 'Açık' : 'Kapalı';
  }
  if (gestureIndicator) {
    if (gameState.currentGesture === 'pinch') {
      gestureIndicator.classList.add('active');
    } else {
      gestureIndicator.classList.remove('active');
    }
  }
  if (rainTimer) rainTimer.textContent = gameState.rainTime.toFixed(1) + 's';
}

function clearTrees() {
    gameState.trees.forEach(t => scene.remove(t));
    gameState.trees = [];
    gameState.rainTime = 0;
}

let lastTime = performance.now();

function animate() {
  requestAnimationFrame(animate);

  const currentTime = performance.now();
  const deltaTime = (currentTime - lastTime) / 1000;
  lastTime = currentTime;

  const elapsed = currentTime / 1000;
  globalShaders.forEach(shader => {
      if (shader.uniforms && shader.uniforms.time) {
          shader.uniforms.time.value = elapsed;
      }
  });

  updateCloudPosition();
  updateCloudColor();
  updateRain(deltaTime);
  updateUI();

  renderer.render(scene, camera);
}

async function init() {
  try {
    initThreeJS();
    await initMediaPipe();
    animate();
    console.log('🎮 Game started!');
  } catch (error) {
    console.error('Initialization error:', error);
    alert('Kamera başlatılamadı. Lütfen izinlerinizi kontrol edin.');
  }
}

// UI ve Etkileşim Dinleyicileri
document.addEventListener('DOMContentLoaded', () => {
    const btnStart = document.getElementById('btnStart');
    const mainMenu = document.getElementById('mainMenu');
    const container = document.getElementById('container');
    
    const btnSettings = document.getElementById('btnSettings');
    const settingsModal = document.getElementById('settingsModal');
    const btnSaveSettings = document.getElementById('btnSaveSettings');
    const currentModeText = document.getElementById('currentModeText');
    const btnClearTrees = document.getElementById('btnClearTrees');
    
    // Bilgi Modalı Elementleri
    const btnInfo = document.getElementById('btnInfo');
    const btnHowToPlay = document.getElementById('btnHowToPlay');
    const infoModal = document.getElementById('infoModal');
    const btnCloseInfo = document.getElementById('btnCloseInfo');

    // Başlat
    btnStart.addEventListener('click', () => {
        mainMenu.classList.add('hidden');
        container.classList.remove('hidden');
        init(); 
    });

    // Ağaçları Temizle
    btnClearTrees.addEventListener('click', () => {
        clearTrees();
    });

    // Ayarlar Modalını Aç
    btnSettings.addEventListener('click', () => {
        settingsModal.classList.remove('hidden');
    });

    // Bilgi Modallarını Aç/Kapat
    const openInfoModal = () => infoModal.classList.remove('hidden');
    const closeInfoModal = () => infoModal.classList.add('hidden');
    
    btnInfo.addEventListener('click', openInfoModal);
    btnHowToPlay.addEventListener('click', openInfoModal); 
    btnCloseInfo.addEventListener('click', closeInfoModal);

    // Ayarları Kaydet
    btnSaveSettings.addEventListener('click', () => {
        const selectedMode = document.querySelector('input[name="weather"]:checked').value;
        const selectedTime = document.querySelector('input[name="timeMode"]:checked').value;
        
        gameState.weatherMode = selectedMode;
        gameState.timeMode = selectedTime;
        
        // Zaman modunu anında uygula
        updateTimeMode();

        let modeTr = "Standart";
        if(selectedMode === 'thunder') modeTr = "Şimşekli";
        if(selectedMode === 'snow') modeTr = "Kar";
        
        currentModeText.textContent = modeTr;
        updateParticleAppearance();
        
        settingsModal.classList.add('hidden');
    });
});