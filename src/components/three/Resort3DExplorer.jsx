import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sun, Moon, RotateCw, Pause, Compass, ArrowRight,
  BedDouble, Waves, UtensilsCrossed, Sparkles, Maximize2, Eye
} from 'lucide-react';

const ZONES = [
  {
    id: 'overview',
    label: 'Full Resort 3D',
    icon: Compass,
    camPos: [20, 14, 22],
    target: [0, 1.2, 0],
    title: 'DK Star Resorts – Complete Estate',
    subtitle: 'Vanjur, Vellore • 3D Interactive Campus',
    desc: 'Drag to orbit 360°, scroll or pinch to zoom, and click any landmark to inspect Prestige Rooms 01–09, Wonders Pool, The Grand Pavilion, and Nakshatra Halls.',
    images: ['/hero-new.jpg', '/pool4.webp', '/outdoor1.webp'],
    cta: { label: 'Reserve Stay', to: '/booking' },
  },
  {
    id: 'rooms',
    label: 'Prestige Rooms (01–09)',
    icon: BedDouble,
    camPos: [-11, 7.5, 11],
    target: [-6, 2.2, -3],
    title: 'The Prestige Collection (Rooms 01–09)',
    subtitle: 'Free Swimming Pool Access Included',
    desc: 'Nine luxury chambers and suites featuring private balconies, king bedding, and direct courtyard views of Wonders Pool.',
    images: ['/mercury1.webp', '/venus1.webp', '/jupiter1.webp'],
    cta: { label: 'Explore 3D Rooms', to: '/rooms' },
  },
  {
    id: 'pool',
    label: 'Wonders Pool',
    icon: Waves,
    camPos: [0, 7.5, 11],
    target: [0, 0.4, 1],
    title: 'Wonders Swimming Pool',
    subtitle: 'Mushroom Fountain & Night Illumination',
    desc: 'Central temperature-controlled courtyard pool with leisure mushroom waterfall, deck loungers, and ambient underwater LEDs. 100% Free for Room & Hall guests.',
    images: ['/pool1.webp', '/pool4.webp', '/pool2.webp'],
    cta: { label: 'View Pool Passes', to: '/pool' },
  },
  {
    id: 'dining',
    label: 'The Grand Pavilion',
    icon: UtensilsCrossed,
    camPos: [10, 6.5, 10],
    target: [5.8, 1.5, 2],
    title: 'The Grand Pavilion & Gourmet Kitchen',
    subtitle: '80+ Covers • Poolside Fine Dining',
    desc: 'Open-air covered marble dining pavilion overlooking the pool, backed by our modern commercial Gourmet Kitchen.',
    images: ['/dining1.webp', '/dining2.webp'],
    cta: { label: 'Explore Dining', to: '/dining' },
  },
  {
    id: 'hall1',
    label: 'Nakshatra Hall 1',
    icon: Sparkles,
    camPos: [12, 8.5, -10],
    target: [6.5, 2.2, -5.5],
    title: 'Nakshatra Hall 1 (Indoor Banquet)',
    subtitle: 'Climate-Controlled • Up to 100 Guests',
    desc: 'Grand AC indoor banquet venue with chandelier lighting, acoustic stage setup, and royal celebration styling.',
    images: ['/indoor1.webp', '/indoor2.webp', '/indoor3.webp'],
    cta: { label: 'View Hall 1', to: '/function-hall' },
  },
  {
    id: 'hall2',
    label: 'Nakshatra Hall 2 & Lawn',
    icon: Sparkles,
    camPos: [-12, 8.5, -13],
    target: [-1, 1.6, -9.5],
    title: 'Nakshatra Hall 2 (Outdoor Lawn + Suite 09)',
    subtitle: 'Starlit Open-Air Lawn • Up to 200 Guests',
    desc: 'Expansive landscaped celebration lawn under the stars with floral wedding stage gazebo and complimentary Room 09 Nakshatra Bridal Suite.',
    images: ['/outdoor1.webp', '/outdoor2.webp', '/nakshatra1.webp'],
    cta: { label: 'View Hall 2', to: '/function-hall' },
  },
];

export default function Resort3DExplorer() {
  const mountRef = useRef(null);
  const [activeZoneId, setActiveZoneId] = useState('overview');
  const [isNight, setIsNight] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [photoIdx, setPhotoIdx] = useState(0);

  const sceneStateRef = useRef({
    targetCamPos: new THREE.Vector3(20, 14, 22),
    targetLookAt: new THREE.Vector3(0, 1.2, 0),
    flyActive: false,
    isNight: true,
    autoRotate: true,
  });

  const activeZone = ZONES.find((z) => z.id === activeZoneId) || ZONES[0];

  const selectZone = (zoneId) => {
    setActiveZoneId(zoneId);
    setPhotoIdx(0);
  };

  useEffect(() => {
    const z = ZONES.find((item) => item.id === activeZoneId);
    if (z) {
      sceneStateRef.current.targetCamPos.set(...z.camPos);
      sceneStateRef.current.targetLookAt.set(...z.target);
      sceneStateRef.current.flyActive = true;
    }
  }, [activeZoneId]);

  useEffect(() => {
    sceneStateRef.current.isNight = isNight;
  }, [isNight]);

  useEffect(() => {
    sceneStateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#120d0a');
    scene.fog = new THREE.FogExp2('#120d0a', 0.016);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 160);
    camera.position.set(20, 14, 22);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 9;
    controls.maxDistance = 38;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2.12;
    controls.target.set(0, 1.2, 0);
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.55;

    // Cancel fly-to if user drags manually
    const onControlStart = () => {
      sceneStateRef.current.flyActive = false;
    };
    controls.addEventListener('start', onControlStart);

    // ── Lighting ──
    const ambientLight = new THREE.AmbientLight('#ffe8c2', 0.55);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight('#d6b98c', '#1a1410', 0.5);
    scene.add(hemiLight);

    const mainLight = new THREE.DirectionalLight('#fff2d6', 1.4);
    mainLight.position.set(18, 28, 16);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.set(1024, 1024);
    mainLight.shadow.camera.near = 2;
    mainLight.shadow.camera.far = 70;
    const d = 22;
    mainLight.shadow.camera.left = -d;
    mainLight.shadow.camera.right = d;
    mainLight.shadow.camera.top = d;
    mainLight.shadow.camera.bottom = -d;
    scene.add(mainLight);

    const poolGlowLight = new THREE.PointLight('#22d3ee', 2.4, 15);
    poolGlowLight.position.set(0, 1.4, 1);
    scene.add(poolGlowLight);

    const pavilionLight = new THREE.PointLight('#f59e0b', 1.8, 12);
    pavilionLight.position.set(5.8, 2.5, 2);
    scene.add(pavilionLight);

    const hallLight = new THREE.PointLight('#fbbf24', 2.0, 14);
    hallLight.position.set(6.5, 3.2, -5.5);
    scene.add(hallLight);

    // Track clickable zone meshes
    const interactiveObjects = [];
    const tagZone = (obj, zoneId) => {
      obj.traverse((child) => {
        if (child.isMesh) child.userData.zoneId = zoneId;
      });
      interactiveObjects.push(obj);
    };

    // ── Ground Estate Plinth ──
    const baseGroup = new THREE.Group();
    const outerPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(18.5, 19.2, 0.7, 64),
      new THREE.MeshStandardMaterial({ color: '#2b2018', roughness: 0.75, metalness: 0.2 })
    );
    outerPlinth.position.y = -0.36;
    outerPlinth.receiveShadow = true;
    baseGroup.add(outerPlinth);

    const goldTrimRing = new THREE.Mesh(
      new THREE.TorusGeometry(18.6, 0.08, 12, 96),
      new THREE.MeshStandardMaterial({ color: '#C5A059', roughness: 0.25, metalness: 0.85 })
    );
    goldTrimRing.rotation.x = Math.PI / 2;
    goldTrimRing.position.y = 0.01;
    baseGroup.add(goldTrimRing);

    const estateLawn = new THREE.Mesh(
      new THREE.CylinderGeometry(18.1, 18.1, 0.1, 64),
      new THREE.MeshStandardMaterial({ color: '#29482e', roughness: 0.9 })
    );
    estateLawn.position.y = -0.02;
    estateLawn.receiveShadow = true;
    baseGroup.add(estateLawn);

    // Courtyard Stone Deck
    const stoneDeck = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 0.12, 11.5),
      new THREE.MeshStandardMaterial({ color: '#e6dccf', roughness: 0.7 })
    );
    stoneDeck.position.set(0.5, 0.04, 1);
    stoneDeck.receiveShadow = true;
    baseGroup.add(stoneDeck);
    scene.add(baseGroup);

    // Texture Loader for real photos inside 3D scene
    const texLoader = new THREE.TextureLoader();

    // Helper for textured display panel
    const createPhotoBillboard = (imgPath, w, h) => {
      const tex = texLoader.load(imgPath);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      const frame = new THREE.Group();
      const border = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.08),
        new THREE.MeshStandardMaterial({ color: '#C5A059', metalness: 0.75, roughness: 0.25 })
      );
      const photo = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      photo.position.z = 0.045;
      frame.add(border, photo);
      return frame;
    };

    // ── 1. Prestige Rooms Wing (01–09) ──
    const roomsGroup = new THREE.Group();
    roomsGroup.position.set(-6.5, 0, -2.5);
    const wingMat = new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.6 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#C5A059', metalness: 0.8, roughness: 0.25 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#4A3728', roughness: 0.55 });
    const windowMat = new THREE.MeshStandardMaterial({
      color: '#ffdf9a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });

    const buildingBody = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.2, 10.2), wingMat);
    buildingBody.position.y = 2.1;
    buildingBody.castShadow = true;
    buildingBody.receiveShadow = true;
    roomsGroup.add(buildingBody);

    // Pitched Roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 1.6, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(0.75, 1, 1.38);
    roof.position.y = 5.0;
    roof.castShadow = true;
    roomsGroup.add(roof);

    // Balconies + Warm Room Bays (Rooms 01–08)
    for (let floor = 0; floor < 2; floor++) {
      const yBase = floor === 0 ? 1.15 : 3.05;
      const balcony = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 9.8), stoneDeck.material);
      balcony.position.set(2.95, yBase - 0.6, 0);
      balcony.castShadow = true;
      roomsGroup.add(balcony);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 9.8), brassMat);
      rail.position.set(3.35, yBase - 0.35, 0);
      roomsGroup.add(rail);

      for (let i = 0; i < 4; i++) {
        const zOff = -3.4 + i * 2.25;
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 1.45), windowMat);
        win.position.set(2.62, yBase, zOff);
        roomsGroup.add(win);
      }
    }

    // Real Room Photo Floating Preview Tablet
    const roomBillboard = createPhotoBillboard('/mercury1.webp', 2.8, 1.8);
    roomBillboard.position.set(3.2, 5.4, 0);
    roomBillboard.rotation.y = Math.PI / 2;
    roomsGroup.add(roomBillboard);

    tagZone(roomsGroup, 'rooms');
    scene.add(roomsGroup);

    // ── 2. Wonders Swimming Pool (Animated 3D Water) ──
    const poolGroup = new THREE.Group();
    poolGroup.position.set(0, 0, 1);

    const poolRim = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 0.32, 7.6),
      new THREE.MeshStandardMaterial({ color: '#d4c3a3', roughness: 0.45 })
    );
    poolRim.position.y = 0.16;
    poolRim.receiveShadow = true;
    poolGroup.add(poolRim);

    const poolBasin = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.34, 6.8),
      new THREE.MeshStandardMaterial({ color: '#0b4f6c', roughness: 0.25 })
    );
    poolBasin.position.y = 0.17;
    poolGroup.add(poolBasin);

    // Animated Wave Surface
    const waterGeo = new THREE.PlaneGeometry(5.7, 6.7, 24, 24);
    waterGeo.rotateX(-Math.PI / 2);
    const waterBaseY = new Float32Array(waterGeo.attributes.position.count);
    for (let i = 0; i < waterBaseY.length; i++) {
      waterBaseY[i] = waterGeo.attributes.position.getY(i);
    }
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: '#0891b2',
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.25,
      transparent: true,
      opacity: 0.85,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = 0.35;
    poolGroup.add(waterMesh);

    // Mushroom Splash Fountain
    const fountainStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 1.35, 16),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 })
    );
    fountainStem.position.set(0, 0.9, -1.3);
    poolGroup.add(fountainStem);

    const fountainCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: '#e2c275', roughness: 0.3, metalness: 0.3 })
    );
    fountainCap.position.set(0, 1.45, -1.3);
    poolGroup.add(fountainCap);

    // Loungers along pool edge
    for (let l = -1; l <= 1; l += 2) {
      const lounger = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.22, 1.9),
        new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.6 })
      );
      lounger.position.set(-3.9, 0.25, l * 1.5);
      lounger.castShadow = true;
      poolGroup.add(lounger);
    }

    tagZone(poolGroup, 'pool');
    scene.add(poolGroup);

    // ── 3. The Grand Pavilion Dining ──
    const diningGroup = new THREE.Group();
    diningGroup.position.set(6.2, 0, 2.2);

    const diningFloor = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.35, 5.4),
      new THREE.MeshStandardMaterial({ color: '#f8f5f0', roughness: 0.35 })
    );
    diningFloor.position.y = 0.18;
    diningFloor.receiveShadow = true;
    diningGroup.add(diningFloor);

    // Four Corner Pillars
    [
      [-1.9, -2.3],
      [1.9, -2.3],
      [-1.9, 2.3],
      [1.9, 2.3],
    ].forEach(([px, pz]) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.6, 12), brassMat);
      pillar.position.set(px, 1.65, pz);
      pillar.castShadow = true;
      diningGroup.add(pillar);
    });

    const diningRoof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.2, 4), roofMat);
    diningRoof.rotation.y = Math.PI / 4;
    diningRoof.scale.set(0.95, 1, 1.15);
    diningRoof.position.y = 3.5;
    diningRoof.castShadow = true;
    diningGroup.add(diningRoof);

    const diningPhoto = createPhotoBillboard('/dining1.webp', 2.2, 1.4);
    diningPhoto.position.set(0, 4.5, 0);
    diningPhoto.rotation.y = -Math.PI / 4;
    diningGroup.add(diningPhoto);

    tagZone(diningGroup, 'dining');
    scene.add(diningGroup);

    // ── 4. Nakshatra Hall 1 (Indoor Banquet) ──
    const hall1Group = new THREE.Group();
    hall1Group.position.set(6.5, 0, -5.8);

    const hall1Body = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.6, 5.4), wingMat);
    hall1Body.position.y = 1.8;
    hall1Body.castShadow = true;
    hall1Body.receiveShadow = true;
    hall1Group.add(hall1Body);

    const hall1Crown = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.45, 5.7), brassMat);
    hall1Crown.position.y = 3.8;
    hall1Group.add(hall1Crown);

    const hall1Portal = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 0.35), windowMat);
    hall1Portal.position.set(0, 1.2, 2.75);
    hall1Group.add(hall1Portal);

    const hall1Photo = createPhotoBillboard('/indoor1.webp', 2.6, 1.65);
    hall1Photo.position.set(0, 5.1, 0);
    hall1Group.add(hall1Photo);

    tagZone(hall1Group, 'hall1');
    scene.add(hall1Group);

    // ── 5. Nakshatra Hall 2 (Outdoor Lawn & Gazebo + Room 09) ──
    const hall2Group = new THREE.Group();
    hall2Group.position.set(-1.2, 0, -10.2);

    const lawnPad = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.16, 6.2),
      new THREE.MeshStandardMaterial({ color: '#3b6e3c', roughness: 0.85 })
    );
    lawnPad.position.y = 0.08;
    lawnPad.receiveShadow = true;
    hall2Group.add(lawnPad);

    // Stage Pavilion
    const stageDeck = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.45, 2.2),
      new THREE.MeshStandardMaterial({ color: '#f3e7d3', roughness: 0.4 })
    );
    stageDeck.position.set(0, 0.3, -1.6);
    hall2Group.add(stageDeck);

    const stageArch = new THREE.Mesh(
      new THREE.TorusGeometry(1.7, 0.12, 12, 32, Math.PI),
      brassMat
    );
    stageArch.position.set(0, 0.55, -2.2);
    hall2Group.add(stageArch);

    // Celebration String Lights Poles & Fairy Bulbs
    const bulbMeshes = [];
    for (let x = -3.2; x <= 3.2; x += 1.6) {
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 10),
        new THREE.MeshStandardMaterial({
          color: '#fef08a',
          emissive: '#fbbf24',
          emissiveIntensity: 1.4,
        })
      );
      bulb.position.set(x, 2.2 + Math.abs(x) * 0.1, 0.6);
      hall2Group.add(bulb);
      bulbMeshes.push(bulb);
    }

    const hall2Photo = createPhotoBillboard('/outdoor1.webp', 2.8, 1.7);
    hall2Photo.position.set(0, 3.8, -2.4);
    hall2Group.add(hall2Photo);

    tagZone(hall2Group, 'hall2');
    scene.add(hall2Group);

    // ── 6. Palm Trees & Tropical Perimeter ──
    const palmGroups = [];
    const palmCoords = [
      [-11.5, -8], [-11.8, 3], [-10.5, 9.5], [11.5, 8], [12.0, -1], [11.2, -10.5], [-4.5, 11.2], [4.5, 11.2],
    ];
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#2d6a4f', roughness: 0.7 });

    palmCoords.forEach(([px, pz], idx) => {
      const palm = new THREE.Group();
      palm.position.set(px, 0, pz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 3.6, 8), trunkMat);
      trunk.position.y = 1.8;
      trunk.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.08;
      trunk.castShadow = true;
      palm.add(trunk);

      const crown = new THREE.Group();
      crown.position.set(trunk.rotation.z * -1.4, 3.55, 0);
      for (let f = 0; f < 6; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.6, 5), leafMat);
        frond.rotation.z = Math.PI / 2.6;
        frond.rotation.y = (f * Math.PI) / 3;
        frond.position.set(Math.cos((f * Math.PI) / 3) * 0.65, 0, Math.sin((f * Math.PI) / 3) * 0.65);
        crown.add(frond);
      }
      palm.add(crown);
      palm.userData = { crown, phase: idx * 0.9 };
      palmGroups.push(palm);
      scene.add(palm);
    });

    // ── 7. Floating Golden Particles ──
    const pCount = 180;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 34;
      pPos[i * 3 + 1] = 0.6 + Math.random() * 11;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 34;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: '#E7C77E',
      size: 0.18,
      transparent: true,
      opacity: 0.75,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // ── Raycaster Click to Select Zone ──
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // Ignore drags
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveObjects, true);
      if (hits.length > 0 && hits[0].object.userData.zoneId) {
        selectZone(hits[0].object.userData.zoneId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // ── Animation Loop ──
    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const st = sceneStateRef.current;

      controls.autoRotate = st.autoRotate && !st.flyActive;

      // Smooth Day / Night Transition
      const bgTarget = st.isNight ? new THREE.Color('#120d0a') : new THREE.Color('#dcd4c6');
      scene.background.lerp(bgTarget, 0.05);
      scene.fog.color.lerp(bgTarget, 0.05);
      mainLight.intensity += ((st.isNight ? 0.65 : 1.75) - mainLight.intensity) * 0.05;
      ambientLight.intensity += ((st.isNight ? 0.45 : 0.9) - ambientLight.intensity) * 0.05;
      windowMat.emissiveIntensity += ((st.isNight ? 1.15 : 0.15) - windowMat.emissiveIntensity) * 0.05;
      poolGlowLight.intensity += ((st.isNight ? 3.2 : 0.4) - poolGlowLight.intensity) * 0.05;
      pavilionLight.intensity += ((st.isNight ? 2.1 : 0.3) - pavilionLight.intensity) * 0.05;
      hallLight.intensity += ((st.isNight ? 2.4 : 0.3) - hallLight.intensity) * 0.05;
      pMat.opacity += ((st.isNight ? 0.8 : 0.2) - pMat.opacity) * 0.05;

      // Smooth Camera Fly-To
      if (st.flyActive) {
        camera.position.lerp(st.targetCamPos, 0.055);
        controls.target.lerp(st.targetLookAt, 0.075);
        if (camera.position.distanceTo(st.targetCamPos) < 0.15) {
          st.flyActive = false;
        }
      }

      // Animate Pool Waves
      const posAttr = waterGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        posAttr.setY(i, waterBaseY[i] + Math.sin(vx * 1.8 + t * 2.4) * 0.035 + Math.cos(vz * 1.5 + t * 2.0) * 0.035);
      }
      posAttr.needsUpdate = true;

      // Sway Palms & Pulse Fairy Bulbs
      palmGroups.forEach((p) => {
        p.userData.crown.rotation.z = Math.sin(t * 1.1 + p.userData.phase) * 0.045;
      });
      bulbMeshes.forEach((b, idx) => {
        b.material.emissiveIntensity = st.isNight ? 1.0 + Math.sin(t * 3 + idx) * 0.4 : 0.1;
      });

      // Gentle billboard float
      roomBillboard.position.y = 5.4 + Math.sin(t * 1.3) * 0.12;
      diningPhoto.position.y = 4.5 + Math.sin(t * 1.3 + 1) * 0.12;
      hall1Photo.position.y = 5.1 + Math.sin(t * 1.3 + 2) * 0.12;
      hall2Photo.position.y = 3.8 + Math.sin(t * 1.3 + 3) * 0.12;

      particles.rotation.y = t * 0.03;

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="rounded-3xl overflow-hidden shadow-[0_30px_80px_-15px_rgba(26,20,16,0.65)] border border-secondary/35 bg-[#120d0a]">
      {/* Top Landmark Selector Strip */}
      <div className="bg-[#1A1410] border-b border-secondary/25 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {ZONES.map((zone) => {
            const Icon = zone.icon;
            const active = zone.id === activeZoneId;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => selectZone(zone.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  active
                    ? 'bg-secondary text-primary shadow-md shadow-secondary/30'
                    : 'bg-white/5 text-gray-300 hover:bg-white/15 hover:text-white border border-white/10'
                }`}
              >
                <Icon size={13} />
                <span>{zone.label}</span>
              </button>
            );
          })}
        </div>

        {/* Lighting & Orbit Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsNight((n) => !n)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/10 hover:bg-white/20 text-secondary border border-secondary/30 transition-all cursor-pointer"
          >
            {isNight ? <Sun size={13} /> : <Moon size={13} />}
            <span>{isNight ? 'Daylight View' : 'Royal Night'}</span>
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((a) => !a)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-all cursor-pointer"
          >
            {autoRotate ? <Pause size={13} /> : <RotateCw size={13} />}
            <span className="hidden sm:inline">{autoRotate ? 'Pause Spin' : 'Auto Spin'}</span>
          </button>
        </div>
      </div>

      {/* Main 3D WebGL Viewport + Floating Zone Card */}
      <div className="relative h-[460px] sm:h-[540px] lg:h-[580px] w-full">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Controls Helper Pill */}
        <div className="pointer-events-none absolute top-4 left-4 bg-black/55 backdrop-blur-md text-gray-200 text-[10px] sm:text-xs px-3 py-1.5 rounded-full border border-white/15 flex items-center gap-2">
          <Eye size={13} className="text-secondary" />
          <span>Drag to Orbit 360° • Scroll to Zoom • Click any Building</span>
        </div>

        {/* Active Landmark Info + Real Photos Drawer */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeZone.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.35 }}
            className="absolute bottom-4 left-4 right-4 md:left-auto md:right-5 md:w-[390px] bg-[#1A1410]/92 backdrop-blur-xl text-white p-4 sm:p-5 rounded-2xl border border-secondary/40 shadow-2xl"
          >
            <div className="flex gap-4 items-center">
              {/* Real Photo Thumbnail Switcher */}
              <div className="relative w-24 h-24 rounded-xl overflow-hidden border border-secondary/40 shrink-0 group">
                <img
                  src={activeZone.images[photoIdx % activeZone.images.length]}
                  alt={activeZone.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                {activeZone.images.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setPhotoIdx((i) => (i + 1) % activeZone.images.length)}
                    aria-label="Next landmark photo"
                    className="absolute bottom-1 right-1 bg-black/70 text-secondary p-1 rounded-md hover:bg-secondary hover:text-primary transition-colors cursor-pointer"
                  >
                    <Maximize2 size={11} />
                  </button>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <span className="text-[10px] uppercase tracking-widest text-secondary font-bold block truncate">
                  {activeZone.subtitle}
                </span>
                <h3 className="font-heading font-bold text-base sm:text-lg text-white leading-tight truncate">
                  {activeZone.title}
                </h3>
                <p className="text-[11px] text-gray-300 line-clamp-2 leading-relaxed">
                  {activeZone.desc}
                </p>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
              {activeZone.images.length > 1 ? (
                <div className="flex gap-1.5">
                  {activeZone.images.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setPhotoIdx(i)}
                      aria-label={`Photo ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        photoIdx % activeZone.images.length === i ? 'w-5 bg-secondary' : 'w-1.5 bg-white/30'
                      }`}
                    />
                  ))}
                </div>
              ) : (
                <span className="text-[10px] text-gray-400">Live 3D Preview</span>
              )}

              <Link
                to={activeZone.cta.to}
                className="inline-flex items-center gap-1.5 bg-secondary text-primary px-4 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider hover:bg-white transition-colors"
              >
                <span>{activeZone.cta.label}</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
