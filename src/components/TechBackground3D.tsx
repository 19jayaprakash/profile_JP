import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface TechBackground3DProps {
  theme: 'light' | 'dark';
}

// Pre-allocated scratch math helpers outside render loop (zero GC)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function TechBackground3D({ theme }: TechBackground3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<'light' | 'dark'>(theme);
  const [webglFailed, setWebglFailed] = useState(false);

  themeRef.current = theme;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Procedural Studio Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0.2, 13.5);

    // Lighting Rig (Warm Key + Cool Sky/Ground Hemisphere + Rim Light)
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e1b4b, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfef3c7, 1.5);
    keyLight.position.set(8, 10, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.25);
    rimLight.position.set(-9, -4, -6);
    scene.add(rimLight);

    // Shared Disposables Registry
    const disposables: { dispose: () => void }[] = [envTarget];

    // Materials (varied roughness >= 0.25 & metalness for crisp PBR contrast)
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.88,
      roughness: 0.24,
    });
    const brushedSilverMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.9,
      roughness: 0.22,
    });
    const accentGlowMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x2563eb,
      emissiveIntensity: 0.85,
      metalness: 0.35,
      roughness: 0.48,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.75,
      metalness: 0.3,
      roughness: 0.45,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x60a5fa,
      metalness: 0.1,
      roughness: 0.15,
      transparent: true,
      opacity: isSoftwareGl ? 0.35 : 0.48,
      clearcoat: 1.0,
    });
    const wireframeMat = new THREE.LineBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.45,
    });

    disposables.push(
      darkMetalMat,
      brushedSilverMat,
      accentGlowMat,
      cyanGlowMat,
      glassMat,
      wireframeMat
    );

    // --- Composite Tech Object 1: Orbital Processor Core (Hero Right Depth) ---
    const processorGroup = new THREE.Group();
    processorGroup.position.set(4.6, 0.8, -1.5);

    const coreOctagonGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.36, 8);
    const coreOctagon = new THREE.Mesh(coreOctagonGeo, darkMetalMat);
    coreOctagon.rotation.x = Math.PI / 2;
    processorGroup.add(coreOctagon);

    const waferGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.42, 8);
    const waferMesh = new THREE.Mesh(waferGeo, brushedSilverMat);
    waferMesh.rotation.x = Math.PI / 2;
    processorGroup.add(waferMesh);

    const centerDieGeo = new THREE.BoxGeometry(0.55, 0.55, 0.48);
    const centerDie = new THREE.Mesh(centerDieGeo, accentGlowMat);
    processorGroup.add(centerDie);

    const outerRingGeo = new THREE.TorusGeometry(2.15, 0.045, 16, 72);
    const outerRing = new THREE.Mesh(outerRingGeo, brushedSilverMat);
    outerRing.rotation.x = 0.6;
    processorGroup.add(outerRing);

    const innerRingGeo = new THREE.TorusGeometry(1.68, 0.035, 16, 64);
    const innerRing = new THREE.Mesh(innerRingGeo, cyanGlowMat);
    innerRing.rotation.y = 0.7;
    processorGroup.add(innerRing);

    // 4 Corner Bus Pins + Satellite Nodes
    const pinGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.5, 12);
    const satGeo = new THREE.OctahedronGeometry(0.14, 0);
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      const pin = new THREE.Mesh(pinGeo, cyanGlowMat);
      pin.position.set(Math.cos(angle) * 1.1, Math.sin(angle) * 1.1, 0);
      pin.rotation.x = Math.PI / 2;
      processorGroup.add(pin);

      const sat = new THREE.Mesh(satGeo, accentGlowMat);
      sat.position.set(Math.cos(angle) * 2.15, Math.sin(angle) * 2.15, 0);
      outerRing.add(sat);
    }

    scene.add(processorGroup);
    disposables.push(coreOctagonGeo, waferGeo, centerDieGeo, outerRingGeo, innerRingGeo, pinGeo, satGeo);

    // --- Composite Tech Object 2: Floating Polyhedral API Node Cluster (Left Depth) ---
    const latticeGroup = new THREE.Group();
    latticeGroup.position.set(-5.2, -1.2, -2.5);

    const icoOuterGeo = new THREE.IcosahedronGeometry(1.55, 0);
    const icoEdgesGeo = new THREE.EdgesGeometry(icoOuterGeo);
    const icoWire = new THREE.LineSegments(icoEdgesGeo, wireframeMat);
    latticeGroup.add(icoWire);

    const icoInnerGeo = new THREE.OctahedronGeometry(0.75, 0);
    const icoInner = new THREE.Mesh(icoInnerGeo, glassMat);
    latticeGroup.add(icoInner);

    const strutGeo = new THREE.CylinderGeometry(0.025, 0.025, 2.5, 8);
    const strutX = new THREE.Mesh(strutGeo, brushedSilverMat);
    strutX.rotation.z = Math.PI / 2;
    const strutY = new THREE.Mesh(strutGeo, brushedSilverMat);
    const strutZ = new THREE.Mesh(strutGeo, brushedSilverMat);
    strutZ.rotation.x = Math.PI / 2;
    latticeGroup.add(strutX, strutY, strutZ);

    scene.add(latticeGroup);
    disposables.push(icoOuterGeo, icoEdgesGeo, icoInnerGeo, strutGeo);

    // --- Composite Tech Object 3: Stacked Compute Blades Monolith (Lower Right Depth) ---
    const stackGroup = new THREE.Group();
    stackGroup.position.set(5.4, -4.2, -3.5);

    const bladeShape = new THREE.Shape();
    const bw = 1.8;
    const bd = 1.2;
    const r = 0.16;
    bladeShape.moveTo(-bw / 2 + r, -bd / 2);
    bladeShape.lineTo(bw / 2 - r, -bd / 2);
    bladeShape.quadraticCurveTo(bw / 2, -bd / 2, bw / 2, -bd / 2 + r);
    bladeShape.lineTo(bw / 2, bd / 2 - r);
    bladeShape.quadraticCurveTo(bw / 2, bd / 2, bw / 2 - r, bd / 2);
    bladeShape.lineTo(-bw / 2 + r, bd / 2);
    bladeShape.quadraticCurveTo(-bw / 2, bd / 2, -bw / 2, bd / 2 - r);
    bladeShape.lineTo(-bw / 2, -bd / 2 + r);
    bladeShape.quadraticCurveTo(-bw / 2, -bd / 2, -bw / 2 + r, -bd / 2);

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    bladeGeo.center();

    const railGeo = new THREE.BoxGeometry(1.4, 0.05, 0.08);
    for (let i = 0; i < 4; i++) {
      const y = (i - 1.5) * 0.45;
      const blade = new THREE.Mesh(bladeGeo, i % 2 === 0 ? darkMetalMat : brushedSilverMat);
      blade.rotation.x = Math.PI / 2;
      blade.position.y = y;
      stackGroup.add(blade);

      const rail = new THREE.Mesh(railGeo, i % 2 === 0 ? cyanGlowMat : accentGlowMat);
      rail.position.set(0, y + 0.09, 0.56);
      stackGroup.add(rail);
    }

    scene.add(stackGroup);
    disposables.push(bladeGeo, railGeo);

    // --- Instanced Geometric Tech Field (64 Floating Micro-Octahedrons) ---
    const PARTICLE_COUNT = 64;
    const particleGeo = new THREE.OctahedronGeometry(0.11, 0);
    const particleMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      metalness: 0.75,
      roughness: 0.25,
    });
    const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, PARTICLE_COUNT);
    const particleSeeds: { x: number; y: number; z: number; speed: number; phase: number; scale: number }[] = [];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const seed = {
        x: (Math.random() - 0.5) * 22,
        y: (Math.random() - 0.5) * 18,
        z: -1.5 - Math.random() * 9,
        speed: 0.4 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        scale: 0.65 + Math.random() * 0.95,
      };
      particleSeeds.push(seed);
      _dummy.position.set(seed.x, seed.y, seed.z);
      _dummy.scale.setScalar(seed.scale);
      _dummy.updateMatrix();
      particleMesh.setMatrixAt(i, _dummy.matrix);

      _color.setHex(i % 3 === 0 ? 0x3b82f6 : i % 3 === 1 ? 0x6366f1 : 0x06b6d4);
      particleMesh.setColorAt(i, _color);
    }
    particleMesh.instanceMatrix.needsUpdate = true;
    if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
    particleMesh.computeBoundingSphere();
    particleMesh.frustumCulled = false;
    scene.add(particleMesh);
    disposables.push(particleGeo, particleMat);

    // Theme Color Sync Function
    const applyThemePalette = (mode: 'light' | 'dark') => {
      if (mode === 'dark') {
        scene.fog = new THREE.FogExp2(0x09090b, 0.036);
        hemiLight.intensity = 0.85;
        keyLight.intensity = 1.6;
        rimLight.intensity = 1.45;
        darkMetalMat.color.setHex(0x182235);
        brushedSilverMat.color.setHex(0x94a3b8);
        accentGlowMat.emissiveIntensity = 0.95;
        cyanGlowMat.emissiveIntensity = 0.85;
        wireframeMat.color.setHex(0x60a5fa);
        wireframeMat.opacity = 0.42;
      } else {
        scene.fog = new THREE.FogExp2(0xfafafa, 0.042);
        hemiLight.intensity = 1.15;
        keyLight.intensity = 1.25;
        rimLight.intensity = 0.95;
        darkMetalMat.color.setHex(0x334155);
        brushedSilverMat.color.setHex(0xe2e8f0);
        accentGlowMat.emissiveIntensity = 0.45;
        cyanGlowMat.emissiveIntensity = 0.4;
        wireframeMat.color.setHex(0x2563eb);
        wireframeMat.opacity = 0.28;
      }
    };

    applyThemePalette(themeRef.current);

    // Pointer & Scroll Tracking
    let pointerX = 0;
    let pointerY = 0;
    let scrollRatio = 0;
    let lastAppliedTheme = themeRef.current;

    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      pointerY = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollRatio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      if (lastAppliedTheme !== themeRef.current) {
        lastAppliedTheme = themeRef.current;
        applyThemePalette(lastAppliedTheme);
      }

      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (!prefersReduced) {
        // Composite Object 1: Processor Core
        processorGroup.rotation.y += delta * 0.28;
        processorGroup.rotation.x = Math.sin(elapsed * 0.5) * 0.18;
        processorGroup.position.y = 0.8 + Math.sin(elapsed * 0.9) * 0.22 + scrollRatio * 2.2;
        outerRing.rotation.z += delta * 0.45;
        innerRing.rotation.x -= delta * 0.6;

        // Composite Object 2: API Lattice
        latticeGroup.rotation.y -= delta * 0.22;
        latticeGroup.rotation.z += delta * 0.14;
        latticeGroup.position.y = -1.2 + Math.cos(elapsed * 0.75) * 0.26 + scrollRatio * 3.1;

        // Composite Object 3: Compute Monolith
        stackGroup.rotation.y += delta * 0.18;
        stackGroup.rotation.z = Math.sin(elapsed * 0.4) * 0.08;
        stackGroup.position.y = -4.2 + scrollRatio * 4.5;

        // Instanced Tech Particles
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const s = particleSeeds[i];
          _dummy.position.set(
            s.x + Math.sin(elapsed * 0.3 * s.speed + s.phase) * 0.35,
            s.y + Math.cos(elapsed * 0.4 * s.speed + s.phase) * 0.4 + scrollRatio * 2.5,
            s.z
          );
          _dummy.rotation.set(elapsed * 0.35 * s.speed, elapsed * 0.45 * s.speed, 0);
          _dummy.scale.setScalar(s.scale);
          _dummy.updateMatrix();
          particleMesh.setMatrixAt(i, _dummy.matrix);
        }
        particleMesh.instanceMatrix.needsUpdate = true;
      }

      // Smooth Exponential Camera Damping toward pointer & scroll
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.95, 3.5, delta);
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        0.2 + pointerY * 0.55 - scrollRatio * 1.4,
        3.5,
        delta
      );
      camera.lookAt(0, -scrollRatio * 1.2, -2);

      renderer.render(scene, camera);

      if (prefersReduced) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none bg-gradient-to-br from-blue-50 via-zinc-50 to-indigo-100/70 dark:from-[#060810] dark:via-zinc-950 dark:to-indigo-950/40"
      />
    );
  }

  return (
    <div aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
      {/* Subtle Ambient Gradient Glow Mesh */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          theme === 'dark'
            ? 'bg-[radial-gradient(ellipse_at_top_right,rgba(37,99,235,0.18),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(99,102,241,0.14),transparent_55%)]'
            : 'bg-[radial-gradient(ellipse_at_top_right,rgba(37,99,235,0.10),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(6,182,212,0.09),transparent_55%)]'
        }`}
      />
      {/* Dedicated Three.js WebGL Mount */}
      <div ref={mountRef} className="w-full h-full opacity-65 dark:opacity-80" />
    </div>
  );
}
