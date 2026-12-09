(function () {
  const canvas = document.getElementById('bg-3d');
  if (!canvas || typeof THREE === 'undefined') return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    console.warn('WebGL unavailable, falling back to CSS background:', err);
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04131c);
  scene.fog = new THREE.FogExp2(0x04131c, 0.015);

  const camera = new THREE.PerspectiveCamera(
    48,
    window.innerWidth / window.innerHeight,
    0.1,
    220
  );
  camera.position.set(0, 0.4, 15);

  const cameraTarget = new THREE.Vector3(0, 0, 0);
  const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };

  // Lighting
  scene.add(new THREE.AmbientLight(0x88c9d8, 0.65));
  scene.add(new THREE.HemisphereLight(0x06b6d4, 0x04131c, 0.8));

  const amberLight = new THREE.PointLight(0xf59e0b, 3.6, 55, 1.4);
  amberLight.position.set(8, 6, 10);
  scene.add(amberLight);

  const cyanLight = new THREE.PointLight(0x06b6d4, 3.6, 55, 1.4);
  cyanLight.position.set(-8, -4, 10);
  scene.add(cyanLight);

  const rimLight = new THREE.PointLight(0x10b981, 2.2, 48, 1.4);
  rimLight.position.set(0, 8, -8);
  scene.add(rimLight);

  // Materials (MeshPhysicalMaterial)
  const matGlassCyan = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    emissive: 0x033949,
    emissiveIntensity: 0.65,
    metalness: 0.25,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    reflectivity: 0.95,
    transparent: true,
    opacity: 0.8
  });

  const matMetalAmber = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0x5c3102,
    emissiveIntensity: 0.5,
    metalness: 0.85,
    roughness: 0.2,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12
  });

  const matGlassDark = new THREE.MeshPhysicalMaterial({
    color: 0x0d2b3e,
    emissive: 0x051a27,
    emissiveIntensity: 0.45,
    metalness: 0.6,
    roughness: 0.18,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88
  });

  const matEmerald = new THREE.MeshPhysicalMaterial({
    color: 0x10b981,
    emissive: 0x064e3b,
    emissiveIntensity: 0.6,
    metalness: 0.45,
    roughness: 0.2,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.84
  });

  const matWireAmber = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    wireframe: true,
    transparent: true,
    opacity: 0.42
  });

  const matWireCyan = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    wireframe: true,
    transparent: true,
    opacity: 0.36
  });

  // Helper: Mechanical Gear
  function createGearMesh(outerR, innerR, teeth, depth, material) {
    const shape = new THREE.Shape();
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.32;
      const a3 = a0 + step * 0.62;
      const a4 = a0 + step * 0.72;
      const rBase = outerR * 0.84;
      if (i === 0) shape.moveTo(Math.cos(a0) * rBase, Math.sin(a0) * rBase);
      else shape.lineTo(Math.cos(a0) * rBase, Math.sin(a0) * rBase);
      shape.lineTo(Math.cos(a1) * rBase, Math.sin(a1) * rBase);
      shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
      shape.lineTo(Math.cos(a4) * rBase, Math.sin(a4) * rBase);
    }
    shape.closePath();

    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2
    });
    geom.center();
    return new THREE.Mesh(geom, material);
  }

  // Starfield
  const starCount = 480;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 160;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 80;
    starPos[i * 3 + 2] = (Math.random() - 0.5) * 120 - 15;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0x67e8f9, size: 0.17, transparent: true, opacity: 0.55 })
  );
  scene.add(starField);

  // =========================================================================
  // STATION 0 (Slides 01-03): Mechanical Gears & 3D Precision Cubes
  // =========================================================================
  const station0 = new THREE.Group();
  station0.position.set(0, 0, 0);
  scene.add(station0);

  const gearMain = createGearMesh(2.9, 0.95, 14, 0.55, matMetalAmber);
  gearMain.position.set(-1.3, 0.4, 0);
  const gearSub1 = createGearMesh(1.95, 0.6, 10, 0.5, matGlassCyan);
  gearSub1.position.set(2.65, -0.85, 0.25);
  const gearSub2 = createGearMesh(1.45, 0.45, 8, 0.45, matEmerald);
  gearSub2.position.set(1.35, 2.95, -0.3);
  station0.add(gearMain, gearSub1, gearSub2);

  const cubesGroup = new THREE.Group();
  [
    [-4.3, -2.1, 1.2, 0.88],
    [4.7, 2.2, 0.8, 0.78],
    [-3.5, 3.0, -1.2, 0.92],
    [0.2, -3.2, 1.4, 0.72],
    [4.4, -2.9, -1.1, 0.68]
  ].forEach(([x, y, z, s], idx) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(s, s, s),
      idx % 2 === 0 ? matGlassCyan : matGlassDark
    );
    m.position.set(x, y, z);
    m.add(new THREE.Mesh(new THREE.BoxGeometry(s * 1.04, s * 1.04, s * 1.04), matWireAmber));
    cubesGroup.add(m);
  });
  station0.add(cubesGroup);

  // =========================================================================
  // STATION 1 (Slides 04-09): Mathematical Cubes, 3D Data Matrix Grid & Polyhedra
  // =========================================================================
  const station1 = new THREE.Group();
  station1.position.set(42, 0, -4);
  scene.add(station1);

  const matrixGroup = new THREE.Group();
  const gridSpacing = 1.65;
  for (let ix = -1; ix <= 1; ix++) {
    for (let iy = -1; iy <= 1; iy++) {
      for (let iz = -1; iz <= 1; iz++) {
        const isCenter = ix === 0 && iy === 0 && iz === 0;
        const size = isCenter ? 1.1 : 0.48;
        const mat = isCenter
          ? matMetalAmber
          : (ix + iy + iz) % 2 === 0
            ? matGlassCyan
            : matGlassDark;
        const cube = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mat);
        cube.position.set(ix * gridSpacing, iy * gridSpacing, iz * gridSpacing);
        if (isCenter) {
          cube.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 0), matWireAmber));
        } else {
          cube.add(new THREE.Mesh(new THREE.BoxGeometry(size * 1.05, size * 1.05, size * 1.05), matWireCyan));
        }
        matrixGroup.add(cube);
      }
    }
  }
  station1.add(matrixGroup);

  // Orbiting Geometric Polyhedra + Data Grid Floor
  const polyOrbit = new THREE.Group();
  const poly1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), matMetalAmber);
  poly1.position.set(4.5, 1.2, 0.5);
  const poly2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), matEmerald);
  poly2.position.set(-4.5, -1.0, -0.5);
  const poly3 = new THREE.Mesh(new THREE.TetrahedronGeometry(0.95, 0), matGlassCyan);
  poly3.position.set(0, 3.8, -1.8);
  polyOrbit.add(poly1, poly2, poly3);
  station1.add(polyOrbit);

  const dataGrid = new THREE.GridHelper(22, 22, 0x06b6d4, 0x0e3447);
  dataGrid.position.y = -4.0;
  dataGrid.material.transparent = true;
  dataGrid.material.opacity = 0.45;
  station1.add(dataGrid);

  // =========================================================================
  // STATION 2 (Slides 10-12): Open System Interconnected Nodes & Particle Wave
  // =========================================================================
  const station2 = new THREE.Group();
  station2.position.set(84, 0, -4);
  scene.add(station2);

  const netGroup = new THREE.Group();
  const netNodes = [];
  const nodeCount = 18;
  for (let i = 0; i < nodeCount; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const rad = i < 4 ? 1.85 : 3.95;
    const pos = new THREE.Vector3(
      rad * Math.sin(phi) * Math.cos(theta),
      rad * Math.cos(phi) * 0.85 + 0.8,
      rad * Math.sin(phi) * Math.sin(theta)
    );
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(i < 4 ? 0.35 : 0.22, 16, 16),
      i % 3 === 0 ? matMetalAmber : i % 3 === 1 ? matGlassCyan : matEmerald
    );
    sphere.position.copy(pos);
    netGroup.add(sphere);
    netNodes.push(pos);
  }

  const linePositions = [];
  for (let i = 0; i < netNodes.length; i++) {
    for (let j = i + 1; j < netNodes.length; j++) {
      if (netNodes[i].distanceTo(netNodes[j]) < 4.15) {
        linePositions.push(
          netNodes[i].x, netNodes[i].y, netNodes[i].z,
          netNodes[j].x, netNodes[j].y, netNodes[j].z
        );
      }
    }
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  netGroup.add(
    new THREE.LineSegments(
      lineGeo,
      new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.45 })
    )
  );
  station2.add(netGroup);

  const waveCols = 38;
  const waveRows = 24;
  const waveCount = waveCols * waveRows;
  const wavePositions = new Float32Array(waveCount * 3);
  const waveColors = new Float32Array(waveCount * 3);
  const cCyan = new THREE.Color(0x06b6d4);
  const cAmber = new THREE.Color(0xf59e0b);
  let ptr = 0;
  for (let ix = 0; ix < waveCols; ix++) {
    for (let iz = 0; iz < waveRows; iz++) {
      wavePositions[ptr * 3] = (ix - waveCols / 2) * 0.55;
      wavePositions[ptr * 3 + 1] = -3.4;
      wavePositions[ptr * 3 + 2] = (iz - waveRows / 2) * 0.55;
      const col = cCyan.clone().lerp(cAmber, (ix / waveCols) * 0.65);
      waveColors[ptr * 3] = col.r;
      waveColors[ptr * 3 + 1] = col.g;
      waveColors[ptr * 3 + 2] = col.b;
      ptr++;
    }
  }
  const waveGeo = new THREE.BufferGeometry();
  waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePositions, 3));
  waveGeo.setAttribute('color', new THREE.BufferAttribute(waveColors, 3));
  const particleWave = new THREE.Points(
    waveGeo,
    new THREE.PointsMaterial({ size: 0.14, vertexColors: true, transparent: true, opacity: 0.85 })
  );
  station2.add(particleWave);

  // =========================================================================
  // Slide-to-3D Station Mapping & GSAP Camera Fly-through
  // =========================================================================
  const stations = [
    { pos: new THREE.Vector3(0, 0.4, 14.5), look: new THREE.Vector3(0, 0, 0) },      // Slides 01-03
    { pos: new THREE.Vector3(42, 1.2, 11.5), look: new THREE.Vector3(42, 0, -4) },   // Slides 04-09
    { pos: new THREE.Vector3(84, 0.8, 11.2), look: new THREE.Vector3(84, 0, -4) }    // Slides 10-12
  ];

  function getStationIndexForSlide(slideIndex) {
    if (slideIndex <= 2) return 0; // Slides 01-03
    if (slideIndex <= 8) return 1; // Slides 04-09
    return 2;                      // Slides 10-12
  }

  window.updateSceneForSlide = function (slideIndex) {
    const st = stations[getStationIndexForSlide(slideIndex)];
    const subOffset = ((slideIndex % 3) - 1) * 1.15;

    if (typeof gsap !== 'undefined') {
      gsap.to(camera.position, {
        x: st.pos.x + subOffset,
        y: st.pos.y + (slideIndex % 2 === 0 ? 0.3 : -0.25),
        z: st.pos.z,
        duration: 1.35,
        ease: 'power3.out'
      });
      gsap.to(cameraTarget, {
        x: st.look.x,
        y: st.look.y,
        z: st.look.z,
        duration: 1.35,
        ease: 'power3.out'
      });
      gsap.to(amberLight.position, {
        x: st.look.x + 8,
        y: st.look.y + 6,
        z: st.look.z + 10,
        duration: 1.35,
        ease: 'power2.out'
      });
      gsap.to(cyanLight.position, {
        x: st.look.x - 8,
        y: st.look.y - 4,
        z: st.look.z + 10,
        duration: 1.35,
        ease: 'power2.out'
      });
      gsap.to(rimLight.position, {
        x: st.look.x,
        y: st.look.y + 8,
        z: st.look.z - 8,
        duration: 1.35,
        ease: 'power2.out'
      });
    } else {
      camera.position.set(st.pos.x + subOffset, st.pos.y, st.pos.z);
      cameraTarget.copy(st.look);
    }
  };

  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    pointer.smoothX += (pointer.x - pointer.smoothX) * 0.05;
    pointer.smoothY += (pointer.y - pointer.smoothY) * 0.05;

    // Station 0: Gears & Cubes
    gearMain.rotation.z = t * 0.45;
    gearSub1.rotation.z = -t * 0.63;
    gearSub2.rotation.z = -t * 0.78;
    cubesGroup.rotation.y = Math.sin(t * 0.35) * 0.22;
    cubesGroup.children.forEach((c, idx) => {
      c.rotation.x = t * (0.3 + idx * 0.06);
      c.rotation.y = t * (0.25 + idx * 0.05);
    });

    // Station 1: Mathematical Cubes Matrix & Polyhedra
    matrixGroup.rotation.y = t * 0.22;
    matrixGroup.rotation.x = Math.sin(t * 0.28) * 0.18;
    polyOrbit.rotation.y = -t * 0.32;
    poly1.rotation.x = t * 0.5;
    poly2.rotation.y = t * 0.45;
    poly3.rotation.z = t * 0.55;

    // Station 2: Network Nodes & Particle Wave
    netGroup.rotation.y = t * 0.2;
    const posAttr = waveGeo.attributes.position;
    let wPtr = 0;
    for (let ix = 0; ix < waveCols; ix++) {
      for (let iz = 0; iz < waveRows; iz++) {
        posAttr.array[wPtr * 3 + 1] =
          -3.4 +
          Math.sin(ix * 0.35 + t * 1.8) * 0.35 +
          Math.cos(iz * 0.35 + t * 1.4) * 0.3;
        wPtr++;
      }
    }
    posAttr.needsUpdate = true;

    starField.rotation.y = t * 0.012;

    camera.lookAt(
      new THREE.Vector3(
        cameraTarget.x + pointer.smoothX * 0.65,
        cameraTarget.y - pointer.smoothY * 0.45,
        cameraTarget.z
      )
    );

    renderer.render(scene, camera);
  }

  animate();
})();
