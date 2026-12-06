import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const currency = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);

function FinanceScene({ income, expenses, theme }) {
  const hostRef = useRef(null);
  const incomeBarRef = useRef(null);
  const expenseBarRef = useRef(null);
  const playCoinRef = useRef(() => {});
  const [error, setError] = useState('');
  const [status, setStatus] = useState('Arraste a cena para girar. O botão do cofrinho solta uma moeda de brincadeira.');

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (renderError) {
      console.error('Não foi possível iniciar a visualização 3D.', renderError);
      setError('A visualização 3D não está disponível neste navegador.');
      return undefined;
    }

    setError('');
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    host.replaceChildren(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 3.1, 6.5);
    camera.lookAt(0, 1.05, 0);

    const palette = theme === 'dark'
      ? { income: 0xb7d98a, expense: 0xe0a17b, pig: 0xd98978, pigLight: 0xf0b1a0, ground: 0x303832, coin: 0xf0c66f, nostril: 0x75463f }
      : { income: 0x34704e, expense: 0xa85e38, pig: 0xc97868, pigLight: 0xe9a193, ground: 0xdfe4df, coin: 0xc79233, nostril: 0x75463f };

    scene.add(new THREE.HemisphereLight(0xffffff, theme === 'dark' ? 0x273329 : 0xe4e8e2, 2.1));
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(-3, 7, 5);
    scene.add(keyLight);

    const world = new THREE.Group();
    scene.add(world);
    world.rotation.y = -0.12;
    world.rotation.x = 0.025;

    const groundMaterial = new THREE.MeshStandardMaterial({ color: palette.ground, roughness: 0.85 });
    const ground = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 2.2), groundMaterial);
    ground.position.set(-0.15, 0, 0);
    world.add(ground);

    const makeBar = (color, x) => {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 1, 0.72),
        new THREE.MeshStandardMaterial({ color, roughness: 0.58, metalness: 0.04, emissive: 0x000000 })
      );
      bar.position.set(x, 0.5, 0);
      bar.userData.kind = x < -1 ? 'income' : 'expense';
      world.add(bar);
      return bar;
    };

    incomeBarRef.current = makeBar(palette.income, -2.05);
    expenseBarRef.current = makeBar(palette.expense, -0.85);

    const pig = new THREE.Group();
    pig.position.set(1.45, 0, 0);
    world.add(pig);

    const pigMaterial = new THREE.MeshStandardMaterial({ color: palette.pig, roughness: 0.72 });
    const pigLightMaterial = new THREE.MeshStandardMaterial({ color: palette.pigLight, roughness: 0.62 });
    const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const pupilMaterial = new THREE.MeshStandardMaterial({ color: 0x26302b, roughness: 0.35 });
    const nostrilMaterial = new THREE.MeshStandardMaterial({ color: palette.nostril, roughness: 0.8 });

    const addPigPart = (geometry, material, position, scale, rotation) => {
      const part = new THREE.Mesh(geometry, material);
      part.position.set(...position);
      if (scale) part.scale.set(...scale);
      if (rotation) part.rotation.set(...rotation);
      part.userData.kind = 'pig';
      pig.add(part);
      return part;
    };

    addPigPart(new THREE.SphereGeometry(0.85, 32, 24), pigMaterial, [0, 1.05, 0], [1.12, 0.78, 0.78]);
    addPigPart(new THREE.SphereGeometry(0.36, 24, 18), pigLightMaterial, [0, 1.12, 0.73], [1.08, 0.76, 0.55]);
    addPigPart(new THREE.SphereGeometry(0.055, 16, 12), nostrilMaterial, [-0.12, 1.13, 1.02]);
    addPigPart(new THREE.SphereGeometry(0.055, 16, 12), nostrilMaterial, [0.12, 1.13, 1.02]);

    for (const x of [-0.34, 0.34]) {
      addPigPart(new THREE.ConeGeometry(0.22, 0.48, 18), pigLightMaterial, [x, 1.78, 0.12], [0.88, 1.1, 0.68], [0, 0, x < 0 ? 0.2 : -0.2]);
      addPigPart(new THREE.SphereGeometry(0.09, 18, 12), eyeMaterial, [x * 0.63, 1.37, 0.61]);
      addPigPart(new THREE.SphereGeometry(0.043, 16, 12), pupilMaterial, [x * 0.63, 1.37, 0.69]);
    }

    for (const x of [-0.54, 0.54]) {
      for (const z of [-0.34, 0.34]) {
        addPigPart(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 16), pigMaterial, [x, 0.43, z]);
      }
    }

    const tail = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.055, 10, 28),
      pigLightMaterial
    );
    tail.position.set(-0.94, 1.1, -0.08);
    tail.rotation.y = Math.PI / 2;
    tail.userData.kind = 'pig';
    pig.add(tail);

    const coin = new THREE.Group();
    const coinMaterial = new THREE.MeshStandardMaterial({ color: palette.coin, metalness: 0.55, roughness: 0.3 });
    const coinFace = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.065, 32), coinMaterial);
    coinFace.rotation.x = Math.PI / 2;
    coin.add(coinFace);
    coin.position.set(1.45, 3.15, 0.2);
    coin.visible = false;
    world.add(coin);

    let coinProgress = -1;
    let frameId = 0;
    let previousTime = 0;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerStart = null;
    let startRotation = null;
    let dragged = false;

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    const hitTest = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects(world.children, true).find((hit) => hit.object.userData.kind)?.object;
    };

    const playCoin = () => {
      coinProgress = 0;
      coin.visible = true;
      coin.position.set(1.45, 3.15, 0.2);
      setStatus('Moeda animada! Nenhum lançamento foi criado.');
    };
    playCoinRef.current = playCoin;

    const onPointerDown = (event) => {
      pointerStart = { x: event.clientX, y: event.clientY };
      startRotation = { x: world.rotation.x, y: world.rotation.y };
      dragged = false;
      renderer.domElement.setPointerCapture(event.pointerId);
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (event) => {
      if (pointerStart && startRotation) {
        const dx = event.clientX - pointerStart.x;
        const dy = event.clientY - pointerStart.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) dragged = true;
        world.rotation.y = startRotation.y + dx * 0.008;
        world.rotation.x = THREE.MathUtils.clamp(startRotation.x + dy * 0.004, -0.12, 0.3);
        return;
      }
      renderer.domElement.style.cursor = hitTest(event) ? 'pointer' : 'grab';
    };

    const onPointerUp = (event) => {
      if (!dragged) {
        const hit = hitTest(event);
        if (hit?.userData.kind === 'pig') playCoin();
        if (hit?.userData.kind === 'income') setStatus(`Receitas cadastradas: ${currency(incomeBarRef.current.userData.value)}.`);
        if (hit?.userData.kind === 'expense') setStatus(`Despesas cadastradas: ${currency(expenseBarRef.current.userData.value)}.`);
      }
      pointerStart = null;
      startRotation = null;
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    const animate = (time) => {
      frameId = window.requestAnimationFrame(animate);
      const delta = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
      previousTime = time;

      if (coinProgress >= 0) {
        coinProgress = Math.min(coinProgress + delta * 1.25, 1);
        coin.position.y = 3.15 - coinProgress * 1.65;
        coin.rotation.y += delta * 5;
        pig.scale.y = 1 + Math.sin(coinProgress * Math.PI) * 0.08;
        if (coinProgress === 1) {
          coinProgress = -1;
          coin.visible = false;
          pig.scale.y = 1;
        }
      }
      renderer.render(scene, camera);
    };
    frameId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      scene.traverse((object) => {
        if (!object.isMesh) return;
        object.geometry.dispose();
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
        else object.material.dispose();
      });
      renderer.dispose();
      host.replaceChildren();
      incomeBarRef.current = null;
      expenseBarRef.current = null;
      playCoinRef.current = () => {};
    };
  }, [theme]);

  useEffect(() => {
    const maxValue = Math.max(income, expenses, 1);
    const updateBar = (bar, value) => {
      if (!bar) return;
      const height = Math.max(0.08, (value / maxValue) * 2.25);
      bar.scale.y = height;
      bar.position.y = height / 2 + 0.04;
      bar.userData.value = value;
    };
    updateBar(incomeBarRef.current, income);
    updateBar(expenseBarRef.current, expenses);
  }, [income, expenses, theme]);

  return (
    <section className="finance-scene panel" aria-labelledby="visual-title">
      <div className="scene-heading">
        <div>
          <h2 id="visual-title">Visão em 3D</h2>
          <p>As colunas mostram seus totais. Arraste para girar.</p>
        </div>
      </div>
      {error ? (
        <div className="scene-error" role="status">{error}</div>
      ) : (
        <>
          <div className="scene-canvas" ref={hostRef} role="img" aria-label={`Gráfico 3D: receitas ${currency(income)} e despesas ${currency(expenses)}, com cofrinho interativo.`} />
          <div className="scene-controls">
            <div className="scene-legend">
              <div><i className="legend-income" /><span>Receitas</span><strong>{currency(income)}</strong></div>
              <div><i className="legend-expense" /><span>Despesas</span><strong>{currency(expenses)}</strong></div>
            </div>
            <button className="pig-button" onClick={() => playCoinRef.current()}>Soltar moeda no cofrinho</button>
          </div>
          <p className="scene-status" role="status" aria-live="polite">{status}</p>
        </>
      )}
    </section>
  );
}

export default FinanceScene;
