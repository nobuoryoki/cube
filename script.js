// three.js を CDN から読み込み（file:// で開いても動くよう動的 import を使用）
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

import(THREE_URL)
  .then((THREE) => main(THREE))
  .catch((err) => {
    console.error(err);
    document.getElementById('info').textContent =
      'three.js の読み込みに失敗しました（インターネット接続を確認してください）';
  });

function main(THREE) {
  const container = document.getElementById('container');

  // --- シーン・カメラ・レンダラー ---
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(0, 0, 5);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);

  // --- ライト ---
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const dirLight = new THREE.DirectionalLight(0xffffff, 2.0);
  dirLight.position.set(3, 4, 5);
  scene.add(dirLight);

  // --- 立方体（面ごとに色を変える） ---
  const geometry = new THREE.BoxGeometry(1.6, 1.6, 1.6);
  const colors = [0xe74c3c, 0x3498db, 0x2ecc71, 0xf1c40f, 0x9b59b6, 0xe67e22];
  const materials = colors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.1 })
  );
  const cube = new THREE.Mesh(geometry, materials);
  scene.add(cube);

  // 輪郭線
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color: 0x111111 })
  );
  cube.add(edges);

  const initialQuaternion = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(0.4, -0.6, 0)
  );
  cube.quaternion.copy(initialQuaternion);

  // --- マウス / タッチ操作で回転 ---
  const ROTATE_SPEED = 0.01; // ピクセルあたりの回転量（ラジアン）
  const DAMPING = 0.92;      // 慣性の減衰率

  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let velocityX = 0; // 横方向ドラッグ量（Y軸まわりの回転）
  let velocityY = 0; // 縦方向ドラッグ量（X軸まわりの回転）

  const axisX = new THREE.Vector3(1, 0, 0);
  const axisY = new THREE.Vector3(0, 1, 0);
  const tmpQ = new THREE.Quaternion();

  // 画面（ワールド）座標軸まわりに回転させるので、どの向きでも直感的に回る
  function rotateCube(dx, dy) {
    tmpQ.setFromAxisAngle(axisY, dx * ROTATE_SPEED);
    cube.quaternion.premultiply(tmpQ);
    tmpQ.setFromAxisAngle(axisX, dy * ROTATE_SPEED);
    cube.quaternion.premultiply(tmpQ);
  }

  container.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    velocityX = 0;
    velocityY = 0;
    container.classList.add('dragging');
    container.setPointerCapture(e.pointerId);
  });

  container.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    rotateCube(dx, dy);
    velocityX = dx;
    velocityY = dy;
  });

  function endDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    container.classList.remove('dragging');
    if (container.hasPointerCapture(e.pointerId)) {
      container.releasePointerCapture(e.pointerId);
    }
  }
  container.addEventListener('pointerup', endDrag);
  container.addEventListener('pointercancel', endDrag);

  // ホイールでズーム
  container.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      camera.position.z = THREE.MathUtils.clamp(
        camera.position.z + e.deltaY * 0.005,
        2.5,
        12
      );
    },
    { passive: false }
  );

  // ダブルクリックでリセット
  container.addEventListener('dblclick', () => {
    cube.quaternion.copy(initialQuaternion);
    camera.position.z = 5;
    velocityX = 0;
    velocityY = 0;
  });

  // --- リサイズ対応 ---
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // --- アニメーションループ ---
  renderer.setAnimationLoop(() => {
    // ドラッグを離した後は慣性で少し回り続ける
    if (!isDragging && (Math.abs(velocityX) > 0.01 || Math.abs(velocityY) > 0.01)) {
      rotateCube(velocityX, velocityY);
      velocityX *= DAMPING;
      velocityY *= DAMPING;
    }
    renderer.render(scene, camera);
  });
}
