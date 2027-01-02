import * as THREE from 'three';

const up = new THREE.Vector3(0, 1, 0);
const petalBaseColor = '#ffe3b3';
const stemColor = '#7f9a3a';
const leafColor = '#93ad45';

// Maakt een gebogen blaadje: we starten met een plat vlak en verplaatsen elk punt.
// getPoint krijgt side (-1 = links, 1 = rechts) en along (0 = onder, 1 = boven)
// en geeft de nieuwe plaats [x, y, z] van dat punt terug.
function createCurvedGeometry(getPoint) {
  const geometry = new THREE.PlaneGeometry(2, 1, 10, 16);
  const positions = geometry.attributes.position;

  for (let index = 0; index < positions.count; index += 1) {
    const side = positions.getX(index); // het vlak is 2 breed: -1 tot 1
    const along = positions.getY(index) + 0.5; // van -0.5..0.5 naar 0..1
    positions.setXYZ(index, ...getPoint(side, along));
  }

  // Normalen bepalen hoe het licht valt, dus opnieuw berekenen na het vervormen
  geometry.computeVertexNormals();
  return geometry;
}

// Een stuk van een ei. Alle blaadjes samen vormen een ronde, gesloten knop.
function createEggGeometry({ height, radius, halfAngle }) {
  return createCurvedGeometry((side, along) => {
    // 0 onderaan en bovenaan (punt), 1 rond het midden (dik)
    const roundness = Math.sin(Math.PI * along ** 0.85) ** 0.6;
    // Hoe ver het punt rond de knop gedraaid is
    const angle = side * halfAngle;
    // Rechts iets verder naar buiten dan links, zodat de blaadjes overlappen
    const distance = radius * roundness * (1 + 0.05 * side);

    // -z is de buitenkant van de bloem (zie createPetalQuaternion)
    return [Math.sin(angle) * distance, along * height, -Math.cos(angle) * distance];
  });
}

// Een lang blad dat eerst omhoog groeit en dan naar buiten (+z) buigt
function createLeafGeometry() {
  return createCurvedGeometry((side, along) => {
    // Smal aan de steel en aan de punt, breed in het midden
    const width = 0.13 * Math.sin(Math.PI * along ** 0.75) ** 0.8;
    // De sinus gaat omhoog en daarna weer omlaag: dat is de boog van het blad
    const arch = 0.52 * Math.sin(Math.PI * 0.68 * along);
    // De randen liggen iets hoger dan het midden, zoals een gootje
    const raisedEdge = 0.25 * width * Math.abs(side);

    return [side * width, arch + raisedEdge, 0.72 * along];
  });
}

// Kleurverloop: elk punt krijgt een eigen kleur, van onder naar boven
function addColorGradient(geometry, bottomColor, topColor) {
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const bottom = new THREE.Color(bottomColor);
  const top = new THREE.Color(topColor);
  const color = new THREE.Color();

  geometry.computeBoundingBox();
  const height = geometry.boundingBox.max.y;

  for (let index = 0; index < positions.count; index += 1) {
    color.lerpColors(bottom, top, positions.getY(index) / height);
    color.toArray(colors, index * 3);
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

export function createPetalQuaternion(angle, direction) {
  const xAxis = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle));
  const yAxis = direction.clone().normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
  const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);

  return new THREE.Quaternion().setFromRotationMatrix(basis);
}

function addStem(flower) {
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.055, 0.95, 16),
    new THREE.MeshStandardMaterial({ color: stemColor, roughness: 0.9 }),
  );
  stem.position.y = 0.95 / 2; // het midden van de steel, zodat hij op de grond staat
  flower.add(stem);
}

function addLeaves(flower, material) {
  const geometry = createLeafGeometry();
  const leaves = [
    { angle: -0.9, size: 1 },
    { angle: 1.1, size: 0.85 },
    { angle: 3.1, size: 0.7 },
  ];

  leaves.forEach(({ angle, size }, index) => {
    const leaf = new THREE.Mesh(geometry, material);
    leaf.name = `leaf-${index + 1}`;
    leaf.position.y = 0.04;
    leaf.rotation.y = angle;
    leaf.scale.setScalar(size);
    flower.add(leaf);
  });
}

function addSepals(flower, material) {
  const geometry = createEggGeometry({ height: 0.36, radius: 0.18, halfAngle: 0.6 });
  const sepalCount = 4;

  for (let index = 0; index < sepalCount; index += 1) {
    const angle = (index / sepalCount) * Math.PI * 2;
    // Een beetje naar buiten gekanteld, zodat de puntjes niet in de knop verdwijnen
    const direction = new THREE.Vector3(Math.cos(angle) * 0.5, 1, Math.sin(angle) * 0.5);
    const sepal = new THREE.Mesh(geometry, material);
    sepal.name = `sepal-${index + 1}`;
    sepal.position.y = 0.92;
    sepal.quaternion.copy(createPetalQuaternion(angle, direction));
    flower.add(sepal);
  }
}

function addPetals(flower, petalColor) {
  const geometry = createEggGeometry({ height: 0.6, radius: 0.18, halfAngle: 0.95 });
  addColorGradient(geometry, petalBaseColor, petalColor);
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
    side: THREE.DoubleSide,
  });
  const petalCount = 6;

  for (let index = 0; index < petalCount; index += 1) {
    const angle = (index / petalCount) * Math.PI * 2;
    const petal = new THREE.Mesh(geometry, material);
    petal.name = `petal-${index + 1}`;
    petal.position.y = 0.94;
    petal.quaternion.copy(createPetalQuaternion(angle, up));
    flower.add(petal);
  }
}

function addHeart(flower) {
  // Eigen materiaal, want bloom.js laat het hartje apart oplichten
  const heart = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 16, 12),
    new THREE.MeshStandardMaterial({ color: '#ffe08a', roughness: 0.8 }),
  );
  heart.name = 'flower-center';
  heart.position.y = 1;
  flower.add(heart);
}

export function createFlower({ petalColor, scale = 1 }) {
  const flower = new THREE.Group();
  const leafMaterial = new THREE.MeshStandardMaterial({
    color: leafColor,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });

  addStem(flower);
  addLeaves(flower, leafMaterial);
  addSepals(flower, leafMaterial);
  addPetals(flower, petalColor);
  addHeart(flower);

  flower.scale.setScalar(scale);
  return flower;
}
