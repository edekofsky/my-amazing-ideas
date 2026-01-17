import * as THREE from 'three';

// Game state
let scene, camera, renderer;
let hoverboard, gun;
let bullets = [];
let targets = [];
let score = 0;
let totalTargets = 15;
let gameOver = false;
let keys = {};

// Player state
let player = new THREE.Object3D();
let velocity = new THREE.Vector3();
let direction = new THREE.Vector3();
const moveSpeed = 0.15;
const bulletSpeed = 0.8;

// Mouse control
let mouseX = 0, mouseY = 0;
let yaw = 0, pitch = 0;
const mouseSensitivity = 0.002;

// Initialize the game
function init() {
  // Scene setup
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87CEEB);
  scene.fog = new THREE.Fog(0x87CEEB, 50, 150);

  // Camera setup (first person)
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  player.add(camera);
  camera.position.set(0, 1.6, 0);

  // Player position
  player.position.set(0, 1, 0);
  scene.add(player);

  // Renderer setup
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  document.body.appendChild(renderer.domElement);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(20, 30, 10);
  directionalLight.castShadow = true;
  directionalLight.shadow.camera.left = -50;
  directionalLight.shadow.camera.right = 50;
  directionalLight.shadow.camera.top = 50;
  directionalLight.shadow.camera.bottom = -50;
  scene.add(directionalLight);

  // Create skate park
  createSkatePark();

  // Create hoverboard
  createHoverboard();

  // Create gun
  createGun();

  // Spawn targets
  spawnTargets();

  // Event listeners
  window.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key.toLowerCase() === 'r' && gameOver) {
      restartGame();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('click', shoot);
  window.addEventListener('resize', onWindowResize);

  // Pointer lock for mouse control
  renderer.domElement.addEventListener('click', () => {
    renderer.domElement.requestPointerLock();
  });

  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === renderer.domElement) {
      document.getElementById('controls').style.display = 'none';
    } else {
      document.getElementById('controls').style.display = 'block';
    }
  });

  // Start game loop
  animate();
}

function createSkatePark() {
  // Ground
  const groundGeometry = new THREE.PlaneGeometry(100, 100);
  const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x808080,
    roughness: 0.8
  });
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Add grid pattern
  const gridHelper = new THREE.GridHelper(100, 50, 0x000000, 0x444444);
  scene.add(gridHelper);

  // Create ramps
  createRamp(-15, 0, -15, 0);
  createRamp(15, 0, -15, Math.PI);
  createRamp(-15, 0, 15, Math.PI / 2);
  createRamp(15, 0, 15, -Math.PI / 2);

  // Create quarter pipes
  createQuarterPipe(-25, 0, 0, 0);
  createQuarterPipe(25, 0, 0, Math.PI);

  // Create rails
  createRail(-5, 0, -5);
  createRail(5, 0, 5);
  createRail(0, 0, -10);
}

function createRamp(x, y, z, rotation) {
  const rampGeometry = new THREE.BoxGeometry(8, 0.5, 8);
  const rampMaterial = new THREE.MeshStandardMaterial({ color: 0x666666 });
  const ramp = new THREE.Mesh(rampGeometry, rampMaterial);
  ramp.position.set(x, y + 1, z);
  ramp.rotation.z = Math.PI / 6;
  ramp.rotation.y = rotation;
  ramp.castShadow = true;
  ramp.receiveShadow = true;
  scene.add(ramp);
}

function createQuarterPipe(x, y, z, rotation) {
  const pipeGeometry = new THREE.CylinderGeometry(5, 5, 10, 16, 1, true, 0, Math.PI);
  const pipeMaterial = new THREE.MeshStandardMaterial({
    color: 0x555555,
    side: THREE.DoubleSide
  });
  const pipe = new THREE.Mesh(pipeGeometry, pipeMaterial);
  pipe.position.set(x, y + 5, z);
  pipe.rotation.z = -Math.PI / 2;
  pipe.rotation.y = rotation;
  pipe.castShadow = true;
  pipe.receiveShadow = true;
  scene.add(pipe);
}

function createRail(x, y, z) {
  const railGeometry = new THREE.CylinderGeometry(0.1, 0.1, 10);
  const railMaterial = new THREE.MeshStandardMaterial({ color: 0xCCCCCC });
  const rail = new THREE.Mesh(railGeometry, railMaterial);
  rail.position.set(x, y + 0.5, z);
  rail.rotation.z = Math.PI / 2;
  rail.castShadow = true;
  scene.add(rail);
}

function createHoverboard() {
  const boardGroup = new THREE.Group();

  // Board
  const boardGeometry = new THREE.BoxGeometry(0.4, 0.1, 0.8);
  const boardMaterial = new THREE.MeshStandardMaterial({ color: 0x00FF00 });
  const board = new THREE.Mesh(boardGeometry, boardMaterial);
  board.castShadow = true;
  boardGroup.add(board);

  // Hover effect (glowing underside)
  const glowGeometry = new THREE.BoxGeometry(0.35, 0.05, 0.75);
  const glowMaterial = new THREE.MeshBasicMaterial({ color: 0x00FFFF });
  const glow = new THREE.Mesh(glowGeometry, glowMaterial);
  glow.position.y = -0.1;
  boardGroup.add(glow);

  boardGroup.position.set(0, -0.8, -1.5);
  camera.add(boardGroup);
  hoverboard = boardGroup;
}

function createGun() {
  const gunGroup = new THREE.Group();

  // Gun body
  const bodyGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.4);
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x222222 });
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  gunGroup.add(body);

  // Gun barrel
  const barrelGeometry = new THREE.CylinderGeometry(0.03, 0.03, 0.3);
  const barrelMaterial = new THREE.MeshStandardMaterial({ color: 0x111111 });
  const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = 0.35;
  gunGroup.add(barrel);

  gunGroup.position.set(0.3, -0.2, -0.5);
  camera.add(gunGroup);
  gun = gunGroup;
}

function spawnTargets() {
  const positions = [
    [-20, 2, -20], [20, 2, -20], [-20, 2, 20], [20, 2, 20],
    [-30, 1, 0], [30, 1, 0], [0, 1, -30], [0, 1, 30],
    [-10, 3, -10], [10, 3, -10], [-10, 3, 10], [10, 3, 10],
    [0, 5, 0], [-15, 2, 0], [15, 2, 0]
  ];

  positions.forEach(pos => {
    const targetGroup = new THREE.Group();

    // Target rings
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1, 32),
      new THREE.MeshStandardMaterial({ color: 0xFF0000, side: THREE.DoubleSide })
    );
    targetGroup.add(outerRing);

    const middleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.7, 32),
      new THREE.MeshStandardMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide })
    );
    targetGroup.add(middleRing);

    const innerCircle = new THREE.Mesh(
      new THREE.CircleGeometry(0.4, 32),
      new THREE.MeshStandardMaterial({ color: 0xFF0000, side: THREE.DoubleSide })
    );
    targetGroup.add(innerCircle);

    const bullseye = new THREE.Mesh(
      new THREE.CircleGeometry(0.15, 32),
      new THREE.MeshStandardMaterial({ color: 0xFFFF00, side: THREE.DoubleSide })
    );
    targetGroup.add(bullseye);

    targetGroup.position.set(pos[0], pos[1], pos[2]);
    targetGroup.lookAt(0, 2, 0);
    targetGroup.castShadow = true;
    scene.add(targetGroup);
    targets.push(targetGroup);
  });

  totalTargets = targets.length;
  updateUI();
}

function onMouseMove(event) {
  if (document.pointerLockElement === renderer.domElement) {
    mouseX = event.movementX || 0;
    mouseY = event.movementY || 0;

    yaw -= mouseX * mouseSensitivity;
    pitch -= mouseY * mouseSensitivity;

    pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, pitch));

    player.rotation.y = yaw;
    camera.rotation.x = pitch;
  }
}

function shoot() {
  if (gameOver || document.pointerLockElement !== renderer.domElement) return;

  const bulletGeometry = new THREE.SphereGeometry(0.1, 8, 8);
  const bulletMaterial = new THREE.MeshStandardMaterial({ color: 0xFFFF00 });
  const bullet = new THREE.Mesh(bulletGeometry, bulletMaterial);

  // Get bullet start position and direction
  const gunWorldPos = new THREE.Vector3();
  gun.getWorldPosition(gunWorldPos);
  bullet.position.copy(gunWorldPos);

  const shootDirection = new THREE.Vector3(0, 0, -1);
  shootDirection.applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));

  bullet.userData.velocity = shootDirection.multiplyScalar(bulletSpeed);

  scene.add(bullet);
  bullets.push(bullet);

  // Gun recoil animation
  gun.position.z += 0.1;
  setTimeout(() => {
    gun.position.z -= 0.1;
  }, 50);
}

function updateGame(deltaTime) {
  if (gameOver) return;

  // Player movement
  direction.set(0, 0, 0);

  if (keys['w']) direction.z -= 1;
  if (keys['s']) direction.z += 1;
  if (keys['a']) direction.x -= 1;
  if (keys['d']) direction.x += 1;

  if (direction.length() > 0) {
    direction.normalize();
    direction.applyQuaternion(player.quaternion);
    player.position.x += direction.x * moveSpeed;
    player.position.z += direction.z * moveSpeed;
  }

  // Keep player in bounds
  player.position.x = Math.max(-45, Math.min(45, player.position.x));
  player.position.z = Math.max(-45, Math.min(45, player.position.z));

  // Update bullets
  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].position.add(bullets[i].userData.velocity);

    // Check if bullet is out of bounds
    if (bullets[i].position.length() > 100) {
      scene.remove(bullets[i]);
      bullets.splice(i, 1);
      continue;
    }

    // Check target collision
    for (let j = targets.length - 1; j >= 0; j--) {
      const distance = bullets[i].position.distanceTo(targets[j].position);
      if (distance < 1) {
        scene.remove(targets[j]);
        scene.remove(bullets[i]);
        targets.splice(j, 1);
        bullets.splice(i, 1);
        score++;
        updateUI();

        if (targets.length === 0) {
          endGame();
        }
        break;
      }
    }
  }

  // Animate hoverboard hover effect
  if (hoverboard) {
    hoverboard.position.y = -0.8 + Math.sin(Date.now() * 0.005) * 0.05;
    hoverboard.rotation.z = Math.sin(Date.now() * 0.003) * 0.05;
  }
}

function updateUI() {
  document.getElementById('score').textContent = score;
  document.getElementById('remaining').textContent = totalTargets - score;
}

function endGame() {
  gameOver = true;
  document.getElementById('gameOver').style.display = 'block';
  document.getElementById('finalScore').textContent = score;
  document.exitPointerLock();
}

function restartGame() {
  // Remove all game objects
  bullets.forEach(b => scene.remove(b));
  targets.forEach(t => scene.remove(t));
  bullets = [];
  targets = [];

  // Reset game state
  score = 0;
  gameOver = false;
  player.position.set(0, 1, 0);
  yaw = 0;
  pitch = 0;
  player.rotation.y = 0;
  camera.rotation.x = 0;

  document.getElementById('gameOver').style.display = 'none';

  spawnTargets();
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

let lastTime = 0;
function animate(currentTime) {
  requestAnimationFrame(animate);

  const deltaTime = currentTime - lastTime;
  lastTime = currentTime;

  updateGame(deltaTime);
  renderer.render(scene, camera);
}

// Start the game
init();
