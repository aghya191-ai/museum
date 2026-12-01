import * as THREE from 'three';
import { AlbumPhoto } from '../types/museum';

/**
 * Generates a clean, bright pale marble / travertine floor texture with subtle veining (no noise speckles).
 */
export function createFloorTexture(
  maxAnisotropy: number,
  baseHex = '#F3EEE6',
  seamHex = 'rgba(196, 186, 172, 0.28)',
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle soft marble veining (smooth curved translucent ribbons, zero grain)
  ctx.strokeStyle = 'rgba(182, 170, 156, 0.11)';
  ctx.lineCap = 'round';
  for (let v = 0; v < 7; v++) {
    ctx.lineWidth = 1.5 + (v % 3) * 1.4;
    const startY = ((v + 0.5) / 7) * size;
    ctx.beginPath();
    ctx.moveTo(0, startY);
    ctx.bezierCurveTo(
      size * 0.3,
      startY + (v % 2 === 0 ? 28 : -24),
      size * 0.7,
      startY + (v % 2 === 0 ? -22 : 26),
      size,
      startY + 6,
    );
    ctx.stroke();
  }

  // Clean large gallery tile seams (2x2)
  ctx.strokeStyle = seamHex;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a completely clean, smooth warm-white architectural wall plaster texture (zero grain or streaks).
 */
export function createWallTexture(
  baseHex: string,
  maxAnisotropy: number,
  accentHex?: string,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, accentHex || baseHex);
  grad.addColorStop(0.82, baseHex);
  grad.addColorStop(1, baseHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a soft rectangular drop shadow texture placed behind framed wall art.
 */
export function createFrameShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.2,
    size / 2,
    size / 2,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(38, 30, 24, 0.28)');
  grad.addColorStop(0.65, 'rgba(38, 30, 24, 0.11)');
  grad.addColorStop(1, 'rgba(38, 30, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates warm oak/walnut wood grain texture for benches, doors & wood frames.
 */
export function createWoodTexture(
  baseHex: string,
  grainHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * size;
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.globalAlpha = 0.14 + Math.random() * 0.14;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      size * 0.33,
      y + (Math.random() - 0.5) * 10,
      size * 0.66,
      y + (Math.random() - 0.5) * 10,
      size,
      y,
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Draws the cute white cat holding a red heart onto any 2D canvas context.
 */
export function drawCuteKitty(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#3A2E2B';
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';

  // Left & Right ears
  ctx.beginPath();
  ctx.moveTo(-36, -18);
  ctx.lineTo(-42, -52);
  ctx.lineTo(-12, -36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(36, -18);
  ctx.lineTo(42, -52);
  ctx.lineTo(12, -36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner ears
  ctx.fillStyle = '#F5A3B7';
  ctx.beginPath();
  ctx.moveTo(-32, -24);
  ctx.lineTo(-36, -44);
  ctx.lineTo(-17, -33);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(32, -24);
  ctx.lineTo(36, -44);
  ctx.lineTo(17, -33);
  ctx.closePath();
  ctx.fill();

  // Body
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(0, 32, 34, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.ellipse(0, -8, 44, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(245, 145, 170, 0.6)';
  ctx.beginPath();
  ctx.ellipse(-25, 2, 7.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(25, 2, 7.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#2B2220';
  ctx.beginPath();
  ctx.arc(-16, -8, 4.5, 0, Math.PI * 2);
  ctx.arc(16, -8, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-17.5, -9.5, 1.5, 0, Math.PI * 2);
  ctx.arc(14.5, -9.5, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Nose & mouth
  ctx.fillStyle = '#F08A9D';
  ctx.beginPath();
  ctx.ellipse(0, -1, 3, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3A2E2B';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-4.5, 3, 4.5, 0.1, Math.PI - 0.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4.5, 3, 4.5, 0.1, Math.PI - 0.1);
  ctx.stroke();

  // Whiskers
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-36, -4);
  ctx.lineTo(-50, -7);
  ctx.moveTo(-36, 3);
  ctx.lineTo(-50, 4);
  ctx.moveTo(36, -4);
  ctx.lineTo(50, -7);
  ctx.moveTo(36, 3);
  ctx.lineTo(50, 4);
  ctx.stroke();

  // Heart
  ctx.fillStyle = '#DF3B57';
  ctx.strokeStyle = '#3A2E2B';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.bezierCurveTo(-18, 30, -22, 16, -10, 14);
  ctx.bezierCurveTo(-3, 13, 0, 19, 0, 22);
  ctx.bezierCurveTo(0, 19, 3, 13, 10, 14);
  ctx.bezierCurveTo(22, 16, 18, 30, 0, 44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Paws
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(-16, 29, 7, 5.5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(16, 29, 7, 5.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws the live 3D Proposal Screen canvas texture shown inside the giant frame on the museum wall.
 */
export function drawProposalBoardCanvas(
  canvas: HTMLCanvasElement,
  params: {
    question: string;
    acceptedMessage: string;
    proposerName: string;
    accepted: boolean;
    noClicks: number;
  },
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F7F3EC';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#C9C2B8';
  ctx.lineWidth = 2;
  ctx.strokeRect(w - 64, 24, 34, 34);
  ctx.strokeStyle = '#8C847A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w - 54, 34);
  ctx.lineTo(w - 40, 48);
  ctx.moveTo(w - 40, 34);
  ctx.lineTo(w - 54, 48);
  ctx.stroke();

  drawCuteKitty(ctx, w / 2, h * 0.28, 1.35);

  if (params.accepted) {
    ctx.fillStyle = '#2B2420';
    ctx.font = '600 62px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(params.acceptedMessage, w / 2, h * 0.61);

    ctx.fillStyle = '#8E847C';
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(params.proposerName, w / 2, h * 0.74);
    return;
  }

  ctx.fillStyle = '#2B2420';
  ctx.font = '600 60px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(params.question, w / 2, h * 0.52);

  const prompts = ['', 'are you sure? 👀', 'think again ❤️', 'pretty please 🥺'];
  const sub = prompts[Math.min(params.noClicks, prompts.length - 1)];
  if (sub) {
    ctx.fillStyle = '#9A6C74';
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(sub, w / 2, h * 0.61);
  }

  const yesGrow = Math.min(params.noClicks, 3);
  const yesW = 190 + yesGrow * 155;
  const yesH = 74 + yesGrow * 26;
  const noW = Math.max(85, 160 - yesGrow * 22);
  const noH = Math.max(46, 74 - yesGrow * 8);

  const showNo = params.noClicks < 3;
  const gap = 24;
  const totalW = showNo ? yesW + gap + noW : yesW;
  const startX = (w - totalW) / 2;
  const centerY = h * 0.75;

  const yesX = startX;
  const yesY = centerY - yesH / 2;
  ctx.fillStyle = '#C83258';
  ctx.beginPath();
  ctx.roundRect(yesX, yesY, yesW, yesH, yesH / 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 ${30 + yesGrow * 10}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('Yes', yesX + yesW / 2, centerY + 1);

  if (showNo) {
    const noX = startX + yesW + gap;
    const noY = centerY - noH / 2;
    ctx.fillStyle = '#FAF8F5';
    ctx.strokeStyle = '#DDD6CC';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(noX, noY, noW, noH, noH / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#57504A';
    ctx.font = `500 ${Math.max(18, 26 - yesGrow * 3)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('No', noX + noW / 2, centerY + 1);
  }
}

function drawProceduralVariant(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  variant: AlbumPhoto['variant'],
  proposerName: string,
  recipientName: string,
) {
  if (variant === 'centerpiece') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#F6DFD2');
    bg.addColorStop(1, '#E7B9A8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255, 248, 240, 0.35)';
    ctx.beginPath();
    ctx.arc(140, 120, 95, 0, Math.PI * 2);
    ctx.arc(510, 180, 75, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E07A96';
    ctx.beginPath();
    ctx.ellipse(275, 595, 175, 195, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FAF6F2';
    ctx.beginPath();
    ctx.ellipse(270, 540, 68, 95, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#DDA78B';
    ctx.fillRect(245, 360, 56, 75);
    ctx.beginPath();
    ctx.ellipse(272, 275, 86, 102, -0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#241C1A';
    ctx.beginPath();
    ctx.ellipse(268, 200, 95, 65, -0.1, 0, Math.PI * 2);
    ctx.arc(200, 215, 42, 0, Math.PI * 2);
    ctx.arc(342, 210, 40, 0, Math.PI * 2);
    ctx.arc(250, 160, 48, 0, Math.PI * 2);
    ctx.arc(305, 165, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2B1F1D';
    ctx.beginPath();
    ctx.arc(240, 270, 6.5, 0, Math.PI * 2);
    ctx.arc(302, 266, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(272, 315, 24, 0, Math.PI);
    ctx.fill();

    ctx.fillStyle = '#1E1716';
    ctx.beginPath();
    ctx.ellipse(395, 385, 118, 175, 0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#EA8EA5';
    ctx.beginPath();
    ctx.ellipse(400, 610, 145, 165, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E8B89F';
    ctx.beginPath();
    ctx.ellipse(395, 355, 76, 90, 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1E1716';
    ctx.beginPath();
    ctx.ellipse(398, 282, 82, 50, 0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2B1F1D';
    ctx.beginPath();
    ctx.arc(366, 350, 6, 0, Math.PI * 2);
    ctx.arc(422, 354, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(235, 125, 145, 0.45)';
    ctx.beginPath();
    ctx.ellipse(348, 372, 14, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(438, 376, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(393, 392, 22, 0, Math.PI);
    ctx.fill();

    ctx.fillStyle = '#E07A96';
    ctx.beginPath();
    ctx.roundRect(280, 445, 140, 44, 22);
    ctx.fill();
  } else if (variant === 'crimson') {
    const bg = ctx.createRadialGradient(320, 260, 40, 320, 320, 440);
    bg.addColorStop(0, '#9E2A3B');
    bg.addColorStop(0.65, '#4A131C');
    bg.addColorStop(1, '#1A080C');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#E6B39A';
    ctx.beginPath();
    ctx.ellipse(275, 290, 65, 80, -0.08, 0, Math.PI * 2);
    ctx.ellipse(375, 320, 60, 74, 0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#191414';
    ctx.beginPath();
    ctx.ellipse(272, 225, 72, 52, 0, 0, Math.PI * 2);
    ctx.ellipse(382, 345, 88, 130, 0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2A1E24';
    ctx.beginPath();
    ctx.ellipse(260, 550, 140, 180, 0, 0, Math.PI * 2);
    ctx.ellipse(390, 560, 125, 170, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 'sunlit') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#FBE9D7');
    bg.addColorStop(1, '#E7C8A9');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255, 250, 235, 0.65)';
    ctx.beginPath();
    ctx.arc(460, 150, 160, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#EA8CA3';
    ctx.beginPath();
    ctx.ellipse(320, 570, 165, 180, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FAF6F2';
    ctx.beginPath();
    ctx.ellipse(320, 540, 75, 120, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E2B094';
    ctx.beginPath();
    ctx.ellipse(320, 290, 82, 98, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#211A18';
    ctx.beginPath();
    ctx.ellipse(320, 210, 92, 62, 0, 0, Math.PI * 2);
    ctx.arc(255, 230, 38, 0, Math.PI * 2);
    ctx.arc(385, 230, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2B1F1D';
    ctx.beginPath();
    ctx.arc(288, 285, 6, 0, Math.PI * 2);
    ctx.arc(352, 285, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(320, 330, 22, 0, Math.PI);
    ctx.fill();
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#F5B895');
    sky.addColorStop(0.55, '#FAD7B8');
    sky.addColorStop(0.56, '#7E90A6');
    sky.addColorStop(1, '#3D4C5E');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255, 245, 214, 0.85)';
    ctx.beginPath();
    ctx.arc(320, 280, 68, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 226, 175, 0.45)';
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(275 + i * 3, 375 + i * 24, 90 - i * 6, 7);
    }

    ctx.fillStyle = '#231D22';
    ctx.beginPath();
    ctx.arc(280, 355, 24, 0, Math.PI * 2);
    ctx.roundRect(262, 380, 36, 95, 12);
    ctx.roundRect(264, 468, 14, 85, 6);
    ctx.roundRect(282, 468, 14, 85, 6);

    ctx.arc(352, 366, 22, 0, Math.PI * 2);
    ctx.roundRect(336, 389, 32, 90, 12);
    ctx.roundRect(338, 472, 13, 80, 6);
    ctx.roundRect(355, 472, 13, 80, 6);
    ctx.fill();

    ctx.strokeStyle = '#231D22';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(295, 415);
    ctx.lineTo(340, 422);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  ctx.fillStyle = 'rgba(20, 18, 18, 0.45)';
  ctx.font = 'italic 20px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${proposerName} & ${recipientName}`, w - 26, h - 24);
}

/**
 * Renders procedural photo artwork onto a 640x640 (or scaled) canvas for Memory Flash fallback.
 */
export function renderPhotoPreviewToCanvas(
  canvas: HTMLCanvasElement,
  variant: AlbumPhoto['variant'],
  proposerName: string,
  recipientName: string,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(canvas.width / 640, canvas.height / 640);
  drawProceduralVariant(ctx, 640, 640, variant, proposerName, recipientName);
  ctx.restore();
}

/**
 * Creates a crisp museum painting texture with lazy custom image hydration for fast mobile performance.
 */
export function createLazyPhotoTexture(
  photo: AlbumPhoto,
  proposerName: string,
  recipientName: string,
  maxAnisotropy: number,
  onLoaded?: () => void,
): { texture: THREE.CanvasTexture; loadCustom: () => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  renderPhotoPreviewToCanvas(canvas, photo.variant, proposerName, recipientName);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAnisotropy;

  let customLoaded = false;
  const loadCustom = () => {
    if (customLoaded || !photo.customImageUrl) return;
    customLoaded = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scale = Math.max(
        canvas.width / img.width,
        canvas.height / img.height,
      );
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(
        img,
        (canvas.width - dw) / 2,
        (canvas.height - dh) / 2,
        dw,
        dh,
      );
      tex.needsUpdate = true;
      onLoaded?.();
    };
    img.src = photo.customImageUrl;
  };

  return { texture: tex, loadCustom };
}

/**
 * Generates a crisp museum plaque texture for plinth stands & under-frame captions.
 */
export function createPlaqueTexture(
  title: string,
  subtitle: string,
  maxAnisotropy: number,
  darkMode = true,
  dateBadge?: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = darkMode ? '#1A1A1E' : '#F6F2EA';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = darkMode ? '#3A383E' : '#D5CDC2';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = darkMode ? '#F4EFE8' : '#231F1D';
  ctx.font = '600 40px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, 34, 76, dateBadge ? 310 : 444);

  if (dateBadge) {
    ctx.fillStyle = '#C83258';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(dateBadge, 476, 74);
  }

  ctx.fillStyle = darkMode ? '#ACA59C' : '#655D56';
  ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';

  const words = subtitle.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > 440 && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  lines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, 34, 134 + idx * 34, 444);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates the classical museum sign plaque above entrance & hallway doors.
 */
export function createEntranceSignTexture(
  title: string,
  maxAnisotropy: number,
  subtitle?: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#EAE5DC';
  ctx.fillRect(0, 0, 768, 192);

  ctx.strokeStyle = '#C8B99E';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 752, 176);

  ctx.fillStyle = '#2B2420';
  ctx.font = '600 62px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 384, subtitle ? 78 : 98, 700);

  if (subtitle) {
    ctx.fillStyle = '#7A6E63';
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, 384, 138, 680);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Draws the live Anniversary Counter wall plaque showing days together & countdown to next anniversary.
 */
export function drawAnniversaryCounterCanvas(
  canvas: HTMLCanvasElement,
  anniversaryDate: string,
  labels: {
    daysTogether: string;
    nextCountdown: string;
    happyToday: string;
    coupleLabel: string;
  },
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#D4B26A';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  ctx.strokeStyle = '#E5DDD0';
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 34, w - 68, h - 68);

  const parsed = new Date(`${anniversaryDate}T00:00:00`);
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startMidnight = isNaN(parsed.getTime())
    ? new Date(2023, 1, 14)
    : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());

  const daysTogether = Math.max(
    0,
    Math.floor((todayMidnight.getTime() - startMidnight.getTime()) / 86400000),
  );

  let nextAnniv = new Date(
    todayMidnight.getFullYear(),
    startMidnight.getMonth(),
    startMidnight.getDate(),
  );
  if (nextAnniv.getTime() < todayMidnight.getTime()) {
    nextAnniv = new Date(
      todayMidnight.getFullYear() + 1,
      startMidnight.getMonth(),
      startMidnight.getDate(),
    );
  }
  const daysUntil = Math.round(
    (nextAnniv.getTime() - todayMidnight.getTime()) / 86400000,
  );

  ctx.fillStyle = '#8C7D6F';
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(labels.coupleLabel.toUpperCase(), w / 2, 92, w - 120);

  ctx.fillStyle = '#C83258';
  ctx.font = '700 132px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(daysTogether.toLocaleString(), w / 2, 238);

  ctx.fillStyle = '#2B2420';
  ctx.font = '600 38px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(labels.daysTogether, w / 2, 312);

  // Pill badge for countdown
  ctx.fillStyle = '#EFE8DC';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 260, 360, 520, 68, 34);
  ctx.fill();

  ctx.fillStyle = '#5C4F45';
  ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
  const countdownText =
    daysUntil === 0
      ? `🎉 ${labels.happyToday}`
      : `${daysUntil} ${labels.nextCountdown}`;
  ctx.fillText(countdownText, w / 2, 402, 480);

  ctx.fillStyle = '#9D9185';
  ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(anniversaryDate, w / 2, 466);
}

/**
 * Generates glowing neon heart sign canvas texture for placeable Heart Neon item.
 */
export function createNeonTextTexture(
  text: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#180E16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer glowing heart outline
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2 + 12);
  ctx.shadowColor = '#FF4D8D';
  ctx.shadowBlur = 24;
  ctx.strokeStyle = '#FF7EB6';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.bezierCurveTo(-195, 10, -235, -135, -110, -152);
  ctx.bezierCurveTo(-36, -162, 0, -104, 0, -82);
  ctx.bezierCurveTo(0, -104, 36, -162, 110, -152);
  ctx.bezierCurveTo(235, -135, 195, 10, 0, 128);
  ctx.closePath();
  ctx.stroke();

  ctx.shadowColor = '#FF99C8';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#FFE4F1';
  ctx.font = '600 44px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text || 'Always Us', 0, -24, 280);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates woven geometric area rug texture.
 */
export function createRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#D9C3B0';
  ctx.fillRect(0, 0, 512, 384);

  ctx.strokeStyle = '#A86464';
  ctx.lineWidth = 18;
  ctx.strokeRect(24, 24, 464, 336);

  ctx.strokeStyle = '#F3ECE2';
  ctx.lineWidth = 6;
  ctx.strokeRect(46, 46, 420, 292);

  // Subtle woven diamond motifs
  ctx.fillStyle = 'rgba(168, 100, 100, 0.2)';
  for (let gx = 96; gx <= 416; gx += 80) {
    for (let gy = 96; gy <= 288; gy += 96) {
      ctx.beginPath();
      ctx.moveTo(gx, gy - 22);
      ctx.lineTo(gx + 22, gy);
      ctx.lineTo(gx, gy + 22);
      ctx.lineTo(gx - 22, gy);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function drawAlponaMandala(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  strokeColor: string,
  accentColor: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;

  // Concentric lotus petal rings
  for (let ring = 0; ring < 2; ring++) {
    const r = radius * (ring === 0 ? 0.36 : 0.72);
    const petals = ring === 0 ? 8 : 16;
    ctx.lineWidth = ring === 0 ? 4 : 3.5;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, r * 0.45);
      ctx.quadraticCurveTo(r * 0.22, r * 0.85, 0, r * 1.12);
      ctx.quadraticCurveTo(-r * 0.22, r * 0.85, 0, r * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, r * 1.2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Outer rice-paste swirl border rings & dots
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.99, 0, Math.PI * 2);
  ctx.stroke();

  const outerDots = 24;
  ctx.fillStyle = strokeColor;
  for (let i = 0; i < outerDots; i++) {
    const a = (i / outerDots) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(
      Math.cos(a) * radius * 0.955,
      Math.sin(a) * radius * 0.955,
      3.5,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Generates a terracotta-red floor texture painted with traditional white rice-paste Bengali alpona motifs.
 */
export function createAlponaFloorTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#922B24';
  ctx.fillRect(0, 0, size, size);

  // Subtle terracotta variation
  ctx.strokeStyle = 'rgba(248, 224, 198, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  // Central white rice-paste lotus alpona
  drawAlponaMandala(
    ctx,
    size / 2,
    size / 2,
    size * 0.36,
    'rgba(253, 249, 240, 0.9)',
    'rgba(235, 192, 102, 0.72)',
  );

  // Corner paisley / lotus flourishes
  const corners = [
    [0, 0],
    [size, 0],
    [0, size],
    [size, size],
  ];
  for (const [cx, cy] of corners) {
    drawAlponaMandala(
      ctx,
      cx,
      cy,
      size * 0.18,
      'rgba(253, 249, 240, 0.85)',
      'rgba(235, 192, 102, 0.65)',
    );
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates an alpona ceremonial area rug texture in crimson, rice-paste white, and marigold gold.
 */
export function createAlponaRugTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#A82626';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#E8BE5A';
  ctx.lineWidth = 14;
  ctx.strokeRect(16, 16, 480, 480);

  ctx.strokeStyle = '#FDF7EC';
  ctx.lineWidth = 6;
  ctx.strokeRect(32, 32, 448, 448);

  drawAlponaMandala(ctx, 256, 256, 185, '#FDF7EC', '#F2C964');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates decorative painted Bengali wedding / Pohela shankha & lotus plaque art.
 */
export function createBengaliCeremonialTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FDF5E8';
  ctx.fillRect(0, 0, 512, 384);

  ctx.strokeStyle = '#B92B27';
  ctx.lineWidth = 16;
  ctx.strokeRect(14, 14, 484, 356);

  ctx.strokeStyle = '#D9A84E';
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 30, 452, 324);

  // Subtle background alpona mandala
  drawAlponaMandala(
    ctx,
    256,
    192,
    125,
    'rgba(185, 43, 39, 0.24)',
    'rgba(217, 168, 78, 0.45)',
  );

  // Stylized white Shankha (conch shell) in center
  ctx.save();
  ctx.translate(256, 178);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#B92B27';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 74, 46, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Spiral ridges on conch
  ctx.strokeStyle = '#D9A84E';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(i * 18, 0, 34 - Math.abs(i) * 6, -0.8, 0.8);
    ctx.stroke();
  }
  ctx.restore();

  // Red & gold lotus bindu motif below
  ctx.fillStyle = '#B92B27';
  ctx.beginPath();
  ctx.arc(256, 268, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#D9A84E';
  ctx.lineWidth = 3;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
