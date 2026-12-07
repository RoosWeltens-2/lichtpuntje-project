<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { bloomFlower, disposeBloomEffects, updateBloomEffects } from './bloom.js';
import { createFlower } from './flower.js';
import { setupLighting } from './lighting.js';
import * as dat from 'dat.gui';

const canvas = ref(null);

let scene;
let camera;
let renderer;
let controls;
let gui;
let resize;
let handleFlowerClick;
let isUnmounted = false;

function disposeResources(root) {
  root.traverse((object) => {
    object.geometry?.dispose();
    if (object.isLight) {
      object.shadow?.dispose();
    }

    const materials = Array.isArray(object.material)
      ? object.material
      : object.material
        ? [object.material]
        : [];

    materials.forEach((material) => {
      Object.values(material).forEach((value) => {
        if (value?.isTexture) {
          value.dispose();
        }
      });
      material.dispose();
    });
  });
}

onMounted(() => {
  scene = new THREE.Scene();
  const updateLighting = setupLighting(scene);

  // Zonlicht opzoeken dat in lighting.js is gemaakt
  const sunLight = scene.children.find((object) => object.isDirectionalLight);

  // dat.gui controlepaneel
  gui = new dat.GUI();
  gui.add(sunLight, 'intensity', 0, 5).name('Zon sterkte');
  gui.add(sunLight.position, 'x', -60, 60).name('Zon X');
  gui.add(sunLight.position, 'y', 1, 60).name('Zon Y');

  const loader = new GLTFLoader();
  loader.load(
    '/models/achtergrond.glb',
    (gltf) => {
      if (isUnmounted) {
        disposeResources(gltf.scene);
        return;
      }

      gltf.scene.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
      scene.add(gltf.scene);
    },
    undefined,
    (error) => {
      console.error('Kon de 3D-achtergrond niet laden:', error);
    },
  );

  camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    220,
  );

  renderer = new THREE.WebGLRenderer({ canvas: canvas.value, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.8;
  controls.enablePan = false;
  controls.minDistance = 12;
  controls.maxDistance = 120;
  controls.maxPolarAngle = Math.PI / 2 - 0.05;

  const terrainSize = 180;
  const terrainSegments = 192;
  const terrainGeometry = new THREE.PlaneGeometry(
    terrainSize,
    terrainSize,
    terrainSegments,
    terrainSegments,
  );
  const terrainPositions = terrainGeometry.attributes.position;
  const terrainHeights = new Float32Array(terrainPositions.count);

  const hills = [
    { x: -24, z: -12, height: 17, width: 16 },
    { x: 3, z: -34, height: 22, width: 16 },
    { x: 31, z: -12, height: 17, width: 16 },
    { x: -28, z: 18, height: 16, width: 16 },
    { x: 10, z: 36, height: 16, width: 19 },
  ];

  function getTerrainHeight(x, z) {
    const rollingGround = 0.8 * Math.sin(x * 0.055) * Math.cos(z * 0.05);
    const hillHeight = hills.reduce((height, hill) => {
      const distanceX = (x - hill.x) / hill.width;
      const distanceZ = (z - hill.z) / hill.width;
      return height + hill.height * Math.exp(-0.5 * (distanceX ** 2 + distanceZ ** 2));
    }, 0);

    return rollingGround + hillHeight;
  }

  for (let index = 0; index < terrainPositions.count; index += 1) {
    const x = terrainPositions.getX(index);
    const z = terrainPositions.getY(index);
    const height = getTerrainHeight(x, z);
    terrainPositions.setZ(index, height);
    terrainHeights[index] = height;
  }

  const highestPoint = terrainHeights.reduce(
    (highest, height) => Math.max(highest, height),
    -Infinity,
  );
  controls.target.set(0, highestPoint + 1, 0);
  camera.position.set(0, highestPoint + 40, 65);
  controls.update();

  // dat.gui camera-instellingen
  const cameraSettings = {
    afstand: camera.position.distanceTo(controls.target),
  };
  const cameraFolder = gui.addFolder('Camera');
  cameraFolder.add(controls, 'autoRotate').name('Auto draaien');
  cameraFolder.add(controls, 'autoRotateSpeed', 0.1, 5).name('Draaisnelheid');
  cameraFolder
    .add(cameraSettings, 'afstand', controls.minDistance, controls.maxDistance)
    .name('Afstand')
    .onChange((afstand) => {
      const richting = camera.position.clone().sub(controls.target);
      camera.position.copy(controls.target).add(richting.setLength(afstand));
    });
  cameraFolder.open();

  terrainPositions.needsUpdate = true;
  terrainGeometry.rotateX(-Math.PI / 2);
  terrainGeometry.computeVertexNormals();

  const lowlandColor = new THREE.Color('#789c59');
  const hilltopColor = new THREE.Color('#a6c76d');
  const terrainColor = new THREE.Color();
  const terrainColors = new Float32Array(terrainPositions.count * 3);

  for (let index = 0; index < terrainPositions.count; index += 1) {
    terrainColor.copy(lowlandColor).lerp(
      hilltopColor,
      THREE.MathUtils.smoothstep(terrainHeights[index], 1, 18),
    );
    terrainColor.toArray(terrainColors, index * 3);
  }

  terrainGeometry.setAttribute(
    'color',
    new THREE.BufferAttribute(terrainColors, 3),
  );

  const ground = new THREE.Mesh(
    terrainGeometry,
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.95,
      vertexColors: true,
    }),
  );
  ground.castShadow = true;
  ground.receiveShadow = true;
  scene.add(ground);

  const flowerColors = ['#f3c6d6', '#e4d0f0', '#f4dfad', '#d2e8d7', '#f2cdbd'];
  const flowers = new THREE.Group();
  const flowerPlacements = [];
  let placementAttempts = 0;

  while (flowerPlacements.length < 20 && placementAttempts < 5000) {
    placementAttempts += 1;
    const x = (Math.random() - 0.5) * 56;
    const z = Math.random() * 40;
    const y = getTerrainHeight(x, -z);

    if (y > 18) {
      continue;
    }

    const scale = 1.6 + Math.random() * 0.2;
    const spacing = 4.5;
    const overlaps = flowerPlacements.some(
      (position) => Math.hypot(position.x - x, position.z - z) < spacing,
    );

    if (overlaps) {
      continue;
    }

    flowerPlacements.push({ x, z });
    const flower = createFlower({
      petalColor: flowerColors[Math.floor(Math.random() * flowerColors.length)],
      scale,
    });
    flower.position.set(x, y, z);
    flower.rotation.y = Math.random() * Math.PI * 2;
    flowers.add(flower);
  }

  if (flowerPlacements.length < 20) {
    console.error('Kon niet alle bloemen op genoeg afstand van elkaar plaatsen.');
  }

  flowers.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  scene.add(flowers);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  handleFlowerClick = (event) => {
    const bounds = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const [hit] = raycaster.intersectObject(flowers, true);
    if (!hit) {
      return;
    }

    let flower = hit.object;
    while (flower.parent && flower.parent !== flowers) {
      flower = flower.parent;
    }

    if (flower.parent === flowers) {
      bloomFlower(flower);
    }
  };
  renderer.domElement.addEventListener('click', handleFlowerClick);

  resize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  };

  window.addEventListener('resize', resize);

  function animate(now) {
    controls.update();
    updateLighting(camera);
    updateBloomEffects(now);
    renderer.render(scene, camera);
  }

  renderer.setAnimationLoop(animate);
});

onUnmounted(() => {
  isUnmounted = true;
  gui?.destroy();
  window.removeEventListener('resize', resize);
  if (handleFlowerClick) {
    renderer.domElement.removeEventListener('click', handleFlowerClick);
  }
  renderer.setAnimationLoop(null);
  controls.dispose();
  disposeBloomEffects();
  disposeResources(scene);
  renderer.dispose();
});
</script>

<template>
  <main>
    <canvas
      id="scene"
      ref="canvas"
      tabindex="0"
      aria-label="Een groen landschap met glooiende heuvels. Sleep om rond te kijken en scroll om in of uit te zoomen."
    ></canvas>
    <p class="label">Sleep om rond te kijken · Scroll om in of uit te zoomen</p>
  </main>
</template>
