import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  X, Sun, Moon, RotateCw, Pause, Box, Images, Sparkles, ArrowRight, Eye
} from 'lucide-react';

export default function Room3DModal({
  isOpen,
  onClose,
  title = 'Luxury Suite',
  subtitle = 'DK Star Resorts',
  gallery = [],
  mode = 'room', // 'room' | 'hall'
  bookLink = '/booking',
  bookLabel = 'Book This Room',
}) {
  const mountRef = useRef(null);
  const [viewMode, setViewMode] = useState('diorama'); // 'diorama' | 'orbit'
  const [isNight, setIsNight] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const stateRef = useRef({
    viewMode: 'diorama',
    isNight: true,
    autoRotate: true,
  });

  useEffect(() => {
    stateRef.current.viewMode = viewMode;
  }, [viewMode]);

  useEffect(() => {
    stateRef.current.isNight = isNight;
  }, [isNight]);

  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#140f0c');
    scene.fog = new THREE.FogExp2('#140f0c', 0.025);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(8.5, 6.2, 8.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.5;
    controls.maxDistance = 18;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.target.set(0, 1.3, 0);
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.7;

    // Lighting
    const ambientLight = new THREE.AmbientLight('#fff4e0', 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight('#fff8eb', 1.45);
    keyLight.position.set(8, 12, 8);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const warmGlow = new THREE.PointLight('#f59e0b', 2.4, 14);
    warmGlow.position.set(0, 3.3, 0);
    scene.add(warmGlow);

    const texLoader = new THREE.TextureLoader();
    const safeGallery = gallery.length > 0 ? gallery : ['/mercury1.webp'];

    const goldMat = new THREE.MeshStandardMaterial({ color: '#C5A059', metalness: 0.8, roughness: 0.25 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.7 });
    const marbleMat = new THREE.MeshStandardMaterial({ color: '#ebe3d5', roughness: 0.28, metalness: 0.1 });
    const woodMat = new THREE.MeshStandardMaterial({ color: '#4A3728', roughness: 0.55 });
    const fabricMat = new THREE.MeshStandardMaterial({ color: '#fdfaf3', roughness: 0.8 });
    const accentFabricMat = new THREE.MeshStandardMaterial({ color: '#a8843f', roughness: 0.65 });

    // ── GROUP 1: 3D ARCHITECTURAL CUTAWAY DIORAMA ──
    const dioramaGroup = new THREE.Group();

    // Pedestal Floor
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.3, 6.6), woodMat);
    plinth.position.y = -0.15;
    plinth.receiveShadow = true;
    dioramaGroup.add(plinth);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.12, 6.2), marbleMat);
    floor.position.y = 0.06;
    floor.receiveShadow = true;
    dioramaGroup.add(floor);

    // Back & Side Cutaway Walls
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 0.2), wallMat);
    backWall.position.set(0, 1.65, -3.0);
    backWall.receiveShadow = true;
    dioramaGroup.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 6.2), wallMat);
    leftWall.position.set(-3.5, 1.65, 0);
    leftWall.receiveShadow = true;
    dioramaGroup.add(leftWall);

    // Crown brass moulding
    const trimBack = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.12, 0.25), goldMat);
    trimBack.position.set(0, 3.2, -3.0);
    dioramaGroup.add(trimBack);

    if (mode === 'hall') {
      // Grand Banquet Hall Layout
      const carpet = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.04, 4.8),
        new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.8 })
      );
      carpet.position.set(0, 0.14, 0.4);
      dioramaGroup.add(carpet);

      const stage = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.38, 1.8), goldMat);
      stage.position.set(0, 0.3, -1.8);
      dioramaGroup.add(stage);

      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.09, 12, 32, Math.PI), goldMat);
      arch.position.set(0, 0.5, -2.4);
      dioramaGroup.add(arch);

      // Banquet Round Tables
      [
        [-2.0, 0.8],
        [2.0, 0.8],
        [-2.0, 2.2],
        [2.0, 2.2],
      ].forEach(([tx, tz]) => {
        const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 20), fabricMat);
        tbl.position.set(tx, 0.72, tz);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.6, 10), goldMat);
        leg.position.set(tx, 0.4, tz);
        dioramaGroup.add(tbl, leg);
      });
    } else if (mode === 'pool') {
      // Wonders Swimming Pool 3D Courtyard Diorama
      const poolBasin = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 0.28, 3.8),
        new THREE.MeshStandardMaterial({ color: '#0e7490', roughness: 0.25 })
      );
      poolBasin.position.set(0.5, 0.16, 0.4);
      dioramaGroup.add(poolBasin);

      const poolWater = new THREE.Mesh(
        new THREE.BoxGeometry(4.5, 0.3, 3.5),
        new THREE.MeshStandardMaterial({
          color: '#22d3ee',
          emissive: '#0891b2',
          emissiveIntensity: 0.55,
          roughness: 0.1,
          transparent: true,
          opacity: 0.85,
        })
      );
      poolWater.position.set(0.5, 0.22, 0.4);
      dioramaGroup.add(poolWater);

      // Mushroom Splash Umbrella Fountain
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.3, 16), fabricMat);
      stem.position.set(0.5, 0.85, 0.1);
      const umbrella = new THREE.Mesh(
        new THREE.SphereGeometry(0.85, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
        goldMat
      );
      umbrella.position.set(0.5, 1.4, 0.1);
      dioramaGroup.add(stem, umbrella);

      // Poolside Deck Loungers
      [-0.8, 1.5].forEach((lz) => {
        const lounger = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 0.72), fabricMat);
        lounger.position.set(-2.4, 0.24, lz);
        dioramaGroup.add(lounger);
      });
    } else if (mode === 'dining') {
      // The Grand Pavilion Fine Dining Diorama
      const diningRug = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.04, 3.8), accentFabricMat);
      diningRug.position.set(0.2, 0.14, 0.2);
      dioramaGroup.add(diningRug);

      // Four Corner Golden Columns
      [[-2.2, -2.0], [2.4, -2.0], [-2.2, 2.1], [2.4, 2.1]].forEach(([px, pz]) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 2.9, 14), goldMat);
        pillar.position.set(px, 1.55, pz);
        dioramaGroup.add(pillar);
      });

      // Candlelit Banquet Dining Tables
      [[-0.8, 0.2], [1.4, 0.2]].forEach(([tx, tz]) => {
        const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 24), fabricMat);
        tableTop.position.set(tx, 0.78, tz);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.68, 12), goldMat);
        leg.position.set(tx, 0.42, tz);
        const candle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.24, 10),
          new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 1.2 })
        );
        candle.position.set(tx, 0.94, tz);
        dioramaGroup.add(tableTop, leg, candle);
      });
    } else {
      // Luxury Suite / Bedroom Cutaway Layout
      const rug = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.03, 3.2), accentFabricMat);
      rug.position.set(-0.2, 0.13, -0.4);
      dioramaGroup.add(rug);

      // Bed Platform & Mattress
      const bedBase = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.38, 2.7), woodMat);
      bedBase.position.set(-0.2, 0.31, -1.2);
      bedBase.castShadow = true;
      dioramaGroup.add(bedBase);

      const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.32, 2.55), fabricMat);
      mattress.position.set(-0.2, 0.65, -1.2);
      dioramaGroup.add(mattress);

      const throwBlanket = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.08, 0.9), accentFabricMat);
      throwBlanket.position.set(-0.2, 0.82, -0.35);
      dioramaGroup.add(throwBlanket);

      const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.35, 0.16), woodMat);
      headboard.position.set(-0.2, 0.9, -2.55);
      dioramaGroup.add(headboard);

      // Pillows
      [-0.75, 0.35].forEach((px) => {
        const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.45), fabricMat);
        pillow.position.set(px, 0.9, -2.18);
        dioramaGroup.add(pillow);
      });

      // Bedside Nightstands + Warm Lamps
      [-1.8, 1.4].forEach((lx) => {
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), woodMat);
        stand.position.set(lx, 0.38, -2.25);
        const shade = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.22, 0.32, 16),
          new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 0.9 })
        );
        shade.position.set(lx, 0.9, -2.25);
        dioramaGroup.add(stand, shade);
      });

      // Lounge Sofa
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 0.9), accentFabricMat);
      sofa.position.set(2.2, 0.4, 1.4);
      sofa.rotation.y = -Math.PI / 2;
      dioramaGroup.add(sofa);
    }

    // Framed Real Photos Mounted on Back & Left Walls
    const framedPics = safeGallery.slice(0, 3);
    framedPics.forEach((src, i) => {
      const tex = texLoader.load(src);
      tex.colorSpace = THREE.SRGBColorSpace;
      const frameGrp = new THREE.Group();
      const border = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.15, 0.08), goldMat);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.0), new THREE.MeshBasicMaterial({ map: tex }));
      art.position.z = 0.045;
      frameGrp.add(border, art);

      if (i === 0) {
        frameGrp.position.set(-0.2, 2.25, -2.85);
      } else if (i === 1) {
        frameGrp.position.set(2.2, 2.1, -2.85);
      } else if (mode === 'pool') {
      // Wonders Swimming Pool 3D Courtyard Diorama
      const poolBasin = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 0.28, 3.8),
        new THREE.MeshStandardMaterial({ color: '#0e7490', roughness: 0.25 })
      );
      poolBasin.position.set(0.5, 0.16, 0.4);
      dioramaGroup.add(poolBasin);

      const poolWater = new THREE.Mesh(
        new THREE.BoxGeometry(4.5, 0.3, 3.5),
        new THREE.MeshStandardMaterial({
          color: '#22d3ee',
          emissive: '#0891b2',
          emissiveIntensity: 0.55,
          roughness: 0.1,
          transparent: true,
          opacity: 0.85,
        })
      );
      poolWater.position.set(0.5, 0.22, 0.4);
      dioramaGroup.add(poolWater);

      // Mushroom Splash Umbrella Fountain
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.3, 16), fabricMat);
      stem.position.set(0.5, 0.85, 0.1);
      const umbrella = new THREE.Mesh(
        new THREE.SphereGeometry(0.85, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
        goldMat
      );
      umbrella.position.set(0.5, 1.4, 0.1);
      dioramaGroup.add(stem, umbrella);

      // Poolside Deck Loungers
      [-0.8, 1.5].forEach((lz) => {
        const lounger = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 0.72), fabricMat);
        lounger.position.set(-2.4, 0.24, lz);
        dioramaGroup.add(lounger);
      });
    } else if (mode === 'dining') {
      // The Grand Pavilion Fine Dining Diorama
      const diningRug = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.04, 3.8), accentFabricMat);
      diningRug.position.set(0.2, 0.14, 0.2);
      dioramaGroup.add(diningRug);

      // Four Corner Golden Columns
      [[-2.2, -2.0], [2.4, -2.0], [-2.2, 2.1], [2.4, 2.1]].forEach(([px, pz]) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 2.9, 14), goldMat);
        pillar.position.set(px, 1.55, pz);
        dioramaGroup.add(pillar);
      });

      // Candlelit Banquet Dining Tables
      [[-0.8, 0.2], [1.4, 0.2]].forEach(([tx, tz]) => {
        const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 24), fabricMat);
        tableTop.position.set(tx, 0.78, tz);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.68, 12), goldMat);
        leg.position.set(tx, 0.42, tz);
        const candle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.24, 10),
          new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 1.2 })
        );
        candle.position.set(tx, 0.94, tz);
        dioramaGroup.add(tableTop, leg, candle);
      });
    } else {
        frameGrp.position.set(-3.36, 2.0, 0.4);
        frameGrp.rotation.y = Math.PI / 2;
      }
      dioramaGroup.add(frameGrp);
    });

    scene.add(dioramaGroup);

    // ── GROUP 2: 3D SPATIAL PHOTO ORBIT RING ──
    const orbitGroup = new THREE.Group();
    const ringPedestal = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.07, 16, 80), goldMat);
    ringPedestal.rotation.x = Math.PI / 2;
    ringPedestal.position.y = 0.15;
    orbitGroup.add(ringPedestal);

    const orbitPanels = [];
    const total = safeGallery.length;
    const radius = total <= 2 ? 3.2 : 4.4;

    safeGallery.forEach((src, idx) => {
      const angle = (idx / Math.max(total, 1)) * Math.PI * 2;
      const tex = texLoader.load(src);
      tex.colorSpace = THREE.SRGBColorSpace;

      const card = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.15, 0.12), goldMat);
      const front = new THREE.Mesh(
        new THREE.PlaneGeometry(3.0, 1.96),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
      );
      front.position.z = 0.065;
      const back = new THREE.Mesh(
        new THREE.PlaneGeometry(3.0, 1.96),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
      );
      back.position.z = -0.065;
      back.rotation.y = Math.PI;
      card.add(frame, front, back);

      card.position.set(Math.sin(angle) * radius, 1.65, Math.cos(angle) * radius);
      card.rotation.y = angle;
      card.userData.baseY = 1.65;
      card.userData.phase = idx * 0.8;
      orbitGroup.add(card);
      orbitPanels.push(card);
    });

    orbitGroup.visible = false;
    scene.add(orbitGroup);

    // Subtle floating gold particles
    const pGeo = new THREE.BufferGeometry();
    const pCount = 90;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 14;
      pPos[i * 3 + 1] = Math.random() * 6;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({ color: '#E7C77E', size: 0.09, transparent: true, opacity: 0.65 });
    const motes = new THREE.Points(pGeo, pMat);
    scene.add(motes);

    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const st = stateRef.current;

      const isOrbit = st.viewMode === 'orbit';
      dioramaGroup.visible = !isOrbit;
      orbitGroup.visible = isOrbit;
      controls.autoRotate = st.autoRotate;

      const bgTarget = st.isNight ? new THREE.Color('#140f0c') : new THREE.Color('#e2dbd0');
      scene.background.lerp(bgTarget, 0.06);
      scene.fog.color.lerp(bgTarget, 0.06);
      ambientLight.intensity += ((st.isNight ? 0.55 : 1.0) - ambientLight.intensity) * 0.06;
      warmGlow.intensity += ((st.isNight ? 2.6 : 0.6) - warmGlow.intensity) * 0.06;

      if (isOrbit) {
        orbitPanels.forEach((p) => {
          p.position.y = p.userData.baseY + Math.sin(t * 1.4 + p.userData.phase) * 0.14;
        });
      }
      motes.rotation.y = t * 0.05;

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isOpen, gallery, mode]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94 }}
          className="bg-[#1A1410] text-white rounded-3xl max-w-5xl w-full overflow-hidden shadow-2xl border border-secondary/40 flex flex-col max-h-[92vh]"
        >
          {/* Modal Top Bar */}
          <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-[#140f0c]">
            <div>
              <span className="text-[10px] uppercase tracking-[0.25em] text-secondary font-bold flex items-center gap-1.5">
                <Sparkles size={12} /> {subtitle}
              </span>
              <h3 className="font-heading font-bold text-xl sm:text-2xl text-white">{title} — Interactive 3D</h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode('diorama')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  viewMode === 'diorama'
                    ? 'bg-secondary text-primary'
                    : 'bg-white/10 text-gray-300 hover:bg-white/20'
                }`}
              >
                <Box size={13} /> 3D Room Cutaway
              </button>
              <button
                type="button"
                onClick={() => setViewMode('orbit')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  viewMode === 'orbit'
                    ? 'bg-secondary text-primary'
                    : 'bg-white/10 text-gray-300 hover:bg-white/20'
                }`}
              >
                <Images size={13} /> 3D Photo Ring ({gallery.length})
              </button>
              <button
                type="button"
                onClick={() => setIsNight((n) => !n)}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-secondary transition-colors cursor-pointer"
                aria-label="Toggle day or night lighting"
                title={isNight ? 'Switch to Daylight' : 'Switch to Night Lighting'}
              >
                {isNight ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <button
                type="button"
                onClick={() => setAutoRotate((a) => !a)}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                aria-label="Toggle auto rotate"
              >
                {autoRotate ? <Pause size={16} /> : <RotateCw size={16} />}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg bg-white/10 hover:bg-red-500/80 text-white transition-colors cursor-pointer"
                aria-label="Close 3D modal"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* 3D WebGL Canvas */}
          <div className="relative h-[360px] sm:h-[440px] w-full bg-[#140f0c]">
            <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
            <div className="pointer-events-none absolute top-3 left-3 bg-black/60 backdrop-blur-md text-[11px] px-3 py-1.5 rounded-full border border-white/15 flex items-center gap-2 text-gray-200">
              <Eye size={13} className="text-secondary" />
              <span>Drag to Rotate 360° • Scroll to Zoom • Framed Photos Loaded Live in 3D</span>
            </div>
          </div>

          {/* Bottom Strip: Photo Thumbnails + CTA */}
          <div className="px-5 py-4 bg-[#140f0c] border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {gallery.map((src, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setSelectedIdx(i);
                    setViewMode('orbit');
                  }}
                  className={`relative w-14 h-10 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                    selectedIdx === i ? 'border-secondary scale-105' : 'border-white/20 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={src} alt={`${title} photo ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>

            <Link
              to={bookLink}
              onClick={onClose}
              className="inline-flex items-center gap-2 bg-secondary text-primary px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-white transition-colors shadow-lg"
            >
              <span>{bookLabel}</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
