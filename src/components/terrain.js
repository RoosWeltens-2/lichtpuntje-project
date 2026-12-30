import * as THREE from 'three';

const terrainSize = 180;
const terrainSegments = 192;

const lowColor = new THREE.Color('#cbb8cd');
const highColor = new THREE.Color('#ecd3d6');
const greenColor = new THREE.Color('#bcc79f');
const rockColor = '#b9aec4';

const hills = [
  { x: -24, z: -12, height: 7, width: 12 },
  { x: 3, z: -34, height: 8, width: 14 },
  { x: 31, z: -12, height: 7, width: 12 },
  { x: -30, z: 20, height: 5, width: 11 },
  { x: 24, z: 30, height: 4, width: 11 },
];

export const rocks = [
  { x: -13, z: 26, radius: 2.2 },
  { x: -9.5, z: 28, radius: 1.2 },
  { x: 13, z: 14, radius: 2.6 },
  { x: -17, z: 6, radius: 1.8 },
  { x: 5, z: 36, radius: 1.5 },
];

export function getTerrainHeight(x, z) {
  // Lichte golving, zodat de grond tussen de heuvels niet helemaal vlak is
  let height = 0.8 * Math.sin(x * 0.055) * Math.cos(z * 0.05);

  // Elke heuvel is een ronde bult: het hoogst in het midden en steeds lager
  // naarmate je er verder vandaan bent
  hills.forEach((hill) => {
    const distanceX = (x - hill.x) / hill.width;
    const distanceZ = (z - hill.z) / hill.width;
    height += hill.height * Math.exp(-0.5 * (distanceX ** 2 + distanceZ ** 2));
  });

  return height;
}

// Geeft 0 (geen groen) tot 1 (veel groen). De golven zijn heel breed,
// daardoor ontstaan grote vage vlekken in plaats van stippen.
function getGreenAmount(x, z) {
  const waves = Math.sin(x * 0.09 + z * 0.04 + 1) + Math.sin(z * 0.1 - x * 0.05);
  return THREE.MathUtils.smoothstep(waves, 0.5, 2);
}

function createGround() {
  const geometry = new THREE.PlaneGeometry(
    terrainSize,
    terrainSize,
    terrainSegments,
    terrainSegments,
  );
  // Een PlaneGeometry staat rechtop. We leggen hem eerst plat, zodat x en z
  // hieronder meteen de echte posities in de wereld zijn.
  geometry.rotateX(-Math.PI / 2);

  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const color = new THREE.Color();

  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const z = positions.getZ(index);
    const height = getTerrainHeight(x, z);
    positions.setY(index, height);

    // Laag = lila, hoog = roze, met daaroverheen een beetje groen
    color.copy(lowColor);
    color.lerp(highColor, THREE.MathUtils.smoothstep(height, 0, 7));
    color.lerp(greenColor, getGreenAmount(x, z));
    color.toArray(colors, index * 3);
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  // Normalen bepalen hoe het licht valt, dus opnieuw berekenen na het vervormen
  geometry.computeVertexNormals();

  const ground = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ roughness: 0.95, vertexColors: true }),
  );
  ground.castShadow = true;
  ground.receiveShadow = true;
  return ground;
}

function createRock({ x, z, radius }) {
  const rock = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 32, 24),
    new THREE.MeshStandardMaterial({ color: rockColor, roughness: 0.95 }),
  );
  // Platgedrukte bol. Het midden ligt op grondhoogte, dus de onderste helft
  // zit in de grond.
  rock.scale.set(1, 0.55, 0.75);
  rock.position.set(x, getTerrainHeight(x, z), z);
  rock.rotation.y = x; // elke rots ligt een beetje anders gedraaid
  rock.castShadow = true;
  rock.receiveShadow = true;
  return rock;
}

export function createTerrain() {
  const terrain = new THREE.Group();
  terrain.add(createGround());
  rocks.forEach((rock) => terrain.add(createRock(rock)));
  return terrain;
}
