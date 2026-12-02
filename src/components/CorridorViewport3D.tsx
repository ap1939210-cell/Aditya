import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RotateCw,
  ChevronUp,
  ChevronDown,
  Compass,
  Building2,
} from 'lucide-react';
import { DispatchState, HOSPITALS, HospitalId, HospitalInfo } from '../types/medimo';

interface CorridorViewport3DProps {
  selectedHospitalId: HospitalId;
  onSelectHospital: (id: HospitalId) => void;
  dispatchState: DispatchState;
  dispatchProgress: number; // 0..1
  crashCartUnsealed: boolean;
  isCardiacCritical: boolean;
}

const ORIGIN_POS = new THREE.Vector3(-8.2, 0, 5.4);
const DEFAULT_CAM_POS = new THREE.Vector3(-2.5, 13.5, 17.5);
const DEFAULT_TARGET = new THREE.Vector3(0.5, 0.4, -1.2);

// Pre-allocated math helpers (zero GC inside animation loop)
const _projVec = new THREE.Vector3();
const _curvePoint = new THREE.Vector3();
const _curveTangent = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _offset = new THREE.Vector3();
const _spherical = new THREE.Spherical();
const _dummy = new THREE.Object3D();

function buildRoutePoints(hospital: HospitalInfo): THREE.Vector3[] {
  const dest = new THREE.Vector3(...hospital.position);
  if (hospital.id === 'kailash') {
    return [
      ORIGIN_POS.clone(),
      new THREE.Vector3(-4.5, 0, 3.0),
      new THREE.Vector3(-1.2, 0, -0.8),
      new THREE.Vector3(0.8, 0, -3.5),
      dest,
    ];
  }
  if (hospital.id === 'yatharth') {
    return [
      ORIGIN_POS.clone(),
      new THREE.Vector3(-3.6, 0, 3.8),
      new THREE.Vector3(1.5, 0, 2.2),
      new THREE.Vector3(5.6, 0, 0.5),
      dest,
    ];
  }
  return [
    ORIGIN_POS.clone(),
    new THREE.Vector3(-3.2, 0, 2.4),
    new THREE.Vector3(1.6, 0, -1.4),
    new THREE.Vector3(6.4, 0, -5.6),
    dest,
  ];
}

function createGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070E1E';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 512; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Composite multi-part ALS Type-D Ambulance */
function createAmbulanceModel() {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.3,
    metalness: 0.15,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.35,
    metalness: 0.2,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.35,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.35,
    metalness: 0.2,
    emissive: 0x064e3b,
    emissiveIntensity: 0.3,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.1,
    metalness: 0.2,
    clearcoat: 1,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.85,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.85,
  });

  // Chassis base
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 2.35), tireMat);
  chassis.position.set(0, 0.28, 0);
  chassis.castShadow = true;
  group.add(chassis);

  // Rear ALS medical module
  const rearBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.82, 1.5), bodyMat);
  rearBox.position.set(0, 0.78, -0.36);
  rearBox.castShadow = true;
  rearBox.receiveShadow = true;
  group.add(rearBox);

  // Emergency stripe wrap
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 1.52), stripeMat);
  stripe.position.set(0, 0.68, -0.36);
  group.add(stripe);

  // Emerald Star of Life / ALS roof band
  const roofPod = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.9), emeraldMat);
  roofPod.position.set(0, 1.24, -0.4);
  group.add(roofPod);

  // Front Cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.66, 0.78), bodyMat);
  cab.position.set(0, 0.68, 0.74);
  cab.castShadow = true;
  group.add(cab);

  // Sloped windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.34, 0.12), glassMat);
  windshield.position.set(0, 0.82, 1.1);
  windshield.rotation.x = -0.34;
  group.add(windshield);

  // 4 Wheels + Metallic Rims (y = 0.22 bottom flush with ground)
  const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.17, 12);
  rimGeo.rotateZ(Math.PI / 2);

  const wheelOffsets: [number, number, number][] = [
    [-0.56, 0.22, 0.72],
    [0.56, 0.22, 0.72],
    [-0.56, 0.22, -0.74],
    [0.56, 0.22, -0.74],
  ];
  wheelOffsets.forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.set(wx, wy, wz);
    group.add(tire, rim);
  });

  // Roof Flashing Beacons (Red Left, Blue Right)
  const redBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff2e2e,
    emissive: 0xff1e1e,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const blueBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const redBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.2), redBeaconMat);
  redBeacon.position.set(-0.24, 1.24, 0.56);
  const blueBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.2), blueBeaconMat);
  blueBeacon.position.set(0.24, 1.24, 0.56);
  group.add(redBeacon, blueBeacon);

  const sirenLight = new THREE.PointLight(0xef4444, 0, 7, 2);
  sirenLight.position.set(0, 1.65, 0.56);
  group.add(sirenLight);

  return { group, redBeaconMat, blueBeaconMat, sirenLight };
}

/** Composite Multi-Part Partner Hospital Campus */
function createHospitalCampus(colorHex: number) {
  const group = new THREE.Group();

  const mainMat = new THREE.MeshStandardMaterial({
    color: 0x162442,
    roughness: 0.5,
    metalness: 0.25,
  });
  const glassFacadeMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    roughness: 0.18,
    metalness: 0.7,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.5,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });

  // Base podium
  const podium = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.5, 2.2), canopyMat);
  podium.position.set(0, 0.25, 0);
  podium.castShadow = true;
  podium.receiveShadow = true;
  group.add(podium);

  // Main Tower
  const tower = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.3, 1.5), mainMat);
  tower.position.set(-0.2, 1.4, -0.1);
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  // Glass Atrium Wing
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 1.3), glassFacadeMat);
  wing.position.set(0.85, 0.95, 0.15);
  wing.castShadow = true;
  group.add(wing);

  // Emergency Bay Canopy
  const erBay = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.8), accentMat);
  erBay.position.set(0.1, 0.65, 0.95);
  group.add(erBay);

  // Rooftop Helipad Pad
  const helipad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.62, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  helipad.position.set(-0.2, 2.58, -0.1);
  group.add(helipad);

  // Glowing Medical Cross on Front Facade
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.54, 0.08), accentMat);
  crossV.position.set(-0.2, 1.95, 0.68);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.08), accentMat);
  crossH.position.set(-0.2, 1.95, 0.68);
  group.add(crossV, crossH);

  // Selection Ring on ground
  const ringMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.65, 1.92, 40), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  return { group, ring, ringMat, accentMat };
}

export const CorridorViewport3D: React.FC<CorridorViewport3DProps> = ({
  selectedHospitalId,
  onSelectHospital,
  dispatchState,
  dispatchProgress,
  crashCartUnsealed,
  isCardiacCritical,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Refs synced from React props into Three.js animation loop without re-mounting WebGL
  const selectedHospitalRef = useRef<HospitalId>(selectedHospitalId);
  const dispatchStateRef = useRef<DispatchState>(dispatchState);
  const dispatchProgressRef = useRef<number>(dispatchProgress);
  const crashCartRef = useRef<boolean>(crashCartUnsealed);

  // Camera action refs
  const cameraCommandRef = useRef<{
    zoomDelta: number;
    azimuthDelta: number;
    polarDelta: number;
    reset: boolean;
  }>({ zoomDelta: 0, azimuthDelta: 0, polarDelta: 0, reset: false });

  // Projected 2D screen label coordinates
  const [labels, setLabels] = useState<{
    origin: { x: number; y: number; visible: boolean };
    ambulance: { x: number; y: number; visible: boolean };
    kailash: { x: number; y: number; visible: boolean };
    yatharth: { x: number; y: number; visible: boolean };
    sharda: { x: number; y: number; visible: boolean };
  }>({
    origin: { x: 0, y: 0, visible: false },
    ambulance: { x: 0, y: 0, visible: false },
    kailash: { x: 0, y: 0, visible: false },
    yatharth: { x: 0, y: 0, visible: false },
    sharda: { x: 0, y: 0, visible: false },
  });

  const [webglLost, setWebglLost] = useState(false);

  useEffect(() => {
    selectedHospitalRef.current = selectedHospitalId;
  }, [selectedHospitalId]);

  useEffect(() => {
    dispatchStateRef.current = dispatchState;
  }, [dispatchState]);

  useEffect(() => {
    dispatchProgressRef.current = dispatchProgress;
  }, [dispatchProgress]);

  useEffect(() => {
    crashCartRef.current = crashCartUnsealed;
  }, [crashCartUnsealed]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect Software WebGL (SwiftShader / llvmpipe / WARP) per Three.js skill
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060b18);
    scene.fog = new THREE.FogExp2(0x060b18, 0.017);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 150);
    camera.position.copy(DEFAULT_CAM_POS);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const handleContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Studio Environment Reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x60a5fa, 0x0b1222, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.5);
    keyLight.position.set(14, 22, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 60;
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-14, 10, -14);
    scene.add(rimLight);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 10;
    controls.maxDistance = 36;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.update();

    // Ground Terrain Grid
    const gridTex = createGridTexture();
    gridTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const groundGeo = new THREE.PlaneGeometry(90, 90);
    const groundMat = new THREE.MeshStandardMaterial({
      map: gridTex,
      roughness: 0.9,
      metalness: 0.1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Greater Noida & Yamuna Expressway Ribbon
    const expresswayCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-22, 0.04, 14),
      new THREE.Vector3(-9, 0.04, 6.2),
      new THREE.Vector3(0, 0.04, 0.4),
      new THREE.Vector3(9, 0.04, -5.2),
      new THREE.Vector3(22, 0.04, -13),
    ]);
    const roadGeo = new THREE.TubeGeometry(expresswayCurve, 64, 1.15, 8, false);
    roadGeo.scale(1, 0.06, 1);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x111a2e,
      roughness: 0.7,
      metalness: 0.2,
    });
    const expressway = new THREE.Mesh(roadGeo, roadMat);
    expressway.receiveShadow = true;
    scene.add(expressway);

    // Secondary Sector Arterial Road (connecting Alpha-1 -> Omega-1 / Yatharth)
    const arterialCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-12, 0.03, 2.5),
      new THREE.Vector3(-1.5, 0.03, 1.5),
      new THREE.Vector3(10, 0.03, -0.5),
      new THREE.Vector3(18, 0.03, -2),
    ]);
    const arterialGeo = new THREE.TubeGeometry(arterialCurve, 40, 0.65, 6, false);
    arterialGeo.scale(1, 0.06, 1);
    const arterial = new THREE.Mesh(arterialGeo, roadMat);
    scene.add(arterial);

    // Instanced Greater Noida City & Sector Blocks (for spatial scale without clutter)
    const blockCoords: [number, number, number, number, number][] = [
      [-11, 2, 1.8, 1.4, 1.6],
      [-6.5, 8.8, 1.5, 1.1, 1.5],
      [-4.2, -5.5, 1.6, 1.8, 1.4],
      [-1.5, 6.5, 2.0, 1.2, 1.5],
      [4.2, 5.2, 1.6, 1.5, 1.8],
      [6.2, -5.8, 1.8, 1.7, 1.5],
      [-12.5, -4.5, 2.1, 2.2, 1.8],
      [13.5, 4.5, 1.9, 1.6, 1.7],
      [0.2, -9.5, 2.2, 1.9, 1.6],
      [14.5, -5.5, 1.6, 1.3, 1.6],
      [-7.0, -9.2, 1.7, 1.4, 1.7],
      [3.8, 8.8, 1.5, 1.1, 1.5],
    ];
    const blockGeo = new THREE.BoxGeometry(1, 1, 1);
    const blockMat = new THREE.MeshStandardMaterial({
      color: 0x0f1b33,
      roughness: 0.65,
      metalness: 0.3,
    });
    const cityBlocks = new THREE.InstancedMesh(blockGeo, blockMat, blockCoords.length);
    cityBlocks.castShadow = !isSoftwareGl;
    cityBlocks.receiveShadow = true;
    blockCoords.forEach(([bx, bz, sx, sy, sz], idx) => {
      _dummy.position.set(bx, sy / 2, bz);
      _dummy.scale.set(sx, sy, sz);
      _dummy.updateMatrix();
      cityBlocks.setMatrixAt(idx, _dummy.matrix);
    });
    cityBlocks.instanceMatrix.needsUpdate = true;
    cityBlocks.computeBoundingSphere();
    scene.add(cityBlocks);

    // Origin Landmark: Alpha-1 RWA / Crash Point
    const originGroup = new THREE.Group();
    originGroup.position.copy(ORIGIN_POS);
    const rwaBldg1 = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.3, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 })
    );
    rwaBldg1.position.set(-0.6, 0.65, -0.5);
    rwaBldg1.castShadow = true;
    const originRingMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const originRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.22, 32), originRingMat);
    originRing.rotation.x = -Math.PI / 2;
    originRing.position.y = 0.04;
    const originPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.22, 1.1, 16),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 0.9,
      })
    );
    originPillar.position.y = 0.55;
    originGroup.add(rwaBldg1, originRing, originPillar);
    scene.add(originGroup);

    // 3 Partner Hospital Campuses
    const kailashCampus = createHospitalCampus(0x10b981);
    kailashCampus.group.position.set(...HOSPITALS.kailash.position);
    scene.add(kailashCampus.group);

    const yatharthCampus = createHospitalCampus(0x38bdf8);
    yatharthCampus.group.position.set(...HOSPITALS.yatharth.position);
    scene.add(yatharthCampus.group);

    const shardaCampus = createHospitalCampus(0xa78bfa);
    shardaCampus.group.position.set(...HOSPITALS.sharda.position);
    scene.add(shardaCampus.group);

    const campuses: Record<HospitalId, ReturnType<typeof createHospitalCampus>> = {
      kailash: kailashCampus,
      yatharth: yatharthCampus,
      sharda: shardaCampus,
    };

    // Active Route Tube & Animated Route Pulses
    let activeHospitalKey: HospitalId = selectedHospitalRef.current;
    let routeCurve = new THREE.CatmullRomCurve3(buildRoutePoints(HOSPITALS[activeHospitalKey]));
    const routeMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    let routeMesh = new THREE.Mesh(
      new THREE.TubeGeometry(routeCurve, 56, 0.14, 8, false),
      routeMat
    );
    routeMesh.position.y = 0.08;
    scene.add(routeMesh);

    const rebuildRoute = (hId: HospitalId) => {
      scene.remove(routeMesh);
      routeMesh.geometry.dispose();
      routeCurve = new THREE.CatmullRomCurve3(buildRoutePoints(HOSPITALS[hId]));
      routeMesh = new THREE.Mesh(
        new THREE.TubeGeometry(routeCurve, 56, 0.14, 8, false),
        routeMat
      );
      routeMesh.position.y = 0.08;
      scene.add(routeMesh);
    };

    // Route flow beacons (8 spheres traveling along curve)
    const PULSE_COUNT = 8;
    const pulseGeo = new THREE.SphereGeometry(0.18, 12, 12);
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    const pulseInstanced = new THREE.InstancedMesh(pulseGeo, pulseMat, PULSE_COUNT);
    pulseInstanced.frustumCulled = false;
    scene.add(pulseInstanced);

    // ALS Type-D Ambulance Unit
    const ambulance = createAmbulanceModel();
    ambulance.group.position.copy(ORIGIN_POS);
    scene.add(ambulance.group);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // ResizeObserver for crisp responsive viewport
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Smooth camera state
    let targetZoomScale = 1;
    let targetAzimuthDelta = 0;
    let targetPolarDelta = 0;

    const onControlStart = () => {
      targetZoomScale = 1;
      targetAzimuthDelta = 0;
      targetPolarDelta = 0;
    };
    controls.addEventListener('start', onControlStart);

    // Animation loop with software WebGL pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let lastLabelSync = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const projectToScreen = (worldPos: THREE.Vector3, yOffset: number) => {
      _projVec.copy(worldPos);
      _projVec.y += yOffset;
      _projVec.project(camera);
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 420;
      const visible = _projVec.z < 1 && _projVec.z > -1;
      return {
        x: ((_projVec.x + 1) / 2) * w,
        y: ((-_projVec.y + 1) / 2) * h,
        visible,
      };
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Check if selected hospital changed
      if (selectedHospitalRef.current !== activeHospitalKey) {
        activeHospitalKey = selectedHospitalRef.current;
        rebuildRoute(activeHospitalKey);
      }

      // Apply camera UI button commands smoothly
      const cmd = cameraCommandRef.current;
      if (cmd.reset) {
        camera.position.lerp(DEFAULT_CAM_POS, 1 - Math.exp(-8 * dt));
        controls.target.lerp(DEFAULT_TARGET, 1 - Math.exp(-8 * dt));
        if (camera.position.distanceTo(DEFAULT_CAM_POS) < 0.08) {
          camera.position.copy(DEFAULT_CAM_POS);
          controls.target.copy(DEFAULT_TARGET);
          cmd.reset = false;
        }
      } else {
        if (cmd.zoomDelta !== 0) {
          targetZoomScale *= cmd.zoomDelta > 0 ? 0.82 : 1.22;
          cmd.zoomDelta = 0;
        }
        if (cmd.azimuthDelta !== 0) {
          targetAzimuthDelta += cmd.azimuthDelta;
          cmd.azimuthDelta = 0;
        }
        if (cmd.polarDelta !== 0) {
          targetPolarDelta += cmd.polarDelta;
          cmd.polarDelta = 0;
        }

        if (
          Math.abs(targetZoomScale - 1) > 0.002 ||
          Math.abs(targetAzimuthDelta) > 0.002 ||
          Math.abs(targetPolarDelta) > 0.002
        ) {
          _offset.copy(camera.position).sub(controls.target);
          _spherical.setFromVector3(_offset);

          const nextRadius = THREE.MathUtils.clamp(
            THREE.MathUtils.damp(_spherical.radius, _spherical.radius * targetZoomScale, 9, dt),
            controls.minDistance,
            controls.maxDistance
          );
          targetZoomScale = THREE.MathUtils.damp(targetZoomScale, 1, 9, dt);

          const azStep = targetAzimuthDelta * (1 - Math.exp(-10 * dt));
          _spherical.theta += azStep;
          targetAzimuthDelta -= azStep;

          const polStep = targetPolarDelta * (1 - Math.exp(-10 * dt));
          _spherical.phi = THREE.MathUtils.clamp(
            _spherical.phi + polStep,
            controls.minPolarAngle,
            controls.maxPolarAngle
          );
          targetPolarDelta -= polStep;

          _spherical.radius = nextRadius;
          _offset.setFromSpherical(_spherical);
          camera.position.copy(controls.target).add(_offset);
        }
      }

      controls.update();

      // Route color & ambulance motion
      const state = dispatchStateRef.current;
      const isActive = state === 'dispatched' || state === 'arrived' || state === 'countdown';
      const targetColor =
        state === 'dispatched' || state === 'countdown'
          ? 0xef4444
          : crashCartRef.current
            ? 0x38bdf8
            : 0x10b981;
      routeMat.color.setHex(targetColor);
      routeMat.emissive.setHex(targetColor);

      // Move Ambulance along curve based on dispatchProgress (0..1)
      const t = THREE.MathUtils.clamp(dispatchProgressRef.current, 0.02, 0.98);
      routeCurve.getPointAt(t, _curvePoint);
      routeCurve.getTangentAt(t, _curveTangent);
      ambulance.group.position.copy(_curvePoint);
      _lookTarget.copy(_curvePoint).add(_curveTangent);
      ambulance.group.lookAt(_lookTarget);

      // Flashing emergency beacons
      if (isActive) {
        const flash = Math.sin(elapsed * 16) > 0;
        ambulance.redBeaconMat.emissiveIntensity = flash ? 3.2 : 0.3;
        ambulance.blueBeaconMat.emissiveIntensity = flash ? 0.3 : 3.2;
        ambulance.sirenLight.color.setHex(flash ? 0xef4444 : 0x38bdf8);
        ambulance.sirenLight.intensity = 3.5;
      } else {
        ambulance.redBeaconMat.emissiveIntensity = 0.7;
        ambulance.blueBeaconMat.emissiveIntensity = 0.7;
        ambulance.sirenLight.intensity = 0;
      }

      // Animate origin beacon ring & selected hospital ring
      const pulseScale = 1 + Math.sin(elapsed * 4) * 0.14;
      originRing.scale.set(pulseScale, pulseScale, 1);

      (Object.keys(campuses) as HospitalId[]).forEach((hKey) => {
        const c = campuses[hKey];
        const selected = hKey === activeHospitalKey;
        c.ringMat.opacity = selected ? 0.9 : 0.25;
        const s = selected ? 1 + Math.sin(elapsed * 3.2) * 0.1 : 0.9;
        c.ring.scale.set(s, s, 1);
      });

      // Flowing route pulses
      for (let i = 0; i < PULSE_COUNT; i++) {
        const pt = (elapsed * (isActive ? 0.28 : 0.12) + i / PULSE_COUNT) % 1;
        routeCurve.getPointAt(pt, _curvePoint);
        _dummy.position.set(_curvePoint.x, 0.22, _curvePoint.z);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        pulseInstanced.setMatrixAt(i, _dummy.matrix);
      }
      pulseInstanced.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      // Sync DOM overlay labels at ~20fps so React doesn't churn every frame
      if (elapsed - lastLabelSync > 0.05) {
        lastLabelSync = elapsed;
        setLabels({
          origin: projectToScreen(ORIGIN_POS, 1.5),
          ambulance: projectToScreen(ambulance.group.position, 1.85),
          kailash: projectToScreen(kailashCampus.group.position, 2.95),
          yatharth: projectToScreen(yatharthCampus.group.position, 2.95),
          sharda: projectToScreen(shardaCampus.group.position, 2.95),
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      gridTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const selectedHospital = HOSPITALS[selectedHospitalId];

  // Dynamic distance & ETA calculation
  const remainingFraction = Math.max(0, 1 - dispatchProgress);
  const liveDistanceKm = (selectedHospital.distanceKm * remainingFraction).toFixed(1);
  const liveEtaMins = Math.max(1, Math.ceil(selectedHospital.etaMins * remainingFraction));

  let hudDistanceText = `📍 Corridor Distance: ${selectedHospital.distanceKm.toFixed(1)} km • ETA: ${selectedHospital.etaMins} Mins`;
  if (dispatchState === 'dispatched') {
    hudDistanceText = `🚨 ALS En Route: ${liveDistanceKm} km • ETA: ${liveEtaMins} Min${liveEtaMins > 1 ? 's' : ''}`;
  } else if (dispatchState === 'arrived') {
    hudDistanceText = `✅ Stabilization & ${selectedHospital.shortName} ICU Handover Active`;
  } else if (dispatchState === 'countdown') {
    hudDistanceText = `⚠️ High-G Alert · Corridor Distance: ${selectedHospital.distanceKm.toFixed(1)} km • ETA: ${selectedHospital.etaMins} Mins`;
  }

  let statusChipText = 'PILOT CORRIDOR ACTIVE';
  let statusChipStyle = 'border-slate-700 bg-slate-800 text-slate-200';
  if (dispatchState === 'dispatched') {
    statusChipText = '🚨 ALS EN ROUTE — ICU BED PREP ACTIVE';
    statusChipStyle = 'border-rose-400/60 bg-rose-600 text-white';
  } else if (dispatchState === 'arrived') {
    statusChipText = '✅ ICU HANDOVER COMPLETE';
    statusChipStyle = 'border-emerald-400/60 bg-emerald-600 text-white';
  } else if (isCardiacCritical) {
    statusChipText = '⚠️ CARDIAC ICU PRE-ALERT ACTIVE';
    statusChipStyle = 'border-amber-400/60 bg-amber-600 text-slate-950';
  } else if (crashCartUnsealed) {
    statusChipText = '💊 CRASH-CART PHARMACY ACTIVE';
    statusChipStyle = 'border-emerald-400/60 bg-emerald-600 text-white';
  }

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0A1122]/95 p-4 shadow-xl">
      {/* Corridor Header */}
      <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-[11px] font-bold tracking-wide text-sky-400">
            GREATER NOIDA &amp; YAMUNA EXPRESSWAY CORRIDOR
          </div>
          <h2 className="font-display text-lg font-bold text-white">
            ALS Mobile Hospital &amp; 3D Hospital Triage Hub
          </h2>
        </div>

        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold whitespace-nowrap shrink-0 ${statusChipStyle}`}
        >
          {statusChipText}
        </span>
      </div>

      {/* Target Partner Hospital Selector Toggle */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <Building2 className="h-3.5 w-3.5 text-sky-400" />
          <span>Target Partner ICU:</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Target Hospital Selector">
          {(Object.keys(HOSPITALS) as HospitalId[]).map((hId) => {
            const h = HOSPITALS[hId];
            const active = hId === selectedHospitalId;
            return (
              <button
                key={hId}
                type="button"
                onClick={() => onSelectHospital(hId)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span>{h.name}</span>
                <span className="font-mono text-[11px] tabular-nums text-emerald-400">
                  ({h.vacantIcuBeds} ICU)
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3D Corridor Viewport */}
      <div className="relative mt-3 h-[370px] w-full overflow-hidden rounded-2xl border border-sky-500/25 bg-[#060B18] sm:h-[420px]">
        {/* Isolated WebGL Mount Container */}
        <div ref={mountRef} className="h-full w-full" aria-label="Interactive 3D Greater Noida Corridor Map" />

        {webglLost && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#060B18]/95 p-6 text-center">
            <p className="text-sm text-slate-300">
              3D Corridor Viewport paused. Restore hardware acceleration or click Reset Simulation.
            </p>
          </div>
        )}

        {/* Live Floating Telemetry HUD (Solid translucent without backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute left-3 right-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="rounded-xl border border-amber-400/35 bg-[#091224]/92 px-3 py-1.5 font-mono text-xs font-bold tabular-nums text-amber-300 shadow-lg">
            {hudDistanceText}
          </div>
          <div className="rounded-xl border border-emerald-400/35 bg-[#091224]/92 px-3 py-1.5 text-xs font-bold text-emerald-300 shadow-lg">
            🏥 Partner ICU ({selectedHospital.shortName}): {selectedHospital.vacantIcuBeds} Vacant
          </div>
        </div>

        {/* Projected 3D Landmark DOM Labels */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {labels.origin.visible && (
            <div
              style={{ transform: `translate(${labels.origin.x}px, ${labels.origin.y}px) translate(-50%, -100%)` }}
              className="absolute left-0 top-0 whitespace-nowrap rounded-lg border border-rose-500/60 bg-[#091224]/92 px-2 py-1 text-[11px] font-bold text-rose-200 shadow-md"
            >
              📍 Alpha-1 RWA / Crash Point
            </div>
          )}

          {labels.ambulance.visible && (
            <div
              style={{ transform: `translate(${labels.ambulance.x}px, ${labels.ambulance.y}px) translate(-50%, -100%)` }}
              className={`absolute left-0 top-0 whitespace-nowrap rounded-lg border px-2 py-1 text-[11px] font-bold shadow-md ${
                dispatchState === 'dispatched'
                  ? 'border-rose-400 bg-rose-600/95 text-white'
                  : 'border-sky-400/60 bg-[#091224]/92 text-sky-200'
              }`}
            >
              🚑 ALS Type-D Unit
            </div>
          )}

          {labels.kailash.visible && (
            <div
              style={{ transform: `translate(${labels.kailash.x}px, ${labels.kailash.y}px) translate(-50%, -100%)` }}
              className={`absolute left-0 top-0 whitespace-nowrap rounded-lg border px-2 py-1 text-[11px] font-bold shadow-md ${
                selectedHospitalId === 'kailash'
                  ? 'border-emerald-400 bg-[#091224]/95 text-emerald-300'
                  : 'border-slate-700 bg-[#091224]/85 text-slate-300'
              }`}
            >
              🏥 Kailash ICU ({HOSPITALS.kailash.vacantIcuBeds} Vacant)
            </div>
          )}

          {labels.yatharth.visible && (
            <div
              style={{ transform: `translate(${labels.yatharth.x}px, ${labels.yatharth.y}px) translate(-50%, -100%)` }}
              className={`absolute left-0 top-0 whitespace-nowrap rounded-lg border px-2 py-1 text-[11px] font-bold shadow-md ${
                selectedHospitalId === 'yatharth'
                  ? 'border-emerald-400 bg-[#091224]/95 text-emerald-300'
                  : 'border-slate-700 bg-[#091224]/85 text-slate-300'
              }`}
            >
              🏥 Yatharth ICU ({HOSPITALS.yatharth.vacantIcuBeds} Vacant)
            </div>
          )}

          {labels.sharda.visible && (
            <div
              style={{ transform: `translate(${labels.sharda.x}px, ${labels.sharda.y}px) translate(-50%, -100%)` }}
              className={`absolute left-0 top-0 whitespace-nowrap rounded-lg border px-2 py-1 text-[11px] font-bold shadow-md ${
                selectedHospitalId === 'sharda'
                  ? 'border-emerald-400 bg-[#091224]/95 text-emerald-300'
                  : 'border-slate-700 bg-[#091224]/85 text-slate-300'
              }`}
            >
              🏥 Sharda ICU ({HOSPITALS.sharda.vacantIcuBeds} Vacant)
            </div>
          )}
        </div>

        {/* Bottom Camera Controls Toolbar */}
        <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-none hidden items-center gap-1.5 rounded-lg border border-slate-800 bg-[#091224]/90 px-2.5 py-1 text-[11px] text-slate-400 sm:inline-flex">
            <Compass className="h-3.5 w-3.5 text-sky-400" />
            <span>Drag to Orbit · Scroll to Zoom</span>
          </div>

          <div className="ml-auto flex items-center gap-1 rounded-xl border border-slate-700/80 bg-[#091224]/92 p-1 shadow-lg">
            <button
              type="button"
              onClick={() => {
                cameraCommandRef.current.zoomDelta = 1;
              }}
              className="rounded-lg p-1.5 text-slate-200 hover:bg-slate-800 cursor-pointer"
              title="Zoom In"
              aria-label="Zoom In"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                cameraCommandRef.current.zoomDelta = -1;
              }}
              className="rounded-lg p-1.5 text-slate-200 hover:bg-slate-800 cursor-pointer"
              title="Zoom Out"
              aria-label="Zoom Out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <div className="mx-0.5 h-4 w-px bg-slate-700" />
            <button
              type="button"
              onClick={() => {
                cameraCommandRef.current.azimuthDelta = -0.25;
              }}
              className="rounded-lg p-1.5 text-slate-200 hover:bg-slate-800 cursor-pointer"
              title="Rotate Left"
              aria-label="Rotate Left"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                cameraCommandRef.current.azimuthDelta = 0.25;
              }}
              className="rounded-lg p-1.5 text-slate-200 hover:bg-slate-800 cursor-pointer"
              title="Rotate Right"
              aria-label="Rotate Right"
            >
              <RotateCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                cameraCommandRef.current.polarDelta = -0.15;
              }}
              className="rounded-lg p-1.5 text-slate-200 hover:bg-slate-800 cursor-pointer"
              title="Tilt Up"
              aria-label="Tilt Up"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                cameraCommandRef.current.polarDelta = 0.15;
              }}
              className="rounded-lg p-1.5 text-slate-200 hover:bg-slate-800 cursor-pointer"
              title="Tilt Down"
              aria-label="Tilt Down"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
            <div className="mx-0.5 h-4 w-px bg-slate-700" />
            <button
              type="button"
              onClick={() => {
                cameraCommandRef.current.reset = true;
              }}
              className="rounded-lg bg-sky-500/20 px-2.5 py-1 text-[11px] font-bold text-sky-300 hover:bg-sky-500/30 cursor-pointer"
            >
              Reset View
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
