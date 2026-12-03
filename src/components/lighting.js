import * as THREE from 'three';

const skyRadius = 200;
const horizonColor = new THREE.Color('#F2B69F');
const gradientStops = [
  { height: -1, color: new THREE.Color('#E7AA9A') },
  { height: 0, color: horizonColor },
  { height: 0.35, color: new THREE.Color('#E2B1D0') },
  { height: 1, color: new THREE.Color('#C7A5D7') },
];

function getSkyColor(height, target) {
  let lower = gradientStops[0];
  let upper = gradientStops[gradientStops.length - 1];

  for (let index = 1; index < gradientStops.length; index += 1) {
    if (height <= gradientStops[index].height) {
      lower = gradientStops[index - 1];
      upper = gradientStops[index];
      break;
    }
  }

  const blend = THREE.MathUtils.smoothstep(height, lower.height, upper.height);
  return target.copy(lower.color).lerp(upper.color, blend);
}

function createSkyDome() {
  const geometry = new THREE.SphereGeometry(skyRadius, 64, 32);
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const color = new THREE.Color();

  for (let index = 0; index < positions.count; index += 1) {
    getSkyColor(positions.getY(index) / skyRadius, color)
      .toArray(colors, index * 3);
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const sky = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false,
    }),
  );
  sky.name = 'gradient-sky';
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  return sky;
}

export function setupLighting(scene) {
  scene.background = horizonColor.clone();
  scene.fog = new THREE.FogExp2(horizonColor, 0.0012);

  const sky = createSkyDome();
  scene.add(sky);

  const skyFill = new THREE.HemisphereLight('#D8B5E2', '#C99D92', 1.8);
  scene.add(skyFill);

  const sunLight = new THREE.DirectionalLight('#FFC58A', 2.2);
  sunLight.position.set(-35, 14, 20);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -50;
  sunLight.shadow.camera.right = 50;
  sunLight.shadow.camera.top = 50;
  sunLight.shadow.camera.bottom = -50;
  sunLight.shadow.camera.near = 0.1;
  sunLight.shadow.camera.far = 180;
  sunLight.shadow.bias = -0.0001;
  sunLight.shadow.normalBias = 0.03;
  sunLight.shadow.camera.updateProjectionMatrix();
  scene.add(sunLight);

  return (camera) => {
    sky.position.copy(camera.position);
  };
}
