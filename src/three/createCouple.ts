import * as THREE from 'three';
import { OutfitStyle, StoryStage } from '../types/museum';

interface PersonRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  ringBox?: THREE.Group;
  ringBoxLidPivot?: THREE.Group;
  ringSparkleGroup?: THREE.Group;
  ringLight?: THREE.PointLight;
}

export interface CoupleSystem {
  group: THREE.Group;
  proposer: PersonRig;
  partner: PersonRig;
  proposerHeadAnchorWorld: THREE.Vector3;
  partnerHeadAnchorWorld: THREE.Vector3;
  ringBoxAnchorWorld: THREE.Vector3;
  update: (
    dt: number,
    elapsed: number,
    stage: StoryStage,
    walkSpeed: number,
    danceTime?: number,
  ) => void;
  dispose: () => void;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.06,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(20, 16, 14, 0.46)');
  grad.addColorStop(0.55, 'rgba(20, 16, 14, 0.2)');
  grad.addColorStop(1, 'rgba(20, 16, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSneaker(matMain: THREE.Material, matSole: THREE.Material): THREE.Group {
  const shoe = new THREE.Group();

  const sole = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.032, 0.23),
    matSole,
  );
  sole.position.set(0, 0.016, 0.035);
  sole.castShadow = true;
  shoe.add(sole);

  const upper = new THREE.Mesh(
    new THREE.BoxGeometry(0.102, 0.065, 0.21),
    matMain,
  );
  upper.position.set(0, 0.058, 0.03);
  upper.castShadow = true;
  shoe.add(upper);

  const toe = new THREE.Mesh(
    new THREE.SphereGeometry(0.051, 12, 10),
    matMain,
  );
  toe.scale.set(1, 0.68, 1.15);
  toe.position.set(0, 0.05, 0.115);
  toe.castShadow = true;
  shoe.add(toe);

  return shoe;
}

function buildPerson(options: {
  isProposer: boolean;
  outfit: OutfitStyle;
}): { rig: PersonRig; disposables: Array<{ dispose: () => void }> } {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const { isProposer, outfit } = options;

  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: isProposer ? 0xe4b499 : 0xe8baa0,
      roughness: 0.65,
      metalness: 0.0,
    }),
  );
  const hairMat = track(
    new THREE.MeshStandardMaterial({
      color: isProposer ? 0x1d1817 : 0x1a1514,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );

  // Outfit-specific color palette
  const topColor =
    outfit === 'bengali'
      ? isProposer
        ? 0xf7efe0 // cream silk panjabi
        : 0xfbf7ef // off-white taant/garad shari
      : outfit === 'modern'
        ? isProposer
          ? 0x242a38 // tailored navy/charcoal blazer
          : 0x7c2038 // deep wine evening top
        : isProposer
          ? 0xea8ca3 // classic soft pink cardigan
          : 0xeb92a8;

  const shirtColor =
    outfit === 'bengali'
      ? 0xfdf8ee
      : outfit === 'modern'
        ? 0xf4f5f7
        : 0xf6f3ee;

  const bottomColor =
    outfit === 'bengali'
      ? isProposer
        ? 0xfbf6ea // ivory dhuti
        : 0xfbf7ef // crisp white shari drape
      : outfit === 'modern'
        ? isProposer
          ? 0x1a1d24 // dark tailored trousers
          : 0x271e26 // dark evening skirt/slacks
        : isProposer
          ? 0x1c1c21
          : 0xf2efe9;

  const shoeColor =
    outfit === 'bengali'
      ? 0x8f562b // traditional brown/gold nagara
      : outfit === 'modern'
        ? 0x261a16
        : 0xf4f2ee;

  const pinkMat = track(
    new THREE.MeshStandardMaterial({
      color: topColor,
      roughness: outfit === 'bengali' ? 0.68 : 0.8,
      metalness: 0.02,
    }),
  );
  const whiteShirtMat = track(
    new THREE.MeshStandardMaterial({
      color: shirtColor,
      roughness: 0.74,
      metalness: 0.0,
    }),
  );
  const pantsMat = track(
    new THREE.MeshStandardMaterial({
      color: bottomColor,
      roughness: 0.82,
      metalness: 0.02,
    }),
  );
  const shoeMat = track(
    new THREE.MeshStandardMaterial({
      color: shoeColor,
      roughness: 0.52,
      metalness: 0.04,
    }),
  );
  const soleMat = track(
    new THREE.MeshStandardMaterial({
      color: outfit === 'default' ? 0xdcd7cf : 0x3b2a22,
      roughness: 0.75,
      metalness: 0.0,
    }),
  );
  const eyeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1f1918,
      roughness: 0.3,
    }),
  );
  const bengaliRedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc21e2e,
      roughness: 0.58,
      metalness: 0.04,
    }),
  );
  const bengaliGoldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe0b553,
      roughness: 0.28,
      metalness: 0.75,
    }),
  );
  const toporWhiteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfdfbf6,
      roughness: 0.55,
      metalness: 0.04,
    }),
  );

  const root = new THREE.Group();
  const pelvis = new THREE.Group();
  const legLength = isProposer ? 0.86 : 0.81;
  pelvis.position.set(0, legLength, 0);
  root.add(pelvis);

  // Pelvis / hips block
  const hipMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.135, 0.13, 14),
    pantsMat,
  );
  hipMesh.scale.set(1.12, 1, 0.78);
  hipMesh.castShadow = true;
  pelvis.add(hipMesh);

  // Cultural lower garments attached cleanly to pelvis
  if (outfit === 'bengali') {
    if (isProposer) {
      // Panjabi kurta lower tunic skirt + gold border
      const kurtaHem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.2, 0.28, 16),
        pinkMat,
      );
      kurtaHem.scale.set(1.12, 1, 0.78);
      kurtaHem.position.set(0, -0.09, 0);
      kurtaHem.castShadow = true;
      pelvis.add(kurtaHem);

      const dhutiPleat = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.56, 0.04),
        pantsMat,
      );
      dhutiPleat.position.set(0, -0.34, 0.11);
      pelvis.add(dhutiPleat);

      const dhutiTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.094, 0.04, 0.044),
        bengaliGoldMat,
      );
      dhutiTrim.position.set(0, -0.6, 0.11);
      pelvis.add(dhutiTrim);
    } else {
      // Flowing white shari drape with bold red & gold paar border
      const shariSkirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.225, 0.74, 18),
        pantsMat,
      );
      shariSkirt.scale.set(1.08, 1, 0.84);
      shariSkirt.position.set(0, -0.36, 0);
      shariSkirt.castShadow = true;
      pelvis.add(shariSkirt);

      const shariRedBorder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.214, 0.228, 0.095, 18, 1, true),
        bengaliRedMat,
      );
      shariRedBorder.scale.set(1.085, 1, 0.845);
      shariRedBorder.position.set(0, -0.68, 0);
      pelvis.add(shariRedBorder);

      const shariGoldBorder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.208, 0.215, 0.025, 18, 1, true),
        bengaliGoldMat,
      );
      shariGoldBorder.scale.set(1.086, 1, 0.846);
      shariGoldBorder.position.set(0, -0.625, 0);
      pelvis.add(shariGoldBorder);
    }
  } else if (outfit === 'modern' && !isProposer) {
    // Sleek A-line evening skirt
    const midiSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.148, 0.22, 0.52, 16),
      pantsMat,
    );
    midiSkirt.scale.set(1.08, 1, 0.82);
    midiSkirt.position.set(0, -0.25, 0);
    midiSkirt.castShadow = true;
    pelvis.add(midiSkirt);
  }

  // Legs (hip -> thigh -> knee -> shin -> shoe)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.088, -0.02, 0);
    pelvis.add(hip);

    const thighLen = legLength * 0.5;
    const shinLen = legLength * 0.46;

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.064, thighLen - 0.1, 8, 12),
      pantsMat,
    );
    thigh.position.y = -thighLen / 2;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -thighLen, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055, shinLen - 0.1, 8, 12),
      pantsMat,
    );
    shin.position.y = -shinLen / 2;
    shin.castShadow = true;
    knee.add(shin);

    const shoe = createSneaker(shoeMat, soleMat);
    shoe.position.set(0, -shinLen - 0.015, 0);
    knee.add(shoe);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.06, 0);
  pelvis.add(torso);

  const torsoHeight = isProposer ? 0.49 : 0.45;
  const torsoWidth = isProposer ? 0.175 : 0.145;

  // Main upper torso
  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(
      torsoWidth,
      torsoWidth * 0.84,
      torsoHeight,
      16,
    ),
    isProposer && outfit !== 'bengali' ? whiteShirtMat : pinkMat,
  );
  chest.scale.set(1.15, 1, 0.72);
  chest.position.y = torsoHeight / 2;
  chest.castShadow = true;
  torso.add(chest);

  if (isProposer) {
    if (outfit === 'bengali') {
      // Gold embroidered panjabi placket & mandarin collar
      const placket = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, torsoHeight * 0.55, 0.025),
        bengaliGoldMat,
      );
      placket.position.set(0, torsoHeight * 0.66, 0.118);
      torso.add(placket);

      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.018, 8, 16),
        bengaliGoldMat,
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, torsoHeight + 0.015, 0.005);
      torso.add(collar);
    } else {
      // Cardigan / blazer side panels on proposer's torso
      for (const side of [-1, 1] as const) {
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(0.085, torsoHeight * 0.94, 0.22),
          pinkMat,
        );
        panel.position.set(side * 0.13, torsoHeight / 2, -0.015);
        panel.castShadow = true;
        torso.add(panel);
      }
      // Shirt collar accent
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.018, 8, 16),
        whiteShirtMat,
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, torsoHeight + 0.01, 0.01);
      torso.add(collar);
    }
  } else if (outfit === 'bengali') {
    // Crimson-red blouse sleeve trim + diagonal red-gold shari anchal sash across torso
    const anchal = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, torsoHeight * 1.06, 0.235),
      bengaliRedMat,
    );
    anchal.position.set(-0.02, torsoHeight * 0.5, 0.005);
    anchal.rotation.z = -0.36;
    torso.add(anchal);

    const anchalGold = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, torsoHeight * 1.06, 0.24),
      bengaliGoldMat,
    );
    anchalGold.position.set(0.025, torsoHeight * 0.5, 0.006);
    anchalGold.rotation.z = -0.36;
    torso.add(anchalGold);

    // Gold wedding necklace (haar)
    const necklace = new THREE.Mesh(
      new THREE.TorusGeometry(0.078, 0.012, 8, 18),
      bengaliGoldMat,
    );
    necklace.rotation.x = Math.PI / 2 + 0.35;
    necklace.position.set(0, torsoHeight - 0.03, 0.06);
    torso.add(necklace);
  } else if (outfit === 'modern') {
    // Subtle pearl necklace accent
    const pearlNecklace = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.009, 8, 18),
      whiteShirtMat,
    );
    pearlNecklace.rotation.x = Math.PI / 2 + 0.3;
    pearlNecklace.position.set(0, torsoHeight - 0.02, 0.055);
    torso.add(pearlNecklace);
  }

  // Neck
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.055, 0.11, 12),
    skinMat,
  );
  neck.position.set(0, torsoHeight + 0.04, 0);
  neck.castShadow = true;
  torso.add(neck);

  // Head
  const head = new THREE.Group();
  head.position.set(0, torsoHeight + 0.19, 0);
  torso.add(head);

  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 18, 16),
    skinMat,
  );
  cranium.scale.set(0.95, 1.06, 0.96);
  cranium.castShadow = true;
  head.add(cranium);

  // Subtle face details (eyes + soft nose)
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), eyeMat);
    eye.position.set(side * 0.042, 0.01, 0.112);
    head.add(eye);
  }
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 8, 8),
    skinMat,
  );
  nose.scale.set(0.85, 1.1, 1.2);
  nose.position.set(0, -0.012, 0.124);
  head.add(nose);

  // Hair styling & traditional headgear/flower accents
  if (isProposer) {
    // Proposer's fluffy dark curly/wavy hair
    const puffs: Array<[number, number, number, number]> = [
      [0, 0.075, -0.01, 0.132],
      [-0.075, 0.06, 0.02, 0.08],
      [0.075, 0.06, 0.02, 0.08],
      [0, 0.085, 0.055, 0.085],
      [-0.045, 0.095, -0.03, 0.085],
      [0.045, 0.095, -0.03, 0.085],
      [0, 0.035, -0.095, 0.095],
      [-0.08, 0.01, -0.065, 0.07],
      [0.08, 0.01, -0.065, 0.07],
      [-0.04, 0.065, 0.09, 0.055],
      [0.035, 0.07, 0.088, 0.052],
    ];
    for (const [x, y, z, r] of puffs) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), hairMat);
      puff.position.set(x, y, z);
      puff.castShadow = true;
      head.add(puff);
    }

    if (outfit === 'bengali') {
      // Ceremonial Bengali Topor crown accent
      const toporBase = new THREE.Mesh(
        new THREE.TorusGeometry(0.115, 0.016, 8, 20),
        bengaliGoldMat,
      );
      toporBase.rotation.x = Math.PI / 2;
      toporBase.position.set(0, 0.145, 0);
      head.add(toporBase);

      const toporCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.112, 0.22, 16),
        toporWhiteMat,
      );
      toporCone.position.set(0, 0.255, 0);
      toporCone.castShadow = true;
      head.add(toporCone);

      const toporTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 10, 8),
        bengaliRedMat,
      );
      toporTip.position.set(0, 0.37, 0);
      head.add(toporTip);
    }
  } else {
    // Partner's sleek long dark hair
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.133, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat,
    );
    cap.position.set(0, 0.015, -0.008);
    cap.rotation.x = -0.15;
    cap.castShadow = true;
    head.add(cap);

    for (const side of [-1, 1] as const) {
      const strand = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.036, 0.26, 6, 10),
        hairMat,
      );
      strand.position.set(side * 0.105, -0.09, 0.01);
      strand.rotation.z = side * -0.08;
      strand.castShadow = true;
      head.add(strand);
    }

    const backHair = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.48, 0.085),
      hairMat,
    );
    backHair.position.set(0, -0.18, -0.095);
    backHair.rotation.x = 0.09;
    backHair.castShadow = true;
    head.add(backHair);

    const backHairTip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.09, 0.12, 12),
      hairMat,
    );
    backHairTip.scale.set(1, 1, 0.36);
    backHairTip.position.set(0, -0.43, -0.115);
    backHairTip.castShadow = true;
    head.add(backHairTip);

    if (outfit === 'bengali') {
      // Red bindi dot on forehead
      const bindi = new THREE.Mesh(
        new THREE.SphereGeometry(0.014, 8, 8),
        bengaliRedMat,
      );
      bindi.scale.set(1, 1, 0.35);
      bindi.position.set(0, 0.032, 0.12);
      head.add(bindi);

      // Fresh crimson-rose flower cluster tucked in hair
      const hairFlower = new THREE.Mesh(
        new THREE.SphereGeometry(0.038, 10, 8),
        bengaliRedMat,
      );
      hairFlower.position.set(0.118, 0.025, -0.02);
      head.add(hairFlower);

      const hairFlowerCenter = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 8, 8),
        toporWhiteMat,
      );
      hairFlowerCenter.position.set(0.145, 0.025, -0.015);
      head.add(hairFlowerCenter);
    }
  }

  // Arms (shoulder -> upperArm -> elbow -> forearm -> hand)
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(
      side * (torsoWidth * 1.18 + 0.02),
      torsoHeight - 0.045,
      0,
    );
    torso.add(shoulder);

    const upperLen = isProposer ? 0.25 : 0.23;
    const foreLen = isProposer ? 0.23 : 0.21;

    const armSleeveMat =
      !isProposer && outfit === 'bengali' ? bengaliRedMat : pinkMat;
    const foreSleeveMat =
      !isProposer && outfit === 'bengali' ? skinMat : pinkMat;

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.046, upperLen - 0.08, 8, 10),
      armSleeveMat,
    );
    upperArm.position.y = -upperLen / 2;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -upperLen, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.04, foreLen - 0.07, 8, 10),
      foreSleeveMat,
    );
    forearm.position.y = -foreLen / 2;
    forearm.castShadow = true;
    elbow.add(forearm);

    if (!isProposer && outfit === 'bengali') {
      // Gold & red shankha-pola wrist bangles
      const bangleRed = new THREE.Mesh(
        new THREE.TorusGeometry(0.043, 0.008, 6, 14),
        bengaliRedMat,
      );
      bangleRed.rotation.x = Math.PI / 2;
      bangleRed.position.y = -foreLen + 0.025;
      elbow.add(bangleRed);

      const bangleWhite = new THREE.Mesh(
        new THREE.TorusGeometry(0.043, 0.008, 6, 14),
        toporWhiteMat,
      );
      bangleWhite.rotation.x = Math.PI / 2;
      bangleWhite.position.y = -foreLen + 0.042;
      elbow.add(bangleWhite);
    }

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 10, 10),
      skinMat,
    );
    hand.position.set(0, -foreLen - 0.02, 0);
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Proposal Ring Box with animated hinged lid, diamond glints & soft point light
  let ringBox: THREE.Group | undefined;
  let ringBoxLidPivot: THREE.Group | undefined;
  let ringSparkleGroup: THREE.Group | undefined;
  let ringLight: THREE.PointLight | undefined;
  if (isProposer) {
    ringBox = new THREE.Group();
    ringBox.position.set(0, -0.26, 0.07);
    ringBox.visible = false;

    const velvetMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x3b0b1b,
        roughness: 0.72,
        metalness: 0.05,
      }),
    );
    const cushionMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfbf7f2,
        roughness: 0.82,
      }),
    );
    const goldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf3d489,
        metalness: 0.94,
        roughness: 0.14,
      }),
    );
    const diamondMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 0.08,
        roughness: 0.02,
        clearcoat: 1.0,
        emissive: new THREE.Color(0xeef6ff),
        emissiveIntensity: 0.65,
      }),
    );
    const glintMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfff8d6,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.102, 0.042, 0.102),
      velvetMat,
    );
    ringBox.add(base);

    const goldRim = new THREE.Mesh(
      new THREE.BoxGeometry(0.106, 0.006, 0.106),
      goldMat,
    );
    goldRim.position.y = 0.019;
    ringBox.add(goldRim);

    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(0.082, 0.018, 0.082),
      cushionMat,
    );
    cushion.position.y = 0.018;
    ringBox.add(cushion);

    // Hinged lid pivot at the back edge
    ringBoxLidPivot = new THREE.Group();
    ringBoxLidPivot.position.set(0, 0.022, -0.048);
    ringBox.add(ringBoxLidPivot);

    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(0.102, 0.02, 0.102),
      velvetMat,
    );
    lid.position.set(0, 0.01, 0.048);
    ringBoxLidPivot.add(lid);

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.017, 0.0042, 8, 20),
      goldMat,
    );
    band.position.set(0, 0.038, 0.004);
    ringBox.add(band);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.014, 0),
      diamondMat,
    );
    gem.position.set(0, 0.059, 0.004);
    ringBox.add(gem);

    // Rotating star glints around diamond
    ringSparkleGroup = new THREE.Group();
    ringSparkleGroup.position.set(0, 0.062, 0.004);
    const glintGeo = track(new THREE.PlaneGeometry(0.062, 0.0075));
    for (let g = 0; g < 3; g++) {
      const ray = new THREE.Mesh(glintGeo, glintMat);
      ray.rotation.z = (g / 3) * Math.PI;
      ringSparkleGroup.add(ray);
    }
    const coreDot = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.007, 6, 6)),
      glintMat,
    );
    ringSparkleGroup.add(coreDot);
    ringBox.add(ringSparkleGroup);

    ringLight = new THREE.PointLight(0xfff1c9, 0, 2.2, 2);
    ringLight.position.set(0, 0.1, 0.03);
    ringBox.add(ringLight);

    rightArm.elbow.add(ringBox);
  }

  return {
    rig: {
      root,
      pelvis,
      torso,
      head,
      leftHip: leftLeg.hip,
      leftKnee: leftLeg.knee,
      rightHip: rightLeg.hip,
      rightKnee: rightLeg.knee,
      leftShoulder: leftArm.shoulder,
      leftElbow: leftArm.elbow,
      rightShoulder: rightArm.shoulder,
      rightElbow: rightArm.elbow,
      ringBox,
      ringBoxLidPivot,
      ringSparkleGroup,
      ringLight,
    },
    disposables,
  };
}

export function createCouple(
  proposerOutfit: OutfitStyle = 'default',
  partnerOutfit: OutfitStyle = 'default',
): CoupleSystem {
  const group = new THREE.Group();

  const proposerBuilt = buildPerson({ isProposer: true, outfit: proposerOutfit });
  const partnerBuilt = buildPerson({ isProposer: false, outfit: partnerOutfit });

  const proposer = proposerBuilt.rig;
  const partner = partnerBuilt.rig;

  proposer.root.position.set(-0.23, 0, 0);
  partner.root.position.set(0.23, 0, 0);

  // Soft grounded contact shadow disc beneath each avatar (offset slightly to prevent z-fighting with floor/rugs)
  const shadowTex = createContactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const shadowGeo = new THREE.PlaneGeometry(0.68, 0.68);

  const proposerShadow = new THREE.Mesh(shadowGeo, shadowMat);
  proposerShadow.rotation.x = -Math.PI / 2;
  proposerShadow.position.set(0, 0.026, 0);
  proposer.root.add(proposerShadow);

  const partnerShadow = new THREE.Mesh(shadowGeo, shadowMat);
  partnerShadow.rotation.x = -Math.PI / 2;
  partnerShadow.position.set(0, 0.026, 0);
  partner.root.add(partnerShadow);

  group.add(proposer.root);
  group.add(partner.root);

  const proposerHeadAnchorWorld = new THREE.Vector3();
  const partnerHeadAnchorWorld = new THREE.Vector3();
  const ringBoxAnchorWorld = new THREE.Vector3();

  const damp = THREE.MathUtils.damp;
  const lerp = THREE.MathUtils.lerp;

  let walkBlend = 0;
  let walkPhase = 0;
  let danceBlend = 0;
  let ringLidAngle = 0;

  const smoothstep01 = (edge0: number, edge1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };

  const smoothEnvelope = (
    x: number,
    inStart: number,
    inEnd: number,
    outStart: number,
    outEnd: number,
  ) => smoothstep01(inStart, inEnd, x) * (1 - smoothstep01(outStart, outEnd, x));

  const update = (
    dt: number,
    elapsed: number,
    stage: StoryStage,
    walkSpeed: number,
    danceTime = 0,
  ) => {
    const lambda = 10;
    const isMoving = walkSpeed > 0.16;
    const targetWalk =
      stage === 'exploring' ||
      (stage === 'intro' && isMoving) ||
      (stage === 'dancing' && isMoving)
        ? Math.min(1, walkSpeed / 2.2)
        : 0;
    const targetDance = stage === 'dancing' && !isMoving ? 1 : 0;

    walkBlend = damp(walkBlend, targetWalk, 8.5, dt);
    danceBlend = damp(danceBlend, targetDance, 5.5, dt);
    walkPhase += dt * (3.2 + 5.8 * walkBlend);

    const stride = Math.sin(walkPhase) * walkBlend;
    const strideCos = Math.cos(walkPhase) * walkBlend;
    const idleWeight = Math.max(0, 1 - walkBlend - danceBlend);
    const breatheWave = Math.sin(elapsed * 2.1);
    const breathe = breatheWave * 0.016 * idleWeight;
    const chestScale = 1 + breatheWave * 0.014 * (1 - walkBlend);

    // Gentle synchronized hand-holding swing blended smoothly with walk & idle
    const joinedSwing =
      stride * 0.15 + breatheWave * 0.022 * idleWeight;

    // Subtle leg damping when wearing traditional long shari
    const partnerStrideScale = partnerOutfit === 'bengali' ? 0.52 : 1.0;

    // Target values for proposer (standing side-by-side at x = -0.23, holding hands at x = 0)
    let tX = -0.23;
    let tZ = 0;
    let tRotY = 0;
    let tPelvisY =
      0.86 +
      Math.abs(strideCos) * 0.034 +
      breatheWave * 0.008 * idleWeight;
    let tTorsoX = 0.045 * walkBlend + breatheWave * 0.012 * idleWeight;
    let tTorsoZ = 0;
    let tHeadX = breathe;
    let tHeadY = Math.sin(elapsed * 0.75) * 0.04 * idleWeight;
    let tHeadZ = 0;
    let tLHipX = stride * 0.56;
    let tLKneeX = Math.max(0, -strideCos) * 0.62;
    let tRHipX = -stride * 0.56;
    let tRKneeX = Math.max(0, strideCos) * 0.62;
    let tLShX = -stride * 0.48 + breatheWave * 0.025 * idleWeight;
    let tLShZ = -0.09 - breatheWave * 0.012 * idleWeight; // slight outward hang on left side
    let tLElbX = -0.14 - (0.08 + Math.max(0, stride) * 0.2) * walkBlend;
    let tRShX = -0.16 + joinedSwing;
    let tRShZ = 0.14; // +Z rotates -Y arm inward toward x=0 to clasp partner's left hand
    let tRElbX = -0.24;

    // Target values for partner (standing side-by-side at x = +0.23, holding hands at x = 0)
    let lX = 0.23;
    let lZ = 0;
    let lRotY = 0;
    let lPelvisY =
      0.81 +
      Math.abs(strideCos) * 0.032 +
      Math.sin(elapsed * 2.1 + 0.5) * 0.008 * idleWeight;
    let lTorsoX =
      0.045 * walkBlend + Math.sin(elapsed * 2.1 + 0.5) * 0.012 * idleWeight;
    let lTorsoZ = 0;
    let lHeadX = breathe * 0.9;
    let lHeadY = Math.sin(elapsed * 0.75 + 1.0) * 0.04 * idleWeight;
    let lHeadZ = 0;
    let lLHipX = -stride * 0.54 * partnerStrideScale;
    let lLKneeX = Math.max(0, strideCos) * 0.58 * partnerStrideScale;
    let lRHipX = stride * 0.54 * partnerStrideScale;
    let lRKneeX = Math.max(0, -strideCos) * 0.58 * partnerStrideScale;
    let lLShX = -0.16 + joinedSwing;
    let lLShZ = -0.18; // -Z rotates -Y arm inward toward x=0 to clasp proposer's right hand
    let lLElbX = -0.22;
    let lRShX =
      stride * 0.46 + Math.sin(elapsed * 2.1 + 0.5) * 0.025 * idleWeight;
    let lRShZ = 0.09 + breatheWave * 0.012 * idleWeight; // slight outward hang on right side
    let lRElbX = -0.14 - (0.08 + Math.max(0, -stride) * 0.2) * walkBlend;

    const isKneelingStage =
      stage === 'kneeling' ||
      stage === 'ring_closeup' ||
      stage === 'proposal_zoom';

    if (proposer.ringBox) {
      proposer.ringBox.visible = isKneelingStage;
      const targetLid = isKneelingStage ? -Math.PI * 0.48 : 0;
      ringLidAngle = damp(ringLidAngle, targetLid, 5.5, dt);
      if (proposer.ringBoxLidPivot) {
        proposer.ringBoxLidPivot.rotation.x = ringLidAngle;
      }
      if (proposer.ringSparkleGroup) {
        const sPulse = 0.75 + Math.sin(elapsed * 6.5) * 0.35;
        proposer.ringSparkleGroup.visible = isKneelingStage;
        proposer.ringSparkleGroup.rotation.y = elapsed * 2.2;
        proposer.ringSparkleGroup.rotation.z = elapsed * 1.4;
        proposer.ringSparkleGroup.scale.setScalar(sPulse);
      }
      if (proposer.ringLight) {
        proposer.ringLight.intensity = isKneelingStage
          ? 0.95 + Math.sin(elapsed * 5.0) * 0.25
          : 0;
      }
    }

    if (danceBlend > 0.001) {
      // Western Ballroom Waltz: Box step, gentle sway, underarm twirl, and romantic dip (~27.5s cycle)
      const cycleTime = danceTime % 27.5;
      const sway = Math.sin(elapsed * 1.45);
      const waltzBeat = elapsed * 2.15;
      const waltzRise = (1 - Math.cos(waltzBeat * 2)) * 0.022;
      const boxX = Math.sin(waltzBeat) * 0.12;
      const boxZ = Math.cos(waltzBeat) * 0.12;
      const stepOsc = Math.sin(waltzBeat);

      // Phase 2 (8.5s - 15.5s): Underarm Twirl
      const twirlEnv = smoothEnvelope(cycleTime, 8.5, 9.7, 14.3, 15.5);
      const twirlSpin = smoothstep01(9.6, 14.1, cycleTime) * Math.PI * 2;

      // Phase 4 (21.6s - 27.2s): Romantic Dip near the end
      const dipEnv = smoothEnvelope(cycleTime, 21.6, 23.2, 25.7, 27.2);

      const holdBlend = 1 - Math.max(twirlEnv, dipEnv);
      const swayZ = sway * 0.065 * holdBlend;

      // Proposer ballroom targets
      const dTX = lerp(-0.19, -0.25, twirlEnv) + boxX * 0.6 * (1 - dipEnv);
      const dTZ = boxZ * 0.6 * (1 - dipEnv) + sway * 0.025;
      const dTRotY = Math.PI * 0.49;
      const dTPelvisY =
        0.85 + waltzRise * (1 - dipEnv) - dipEnv * 0.13;
      const dTTorsoX = 0.04 + dipEnv * 0.24;
      const dTTorsoZ = swayZ + twirlEnv * -0.05;
      const dTHeadX = 0.04 + dipEnv * 0.16;
      const dTHeadY = twirlEnv * 0.1;
      const dTHeadZ = swayZ * 0.6;
      const dTLHipX = stepOsc * 0.16 * (1 - dipEnv) - dipEnv * 0.48;
      const dTLKneeX =
        Math.max(0, -stepOsc) * 0.18 * (1 - dipEnv) + dipEnv * 0.56;
      const dTRHipX = -stepOsc * 0.16 * (1 - dipEnv) + dipEnv * 0.26;
      const dTRKneeX =
        Math.max(0, stepOsc) * 0.18 * (1 - dipEnv) + dipEnv * 0.12;

      // Proposer Left Arm: extended ballroom frame -> raised high for underarm twirl
      const dTLShX = lerp(-0.88, -2.42, twirlEnv);
      const dTLShZ = lerp(-0.62 + sway * 0.05, -0.15, twirlEnv);
      const dTLElbX = lerp(-0.52, -0.34, twirlEnv);

      // Proposer Right Arm: cradling Partner's waist -> gently lowers slightly in twirl -> deep support in dip
      const dTRShX = lerp(-0.95, -0.45, twirlEnv) - dipEnv * 0.22;
      const dTRShZ = lerp(-0.28, -0.1, twirlEnv);
      const dTRElbX = lerp(-0.88, -0.45, twirlEnv);

      // Partner ballroom targets
      const dLX =
        lerp(0.19, 0.36, twirlEnv) +
        boxX * 0.6 * (1 - dipEnv) -
        dipEnv * 0.04;
      const dLZ = boxZ * 0.6 * (1 - dipEnv) + sway * 0.025;
      const dLRotY = -Math.PI * 0.49 + twirlSpin;
      const dLPelvisY =
        0.80 + waltzRise * (1 - dipEnv) - dipEnv * 0.15;
      const dLTorsoX = lerp(0.03, -0.52, dipEnv);
      const dLTorsoZ = -swayZ + twirlEnv * 0.06;
      const dLHeadX = lerp(-0.04, -0.26, dipEnv);
      const dLHeadY = 0;
      const dLHeadZ = -swayZ * 0.7 + dipEnv * 0.14;
      const dLLHipX =
        -stepOsc * 0.14 * partnerStrideScale * (1 - dipEnv) +
        dipEnv * 0.12;
      const dLLKneeX =
        Math.max(0, stepOsc) * 0.16 * partnerStrideScale * (1 - dipEnv) +
        dipEnv * 0.15;
      const dLRHipX =
        stepOsc * 0.14 * partnerStrideScale * (1 - dipEnv) -
        dipEnv * 0.46 * partnerStrideScale;
      const dLRKneeX =
        Math.max(0, -stepOsc) * 0.16 * partnerStrideScale * (1 - dipEnv) +
        dipEnv * 0.12;

      // Partner Left Arm: resting on Proposer's shoulder -> flowing balance arm during twirl -> draped in dip
      const dLLShX = lerp(-1.08, -0.35, twirlEnv) - dipEnv * 0.15;
      const dLLShZ = lerp(0.28, 0.48, twirlEnv);
      const dLLElbX = lerp(-0.82, -0.4, twirlEnv);

      // Partner Right Arm: meets Proposer's left hand in ballroom frame -> raised overhead for spin
      const dLRShX = lerp(-0.88, -2.48, twirlEnv) + dipEnv * 0.35;
      const dLRShZ = lerp(0.62 - sway * 0.05, 0.15, twirlEnv);
      const dLRElbX = lerp(-0.52, -0.32, twirlEnv);

      tX = lerp(tX, dTX, danceBlend);
      tZ = lerp(tZ, dTZ, danceBlend);
      tRotY = lerp(tRotY, dTRotY, danceBlend);
      tPelvisY = lerp(tPelvisY, dTPelvisY, danceBlend);
      tTorsoX = lerp(tTorsoX, dTTorsoX, danceBlend);
      tTorsoZ = lerp(tTorsoZ, dTTorsoZ, danceBlend);
      tHeadX = lerp(tHeadX, dTHeadX, danceBlend);
      tHeadY = lerp(tHeadY, dTHeadY, danceBlend);
      tHeadZ = lerp(tHeadZ, dTHeadZ, danceBlend);
      tLHipX = lerp(tLHipX, dTLHipX, danceBlend);
      tLKneeX = lerp(tLKneeX, dTLKneeX, danceBlend);
      tRHipX = lerp(tRHipX, dTRHipX, danceBlend);
      tRKneeX = lerp(tRKneeX, dTRKneeX, danceBlend);
      tLShX = lerp(tLShX, dTLShX, danceBlend);
      tLShZ = lerp(tLShZ, dTLShZ, danceBlend);
      tLElbX = lerp(tLElbX, dTLElbX, danceBlend);
      tRShX = lerp(tRShX, dTRShX, danceBlend);
      tRShZ = lerp(tRShZ, dTRShZ, danceBlend);
      tRElbX = lerp(tRElbX, dTRElbX, danceBlend);

      lX = lerp(lX, dLX, danceBlend);
      lZ = lerp(lZ, dLZ, danceBlend);
      lRotY = lerp(lRotY, dLRotY, danceBlend);
      lPelvisY = lerp(lPelvisY, dLPelvisY, danceBlend);
      lTorsoX = lerp(lTorsoX, dLTorsoX, danceBlend);
      lTorsoZ = lerp(lTorsoZ, dLTorsoZ, danceBlend);
      lHeadX = lerp(lHeadX, dLHeadX, danceBlend);
      lHeadY = lerp(lHeadY, dLHeadY, danceBlend);
      lHeadZ = lerp(lHeadZ, dLHeadZ, danceBlend);
      lLHipX = lerp(lLHipX, dLLHipX, danceBlend);
      lLKneeX = lerp(lLKneeX, dLLKneeX, danceBlend);
      lRHipX = lerp(lRHipX, dLRHipX, danceBlend);
      lRKneeX = lerp(lRKneeX, dLRKneeX, danceBlend);
      lLShX = lerp(lLShX, dLLShX, danceBlend);
      lLShZ = lerp(lLShZ, dLLShZ, danceBlend);
      lLElbX = lerp(lLElbX, dLLElbX, danceBlend);
      lRShX = lerp(lRShX, dLRShX, danceBlend);
      lRShZ = lerp(lRShZ, dLRShZ, danceBlend);
      lRElbX = lerp(lRElbX, dLRElbX, danceBlend);
    } else if (isKneelingStage) {
      // Proposer kneeling on one knee presenting sparkling ring box
      tX = -0.78;
      tZ = 0.04;
      tRotY = Math.PI * 0.44;
      tPelvisY = 0.46;
      tTorsoX = 0.14;
      tHeadX = -0.18;
      tHeadY = 0;
      tLHipX = -1.32;
      tLKneeX = 1.32;
      tRHipX = 0.15;
      tRKneeX = 1.42;
      tLShX = -0.65;
      tLShZ = 0.1;
      tLElbX = -0.55;
      tRShX = -1.18;
      tRShZ = 0.08;
      tRElbX = -0.52;

      // Partner facing proposer with hand raised near mouth in emotion
      lX = 0.56;
      lZ = 0.04;
      lRotY = -Math.PI * 0.46;
      lPelvisY = 0.81;
      lTorsoX = 0.05;
      lHeadX = 0.12;
      lHeadY = 0;
      lHeadZ = 0.08;
      lLHipX = 0;
      lLKneeX = 0;
      lRHipX = 0;
      lRKneeX = 0;
      lLShX = -0.15;
      lLShZ = 0.12;
      lLElbX = -0.45;
      lRShX = -1.55;
      lRShZ = 0.28;
      lRElbX = -1.35;
    } else if (stage === 'accepted') {
      // Standing facing each other happily
      tX = -0.56;
      tZ = 0.02;
      tRotY = Math.PI * 0.46;
      tPelvisY = 0.86 + Math.sin(elapsed * 2.5) * 0.01;
      tRShX = -0.3;
      tRShZ = -0.1;
      tLShX = -0.3;
      tLShZ = 0.1;
      tHeadY = 0;

      lX = 0.56;
      lZ = 0.02;
      lRotY = -Math.PI * 0.46;
      lPelvisY = 0.81 + Math.sin(elapsed * 2.5 + 0.5) * 0.01;
      lLShX = -0.3;
      lLShZ = 0.1;
      lRShX = -0.3;
      lRShZ = -0.1;
      lHeadY = 0;
    } else if (stage === 'kissing') {
      // Warm embrace & lean-in kiss
      tX = -0.17;
      tZ = 0;
      tRotY = Math.PI * 0.49;
      tPelvisY = 0.85;
      tTorsoX = 0.13;
      tHeadX = 0.18;
      tHeadY = 0;
      tHeadZ = -0.14;
      tLShX = -1.1;
      tLShZ = 0.42;
      tLElbX = -0.85;
      tRShX = -1.1;
      tRShZ = -0.42;
      tRElbX = -0.85;

      lX = 0.17;
      lZ = 0;
      lRotY = -Math.PI * 0.49;
      lPelvisY = 0.81;
      lTorsoX = 0.12;
      lHeadX = -0.1;
      lHeadY = 0;
      lHeadZ = 0.14;
      lLShX = -1.25;
      lLShZ = 0.35;
      lLElbX = -0.95;
      lRShX = -1.25;
      lRShZ = -0.35;
      lRElbX = -0.95;
    }

    // Subtle chest breathing scale
    proposer.torso.scale.set(chestScale, 1, chestScale);
    partner.torso.scale.set(chestScale, 1, chestScale);

    // Slightly wider shadow when proposer is kneeling
    const proposerShadowScale = isKneelingStage ? 1.25 : 1.0;
    proposerShadow.scale.setScalar(
      damp(proposerShadow.scale.x, proposerShadowScale, 8, dt),
    );

    // Apply smooth exponential damping to proposer
    proposer.root.position.x = damp(proposer.root.position.x, tX, lambda, dt);
    proposer.root.position.z = damp(proposer.root.position.z, tZ, lambda, dt);
    proposer.root.rotation.y = damp(proposer.root.rotation.y, tRotY, lambda, dt);
    proposer.pelvis.position.y = damp(proposer.pelvis.position.y, tPelvisY, lambda, dt);
    proposer.torso.rotation.x = damp(proposer.torso.rotation.x, tTorsoX, lambda, dt);
    proposer.torso.rotation.z = damp(proposer.torso.rotation.z, tTorsoZ, lambda, dt);
    proposer.head.rotation.x = damp(proposer.head.rotation.x, tHeadX, lambda, dt);
    proposer.head.rotation.y = damp(proposer.head.rotation.y, tHeadY, lambda, dt);
    proposer.head.rotation.z = damp(proposer.head.rotation.z, tHeadZ, lambda, dt);
    proposer.leftHip.rotation.x = damp(proposer.leftHip.rotation.x, tLHipX, lambda, dt);
    proposer.leftKnee.rotation.x = damp(proposer.leftKnee.rotation.x, tLKneeX, lambda, dt);
    proposer.rightHip.rotation.x = damp(proposer.rightHip.rotation.x, tRHipX, lambda, dt);
    proposer.rightKnee.rotation.x = damp(proposer.rightKnee.rotation.x, tRKneeX, lambda, dt);
    proposer.leftShoulder.rotation.x = damp(proposer.leftShoulder.rotation.x, tLShX, lambda, dt);
    proposer.leftShoulder.rotation.z = damp(proposer.leftShoulder.rotation.z, tLShZ, lambda, dt);
    proposer.leftElbow.rotation.x = damp(proposer.leftElbow.rotation.x, tLElbX, lambda, dt);
    proposer.rightShoulder.rotation.x = damp(proposer.rightShoulder.rotation.x, tRShX, lambda, dt);
    proposer.rightShoulder.rotation.z = damp(proposer.rightShoulder.rotation.z, tRShZ, lambda, dt);
    proposer.rightElbow.rotation.x = damp(proposer.rightElbow.rotation.x, tRElbX, lambda, dt);

    // Apply smooth exponential damping to partner
    partner.root.position.x = damp(partner.root.position.x, lX, lambda, dt);
    partner.root.position.z = damp(partner.root.position.z, lZ, lambda, dt);
    partner.root.rotation.y = damp(partner.root.rotation.y, lRotY, lambda, dt);
    partner.pelvis.position.y = damp(partner.pelvis.position.y, lPelvisY, lambda, dt);
    partner.torso.rotation.x = damp(partner.torso.rotation.x, lTorsoX, lambda, dt);
    partner.torso.rotation.z = damp(partner.torso.rotation.z, lTorsoZ, lambda, dt);
    partner.head.rotation.x = damp(partner.head.rotation.x, lHeadX, lambda, dt);
    partner.head.rotation.y = damp(partner.head.rotation.y, lHeadY, lambda, dt);
    partner.head.rotation.z = damp(partner.head.rotation.z, lHeadZ, lambda, dt);
    partner.leftHip.rotation.x = damp(partner.leftHip.rotation.x, lLHipX, lambda, dt);
    partner.leftKnee.rotation.x = damp(partner.leftKnee.rotation.x, lLKneeX, lambda, dt);
    partner.rightHip.rotation.x = damp(partner.rightHip.rotation.x, lRHipX, lambda, dt);
    partner.rightKnee.rotation.x = damp(partner.rightKnee.rotation.x, lRKneeX, lambda, dt);
    partner.leftShoulder.rotation.x = damp(partner.leftShoulder.rotation.x, lLShX, lambda, dt);
    partner.leftShoulder.rotation.z = damp(partner.leftShoulder.rotation.z, lLShZ, lambda, dt);
    partner.leftElbow.rotation.x = damp(partner.leftElbow.rotation.x, lLElbX, lambda, dt);
    partner.rightShoulder.rotation.x = damp(partner.rightShoulder.rotation.x, lRShX, lambda, dt);
    partner.rightShoulder.rotation.z = damp(partner.rightShoulder.rotation.z, lRShZ, lambda, dt);
    partner.rightElbow.rotation.x = damp(partner.rightElbow.rotation.x, lRElbX, lambda, dt);

    // Update world anchors directly above both heads for DOM nametag projection & ring box close-up
    proposer.head.getWorldPosition(proposerHeadAnchorWorld);
    proposerHeadAnchorWorld.y += proposerOutfit === 'bengali' ? 0.48 : 0.34;
    partner.head.getWorldPosition(partnerHeadAnchorWorld);
    partnerHeadAnchorWorld.y += 0.34;

    if (proposer.ringBox) {
      proposer.ringBox.getWorldPosition(ringBoxAnchorWorld);
      ringBoxAnchorWorld.y += 0.045;
    }
  };

  const dispose = () => {
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        (child as THREE.Mesh).geometry.dispose();
      }
    });
    shadowTex.dispose();
    shadowMat.dispose();
    proposerBuilt.disposables.forEach((d) => d.dispose());
    partnerBuilt.disposables.forEach((d) => d.dispose());
  };

  return {
    group,
    proposer,
    partner,
    proposerHeadAnchorWorld,
    partnerHeadAnchorWorld,
    ringBoxAnchorWorld,
    update,
    dispose,
  };
}
