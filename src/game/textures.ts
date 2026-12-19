import * as THREE from 'three';
import { BlockId } from '../types/client';

/**
 * Generates a crisp 16x16 pixel-art texture atlas packed in a 16x2 grid (256x32 px)
 * so all solid opaque blocks share one draw call and razor-sharp NearestFilter UVs.
 */
export const ATLAS_COLS = 16;
export const ATLAS_ROWS = 2;
export const TILE_SIZE = 16;

// Tile indices inside the 16x2 atlas (col = idx % 16, row = floor(idx / 16))
export const TILE = {
  GRASS_TOP: 0,
  GRASS_SIDE: 1,
  DIRT: 2,
  STONE: 3,
  COBBLESTONE: 4,
  OAK_LOG_SIDE: 5,
  OAK_LOG_TOP: 6,
  OAK_PLANKS: 7,
  OAK_LEAVES: 8,
  SAND: 9,
  SANDSTONE_SIDE: 10,
  SANDSTONE_TOP: 11,
  GLASS: 12,
  GLOWSTONE: 13,
  DIAMOND_ORE: 14,
  GOLD_ORE: 15,
  BEDROCK: 16,
  BRICKS: 17,
  SNOW: 18,
  OBSIDIAN: 19,
  QUARTZ: 20,
  WATER: 21,
} as const;

export type FaceDir = 'top' | 'bottom' | 'side';

export function getTileIndex(id: BlockId, face: FaceDir): number {
  switch (id) {
    case BlockId.Grass:
      if (face === 'top') return TILE.GRASS_TOP;
      if (face === 'bottom') return TILE.DIRT;
      return TILE.GRASS_SIDE;
    case BlockId.Dirt:
      return TILE.DIRT;
    case BlockId.Stone:
      return TILE.STONE;
    case BlockId.Cobblestone:
      return TILE.COBBLESTONE;
    case BlockId.OakLog:
      return face === 'side' ? TILE.OAK_LOG_SIDE : TILE.OAK_LOG_TOP;
    case BlockId.OakPlanks:
      return TILE.OAK_PLANKS;
    case BlockId.OakLeaves:
      return TILE.OAK_LEAVES;
    case BlockId.Sand:
      return TILE.SAND;
    case BlockId.Sandstone:
      return face === 'side' ? TILE.SANDSTONE_SIDE : TILE.SANDSTONE_TOP;
    case BlockId.Glass:
      return TILE.GLASS;
    case BlockId.Glowstone:
      return TILE.GLOWSTONE;
    case BlockId.DiamondOre:
      return TILE.DIAMOND_ORE;
    case BlockId.GoldOre:
      return TILE.GOLD_ORE;
    case BlockId.Bedrock:
      return TILE.BEDROCK;
    case BlockId.Bricks:
      return TILE.BRICKS;
    case BlockId.Snow:
      return TILE.SNOW;
    case BlockId.Obsidian:
      return TILE.OBSIDIAN;
    case BlockId.Quartz:
      return TILE.QUARTZ;
    case BlockId.Water:
      return TILE.WATER;
    default:
      return TILE.STONE;
  }
}

function hash2D(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function shade(hex: string, delta: number): string {
  const v = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((v >> 16) & 255) + delta));
  const g = Math.max(0, Math.min(255, ((v >> 8) & 255) + delta));
  const b = Math.max(0, Math.min(255, (v & 255) + delta));
  return `rgb(${r},${g},${b})`;
}

function paintTile(
  ctx: CanvasRenderingContext2D,
  tileIndex: number,
  painter: (x: number, y: number) => string,
) {
  const col = tileIndex % ATLAS_COLS;
  const row = Math.floor(tileIndex / ATLAS_COLS);
  const ox = col * TILE_SIZE;
  const oy = row * TILE_SIZE;

  for (let y = 0; y < TILE_SIZE; y++) {
    for (let x = 0; x < TILE_SIZE; x++) {
      ctx.fillStyle = painter(x, y);
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

export function createVoxelAtlasCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * TILE_SIZE;
  canvas.height = ATLAS_ROWS * TILE_SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Grass top
  paintTile(ctx, TILE.GRASS_TOP, (x, y) => {
    const n = hash2D(x, y, 11);
    if (n > 0.78) return '#67BA45';
    if (n > 0.5) return '#58A83B';
    if (n > 0.22) return '#4E9833';
    return '#43842B';
  });

  // Dirt
  const dirtColor = (x: number, y: number) => {
    const n = hash2D(x, y, 22);
    if (n > 0.88) return '#A37044';
    if (n > 0.58) return '#8B5A2B';
    if (n > 0.25) return '#784C23';
    return '#653E1B';
  };
  paintTile(ctx, TILE.DIRT, dirtColor);

  // Grass side
  paintTile(ctx, TILE.GRASS_SIDE, (x, y) => {
    const fringe = 2 + Math.floor(hash2D(x, 0, 31) * 3);
    if (y <= fringe) {
      const n = hash2D(x, y, 33);
      return n > 0.65 ? '#66B944' : n > 0.3 ? '#52A136' : '#408328';
    }
    return dirtColor(x, y);
  });

  // Stone
  const stoneColor = (x: number, y: number) => {
    const n = hash2D(x, y, 44);
    const band = Math.sin((x + y * 0.7) * 0.5) * 4;
    return shade('#8A8F98', Math.round((n - 0.5) * 24 + band));
  };
  paintTile(ctx, TILE.STONE, stoneColor);

  // Cobblestone
  paintTile(ctx, TILE.COBBLESTONE, (x, y) => {
    const gx = Math.floor(x / 4);
    const gy = Math.floor((y + (gx % 2) * 2) / 4);
    const edgeX = x % 4 === 0;
    const edgeY = (y + (gx % 2) * 2) % 4 === 0;
    if (edgeX || edgeY) return '#4E5258';
    const base = hash2D(gx, gy, 55) > 0.5 ? '#8B8F96' : '#73777E';
    return shade(base, Math.round((hash2D(x, y, 56) - 0.5) * 18));
  });

  // Oak log side
  paintTile(ctx, TILE.OAK_LOG_SIDE, (x, y) => {
    const ridge = (x % 3 === 0) ? -14 : (x % 3 === 1 ? 8 : 0);
    const n = Math.round((hash2D(x, Math.floor(y / 2), 66) - 0.5) * 18);
    return shade('#6C4A2B', ridge + n);
  });

  // Oak log top
  paintTile(ctx, TILE.OAK_LOG_TOP, (x, y) => {
    const dx = Math.abs(x - 7.5);
    const dy = Math.abs(y - 7.5);
    const d = Math.max(dx, dy);
    if (d > 6.2) return '#593C21';
    if (Math.round(d) % 2 === 0) return '#B88F59';
    return '#9C7341';
  });

  // Oak planks
  paintTile(ctx, TILE.OAK_PLANKS, (x, y) => {
    const row = Math.floor(y / 4);
    if (y % 4 === 0) return '#7E5A31';
    const seam = (x + row * 7) % 16 === 0;
    if (seam) return '#8B6538';
    const n = Math.round((hash2D(x, y, 77) - 0.5) * 16);
    const rowTint = row % 2 === 0 ? 5 : -4;
    return shade('#B88B53', n + rowTint);
  });

  // Oak leaves (semi-textured canopy)
  paintTile(ctx, TILE.OAK_LEAVES, (x, y) => {
    const n = hash2D(x, y, 88);
    if (n > 0.78) return '#4DA334';
    if (n > 0.48) return '#3D8428';
    if (n > 0.2) return '#2F6A1E';
    return '#234F16';
  });

  // Sand
  paintTile(ctx, TILE.SAND, (x, y) => {
    const n = Math.round((hash2D(x, y, 99) - 0.5) * 20);
    return shade('#DEC98A', n);
  });

  // Sandstone side
  paintTile(ctx, TILE.SANDSTONE_SIDE, (x, y) => {
    if (y < 3) return shade('#E3D098', Math.round((hash2D(x, y, 101) - 0.5) * 12));
    if (y === 3 || y === 12) return '#B79F65';
    const n = Math.round((hash2D(x, y, 102) - 0.5) * 14);
    return shade('#CEB97C', n + (y % 4 === 0 ? -8 : 0));
  });

  // Sandstone top
  paintTile(ctx, TILE.SANDSTONE_TOP, (x, y) => {
    const border = x === 0 || y === 0 || x === 15 || y === 15;
    if (border) return '#C5AE71';
    return shade('#DFCD96', Math.round((hash2D(x, y, 105) - 0.5) * 12));
  });

  // Glass
  paintTile(ctx, TILE.GLASS, (x, y) => {
    if (x === 0 || y === 0 || x === 15 || y === 15) return 'rgba(218, 244, 255, 0.92)';
    if ((x === 3 && y >= 2 && y <= 5) || (x === 4 && y >= 2 && y <= 3)) {
      return 'rgba(255, 255, 255, 0.72)';
    }
    if (x === 12 && y >= 10 && y <= 13) return 'rgba(255, 255, 255, 0.45)';
    return 'rgba(176, 226, 248, 0.24)';
  });

  // Glowstone
  paintTile(ctx, TILE.GLOWSTONE, (x, y) => {
    const n = hash2D(x, y, 121);
    if (x === 0 || y === 0 || x === 15 || y === 15) return '#B87F24';
    if (n > 0.72) return '#FFF4B8';
    if (n > 0.42) return '#F9CF57';
    if (n > 0.16) return '#E0A131';
    return '#A66F1B';
  });

  // Diamond ore
  paintTile(ctx, TILE.DIAMOND_ORE, (x, y) => {
    const isGem =
      (x >= 3 && x <= 5 && y >= 4 && y <= 5) ||
      (x >= 10 && x <= 12 && y >= 3 && y <= 5) ||
      (x >= 6 && x <= 8 && y >= 10 && y <= 12) ||
      (x >= 11 && x <= 13 && y >= 11 && y <= 12);
    if (isGem && hash2D(x, y, 130) > 0.2) {
      return hash2D(x, y, 131) > 0.45 ? '#5DF0F5' : '#25B8C4';
    }
    return stoneColor(x, y);
  });

  // Gold ore
  paintTile(ctx, TILE.GOLD_ORE, (x, y) => {
    const isGem =
      (x >= 4 && x <= 6 && y >= 3 && y <= 5) ||
      (x >= 10 && x <= 12 && y >= 6 && y <= 8) ||
      (x >= 4 && x <= 7 && y >= 11 && y <= 13);
    if (isGem && hash2D(x, y, 140) > 0.2) {
      return hash2D(x, y, 141) > 0.45 ? '#FDE047' : '#CA8A04';
    }
    return stoneColor(x, y);
  });

  // Bedrock
  paintTile(ctx, TILE.BEDROCK, (x, y) => {
    const n = hash2D(x, y, 155);
    if (n > 0.72) return '#5E626A';
    if (n > 0.42) return '#3E4148';
    if (n > 0.18) return '#27292E';
    return '#151619';
  });

  // Bricks
  paintTile(ctx, TILE.BRICKS, (x, y) => {
    const row = Math.floor(y / 4);
    if (y % 4 === 0) return '#C9C4BA';
    const offset = row % 2 === 0 ? 0 : 4;
    if ((x + offset) % 8 === 0) return '#C9C4BA';
    return shade('#A3483A', Math.round((hash2D(x, y, 166) - 0.5) * 24));
  });

  // Snow
  paintTile(ctx, TILE.SNOW, (x, y) => {
    const n = hash2D(x, y, 177);
    if (n > 0.75) return '#FFFFFF';
    if (n > 0.35) return '#EFF6FC';
    return '#D9E7F2';
  });

  // Obsidian
  paintTile(ctx, TILE.OBSIDIAN, (x, y) => {
    const n = hash2D(x, y, 188);
    if (n > 0.82) return '#4B3A69';
    if (n > 0.45) return '#261E36';
    if (n > 0.18) return '#181224';
    return '#0F0B17';
  });

  // Quartz
  paintTile(ctx, TILE.QUARTZ, (x, y) => {
    if (x === 0 || y === 0 || x === 15 || y === 15) return '#DAD5CB';
    return shade('#F1EEE7', Math.round((hash2D(x, y, 199) - 0.5) * 10));
  });

  // Water
  paintTile(ctx, TILE.WATER, (x, y) => {
    const wave = Math.sin((x + y) * 0.65) > 0.45;
    if (wave) return 'rgba(72, 164, 240, 0.72)';
    return 'rgba(38, 122, 206, 0.68)';
  });

  return canvas;
}

export function createVoxelAtlasTexture(
  renderer: THREE.WebGLRenderer,
): { texture: THREE.CanvasTexture; canvas: HTMLCanvasElement } {
  const canvas = createVoxelAtlasCanvas();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return { texture, canvas };
}

/** Generate crisp isometric block icon data URLs for the hotbar and inventory. */
export function buildBlockIcons(atlasCanvas: HTMLCanvasElement): Partial<Record<BlockId, string>> {
  const icons: Partial<Record<BlockId, string>> = {};
  const ids: BlockId[] = [
    BlockId.Grass,
    BlockId.Dirt,
    BlockId.Stone,
    BlockId.Cobblestone,
    BlockId.OakLog,
    BlockId.OakPlanks,
    BlockId.OakLeaves,
    BlockId.Sand,
    BlockId.Sandstone,
    BlockId.Glass,
    BlockId.Glowstone,
    BlockId.DiamondOre,
    BlockId.GoldOre,
    BlockId.Bricks,
    BlockId.Snow,
    BlockId.Obsidian,
    BlockId.Quartz,
  ];

  for (const id of ids) {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const drawTile = (tileIdx: number) => {
      const col = tileIdx % ATLAS_COLS;
      const row = Math.floor(tileIdx / ATLAS_COLS);
      return { sx: col * TILE_SIZE, sy: row * TILE_SIZE };
    };

    const top = drawTile(getTileIndex(id, 'top'));
    const side = drawTile(getTileIndex(id, 'side'));

    // Isometric cube faces using affine transforms
    ctx.save();
    // Top face
    ctx.beginPath();
    ctx.moveTo(24, 5);
    ctx.lineTo(42, 15);
    ctx.lineTo(24, 25);
    ctx.lineTo(6, 15);
    ctx.closePath();
    ctx.clip();
    ctx.transform(1.12, 0.62, -1.12, 0.62, 24, 5);
    ctx.drawImage(atlasCanvas, top.sx, top.sy, 16, 16, 0, 0, 16, 16);
    ctx.restore();

    // Left face
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(6, 15);
    ctx.lineTo(24, 25);
    ctx.lineTo(24, 44);
    ctx.lineTo(6, 34);
    ctx.closePath();
    ctx.clip();
    ctx.transform(1.12, 0.62, 0, 1.18, 6, 15);
    ctx.drawImage(atlasCanvas, side.sx, side.sy, 16, 16, 0, 0, 16, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, 0, 16, 16);
    ctx.restore();

    // Right face
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(24, 25);
    ctx.lineTo(42, 15);
    ctx.lineTo(42, 34);
    ctx.lineTo(24, 44);
    ctx.closePath();
    ctx.clip();
    ctx.transform(1.12, -0.62, 0, 1.18, 24, 25);
    ctx.drawImage(atlasCanvas, side.sx, side.sy, 16, 16, 0, 0, 16, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(0, 0, 16, 16);
    ctx.restore();

    icons[id] = c.toDataURL();
  }

  return icons;
}
