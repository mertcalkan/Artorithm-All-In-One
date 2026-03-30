import * as THREE from 'three';

export class DrivingGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.car = null;
    this.road = [];
    this.obstacles = [];
    this.scenery = [];
    this.windmills = [];
    
    this.carPosition = { x: 0, z: 0 };
    this.carRotation = 0;
    this.speed = 0;
    this.targetSpeed = 0;
    this.steering = 0;
    this.distance = 0;
    
    this.roadSpeed = 0;
    this.laneWidth = 4;
    this.numLanes = 3;
    
    this.uniforms = {
      time: { value: 0.0 },
      distance: { value: 0.0 }
    };
  }

  initialize() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0x87ceeb, 50, 400);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.set(0, 8, 10);
    this.camera.lookAt(0, 0, -10);

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(10, 50, 10);
    dirLight.castShadow = true;
    dirLight.shadow.camera.left = -50;
    dirLight.shadow.camera.right = 50;
    dirLight.shadow.camera.top = 50;
    dirLight.shadow.camera.bottom = -50;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    this.scene.add(dirLight);

    this.createSun();
    this.createCar();
    this.createRoad();
    this.createEnvironment();

    window.addEventListener('resize', () => this.onWindowResize());
    
    return this;
  }

  createSun() {
    const sunGeo = new THREE.PlaneGeometry(40, 40);
    const sunMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        varying vec2 vUv;
        void main() {
          vec2 center = vec2(0.5, 0.5);
          float dist = distance(vUv, center);
          
          vec3 coreColor = vec3(1.0, 1.0, 0.85); 
          vec3 haloColor = vec3(1.0, 0.7, 0.0);
          
          float pulse = (sin(time * 2.0) * 0.05) + 0.95;
          float alpha = smoothstep(0.5, 0.0, dist * pulse);
          
          vec3 finalColor = mix(haloColor, coreColor, smoothstep(0.35, 0.05, dist));
          gl_FragColor = vec4(finalColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false
    });

    const sun = new THREE.Mesh(sunGeo, sunMat);
    sun.position.set(0, 35, -300);
    this.scene.add(sun);
  }

  createCar() {
    const carGroup = new THREE.Group();

    const bodyGeometry = new THREE.BoxGeometry(2.2, 0.6, 4.5);
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xcc0000, metalness: 0.7, roughness: 0.2 });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.castShadow = true;
    body.position.y = 0.5;
    carGroup.add(body);

    const doorGeo = new THREE.BoxGeometry(2.25, 0.5, 2.5);
    const doorMat = new THREE.MeshStandardMaterial({ color: 0xb30000, metalness: 0.7, roughness: 0.3 });
    const doors = new THREE.Mesh(doorGeo, doorMat);
    doors.position.y = 0.5;
    carGroup.add(doors);

    const cabinGeometry = new THREE.BoxGeometry(1.6, 0.8, 2.2);
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.9, roughness: 0.1 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xcc0000 });
    const cabinMaterials = [glassMat, glassMat, roofMat, roofMat, glassMat, glassMat];
    const cabin = new THREE.Mesh(cabinGeometry, cabinMaterials);
    cabin.castShadow = true;
    cabin.position.set(0, 1.2, -0.2);
    carGroup.add(cabin);

    const headlightGeo = new THREE.BoxGeometry(0.4, 0.2, 0.1);
    const headlightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffee, emissiveIntensity: 2 });
    const hlRight = new THREE.Mesh(headlightGeo, headlightMat);
    hlRight.position.set(0.7, 0.5, -2.26);
    const hlLeft = hlRight.clone();
    hlLeft.position.set(-0.7, 0.5, -2.26);
    carGroup.add(hlRight, hlLeft);

    const taillightGeo = new THREE.BoxGeometry(0.5, 0.2, 0.1);
    const taillightMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 1 });
    const tlRight = new THREE.Mesh(taillightGeo, taillightMat);
    tlRight.position.set(0.7, 0.6, 2.26);
    const tlLeft = tlRight.clone();
    tlLeft.position.set(-0.7, 0.6, 2.26);
    carGroup.add(tlRight, tlLeft);

    const wheelGeometry = new THREE.CylinderGeometry(0.45, 0.45, 0.3, 24);
    const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
    const rimGeometry = new THREE.CylinderGeometry(0.25, 0.25, 0.32, 8);
    const rimMaterial = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.8, roughness: 0.2 });
    
    const wheelPositions = [
      [-1.15, 0.45, 1.4], [1.15, 0.45, 1.4],
      [-1.15, 0.45, -1.2], [1.15, 0.45, -1.2]
    ];

    wheelPositions.forEach(pos => {
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(...pos);
      wheel.castShadow = true;
      carGroup.add(wheel);

      const rim = new THREE.Mesh(rimGeometry, rimMaterial);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(...pos);
      carGroup.add(rim);
    });

    carGroup.position.y = 0.1;
    this.car = carGroup;
    this.scene.add(carGroup);
  }

  createRoad() {
    const roadWidth = this.laneWidth * this.numLanes;
    
    for (let i = 0; i < 30; i++) {
      const segmentGeometry = new THREE.PlaneGeometry(roadWidth, 20);
      const segmentMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x333333, 
        roughness: 0.9,
        side: THREE.DoubleSide 
      });
      const segment = new THREE.Mesh(segmentGeometry, segmentMaterial);
      segment.rotation.x = -Math.PI / 2;
      segment.position.z = -i * 20;
      segment.receiveShadow = true;
      this.scene.add(segment);
      this.road.push(segment);

      if (i % 2 === 0) {
        for (let lane = 1; lane < this.numLanes; lane++) {
          const lineGeometry = new THREE.PlaneGeometry(0.2, 15);
          const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
          const line = new THREE.Mesh(lineGeometry, lineMaterial);
          line.rotation.x = -Math.PI / 2;
          line.position.set(-roadWidth / 2 + lane * this.laneWidth, 0.01, -i * 20 - 2.5);
          this.scene.add(line);
          this.road.push(line);
        }
      }
    }

    const grassMaterial = new THREE.MeshStandardMaterial({ color: 0x113311, roughness: 1.0 });
    
    grassMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.dist = this.uniforms.distance;
      
      shader.vertexShader = `
        varying vec2 vWorldPos;
      ` + shader.vertexShader;
      
      shader.vertexShader = shader.vertexShader.replace(
        `#include <worldpos_vertex>`,
        `
        #include <worldpos_vertex>
        vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xz;
        `
      );

      shader.fragmentShader = `
        uniform float dist;
        varying vec2 vWorldPos;
        
        float random(vec2 st) {
            return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
        }
        float noise(vec2 st) {
            vec2 i = floor(st);
            vec2 f = fract(st);
            float a = random(i);
            float b = random(i + vec2(1.0, 0.0));
            float c = random(i + vec2(0.0, 1.0));
            float d = random(i + vec2(1.0, 1.0));
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(a, b, u.x) + (c - a)* u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
        }
      ` + shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        `#include <map_fragment>`,
        `
        #include <map_fragment>
        
        vec2 st = vWorldPos;
        st.y -= dist * 3.0; 
        
        float n1 = noise(st * 0.8);
        float n2 = noise(st * 2.5);
        float finalNoise = (n1 * 0.7) + (n2 * 0.3);
        
        // Çimenler daha da koyulaştırıldı
        vec3 darkGreen = vec3(0.02, 0.12, 0.02);
        vec3 lightGreen = vec3(0.06, 0.20, 0.06);
        vec3 grassColor = mix(darkGreen, lightGreen, finalNoise);
        
        diffuseColor = vec4(grassColor, diffuseColor.a);
        `
      );
    };

    const grassGeometry = new THREE.PlaneGeometry(500, 1000);
    
    const leftGrass = new THREE.Mesh(grassGeometry, grassMaterial);
    leftGrass.rotation.x = -Math.PI / 2;
    leftGrass.position.set(-roadWidth / 2 - 250, -0.01, -400);
    leftGrass.receiveShadow = true;
    this.scene.add(leftGrass);

    const rightGrass = new THREE.Mesh(grassGeometry, grassMaterial);
    rightGrass.rotation.x = -Math.PI / 2;
    rightGrass.position.set(roadWidth / 2 + 250, -0.01, -400);
    rightGrass.receiveShadow = true;
    this.scene.add(rightGrass);
  }

  createEnvironment() {
    const pineMaterial = new THREE.MeshStandardMaterial({ color: 0x1e4d2b, roughness: 0.8 });
    const roundMaterial = new THREE.MeshStandardMaterial({ color: 0x2d4c18, roughness: 0.9 }); 
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3219, roughness: 1.0 });
    
    for (let i = 0; i < 150; i++) {
      const group = new THREE.Group();
      const rand = Math.random();
      const side = Math.random() > 0.5 ? 1 : -1;
      let spawnType = 'normal';
      let spawnX = 0;

      if (rand < 0.2) {
        // Çam Ağacı
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 2), trunkMaterial);
        trunk.position.y = 1;
        trunk.castShadow = true;
        const leaves1 = new THREE.Mesh(new THREE.ConeGeometry(2, 4, 8), pineMaterial);
        leaves1.position.y = 3;
        leaves1.castShadow = true;
        const leaves2 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3, 8), pineMaterial);
        leaves2.position.y = 5;
        leaves2.castShadow = true;
        group.add(trunk, leaves1, leaves2);
        spawnX = side * (12 + Math.random() * 40);

      } else if (rand < 0.4) {
        // Yuvarlak Ağaç
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 2.5), trunkMaterial);
        trunk.position.y = 1.25;
        trunk.castShadow = true;
        const leaves = new THREE.Mesh(new THREE.DodecahedronGeometry(2), roundMaterial);
        leaves.position.y = 3.5;
        leaves.castShadow = true;
        group.add(trunk, leaves);
        spawnX = side * (12 + Math.random() * 40);

      } else if (rand < 0.6) {
        // Lamba Direği
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 5), new THREE.MeshStandardMaterial({color: 0x555555, metalness:0.8}));
        pole.position.y = 2.5;
        pole.castShadow = true;
        const lightBox = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.4), new THREE.MeshStandardMaterial({color: 0x333333}));
        lightBox.position.set(0.3, 5, 0);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15), new THREE.MeshStandardMaterial({color: 0xffddaa, emissive: 0xffddaa, emissiveIntensity: 1}));
        bulb.position.set(0.5, 4.9, 0);
        group.add(pole, lightBox, bulb);
        spawnX = side * (12 + Math.random() * 40);

      } else if (rand < 0.75) {
        // Yel Değirmeni
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2, 8, 8), new THREE.MeshStandardMaterial({color: 0xdddddd}));
        base.position.y = 4;
        base.castShadow = true;
        const rotor = new THREE.Group();
        rotor.position.set(0, 7, 1.6);
        const center = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial({color: 0x333333}));
        rotor.add(center);
        for(let j=0; j<4; j++) {
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 0.1), new THREE.MeshStandardMaterial({color: 0x8b4513}));
            blade.position.y = 1.7;
            const pivot = new THREE.Group();
            pivot.rotation.z = (j * Math.PI) / 2;
            pivot.add(blade);
            rotor.add(pivot);
        }
        group.add(base, rotor);
        this.windmills.push(rotor);
        spawnX = side * (15 + Math.random() * 40);

      } else if (rand < 0.85) {
        // GLSL Binalar
        spawnType = 'building';
        const bWidth = 6 + Math.random() * 4;
        const bHeight = 15 + Math.random() * 20;
        const bDepth = 6 + Math.random() * 4;
        
        const buildingMat = new THREE.MeshStandardMaterial({ color: 0x6e788c, roughness: 0.8 });
        buildingMat.onBeforeCompile = (shader) => {
          shader.vertexShader = `
            varying vec2 vBuildingUv;
            ${shader.vertexShader}
          `.replace(
            `#include <uv_vertex>`,
            `#include <uv_vertex>
             vBuildingUv = uv;`
          );
          shader.fragmentShader = `
            varying vec2 vBuildingUv;
            ${shader.fragmentShader}
          `.replace(
            `vec4 diffuseColor = vec4( diffuse, opacity );`,
            `
            vec3 finalColor = diffuse;
            vec2 gridUv = vec2(vBuildingUv.x * ${bWidth.toFixed(1)}, vBuildingUv.y * ${bHeight.toFixed(1)});
            float gridX = fract(gridUv.x);
            float gridY = fract(gridUv.y);
            
            bool isWindow = (gridX > 0.3 && gridX < 0.7) && (gridY > 0.3 && gridY < 0.7);
            bool isDoor = (vBuildingUv.y < 0.1) && (vBuildingUv.x > 0.4 && vBuildingUv.x < 0.6);
            
            if (isDoor) {
                finalColor = vec3(0.25, 0.15, 0.05); 
            } else if (isWindow) {
                float lightChance = fract(sin(dot(floor(gridUv), vec2(12.9898,78.233))) * 43758.5453123);
                if (lightChance > 0.6) {
                    finalColor = vec3(0.95, 0.9, 0.6); 
                } else {
                    finalColor = vec3(0.15, 0.15, 0.2); 
                }
            }
            vec4 diffuseColor = vec4( finalColor, opacity );
            `
          );
        };

        const building = new THREE.Mesh(new THREE.BoxGeometry(bWidth, bHeight, bDepth), buildingMat);
        building.position.y = bHeight / 2;
        building.castShadow = true;
        group.add(building);
        spawnX = side * (30 + Math.random() * 30);

      } else if (rand < 0.95) {
        // Tarla
        spawnType = 'field';
        const fieldWidth = 20;
        const field = new THREE.Mesh(
          new THREE.PlaneGeometry(fieldWidth, 35),
          new THREE.MeshStandardMaterial({ color: 0xcca53f, roughness: 1.0 })
        );
        field.rotation.x = -Math.PI / 2;
        field.position.y = 0.05; 
        
        for(let k=0; k<5; k++) {
            const line = new THREE.Mesh(
              new THREE.BoxGeometry(0.8, 0.2, 33),
              new THREE.MeshStandardMaterial({ color: 0x9c7c2b })
            );
            line.position.set(-8 + k*4, 0.1, 0);
            field.add(line);
        }
        group.add(field);
        spawnX = side * (35 + Math.random() * 40);

      } else {
        // Çiçek
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1), pineMaterial);
        stem.position.y = 0.5;
        const colors = [0xff0000, 0xffff00, 0xff00ff, 0x00ffff, 0xffffff];
        const petalColor = colors[Math.floor(Math.random() * colors.length)];
        const flowerHead = new THREE.Mesh(new THREE.SphereGeometry(0.3), new THREE.MeshStandardMaterial({ color: petalColor }));
        flowerHead.position.y = 1;
        group.add(stem, flowerHead);
        spawnX = side * (12 + Math.random() * 40);
      }

      group.userData = { spawnType: spawnType };
      group.position.set(spawnX, 0, -Math.random() * 1000);
      this.scene.add(group);
      this.scenery.push(group);
    }
  }

  spawnObstacle() {
    if (Math.random() < 0.02 && this.obstacles.length < 5) {
      const lane = Math.floor(Math.random() * this.numLanes);
      
      const recentObstacles = this.obstacles.filter(o => o.position.z < -80);
      const occupiedLanes = recentObstacles.map(o => {
        return Math.round((o.position.x + this.laneWidth * (this.numLanes - 1) / 2) / this.laneWidth);
      });
      
      const uniqueOccupied = [...new Set(occupiedLanes)];
      if (uniqueOccupied.length >= 2 && !uniqueOccupied.includes(lane)) {
        return; 
      }

      const laneX = -this.laneWidth * (this.numLanes - 1) / 2 + lane * this.laneWidth;
      
      const obstacleGeometry = new THREE.BoxGeometry(2, 1.5, 2);
      const obstacleMaterial = new THREE.MeshStandardMaterial({ color: 0xffaa00 });
      const obstacle = new THREE.Mesh(obstacleGeometry, obstacleMaterial);
      obstacle.position.set(laneX, 0.75, -100);
      obstacle.castShadow = true;
      this.scene.add(obstacle);
      this.obstacles.push(obstacle);
    }
  }

  updateInput(handData) {
    if (handData.detected) {
      this.steering = -(handData.x - 0.5) * 2;
      this.steering = Math.max(-1, Math.min(1, this.steering));
      this.targetSpeed = handData.isFist ? 80 : 0;
    } else {
      this.targetSpeed = 0;
    }
  }

  update(deltaTime) {
    this.uniforms.time.value += deltaTime;

    this.speed += (this.targetSpeed - this.speed) * 0.05;
    this.roadSpeed = this.speed * 0.3;
    
    this.distance += this.speed * deltaTime / 10;
    this.uniforms.distance.value = this.distance;

    const maxTurn = 0.05;
    this.carRotation += this.steering * maxTurn;
    this.carRotation *= 0.9;
    
    this.carPosition.x += this.carRotation * 2;
    this.carPosition.x = Math.max(-4, Math.min(4, this.carPosition.x));

    if (this.car) {
      this.car.position.x = this.carPosition.x;
      this.car.rotation.y = -this.carRotation * 0.5;
      this.car.position.y = 0.1 + (Math.sin(performance.now() * 0.01) * 0.02 * (this.speed / 80));
    }

    this.road.forEach(segment => {
      segment.position.z += this.roadSpeed * deltaTime;
      if (segment.position.z > 20) {
        segment.position.z -= 600;
      }
    });

    this.scenery.forEach(item => {
      item.position.z += this.roadSpeed * deltaTime;
      if (item.position.z > 50) {
        item.position.z -= 1000;
        
        const side = Math.random() > 0.5 ? 1 : -1;
        if (item.userData.spawnType === 'field') {
          item.position.x = side * (35 + Math.random() * 40);
        } else if (item.userData.spawnType === 'building') {
          item.position.x = side * (30 + Math.random() * 30);
        } else {
          item.position.x = side * (12 + Math.random() * 40);
        }
      }
    });

    this.windmills.forEach(rotor => {
      rotor.rotation.z -= deltaTime * ((this.speed * 0.01) + 1); 
    });

    this.spawnObstacle();

    this.obstacles = this.obstacles.filter(obstacle => {
      obstacle.position.z += this.roadSpeed * deltaTime;
      
      const distance = Math.hypot(
        obstacle.position.x - this.carPosition.x,
        obstacle.position.z
      );
      
      if (distance < 2 && Math.abs(obstacle.position.z) < 3) {
        this.speed *= 0.5;
        obstacle.material.color.setHex(0xff0000);
      }
      
      if (obstacle.position.z > 20) {
        this.scene.remove(obstacle);
        return false;
      }
      return true;
    });

    this.camera.position.x = this.carPosition.x;
    this.camera.lookAt(this.carPosition.x, 0, -10);

    this.updateUI();
  }

  updateUI() {
    document.getElementById('speed').textContent = Math.round(this.speed);
    document.getElementById('distance').textContent = Math.round(this.distance);
    document.getElementById('steering').textContent = Math.round(this.steering * 100);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}