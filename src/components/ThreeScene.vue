<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { bloomFlower, disposeBloomEffects, updateBloomEffects } from './bloom.js';
import { createFlower } from './flower.js';
import { setupLighting } from './lighting.js';
import { createTerrain, getTerrainHeight, rocks } from './terrain.js';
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

// Willekeurig getal tussen min en max, maar na elke herlaadbeurt dezelfde reeks
function randomBetween(min, max) {
  return min + THREE.MathUtils.seededRandom() * (max - min);
}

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
  gui.add(sunLight.position, 'z', -60, 60).name('Zon Z');
  gui.add(scene.fog, 'density', 0, 0.02, 0.0001).name('Mist');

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
  controls.minDistance = 25;
  controls.maxDistance = 60;
  // niet van bovenaf kunnen kijken: minstens ~65° vanaf de verticale as
  controls.minPolarAngle = THREE.MathUtils.degToRad(65);
  controls.maxPolarAngle = Math.PI / 2 - 0.05;

  const terrain = createTerrain();
  scene.add(terrain);

  // op ooghoogte over de bloemen naar de heuvels kijken
  controls.target.set(0, 5, 0);
  camera.position.set(0, 6, 52);
  controls.update();

  // dat.gui camera-instellingen
  const cameraSettings = {
    afstand: camera.position.distanceTo(controls.target),
  };
  const cameraFolder = gui.addFolder('Camera');
  cameraFolder.add(controls, 'autoRotate').name('Auto draaien');
  cameraFolder.add(controls, 'autoRotateSpeed', 0.1, 5).name('Draaisnelheid');
  const afstandSchuifje = cameraFolder
    .add(cameraSettings, 'afstand', controls.minDistance, controls.maxDistance)
    .name('Afstand')
    .onChange((afstand) => {
      const richting = camera.position.clone().sub(controls.target);
      camera.position.copy(controls.target).add(richting.setLength(afstand));
    });
  cameraFolder.open();

  // Schuifje "Afstand" laten meebewegen als de bezoeker zoomt
  controls.addEventListener('change', () => {
    const afstand = camera.position.distanceTo(controls.target);
    // Bij gewoon draaien blijft de afstand gelijk en hoeft er niets te gebeuren
    if (Math.abs(afstand - cameraSettings.afstand) > 0.001) {
      cameraSettings.afstand = afstand;
      afstandSchuifje.updateDisplay();
    }
  });

  const flowerColors = ['#ffb3a1', '#ffbf9b', '#ffaeb4', '#ffcb9e', '#f9b0c6'];
  const flowerCount = 50;
  const flowerSpacing = 5.5;
  const flowers = new THREE.Group();

  // Zet een bloem op (x, z), maar alleen als daar genoeg plaats is
  function placeFlower(x, z) {
    const isNearRock = rocks.some(
      (rock) => Math.hypot(rock.x - x, rock.z - z) < rock.radius + 2,
    );
    const isNearFlower = flowers.children.some(
      ({ position }) => Math.hypot(position.x - x, position.z - z) < flowerSpacing,
    );
    if (isNearRock || isNearFlower) {
      return;
    }

    const flower = createFlower({
      petalColor: flowerColors[Math.floor(randomBetween(0, flowerColors.length))],
      scale: randomBetween(3.2, 3.7),
    });
    flower.position.set(x, getTerrainHeight(x, z), z);
    flower.rotation.y = randomBetween(0, Math.PI * 2);
    // Vaste id in de volgorde van plaatsen: "flower-1", "flower-2", ...
    flower.userData.id = `flower-${flowers.children.length + 1}`;
    flowers.add(flower);
  }

  // LET OP: verander later niets meer aan het startgetal (2027), de afstanden,
  // het gebied of de rotsen. Anders verspringen de bloemen en vindt
  // een ontvanger zijn bloem niet meer terug.
  THREE.MathUtils.seededRandom(2027);

  // Eerst drie bloemen vooraan in beeld
  placeFlower(-6.5, 41);
  placeFlower(7.5, 39);
  placeFlower(-1.5, 33);

  // Daarna willekeurige plaatsen proberen tot er genoeg bloemen staan
  for (let attempt = 0; attempt < 5000 && flowers.children.length < flowerCount; attempt += 1) {
    placeFlower(randomBetween(-40, 40), randomBetween(-24, 38));
  }

  if (flowers.children.length < flowerCount) {
    console.error('Kon niet alle bloemen op genoeg afstand van elkaar plaatsen.');
  }

  // Geen receiveShadow: schaduw op de gebogen blaadjes geeft lelijke streepjes
  flowers.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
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

  // De camera blijft altijd minstens zo hoog boven de grond
  const minCameraHeight = 2;

  function animate(now) {
    controls.update();

    // Hoe hoog is de grond recht onder de camera? Zit de camera te laag,
    // dan duwen we ze omhoog en laten we ze opnieuw naar het kijkpunt kijken.
    const groundHeight = getTerrainHeight(camera.position.x, camera.position.z);
    const minY = groundHeight + minCameraHeight;
    if (camera.position.y < minY) {
      camera.position.y = minY;
      camera.lookAt(controls.target);
    }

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
      aria-label="Een lila en roze landschap met zachte, glooiende heuvels. Sleep om rond te kijken en scroll om in of uit te zoomen."
    ></canvas>
  </main>
</template>
