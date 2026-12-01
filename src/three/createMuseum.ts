import * as THREE from 'three';
import {
  AlbumPhoto,
  LightingMode,
  MuseumConfig,
  ParticleEffect,
  PlaceableItemType,
  PlacedItem,
  RoomDescriptor,
  RoomTheme,
} from '../types/museum';
import {
  createAlponaFloorTexture,
  createAlponaRugTexture,
  createBengaliCeremonialTexture,
  createEntranceSignTexture,
  createFloorTexture,
  createFrameShadowTexture,
  createLazyPhotoTexture,
  createNeonTextTexture,
  createPlaqueTexture,
  createRugTexture,
  createWallTexture,
  createWoodTexture,
  drawAnniversaryCounterCanvas,
  drawProposalBoardCanvas,
} from '../utils/proceduralArt';

export interface ExhibitWaypoint {
  id: string;
  label: string;
  roomId: string;
  photo: AlbumPhoto;
  walkPos: THREE.Vector3;
  lookTarget: THREE.Vector3;
  cameraPos: THREE.Vector3;
}

export interface MuseumWorld {
  group: THREE.Group;
  rooms: RoomDescriptor[];
  floorHitMeshes: THREE.Mesh[];
  wallHitMeshes: THREE.Mesh[];
  cameraColliderMeshes: THREE.Mesh[];
  proposalHitMesh: THREE.Mesh;
  exhibitHitMeshes: THREE.Mesh[];
  interactiveMeshes: THREE.Mesh[];
  placedItemHitMeshes: THREE.Mesh[];
  goldenDoorHitMesh: THREE.Mesh;
  goldenDoorPos: THREE.Vector3;
  waypoints: ExhibitWaypoint[];
  proposalCouplePos: THREE.Vector3;
  proposalWallCenter: THREE.Vector3;
  clampWalkPosition: (pos: THREE.Vector3) => void;
  computeWalkPath: (fromPos: THREE.Vector3, toPos: THREE.Vector3) => THREE.Vector3[];
  getRoomAtPosition: (x: number, z: number) => RoomDescriptor | null;
  ensureRoomTexturesLoaded: (roomId: string) => void;
  updateProposalBoard: (params: {
    question: string;
    acceptedMessage: string;
    proposerName: string;
    accepted: boolean;
    noClicks: number;
  }) => void;
  updateAnniversaryBoard: (
    anniversaryDate: string,
    coupleLabel: string,
    labels: {
      daysTogether: string;
      nextCountdown: string;
      happyToday: string;
    },
  ) => void;
  updateSecretRoomPlaque: (
    recipientName: string,
    favoriteSuffix: string,
    roomTitle: string,
  ) => void;
  setSecretUnlocked: (unlocked: boolean) => void;
  updateFrameProximity: (
    couplePos: THREE.Vector3,
    elapsed: number,
    dt: number,
  ) => { nearestPhotoId: string | null; dist: number; intensity: number };
  syncPlacedItems: (items: PlacedItem[]) => void;
  updatePlacedItemTransform: (
    itemId: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
  ) => void;
  setSelectedPlacedItem: (itemId: string | null) => void;
  setLightingMode: (
    mode: LightingMode,
    scene: THREE.Scene,
    hemi: THREE.HemisphereLight,
    key: THREE.DirectionalLight,
    rim: THREE.DirectionalLight,
    ambient?: THREE.AmbientLight,
    pointLights?: THREE.PointLight[],
  ) => void;
  updateParticles: (
    dt: number,
    elapsed: number,
    effect: ParticleEffect,
    focusPos: THREE.Vector3,
    showHearts: boolean,
    heartIntensity: number,
    danceMode?: boolean,
    showConfetti?: boolean,
  ) => void;
  setDoorOpenProgress: (open01: number) => void;
  dispose: () => void;
}

interface HeartParticle {
  mesh: THREE.Mesh;
  offsetX: number;
  offsetZ: number;
  y: number;
  speedY: number;
  swayFreq: number;
  swayAmp: number;
  rotSpeed: number;
  phase: number;
}

interface AtmoParticle {
  mesh: THREE.Mesh;
  offsetX: number;
  offsetZ: number;
  y: number;
  speedY: number;
  swayFreq: number;
  swayAmp: number;
  phase: number;
}

interface FramedPhotoEntry {
  id: string;
  roomId: string;
  worldPos: THREE.Vector3;
  lightPos: THREE.Vector3;
  glowMat: THREE.MeshBasicMaterial;
}

interface StarCeilingSystem {
  starPoints: THREE.Points;
  starBaseColors: Float32Array;
  starPhases: Float32Array;
  starCount: number;
  lanternMesh: THREE.InstancedMesh;
  lanternCount: number;
  lanternX: Float32Array;
  lanternY: Float32Array;
  lanternZ: Float32Array;
  lanternSpeed: Float32Array;
  lanternPhase: Float32Array;
  cx: number;
  cz: number;
  halfW: number;
  halfD: number;
  shooters: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    timer: number;
    cooldown: number;
    active: boolean;
    progress: number;
    startX: number;
    startZ: number;
    dirX: number;
    dirZ: number;
  }>;
}

const _dummyObj = new THREE.Object3D();
const _proxOut = { nearestPhotoId: null as string | null, dist: 999, intensity: 0 };

function createStarSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.35, 'rgba(255, 248, 224, 0.85)');
  grad.addColorStop(1, 'rgba(255, 248, 224, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawSecretRoomMessageCanvas(
  canvas: HTMLCanvasElement,
  recipientName: string,
  favoriteSuffix: string,
  roomTitle: string,
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#2B1124');
  bg.addColorStop(0.5, '#3F1733');
  bg.addColorStop(1, '#220C1C');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#E8BE6E';
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.strokeStyle = 'rgba(244, 164, 198, 0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(38, 38, w - 76, h - 76);

  ctx.fillStyle = '#F7C97E';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(roomTitle.toUpperCase(), w / 2, 128);

  const message = `${recipientName}, ${favoriteSuffix}`;
  ctx.fillStyle = '#FFF5F8';
  ctx.font = '600 62px "Cormorant Garamond", Georgia, serif';
  const words = message.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > w - 160 && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const lineHeight = 76;
  const startY = h / 2 - ((lines.length - 1) * lineHeight) / 2 + 24;
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, w / 2, startY + idx * lineHeight);
  });

  ctx.fillStyle = '#F472B6';
  ctx.font = '600 36px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('♥  ♥  ♥', w / 2, h - 92);
}

const WALL_H = 4.2;

const THEME_PALETTES: Record<
  RoomTheme,
  {
    floorHex: string;
    floorSeam: string;
    wallHex: string;
    wallAccent?: string;
    ceilingHex: number;
    beamHex: number;
    floorRoughness: number;
  }
> = {
  classic: {
    floorHex: '#F3EEE6',
    floorSeam: 'rgba(196, 186, 172, 0.24)',
    wallHex: '#FAF7F2',
    wallAccent: '#F5EFE6',
    ceilingHex: 0xf4efe6,
    beamHex: 0xdec89c,
    floorRoughness: 0.44,
  },
  garden: {
    floorHex: '#E5EDE0',
    floorSeam: 'rgba(130, 155, 120, 0.22)',
    wallHex: '#F3F7EF',
    wallAccent: '#E3EFE0',
    ceilingHex: 0xe6efe1,
    beamHex: 0x8ea885,
    floorRoughness: 0.48,
  },
  starry: {
    floorHex: '#25293D',
    floorSeam: 'rgba(130, 145, 205, 0.2)',
    wallHex: '#191D32',
    wallAccent: '#0E1122',
    ceilingHex: 0x0d1021,
    beamHex: 0x242b4d,
    floorRoughness: 0.28,
  },
  beach: {
    floorHex: '#F5E8D4',
    floorSeam: 'rgba(198, 168, 126, 0.22)',
    wallHex: '#FDF1E7',
    wallAccent: '#FAD9C8',
    ceilingHex: 0xf6ebde,
    beamHex: 0xc9ae8c,
    floorRoughness: 0.48,
  },
  candlelight: {
    floorHex: '#593B2E',
    floorSeam: 'rgba(38, 22, 16, 0.35)',
    wallHex: '#4E2930',
    wallAccent: '#2C141A',
    ceilingHex: 0x24161a,
    beamHex: 0x4b2a30,
    floorRoughness: 0.34,
  },
  bengali: {
    floorHex: '#922B24',
    floorSeam: 'rgba(248, 232, 200, 0.28)',
    wallHex: '#FDF5EA',
    wallAccent: '#F6E2CE',
    ceilingHex: 0xf7ead9,
    beamHex: 0x8b2820,
    floorRoughness: 0.42,
  },
};

function makeHeartShape(scale = 1): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5 * scale);
  s.bezierCurveTo(
    -0.55 * scale,
    -0.08 * scale,
    -0.62 * scale,
    0.42 * scale,
    -0.28 * scale,
    0.5 * scale,
  );
  s.bezierCurveTo(
    -0.09 * scale,
    0.53 * scale,
    0,
    0.34 * scale,
    0,
    0.26 * scale,
  );
  s.bezierCurveTo(
    0,
    0.34 * scale,
    0.09 * scale,
    0.53 * scale,
    0.28 * scale,
    0.5 * scale,
  );
  s.bezierCurveTo(
    0.62 * scale,
    0.42 * scale,
    0.55 * scale,
    -0.08 * scale,
    0,
    -0.5 * scale,
  );
  return s;
}

function normalizeShapeUVs(geo: THREE.ShapeGeometry) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  if (!bb) return;
  const sizeX = bb.max.x - bb.min.x || 1;
  const sizeY = bb.max.y - bb.min.y || 1;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x - bb.min.x) / sizeX, (y - bb.min.y) / sizeY);
  }
  uv.needsUpdate = true;
}

export function createMuseum(
  config: MuseumConfig,
  maxAnisotropy: number,
  onAsyncTextureReady?: () => void,
): MuseumWorld {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  // Shared Architectural Materials
  const plinthMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf7f3ec,
      roughness: 0.68,
      metalness: 0.02,
      envMapIntensity: 0.25,
    }),
  );
  const centerWallTex = track(
    createWallTexture('#F5EDE3', maxAnisotropy, '#EFE3D6'),
  );
  const centerWallMat = track(
    new THREE.MeshStandardMaterial({
      map: centerWallTex,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.25,
    }),
  );
  const darkFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3a322e,
      roughness: 0.45,
      metalness: 0.18,
      envMapIntensity: 0.3,
    }),
  );
  const whiteFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbf8f3,
      roughness: 0.48,
      metalness: 0.03,
      envMapIntensity: 0.25,
    }),
  );
  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd9b870,
      roughness: 0.3,
      metalness: 0.78,
      envMapIntensity: 0.55,
    }),
  );
  const roseHeartFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe26b8f,
      roughness: 0.38,
      metalness: 0.1,
      envMapIntensity: 0.3,
    }),
  );
  const walnutTex = track(
    createWoodTexture('#6B412B', '#422517', maxAnisotropy),
  );
  const walnutMat = track(
    new THREE.MeshStandardMaterial({
      map: walnutTex,
      roughness: 0.56,
      metalness: 0.06,
      envMapIntensity: 0.25,
    }),
  );
  const oakTex = track(createWoodTexture('#D6BE9C', '#A68863', maxAnisotropy));
  const oakMat = track(
    new THREE.MeshStandardMaterial({
      map: oakTex,
      roughness: 0.65,
      metalness: 0.03,
      envMapIntensity: 0.22,
    }),
  );
  const warmLampMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff5de,
      emissive: new THREE.Color(0xffe0a8),
      emissiveIntensity: 0.9,
      roughness: 0.25,
    }),
  );
  const fairyBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: new THREE.Color(0xffdf9e),
      emissiveIntensity: 1.55,
      roughness: 0.2,
    }),
  );
  const frameShadowTex = track(createFrameShadowTexture());
  const frameShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: frameShadowTex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  // Shared Bengali Festive & Craft Materials
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4a438,
      roughness: 0.28,
      metalness: 0.82,
      envMapIntensity: 0.58,
    }),
  );
  const terracottaMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb55336,
      roughness: 0.82,
      metalness: 0.02,
      envMapIntensity: 0.2,
    }),
  );
  const crimsonClothMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.72,
      metalness: 0.04,
      envMapIntensity: 0.24,
    }),
  );
  const marigoldOrangeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.62,
      emissive: new THREE.Color(0xea580c),
      emissiveIntensity: 0.08,
    }),
  );
  const marigoldYellowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.58,
      emissive: new THREE.Color(0xeab308),
      emissiveIntensity: 0.08,
    }),
  );
  const mangoLeafMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2f6f38,
      roughness: 0.76,
    }),
  );
  const diyaFlameMat = track(
    new THREE.MeshBasicMaterial({ color: 0xffc658 }),
  );
  const marigoldBloomGeo = track(new THREE.SphereGeometry(0.068, 8, 7));
  const mangoLeafGeo = track(new THREE.BoxGeometry(0.032, 0.11, 0.01));
  const diyaFlameGeo = track(new THREE.SphereGeometry(0.026, 7, 7));

  const themeFlickerFlames: Array<{
    mesh: THREE.Mesh;
    baseScaleY: number;
    phase: number;
  }> = [];
  const placedFlickerFlames: Array<{
    mesh: THREE.Mesh;
    baseScaleY: number;
    phase: number;
  }> = [];

  const buildMarigoldGarlandGroup = (spanWidth: number, sagDepth = 0.28): THREE.Group => {
    const g = new THREE.Group();
    const count = Math.max(7, Math.round(spanWidth / 0.24));
    for (let i = 0; i <= count; i++) {
      const frac = i / count;
      const x = (frac - 0.5) * spanWidth;
      const sag = Math.sin(frac * Math.PI) * sagDepth;
      const bloom = new THREE.Mesh(
        marigoldBloomGeo,
        i % 2 === 0 ? marigoldOrangeMat : marigoldYellowMat,
      );
      bloom.position.set(x, -sag, 0);
      bloom.scale.setScalar(i % 3 === 0 ? 1.12 : 0.94);
      g.add(bloom);

      if (i % 3 === 1) {
        const leaf = new THREE.Mesh(mangoLeafGeo, mangoLeafMat);
        leaf.position.set(x, -sag - 0.08, 0.01);
        leaf.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.25;
        g.add(leaf);
      }
    }
    return g;
  };

  // Cache theme materials
  const themeMaterialCache = new Map<
    RoomTheme,
    {
      floorMat: THREE.MeshPhysicalMaterial;
      wallMat: THREE.MeshStandardMaterial;
      ceilingMat: THREE.MeshStandardMaterial;
      beamMat: THREE.MeshStandardMaterial;
    }
  >();

  const getThemeMaterials = (theme: RoomTheme) => {
    const existing = themeMaterialCache.get(theme);
    if (existing) return existing;

    const pal = THEME_PALETTES[theme];
    const fTex = track(
      theme === 'bengali'
        ? createAlponaFloorTexture(maxAnisotropy)
        : createFloorTexture(maxAnisotropy, pal.floorHex, pal.floorSeam),
    );
    const floorMat = track(
      new THREE.MeshPhysicalMaterial({
        map: fTex,
        roughness: pal.floorRoughness,
        metalness: 0.02,
        clearcoat: 0.16,
        clearcoatRoughness: 0.3,
        envMapIntensity: 0.32,
      }),
    );

    const wTex = track(
      createWallTexture(pal.wallHex, maxAnisotropy, pal.wallAccent),
    );
    const wallMat = track(
      new THREE.MeshStandardMaterial({
        map: wTex,
        roughness: 0.9,
        metalness: 0.01,
        envMapIntensity: 0.22,
      }),
    );

    const ceilingMat = track(
      new THREE.MeshStandardMaterial({
        color: pal.ceilingHex,
        roughness: 0.92,
        metalness: 0.02,
        envMapIntensity: 0.18,
      }),
    );

    const beamMat = track(
      new THREE.MeshStandardMaterial({
        color: pal.beamHex,
        roughness: 0.58,
        metalness: 0.14,
        envMapIntensity: 0.28,
      }),
    );

    const bundle = { floorMat, wallMat, ceilingMat, beamMat };
    themeMaterialCache.set(theme, bundle);
    return bundle;
  };

  const rooms: RoomDescriptor[] = [];
  const floorHitMeshes: THREE.Mesh[] = [];
  const wallHitMeshes: THREE.Mesh[] = [];
  const cameraColliderMeshes: THREE.Mesh[] = [];
  const exhibitHitMeshes: THREE.Mesh[] = [];
  const interactiveMeshes: THREE.Mesh[] = [];
  const waypoints: ExhibitWaypoint[] = [];
  const framedPhotoEntries: FramedPhotoEntry[] = [];
  const starCeilingSystems: StarCeilingSystem[] = [];
  const starSpriteTex = track(createStarSpriteTexture());
  const starLanternGeo = track(new THREE.CylinderGeometry(0.11, 0.082, 0.22, 10));
  const starLanternMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffd9a0,
      emissive: new THREE.Color(0xff9a3c),
      emissiveIntensity: 1.45,
      roughness: 0.35,
    }),
  );
  const frameProximityLight = new THREE.PointLight(0xffb4c8, 0, 3.4, 2);
  group.add(frameProximityLight);

  const applyStarCeilingIfEnabled = (
    roomId: string,
    cx: number,
    cz: number,
    width: number,
    depth: number,
    ceilingMesh: THREE.Mesh,
  ) => {
    if (!config.starCeilingRoomIds?.includes(roomId)) return;
    ceilingMesh.visible = false;

    const skyBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(width + 0.3, depth + 0.3),
      track(
        new THREE.MeshBasicMaterial({
          color: 0x050818,
          side: THREE.DoubleSide,
        }),
      ),
    );
    skyBackdrop.rotation.x = Math.PI / 2;
    skyBackdrop.position.set(cx, WALL_H + 0.24, cz);
    group.add(skyBackdrop);

    const starCount = 1200;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const starBaseColors = new Float32Array(starCount * 3);
    const starPhases = new Float32Array(starCount);
    const halfW = width * 0.48;
    const halfD = depth * 0.48;

    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = cx + (Math.random() - 0.5) * halfW * 2;
      positions[i * 3 + 1] = WALL_H - 0.02 + Math.random() * 0.22;
      positions[i * 3 + 2] = cz + (Math.random() - 0.5) * halfD * 2;

      const tint = Math.random();
      const r = tint < 0.25 ? 1.0 : tint < 0.65 ? 0.92 : 0.78;
      const g = tint < 0.25 ? 0.88 : tint < 0.65 ? 0.94 : 0.88;
      const b = tint < 0.25 ? 0.72 : 1.0;
      starBaseColors[i * 3] = r;
      starBaseColors[i * 3 + 1] = g;
      starBaseColors[i * 3 + 2] = b;
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
      starPhases[i] = Math.random() * Math.PI * 2;
    }

    const starGeo = track(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const starMat = track(
      new THREE.PointsMaterial({
        size: 0.095,
        map: starSpriteTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const starPoints = new THREE.Points(starGeo, starMat);
    starPoints.frustumCulled = false;
    group.add(starPoints);

    const lanternCount = 14;
    const lanternMesh = new THREE.InstancedMesh(
      starLanternGeo,
      starLanternMat,
      lanternCount,
    );
    lanternMesh.frustumCulled = false;
    const lanternX = new Float32Array(lanternCount);
    const lanternY = new Float32Array(lanternCount);
    const lanternZ = new Float32Array(lanternCount);
    const lanternSpeed = new Float32Array(lanternCount);
    const lanternPhase = new Float32Array(lanternCount);
    for (let i = 0; i < lanternCount; i++) {
      lanternX[i] = cx + (Math.random() - 0.5) * halfW * 1.5;
      lanternY[i] = 2.4 + Math.random() * (WALL_H - 2.3);
      lanternZ[i] = cz + (Math.random() - 0.5) * halfD * 1.5;
      lanternSpeed[i] = 0.14 + Math.random() * 0.12;
      lanternPhase[i] = Math.random() * Math.PI * 2;
      _dummyObj.position.set(lanternX[i], lanternY[i], lanternZ[i]);
      _dummyObj.rotation.set(0, 0, 0);
      _dummyObj.scale.setScalar(0.85 + (i % 3) * 0.12);
      _dummyObj.updateMatrix();
      lanternMesh.setMatrixAt(i, _dummyObj.matrix);
    }
    lanternMesh.instanceMatrix.needsUpdate = true;
    group.add(lanternMesh);

    const shooters: StarCeilingSystem['shooters'] = [];
    const streakGeo = track(new THREE.PlaneGeometry(1.1, 0.032));
    for (let s = 0; s < 2; s++) {
      const mat = track(
        new THREE.MeshBasicMaterial({
          color: 0xfff8dc,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      const mesh = new THREE.Mesh(streakGeo, mat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(cx, WALL_H + 0.04, cz);
      mesh.visible = false;
      group.add(mesh);
      shooters.push({
        mesh,
        mat,
        timer: 4 + s * 6.5,
        cooldown: 10 + Math.random() * 5,
        active: false,
        progress: 0,
        startX: cx,
        startZ: cz,
        dirX: 1,
        dirZ: 0.6,
      });
    }

    starCeilingSystems.push({
      starPoints,
      starBaseColors,
      starPhases,
      starCount,
      lanternMesh,
      lanternCount,
      lanternX,
      lanternY,
      lanternZ,
      lanternSpeed,
      lanternPhase,
      cx,
      cz,
      halfW,
      halfD,
      shooters,
    });
  };

  // Lazy texture loader registry keyed by roomId
  const roomTextureLoaders = new Map<string, Array<() => void>>();
  const loadedRooms = new Set<string>();

  const registerLazyLoader = (roomId: string, fn: () => void) => {
    const arr = roomTextureLoaders.get(roomId) || [];
    arr.push(fn);
    roomTextureLoaders.set(roomId, arr);
  };

  const ensureRoomTexturesLoaded = (roomId: string) => {
    if (loadedRooms.has(roomId)) return;
    loadedRooms.add(roomId);
    const fns = roomTextureLoaders.get(roomId);
    if (fns) {
      fns.forEach((fn) => fn());
    }
  };

  // Helper: add wall segment tagged for raycasting & third-person camera collision
  const addWallBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    roomId?: string,
    normalX = 0,
    normalZ = 0,
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    // Keep walls free of shadow-map acne from overhead lights
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    cameraColliderMeshes.push(mesh);
    if (roomId) {
      mesh.userData = { isWall: true, roomId, normalX, normalZ };
      wallHitMeshes.push(mesh);
    }
    group.add(mesh);
    return mesh;
  };

  // Helper: slim brushed-gold skirting board & crown trim offset clear of walls
  const addWallGoldTrims = (
    length: number,
    x: number,
    z: number,
    rotY: number,
  ) => {
    const trimGroup = new THREE.Group();
    trimGroup.position.set(x, 0, z);
    trimGroup.rotation.y = rotY;
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(length, 0.085, 0.028),
      goldMat,
    );
    skirt.position.set(0, 0.043, 0.022);
    trimGroup.add(skirt);

    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(length, 0.055, 0.026),
      goldMat,
    );
    crown.position.set(0, WALL_H - 0.03, 0.02);
    trimGroup.add(crown);
    group.add(trimGroup);
  };

  // Helper: potted pastel plant & ceramic vase for airy gallery corners
  const addPottedPlant = (
    x: number,
    z: number,
    flowerColor = 0xf4a4bc,
    scale = 1,
  ) => {
    const plantGroup = new THREE.Group();
    plantGroup.position.set(x, 0, z);
    plantGroup.scale.setScalar(scale);

    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.17, 0.42, 16),
      plinthMat,
    );
    pot.position.y = 0.21;
    pot.castShadow = true;
    pot.receiveShadow = false;
    plantGroup.add(pot);

    const potRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.23, 0.018, 8, 20),
      goldMat,
    );
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.41;
    plantGroup.add(potRim);

    const leafMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x67946b,
        roughness: 0.72,
        envMapIntensity: 0.2,
      }),
    );
    const blossomMat = track(
      new THREE.MeshStandardMaterial({
        color: flowerColor,
        roughness: 0.58,
        envMapIntensity: 0.2,
      }),
    );

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 8),
        leafMat,
      );
      leaf.scale.set(0.75, 1.5, 0.75);
      leaf.position.set(Math.cos(ang) * 0.11, 0.52 + (i % 2) * 0.07, Math.sin(ang) * 0.11);
      leaf.rotation.set(Math.sin(ang) * 0.3, 0, -Math.cos(ang) * 0.3);
      leaf.castShadow = true;
      plantGroup.add(leaf);

      if (i % 2 === 0) {
        const flower = new THREE.Mesh(
          new THREE.SphereGeometry(0.065, 8, 8),
          blossomMat,
        );
        flower.position.set(Math.cos(ang) * 0.14, 0.7 + (i % 3) * 0.05, Math.sin(ang) * 0.14);
        plantGroup.add(flower);
      }
    }
    group.add(plantGroup);
  };

  // Helper: build overhead door sign facing a direction
  const addDoorSign = (
    title: string,
    subtitle: string | undefined,
    x: number,
    y: number,
    z: number,
    rotY: number,
  ) => {
    const signTex = track(
      createEntranceSignTexture(title, maxAnisotropy, subtitle),
    );
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 0.42),
      track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 })),
    );
    signMesh.position.set(x, y, z);
    signMesh.rotation.y = rotY;
    group.add(signMesh);
  };

  // Helper: build framed photo with one of 5 frame styles + under-frame plaque + picture light
  const createFramedPhoto = (params: {
    photo: AlbumPhoto;
    roomId: string;
    width: number;
    height: number;
    pos: THREE.Vector3;
    rotY: number;
    walkOffsetDist?: number;
    addSpotlight?: boolean;
  }) => {
    const {
      photo,
      roomId,
      width,
      height,
      pos,
      rotY,
      walkOffsetDist = 2.0,
      addSpotlight = false,
    } = params;

    const frameGroup = new THREE.Group();
    frameGroup.position.copy(pos);
    frameGroup.rotation.y = rotY;
    group.add(frameGroup);

    const style = photo.frameStyle || 'gold';
    const lazy = createLazyPhotoTexture(
      photo,
      config.proposerName,
      config.recipientName,
      maxAnisotropy,
      onAsyncTextureReady,
    );
    const artTex = track(lazy.texture);
    registerLazyLoader(roomId, lazy.loadCustom);

    const artMat = track(
      new THREE.MeshStandardMaterial({
        map: artTex,
        roughness: 0.62,
        metalness: 0.0,
        envMapIntensity: 0.12,
      }),
    );

    let artMesh: THREE.Mesh;

    // Soft subtle drop shadow on wall behind frame
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(width + 0.34, height + 0.34),
      frameShadowMat,
    );
    shadowPlane.position.z = -0.015;
    frameGroup.add(shadowPlane);

    if (style === 'heart') {
      const outerShape = makeHeartShape(Math.max(width, height) * 1.18);
      const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
      });
      outerGeo.center();
      const outerMesh = new THREE.Mesh(outerGeo, roseHeartFrameMat);
      frameGroup.add(outerMesh);

      const innerShape = makeHeartShape(Math.max(width, height) * 1.0);
      const innerGeo = new THREE.ShapeGeometry(innerShape, 24);
      normalizeShapeUVs(innerGeo);
      artMesh = new THREE.Mesh(innerGeo, artMat);
      artMesh.position.z = 0.044;
      frameGroup.add(artMesh);
    } else if (style === 'polaroid') {
      const borderTop = 0.07;
      const borderSide = 0.07;
      const borderBottom = 0.24;
      const cardW = width + borderSide * 2;
      const cardH = height + borderTop + borderBottom;

      const cardMesh = new THREE.Mesh(
        new THREE.BoxGeometry(cardW, cardH, 0.03),
        whiteFrameMat,
      );
      cardMesh.position.y = (borderTop - borderBottom) / 2;
      frameGroup.add(cardMesh);

      artMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), artMat);
      artMesh.position.z = 0.018;
      frameGroup.add(artMesh);
    } else {
      const frameMat =
        style === 'gold'
          ? goldMat
          : style === 'wood'
            ? walnutMat
            : whiteFrameMat;

      const backing = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.085, height + 0.085, 0.045),
        frameMat,
      );
      frameGroup.add(backing);

      const matBoard = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.036, height + 0.036, 0.049),
        plinthMat,
      );
      frameGroup.add(matBoard);

      artMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), artMat);
      artMesh.position.z = 0.027;
      frameGroup.add(artMesh);
    }

    // Compute world walk position & camera position in front of this frame
    const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      rotY,
    );
    const walkPos = pos.clone().addScaledVector(forward, walkOffsetDist);
    walkPos.y = 0;
    const cameraPos = pos
      .clone()
      .addScaledVector(forward, walkOffsetDist + 0.85);
    cameraPos.y = 1.65;
    const lookTarget = pos.clone();

    const lightPos = pos.clone().addScaledVector(forward, 0.44);
    const auraMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffb3c8,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const auraPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(width + 0.28, height + 0.28),
      auraMat,
    );
    auraPlane.position.z = -0.008;
    frameGroup.add(auraPlane);

    framedPhotoEntries.push({
      id: photo.id,
      roomId,
      worldPos: pos.clone(),
      lightPos,
      glowMat: auraMat,
    });

    artMesh.userData = {
      isExhibit: true,
      photo,
      roomId,
      walkPos,
      lookTarget,
      cameraPos,
    };
    exhibitHitMeshes.push(artMesh);

    waypoints.push({
      id: photo.id,
      label: photo.title,
      roomId,
      photo,
      walkPos,
      lookTarget,
      cameraPos,
    });

    // Under-frame plaque with Title, Date, Caption
    const capTex = track(
      createPlaqueTexture(
        photo.title,
        photo.caption,
        maxAnisotropy,
        false,
        photo.date,
      ),
    );
    const capMat = track(
      new THREE.MeshStandardMaterial({
        map: capTex,
        roughness: 0.58,
        envMapIntensity: 0.16,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const capW = Math.min(0.84, width * 0.78);
    const capMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(capW, capW * 0.44),
      capMat,
    );
    capMesh.position.set(
      0,
      -height / 2 - (style === 'polaroid' ? 0.36 : 0.27),
      0.022,
    );
    frameGroup.add(capMesh);

    // Slim picture light bar & gentle warm LED strip above every frame
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, width * 0.46, 8),
      goldMat,
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, height / 2 + 0.14, 0.12);
    frameGroup.add(bar);

    const bulbStrip = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.38, 0.009, 0.012),
      warmLampMat,
    );
    bulbStrip.position.set(0, height / 2 + 0.129, 0.114);
    frameGroup.add(bulbStrip);

    if (addSpotlight) {
      const spot = new THREE.SpotLight(
        0xfff5e6,
        0.78,
        4.0,
        Math.PI / 4,
        0.88,
        2.0,
      );
      spot.position.set(0, height / 2 + 0.72, 0.78);
      spot.target.position.set(0, -0.05, 0);
      frameGroup.add(spot);
      frameGroup.add(spot.target);
    }

    return frameGroup;
  };

  // Helper: add decorative theme elements inside a room
  const decorateRoomTheme = (
    theme: RoomTheme,
    cx: number,
    cz: number,
    halfW: number,
    halfD: number,
  ) => {
    const tm = getThemeMaterials(theme);

    if (theme === 'classic') {
      const beamGeoX = track(new THREE.BoxGeometry(halfW * 2, 0.12, 0.08));
      for (let z = cz - halfD + 1.5; z <= cz + halfD - 1.5; z += 2.2) {
        const b = new THREE.Mesh(beamGeoX, tm.beamMat);
        b.position.set(cx, WALL_H - 0.06, z);
        group.add(b);
      }
    } else if (theme === 'garden') {
      const leafMat = track(
        new THREE.MeshStandardMaterial({ color: 0x4b7f52, roughness: 0.78 }),
      );
      const blossomMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xf497b6,
          roughness: 0.55,
          emissive: new THREE.Color(0xf497b6),
          emissiveIntensity: 0.08,
        }),
      );
      // Trellis beams overhead
      for (let x = cx - halfW + 1.5; x <= cx + halfW - 1.5; x += 2.0) {
        const b = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, 0.12, halfD * 2),
          tm.beamMat,
        );
        b.position.set(x, WALL_H - 0.06, cz);
        group.add(b);
      }
      // Corner garden planters
      const corners = [
        [cx - halfW + 0.75, cz - halfD + 0.75],
        [cx + halfW - 0.75, cz - halfD + 0.75],
      ];
      for (const [px, pz] of corners) {
        const planter = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.25, 0.36, 12),
          plinthMat,
        );
        planter.position.set(px, 0.18, pz);
        planter.castShadow = true;
        group.add(planter);

        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2;
          const bush = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 10, 8),
            leafMat,
          );
          bush.position.set(
            px + Math.cos(ang) * 0.12,
            0.44 + (k % 2) * 0.08,
            pz + Math.sin(ang) * 0.12,
          );
          group.add(bush);

          const flower = new THREE.Mesh(
            new THREE.SphereGeometry(0.065, 8, 8),
            blossomMat,
          );
          flower.position.set(
            px + Math.cos(ang) * 0.2,
            0.55 + (k % 2) * 0.08,
            pz + Math.sin(ang) * 0.2,
          );
          group.add(flower);
        }
      }
    } else if (theme === 'starry') {
      const starMat = track(
        new THREE.MeshBasicMaterial({ color: 0xfff5cc }),
      );
      const starGeo = track(new THREE.SphereGeometry(0.032, 6, 6));
      for (let i = 0; i < 42; i++) {
        const star = new THREE.Mesh(starGeo, starMat);
        star.position.set(
          cx + (Math.random() - 0.5) * (halfW * 1.8),
          WALL_H - 0.05 - Math.random() * 0.25,
          cz + (Math.random() - 0.5) * (halfD * 1.8),
        );
        star.scale.setScalar(0.6 + Math.random() * 1.1);
        group.add(star);
      }
    } else if (theme === 'beach') {
      const sunMat = track(
        new THREE.MeshBasicMaterial({ color: 0xffd29d }),
      );
      const sunDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.85, 24),
        sunMat,
      );
      sunDisc.position.set(cx, WALL_H - 0.04, cz);
      sunDisc.rotation.x = Math.PI / 2;
      group.add(sunDisc);

      for (let x = cx - halfW + 1.8; x <= cx + halfW - 1.8; x += 2.4) {
        const beam = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.12, halfD * 2),
          tm.beamMat,
        );
        beam.position.set(x, WALL_H - 0.06, cz);
        group.add(beam);
      }
    } else if (theme === 'candlelight') {
      const waxMat = track(
        new THREE.MeshStandardMaterial({ color: 0xf7eedc, roughness: 0.5 }),
      );
      const flameMat = track(
        new THREE.MeshBasicMaterial({ color: 0xffb84d }),
      );
      const corners = [
        [cx - halfW + 0.65, cz - halfD + 0.65],
        [cx + halfW - 0.65, cz - halfD + 0.65],
      ];
      for (const [px, pz] of corners) {
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.34, 10),
          waxMat,
        );
        pillar.position.set(px, 0.17, pz);
        group.add(pillar);
        const flame = new THREE.Mesh(
          new THREE.SphereGeometry(0.035, 8, 8),
          flameMat,
        );
        flame.scale.set(0.8, 1.5, 0.8);
        flame.position.set(px, 0.37, pz);
        group.add(flame);
      }
    } else if (theme === 'bengali') {
      // Crimson timber ceiling beams & scalloped marigold flower garlands
      const beamGeo = track(new THREE.BoxGeometry(halfW * 2 - 0.3, 0.11, 0.09));
      for (let z = cz - halfD + 1.8; z <= cz + halfD - 1.8; z += 3.0) {
        const beam = new THREE.Mesh(beamGeo, tm.beamMat);
        beam.position.set(cx, WALL_H - 0.06, z);
        group.add(beam);

        const garland = buildMarigoldGarlandGroup(halfW * 2 - 1.4, 0.38);
        garland.position.set(cx, WALL_H - 0.14, z);
        group.add(garland);
      }

      // Festive doorway toran swag
      const doorSwagZ = cz === 0 ? 6.72 : cz < 0 ? cz + halfD - 0.24 : cz - halfD + 0.24;
      const toran = buildMarigoldGarlandGroup(2.7, 0.24);
      toran.position.set(cx, 3.22, doorSwagZ);
      group.add(toran);

      // Corner brass pradip stands + earthen diyas with flickering flames
      const diyaCorners = [
        [cx - halfW + 0.78, cz - halfD + 0.78],
        [cx + halfW - 0.78, cz - halfD + 0.78],
      ];
      diyaCorners.forEach(([px, pz], idx) => {
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.22, 0.08, 14),
          brassMat,
        );
        base.position.set(px, 0.04, pz);
        base.castShadow = true;
        group.add(base);

        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.055, 0.58, 12),
          brassMat,
        );
        stem.position.set(px, 0.36, pz);
        stem.castShadow = true;
        group.add(stem);

        const bowl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.08, 0.07, 14),
          brassMat,
        );
        bowl.position.set(px, 0.67, pz);
        group.add(bowl);

        const topFinial = new THREE.Mesh(
          new THREE.ConeGeometry(0.05, 0.16, 10),
          brassMat,
        );
        topFinial.position.set(px, 0.76, pz);
        group.add(topFinial);

        for (let k = 0; k < 4; k++) {
          const ang = (k / 4) * Math.PI * 2;
          const fx = px + Math.cos(ang) * 0.15;
          const fz = pz + Math.sin(ang) * 0.15;
          const flame = new THREE.Mesh(diyaFlameGeo, diyaFlameMat);
          flame.scale.set(0.75, 1.55, 0.75);
          flame.position.set(fx, 0.73, fz);
          group.add(flame);
          themeFlickerFlames.push({
            mesh: flame,
            baseScaleY: 1.55,
            phase: idx * 2.1 + k * 1.3,
          });
        }

        // Earthen diya ring on floor around brass stand
        for (let d = 0; d < 3; d++) {
          const ang = (d / 3) * Math.PI * 2 + 0.4;
          const dx = px + Math.cos(ang) * 0.34;
          const dz = pz + Math.sin(ang) * 0.34;
          const diya = new THREE.Mesh(
            new THREE.CylinderGeometry(0.075, 0.045, 0.04, 10),
            terracottaMat,
          );
          diya.position.set(dx, 0.02, dz);
          group.add(diya);

          const dFlame = new THREE.Mesh(diyaFlameGeo, diyaFlameMat);
          dFlame.scale.set(0.65, 1.3, 0.65);
          dFlame.position.set(dx, 0.06, dz);
          group.add(dFlame);
          themeFlickerFlames.push({
            mesh: dFlame,
            baseScaleY: 1.3,
            phase: idx * 3.1 + d * 1.7,
          });
        }
      });

      // Decorated Bengali Kula & Palki ceremonial corner display
      const kulaX = cx - halfW + 0.95;
      const kulaZ = cz + halfD - 0.95;
      const displayPlinth = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.56, 0.64),
        plinthMat,
      );
      displayPlinth.position.set(kulaX, 0.28, kulaZ);
      displayPlinth.castShadow = true;
      group.add(displayPlinth);

      // Ceremonial painted kula fan leaning on plinth
      const kulaTray = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.2, 0.025, 14),
        marigoldYellowMat,
      );
      kulaTray.position.set(kulaX - 0.18, 0.72, kulaZ - 0.06);
      kulaTray.rotation.set(0.32, 0.25, 0.15);
      group.add(kulaTray);
      const kulaTrim = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.016, 8, 16),
        crimsonClothMat,
      );
      kulaTrim.position.copy(kulaTray.position);
      kulaTrim.rotation.set(Math.PI / 2 + 0.32, 0.25, 0.15);
      group.add(kulaTrim);

      // Miniature Bridal Palki (palanquin) next to kula
      const palkiGroup = new THREE.Group();
      palkiGroup.position.set(kulaX + 0.14, 0.68, kulaZ + 0.02);
      palkiGroup.rotation.y = 0.35;
      group.add(palkiGroup);

      const palkiBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.24, 0.24),
        crimsonClothMat,
      );
      palkiGroup.add(palkiBody);
      const palkiRoof = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.14, 4),
        brassMat,
      );
      palkiRoof.rotation.y = Math.PI / 4;
      palkiRoof.position.y = 0.18;
      palkiGroup.add(palkiRoof);
      const palkiPole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.76, 8),
        walnutMat,
      );
      palkiPole.rotation.z = Math.PI / 2;
      palkiPole.position.y = -0.02;
      palkiGroup.add(palkiPole);

      // Shankha & Ulu ceremonial motif plaque easel
      const plaqueTex = track(createBengaliCeremonialTexture(maxAnisotropy));
      const plaqueStandX = cx + halfW - 0.95;
      const plaqueStandZ = cz + halfD - 0.95;
      const easelLeg = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 0.62, 0.42),
        plinthMat,
      );
      easelLeg.position.set(plaqueStandX, 0.31, plaqueStandZ);
      easelLeg.castShadow = true;
      group.add(easelLeg);

      const motifFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.5, 0.04),
        brassMat,
      );
      motifFrame.position.set(plaqueStandX, 0.88, plaqueStandZ);
      motifFrame.rotation.y = -Math.PI * 0.22;
      motifFrame.rotation.x = -0.15;
      group.add(motifFrame);

      const motifFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.62, 0.42),
        track(
          new THREE.MeshStandardMaterial({
            map: plaqueTex,
            roughness: 0.48,
            envMapIntensity: 0.16,
          }),
        ),
      );
      motifFace.position.set(0, 0, 0.024);
      motifFrame.add(motifFace);
    }
  };

  // ============================================================================
  // 1. MAIN HALL (x: -7..+7, z: -7..+7)
  // ============================================================================
  const mainMat = getThemeMaterials(config.mainHallTheme);
  rooms.push({
    id: 'main-hall',
    title: config.museumTitle,
    kind: 'main',
    theme: config.mainHallTheme,
    center: { x: 0, z: 0 },
    bounds: { minX: -6.45, maxX: 6.45, minZ: -6.45, maxZ: 6.45 },
    teleportPos: { x: 0.15, z: 2.05 },
    danceCenter: { x: 0, z: 2.75 },
    songId: config.mainHallSongId,
  });

  const mainFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    mainMat.floorMat,
  );
  mainFloor.rotation.x = -Math.PI / 2;
  mainFloor.receiveShadow = true;
  mainFloor.userData = { isFloor: true, roomId: 'main-hall' };
  floorHitMeshes.push(mainFloor);
  group.add(mainFloor);

  const mainCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    mainMat.ceilingMat,
  );
  mainCeiling.rotation.x = Math.PI / 2;
  mainCeiling.position.y = WALL_H;
  group.add(mainCeiling);
  applyStarCeilingIfEnabled('main-hall', 0, 0, 14, 14, mainCeiling);

  decorateRoomTheme(config.mainHallTheme, 0, 0, 7, 7);

  // Main Hall Walls (North wall split around Golden Door at x: +4.1..+5.9; South wall split around entrance doors)
  addWallBox(11.1, WALL_H, 0.3, -1.45, WALL_H / 2, -7, mainMat.wallMat, 'main-hall', 0, 1);
  addWallBox(1.1, WALL_H, 0.3, 6.45, WALL_H / 2, -7, mainMat.wallMat, 'main-hall', 0, 1);
  addWallBox(1.8, WALL_H - 2.75, 0.3, 5.0, 2.75 + (WALL_H - 2.75) / 2, -7, mainMat.wallMat);
  addWallBox(5.95, WALL_H, 0.3, -4.025, WALL_H / 2, 7, mainMat.wallMat, 'main-hall', 0, -1);
  addWallBox(5.95, WALL_H, 0.3, 4.025, WALL_H / 2, 7, mainMat.wallMat, 'main-hall', 0, -1);
  addWallBox(2.1, 1.58, 0.3, 0, 3.41, 7, mainMat.wallMat);

  // Gold skirting & crown trims along Main Hall North & South walls
  addWallGoldTrims(10.85, -1.42, -6.85, 0);
  addWallGoldTrims(0.9, 6.4, -6.85, 0);
  addWallGoldTrims(5.75, -4.025, 6.85, Math.PI);
  addWallGoldTrims(5.75, 4.025, 6.85, Math.PI);

  // Ceiling fairy lights draped across Main Hall
  const fairyStrandGeo = track(new THREE.SphereGeometry(0.028, 7, 7));
  for (const strandZ of [-3.4, 0.2, 3.8]) {
    for (let i = -5; i <= 5; i++) {
      const fx = i * 1.1;
      const sag = Math.cos((i / 5) * (Math.PI / 2)) * 0.22;
      const bulb = new THREE.Mesh(fairyStrandGeo, fairyBulbMat);
      bulb.position.set(fx, WALL_H - 0.14 - sag, strandZ);
      group.add(bulb);
    }
  }

  // Sunlit Gallery Windows with soft diagonal light rays on South wall flanks
  const windowGlassMat = track(
    new THREE.MeshBasicMaterial({ color: 0xfffaf0 }),
  );
  const lightRayMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfff8e6,
      transparent: true,
      opacity: 0.06,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  for (const wx of [-4.2, 4.2]) {
    const winFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.35, 0.05),
      goldMat,
    );
    winFrame.position.set(wx, 2.25, 6.81);
    group.add(winFrame);

    const winPane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 2.2),
      windowGlassMat,
    );
    winPane.position.set(wx, 2.25, 6.775);
    winPane.rotation.y = Math.PI;
    group.add(winPane);

    // Subtle sunlit mullions
    const mullionV = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 2.2, 0.026),
      goldMat,
    );
    mullionV.position.set(wx, 2.25, 6.755);
    group.add(mullionV);
    const mullionH = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.03, 0.026),
      goldMat,
    );
    mullionH.position.set(wx, 2.25, 6.755);
    group.add(mullionH);

    // Soft diagonal sunbeam ray into room
    const ray = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 4.2),
      lightRayMat,
    );
    ray.position.set(wx, 1.55, 5.45);
    ray.rotation.x = -0.68;
    group.add(ray);
  }

  // Potted plants & pastel flower vases in Main Hall
  addPottedPlant(-6.05, -6.05, 0xf4a4bc, 1.05);
  addPottedPlant(6.32, -5.82, 0xf8c8b4, 0.96);
  addPottedPlant(-2.35, 6.1, 0xf4a4bc, 0.92);
  addPottedPlant(2.35, 6.1, 0xf6d4a8, 0.92);

  // East Wall with doorway (z = -1.65..+1.65) to Timeline Wall Room
  addWallBox(0.3, WALL_H, 5.2, 7, WALL_H / 2, -4.25, mainMat.wallMat, 'main-hall', -1, 0);
  addWallBox(0.3, WALL_H, 5.2, 7, WALL_H / 2, 4.25, mainMat.wallMat, 'main-hall', -1, 0);
  addWallBox(0.3, 0.62, 3.3, 7, 3.89, 0, mainMat.wallMat);
  addDoorSign('Timeline Wall →', undefined, 6.82, 3.86, 0, -Math.PI / 2);

  // West Wall with doorway (z = -1.65..+1.65) to Memory Wings Hallway
  addWallBox(0.3, WALL_H, 5.2, -7, WALL_H / 2, -4.25, mainMat.wallMat, 'main-hall', 1, 0);
  addWallBox(0.3, WALL_H, 5.2, -7, WALL_H / 2, 4.25, mainMat.wallMat, 'main-hall', 1, 0);
  addWallBox(0.3, 0.62, 3.3, -7, 3.89, 0, mainMat.wallMat);
  addDoorSign('← Memory Wings', undefined, -6.82, 3.86, 0, Math.PI / 2);

  // Classical South Entrance Doors (hinged double wooden doors + exterior porch + warm spill light for intro)
  const porchFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 6.4),
    mainMat.floorMat,
  );
  porchFloor.rotation.x = -Math.PI / 2;
  porchFloor.position.set(0, -0.004, 10.2);
  group.add(porchFloor);

  for (const px of [-2.4, 2.4]) {
    const extCol = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, WALL_H, 0.38),
      plinthMat,
    );
    extCol.position.set(px, WALL_H / 2, 8.6);
    group.add(extCol);
  }

  const doorGroup = new THREE.Group();
  doorGroup.position.set(0, 0, 6.92);
  group.add(doorGroup);

  for (const sx of [-1.22, 1.22]) {
    const pilaster = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 3.15, 0.42),
      plinthMat,
    );
    pilaster.position.set(sx, 1.575, 0);
    doorGroup.add(pilaster);
  }
  const doorHeader = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.32, 0.44),
    plinthMat,
  );
  doorHeader.position.set(0, 2.78, 0);
  doorGroup.add(doorHeader);

  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-1.01, 0, -0.04);
  doorGroup.add(leftDoorPivot);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(1.01, 0, -0.04);
  doorGroup.add(rightDoorPivot);

  const buildDoorLeaf = (isRight: boolean) => {
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 2.58, 0.1),
      walnutMat,
    );
    leaf.position.set(isRight ? -0.5 : 0.5, 1.29, 0);
    leaf.castShadow = true;

    const panelMat = goldMat;
    for (const py of [0.7, 1.82]) {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.78, 0.115),
        panelMat,
      );
      trim.position.set(0, py - 1.29, 0);
      leaf.add(trim);
    }

    for (const sideSign of [-1, 1]) {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.24, 10),
        goldMat,
      );
      handle.position.set(isRight ? -0.36 : 0.36, -0.1, sideSign * 0.07);
      leaf.add(handle);
    }
    return leaf;
  };

  leftDoorPivot.add(buildDoorLeaf(false));
  rightDoorPivot.add(buildDoorLeaf(true));

  const doorSpillMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffdf9a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const doorSpillPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 3.6),
    doorSpillMat,
  );
  doorSpillPlane.rotation.x = -Math.PI / 2;
  doorSpillPlane.position.set(0, 0.014, 7.6);
  doorSpillPlane.visible = false;
  group.add(doorSpillPlane);

  const setDoorOpenProgress = (open01: number) => {
    const clamped = Math.max(0, Math.min(1, open01));
    leftDoorPivot.rotation.y = clamped * Math.PI * 0.48;
    rightDoorPivot.rotation.y = -clamped * Math.PI * 0.48;
    doorSpillMat.opacity = clamped * 0.42;
    doorSpillPlane.visible = clamped > 0.01;
  };

  const entranceSignTex = track(
    createEntranceSignTexture(config.museumTitle, maxAnisotropy),
  );
  const entranceSignMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.44),
    track(
      new THREE.MeshStandardMaterial({
        map: entranceSignTex,
        roughness: 0.6,
        envMapIntensity: 0.18,
      }),
    ),
  );
  entranceSignMesh.position.set(0, 3.05, -0.18);
  entranceSignMesh.rotation.y = Math.PI;
  doorGroup.add(entranceSignMesh);

  const exteriorSignMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.44),
    entranceSignMesh.material,
  );
  exteriorSignMesh.position.set(0, 3.05, 0.24);
  doorGroup.add(exteriorSignMesh);

  // Centerpiece Warm Ivory-Blush Partition + Featured Portrait + "For Recipient" Stand
  const centerBlock = new THREE.Group();
  centerBlock.position.set(0.35, 0, -0.35);
  group.add(centerBlock);

  const blockMesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 3.5, 1.2),
    centerWallMat,
  );
  blockMesh.position.y = 1.75;
  blockMesh.castShadow = false;
  blockMesh.receiveShadow = false;
  centerBlock.add(blockMesh);
  cameraColliderMeshes.push(blockMesh);

  const blockTopTrim = new THREE.Mesh(
    new THREE.BoxGeometry(3.66, 0.06, 1.26),
    goldMat,
  );
  blockTopTrim.position.y = 3.52;
  centerBlock.add(blockTopTrim);

  const skirtFront = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.3, 1.85),
    plinthMat,
  );
  skirtFront.position.set(0, 0.15, 0.1);
  skirtFront.receiveShadow = false;
  centerBlock.add(skirtFront);

  const standGroup = new THREE.Group();
  standGroup.position.set(1.55, 0, 1.55);
  centerBlock.add(standGroup);

  const standBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.85, 0.38),
    plinthMat,
  );
  standBase.position.y = 0.425;
  standBase.castShadow = true;
  standGroup.add(standBase);

  const plaqueTex = track(
    createPlaqueTexture(
      `For ${config.recipientName}`,
      `Curated by ${config.proposerName}`,
      maxAnisotropy,
      false,
    ),
  );
  const plaqueMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.03, 0.26),
    track(
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        roughness: 0.52,
        envMapIntensity: 0.18,
      }),
    ),
  );
  plaqueMesh.position.set(0, 0.88, 0);
  plaqueMesh.rotation.x = 0.25;
  standGroup.add(plaqueMesh);

  const heroPhoto: AlbumPhoto = config.albums[0]?.photos[0] || {
    id: 'hero-centerpiece',
    title: 'Us, Always',
    caption: 'Every memory in one museum.',
    date: config.anniversaryDate,
    frameStyle: 'gold',
    variant: 'centerpiece',
  };
  createFramedPhoto({
    photo: heroPhoto,
    roomId: 'main-hall',
    width: 1.32,
    height: 1.32,
    pos: new THREE.Vector3(0.35, 1.78, 0.28),
    rotY: 0,
    walkOffsetDist: 2.1,
    addSpotlight: true,
  });

  // Proposal Alcove on Main Hall North Wall
  const proposalWallCenter = new THREE.Vector3(1.6, 1.98, -6.8);
  const proposalCouplePos = new THREE.Vector3(1.6, 0, -5.25);

  const proposalBoardCanvas = document.createElement('canvas');
  proposalBoardCanvas.width = 1280;
  proposalBoardCanvas.height = 768;
  drawProposalBoardCanvas(proposalBoardCanvas, {
    question: config.proposalQuestion,
    acceptedMessage: config.acceptedMessage,
    proposerName: config.proposerName,
    accepted: false,
    noClicks: 0,
  });
  const proposalBoardTex = track(new THREE.CanvasTexture(proposalBoardCanvas));
  proposalBoardTex.colorSpace = THREE.SRGBColorSpace;
  proposalBoardTex.anisotropy = maxAnisotropy;

  const boardGroup = new THREE.Group();
  boardGroup.position.copy(proposalWallCenter);
  group.add(boardGroup);

  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.62, 2.22, 0.07),
    goldMat,
  );
  boardGroup.add(boardFrame);

  const proposalHitMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.46, 2.08),
    track(
      new THREE.MeshStandardMaterial({
        map: proposalBoardTex,
        roughness: 0.56,
        metalness: 0.0,
        envMapIntensity: 0.14,
        emissive: new THREE.Color(0xf7f3ec),
        emissiveMap: proposalBoardTex,
        emissiveIntensity: 0.06,
      }),
    ),
  );
  proposalHitMesh.position.z = 0.04;
  proposalHitMesh.userData = { isProposalBoard: true };
  boardGroup.add(proposalHitMesh);

  // Wooden Bench in front of proposal wall
  const benchGroup = new THREE.Group();
  benchGroup.position.set(1.6, 0, -3.55);
  group.add(benchGroup);
  const benchSeat = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.075, 0.56),
    oakMat,
  );
  benchSeat.position.y = 0.44;
  benchSeat.castShadow = true;
  benchSeat.receiveShadow = false;
  benchGroup.add(benchSeat);
  for (const lx of [-0.82, 0.82]) {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.42, 0.48),
      oakMat,
    );
    leg.position.set(lx, 0.21, 0);
    leg.castShadow = true;
    benchGroup.add(leg);
  }

  // Anniversary Wall Counter Plaque (North-West wall of Main Hall)
  const annivCanvas = document.createElement('canvas');
  annivCanvas.width = 768;
  annivCanvas.height = 512;
  drawAnniversaryCounterCanvas(annivCanvas, config.anniversaryDate, {
    daysTogether: 'Days Together',
    nextCountdown: 'days until next anniversary',
    happyToday: 'Happy Anniversary Today!',
    coupleLabel: `${config.proposerName} & ${config.recipientName}`,
  });
  const annivTex = track(new THREE.CanvasTexture(annivCanvas));
  annivTex.colorSpace = THREE.SRGBColorSpace;
  annivTex.anisotropy = maxAnisotropy;

  const annivGroup = new THREE.Group();
  annivGroup.position.set(-3.65, 1.98, -6.82);
  group.add(annivGroup);
  const annivFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.02, 1.38, 0.08),
    goldMat,
  );
  annivGroup.add(annivFrame);
  const annivFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.86, 1.24),
    track(
      new THREE.MeshStandardMaterial({
        map: annivTex,
        roughness: 0.4,
      }),
    ),
  );
  annivFace.position.z = 0.045;
  annivGroup.add(annivFace);

  // Love Letter Desk (Main Hall South-East)
  const letterDeskGroup = new THREE.Group();
  letterDeskGroup.position.set(4.5, 0, 4.3);
  letterDeskGroup.rotation.y = -Math.PI * 0.25;
  group.add(letterDeskGroup);

  const deskTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.06, 0.72),
    walnutMat,
  );
  deskTop.position.y = 0.76;
  deskTop.castShadow = true;
  deskTop.receiveShadow = false;
  letterDeskGroup.add(deskTop);

  for (const dx of [-0.54, 0.54]) {
    for (const dz of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.74, 0.06),
        walnutMat,
      );
      leg.position.set(dx, 0.37, dz);
      leg.castShadow = true;
      letterDeskGroup.add(leg);
    }
  }

  // Ivory parchment sheet + wax seal + small brass lamp on the desk
  const parchmentMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfdf7e7,
      roughness: 0.55,
      emissive: new THREE.Color(0xfff5d6),
      emissiveIntensity: 0.14,
    }),
  );
  const paperSheet = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.012, 0.44),
    parchmentMat,
  );
  paperSheet.position.set(-0.08, 0.798, 0.04);
  paperSheet.rotation.y = 0.12;
  letterDeskGroup.add(paperSheet);

  const waxSeal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.015, 14),
    roseHeartFrameMat,
  );
  waxSeal.position.set(-0.04, 0.808, 0.16);
  letterDeskGroup.add(waxSeal);

  const deskLampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 0.28, 12),
    goldMat,
  );
  deskLampBase.position.set(0.38, 0.93, -0.14);
  letterDeskGroup.add(deskLampBase);
  const deskLampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.14, 14),
    warmLampMat,
  );
  deskLampShade.position.set(0.38, 1.1, -0.14);
  letterDeskGroup.add(deskLampShade);

  const letterPlaqueTex = track(
    createPlaqueTexture('Love Letter', 'Tap to read my letter', maxAnisotropy, false),
  );
  const letterPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.3),
    track(new THREE.MeshStandardMaterial({ map: letterPlaqueTex, roughness: 0.5 })),
  );
  letterPlaque.position.set(0, 0.52, 0.37);
  letterDeskGroup.add(letterPlaque);

  const letterHitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 1.2, 0.8),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  letterHitMesh.position.y = 0.6;
  letterHitMesh.userData = { interactiveType: 'love_letter' };
  letterDeskGroup.add(letterHitMesh);
  interactiveMeshes.push(letterHitMesh);

  // Memory Jar Pedestal (Main Hall South-West)
  const jarGroup = new THREE.Group();
  jarGroup.position.set(-4.5, 0, 4.3);
  jarGroup.rotation.y = Math.PI * 0.25;
  group.add(jarGroup);

  const jarPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.92, 0.72),
    plinthMat,
  );
  jarPlinth.position.y = 0.46;
  jarPlinth.castShadow = true;
  jarPlinth.receiveShadow = false;
  jarGroup.add(jarPlinth);

  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xeef8ff,
      roughness: 0.08,
      metalness: 0.0,
      transparent: true,
      opacity: 0.42,
      transmission: 0.4,
    }),
  );
  const glassJar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.44, 18),
    glassMat,
  );
  glassJar.position.y = 1.14;
  jarGroup.add(glassJar);

  const corkMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb98d62, roughness: 0.88 }),
  );
  const corkLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.12, 0.07, 14),
    corkMat,
  );
  corkLid.position.y = 1.38;
  jarGroup.add(corkLid);

  const noteColors = [0xfda4af, 0xfde047, 0x93c5fd, 0xc4b5fd, 0x86efac];
  for (let i = 0; i < 9; i++) {
    const noteMat = track(
      new THREE.MeshStandardMaterial({
        color: noteColors[i % noteColors.length],
        roughness: 0.6,
      }),
    );
    const noteRoll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8),
      noteMat,
    );
    const a = i * 0.8;
    noteRoll.position.set(
      Math.cos(a) * 0.07,
      0.99 + Math.floor(i / 4) * 0.09,
      Math.sin(a) * 0.07,
    );
    noteRoll.rotation.set(0.35 + (i % 3) * 0.2, a, 0.4);
    jarGroup.add(noteRoll);
  }

  const jarPlaqueTex = track(
    createPlaqueTexture('Memory Jar', 'Tap to draw a sweet note', maxAnisotropy, false),
  );
  const jarPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.28),
    track(new THREE.MeshStandardMaterial({ map: jarPlaqueTex, roughness: 0.5 })),
  );
  jarPlaque.position.set(0, 0.62, 0.37);
  jarGroup.add(jarPlaque);

  const jarHitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 1.5, 0.85),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  jarHitMesh.position.y = 0.75;
  jarHitMesh.userData = { interactiveType: 'memory_jar' };
  jarGroup.add(jarHitMesh);
  interactiveMeshes.push(jarHitMesh);

  // ============================================================================
  // 2. EAST TIMELINE WALL ROOM (x: 7..19, z: -5..+5)
  // ============================================================================
  const tlMat = getThemeMaterials('classic');
  rooms.push({
    id: 'timeline-room',
    title: 'Timeline Wall',
    kind: 'timeline',
    theme: 'classic',
    center: { x: 13, z: 0 },
    bounds: { minX: 7.45, maxX: 18.45, minZ: -4.45, maxZ: 4.45 },
    teleportPos: { x: 10.5, z: 0 },
    danceCenter: { x: 13, z: 0 },
    songId: config.timelineSongId,
  });

  const tlFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(11.96, 9.96),
    tlMat.floorMat,
  );
  tlFloor.rotation.x = -Math.PI / 2;
  tlFloor.position.set(13.02, 0, 0);
  tlFloor.receiveShadow = true;
  tlFloor.userData = { isFloor: true, roomId: 'timeline-room' };
  floorHitMeshes.push(tlFloor);
  group.add(tlFloor);

  const tlCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(11.96, 9.96),
    tlMat.ceilingMat,
  );
  tlCeiling.rotation.x = Math.PI / 2;
  tlCeiling.position.set(13.02, WALL_H, 0);
  group.add(tlCeiling);
  applyStarCeilingIfEnabled('timeline-room', 13.02, 0, 11.96, 9.96, tlCeiling);

  // Timeline Room Walls (trimmed to avoid corner & seam intersections)
  addWallBox(11.7, WALL_H, 0.3, 13.15, WALL_H / 2, -5, tlMat.wallMat, 'timeline-room', 0, 1);
  addWallBox(11.7, WALL_H, 0.3, 13.15, WALL_H / 2, 5, tlMat.wallMat, 'timeline-room', 0, -1);
  addWallBox(0.3, WALL_H, 9.68, 19, WALL_H / 2, 0, tlMat.wallMat, 'timeline-room', -1, 0);
  addWallGoldTrims(11.68, 13.15, -4.85, 0);
  addWallGoldTrims(11.68, 13.15, 4.85, Math.PI);
  addWallGoldTrims(9.68, 18.85, 0, -Math.PI / 2);
  addDoorSign('Timeline Wall', 'Chronological Journey', 7.18, 3.86, 0, Math.PI / 2);

  // Chronologically sorted photos along North, East, South walls
  const allSortedPhotos = config.albums
    .flatMap((a) => a.photos)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  if (allSortedPhotos.length > 0) {
    const pathPoints: THREE.Vector3[] = [];
    const nCount = Math.ceil(allSortedPhotos.length * 0.4);
    const eCount = Math.max(1, Math.floor(allSortedPhotos.length * 0.2));
    const sCount = Math.max(0, allSortedPhotos.length - nCount - eCount);

    const tlPhotoW = allSortedPhotos.length > 10 ? 0.85 : 1.05;
    let idx = 0;

    for (let i = 0; i < nCount && idx < allSortedPhotos.length; i++, idx++) {
      const frac = nCount === 1 ? 0.5 : i / (nCount - 1);
      const px = 8.8 + frac * 8.4;
      const pPos = new THREE.Vector3(px, 1.85, -4.82);
      createFramedPhoto({
        photo: allSortedPhotos[idx],
        roomId: 'timeline-room',
        width: tlPhotoW,
        height: tlPhotoW,
        pos: pPos,
        rotY: 0,
        walkOffsetDist: 1.9,
        addSpotlight: i % 2 === 0,
      });
      pathPoints.push(new THREE.Vector3(px, 1.12, -4.8));
    }

    for (let i = 0; i < eCount && idx < allSortedPhotos.length; i++, idx++) {
      const frac = eCount === 1 ? 0.5 : i / (eCount - 1);
      const pz = -3.0 + frac * 6.0;
      const pPos = new THREE.Vector3(18.82, 1.85, pz);
      createFramedPhoto({
        photo: allSortedPhotos[idx],
        roomId: 'timeline-room',
        width: tlPhotoW,
        height: tlPhotoW,
        pos: pPos,
        rotY: -Math.PI / 2,
        walkOffsetDist: 1.9,
        addSpotlight: true,
      });
      pathPoints.push(new THREE.Vector3(18.8, 1.12, pz));
    }

    for (let i = 0; i < sCount && idx < allSortedPhotos.length; i++, idx++) {
      const frac = sCount === 1 ? 0.5 : i / (sCount - 1);
      const px = 17.2 - frac * 8.4;
      const pPos = new THREE.Vector3(px, 1.85, 4.82);
      createFramedPhoto({
        photo: allSortedPhotos[idx],
        roomId: 'timeline-room',
        width: tlPhotoW,
        height: tlPhotoW,
        pos: pPos,
        rotY: Math.PI,
        walkOffsetDist: 1.9,
        addSpotlight: i % 2 === 0,
      });
      pathPoints.push(new THREE.Vector3(px, 1.12, 4.8));
    }

    // Glowing timeline connecting ribbon + node orbs
    const glowLineMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffa6c1,
        emissive: new THREE.Color(0xff7aa8),
        emissiveIntensity: 1.15,
        roughness: 0.2,
      }),
    );

    if (pathPoints.length >= 2) {
      const curve = new THREE.CatmullRomCurve3(pathPoints, false, 'catmullrom', 0.12);
      const tubeGeo = track(new THREE.TubeGeometry(curve, pathPoints.length * 16, 0.028, 8, false));
      const tubeMesh = new THREE.Mesh(tubeGeo, glowLineMat);
      group.add(tubeMesh);
    }

    const nodeGeo = track(new THREE.SphereGeometry(0.06, 12, 10));
    for (const pt of pathPoints) {
      const orb = new THREE.Mesh(nodeGeo, glowLineMat);
      orb.position.copy(pt);
      group.add(orb);
    }
  }

  // ============================================================================
  // 3. WEST GALLERY HALLWAY & UNLIMITED ALBUM WING ROOMS
  // ============================================================================
  const numCols = Math.max(1, Math.ceil(config.albums.length / 2));
  const hallLength = numCols * 12;
  const hallEndX = -7 - hallLength;
  const hallCenterX = -7 - hallLength / 2;

  const hallFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(hallLength - 0.04, 3.96),
    mainMat.floorMat,
  );
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(hallCenterX - 0.02, 0, 0);
  hallFloor.receiveShadow = true;
  group.add(hallFloor);

  const hallCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(hallLength - 0.04, 3.96),
    mainMat.ceilingMat,
  );
  hallCeiling.rotation.x = Math.PI / 2;
  hallCeiling.position.set(hallCenterX - 0.02, WALL_H, 0);
  group.add(hallCeiling);

  // Far West end cap of hallway
  addWallBox(0.3, WALL_H, 3.68, hallEndX, WALL_H / 2, 0, mainMat.wallMat);

  for (let col = 0; col < numCols; col++) {
    const bayX = -13 - col * 12;
    const northAlbum = config.albums[col * 2];
    const southAlbum = config.albums[col * 2 + 1];

    // North Hallway wall (z = -2) with high lintel clearance
    if (northAlbum) {
      addWallBox(4.35, WALL_H, 0.3, bayX - 3.82, WALL_H / 2, -2, mainMat.wallMat);
      addWallBox(4.35, WALL_H, 0.3, bayX + 3.82, WALL_H / 2, -2, mainMat.wallMat);
      addWallBox(3.3, 0.62, 0.3, bayX, 3.89, -2, mainMat.wallMat);
      addDoorSign(northAlbum.title, `${northAlbum.photos.length} memories`, bayX, 3.86, -1.82, 0);
    } else {
      addWallBox(11.96, WALL_H, 0.3, bayX, WALL_H / 2, -2, mainMat.wallMat);
    }

    // South Hallway wall (z = +2) with high lintel clearance
    if (southAlbum) {
      addWallBox(4.35, WALL_H, 0.3, bayX - 3.82, WALL_H / 2, 2, mainMat.wallMat);
      addWallBox(4.35, WALL_H, 0.3, bayX + 3.82, WALL_H / 2, 2, mainMat.wallMat);
      addWallBox(3.3, 0.62, 0.3, bayX, 3.89, 2, mainMat.wallMat);
      addDoorSign(southAlbum.title, `${southAlbum.photos.length} memories`, bayX, 3.86, 1.82, Math.PI);
    } else {
      addWallBox(11.96, WALL_H, 0.3, bayX, WALL_H / 2, 2, mainMat.wallMat);
    }
  }

  // Build each Album Room (10m x 10m wing)
  config.albums.forEach((album, idx) => {
    const col = Math.floor(idx / 2);
    const isNorth = idx % 2 === 0;
    const bayX = -13 - col * 12;
    const cz = isNorth ? -7 : 7;
    const tm = getThemeMaterials(album.theme);

    rooms.push({
      id: album.id,
      title: album.title,
      kind: 'album',
      theme: album.theme,
      center: { x: bayX, z: cz },
      bounds: {
        minX: bayX - 4.45,
        maxX: bayX + 4.45,
        minZ: cz - 4.45,
        maxZ: cz + 4.45,
      },
      teleportPos: { x: bayX, z: isNorth ? -5.5 : 5.5 },
      danceCenter: { x: bayX, z: cz },
      songId: album.songId,
    });

    const rFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(9.96, 9.96),
      tm.floorMat,
    );
    rFloor.rotation.x = -Math.PI / 2;
    rFloor.position.set(bayX, 0, cz + (isNorth ? -0.02 : 0.02));
    rFloor.receiveShadow = true;
    rFloor.userData = { isFloor: true, roomId: album.id };
    floorHitMeshes.push(rFloor);
    group.add(rFloor);

    const rCeiling = new THREE.Mesh(
      new THREE.PlaneGeometry(9.96, 9.96),
      tm.ceilingMat,
    );
    rCeiling.rotation.x = Math.PI / 2;
    rCeiling.position.set(bayX, WALL_H, cz + (isNorth ? -0.02 : 0.02));
    group.add(rCeiling);
    applyStarCeilingIfEnabled(
      album.id,
      bayX,
      cz + (isNorth ? -0.02 : 0.02),
      9.96,
      9.96,
      rCeiling,
    );

    decorateRoomTheme(album.theme, bayX, cz, 5, 5);

    // 3 interior walls + front doorway side walls (trimmed to prevent corner intersections)
    const backZ = isNorth ? cz - 5 : cz + 5;
    const frontZ = isNorth ? cz + 5 : cz - 5;
    const backNormalZ = isNorth ? 1 : -1;

    addWallBox(10, WALL_H, 0.3, bayX, WALL_H / 2, backZ, tm.wallMat, album.id, 0, backNormalZ);
    addWallBox(0.3, WALL_H, 9.68, bayX - 5, WALL_H / 2, cz, tm.wallMat, album.id, 1, 0);
    addWallBox(0.3, WALL_H, 9.68, bayX + 5, WALL_H / 2, cz, tm.wallMat, album.id, -1, 0);

    addWallGoldTrims(9.68, bayX, isNorth ? backZ + 0.15 : backZ - 0.15, isNorth ? 0 : Math.PI);
    addWallGoldTrims(9.68, bayX - 4.85, cz, Math.PI / 2);
    addWallGoldTrims(9.68, bayX + 4.85, cz, -Math.PI / 2);

    // Front wall gaps around doorway (doorway opening width 3.3m)
    addWallBox(3.2, WALL_H, 0.3, bayX - 3.25, WALL_H / 2, frontZ, tm.wallMat);
    addWallBox(3.2, WALL_H, 0.3, bayX + 3.25, WALL_H / 2, frontZ, tm.wallMat);

    // Distribute unlimited photos across Left, Back, Right walls
    const count = album.photos.length;
    if (count > 0) {
      const frameSize = count <= 6 ? 1.16 : count <= 12 ? 0.94 : 0.74;
      const leftCount = Math.ceil(count / 3);
      const backCount = Math.ceil((count - leftCount) / 2);
      const rightCount = Math.max(0, count - leftCount - backCount);

      let pIdx = 0;

      // Left wall (x = bayX - 4.82)
      for (let i = 0; i < leftCount && pIdx < count; i++, pIdx++) {
        const frac = leftCount === 1 ? 0.5 : i / (leftCount - 1);
        const pz = cz - 3.2 + frac * 6.4;
        createFramedPhoto({
          photo: album.photos[pIdx],
          roomId: album.id,
          width: frameSize,
          height: frameSize,
          pos: new THREE.Vector3(bayX - 4.82, 1.75, pz),
          rotY: Math.PI / 2,
          walkOffsetDist: 2.0,
          addSpotlight: i === 0,
        });
      }

      // Back wall (z = backZ +- 0.18)
      const backWallZ = isNorth ? backZ + 0.18 : backZ - 0.18;
      const backRotY = isNorth ? 0 : Math.PI;
      for (let i = 0; i < backCount && pIdx < count; i++, pIdx++) {
        const frac = backCount === 1 ? 0.5 : i / (backCount - 1);
        const px = bayX - 3.2 + frac * 6.4;
        createFramedPhoto({
          photo: album.photos[pIdx],
          roomId: album.id,
          width: frameSize,
          height: frameSize,
          pos: new THREE.Vector3(px, 1.75, backWallZ),
          rotY: backRotY,
          walkOffsetDist: 2.0,
          addSpotlight: i === 0,
        });
      }

      // Right wall (x = bayX + 4.82)
      for (let i = 0; i < rightCount && pIdx < count; i++, pIdx++) {
        const frac = rightCount === 1 ? 0.5 : i / (rightCount - 1);
        const pz = cz - 3.2 + frac * 6.4;
        createFramedPhoto({
          photo: album.photos[pIdx],
          roomId: album.id,
          width: frameSize,
          height: frameSize,
          pos: new THREE.Vector3(bayX + 4.82, 1.75, pz),
          rotY: -Math.PI / 2,
          walkOffsetDist: 2.0,
          addSpotlight: i === 0,
        });
      }
    }
  });

  // ============================================================================
  // 3B. GOLDEN DOOR & SECRET HEART ROOM (North-East off Main Hall: x: 1.8..8.2, z: -14..-7)
  // ============================================================================
  let secretUnlocked = false;
  const goldenDoorPos = new THREE.Vector3(5.0, 0, -6.92);

  rooms.push({
    id: 'secret-room',
    title: 'Secret Garden of Hearts',
    kind: 'secret',
    theme: 'starry',
    center: { x: 5.0, z: -10.5 },
    bounds: { minX: 2.35, maxX: 7.65, minZ: -13.45, maxZ: -7.45 },
    teleportPos: { x: 5.0, z: -8.8 },
    danceCenter: { x: 5.0, z: -10.5 },
    songId: config.yesMomentSongId,
  });

  const secretFloorTex = track(
    createFloorTexture(maxAnisotropy, '#291423', 'rgba(232, 190, 110, 0.25)'),
  );
  const secretFloorMat = track(
    new THREE.MeshPhysicalMaterial({
      map: secretFloorTex,
      roughness: 0.3,
      metalness: 0.08,
      clearcoat: 0.25,
      envMapIntensity: 0.35,
    }),
  );
  const secretWallTex = track(
    createWallTexture('#2D1528', maxAnisotropy, '#1F0C1B'),
  );
  const secretWallMat = track(
    new THREE.MeshStandardMaterial({
      map: secretWallTex,
      roughness: 0.84,
      metalness: 0.03,
    }),
  );

  const secretFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 7.0),
    secretFloorMat,
  );
  secretFloor.rotation.x = -Math.PI / 2;
  secretFloor.position.set(5.0, 0, -10.5);
  secretFloor.receiveShadow = true;
  secretFloor.userData = { isFloor: true, roomId: 'secret-room' };
  floorHitMeshes.push(secretFloor);
  group.add(secretFloor);

  const secretCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 7.0),
    track(
      new THREE.MeshStandardMaterial({
        color: 0x160915,
        roughness: 0.9,
      }),
    ),
  );
  secretCeiling.rotation.x = Math.PI / 2;
  secretCeiling.position.set(5.0, WALL_H, -10.5);
  group.add(secretCeiling);
  applyStarCeilingIfEnabled('secret-room', 5.0, -10.5, 6.4, 7.0, secretCeiling);

  // Secret Room Walls (North, West, East)
  addWallBox(6.4, WALL_H, 0.3, 5.0, WALL_H / 2, -14.0, secretWallMat, 'secret-room', 0, 1);
  addWallBox(0.3, WALL_H, 7.0, 1.8, WALL_H / 2, -10.5, secretWallMat, 'secret-room', 1, 0);
  addWallBox(0.3, WALL_H, 7.0, 8.2, WALL_H / 2, -10.5, secretWallMat, 'secret-room', -1, 0);
  addWallBox(2.3, WALL_H, 0.3, 2.95, WALL_H / 2, -7.0, secretWallMat);
  addWallBox(2.3, WALL_H, 0.3, 7.05, WALL_H / 2, -7.0, secretWallMat);

  addWallGoldTrims(6.0, 5.0, -13.85, 0);
  addWallGoldTrims(6.6, 1.95, -10.5, Math.PI / 2);
  addWallGoldTrims(6.6, 8.05, -10.5, -Math.PI / 2);

  // Golden Door Frame & Hinged Leaf on Main Hall North Wall (x = 5.0, z = -6.92)
  const goldenDoorFrame = new THREE.Group();
  goldenDoorFrame.position.copy(goldenDoorPos);
  group.add(goldenDoorFrame);

  for (const sx of [-0.94, 0.94]) {
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 2.84, 0.34),
      goldMat,
    );
    pillar.position.set(sx, 1.42, 0);
    goldenDoorFrame.add(pillar);
  }
  const archTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.04, 0.18, 0.36),
    goldMat,
  );
  archTop.position.set(0, 2.84, 0);
  goldenDoorFrame.add(archTop);

  addDoorSign('Golden Door', '100% Love Meter', 5.0, 3.22, -6.82, 0);

  const goldenDoorPivot = new THREE.Group();
  goldenDoorPivot.position.set(-0.82, 0, -0.02);
  goldenDoorFrame.add(goldenDoorPivot);

  const goldenDoorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6be63,
      roughness: 0.26,
      metalness: 0.85,
      emissive: new THREE.Color(0x9a6d1a),
      emissiveIntensity: 0.16,
    }),
  );
  const goldenDoorLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(1.64, 2.72, 0.1),
    goldenDoorMat,
  );
  goldenDoorLeaf.position.set(0.82, 1.36, 0);
  goldenDoorLeaf.castShadow = true;
  goldenDoorPivot.add(goldenDoorLeaf);

  const keyholeHeart = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        emissive: new THREE.Color(0xf472b6),
        emissiveIntensity: 1.2,
        roughness: 0.2,
      }),
    ),
  );
  keyholeHeart.position.set(0.82, 1.45, 0.08);
  goldenDoorPivot.add(keyholeHeart);

  const goldenDoorHitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 2.75, 0.32),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  goldenDoorHitMesh.position.set(5.0, 1.38, -6.86);
  goldenDoorHitMesh.userData = { interactiveType: 'golden_door' };
  group.add(goldenDoorHitMesh);
  interactiveMeshes.push(goldenDoorHitMesh);

  // Secret Room Special Plaque ("{recipientName}, you are my favorite person")
  const secretPlaqueCanvas = document.createElement('canvas');
  secretPlaqueCanvas.width = 1024;
  secretPlaqueCanvas.height = 512;
  drawSecretRoomMessageCanvas(
    secretPlaqueCanvas,
    config.recipientName,
    'you are my favorite person',
    'Secret Garden of Hearts',
  );
  const secretPlaqueTex = track(new THREE.CanvasTexture(secretPlaqueCanvas));
  secretPlaqueTex.colorSpace = THREE.SRGBColorSpace;
  secretPlaqueTex.anisotropy = maxAnisotropy;

  const secretPlaqueFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.66, 0.08),
    goldMat,
  );
  secretPlaqueFrame.position.set(5.0, 1.55, -13.8);
  group.add(secretPlaqueFrame);

  const secretPlaqueFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.04, 1.5),
    track(
      new THREE.MeshStandardMaterial({
        map: secretPlaqueTex,
        roughness: 0.4,
        emissive: new THREE.Color(0xffe6f0),
        emissiveMap: secretPlaqueTex,
        emissiveIntensity: 0.14,
      }),
    ),
  );
  secretPlaqueFace.position.set(5.0, 1.55, -13.75);
  group.add(secretPlaqueFace);

  // Heart-Shaped 3D Light Show in the Secret Room
  const secretLight = new THREE.PointLight(0xff84b8, 1.15, 10, 2);
  secretLight.position.set(5.0, 3.1, -11.2);
  group.add(secretLight);

  const heartBulbCount = 30;
  const heartBulbGeo = track(new THREE.SphereGeometry(0.065, 10, 8));
  const heartBulbMat = track(
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  const secretHeartBulbs = new THREE.InstancedMesh(
    heartBulbGeo,
    heartBulbMat,
    heartBulbCount,
  );
  secretHeartBulbs.frustumCulled = false;
  const bulbColorTmp = new THREE.Color();
  for (let i = 0; i < heartBulbCount; i++) {
    const t = (i / heartBulbCount) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3) * 0.068;
    const hy =
      (13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)) *
      0.064;
    _dummyObj.position.set(5.0 + hx, 2.95 + hy, -13.45);
    _dummyObj.rotation.set(0, 0, 0);
    _dummyObj.scale.setScalar(1);
    _dummyObj.updateMatrix();
    secretHeartBulbs.setMatrixAt(i, _dummyObj.matrix);
    bulbColorTmp.setHSL(0.92 + (i % 5) * 0.025, 0.9, 0.72);
    secretHeartBulbs.setColorAt(i, bulbColorTmp);
  }
  secretHeartBulbs.instanceMatrix.needsUpdate = true;
  if (secretHeartBulbs.instanceColor) {
    secretHeartBulbs.instanceColor.needsUpdate = true;
  }
  group.add(secretHeartBulbs);

  const secretBeamGroup = new THREE.Group();
  secretBeamGroup.position.set(5.0, 2.95, -13.48);
  group.add(secretBeamGroup);
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffa6cb,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const beamGeo = track(new THREE.PlaneGeometry(0.45, 3.4));
  for (let b = 0; b < 6; b++) {
    const ray = new THREE.Mesh(beamGeo, beamMat);
    ray.rotation.z = (b / 6) * Math.PI;
    secretBeamGroup.add(ray);
  }

  const secretOrbCount = 24;
  const secretOrbMesh = new THREE.InstancedMesh(
    track(new THREE.SphereGeometry(0.042, 7, 7)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0xffcce0,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
      }),
    ),
    secretOrbCount,
  );
  secretOrbMesh.frustumCulled = false;
  group.add(secretOrbMesh);

  // Load main-hall textures immediately; other rooms lazy-load when visited/viewed
  ensureRoomTexturesLoaded('main-hall');

  // ============================================================================
  // 4. PLACEABLE 3D ITEMS SYSTEM (9 Item Types + Drag Selection Ring)
  // ============================================================================
  const placedItemsGroup = new THREE.Group();
  group.add(placedItemsGroup);

  const placedItemRoots = new Map<string, THREE.Group>();
  const placedItemHitMeshes: THREE.Mesh[] = [];
  let selectedItemId: string | null = null;

  const selectionRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xc83258,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    }),
  );
  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.54, 28),
    selectionRingMat,
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.visible = false;
  group.add(selectionRing);

  const buildPlaceableItemGroup = (item: PlacedItem): THREE.Group => {
    const root = new THREE.Group();
    root.position.set(item.x, item.y, item.z);
    root.rotation.y = item.rotY;

    const petalRoseMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe66487, roughness: 0.55 }),
    );
    const stemMat = track(
      new THREE.MeshStandardMaterial({ color: 0x3b6e42, roughness: 0.75 }),
    );
    const teddyMat = track(
      new THREE.MeshStandardMaterial({ color: 0xb97c4c, roughness: 0.9 }),
    );
    const teddySnoutMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe7c5a1, roughness: 0.85 }),
    );
    const flameMat = track(
      new THREE.MeshBasicMaterial({ color: 0xffc04d }),
    );
    const candleWaxMat = track(
      new THREE.MeshStandardMaterial({ color: 0xfbf3e2, roughness: 0.55 }),
    );

    const addPart = (mesh: THREE.Mesh) => {
      mesh.castShadow = true;
      mesh.userData = {
        isPlacedItem: true,
        placedItemId: item.id,
        roomId: item.roomId,
      };
      root.add(mesh);
      placedItemHitMeshes.push(mesh);
    };

    const t: PlaceableItemType = item.type;

    if (t === 'flowers') {
      const vase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.19, 0.42, 14),
        plinthMat,
      );
      vase.position.y = 0.21;
      addPart(vase);

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 8, 8),
          stemMat,
        );
        leaf.position.set(Math.cos(ang) * 0.14, 0.48, Math.sin(ang) * 0.14);
        addPart(leaf);

        const bloom = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 10, 8),
          petalRoseMat,
        );
        bloom.position.set(
          Math.cos(ang) * 0.11,
          0.59 + (i % 2) * 0.05,
          Math.sin(ang) * 0.11,
        );
        addPart(bloom);
      }
      const centerBloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 10, 8),
        petalRoseMat,
      );
      centerBloom.position.set(0, 0.65, 0);
      addPart(centerBloom);
    } else if (t === 'candles') {
      const holder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.26, 0.04, 16),
        goldMat,
      );
      holder.position.y = 0.02;
      addPart(holder);

      const offsets = [
        [0, 0.36, 0],
        [-0.1, 0.26, 0.07],
        [0.1, 0.2, -0.06],
      ];
      for (const [cx, ch, cz] of offsets) {
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, ch, 12),
          candleWaxMat,
        );
        cyl.position.set(cx, 0.04 + ch / 2, cz);
        addPart(cyl);

        const flame = new THREE.Mesh(
          new THREE.SphereGeometry(0.024, 8, 8),
          flameMat,
        );
        flame.scale.set(0.8, 1.6, 0.8);
        flame.position.set(cx, 0.04 + ch + 0.035, cz);
        addPart(flame);
      }
    } else if (t === 'fairy_lights') {
      const wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 2.2, 8),
        darkFrameMat,
      );
      wire.rotation.z = Math.PI / 2;
      wire.position.y = 0.22;
      addPart(wire);

      for (let i = -4; i <= 4; i++) {
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.042, 8, 8),
          warmLampMat,
        );
        const sag = Math.cos((i / 4) * (Math.PI / 2)) * 0.14;
        bulb.position.set(i * 0.24, 0.18 - sag, 0.02);
        addPart(bulb);
      }
    } else if (t === 'balloons') {
      const colors = [0xf472b6, 0xfb7185, 0xfde047];
      const offsets = [
        [0, 1.35, 0],
        [-0.22, 1.2, 0.1],
        [0.2, 1.24, -0.08],
      ];
      offsets.forEach(([bx, by, bz], idx) => {
        const bMat = track(
          new THREE.MeshPhysicalMaterial({
            color: colors[idx],
            roughness: 0.18,
            clearcoat: 0.85,
          }),
        );
        const balloon = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 14, 12),
          bMat,
        );
        balloon.scale.set(1, 1.18, 1);
        balloon.position.set(bx, by, bz);
        addPart(balloon);

        const string = new THREE.Mesh(
          new THREE.CylinderGeometry(0.005, 0.005, by, 6),
          plinthMat,
        );
        string.position.set(bx * 0.4, by / 2, bz * 0.4);
        addPart(string);
      });
      const weight = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 0.08, 10),
        goldMat,
      );
      weight.position.y = 0.04;
      addPart(weight);
    } else if (t === 'teddy_bear') {
      const torso = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 14, 12),
        teddyMat,
      );
      torso.scale.set(1, 1.15, 0.9);
      torso.position.y = 0.26;
      addPart(torso);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 14, 12),
        teddyMat,
      );
      head.position.y = 0.56;
      addPart(head);

      const snout = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 10, 8),
        teddySnoutMat,
      );
      snout.position.set(0, 0.52, 0.14);
      addPart(snout);

      for (const sx of [-0.13, 0.13]) {
        const ear = new THREE.Mesh(
          new THREE.SphereGeometry(0.065, 10, 8),
          teddyMat,
        );
        ear.position.set(sx, 0.7, 0);
        addPart(ear);

        const leg = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.065, 0.14, 6, 8),
          teddyMat,
        );
        leg.rotation.x = Math.PI / 2;
        leg.position.set(sx * 1.1, 0.09, 0.16);
        addPart(leg);
      }

      const heart = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 10, 8),
        roseHeartFrameMat,
      );
      heart.scale.set(1.1, 1.0, 0.6);
      heart.position.set(0, 0.28, 0.22);
      addPart(heart);
    } else if (t === 'couple_bench') {
      const cushionMat = track(
        new THREE.MeshStandardMaterial({ color: 0xeadcd1, roughness: 0.75 }),
      );
      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.12, 0.64),
        cushionMat,
      );
      seat.position.y = 0.42;
      addPart(seat);

      const back = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.48, 0.12),
        oakMat,
      );
      back.position.set(0, 0.68, -0.26);
      addPart(back);

      for (const lx of [-0.78, 0.78]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 0.38, 0.56),
          oakMat,
        );
        leg.position.set(lx, 0.19, 0);
        addPart(leg);
      }
    } else if (t === 'heart_neon') {
      const legacyNeon =
        typeof atob === 'function' ? atob('VGhlbyArIEx1bmE=').toLowerCase() : '';
      const rawText = item.text?.trim();
      const neonLabel =
        rawText && (!legacyNeon || rawText.toLowerCase() !== legacyNeon)
          ? rawText
          : `${config.proposerName} + ${config.recipientName}`;
      const neonTex = track(
        createNeonTextTexture(neonLabel, maxAnisotropy),
      );
      const backPlate = new THREE.Mesh(
        new THREE.BoxGeometry(1.56, 0.96, 0.05),
        darkFrameMat,
      );
      backPlate.userData = {
        isPlacedItem: true,
        placedItemId: item.id,
        roomId: item.roomId,
      };
      root.add(backPlate);
      placedItemHitMeshes.push(backPlate);

      const neonFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.48, 0.88),
        track(
          new THREE.MeshStandardMaterial({
            map: neonTex,
            emissive: new THREE.Color(0xff80b5),
            emissiveMap: neonTex,
            emissiveIntensity: 1.5,
            roughness: 0.25,
          }),
        ),
      );
      neonFace.position.z = 0.032;
      neonFace.userData = {
        isPlacedItem: true,
        placedItemId: item.id,
        roomId: item.roomId,
      };
      root.add(neonFace);
      placedItemHitMeshes.push(neonFace);
    } else if (t === 'polaroid_string') {
      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 2.0, 6),
        walnutMat,
      );
      cord.rotation.z = Math.PI / 2;
      cord.position.y = 0.22;
      addPart(cord);

      for (let i = -2; i <= 2; i++) {
        const card = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.3, 0.02),
          whiteFrameMat,
        );
        card.position.set(i * 0.4, 0.04, 0.02);
        card.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.06;
        addPart(card);

        const inner = new THREE.Mesh(
          new THREE.PlaneGeometry(0.19, 0.19),
          petalRoseMat,
        );
        inner.position.set(i * 0.4, 0.06, 0.033);
        inner.rotation.z = card.rotation.z;
        addPart(inner);
      }
    } else if (t === 'rug') {
      const rugTex = track(createRugTexture(maxAnisotropy));
      const rugMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.022, 1.85),
        track(
          new THREE.MeshStandardMaterial({
            map: rugTex,
            roughness: 0.92,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          }),
        ),
      );
      rugMesh.position.y = 0.014;
      rugMesh.castShadow = false;
      rugMesh.receiveShadow = false;
      rugMesh.userData = {
        isPlacedItem: true,
        placedItemId: item.id,
        roomId: item.roomId,
      };
      root.add(rugMesh);
      placedItemHitMeshes.push(rugMesh);
    } else if (t === 'marigold_garland') {
      const garland = buildMarigoldGarlandGroup(2.15, 0.34);
      garland.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          m.userData = {
            isPlacedItem: true,
            placedItemId: item.id,
            roomId: item.roomId,
          };
          placedItemHitMeshes.push(m);
        }
      });
      root.add(garland);
    } else if (t === 'alpona_rug') {
      const alpTex = track(createAlponaRugTexture(maxAnisotropy));
      const alpMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 0.02, 1.85),
        track(
          new THREE.MeshStandardMaterial({
            map: alpTex,
            roughness: 0.9,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          }),
        ),
      );
      alpMesh.position.y = 0.014;
      alpMesh.castShadow = false;
      alpMesh.receiveShadow = false;
      alpMesh.userData = {
        isPlacedItem: true,
        placedItemId: item.id,
        roomId: item.roomId,
      };
      root.add(alpMesh);
      placedItemHitMeshes.push(alpMesh);
    } else if (t === 'brass_lamp') {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 0.08, 16),
        brassMat,
      );
      base.position.y = 0.04;
      addPart(base);

      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.058, 0.72, 12),
        brassMat,
      );
      pole.position.y = 0.44;
      addPart(pole);

      const tier = new THREE.Mesh(
        new THREE.CylinderGeometry(0.21, 0.09, 0.075, 16),
        brassMat,
      );
      tier.position.y = 0.82;
      addPart(tier);

      const topTip = new THREE.Mesh(
        new THREE.ConeGeometry(0.05, 0.16, 10),
        brassMat,
      );
      topTip.position.y = 0.94;
      addPart(topTip);

      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const fl = new THREE.Mesh(diyaFlameGeo, diyaFlameMat);
        fl.scale.set(0.75, 1.5, 0.75);
        fl.position.set(Math.cos(ang) * 0.17, 0.89, Math.sin(ang) * 0.17);
        root.add(fl);
        placedFlickerFlames.push({
          mesh: fl,
          baseScaleY: 1.5,
          phase: i * 1.25,
        });
      }
    } else if (t === 'diya_set') {
      const tray = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.34, 0.03, 18),
        brassMat,
      );
      tray.position.y = 0.015;
      addPart(tray);

      const spots = [
        [0, 0],
        [-0.18, 0.1],
        [0.18, 0.1],
        [-0.14, -0.15],
        [0.14, -0.15],
      ];
      spots.forEach(([dx, dz], i) => {
        const diya = new THREE.Mesh(
          new THREE.CylinderGeometry(0.075, 0.045, 0.045, 10),
          terracottaMat,
        );
        diya.position.set(dx, 0.05, dz);
        addPart(diya);

        const fl = new THREE.Mesh(diyaFlameGeo, diyaFlameMat);
        fl.scale.set(0.65, 1.35, 0.65);
        fl.position.set(dx, 0.095, dz);
        root.add(fl);
        placedFlickerFlames.push({
          mesh: fl,
          baseScaleY: 1.35,
          phase: i * 1.4,
        });
      });
    } else if (t === 'dolna') {
      // Flower-decorated wooden Bengali dolna (swing)
      for (const sx of [-0.78, 0.78]) {
        for (const legAngle of [-0.22, 0.22]) {
          const leg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.036, 0.042, 1.82, 10),
            walnutMat,
          );
          leg.position.set(sx, 0.88, Math.sin(legAngle) * 0.36);
          leg.rotation.x = legAngle;
          addPart(leg);
        }
      }
      const topBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 1.72, 12),
        walnutMat,
      );
      topBar.rotation.z = Math.PI / 2;
      topBar.position.y = 1.76;
      addPart(topBar);

      const topGarland = buildMarigoldGarlandGroup(1.56, 0.22);
      topGarland.position.set(0, 1.74, 0.06);
      root.add(topGarland);

      for (const sx of [-0.52, 0.52]) {
        const rope = new THREE.Mesh(
          new THREE.CylinderGeometry(0.012, 0.012, 1.3, 6),
          brassMat,
        );
        rope.position.set(sx, 1.1, 0);
        addPart(rope);

        for (let f = 0; f < 4; f++) {
          const fl = new THREE.Mesh(
            marigoldBloomGeo,
            f % 2 === 0 ? marigoldOrangeMat : marigoldYellowMat,
          );
          fl.scale.setScalar(0.75);
          fl.position.set(sx, 0.65 + f * 0.28, 0.02);
          root.add(fl);
        }
      }

      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.08, 0.52),
        walnutMat,
      );
      seat.position.y = 0.45;
      addPart(seat);

      const cushion = new THREE.Mesh(
        new THREE.BoxGeometry(1.06, 0.07, 0.44),
        crimsonClothMat,
      );
      cushion.position.y = 0.51;
      addPart(cushion);
    } else if (t === 'rickshaw') {
      // Vintage painted Bangladeshi cycle rickshaw prop
      const tireMat = track(
        new THREE.MeshStandardMaterial({ color: 0x1f2024, roughness: 0.75 }),
      );
      const tealPaintMat = track(
        new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 }),
      );
      const wheelGeo = track(new THREE.TorusGeometry(0.26, 0.032, 8, 20));

      const addWheel = (wx: number, wy: number, wz: number) => {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.rotation.y = Math.PI / 2;
        w.position.set(wx, wy, wz);
        addPart(w);
        const hub = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10),
          brassMat,
        );
        hub.rotation.z = Math.PI / 2;
        hub.position.set(wx, wy, wz);
        addPart(hub);
      };
      addWheel(0, 0.28, 0.62); // front wheel
      addWheel(-0.46, 0.28, -0.35); // rear left
      addWheel(0.46, 0.28, -0.35); // rear right

      const rearAxle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.94, 8),
        brassMat,
      );
      rearAxle.rotation.z = Math.PI / 2;
      rearAxle.position.set(0, 0.28, -0.35);
      addPart(rearAxle);

      const frameBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.07, 1.05),
        tealPaintMat,
      );
      frameBar.position.set(0, 0.34, 0.14);
      addPart(frameBar);

      const carriage = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.36, 0.68),
        crimsonClothMat,
      );
      carriage.position.set(0, 0.5, -0.34);
      addPart(carriage);

      const trimStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.07, 0.7),
        marigoldYellowMat,
      );
      trimStrip.position.set(0, 0.4, -0.34);
      addPart(trimStrip);

      const seatCushion = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.09, 0.44),
        marigoldOrangeMat,
      );
      seatCushion.position.set(0, 0.68, -0.26);
      addPart(seatCushion);

      // Folding painted hood canopy
      const canopy = new THREE.Mesh(
        new THREE.CylinderGeometry(
          0.48,
          0.48,
          0.86,
          12,
          1,
          false,
          0,
          Math.PI * 0.92,
        ),
        crimsonClothMat,
      );
      canopy.rotation.z = Math.PI / 2;
      canopy.rotation.x = -0.35;
      canopy.position.set(0, 1.04, -0.44);
      addPart(canopy);

      const canopyBorder = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.05, 0.05),
        marigoldYellowMat,
      );
      canopyBorder.position.set(0, 1.38, -0.14);
      addPart(canopyBorder);

      // Front fork, handlebar, headlight & cycle saddle
      const fork = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.66, 8),
        tealPaintMat,
      );
      fork.position.set(0, 0.58, 0.56);
      fork.rotation.x = 0.24;
      addPart(fork);

      const handlebar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.52, 8),
        brassMat,
      );
      handlebar.rotation.z = Math.PI / 2;
      handlebar.position.set(0, 0.9, 0.49);
      addPart(handlebar);

      const headlight = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        warmLampMat,
      );
      headlight.position.set(0, 0.78, 0.56);
      addPart(headlight);

      const saddle = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.06, 0.24),
        walnutMat,
      );
      saddle.position.set(0, 0.72, 0.2);
      addPart(saddle);
    }

    return root;
  };

  const syncPlacedItems = (items: PlacedItem[]) => {
    placedItemHitMeshes.length = 0;
    placedFlickerFlames.length = 0;
    placedItemRoots.clear();
    while (placedItemsGroup.children.length > 0) {
      const child = placedItemsGroup.children[0];
      placedItemsGroup.remove(child);
    }

    for (const item of items) {
      const root = buildPlaceableItemGroup(item);
      placedItemRoots.set(item.id, root);
      placedItemsGroup.add(root);
    }

    if (selectedItemId && placedItemRoots.has(selectedItemId)) {
      const r = placedItemRoots.get(selectedItemId)!;
      selectionRing.position.set(r.position.x, 0.025, r.position.z);
      selectionRing.visible = true;
    } else {
      selectionRing.visible = false;
    }
  };

  syncPlacedItems(config.placedItems);

  const updatePlacedItemTransform = (
    itemId: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
  ) => {
    const root = placedItemRoots.get(itemId);
    if (!root) return;
    root.position.set(x, y, z);
    root.rotation.y = rotY;
    if (selectedItemId === itemId) {
      selectionRing.position.set(x, 0.025, z);
      selectionRing.visible = true;
    }
  };

  const setSelectedPlacedItem = (itemId: string | null) => {
    selectedItemId = itemId;
    if (itemId && placedItemRoots.has(itemId)) {
      const r = placedItemRoots.get(itemId)!;
      selectionRing.position.set(r.position.x, 0.025, r.position.z);
      selectionRing.visible = true;
    } else {
      selectionRing.visible = false;
    }
  };

  // ============================================================================
  // 5. FLOATING HEARTS + ATMOSPHERIC PARTICLES (PETALS / SNOW / FIREFLIES)
  // ============================================================================
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.08);
  heartShape.bezierCurveTo(-0.09, -0.01, -0.1, 0.07, -0.045, 0.08);
  heartShape.bezierCurveTo(-0.015, 0.085, 0, 0.055, 0, 0.045);
  heartShape.bezierCurveTo(0, 0.055, 0.015, 0.085, 0.045, 0.08);
  heartShape.bezierCurveTo(0.1, 0.07, 0.09, -0.01, 0, -0.08);

  const heartGeo = track(
    new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }),
  );
  heartGeo.center();

  const heartPalette = [0xf472b6, 0xfb7185, 0xe11d48, 0xf9a8d4];
  const heartMats = heartPalette.map((hex) =>
    track(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.32,
        metalness: 0.05,
        emissive: new THREE.Color(hex),
        emissiveIntensity: 0.2,
      }),
    ),
  );

  const heartsGroup = new THREE.Group();
  heartsGroup.visible = false;
  group.add(heartsGroup);

  const heartParticles: HeartParticle[] = [];
  for (let i = 0; i < 48; i++) {
    const mesh = new THREE.Mesh(heartGeo, heartMats[i % heartMats.length]);
    mesh.scale.setScalar(0.7 + Math.random() * 0.9);
    const offsetX = (Math.random() - 0.5) * 4.2;
    const offsetZ = (Math.random() - 0.5) * 2.8;
    const y = 0.2 + Math.random() * 3.4;
    mesh.position.set(offsetX, y, offsetZ);
    heartsGroup.add(mesh);

    heartParticles.push({
      mesh,
      offsetX,
      offsetZ,
      y,
      speedY: 0.45 + Math.random() * 0.65,
      swayFreq: 1.2 + Math.random() * 1.4,
      swayAmp: 0.12 + Math.random() * 0.25,
      rotSpeed: (Math.random() - 0.5) * 2.2,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Atmospheric Particle Pool (Petals / Snow / Fireflies)
  const atmoGroup = new THREE.Group();
  group.add(atmoGroup);

  const petalMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf9a8d4,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    }),
  );
  const snowMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const fireflyMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
    }),
  );
  const atmoGeo = track(new THREE.SphereGeometry(0.032, 6, 6));
  const atmoParticles: AtmoParticle[] = [];
  for (let i = 0; i < 90; i++) {
    const mesh = new THREE.Mesh(atmoGeo, petalMat);
    atmoGroup.add(mesh);
    atmoParticles.push({
      mesh,
      offsetX: (Math.random() - 0.5) * 11,
      offsetZ: (Math.random() - 0.5) * 11,
      y: 0.2 + Math.random() * 3.8,
      speedY: 0.35 + Math.random() * 0.45,
      swayFreq: 0.8 + Math.random() * 1.2,
      swayAmp: 0.25 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Round Ballroom Floor Glow & Twinkling Fairy Lights for Romantic Dance
  const glowTexCanvas = document.createElement('canvas');
  glowTexCanvas.width = 256;
  glowTexCanvas.height = 256;
  const gCtx = glowTexCanvas.getContext('2d')!;
  const gGrad = gCtx.createRadialGradient(128, 128, 8, 128, 128, 124);
  gGrad.addColorStop(0, 'rgba(255, 224, 178, 0.88)');
  gGrad.addColorStop(0.42, 'rgba(255, 182, 206, 0.45)');
  gGrad.addColorStop(0.75, 'rgba(255, 182, 206, 0.14)');
  gGrad.addColorStop(1, 'rgba(255, 182, 206, 0)');
  gCtx.fillStyle = gGrad;
  gCtx.fillRect(0, 0, 256, 256);
  const danceGlowTex = track(new THREE.CanvasTexture(glowTexCanvas));
  danceGlowTex.colorSpace = THREE.SRGBColorSpace;

  const danceFloorGlowMat = track(
    new THREE.MeshBasicMaterial({
      map: danceGlowTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const danceFloorGlowMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(3.4, 3.4)),
    danceFloorGlowMat,
  );
  danceFloorGlowMesh.rotation.x = -Math.PI / 2;
  danceFloorGlowMesh.position.set(0, 0.018, 2.75);
  danceFloorGlowMesh.visible = false;
  group.add(danceFloorGlowMesh);

  const danceFairyCount = 36;
  const danceFairyMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffe8b0,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const danceFairyGeo = track(new THREE.SphereGeometry(0.036, 6, 6));
  const danceFairyMesh = new THREE.InstancedMesh(
    danceFairyGeo,
    danceFairyMat,
    danceFairyCount,
  );
  danceFairyMesh.frustumCulled = false;
  danceFairyMesh.visible = false;
  group.add(danceFairyMesh);

  const danceFairyOffsets: Array<{
    radius: number;
    angle: number;
    y: number;
    phase: number;
  }> = [];
  for (let i = 0; i < danceFairyCount; i++) {
    const ring = i < 18 ? 2.15 : 3.05;
    const angle = ((i % 18) / 18) * Math.PI * 2;
    const sag = Math.sin(((i % 6) / 5) * Math.PI) * 0.25;
    danceFairyOffsets.push({
      radius: ring,
      angle,
      y: 3.35 - sag + (i >= 18 ? 0.25 : 0),
      phase: i * 0.72,
    });
  }

  // Joyful 3D Confetti Burst for Kiss / Celebration
  const confettiCount = 48;
  const confettiGeo = track(new THREE.PlaneGeometry(0.06, 0.095));
  const confettiMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.94,
    }),
  );
  const confettiMesh = new THREE.InstancedMesh(
    confettiGeo,
    confettiMat,
    confettiCount,
  );
  confettiMesh.frustumCulled = false;
  confettiMesh.visible = false;
  const confettiPalette = [
    new THREE.Color(0xf472b6),
    new THREE.Color(0xfde047),
    new THREE.Color(0xfbbf24),
    new THREE.Color(0xfca5a5),
    new THREE.Color(0xfdf2f8),
    new THREE.Color(0xc4b5fd),
  ];
  const confettiData: Array<{
    ox: number;
    oz: number;
    y: number;
    speedY: number;
    phase: number;
    spin: number;
  }> = [];
  for (let i = 0; i < confettiCount; i++) {
    confettiMesh.setColorAt(i, confettiPalette[i % confettiPalette.length]);
    confettiData.push({
      ox: (Math.random() - 0.5) * 4.4,
      oz: (Math.random() - 0.5) * 4.4,
      y: 0.3 + Math.random() * 3.4,
      speedY: 0.55 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      spin: 2.2 + Math.random() * 3.4,
    });
  }
  if (confettiMesh.instanceColor) confettiMesh.instanceColor.needsUpdate = true;
  group.add(confettiMesh);

  // ============================================================================
  // 6. MULTI-ROOM NAVIGATION BOUNDS & ROOM DETECTION
  // ============================================================================
  const isInsideWalkable = (x: number, z: number): boolean => {
    for (const r of rooms) {
      if (r.kind === 'secret' && !secretUnlocked) continue;
      if (
        x >= r.bounds.minX &&
        x <= r.bounds.maxX &&
        z >= r.bounds.minZ &&
        z <= r.bounds.maxZ
      ) {
        return true;
      }
    }
    // Golden Door doorway connector into Secret Room (only when unlocked)
    if (secretUnlocked && Math.abs(x - 5.0) <= 0.65 && z >= -7.55 && z <= -6.4) {
      return true;
    }
    // West Gallery Hallway corridor
    if (x <= -6.4 && x >= hallEndX + 0.55 && z >= -1.45 && z <= 1.45) {
      return true;
    }
    // East Doorway connector between Main Hall & Timeline Room
    if (x >= 6.4 && x <= 7.55 && Math.abs(z) <= 1.2) {
      return true;
    }
    // North/South Album doorway connectors
    for (let idx = 0; idx < config.albums.length; idx++) {
      const col = Math.floor(idx / 2);
      const isNorth = idx % 2 === 0;
      const bayX = -13 - col * 12;
      if (Math.abs(x - bayX) <= 1.2) {
        if (isNorth && z >= -2.55 && z <= -1.4) return true;
        if (!isNorth && z >= 1.4 && z <= 2.55) return true;
      }
    }
    return false;
  };

  let lastSafeX = 0.15;
  let lastSafeZ = 2.05;

  const clampWalkPosition = (pos: THREE.Vector3) => {
    // Soft collision around Main Hall center block & bench
    if (pos.x > -1.75 && pos.x < 2.45 && pos.z > -1.45 && pos.z < 0.75) {
      const dx1 = Math.abs(pos.x - -1.75);
      const dx2 = Math.abs(2.45 - pos.x);
      const dz1 = Math.abs(pos.z - -1.45);
      const dz2 = Math.abs(0.75 - pos.z);
      const m = Math.min(dx1, dx2, dz1, dz2);
      if (m === dz2) pos.z = 0.75;
      else if (m === dz1) pos.z = -1.45;
      else if (m === dx1) pos.x = -1.75;
      else pos.x = 2.45;
    }
    if (pos.x > 0.3 && pos.x < 2.9 && pos.z > -4.05 && pos.z < -3.05) {
      pos.z = Math.abs(pos.z - -4.05) < Math.abs(pos.z - -3.05) ? -4.05 : -3.05;
    }

    if (isInsideWalkable(pos.x, pos.z)) {
      lastSafeX = pos.x;
      lastSafeZ = pos.z;
      return;
    }

    // Try sliding along X or Z independently for smooth wall gliding
    if (isInsideWalkable(pos.x, lastSafeZ)) {
      pos.z = lastSafeZ;
      lastSafeX = pos.x;
      return;
    }
    if (isInsideWalkable(lastSafeX, pos.z)) {
      pos.x = lastSafeX;
      lastSafeZ = pos.z;
      return;
    }

    pos.x = lastSafeX;
    pos.z = lastSafeZ;
  };

  const computeWalkPath = (
    fromPos: THREE.Vector3,
    toPos: THREE.Vector3,
  ): THREE.Vector3[] => {
    const raw: THREE.Vector3[] = [];
    const fromRoom = getRoomAtPosition(fromPos.x, fromPos.z);
    const toRoom = getRoomAtPosition(toPos.x, toPos.z);
    const pushPt = (x: number, z: number) => {
      const prev = raw[raw.length - 1];
      if (prev && Math.hypot(prev.x - x, prev.z - z) < 0.35) return;
      raw.push(new THREE.Vector3(x, 0, z));
    };

    const inMainCorridor = (x: number, z: number) =>
      x > -2.0 && x < 2.8 && z > -4.3 && z < 1.0;

    if (fromRoom?.id === toRoom?.id && fromRoom?.kind === 'main') {
      const crossBlocked =
        (fromPos.z > 0.7 && toPos.z < -1.3) ||
        (fromPos.z < -1.3 && toPos.z > 0.7) ||
        inMainCorridor(fromPos.x, fromPos.z);
      if (crossBlocked) {
        pushPt(-2.8, fromPos.z > 0 ? 1.85 : -4.65);
        pushPt(-2.8, toPos.z > 0 ? 1.85 : -4.65);
      }
      pushPt(toPos.x, toPos.z);
      return raw;
    }

    if (fromRoom?.id === toRoom?.id && fromRoom) {
      pushPt(toPos.x, toPos.z);
      return raw;
    }

    // 1. Exit source room into hallway spine
    if (fromRoom?.kind === 'main') {
      if (fromPos.x > -2.4) {
        pushPt(-2.8, fromPos.z > 0.4 ? 1.75 : fromPos.z < -1.3 ? -4.55 : 0);
      }
      if (toRoom?.kind === 'timeline') {
        pushPt(-2.8, 1.75);
        pushPt(3.6, 1.75);
        pushPt(6.8, 0);
      } else if (toRoom?.kind === 'secret') {
        pushPt(-2.8, -4.65);
        pushPt(5.0, -6.2);
      } else {
        pushPt(-2.8, 0);
        pushPt(-6.8, 0);
      }
    } else if (fromRoom?.kind === 'album') {
      const doorZ = fromRoom.center.z < 0 ? -2.8 : 2.8;
      pushPt(fromRoom.center.x, doorZ);
      pushPt(fromRoom.center.x, 0);
    } else if (fromRoom?.kind === 'timeline') {
      pushPt(7.8, 0);
      pushPt(6.5, 0);
      if (toRoom?.kind === 'album') {
        pushPt(3.6, 1.75);
        pushPt(-2.8, 1.75);
        pushPt(-2.8, 0);
        pushPt(-6.8, 0);
      }
    } else if (fromRoom?.kind === 'secret') {
      pushPt(5.0, -7.2);
      pushPt(5.0, -6.2);
    } else if (fromPos.x < -6.3) {
      pushPt(fromPos.x, 0);
    }

    // 2. Enter target room cleanly through its doorway
    if (toRoom?.kind === 'album') {
      if (fromRoom?.kind === 'secret') {
        pushPt(-2.8, -4.65);
        pushPt(-2.8, 0);
        pushPt(-6.8, 0);
      }
      const doorZ = toRoom.center.z < 0 ? -2.8 : 2.8;
      pushPt(toRoom.center.x, 0);
      pushPt(toRoom.center.x, doorZ);
    } else if (toRoom?.kind === 'timeline') {
      if (fromRoom?.kind === 'album' || (!fromRoom && fromPos.x < -6.3)) {
        pushPt(-6.8, 0);
        pushPt(-2.8, 0);
        pushPt(-2.8, 1.75);
        pushPt(3.6, 1.75);
      }
      pushPt(6.8, 0);
      pushPt(8.2, 0);
    } else if (toRoom?.kind === 'main') {
      if (fromRoom?.kind === 'album' || (!fromRoom && fromPos.x < -6.3)) {
        pushPt(-6.8, 0);
        pushPt(-2.8, 0);
      } else if (fromRoom?.kind === 'timeline') {
        pushPt(3.6, 1.75);
        pushPt(-2.8, 1.75);
      }
      if (toPos.z < -3.2) {
        pushPt(-2.8, -4.65);
      } else if (toPos.z > 1.1) {
        pushPt(-2.8, 1.85);
      }
    } else if (toRoom?.kind === 'secret') {
      if (fromRoom?.kind === 'album' || (!fromRoom && fromPos.x < -6.3)) {
        pushPt(-6.8, 0);
        pushPt(-2.8, 0);
        pushPt(-2.8, -4.65);
      }
      pushPt(5.0, -6.2);
      pushPt(5.0, -7.2);
    }

    pushPt(toPos.x, toPos.z);
    return raw;
  };

  const getRoomAtPosition = (x: number, z: number): RoomDescriptor | null => {
    for (const r of rooms) {
      if (
        x >= r.bounds.minX - 0.5 &&
        x <= r.bounds.maxX + 0.5 &&
        z >= r.bounds.minZ - 0.5 &&
        z <= r.bounds.maxZ + 0.5
      ) {
        return r;
      }
    }
    return rooms[0] || null;
  };

  // ============================================================================
  // 7. LIVE UPDATES & DISPOSE
  // ============================================================================
  const updateProposalBoard = (params: {
    question: string;
    acceptedMessage: string;
    proposerName: string;
    accepted: boolean;
    noClicks: number;
  }) => {
    drawProposalBoardCanvas(proposalBoardCanvas, params);
    proposalBoardTex.needsUpdate = true;
  };

  const updateAnniversaryBoard = (
    anniversaryDate: string,
    coupleLabel: string,
    labels: {
      daysTogether: string;
      nextCountdown: string;
      happyToday: string;
    },
  ) => {
    drawAnniversaryCounterCanvas(annivCanvas, anniversaryDate, {
      ...labels,
      coupleLabel,
    });
    annivTex.needsUpdate = true;
  };

  const setLightingMode = (
    mode: LightingMode,
    scene: THREE.Scene,
    hemi: THREE.HemisphereLight,
    key: THREE.DirectionalLight,
    rim: THREE.DirectionalLight,
    ambient?: THREE.AmbientLight,
    pointLights?: THREE.PointLight[],
  ) => {
    if (mode === 'night') {
      scene.background = new THREE.Color(0x1a1c2b);
      scene.fog = new THREE.FogExp2(0x1a1c2b, 0.015);
      scene.environmentIntensity = 0.24;
      hemi.color.setHex(0x8e9ad0);
      hemi.groundColor.setHex(0x2d242b);
      hemi.intensity = 0.38;
      key.color.setHex(0xffd7a8);
      key.intensity = 0.52;
      rim.color.setHex(0x7c8cff);
      rim.intensity = 0.34;
      if (ambient) ambient.intensity = 0.16;
      pointLights?.forEach((p) => {
        p.intensity = 0.62;
      });
      warmLampMat.emissiveIntensity = 1.45;
      fairyBulbMat.emissiveIntensity = 1.9;
    } else {
      scene.background = new THREE.Color(0xf4efe8);
      scene.fog = new THREE.FogExp2(0xf4efe8, 0.009);
      scene.environmentIntensity = 0.35;
      hemi.color.setHex(0xfffcf7);
      hemi.groundColor.setHex(0xd8cec0);
      hemi.intensity = 0.55;
      key.color.setHex(0xfff5e8);
      key.intensity = 0.84;
      rim.color.setHex(0xeef2ff);
      rim.intensity = 0.25;
      if (ambient) ambient.intensity = 0.24;
      pointLights?.forEach((p) => {
        p.intensity = 0.42;
      });
      warmLampMat.emissiveIntensity = 0.9;
      fairyBulbMat.emissiveIntensity = 1.48;
    }
  };

  const updateSecretRoomPlaque = (
    recipientName: string,
    favoriteSuffix: string,
    roomTitle: string,
  ) => {
    drawSecretRoomMessageCanvas(
      secretPlaqueCanvas,
      recipientName,
      favoriteSuffix,
      roomTitle,
    );
    secretPlaqueTex.needsUpdate = true;
  };

  const setSecretUnlocked = (unlocked: boolean) => {
    secretUnlocked = unlocked;
    goldenDoorHitMesh.visible = !unlocked;
  };

  const updateFrameProximity = (
    couplePos: THREE.Vector3,
    elapsed: number,
    dt: number,
  ) => {
    let nearest: FramedPhotoEntry | null = null;
    let nearestDist = 999;

    for (let i = 0; i < framedPhotoEntries.length; i++) {
      const e = framedPhotoEntries[i];
      const d = Math.hypot(couplePos.x - e.worldPos.x, couplePos.z - e.worldPos.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = e;
      }
    }

    const active = nearest !== null && nearestDist <= 2.1;
    const proximity01 = active ? Math.max(0, 1 - nearestDist / 2.1) : 0;
    const pulse = 0.72 + Math.sin(elapsed * 5.2) * 0.28;

    for (let i = 0; i < framedPhotoEntries.length; i++) {
      const e = framedPhotoEntries[i];
      const targetOp = active && e === nearest ? 0.55 * pulse * (0.4 + 0.6 * proximity01) : 0;
      e.glowMat.opacity = THREE.MathUtils.damp(e.glowMat.opacity, targetOp, 8, dt);
    }

    if (active && nearest) {
      frameProximityLight.position.copy(nearest.lightPos);
      const targetInt = (0.75 + Math.sin(elapsed * 5.2) * 0.45) * (0.45 + 0.55 * proximity01);
      frameProximityLight.intensity = THREE.MathUtils.damp(
        frameProximityLight.intensity,
        targetInt,
        9,
        dt,
      );
      _proxOut.nearestPhotoId = nearest.id;
      _proxOut.dist = nearestDist;
      _proxOut.intensity = proximity01;
    } else {
      frameProximityLight.intensity = THREE.MathUtils.damp(
        frameProximityLight.intensity,
        0,
        8,
        dt,
      );
      _proxOut.nearestPhotoId = null;
      _proxOut.dist = 999;
      _proxOut.intensity = 0;
    }

    return _proxOut;
  };

  const updateParticles = (
    dt: number,
    elapsed: number,
    effect: ParticleEffect,
    focusPos: THREE.Vector3,
    showHearts: boolean,
    heartIntensity: number,
    danceMode = false,
    showConfetti = false,
  ) => {
    // Animate Golden Door swinging open when Secret Room is unlocked
    const targetGoldenAngle = secretUnlocked ? Math.PI * 0.54 : 0;
    goldenDoorPivot.rotation.y = THREE.MathUtils.damp(
      goldenDoorPivot.rotation.y,
      targetGoldenAngle,
      4.5,
      dt,
    );
    keyholeHeart.rotation.y = elapsed * 1.4;

    // Animate Secret Room Heart-Shaped 3D Light Show
    secretBeamGroup.rotation.z = elapsed * 0.25;
    secretLight.intensity = 1.0 + Math.sin(elapsed * 2.8) * 0.35;
    for (let i = 0; i < heartBulbCount; i++) {
      const wave = 0.72 + Math.sin(elapsed * 4.2 - i * 0.35) * 0.38;
      const t = (i / heartBulbCount) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.068;
      const hy =
        (13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)) *
        0.064;
      _dummyObj.position.set(5.0 + hx, 2.95 + hy, -13.45);
      _dummyObj.rotation.set(0, 0, 0);
      _dummyObj.scale.setScalar(wave);
      _dummyObj.updateMatrix();
      secretHeartBulbs.setMatrixAt(i, _dummyObj.matrix);
    }
    secretHeartBulbs.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < secretOrbCount; i++) {
      const ang = elapsed * 0.45 + i * 0.65;
      const ox = 5.0 + Math.sin(ang + i) * 2.1;
      const oz = -10.6 + Math.cos(ang * 0.8 + i) * 2.3;
      const oy = 0.6 + ((elapsed * 0.35 + i * 0.4) % 2.9);
      _dummyObj.position.set(ox, oy, oz);
      _dummyObj.rotation.set(0, 0, 0);
      _dummyObj.scale.setScalar(0.75 + Math.sin(elapsed * 3 + i) * 0.3);
      _dummyObj.updateMatrix();
      secretOrbMesh.setMatrixAt(i, _dummyObj.matrix);
    }
    secretOrbMesh.instanceMatrix.needsUpdate = true;

    // Animate Ballroom Dance Floor Glow & Twinkling Fairy Lights
    const targetGlowOpacity = danceMode
      ? 0.66 + Math.sin(elapsed * 2.4) * 0.1
      : 0;
    danceFloorGlowMat.opacity = THREE.MathUtils.damp(
      danceFloorGlowMat.opacity,
      targetGlowOpacity,
      4.5,
      dt,
    );
    danceFloorGlowMesh.visible = danceFloorGlowMat.opacity > 0.015;
    if (danceFloorGlowMesh.visible) {
      danceFloorGlowMesh.position.set(focusPos.x, 0.018, focusPos.z);
    }

    danceFairyMesh.visible = danceMode;
    if (danceMode) {
      for (let i = 0; i < danceFairyCount; i++) {
        const f = danceFairyOffsets[i];
        const ang = f.angle + elapsed * 0.08;
        _dummyObj.position.set(
          focusPos.x + Math.cos(ang) * f.radius,
          f.y + Math.sin(elapsed * 1.4 + f.phase) * 0.05,
          focusPos.z + Math.sin(ang) * f.radius,
        );
        _dummyObj.rotation.set(0, 0, 0);
        _dummyObj.scale.setScalar(
          0.65 + Math.sin(elapsed * 3.8 + f.phase) * 0.45,
        );
        _dummyObj.updateMatrix();
        danceFairyMesh.setMatrixAt(i, _dummyObj.matrix);
      }
      danceFairyMesh.instanceMatrix.needsUpdate = true;
    }

    // Animate 3D Confetti during Hug / Kiss Scene
    confettiMesh.visible = showConfetti;
    if (showConfetti) {
      for (let i = 0; i < confettiCount; i++) {
        const c = confettiData[i];
        c.y -= c.speedY * dt;
        if (c.y < 0.08) c.y = 3.7;
        _dummyObj.position.set(
          focusPos.x + c.ox + Math.sin(elapsed * 1.8 + c.phase) * 0.25,
          c.y,
          focusPos.z + c.oz + Math.cos(elapsed * 1.5 + c.phase) * 0.25,
        );
        _dummyObj.rotation.set(
          elapsed * c.spin + c.phase,
          elapsed * c.spin * 0.8,
          c.phase,
        );
        _dummyObj.scale.setScalar(1);
        _dummyObj.updateMatrix();
        confettiMesh.setMatrixAt(i, _dummyObj.matrix);
      }
      confettiMesh.instanceMatrix.needsUpdate = true;
    }

    // Animate Star Ceilings (Twinkling Stars, Shooting Stars, Paper Lanterns)
    for (let sIdx = 0; sIdx < starCeilingSystems.length; sIdx++) {
      const sc = starCeilingSystems[sIdx];
      const colorAttr = sc.starPoints.geometry.getAttribute(
        'color',
      ) as THREE.BufferAttribute;
      const arr = colorAttr.array as Float32Array;
      for (let i = 0; i < sc.starCount; i++) {
        const tw = 0.55 + 0.45 * Math.sin(elapsed * 2.6 + sc.starPhases[i]);
        const b3 = i * 3;
        arr[b3] = sc.starBaseColors[b3] * tw;
        arr[b3 + 1] = sc.starBaseColors[b3 + 1] * tw;
        arr[b3 + 2] = sc.starBaseColors[b3 + 2] * tw;
      }
      colorAttr.needsUpdate = true;

      for (let i = 0; i < sc.lanternCount; i++) {
        sc.lanternY[i] += sc.lanternSpeed[i] * dt;
        if (sc.lanternY[i] > WALL_H + 0.14) {
          sc.lanternY[i] = 2.35;
        }
        const lx =
          sc.lanternX[i] + Math.sin(elapsed * 0.9 + sc.lanternPhase[i]) * 0.18;
        const lz =
          sc.lanternZ[i] + Math.cos(elapsed * 0.7 + sc.lanternPhase[i]) * 0.18;
        _dummyObj.position.set(lx, sc.lanternY[i], lz);
        _dummyObj.rotation.set(0, elapsed * 0.3 + sc.lanternPhase[i], 0);
        _dummyObj.scale.setScalar(0.85 + (i % 3) * 0.12);
        _dummyObj.updateMatrix();
        sc.lanternMesh.setMatrixAt(i, _dummyObj.matrix);
      }
      sc.lanternMesh.instanceMatrix.needsUpdate = true;

      for (let k = 0; k < sc.shooters.length; k++) {
        const sh = sc.shooters[k];
        if (!sh.active) {
          sh.timer += dt;
          if (sh.timer >= sh.cooldown) {
            sh.timer = 0;
            sh.cooldown = 10 + Math.random() * 5;
            sh.active = true;
            sh.progress = 0;
            sh.startX = sc.cx + (Math.random() - 0.5) * sc.halfW * 1.1;
            sh.startZ = sc.cz + (Math.random() - 0.5) * sc.halfD * 1.1;
            const ang = Math.random() * Math.PI * 2;
            sh.dirX = Math.cos(ang);
            sh.dirZ = Math.sin(ang);
            sh.mesh.rotation.z = -ang;
            sh.mesh.visible = true;
          }
        } else {
          sh.progress += dt * 1.35;
          if (sh.progress >= 1) {
            sh.active = false;
            sh.mesh.visible = false;
            sh.mat.opacity = 0;
          } else {
            const dist = sh.progress * Math.min(sc.halfW, sc.halfD) * 1.4;
            sh.mesh.position.set(
              sh.startX + sh.dirX * dist,
              WALL_H + 0.05,
              sh.startZ + sh.dirZ * dist,
            );
            sh.mat.opacity = Math.sin(sh.progress * Math.PI) * 0.95;
          }
        }
      }
    }

    for (let i = 0; i < themeFlickerFlames.length; i++) {
      const f = themeFlickerFlames[i];
      const pulse = 1 + Math.sin(elapsed * 9.5 + f.phase) * 0.16;
      f.mesh.scale.y = f.baseScaleY * pulse;
    }
    for (let i = 0; i < placedFlickerFlames.length; i++) {
      const f = placedFlickerFlames[i];
      const pulse = 1 + Math.sin(elapsed * 9.5 + f.phase) * 0.16;
      f.mesh.scale.y = f.baseScaleY * pulse;
    }

    heartsGroup.visible = showHearts;
    if (showHearts) {
      heartsGroup.position.set(focusPos.x, 0, focusPos.z);
      for (const p of heartParticles) {
        p.y += p.speedY * heartIntensity * dt;
        if (p.y > 3.9) p.y = 0.15;
        p.mesh.position.y = p.y;
        p.mesh.position.x =
          p.offsetX + Math.sin(elapsed * p.swayFreq + p.phase) * p.swayAmp;
        p.mesh.position.z =
          p.offsetZ +
          Math.cos(elapsed * p.swayFreq * 0.8 + p.phase) * p.swayAmp * 0.6;
        p.mesh.rotation.y += p.rotSpeed * dt;
      }
    }

    const activeEffect: ParticleEffect | null =
      effect !== 'none' ? effect : danceMode ? 'petals' : null;
    atmoGroup.visible = activeEffect !== null;
    if (!activeEffect) return;

    const targetMat =
      activeEffect === 'snow'
        ? snowMat
        : activeEffect === 'fireflies'
          ? fireflyMat
          : petalMat;
    const maxCount = effect === 'none' && danceMode ? 24 : atmoParticles.length;

    for (let i = 0; i < atmoParticles.length; i++) {
      const p = atmoParticles[i];
      p.mesh.visible = i < maxCount;
      if (!p.mesh.visible) continue;

      if (p.mesh.material !== targetMat) {
        p.mesh.material = targetMat;
      }

      if (activeEffect === 'fireflies') {
        p.y += Math.sin(elapsed * p.swayFreq + p.phase) * 0.28 * dt;
        if (p.y < 0.25) p.y = 0.25;
        if (p.y > 3.5) p.y = 3.5;
        p.mesh.scale.setScalar(
          0.7 + Math.sin(elapsed * 3.2 + p.phase) * 0.4,
        );
      } else {
        p.y -= p.speedY * (activeEffect === 'snow' ? 1.1 : 0.75) * dt;
        if (p.y < 0.08) p.y = 3.85;
        if (activeEffect === 'petals') {
          p.mesh.scale.set(1.5, 0.35, 1.1);
          p.mesh.rotation.x += dt * 1.4;
          p.mesh.rotation.z += dt * 1.1;
        } else {
          p.mesh.scale.setScalar(0.85);
        }
      }

      const spread = effect === 'none' && danceMode ? 0.45 : 1.0;
      p.mesh.position.set(
        focusPos.x +
          p.offsetX * spread +
          Math.sin(elapsed * p.swayFreq + p.phase) * p.swayAmp,
        p.y,
        focusPos.z +
          p.offsetZ * spread +
          Math.cos(elapsed * p.swayFreq * 0.8 + p.phase) * p.swayAmp,
      );
    }
  };

  const dispose = () => {
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        (child as THREE.Mesh).geometry.dispose();
      }
    });
    disposables.forEach((d) => d.dispose());
  };

  return {
    group,
    rooms,
    floorHitMeshes,
    wallHitMeshes,
    cameraColliderMeshes,
    proposalHitMesh,
    exhibitHitMeshes,
    interactiveMeshes,
    placedItemHitMeshes,
    goldenDoorHitMesh,
    goldenDoorPos,
    waypoints,
    proposalCouplePos,
    proposalWallCenter,
    clampWalkPosition,
    computeWalkPath,
    getRoomAtPosition,
    ensureRoomTexturesLoaded,
    updateProposalBoard,
    updateAnniversaryBoard,
    updateSecretRoomPlaque,
    setSecretUnlocked,
    updateFrameProximity,
    syncPlacedItems,
    updatePlacedItemTransform,
    setSelectedPlacedItem,
    setLightingMode,
    updateParticles,
    setDoorOpenProgress,
    dispose,
  };
}
