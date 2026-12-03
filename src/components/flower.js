import * as THREE from 'three';

const up = new THREE.Vector3(0, 1, 0);

function createPetalGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.09, 0.1, 0.09, 0.23);
  shape.quadraticCurveTo(0.08, 0.38, 0, 0.44);
  shape.quadraticCurveTo(-0.08, 0.38, -0.09, 0.23);
  shape.quadraticCurveTo(-0.09, 0.1, 0, 0);
  return new THREE.ShapeGeometry(shape, 8);
}

export function createFlower({ petalColor, scale = 1 }) {
  const flower = new THREE.Group();
  const stemMaterial = new THREE.MeshStandardMaterial({ color: '#668d54', roughness: 0.9 });
  const leafMaterial = new THREE.MeshStandardMaterial({
    color: '#82a968',
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const petalMaterial = new THREE.MeshStandardMaterial({
    color: petalColor,
    roughness: 0.8,
    side: THREE.DoubleSide,
  });

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.055, 0.88, 8),
    stemMaterial,
  );
  stem.position.y = 0.44;
  flower.add(stem);

  const leafGeometry = createPetalGeometry();
  const leaves = [
    { height: 0.31, angle: -0.9 },
    { height: 0.52, angle: 0.9 },
    { height: 0.43, angle: 2.4 },
  ];

  leaves.forEach(({ height, angle }, index) => {
    const leaf = new THREE.Mesh(leafGeometry, leafMaterial);
    const direction = new THREE.Vector3(Math.sin(angle), 0.42, Math.cos(angle)).normalize();
    leaf.name = `leaf-${index + 1}`;
    leaf.position.y = height;
    leaf.quaternion.setFromUnitVectors(up, direction);
    leaf.scale.set(1.35, 1.15, 1);
    flower.add(leaf);
  });

  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2;
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const sepal = new THREE.Mesh(leafGeometry, leafMaterial);
    const direction = new THREE.Vector3(
      radial.x * 0.35,
      1,
      radial.z * 0.35,
    ).normalize();

    sepal.name = `sepal-${index + 1}`;
    sepal.position.set(radial.x * 0.075, 0.84, radial.z * 0.075);
    sepal.quaternion.setFromUnitVectors(up, direction);
    sepal.scale.set(0.48, 0.72, 0.55);
    flower.add(sepal);
  }

  const budCenter = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 10),
    petalMaterial,
  );
  budCenter.position.y = 0.99;
  budCenter.scale.set(0.9, 1.2, 0.9);
  flower.add(budCenter);

  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(createPetalGeometry(), petalMaterial);
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const direction = new THREE.Vector3(
      -radial.x * 0.22,
      1,
      -radial.z * 0.22,
    ).normalize();

    petal.name = `petal-${index + 1}`;
    petal.position.set(radial.x * 0.055, 0.96, radial.z * 0.055);
    petal.quaternion.setFromUnitVectors(up, direction);
    flower.add(petal);
  }

  flower.scale.setScalar(scale);
  return flower;
}
