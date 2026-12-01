import { MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createCouple } from '../three/createCouple';
import {
  createMuseum,
  ExhibitWaypoint,
  MuseumWorld,
} from '../three/createMuseum';
import {
  AlbumPhoto,
  MuseumConfig,
  RoomDescriptor,
  ScreenBadgePos,
  StoryStage,
} from '../types/museum';
import { musicManager } from '../utils/musicManager';

export interface TeleportRequest {
  x: number;
  z: number;
  roomId: string;
  nonce: number;
}

interface MuseumViewportProps {
  config: MuseumConfig;
  stage: StoryStage;
  noClicks: number;
  accepted: boolean;
  activeTourWaypoint: ExhibitWaypoint | null;
  isAutoTour: boolean;
  headingToProposal: boolean;
  hasActivePhoto: boolean;
  teleportRequest: TeleportRequest | null;
  decorateMode: boolean;
  selectedPlacedItemId: string | null;
  introReplayNonce: number;
  secretUnlocked: boolean;
  secretRoomLabels: {
    favoriteSuffix: string;
    roomTitle: string;
  };
  heartbeatMuted: boolean;
  anniversaryLabels: {
    daysTogether: string;
    nextCountdown: string;
    happyToday: string;
  };
  joystickRef: MutableRefObject<{ x: number; y: number }>;
  onSceneReady: () => void;
  onWorldBuilt: (rooms: RoomDescriptor[], waypoints: ExhibitWaypoint[]) => void;
  onRoomChange: (room: RoomDescriptor) => void;
  onSelectPhoto: (photo: AlbumPhoto) => void;
  onVisitPhoto: (photoId: string) => void;
  onArrivedAtTourWaypoint: (wp: ExhibitWaypoint) => void;
  onTapLockedGoldenDoor: () => void;
  onOpenLoveLetter: () => void;
  onOpenMemoryJar: () => void;
  onOpenProposalZoom: () => void;
  onReachedProposalSpot: () => void;
  onIntroComplete: () => void;
  onDanceComplete: () => void;
  onBadgeMove: (pos: ScreenBadgePos) => void;
  onClearWaypoint: () => void;
  onSelectPlacedItem: (itemId: string | null) => void;
  onCommitPlacedItemPosition: (
    itemId: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
  ) => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _camRayOrigin = new THREE.Vector3();
const _camRayDir = new THREE.Vector3();
const _camTargetOffset = new THREE.Vector3();
const _farAwayPos = new THREE.Vector3(9999, 0, 9999);
const _introP0 = new THREE.Vector3(0, 1.55, 10.6);
const _introP1 = new THREE.Vector3(0.05, 1.66, 5.4);
const _introEndPos = new THREE.Vector3();
const _introStartTarget = new THREE.Vector3(0, 1.52, 6.8);
const _introEndTarget = new THREE.Vector3();
const _introCoupleStart = new THREE.Vector3(0, 0, 8.35);
const _introCoupleEnd = new THREE.Vector3(0.15, 0, 2.05);

const FOLLOW_DIST_BACK = 3.55;
const FOLLOW_CAM_HEIGHT = 3.35;
const FOLLOW_TARGET_HEIGHT = 1.45;
const FOLLOW_LOOK_AHEAD = 0.85;

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

const WALL_MOUNT_TYPES = new Set([
  'heart_neon',
  'fairy_lights',
  'polaroid_string',
  'marigold_garland',
]);

export function MuseumViewport({
  config,
  stage,
  noClicks,
  accepted,
  activeTourWaypoint,
  isAutoTour,
  headingToProposal,
  hasActivePhoto,
  teleportRequest,
  decorateMode,
  selectedPlacedItemId,
  introReplayNonce,
  secretUnlocked,
  secretRoomLabels,
  heartbeatMuted,
  anniversaryLabels,
  joystickRef,
  onSceneReady,
  onWorldBuilt,
  onRoomChange,
  onSelectPhoto,
  onVisitPhoto,
  onArrivedAtTourWaypoint,
  onTapLockedGoldenDoor,
  onOpenLoveLetter,
  onOpenMemoryJar,
  onOpenProposalZoom,
  onReachedProposalSpot,
  onIntroComplete,
  onDanceComplete,
  onBadgeMove,
  onClearWaypoint,
  onSelectPlacedItem,
  onCommitPlacedItemPosition,
}: MuseumViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef({
    config,
    stage,
    noClicks,
    accepted,
    activeTourWaypoint,
    isAutoTour,
    headingToProposal,
    hasActivePhoto,
    decorateMode,
    selectedPlacedItemId,
    secretUnlocked,
    secretRoomLabels,
    heartbeatMuted,
    anniversaryLabels,
    onSceneReady,
    onWorldBuilt,
    onRoomChange,
    onSelectPhoto,
    onVisitPhoto,
    onArrivedAtTourWaypoint,
    onTapLockedGoldenDoor,
    onOpenLoveLetter,
    onOpenMemoryJar,
    onOpenProposalZoom,
    onReachedProposalSpot,
    onIntroComplete,
    onDanceComplete,
    onBadgeMove,
    onClearWaypoint,
    onSelectPlacedItem,
    onCommitPlacedItemPosition,
  });
  propsRef.current = {
    config,
    stage,
    noClicks,
    accepted,
    activeTourWaypoint,
    isAutoTour,
    headingToProposal,
    hasActivePhoto,
    decorateMode,
    selectedPlacedItemId,
    secretUnlocked,
    secretRoomLabels,
    heartbeatMuted,
    anniversaryLabels,
    onSceneReady,
    onWorldBuilt,
    onRoomChange,
    onSelectPhoto,
    onVisitPhoto,
    onArrivedAtTourWaypoint,
    onTapLockedGoldenDoor,
    onOpenLoveLetter,
    onOpenMemoryJar,
    onOpenProposalZoom,
    onReachedProposalSpot,
    onIntroComplete,
    onDanceComplete,
    onBadgeMove,
    onClearWaypoint,
    onSelectPlacedItem,
    onCommitPlacedItemPosition,
  };

  // Structural key triggers rebuilding only museum architecture when albums, themes, photos, star ceilings, or names change
  const structureKey = useMemo(
    () =>
      JSON.stringify({
        museumTitle: config.museumTitle,
        proposerName: config.proposerName,
        recipientName: config.recipientName,
        mainHallTheme: config.mainHallTheme,
        starCeilingRoomIds: config.starCeilingRoomIds || [],
        albums: config.albums,
      }),
    [
      config.museumTitle,
      config.proposerName,
      config.recipientName,
      config.mainHallTheme,
      config.starCeilingRoomIds,
      config.albums,
    ],
  );

  const sceneRefs = useRef<{
    scene: THREE.Scene;
    renderer: THREE.WebGLRenderer;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    ambientLight: THREE.AmbientLight;
    hemiLight: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    pointLights: THREE.PointLight[];
    couple: ReturnType<typeof createCouple>;
    maxAnisotropy: number;
  } | null>(null);

  const museumRef = useRef<MuseumWorld | null>(null);
  const walkTargetRef = useRef<THREE.Vector3 | null>(null);
  const walkPathRef = useRef<THREE.Vector3[]>([]);
  const faceLookTargetRef = useRef<THREE.Vector3 | null>(null);
  const arrivedPhotoNotifiedRef = useRef(false);
  const arrivedProposalNotifiedRef = useRef(false);
  const camFlightRef = useRef<{
    startPos: THREE.Vector3;
    endPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    endTarget: THREE.Vector3;
    elapsed: number;
    duration: number;
  } | null>(null);
  const manualCoastingRef = useRef(false);
  const orbitKissActiveRef = useRef(false);
  const introElapsedRef = useRef(0);
  const introDoneNotifiedRef = useRef(false);
  const danceTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 2.75));
  const dancePathRef = useRef<THREE.Vector3[]>([]);
  const dancePerformElapsedRef = useRef(0);
  const danceCompletedNotifiedRef = useRef(false);
  const danceOrbitAngleRef = useRef(0.25);
  const prevStageRef = useRef<StoryStage>(stage);
  const prevHasActivePhotoRef = useRef<boolean>(hasActivePhoto);
  const currentRoomIdRef = useRef<string>('main-hall');
  const preferredCamDistRef = useRef<number>(4.05);
  const activeCamDistRef = useRef<number>(4.05);
  const wasOccludedRef = useRef<boolean>(false);
  const draggingItemRef = useRef<{
    id: string;
    roomId: string;
    x: number;
    y: number;
    z: number;
    rotY: number;
  } | null>(null);

  const startCamFlight = (
    endPos: THREE.Vector3,
    endTarget: THREE.Vector3,
    duration = 1.15,
  ) => {
    const sr = sceneRefs.current;
    if (!sr) return;
    manualCoastingRef.current = false;
    camFlightRef.current = {
      startPos: sr.camera.position.clone(),
      endPos: endPos.clone(),
      startTarget: sr.controls.target.clone(),
      endTarget: endTarget.clone(),
      elapsed: 0,
      duration,
    };
  };

  const flyToThirdPersonFollow = (duration = 1.05) => {
    const sr = sceneRefs.current;
    if (!sr) return;
    const pos = sr.couple.group.position;
    const rotY = sr.couple.group.rotation.y;
    const fwdX = Math.sin(rotY);
    const fwdZ = Math.cos(rotY);
    const endTarget = new THREE.Vector3(
      pos.x + fwdX * FOLLOW_LOOK_AHEAD,
      FOLLOW_TARGET_HEIGHT,
      pos.z + fwdZ * FOLLOW_LOOK_AHEAD,
    );
    const endPos = new THREE.Vector3(
      endTarget.x - fwdX * FOLLOW_DIST_BACK,
      FOLLOW_CAM_HEIGHT,
      endTarget.z - fwdZ * FOLLOW_DIST_BACK,
    );
    const followDist = endPos.distanceTo(endTarget);
    preferredCamDistRef.current = followDist;
    activeCamDistRef.current = followDist;
    wasOccludedRef.current = false;
    startCamFlight(endPos, endTarget, duration);
  };

  // Sync Proposal Board
  useEffect(() => {
    museumRef.current?.updateProposalBoard({
      question: config.proposalQuestion,
      acceptedMessage: config.acceptedMessage,
      proposerName: config.proposerName,
      accepted,
      noClicks,
    });
  }, [
    config.proposalQuestion,
    config.acceptedMessage,
    config.proposerName,
    accepted,
    noClicks,
  ]);

  // Sync Anniversary Counter Board
  useEffect(() => {
    museumRef.current?.updateAnniversaryBoard(
      config.anniversaryDate,
      `${config.proposerName} & ${config.recipientName}`,
      anniversaryLabels,
    );
  }, [
    config.anniversaryDate,
    config.proposerName,
    config.recipientName,
    anniversaryLabels,
  ]);

  // Sync Secret Room Unlock State
  useEffect(() => {
    museumRef.current?.setSecretUnlocked(secretUnlocked);
  }, [secretUnlocked]);

  // Sync Secret Room Plaque Text
  useEffect(() => {
    museumRef.current?.updateSecretRoomPlaque(
      config.recipientName,
      secretRoomLabels.favoriteSuffix,
      secretRoomLabels.roomTitle,
    );
  }, [config.recipientName, secretRoomLabels]);

  // Sync Placed Items (also re-sync when couple names change for heart neon sign)
  useEffect(() => {
    if (draggingItemRef.current) return;
    museumRef.current?.syncPlacedItems(config.placedItems);
  }, [config.placedItems, config.proposerName, config.recipientName]);

  // Sync Selected Item highlight ring
  useEffect(() => {
    museumRef.current?.setSelectedPlacedItem(
      decorateMode ? selectedPlacedItemId : null,
    );
  }, [decorateMode, selectedPlacedItemId]);

  // Sync Day / Night Lighting
  useEffect(() => {
    const sr = sceneRefs.current;
    const m = museumRef.current;
    if (!sr || !m) return;
    m.setLightingMode(
      config.lightingMode,
      sr.scene,
      sr.hemiLight,
      sr.keyLight,
      sr.rimLight,
      sr.ambientLight,
      sr.pointLights,
    );
  }, [config.lightingMode]);

  // Rebuild Couple when Outfits change (preserving position & facing)
  useEffect(() => {
    const sr = sceneRefs.current;
    if (!sr) return;
    const prev = sr.couple;
    const pos = prev.group.position.clone();
    const rotY = prev.group.rotation.y;
    sr.scene.remove(prev.group);
    prev.dispose();

    const nextCouple = createCouple(config.proposerOutfit, config.partnerOutfit);
    nextCouple.group.position.copy(pos);
    nextCouple.group.rotation.y = rotY;
    sr.scene.add(nextCouple.group);
    sr.couple = nextCouple;
  }, [config.proposerOutfit, config.partnerOutfit]);

  // Rebuild Museum Architecture cleanly when albums/themes/photos change (without losing WebGL context)
  useEffect(() => {
    const sr = sceneRefs.current;
    if (!sr) return;

    const oldMuseum = museumRef.current;
    if (oldMuseum) {
      sr.scene.remove(oldMuseum.group);
      oldMuseum.dispose();
    }

    const nextMuseum = createMuseum(propsRef.current.config, sr.maxAnisotropy);
    museumRef.current = nextMuseum;
    sr.scene.add(nextMuseum.group);

    nextMuseum.updateProposalBoard({
      question: propsRef.current.config.proposalQuestion,
      acceptedMessage: propsRef.current.config.acceptedMessage,
      proposerName: propsRef.current.config.proposerName,
      accepted: propsRef.current.accepted,
      noClicks: propsRef.current.noClicks,
    });
    nextMuseum.updateAnniversaryBoard(
      propsRef.current.config.anniversaryDate,
      `${propsRef.current.config.proposerName} & ${propsRef.current.config.recipientName}`,
      propsRef.current.anniversaryLabels,
    );
    nextMuseum.setLightingMode(
      propsRef.current.config.lightingMode,
      sr.scene,
      sr.hemiLight,
      sr.keyLight,
      sr.rimLight,
      sr.ambientLight,
      sr.pointLights,
    );
    nextMuseum.setSecretUnlocked(propsRef.current.secretUnlocked);
    nextMuseum.updateSecretRoomPlaque(
      propsRef.current.config.recipientName,
      propsRef.current.secretRoomLabels.favoriteSuffix,
      propsRef.current.secretRoomLabels.roomTitle,
    );
    nextMuseum.ensureRoomTexturesLoaded(currentRoomIdRef.current);
    nextMuseum.ensureRoomTexturesLoaded('main-hall');
    const firstAlbumId = propsRef.current.config.albums[0]?.id;
    if (firstAlbumId) {
      nextMuseum.ensureRoomTexturesLoaded(firstAlbumId);
    }
    propsRef.current.onWorldBuilt(nextMuseum.rooms, nextMuseum.waypoints);
  }, [structureKey]);

  // Story stage camera choreography with eased curves
  useEffect(() => {
    const museum = museumRef.current;
    const sr = sceneRefs.current;
    if (!museum || !sr) return;

    const prevStage = prevStageRef.current;
    prevStageRef.current = stage;

    if (stage === 'tap_to_begin') {
      camFlightRef.current = null;
      orbitKissActiveRef.current = false;
      walkTargetRef.current = null;
      walkPathRef.current = [];
      faceLookTargetRef.current = null;
      dancePathRef.current = [];
      sr.couple.group.position.copy(_introCoupleStart);
      sr.couple.group.rotation.y = Math.PI;
      sr.camera.position.copy(_introP0);
      sr.controls.target.copy(_introStartTarget);
      sr.controls.enabled = false;
      sr.controls.update();
      museum.setDoorOpenProgress(0);
    } else if (stage === 'intro') {
      introElapsedRef.current = 0;
      introDoneNotifiedRef.current = false;
      camFlightRef.current = null;
      orbitKissActiveRef.current = false;
      walkTargetRef.current = null;
      walkPathRef.current = [];
      faceLookTargetRef.current = null;
      dancePathRef.current = [];
      sr.couple.group.position.copy(_introCoupleStart);
      sr.couple.group.rotation.y = Math.PI;
      sr.camera.position.copy(_introP0);
      sr.controls.target.copy(_introStartTarget);
      sr.controls.enabled = false;
      sr.controls.update();
      museum.setDoorOpenProgress(0);
    } else if (stage === 'dancing') {
      sr.controls.enabled = true;
      orbitKissActiveRef.current = false;
      camFlightRef.current = null;
      walkTargetRef.current = null;
      walkPathRef.current = [];
      faceLookTargetRef.current = null;
      danceTargetRef.current.set(0, 0, 2.75);
      dancePathRef.current = museum.computeWalkPath(
        sr.couple.group.position,
        danceTargetRef.current,
      );
      dancePerformElapsedRef.current = 0;
      danceCompletedNotifiedRef.current = false;
      danceOrbitAngleRef.current = 0.25;
    } else if (stage === 'final') {
      sr.controls.enabled = true;
      orbitKissActiveRef.current = false;
      camFlightRef.current = null;
      walkTargetRef.current = null;
      walkPathRef.current = [];
      faceLookTargetRef.current = null;
      dancePathRef.current = [];
    } else if (stage === 'memory_flash' || stage === 'countdown') {
      sr.controls.enabled = false;
      orbitKissActiveRef.current = false;
      walkPathRef.current = [];
      faceLookTargetRef.current = null;
      walkTargetRef.current = museum.proposalCouplePos.clone();
      if (prevStage !== 'memory_flash' && prevStage !== 'countdown') {
        startCamFlight(
          new THREE.Vector3(1.6, 1.72, -2.0),
          new THREE.Vector3(1.6, 1.74, -6.6),
          1.15,
        );
      }
    } else if (stage === 'kneeling') {
      sr.controls.enabled = true;
      orbitKissActiveRef.current = false;
      walkTargetRef.current = museum.proposalCouplePos.clone();
      startCamFlight(
        new THREE.Vector3(1.6, 1.48, -2.25),
        new THREE.Vector3(1.42, 1.05, -5.25),
        1.1,
      );
    } else if (stage === 'ring_closeup') {
      sr.controls.enabled = true;
      orbitKissActiveRef.current = false;
      walkTargetRef.current = museum.proposalCouplePos.clone();
      const ringCenter =
        sr.couple.ringBoxAnchorWorld.lengthSq() > 0.01
          ? sr.couple.ringBoxAnchorWorld.clone()
          : new THREE.Vector3(1.22, 0.72, -5.18);
      const closeCamPos = new THREE.Vector3(
        ringCenter.x + 0.16,
        ringCenter.y + 0.34,
        ringCenter.z + 0.84,
      );
      startCamFlight(closeCamPos, ringCenter, 1.05);
    } else if (stage === 'proposal_zoom') {
      sr.controls.enabled = true;
      orbitKissActiveRef.current = false;
      walkTargetRef.current = museum.proposalCouplePos.clone();
      startCamFlight(
        new THREE.Vector3(1.6, 1.98, -3.95),
        museum.proposalWallCenter.clone(),
        1.05,
      );
    } else if (stage === 'accepted') {
      sr.controls.enabled = true;
      orbitKissActiveRef.current = false;
      walkTargetRef.current = museum.proposalCouplePos.clone();
      startCamFlight(
        new THREE.Vector3(1.6, 1.58, -1.8),
        new THREE.Vector3(1.6, 1.48, -6.6),
        1.15,
      );
    } else if (stage === 'kissing') {
      sr.controls.enabled = true;
      walkTargetRef.current = museum.proposalCouplePos.clone();
      camFlightRef.current = null;
      orbitKissActiveRef.current = true;
    } else if (prevStage !== 'exploring' && stage === 'exploring') {
      sr.controls.enabled = true;
      museum.setDoorOpenProgress(0);
      orbitKissActiveRef.current = false;
      if (
        (prevStage === 'intro' || prevStage === 'tap_to_begin') &&
        sr.couple.group.position.z > 5.8
      ) {
        sr.couple.group.position.copy(_introCoupleEnd);
        sr.couple.group.rotation.y = Math.PI * 0.94;
      }
      flyToThirdPersonFollow(prevStage === 'intro' ? 0.65 : 1.15);
    }
  }, [stage, introReplayNonce]);

  // Smoothly return to third-person follow camera when closing manually inspected photo card
  useEffect(() => {
    const wasActive = prevHasActivePhotoRef.current;
    prevHasActivePhotoRef.current = hasActivePhoto;
    if (
      wasActive &&
      !hasActivePhoto &&
      stage === 'exploring' &&
      !propsRef.current.isAutoTour
    ) {
      flyToThirdPersonFollow(0.95);
    }
  }, [hasActivePhoto, stage]);

  // Guided Auto Tour & Proposal Path Navigation
  useEffect(() => {
    const sr = sceneRefs.current;
    const museum = museumRef.current;
    if (!sr || !museum) return;

    if (headingToProposal) {
      walkTargetRef.current = null;
      camFlightRef.current = null;
      arrivedProposalNotifiedRef.current = false;
      walkPathRef.current = museum.computeWalkPath(
        sr.couple.group.position,
        museum.proposalCouplePos,
      );
      faceLookTargetRef.current = museum.proposalWallCenter.clone();
      return;
    }

    if (activeTourWaypoint && isAutoTour) {
      museum.ensureRoomTexturesLoaded(activeTourWaypoint.roomId);
      walkTargetRef.current = null;
      camFlightRef.current = null;
      arrivedPhotoNotifiedRef.current = false;
      walkPathRef.current = museum.computeWalkPath(
        sr.couple.group.position,
        activeTourWaypoint.walkPos,
      );
      faceLookTargetRef.current = activeTourWaypoint.lookTarget.clone();
    } else if (!isAutoTour) {
      walkPathRef.current = [];
      faceLookTargetRef.current = null;
    }
  }, [activeTourWaypoint, isAutoTour, headingToProposal]);

  // Instant Teleport from Floor Plan Map
  useEffect(() => {
    const sr = sceneRefs.current;
    const museum = museumRef.current;
    if (!sr || !museum || !teleportRequest) return;

    const { x, z, roomId } = teleportRequest;
    walkTargetRef.current = null;
    camFlightRef.current = null;
    manualCoastingRef.current = false;
    orbitKissActiveRef.current = false;
    wasOccludedRef.current = false;

    sr.couple.group.position.set(x, 0, z);
    sr.couple.group.rotation.y = Math.PI;
    sr.controls.target.set(x, FOLLOW_TARGET_HEIGHT, z - FOLLOW_LOOK_AHEAD);
    sr.camera.position.set(
      x,
      FOLLOW_CAM_HEIGHT,
      z - FOLLOW_LOOK_AHEAD + FOLLOW_DIST_BACK,
    );
    const dist = sr.camera.position.distanceTo(sr.controls.target);
    preferredCamDistRef.current = dist;
    activeCamDistRef.current = dist;
    sr.controls.update();

    museum.ensureRoomTexturesLoaded(roomId);
    const room = museum.rooms.find((r) => r.id === roomId);
    if (room) {
      currentRoomIdRef.current = room.id;
      propsRef.current.onRoomChange(room);
    }
  }, [teleportRequest]);

  // Main Three.js WebGL setup & render loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isMobile =
      /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || width < 768;
    const isLowEndMobile = isMobile && (navigator.hardwareConcurrency || 4) <= 4;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf4efe8);
    scene.fog = new THREE.FogExp2(0xf4efe8, 0.009);

    const initFwdX = Math.sin(Math.PI * 0.94);
    const initFwdZ = Math.cos(Math.PI * 0.94);
    const initTargetX = _introCoupleEnd.x + initFwdX * FOLLOW_LOOK_AHEAD;
    const initTargetZ = _introCoupleEnd.z + initFwdZ * FOLLOW_LOOK_AHEAD;
    _introEndTarget.set(initTargetX, FOLLOW_TARGET_HEIGHT, initTargetZ);
    _introEndPos.set(
      initTargetX - initFwdX * FOLLOW_DIST_BACK,
      FOLLOW_CAM_HEIGHT,
      initTargetZ - initFwdZ * FOLLOW_DIST_BACK,
    );

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 80);
    if (
      propsRef.current.stage === 'tap_to_begin' ||
      propsRef.current.stage === 'intro'
    ) {
      camera.position.copy(_introP0);
    } else {
      camera.position.copy(_introEndPos);
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    const pixelRatio = isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio, 1.5);
    renderer.setPixelRatio(pixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.85;
    renderer.shadowMap.enabled = !isSoftwareGl && !isMobile;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    container.appendChild(canvas);

    let composer: EffectComposer | null = null;
    let composerTarget: THREE.WebGLRenderTarget | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl && !isLowEndMobile) {
      composerTarget = new THREE.WebGLRenderTarget(width, height, {
        type: THREE.HalfFloatType,
      });
      composer = new EffectComposer(renderer, composerTarget);
      composer.setPixelRatio(pixelRatio);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(width / 2), Math.floor(height / 2)),
        0.14,
        0.35,
        0.92,
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    scene.environmentIntensity = 0.35;
    pmremGenerator.dispose();

    const ambientLight = new THREE.AmbientLight(0xfff8f0, 0.24);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xfffcf7, 0xd8cec0, 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 0.84);
    keyLight.position.set(4.5, 6.8, 5.5);
    keyLight.castShadow = !isSoftwareGl && !isMobile;
    keyLight.shadow.mapSize.width = isMobile ? 512 : 1024;
    keyLight.shadow.mapSize.height = isMobile ? 512 : 1024;
    keyLight.shadow.radius = 4;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 32;
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xeef2ff, 0.25);
    rimLight.position.set(-5, 5, -6);
    scene.add(rimLight);

    // Gentle warm fill point lights across Main Hall, Timeline Room, and West Gallery
    const mainHallPoint = new THREE.PointLight(0xffedd5, 0.42, 16, 2);
    mainHallPoint.position.set(0.3, 3.4, 0.8);
    const timelinePoint = new THREE.PointLight(0xffedd5, 0.42, 15, 2);
    timelinePoint.position.set(13, 3.4, 0);
    const westWingPoint = new THREE.PointLight(0xffedd5, 0.42, 16, 2);
    westWingPoint.position.set(-13, 3.4, 0);
    const pointLights = [mainHallPoint, timelinePoint, westWingPoint];
    pointLights.forEach((p) => scene.add(p));

    const spotProposal = new THREE.SpotLight(
      0xfff6ea,
      1.35,
      11,
      Math.PI / 3.4,
      0.85,
      2.0,
    );
    spotProposal.position.set(1.6, 3.85, -3.6);
    spotProposal.target.position.set(1.6, 1.9, -6.7);
    scene.add(spotProposal);
    scene.add(spotProposal.target);

    // Warm doorway spill light during Cinematic Intro
    const introPortalLight = new THREE.PointLight(0xffdfb0, 0, 12, 2);
    introPortalLight.position.set(0, 2.2, 6.2);
    scene.add(introPortalLight);

    // Soft romantic spotlight above dancers during Dance Moment
    const danceSpotLight = new THREE.SpotLight(
      0xfff1dc,
      0,
      9.5,
      Math.PI / 4.2,
      0.85,
      2.0,
    );
    danceSpotLight.position.set(0, 3.85, 2.75);
    danceSpotLight.target.position.set(0, 0.9, 2.75);
    scene.add(danceSpotLight);
    scene.add(danceSpotLight.target);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const museum = createMuseum(propsRef.current.config, maxAnisotropy);
    museumRef.current = museum;
    scene.add(museum.group);
    museum.setLightingMode(
      propsRef.current.config.lightingMode,
      scene,
      hemiLight,
      keyLight,
      rimLight,
      ambientLight,
      pointLights,
    );
    museum.updateAnniversaryBoard(
      propsRef.current.config.anniversaryDate,
      `${propsRef.current.config.proposerName} & ${propsRef.current.config.recipientName}`,
      propsRef.current.anniversaryLabels,
    );
    museum.setSecretUnlocked(propsRef.current.secretUnlocked);
    museum.updateSecretRoomPlaque(
      propsRef.current.config.recipientName,
      propsRef.current.secretRoomLabels.favoriteSuffix,
      propsRef.current.secretRoomLabels.roomTitle,
    );

    // Preload Main Hall & first Album Room immediately while in Tap to Begin
    const firstAlbumId = propsRef.current.config.albums[0]?.id;
    if (firstAlbumId) {
      museum.ensureRoomTexturesLoaded(firstAlbumId);
    }

    const couple = createCouple(
      propsRef.current.config.proposerOutfit,
      propsRef.current.config.partnerOutfit,
    );
    if (
      propsRef.current.stage === 'tap_to_begin' ||
      propsRef.current.stage === 'intro'
    ) {
      couple.group.position.copy(_introCoupleStart);
      couple.group.rotation.y = Math.PI;
    } else {
      couple.group.position.copy(_introCoupleEnd);
      couple.group.rotation.y = Math.PI * 0.94;
    }
    scene.add(couple.group);

    const controls = new OrbitControls(camera, canvas);
    if (
      propsRef.current.stage === 'tap_to_begin' ||
      propsRef.current.stage === 'intro'
    ) {
      controls.target.copy(_introStartTarget);
      controls.enabled = false;
    } else {
      controls.target.copy(_introEndTarget);
    }
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.78;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minPolarAngle = 0.42;
    controls.minDistance = 1.6;
    controls.maxDistance = 6.2;
    controls.update();

    const initDist = camera.position.distanceTo(controls.target);
    preferredCamDistRef.current = initDist;
    activeCamDistRef.current = initDist;

    sceneRefs.current = {
      scene,
      renderer,
      camera,
      controls,
      ambientLight,
      hemiLight,
      keyLight,
      rimLight,
      pointLights,
      couple,
      maxAnisotropy,
    };

    propsRef.current.onWorldBuilt(museum.rooms, museum.waypoints);
    const initialRoom = museum.rooms[0];
    if (initialRoom) propsRef.current.onRoomChange(initialRoom);

    const onControlStart = () => {
      camFlightRef.current = null;
      orbitKissActiveRef.current = false;
    };
    controls.addEventListener('start', onControlStart);

    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const raycaster = new THREE.Raycaster();
    const camRaycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onWheel = (e: WheelEvent) => {
      if (propsRef.current.stage === 'exploring') {
        preferredCamDistRef.current = THREE.MathUtils.clamp(
          preferredCamDistRef.current + e.deltaY * 0.0025,
          2.0,
          6.2,
        );
      }
    };
    canvas.addEventListener('wheel', onWheel, { passive: true });

    const setPointerFromEvent = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      const activeMuseum = museumRef.current;
      if (!activeMuseum) return;

      if (propsRef.current.decorateMode) {
        setPointerFromEvent(e);
        const itemHits = raycaster.intersectObjects(
          activeMuseum.placedItemHitMeshes,
          false,
        );
        if (itemHits.length > 0) {
          const itemId = itemHits[0].object.userData.placedItemId as string;
          const found = propsRef.current.config.placedItems.find(
            (p) => p.id === itemId,
          );
          if (found) {
            controls.enabled = false;
            draggingItemRef.current = {
              id: found.id,
              roomId: found.roomId,
              x: found.x,
              y: found.y,
              z: found.z,
              rotY: found.rotY,
            };
            propsRef.current.onSelectPlacedItem(found.id);
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const drag = draggingItemRef.current;
      const activeMuseum = museumRef.current;
      if (!drag || !activeMuseum) return;

      const placedObj = propsRef.current.config.placedItems.find(
        (p) => p.id === drag.id,
      );
      if (!placedObj) return;

      setPointerFromEvent(e);

      if (WALL_MOUNT_TYPES.has(placedObj.type)) {
        const wallHits = raycaster.intersectObjects(
          activeMuseum.wallHitMeshes,
          false,
        );
        if (wallHits.length > 0) {
          const hit = wallHits[0];
          const nx = (hit.object.userData.normalX as number) || 0;
          const nz = (hit.object.userData.normalZ as number) || 0;
          const x = hit.point.x + nx * 0.18;
          const y = THREE.MathUtils.clamp(hit.point.y, 1.0, 3.1);
          const z = hit.point.z + nz * 0.18;
          const rotY = Math.atan2(nx, nz);
          drag.x = x;
          drag.y = y;
          drag.z = z;
          drag.rotY = rotY;
          activeMuseum.updatePlacedItemTransform(drag.id, x, y, z, rotY);
          return;
        }
      }

      const floorHits = raycaster.intersectObjects(
        activeMuseum.floorHitMeshes,
        false,
      );
      if (floorHits.length > 0) {
        const hit = floorHits[0];
        const x = hit.point.x;
        const z = hit.point.z;
        const y =
          placedObj.type === 'rug' || placedObj.type === 'alpona_rug'
            ? 0.016
            : 0;
        drag.x = x;
        drag.y = y;
        drag.z = z;
        activeMuseum.updatePlacedItemTransform(drag.id, x, y, z, drag.rotY);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const drag = draggingItemRef.current;
      if (drag) {
        draggingItemRef.current = null;
        controls.enabled = true;
        propsRef.current.onCommitPlacedItemPosition(
          drag.id,
          drag.x,
          drag.y,
          drag.z,
          drag.rotY,
        );
        return;
      }

      const dist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y,
      );
      if (
        dist > 6 ||
        propsRef.current.stage === 'intro' ||
        propsRef.current.stage === 'tap_to_begin' ||
        propsRef.current.stage === 'dancing' ||
        propsRef.current.stage === 'final'
      ) {
        return;
      }

      const activeMuseum = museumRef.current;
      if (!activeMuseum) return;

      setPointerFromEvent(e);

      if (propsRef.current.decorateMode) {
        const itemHits = raycaster.intersectObjects(
          activeMuseum.placedItemHitMeshes,
          false,
        );
        if (itemHits.length > 0) {
          propsRef.current.onSelectPlacedItem(
            itemHits[0].object.userData.placedItemId as string,
          );
          return;
        }
        propsRef.current.onSelectPlacedItem(null);
      }

      const propHits = raycaster.intersectObject(
        activeMuseum.proposalHitMesh,
        false,
      );
      if (propHits.length > 0) {
        propsRef.current.onOpenProposalZoom();
        return;
      }

      const interHits = raycaster.intersectObjects(
        activeMuseum.interactiveMeshes,
        false,
      );
      if (interHits.length > 0) {
        const iType = interHits[0].object.userData.interactiveType as string;
        if (iType === 'love_letter') {
          propsRef.current.onOpenLoveLetter();
          return;
        }
        if (iType === 'memory_jar') {
          propsRef.current.onOpenMemoryJar();
          return;
        }
        if (iType === 'golden_door') {
          if (!propsRef.current.secretUnlocked) {
            propsRef.current.onTapLockedGoldenDoor();
            return;
          }
        }
      }

      const artHits = raycaster.intersectObjects(
        activeMuseum.exhibitHitMeshes,
        false,
      );
      if (artHits.length > 0) {
        const ud = artHits[0].object.userData;
        const photo = ud.photo as AlbumPhoto;
        const roomId = ud.roomId as string;
        activeMuseum.ensureRoomTexturesLoaded(roomId);
        if (photo) {
          propsRef.current.onVisitPhoto(photo.id);
          propsRef.current.onSelectPhoto(photo);
          walkTargetRef.current = (ud.walkPos as THREE.Vector3).clone();
          startCamFlight(
            ud.cameraPos as THREE.Vector3,
            ud.lookTarget as THREE.Vector3,
            1.05,
          );
        }
        return;
      }

      if (propsRef.current.stage === 'exploring') {
        const floorHits = raycaster.intersectObjects(
          activeMuseum.floorHitMeshes,
          false,
        );
        if (floorHits.length > 0) {
          const hitPoint = floorHits[0].point.clone();
          hitPoint.y = 0;
          activeMuseum.clampWalkPosition(hitPoint);
          walkTargetRef.current = hitPoint;
          camFlightRef.current = null;
          manualCoastingRef.current = false;
          propsRef.current.onClearWaypoint();
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
      if (bloomPass) {
        bloomPass.resolution.set(Math.floor(w / 2), Math.floor(h / 2));
      }
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    propsRef.current.onSceneReady();

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let kissOrbitAngle = 0;
    let autoTriggeredProposal = false;
    let lastHeartbeatAt = -10;
    let lastProxVisitedPhotoId = '';

    // Smoothed joystick & velocity state for buttery acceleration / deceleration
    let smoothJoyX = 0;
    let smoothJoyY = 0;
    let velX = 0;
    let velZ = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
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
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const currentStage = propsRef.current.stage;
      const activeMuseum = museumRef.current;
      const activeCouple = sceneRefs.current?.couple || couple;

      let walkSpeed = 0;

      if (activeMuseum) {
        if (currentStage === 'tap_to_begin') {
          velX = 0;
          velZ = 0;
          smoothJoyX = 0;
          smoothJoyY = 0;
          manualCoastingRef.current = false;
          activeMuseum.setDoorOpenProgress(0);
          introPortalLight.intensity = 0;
          danceSpotLight.intensity = 0;
          activeCouple.group.position.copy(_introCoupleStart);
          activeCouple.group.rotation.y = Math.PI;
          camera.position.copy(_introP0);
          controls.target.copy(_introStartTarget);
          controls.update();
        } else if (currentStage === 'intro') {
          velX = 0;
          velZ = 0;
          smoothJoyX = 0;
          smoothJoyY = 0;
          manualCoastingRef.current = false;
          introElapsedRef.current += dt;
          const t = introElapsedRef.current;

          let doorOpen = 0;
          if (t >= 0.25 && t < 2.25) {
            doorOpen = easeInOutCubic((t - 0.25) / 2.0);
          } else if (t >= 2.25 && t < 5.5) {
            doorOpen = 1;
          } else if (t >= 5.5 && t <= 6.65) {
            doorOpen = 1 - easeInOutCubic((t - 5.5) / 1.15);
          }
          activeMuseum.setDoorOpenProgress(doorOpen);
          introPortalLight.intensity = doorOpen * 1.65;
          danceSpotLight.intensity = THREE.MathUtils.damp(
            danceSpotLight.intensity,
            0,
            8,
            dt,
          );

          if (t >= 1.5 && t <= 5.7) {
            const walkU = easeInOutCubic((t - 1.5) / 4.2);
            activeCouple.group.position.lerpVectors(
              _introCoupleStart,
              _introCoupleEnd,
              walkU,
            );
            const targetRot =
              t < 5.1 ? Math.PI * 0.985 : Math.PI * 0.94;
            let angleDiff = targetRot - activeCouple.group.rotation.y;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            activeCouple.group.rotation.y += angleDiff * Math.min(1, dt * 6);
            walkSpeed = 1.52;
          } else if (t > 5.7) {
            activeCouple.group.position.copy(_introCoupleEnd);
            let angleDiff = Math.PI * 0.94 - activeCouple.group.rotation.y;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            activeCouple.group.rotation.y += angleDiff * Math.min(1, dt * 8);
            walkSpeed = 0;
          } else {
            activeCouple.group.position.copy(_introCoupleStart);
            activeCouple.group.rotation.y = Math.PI;
            walkSpeed = 0;
          }

          if (t >= 1.8) {
            const u = easeInOutCubic(Math.min(1, (t - 1.8) / 4.8));
            const inv = 1 - u;
            camera.position.set(
              inv * inv * _introP0.x + 2 * inv * u * _introP1.x + u * u * _introEndPos.x,
              inv * inv * _introP0.y + 2 * inv * u * _introP1.y + u * u * _introEndPos.y,
              inv * inv * _introP0.z + 2 * inv * u * _introP1.z + u * u * _introEndPos.z,
            );
            controls.target.lerpVectors(_introStartTarget, _introEndTarget, u);
          } else {
            camera.position.copy(_introP0);
            controls.target.copy(_introStartTarget);
          }

          if (t >= 6.75 && !introDoneNotifiedRef.current) {
            introDoneNotifiedRef.current = true;
            activeMuseum.setDoorOpenProgress(0);
            introPortalLight.intensity = 0;
            controls.enabled = true;
            propsRef.current.onIntroComplete();
          }
        } else if (currentStage === 'exploring') {
          introPortalLight.intensity = THREE.MathUtils.damp(
            introPortalLight.intensity,
            0,
            8,
            dt,
          );
          danceSpotLight.intensity = THREE.MathUtils.damp(
            danceSpotLight.intensity,
            0,
            8,
            dt,
          );

          const keyFwd =
            (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) -
            (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
          const keySide =
            (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) -
            (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);

          const joy = joystickRef.current;
          const rawJoyMag = Math.hypot(joy.x, joy.y);
          const rawJoyX = rawJoyMag > 0.06 ? joy.x : 0;
          const rawJoyY = rawJoyMag > 0.06 ? joy.y : 0;
          smoothJoyX = THREE.MathUtils.damp(smoothJoyX, rawJoyX, 11, dt);
          smoothJoyY = THREE.MathUtils.damp(smoothJoyY, rawJoyY, 11, dt);

          const fwdInput = keyFwd !== 0 ? keyFwd : smoothJoyY;
          const sideInput = keySide !== 0 ? keySide : smoothJoyX;
          const hasManualInput =
            Math.abs(fwdInput) > 0.04 || Math.abs(sideInput) > 0.04;

          let targetVelX = 0;
          let targetVelZ = 0;

          if (hasManualInput) {
            walkTargetRef.current = null;
            walkPathRef.current = [];
            faceLookTargetRef.current = null;
            camFlightRef.current = null;
            manualCoastingRef.current = true;

            camera.getWorldDirection(_vec3A);
            _vec3A.y = 0;
            if (_vec3A.lengthSq() > 1e-5) {
              _vec3A.normalize();
            } else {
              _vec3A.set(0, 0, -1);
            }
            _vec3B.set(-_vec3A.z, 0, _vec3A.x);

            _moveDir
              .set(0, 0, 0)
              .addScaledVector(_vec3A, fwdInput)
              .addScaledVector(_vec3B, sideInput);
            const inputMag = Math.min(1, _moveDir.length());
            if (inputMag > 1e-4) {
              _moveDir.normalize();
              const desiredSpeed = 2.8 * inputMag;
              targetVelX = _moveDir.x * desiredSpeed;
              targetVelZ = _moveDir.z * desiredSpeed;
            }
          } else if (
            walkPathRef.current.length > 0 &&
            (propsRef.current.isAutoTour || propsRef.current.headingToProposal)
          ) {
            manualCoastingRef.current = false;
            while (walkPathRef.current.length > 0) {
              const nextPt = walkPathRef.current[0];
              const dx = nextPt.x - activeCouple.group.position.x;
              const dz = nextPt.z - activeCouple.group.position.z;
              const dist = Math.hypot(dx, dz);
              const threshold = walkPathRef.current.length > 1 ? 0.28 : 0.14;
              if (dist <= threshold) {
                walkPathRef.current.shift();
                if (walkPathRef.current.length === 0) {
                  if (
                    propsRef.current.headingToProposal &&
                    !arrivedProposalNotifiedRef.current
                  ) {
                    arrivedProposalNotifiedRef.current = true;
                    propsRef.current.onReachedProposalSpot();
                  } else if (
                    propsRef.current.activeTourWaypoint &&
                    !arrivedPhotoNotifiedRef.current
                  ) {
                    arrivedPhotoNotifiedRef.current = true;
                    propsRef.current.onArrivedAtTourWaypoint(
                      propsRef.current.activeTourWaypoint,
                    );
                  }
                }
              } else {
                const isFinalPt = walkPathRef.current.length === 1;
                const desiredSpeed = isFinalPt
                  ? Math.min(2.35, Math.max(0.8, dist * 3.8))
                  : 2.35;
                targetVelX = (dx / dist) * desiredSpeed;
                targetVelZ = (dz / dist) * desiredSpeed;
                break;
              }
            }
          } else if (walkTargetRef.current) {
            manualCoastingRef.current = false;
            const toTarget = _vec3A.subVectors(
              walkTargetRef.current,
              activeCouple.group.position,
            );
            toTarget.y = 0;
            const dist = toTarget.length();
            if (dist > 0.08) {
              toTarget.normalize();
              const desiredSpeed = Math.min(2.55, dist * 4.5);
              targetVelX = toTarget.x * desiredSpeed;
              targetVelZ = toTarget.z * desiredSpeed;
            } else {
              walkTargetRef.current = null;
            }
          }

          const dampRate =
            Math.hypot(targetVelX, targetVelZ) > Math.hypot(velX, velZ)
              ? 11.5
              : 9.0;
          velX = THREE.MathUtils.damp(velX, targetVelX, dampRate, dt);
          velZ = THREE.MathUtils.damp(velZ, targetVelZ, dampRate, dt);

          const currentSpeed = Math.hypot(velX, velZ);
          if (currentSpeed > 0.015) {
            activeCouple.group.position.x += velX * dt;
            activeCouple.group.position.z += velZ * dt;
            activeMuseum.clampWalkPosition(activeCouple.group.position);

            const targetAngle = Math.atan2(velX, velZ);
            let angleDiff = targetAngle - activeCouple.group.rotation.y;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            activeCouple.group.rotation.y += angleDiff * Math.min(1, dt * 10);

            walkSpeed = currentSpeed;
          } else {
            velX = 0;
            velZ = 0;
            if (!hasManualInput) manualCoastingRef.current = false;

            if (faceLookTargetRef.current && walkPathRef.current.length === 0) {
              const targetAngle = Math.atan2(
                faceLookTargetRef.current.x - activeCouple.group.position.x,
                faceLookTargetRef.current.z - activeCouple.group.position.z,
              );
              let angleDiff = targetAngle - activeCouple.group.rotation.y;
              while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
              while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
              activeCouple.group.rotation.y += angleDiff * Math.min(1, dt * 6);
            }
          }

          if (!propsRef.current.isAutoTour) {
            const distToProposal = activeCouple.group.position.distanceTo(
              activeMuseum.proposalCouplePos,
            );
            if (distToProposal < 1.1 && !autoTriggeredProposal) {
              autoTriggeredProposal = true;
              propsRef.current.onReachedProposalSpot();
            } else if (distToProposal > 2.2) {
              autoTriggeredProposal = false;
            }
          }

          // Room detection for lazy photo hydration & room song metadata
          const detectedRoom = activeMuseum.getRoomAtPosition(
            activeCouple.group.position.x,
            activeCouple.group.position.z,
          );
          if (detectedRoom && detectedRoom.id !== currentRoomIdRef.current) {
            currentRoomIdRef.current = detectedRoom.id;
            activeMuseum.ensureRoomTexturesLoaded(detectedRoom.id);
            propsRef.current.onRoomChange(detectedRoom);
          }
        } else if (currentStage === 'dancing') {
          introPortalLight.intensity = 0;
          smoothJoyX = 0;
          smoothJoyY = 0;
          manualCoastingRef.current = false;

          let walkingToDance = false;
          while (dancePathRef.current.length > 0) {
            const nextPt = dancePathRef.current[0];
            const dx = nextPt.x - activeCouple.group.position.x;
            const dz = nextPt.z - activeCouple.group.position.z;
            const dist = Math.hypot(dx, dz);
            const threshold = dancePathRef.current.length > 1 ? 0.26 : 0.14;
            if (dist <= threshold) {
              dancePathRef.current.shift();
            } else {
              walkingToDance = true;
              const desiredSpeed =
                dancePathRef.current.length === 1
                  ? Math.min(2.35, Math.max(0.9, dist * 4.0))
                  : 2.45;
              velX = THREE.MathUtils.damp(velX, (dx / dist) * desiredSpeed, 10, dt);
              velZ = THREE.MathUtils.damp(velZ, (dz / dist) * desiredSpeed, 10, dt);
              activeCouple.group.position.x += velX * dt;
              activeCouple.group.position.z += velZ * dt;
              activeMuseum.clampWalkPosition(activeCouple.group.position);

              const targetAngle = Math.atan2(velX, velZ);
              let angleDiff = targetAngle - activeCouple.group.rotation.y;
              while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
              while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
              activeCouple.group.rotation.y += angleDiff * Math.min(1, dt * 9);
              walkSpeed = Math.hypot(velX, velZ);
              break;
            }
          }

          if (!walkingToDance) {
            velX = 0;
            velZ = 0;
            walkSpeed = 0;
            activeCouple.group.position.x = THREE.MathUtils.damp(
              activeCouple.group.position.x,
              danceTargetRef.current.x,
              7,
              dt,
            );
            activeCouple.group.position.z = THREE.MathUtils.damp(
              activeCouple.group.position.z,
              danceTargetRef.current.z,
              7,
              dt,
            );
            let angleDiff = 0 - activeCouple.group.rotation.y;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            activeCouple.group.rotation.y += angleDiff * Math.min(1, dt * 6);

            dancePerformElapsedRef.current += dt;
            if (
              dancePerformElapsedRef.current >= 27.5 &&
              !danceCompletedNotifiedRef.current
            ) {
              danceCompletedNotifiedRef.current = true;
              propsRef.current.onDanceComplete();
            }
          }

          danceSpotLight.position.set(
            activeCouple.group.position.x,
            3.85,
            activeCouple.group.position.z,
          );
          danceSpotLight.target.position.set(
            activeCouple.group.position.x,
            0.9,
            activeCouple.group.position.z,
          );
          danceSpotLight.intensity = THREE.MathUtils.damp(
            danceSpotLight.intensity,
            1.95,
            5,
            dt,
          );
        } else if (currentStage === 'final') {
          introPortalLight.intensity = 0;
          danceSpotLight.intensity = THREE.MathUtils.damp(
            danceSpotLight.intensity,
            0.9,
            4,
            dt,
          );
          velX = 0;
          velZ = 0;
          smoothJoyX = 0;
          smoothJoyY = 0;
          manualCoastingRef.current = false;
        } else {
          introPortalLight.intensity = 0;
          danceSpotLight.intensity = THREE.MathUtils.damp(
            danceSpotLight.intensity,
            0,
            8,
            dt,
          );
          velX = 0;
          velZ = 0;
          smoothJoyX = 0;
          smoothJoyY = 0;
          manualCoastingRef.current = false;

          activeCouple.group.position.x = THREE.MathUtils.damp(
            activeCouple.group.position.x,
            activeMuseum.proposalCouplePos.x,
            6,
            dt,
          );
          activeCouple.group.position.z = THREE.MathUtils.damp(
            activeCouple.group.position.z,
            activeMuseum.proposalCouplePos.z,
            6,
            dt,
          );
          let angleDiff = 0 - activeCouple.group.rotation.y;
          while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
          while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
          activeCouple.group.rotation.y += angleDiff * Math.min(1, dt * 8);
        }
      }

      const isThirdPersonFollow =
        currentStage === 'exploring' &&
        !camFlightRef.current &&
        (!propsRef.current.hasActivePhoto || propsRef.current.isAutoTour) &&
        !draggingItemRef.current;

      if (currentStage === 'intro' || currentStage === 'tap_to_begin') {
        // Intro / tap-to-begin camera already updated cleanly above
      } else if (camFlightRef.current) {
        const flight = camFlightRef.current;
        flight.elapsed += dt;
        const t = Math.min(1, flight.elapsed / flight.duration);
        const posAlpha = easeInOutCubic(t);
        const targetAlpha = easeOutCubic(Math.min(1, t * 1.15));

        camera.position.lerpVectors(flight.startPos, flight.endPos, posAlpha);
        controls.target.lerpVectors(
          flight.startTarget,
          flight.endTarget,
          targetAlpha,
        );

        if (t >= 1) {
          camFlightRef.current = null;
        }
        controls.update();
      } else if ((currentStage === 'dancing' || currentStage === 'final') && activeMuseum) {
        danceOrbitAngleRef.current += dt * (currentStage === 'final' ? 0.16 : 0.24);
        const baseOrbitDist =
          currentStage === 'final'
            ? 2.75
            : 2.62 + Math.sin(danceOrbitAngleRef.current * 1.35) * 0.58;
        const desiredX =
          activeCouple.group.position.x +
          Math.sin(danceOrbitAngleRef.current) * baseOrbitDist;
        const desiredZ =
          activeCouple.group.position.z +
          Math.cos(danceOrbitAngleRef.current) * baseOrbitDist;
        const desiredY = 1.62 + Math.sin(danceOrbitAngleRef.current * 0.7) * 0.14;

        _camRayOrigin.set(
          activeCouple.group.position.x,
          1.45,
          activeCouple.group.position.z,
        );
        _camRayDir.set(desiredX, desiredY, desiredZ).sub(_camRayOrigin);
        const rayLen = _camRayDir.length();
        let clampedX = desiredX;
        let clampedY = desiredY;
        let clampedZ = desiredZ;
        if (rayLen > 1e-4) {
          _camRayDir.divideScalar(rayLen);
          camRaycaster.set(_camRayOrigin, _camRayDir);
          camRaycaster.near = 0.05;
          camRaycaster.far = baseOrbitDist + 0.35;
          const hits = camRaycaster.intersectObjects(
            activeMuseum.cameraColliderMeshes,
            false,
          );
          if (hits.length > 0 && hits[0].distance < baseOrbitDist) {
            const safeDist = Math.max(1.35, hits[0].distance - 0.38);
            clampedX = _camRayOrigin.x + _camRayDir.x * safeDist;
            clampedY = _camRayOrigin.y + _camRayDir.y * safeDist;
            clampedZ = _camRayOrigin.z + _camRayDir.z * safeDist;
          }
        }

        camera.position.x = THREE.MathUtils.damp(camera.position.x, clampedX, 3.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, clampedY, 3.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, clampedZ, 3.2, dt);
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          activeCouple.group.position.x,
          4.2,
          dt,
        );
        controls.target.y = THREE.MathUtils.damp(controls.target.y, 1.18, 4.2, dt);
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          activeCouple.group.position.z,
          4.2,
          dt,
        );
        controls.update();
      } else if (
        currentStage === 'kissing' &&
        orbitKissActiveRef.current &&
        activeMuseum
      ) {
        kissOrbitAngle += dt * 0.22;
        const radius = 2.65;
        const desiredX =
          activeMuseum.proposalCouplePos.x + Math.sin(kissOrbitAngle) * radius;
        const desiredZ =
          activeMuseum.proposalCouplePos.z + Math.cos(kissOrbitAngle) * radius;
        const desiredY = 1.48 + Math.sin(kissOrbitAngle * 0.6) * 0.12;

        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredX, 2.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredY, 2.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredZ, 2.5, dt);
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          activeMuseum.proposalCouplePos.x,
          3.5,
          dt,
        );
        controls.target.y = THREE.MathUtils.damp(controls.target.y, 1.25, 3.5, dt);
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          activeMuseum.proposalCouplePos.z,
          3.5,
          dt,
        );
        controls.update();
      } else if (isThirdPersonFollow && activeMuseum) {
        // Third-person follow: smoothly track look-at point ahead of couple
        const rotY = activeCouple.group.rotation.y;
        const fwdX = Math.sin(rotY);
        const fwdZ = Math.cos(rotY);
        const desiredTargetX = activeCouple.group.position.x + fwdX * FOLLOW_LOOK_AHEAD;
        const desiredTargetY = FOLLOW_TARGET_HEIGHT;
        const desiredTargetZ = activeCouple.group.position.z + fwdZ * FOLLOW_LOOK_AHEAD;

        const prevTX = controls.target.x;
        const prevTY = controls.target.y;
        const prevTZ = controls.target.z;

        controls.target.x = THREE.MathUtils.damp(prevTX, desiredTargetX, 10, dt);
        controls.target.y = THREE.MathUtils.damp(prevTY, desiredTargetY, 10, dt);
        controls.target.z = THREE.MathUtils.damp(prevTZ, desiredTargetZ, 10, dt);

        camera.position.x += controls.target.x - prevTX;
        camera.position.y += controls.target.y - prevTY;
        camera.position.z += controls.target.z - prevTZ;

        controls.update();

        // Preserve user's preferred distance when unobstructed, then clamp against walls
        _camTargetOffset.subVectors(camera.position, controls.target);
        const curOrbitDist = _camTargetOffset.length();
        if (!wasOccludedRef.current && curOrbitDist > 0.5) {
          preferredCamDistRef.current = THREE.MathUtils.clamp(
            curOrbitDist,
            2.0,
            6.2,
          );
        }

        _camRayOrigin.set(
          activeCouple.group.position.x,
          1.55,
          activeCouple.group.position.z,
        );
        _camRayDir.subVectors(camera.position, _camRayOrigin);
        const rayLen = _camRayDir.length();
        let targetDist = preferredCamDistRef.current;

        if (rayLen > 1e-4) {
          _camRayDir.divideScalar(rayLen);
          camRaycaster.set(_camRayOrigin, _camRayDir);
          camRaycaster.near = 0.05;
          camRaycaster.far = preferredCamDistRef.current + 0.5;
          const hits = camRaycaster.intersectObjects(
            activeMuseum.cameraColliderMeshes,
            false,
          );
          if (hits.length > 0 && hits[0].distance < preferredCamDistRef.current + 0.35) {
            targetDist = Math.max(1.15, hits[0].distance - 0.38);
            wasOccludedRef.current = true;
          } else {
            wasOccludedRef.current = false;
          }
        }

        const distDamp = targetDist < activeCamDistRef.current ? 18 : 6;
        activeCamDistRef.current = THREE.MathUtils.damp(
          activeCamDistRef.current,
          targetDist,
          distDamp,
          dt,
        );

        if (curOrbitDist > 1e-4) {
          _camTargetOffset.divideScalar(curOrbitDist);
          camera.position
            .copy(controls.target)
            .addScaledVector(_camTargetOffset, activeCamDistRef.current);
        }
        camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.85, 3.65);
      } else {
        controls.update();
      }

      activeCouple.update(
        dt,
        elapsed,
        currentStage,
        walkSpeed,
        dancePerformElapsedRef.current,
      );
      if (activeMuseum) {
        const proxPos =
          currentStage === 'exploring' ? activeCouple.group.position : _farAwayPos;
        const prox = activeMuseum.updateFrameProximity(proxPos, elapsed, dt);
        if (
          currentStage === 'exploring' &&
          prox.nearestPhotoId !== null &&
          prox.dist <= 2.05
        ) {
          if (elapsed - lastHeartbeatAt >= 0.88) {
            lastHeartbeatAt = elapsed;
            musicManager.playHeartbeat(0.28 + prox.intensity * 0.42);
            if (
              !propsRef.current.heartbeatMuted &&
              typeof navigator !== 'undefined' &&
              typeof navigator.vibrate === 'function'
            ) {
              try {
                navigator.vibrate([26, 65, 32]);
              } catch {
                // ignore unsupported vibrate errors
              }
            }
          }
          if (prox.dist <= 1.85 && prox.nearestPhotoId !== lastProxVisitedPhotoId) {
            lastProxVisitedPhotoId = prox.nearestPhotoId;
            propsRef.current.onVisitPhoto(prox.nearestPhotoId);
          }
        }

        const showHearts =
          currentStage === 'accepted' ||
          currentStage === 'kissing' ||
          currentStage === 'dancing' ||
          currentStage === 'final';
        activeMuseum.updateParticles(
          dt,
          elapsed,
          propsRef.current.config.particleEffect,
          activeCouple.group.position,
          showHearts,
          currentStage === 'kissing'
            ? 1.45
            : currentStage === 'dancing'
              ? 1.0
              : currentStage === 'final'
                ? 0.65
                : 1.0,
          currentStage === 'dancing',
          currentStage === 'kissing',
        );
      }

      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const canShowBadges =
        currentStage !== 'tap_to_begin' &&
        currentStage !== 'proposal_zoom' &&
        currentStage !== 'intro' &&
        currentStage !== 'memory_flash' &&
        currentStage !== 'countdown' &&
        currentStage !== 'ring_closeup' &&
        currentStage !== 'final';

      _projVec.copy(activeCouple.proposerHeadAnchorWorld).project(camera);
      const pVis = canShowBadges && _projVec.z < 1 && _projVec.z > -1;
      let px = ((_projVec.x + 1) / 2) * w;
      let py = (-(_projVec.y - 1) / 2) * h;

      _projVec.copy(activeCouple.partnerHeadAnchorWorld).project(camera);
      const rVis = canShowBadges && _projVec.z < 1 && _projVec.z > -1;
      let rx = ((_projVec.x + 1) / 2) * w;
      let ry = (-(_projVec.y - 1) / 2) * h;

      if (pVis && rVis && Math.abs(py - ry) < 28) {
        const dx = px - rx;
        const minSep = 74;
        if (Math.abs(dx) < minSep) {
          const push = (minSep - Math.abs(dx)) * 0.5;
          if (dx >= 0) {
            px += push;
            rx -= push;
          } else {
            px -= push;
            rx += push;
          }
        }
      }

      propsRef.current.onBadgeMove({
        proposer: { x: px, y: py, visible: pVis },
        partner: { x: rx, y: ry, visible: rVis },
      });

      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      sceneRefs.current?.couple.dispose();
      museumRef.current?.dispose();
      composer?.dispose();
      composerTarget?.dispose();
      renderer.dispose();
      sceneRefs.current = null;
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [joystickRef]);

  return (
    <div className="relative w-full h-full">
      <div
        ref={mountRef}
        className={`w-full h-full touch-none ${
          decorateMode
            ? 'cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
      />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#eae5dc] text-[#2b2420] p-6 text-center">
          <div className="max-w-sm space-y-2">
            <h2 className="font-display-serif text-2xl font-semibold">
              {config.museumTitle}
            </h2>
            <p className="text-sm text-[#6b6259]">
              3D graphics context paused. Reload the page to restore the gallery view.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
