import { BlockId, WorldPreset } from '../types/client';

export const WORLD_RADIUS = 36; // x, z in [-36, 35] -> 72x72 playable world
export const WORLD_MIN_X = -WORLD_RADIUS;
export const WORLD_MAX_X = WORLD_RADIUS - 1;
export const WORLD_MIN_Z = -WORLD_RADIUS;
export const WORLD_MAX_Z = WORLD_RADIUS - 1;
export const WORLD_SIZE_X = WORLD_RADIUS * 2;
export const WORLD_SIZE_Z = WORLD_RADIUS * 2;
export const WORLD_HEIGHT = 36; // y in [0, 35]
export const WATER_LEVEL = 6;

export function idxOf(x: number, y: number, z: number): number {
  const lx = x - WORLD_MIN_X;
  const lz = z - WORLD_MIN_Z;
  return (y * WORLD_SIZE_Z + lz) * WORLD_SIZE_X + lx;
}

export function inBounds(x: number, y: number, z: number): boolean {
  return (
    x >= WORLD_MIN_X &&
    x <= WORLD_MAX_X &&
    z >= WORLD_MIN_Z &&
    z <= WORLD_MAX_Z &&
    y >= 0 &&
    y < WORLD_HEIGHT
  );
}

function hash2(x: number, z: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed);
  const b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed);
  const d = hash2(ix + 1, iz + 1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x: number, z: number, seed: number): number {
  return (
    smoothNoise(x * 0.055, z * 0.055, seed) * 0.62 +
    smoothNoise(x * 0.12, z * 0.12, seed + 17) * 0.28 +
    smoothNoise(x * 0.24, z * 0.24, seed + 53) * 0.1
  );
}

export class VoxelWorldData {
  public readonly blocks: Uint8Array;
  public readonly preset: WorldPreset;
  public readonly seed: number;
  public spawnPoint = { x: 0.5, y: 14, z: 0.5 };

  constructor(preset: WorldPreset, seed: number, edits: Record<string, number> = {}) {
    this.preset = preset;
    this.seed = seed;
    this.blocks = new Uint8Array(WORLD_SIZE_X * WORLD_SIZE_Z * WORLD_HEIGHT);

    if (preset === 'survival_islands') {
      this.generateSurvivalIslands();
    } else if (preset === 'skypvp_arena') {
      this.generateSkyPvPArena();
    } else {
      this.generateCreativeFlat();
    }

    // Apply saved user edits on top of base terrain
    for (const key of Object.keys(edits)) {
      const [xs, ys, zs] = key.split(',');
      const x = Number(xs);
      const y = Number(ys);
      const z = Number(zs);
      if (inBounds(x, y, z)) {
        this.blocks[idxOf(x, y, z)] = edits[key];
      }
    }
  }

  public get(x: number, y: number, z: number): BlockId {
    if (!inBounds(x, y, z)) return BlockId.Air;
    return this.blocks[idxOf(x, y, z)] as BlockId;
  }

  public set(x: number, y: number, z: number, id: BlockId): void {
    if (!inBounds(x, y, z)) return;
    this.blocks[idxOf(x, y, z)] = id;
  }

  public getTopSolidY(x: number, z: number): number {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    for (let y = WORLD_HEIGHT - 1; y >= 0; y--) {
      const id = this.get(ix, y, iz);
      if (id !== BlockId.Air && id !== BlockId.Water) {
        return y;
      }
    }
    return 0;
  }

  private placeTree(x: number, baseY: number, z: number, height: number) {
    for (let y = 0; y < height; y++) {
      this.set(x, baseY + y, z, BlockId.OakLog);
    }
    const top = baseY + height - 1;
    for (let dy = -1; dy <= 2; dy++) {
      const rad = dy >= 2 ? 1 : dy === 1 ? 2 : 2;
      for (let dx = -rad; dx <= rad; dx++) {
        for (let dz = -rad; dz <= rad; dz++) {
          if (Math.abs(dx) === rad && Math.abs(dz) === rad && (dy === 1 || dy === 2)) continue;
          const tx = x + dx;
          const ty = top + dy;
          const tz = z + dz;
          if (this.get(tx, ty, tz) === BlockId.Air) {
            this.set(tx, ty, tz, BlockId.OakLeaves);
          }
        }
      }
    }
  }

  private generateSurvivalIslands() {
    for (let x = WORLD_MIN_X; x <= WORLD_MAX_X; x++) {
      for (let z = WORLD_MIN_Z; z <= WORLD_MAX_Z; z++) {
        this.set(x, 0, z, BlockId.Bedrock);

        const dist = Math.hypot(x, z) / WORLD_RADIUS;
        const n = fbm(x, z, this.seed);
        // Sculpt gentle central archipelago dropping into shallow beaches
        const falloff = Math.max(0, 1 - Math.pow(dist * 1.08, 2.3));
        let h = Math.floor(3 + n * 13 * falloff + (falloff > 0.25 ? 3.5 : 0));

        // Add one dramatic snowy ridge on the northern side
        const ridge = Math.max(0, 1 - Math.hypot(x - 14, z + 15) / 14);
        if (ridge > 0) {
          h = Math.max(h, Math.floor(6 + ridge * 13 + smoothNoise(x * 0.2, z * 0.2, this.seed + 9) * 2));
        }

        h = Math.max(2, Math.min(WORLD_HEIGHT - 10, h));

        for (let y = 1; y <= h; y++) {
          if (y === h) {
            if (h <= WATER_LEVEL + 1) {
              this.set(x, y, z, BlockId.Sand);
            } else if (h >= 16) {
              this.set(x, y, z, BlockId.Snow);
            } else {
              this.set(x, y, z, BlockId.Grass);
            }
          } else if (y >= h - 2) {
            this.set(x, y, z, h <= WATER_LEVEL + 1 ? BlockId.Sand : BlockId.Dirt);
          } else {
            const ore = hash2(x * 3 + y, z * 5 - y, this.seed + 77);
            if (y <= 5 && ore > 0.965) {
              this.set(x, y, z, BlockId.DiamondOre);
            } else if (y <= 8 && ore > 0.94) {
              this.set(x, y, z, BlockId.GoldOre);
            } else {
              this.set(x, y, z, BlockId.Stone);
            }
          }
        }

        // Fill ocean water
        for (let y = h + 1; y <= WATER_LEVEL; y++) {
          this.set(x, y, z, BlockId.Water);
        }
      }
    }

    // Scatter oak trees on grassy inland tiles
    for (let x = WORLD_MIN_X + 4; x <= WORLD_MAX_X - 4; x += 4) {
      for (let z = WORLD_MIN_Z + 4; z <= WORLD_MAX_Z - 4; z += 4) {
        const jx = x + Math.floor((hash2(x, z, this.seed + 2) - 0.5) * 3);
        const jz = z + Math.floor((hash2(z, x, this.seed + 3) - 0.5) * 3);
        if (Math.hypot(jx, jz) < 5.5) continue;
        if (hash2(jx, jz, this.seed + 11) > 0.58) {
          const topY = this.getTopSolidY(jx, jz);
          if (this.get(jx, topY, jz) === BlockId.Grass && topY > WATER_LEVEL + 1 && topY < 16) {
            this.placeTree(jx, topY + 1, jz, 4 + (hash2(jx, jz, this.seed + 19) > 0.5 ? 1 : 0));
          }
        }
      }
    }

    // Cozy starter camp deck near spawn
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        this.set(dx, 9, dz, BlockId.OakPlanks);
      }
    }
    this.set(-2, 10, -2, BlockId.OakLog);
    this.set(-2, 11, -2, BlockId.Glowstone);
    this.set(2, 10, -2, BlockId.OakLog);
    this.set(2, 11, -2, BlockId.Glowstone);
    this.spawnPoint = { x: 0.5, y: 12.2, z: 0.5 };
  }

  private generateSkyPvPArena() {
    const buildIsland = (cx: number, cy: number, cz: number, rad: number, depth: number, theme: 'mid' | 'outer') => {
      for (let dx = -rad; dx <= rad; dx++) {
        for (let dz = -rad; dz <= rad; dz++) {
          const d = Math.hypot(dx, dz);
          if (d > rad + 0.35) continue;
          const localDepth = Math.max(1, Math.round((1 - d / (rad + 0.8)) * depth));
          for (let dy = -localDepth; dy <= 0; dy++) {
            const x = cx + dx;
            const y = cy + dy;
            const z = cz + dz;
            if (dy === 0) {
              if (theme === 'mid') {
                const ring = Math.abs(dx) === 3 || Math.abs(dz) === 3;
                this.set(x, y, z, ring ? BlockId.Obsidian : (Math.abs(dx) + Math.abs(dz)) % 2 === 0 ? BlockId.Quartz : BlockId.Cobblestone);
              } else {
                this.set(x, y, z, d > rad - 1 ? BlockId.Grass : BlockId.Grass);
              }
            } else if (dy >= -1 && theme === 'outer') {
              this.set(x, y, z, BlockId.Dirt);
            } else {
              this.set(x, y, z, theme === 'mid' && dy === -1 ? BlockId.Obsidian : BlockId.Stone);
            }
          }
        }
      }
    };

    // Center quartz & obsidian SkyPvP pedestal
    buildIsland(0, 14, 0, 7, 8, 'mid');
    // Beacon arches
    const corners = [[-4, -4], [4, -4], [-4, 4], [4, 4]];
    for (const [cx, cz] of corners) {
      for (let y = 15; y <= 18; y++) {
        this.set(cx, y, cz, y === 18 ? BlockId.Glowstone : BlockId.Quartz);
      }
    }
    this.set(0, 15, 0, BlockId.Glowstone);

    // Four surrounding starter islands + wooden/cobble bridges
    const outers: Array<[number, number]> = [[0, -18], [0, 18], [-18, 0], [18, 0]];
    for (const [ox, oz] of outers) {
      buildIsland(ox, 13, oz, 5, 6, 'outer');
      this.placeTree(ox + (ox > 0 ? 2 : -2), 14, oz + (oz > 0 ? 2 : -2), 4);
      // Bridge to center
      const steps = 11;
      for (let i = 0; i <= steps; i++) {
        const bx = Math.round((ox * (1 - i / steps)) * 0.65 + (ox === 0 ? 0 : Math.sign(ox) * (7 + i * 0.5)));
        const bz = Math.round((oz * (1 - i / steps)) * 0.65 + (oz === 0 ? 0 : Math.sign(oz) * (7 + i * 0.5)));
        const px = ox === 0 ? 0 : Math.sign(ox) * (7 + Math.round((i / steps) * 6));
        const pz = oz === 0 ? 0 : Math.sign(oz) * (7 + Math.round((i / steps) * 6));
        void bx;
        void bz;
        this.set(px, 13, pz, i % 2 === 0 ? BlockId.OakPlanks : BlockId.Cobblestone);
        if (ox === 0) {
          this.set(1, 13, pz, BlockId.Cobblestone);
          this.set(-1, 13, pz, BlockId.Cobblestone);
        } else {
          this.set(px, 13, 1, BlockId.Cobblestone);
          this.set(px, 13, -1, BlockId.Cobblestone);
        }
      }
    }

    // Subtle safety glowstones on mid corners
    this.set(0, 14, -7, BlockId.Glowstone);
    this.set(0, 14, 7, BlockId.Glowstone);
    this.set(-7, 14, 0, BlockId.Glowstone);
    this.set(7, 14, 0, BlockId.Glowstone);

    this.spawnPoint = { x: 0.5, y: 16.5, z: 3.5 };
  }

  private generateCreativeFlat() {
    for (let x = WORLD_MIN_X; x <= WORLD_MAX_X; x++) {
      for (let z = WORLD_MIN_Z; z <= WORLD_MAX_Z; z++) {
        this.set(x, 0, z, BlockId.Bedrock);
        this.set(x, 1, z, BlockId.Stone);
        this.set(x, 2, z, BlockId.Stone);
        this.set(x, 3, z, BlockId.Dirt);
        this.set(x, 4, z, BlockId.Dirt);
        this.set(x, 5, z, BlockId.Grass);
      }
    }

    // Minimalist quartz & sandstone courtyard shrine with reflecting pool
    for (let x = -7; x <= 7; x++) {
      for (let z = -15; z <= -1; z++) {
        if (Math.abs(x) <= 3 && z >= -11 && z <= -5) {
          this.set(x, 5, z, BlockId.Water);
          this.set(x, 4, z, BlockId.Sandstone);
        } else {
          this.set(x, 5, z, Math.abs(x) === 7 || z === -15 || z === -1 ? BlockId.Sandstone : BlockId.Quartz);
        }
      }
    }
    const pillars: Array<[number, number]> = [[-6, -14], [6, -14], [-6, -2], [6, -2], [-6, -8], [6, -8]];
    for (const [px, pz] of pillars) {
      for (let y = 6; y <= 9; y++) {
        this.set(px, y, pz, BlockId.Quartz);
      }
    }
    for (let x = -6; x <= 6; x++) {
      this.set(x, 10, -14, BlockId.Quartz);
      this.set(x, 10, -2, BlockId.Quartz);
    }
    for (let z = -14; z <= -2; z++) {
      this.set(-6, 10, z, BlockId.Quartz);
      this.set(6, 10, z, BlockId.Quartz);
    }
    this.set(-6, 10, -8, BlockId.Glowstone);
    this.set(6, 10, -8, BlockId.Glowstone);
    this.set(0, 10, -14, BlockId.Glowstone);

    // Decorative corner oak trees
    this.placeTree(-14, 6, -10, 4);
    this.placeTree(14, 6, -10, 4);
    this.placeTree(-14, 6, 8, 5);
    this.placeTree(14, 6, 8, 5);

    this.spawnPoint = { x: 0.5, y: 7.2, z: 3.5 };
  }
}
