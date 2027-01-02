import * as THREE from 'three';
import { createPetalQuaternion } from './flower.js';

const openingFlowers = new WeakSet();
const animationDuration = 2000;
const glowColor = '#FFDB79';
const petalGlowIntensity = 0.2;
const heartGlowIntensity = 0.9;
const glowSpriteSize = 1.5;
const fireflyCount = 10;
const activeBloomEffects = new Set();
let fireflyTexture;
let fireflyMaterial;
let glowSpriteMaterial;

function getFireflyTexture() {
  if (!fireflyTexture) {
    const size = 16;
    const data = new Uint8Array(size * size * 4);

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const offset = (y * size + x) * 4;
        const distance = Math.hypot(
          (x + 0.5 - size / 2) / (size / 2),
          (y + 0.5 - size / 2) / (size / 2),
        );
        const alpha = 1 - THREE.MathUtils.smoothstep(distance, 0, 1);
        data[offset] = 255;
        data[offset + 1] = 255;
        data[offset + 2] = 255;
        data[offset + 3] = Math.round(alpha * 255);
      }
    }

    fireflyTexture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    fireflyTexture.magFilter = THREE.LinearFilter;
    fireflyTexture.minFilter = THREE.LinearFilter;
    fireflyTexture.generateMipmaps = false;
    fireflyTexture.needsUpdate = true;
  }

  return fireflyTexture;
}

function getFireflyMaterial() {
  if (!fireflyMaterial) {
    fireflyMaterial = new THREE.PointsMaterial({
      color: glowColor,
      size: 0.32,
      map: getFireflyTexture(),
      transparent: true,
      opacity: 0.95,
      alphaTest: 0.01,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      sizeAttenuation: true,
    });
  }

  return fireflyMaterial;
}

// Alle bloemen delen dit ene materiaal
function getGlowSpriteMaterial() {
  if (!glowSpriteMaterial) {
    glowSpriteMaterial = new THREE.SpriteMaterial({
      color: '#ffa63d',
      map: getFireflyTexture(),
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }

  return glowSpriteMaterial;
}

// Zachte lichtvlek in de bloem. Veel lichter voor de computer dan een echte lamp.
function createGlowSprite(flower) {
  const glowSprite = new THREE.Sprite(getGlowSpriteMaterial());
  glowSprite.name = 'flower-glow';
  glowSprite.position.y = 1.1;
  glowSprite.scale.setScalar(0.001); // bijna 0, groeit tijdens het openbloeien
  // Klikken gaan door de vlek heen, zodat je de bloem erachter kan aanklikken
  glowSprite.raycast = () => {};
  flower.add(glowSprite);
  return glowSprite;
}

function createFireflies(flower, startTime, glowSprite) {
  const positions = new Float32Array(fireflyCount * 3);
  const colors = new Float32Array(fireflyCount * 3);
  const angles = new Float32Array(fireflyCount);
  const radii = new Float32Array(fireflyCount);
  const phases = new Float32Array(fireflyCount);

  for (let index = 0; index < fireflyCount; index += 1) {
    angles[index] = (index / fireflyCount) * Math.PI * 2;
    radii[index] = 0.12 + Math.random() * 0.16;
    phases[index] = index / fireflyCount;
    positions[index * 3 + 1] = 1.02;
  }

  const geometry = new THREE.BufferGeometry();
  const positionAttribute = new THREE.BufferAttribute(positions, 3);
  const colorAttribute = new THREE.BufferAttribute(colors, 3);
  positionAttribute.setUsage(THREE.DynamicDrawUsage);
  colorAttribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positionAttribute);
  geometry.setAttribute('color', colorAttribute);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.35, 0), 0.8);

  const points = new THREE.Points(geometry, getFireflyMaterial());
  points.name = 'flower-fireflies';
  flower.add(points);

  return {
    startTime,
    positions,
    colors,
    angles,
    radii,
    phases,
    positionAttribute,
    colorAttribute,
    geometry,
    points,
    glowSprite,
    animationFrameId: null,
  };
}

// Berekent per blaadje de begin- en einddraaiing.
// degrees: 0 = recht omhoog, 90 = plat naar buiten
function createOpenAnimations(leaves, degrees) {
  const tilt = THREE.MathUtils.degToRad(degrees);

  return leaves.map((leaf, index) => {
    const angle = (index / leaves.length) * Math.PI * 2;
    const openDirection = new THREE.Vector3(
      Math.cos(angle) * Math.sin(tilt),
      Math.cos(tilt),
      Math.sin(angle) * Math.sin(tilt),
    );

    return {
      leaf,
      start: leaf.quaternion.clone(),
      end: createPetalQuaternion(angle, openDirection),
    };
  });
}

export function bloomFlower(flower) {
  if (openingFlowers.has(flower)) {
    return;
  }

  const petals = flower.children.filter((child) => /^petal-\d+$/.test(child.name));
  if (petals.length === 0) {
    return;
  }

  openingFlowers.add(flower);

  const sepals = flower.children.filter((child) => /^sepal-\d+$/.test(child.name));
  // De kelkblaadjes buigen verder open, anders steken ze door de bloemblaadjes
  const animations = [
    ...createOpenAnimations(petals, 60),
    ...createOpenAnimations(sepals, 95),
  ];

  const petalMaterials = new Set(
    petals.flatMap((petal) => (
      Array.isArray(petal.material) ? petal.material : [petal.material]
    )),
  );
  const heartMaterial = flower.getObjectByName('flower-center')?.material;
  petalMaterials.forEach((material) => {
    if (material.emissive) {
      material.emissive.set(glowColor);
      material.emissiveIntensity = 0;
    }
  });
  if (heartMaterial?.emissive) {
    heartMaterial.emissive.set(glowColor);
    heartMaterial.emissiveIntensity = 0;
  }

  const glowSprite = createGlowSprite(flower);
  const startTime = performance.now();
  const bloomEffect = createFireflies(flower, startTime, glowSprite);
  activeBloomEffects.add(bloomEffect);

  function animate(now) {
    const progress = Math.min((now - startTime) / animationDuration, 1);
    const easedProgress = progress * progress * (3 - 2 * progress);

    animations.forEach(({ leaf, start, end }) => {
      leaf.quaternion.slerpQuaternions(start, end, easedProgress);
    });
    petalMaterials.forEach((material) => {
      if (material.emissive) {
        material.emissiveIntensity = petalGlowIntensity * easedProgress;
      }
    });
    if (heartMaterial?.emissive) {
      heartMaterial.emissiveIntensity = heartGlowIntensity * easedProgress;
    }
    glowSprite.scale.setScalar(Math.max(0.001, glowSpriteSize * easedProgress));

    if (progress < 1) {
      bloomEffect.animationFrameId = requestAnimationFrame(animate);
    } else {
      bloomEffect.animationFrameId = null;
    }
  }

  bloomEffect.animationFrameId = requestAnimationFrame(animate);
}

export function updateBloomEffects(now) {
  activeBloomEffects.forEach((effect) => {
    const elapsed = Math.max(0, (now - effect.startTime) / 1000);
    const openingProgress = Math.min((now - effect.startTime) / animationDuration, 1);
    const openingEase = openingProgress * openingProgress * (3 - 2 * openingProgress);

    for (let index = 0; index < fireflyCount; index += 1) {
      const phase = (elapsed / 3.6 + effect.phases[index]) % 1;
      const angle = effect.angles[index] + elapsed * 0.35;
      const offset = index * 3;
      const fadeIn = THREE.MathUtils.smoothstep(phase, 0, 0.14);
      const fadeOut = 1 - THREE.MathUtils.smoothstep(phase, 0.78, 1);
      const flicker = 0.82 + 0.18 * Math.sin(elapsed * 4 + index);
      const brightness = fadeIn * fadeOut * flicker * openingEase;

      effect.positions[offset] = Math.cos(angle) * effect.radii[index];
      effect.positions[offset + 1] = 1.02 + phase * 0.72;
      effect.positions[offset + 2] = Math.sin(angle) * effect.radii[index];
      effect.colors[offset] = brightness;
      effect.colors[offset + 1] = brightness;
      effect.colors[offset + 2] = brightness;
    }

    effect.positionAttribute.needsUpdate = true;
    effect.colorAttribute.needsUpdate = true;
  });
}

export function disposeBloomEffects() {
  activeBloomEffects.forEach((effect) => {
    if (effect.animationFrameId !== null) {
      cancelAnimationFrame(effect.animationFrameId);
      effect.animationFrameId = null;
    }

    effect.points.removeFromParent();
    effect.geometry.dispose();
    effect.glowSprite.removeFromParent();
  });
  activeBloomEffects.clear();

  fireflyMaterial?.dispose();
  glowSpriteMaterial?.dispose();
  fireflyTexture?.dispose();
  fireflyMaterial = undefined;
  glowSpriteMaterial = undefined;
  fireflyTexture = undefined;
}
