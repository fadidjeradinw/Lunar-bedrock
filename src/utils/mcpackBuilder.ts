import { McpackConfig } from '../types/client';

/**
 * Pure zero-dependency ZIP (STORE method) builder that emits a valid
 * Minecraft Bedrock .mcpack resource pack importable directly on Android/iOS/Windows.
 */

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = -1;
  for (let i = 0; i < bytes.length; i++) {
    c = (c >>> 8) ^ CRC_TABLE[(c ^ bytes[i]) & 0xff];
  }
  return (c ^ -1) >>> 0;
}

function strToBytes(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

function createZipBlob(entries: ZipEntry[]): Blob {
  const parts: BlobPart[] = [];
  const centralDir: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = strToBytes(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    const lh = new Uint8Array(30 + nameBytes.length);
    const lhv = new DataView(lh.buffer);
    lhv.setUint32(0, 0x04034b50, true);
    lhv.setUint16(4, 20, true);
    lhv.setUint16(6, 0x0800, true);
    lhv.setUint16(8, 0, true);
    lhv.setUint16(10, 0, true);
    lhv.setUint16(12, 0x5421, true);
    lhv.setUint32(14, crc, true);
    lhv.setUint32(18, data.length, true);
    lhv.setUint32(22, data.length, true);
    lhv.setUint16(26, nameBytes.length, true);
    lhv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);

    parts.push(lh, new Uint8Array(data));

    const cd = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(cd.buffer);
    cdv.setUint32(0, 0x02014b50, true);
    cdv.setUint16(4, 20, true);
    cdv.setUint16(6, 20, true);
    cdv.setUint16(8, 0x0800, true);
    cdv.setUint16(10, 0, true);
    cdv.setUint16(12, 0, true);
    cdv.setUint16(14, 0x5421, true);
    cdv.setUint32(16, crc, true);
    cdv.setUint32(20, data.length, true);
    cdv.setUint32(24, data.length, true);
    cdv.setUint16(28, nameBytes.length, true);
    cdv.setUint16(30, 0, true);
    cdv.setUint16(32, 0, true);
    cdv.setUint16(34, 0, true);
    cdv.setUint16(36, 0, true);
    cdv.setUint32(38, 0, true);
    cdv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);
    centralDir.push(cd);

    offset += lh.length + data.length;
  }

  let cdSize = 0;
  for (const cd of centralDir) {
    parts.push(new Uint8Array(cd));
    cdSize += cd.length;
  }

  const eocd = new Uint8Array(22);
  const eocdv = new DataView(eocd.buffer);
  eocdv.setUint32(0, 0x06054b50, true);
  eocdv.setUint16(4, 0, true);
  eocdv.setUint16(6, 0, true);
  eocdv.setUint16(8, entries.length, true);
  eocdv.setUint16(10, entries.length, true);
  eocdv.setUint32(12, cdSize, true);
  eocdv.setUint32(16, offset, true);
  eocdv.setUint16(20, 0, true);
  parts.push(eocd);

  return new Blob(parts, { type: 'application/octet-stream' });
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

async function canvasToBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode texture'));
        return;
      }
      void blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf)));
    }, 'image/png');
  });
}

async function renderPackIcon(accentColor: string): Promise<Uint8Array> {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#090B10');
  grad.addColorStop(1, '#121D33');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 116, 116);

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(62, 64, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0D1526';
  ctx.beginPath();
  ctx.arc(76, 56, 28, 0, Math.PI * 2);
  ctx.fill();

  return canvasToBytes(c);
}

async function renderCrosshairPng(cfg: McpackConfig): Promise<Uint8Array> {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 16, 16);
  ctx.fillStyle = cfg.crosshairColor;
  const t = Math.max(1, Math.min(2, cfg.crosshairThickness));

  if (cfg.crosshairStyle === 'dot') {
    ctx.fillRect(7, 7, 2, 2);
  } else if (cfg.crosshairStyle === 'circle') {
    ctx.strokeStyle = cfg.crosshairColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(8, 8, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillRect(7, 7, 2, 2);
  } else if (cfg.crosshairStyle === 'tshape') {
    ctx.fillRect(3, 7, 10, t);
    ctx.fillRect(7, 7, t, 6);
  } else {
    ctx.fillRect(3, 7, 10, t);
    ctx.fillRect(7, 3, t, 10);
  }

  return canvasToBytes(c);
}

async function renderLowFirePng(frame: number): Promise<Uint8Array> {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 16, 16);

  for (let x = 0; x < 16; x++) {
    const h = 3 + ((x * 5 + frame * 3) % 4);
    const yStart = 16 - h;
    ctx.fillStyle = frame === 0 ? '#F97316' : '#FB923C';
    ctx.fillRect(x, yStart, 1, h);
    if (h >= 5) {
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(x, 14, 1, 2);
    }
  }
  return canvasToBytes(c);
}

async function renderTransparentPng(size = 16): Promise<Uint8Array> {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  return canvasToBytes(c);
}

async function renderDarkHotbarSlot(selected: boolean, accent: string): Promise<Uint8Array> {
  const c = document.createElement('canvas');
  c.width = selected ? 24 : 20;
  c.height = selected ? 24 : 22;
  const ctx = c.getContext('2d')!;
  if (selected) {
    ctx.clearRect(0, 0, 24, 24);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 22, 22);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1;
    ctx.strokeRect(2.5, 2.5, 19, 19);
  } else {
    ctx.fillStyle = 'rgba(9, 11, 16, 0.72)';
    ctx.fillRect(0, 0, 20, 22);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, 19, 21);
  }
  return canvasToBytes(c);
}

export async function buildLunarMcpack(
  cfg: McpackConfig,
): Promise<{ blob: Blob; filename: string; fileCount: number }> {
  const entries: ZipEntry[] = [];

  const manifest = {
    format_version: 2,
    header: {
      name: cfg.packName.trim() || 'Lunar BE Client Pack',
      description:
        cfg.description.trim() ||
        'Lunar-style PvP, Item Physics, Freelook & FPS pack for original Minecraft Bedrock Edition',
      uuid: makeUuid(),
      version: [1, 1, 0],
      min_engine_version: [1, 20, 0],
    },
    modules: [
      {
        description: 'Lunar BE Client Resources',
        type: 'resources',
        uuid: makeUuid(),
        version: [1, 1, 0],
      },
    ],
  };

  entries.push({
    name: 'manifest.json',
    data: strToBytes(JSON.stringify(manifest, null, 2)),
  });

  entries.push({
    name: 'pack_icon.png',
    data: await renderPackIcon(cfg.crosshairColor),
  });

  if (cfg.crosshairEnabled) {
    entries.push({
      name: 'textures/ui/crosshair.png',
      data: await renderCrosshairPng(cfg),
    });
  }

  if (cfg.lowFire) {
    entries.push({
      name: 'textures/blocks/fire_0.png',
      data: await renderLowFirePng(0),
    });
    entries.push({
      name: 'textures/blocks/fire_1.png',
      data: await renderLowFirePng(1),
    });
  }

  if (cfg.noPumpkinBlur) {
    entries.push({
      name: 'textures/misc/pumpkinblur.png',
      data: await renderTransparentPng(16),
    });
  }

  if (cfg.clearHotbar) {
    const slotBytes = await renderDarkHotbarSlot(false, cfg.crosshairColor);
    for (let i = 0; i <= 8; i++) {
      entries.push({ name: `textures/ui/hotbar_${i}.png`, data: slotBytes });
    }
    entries.push({
      name: 'textures/ui/selected_hotbar_slot.png',
      data: await renderDarkHotbarSlot(true, cfg.crosshairColor),
    });
  }

  if (cfg.fpsBoostParticles) {
    const empty = await renderTransparentPng(8);
    entries.push({ name: 'textures/environment/rain.png', data: empty });
    entries.push({ name: 'textures/environment/snow.png', data: empty });
  }

  // Real Bedrock Item Physics animation & animation controller
  if (cfg.itemPhysics) {
    const itemPhysicsAnim = {
      format_version: '1.8.0',
      animations: {
        'animation.lunar.item_physics.ground': {
          loop: true,
          bones: {
            root: {
              position: [0, -0.22, 0],
              rotation: [90, 'math.mod(query.entity_id * 37, 360)', 0],
              scale: 0.92,
            },
          },
        },
        'animation.lunar.item_physics.air': {
          loop: true,
          bones: {
            root: {
              rotation: ['query.life_time * 180', 'query.life_time * 120', 0],
              scale: 0.92,
            },
          },
        },
      },
    };
    entries.push({
      name: 'animations/lunar_item_physics.animation.json',
      data: strToBytes(JSON.stringify(itemPhysicsAnim, null, 2)),
    });

    const itemPhysicsController = {
      format_version: '1.10.0',
      animation_controllers: {
        'controller.animation.lunar.item_physics': {
          initial_state: 'ground',
          states: {
            ground: {
              animations: ['item_ground'],
              transitions: [{ air: '!query.is_on_ground' }],
            },
            air: {
              animations: ['item_air'],
              transitions: [{ ground: 'query.is_on_ground' }],
            },
          },
        },
      },
    };
    entries.push({
      name: 'animation_controllers/lunar_item_physics.animation_controllers.json',
      data: strToBytes(JSON.stringify(itemPhysicsController, null, 2)),
    });

    const itemEntityDef = {
      format_version: '1.10.0',
      'minecraft:client_entity': {
        description: {
          identifier: 'minecraft:item',
          materials: { default: 'entity_alphatest' },
          animations: {
            item_ground: 'animation.lunar.item_physics.ground',
            item_air: 'animation.lunar.item_physics.air',
            physics_ctrl: 'controller.animation.lunar.item_physics',
          },
          scripts: {
            animate: ['physics_ctrl'],
          },
        },
      },
    };
    entries.push({
      name: 'entity/item.entity.json',
      data: strToBytes(JSON.stringify(itemEntityDef, null, 2)),
    });
  }

  // Freelook HUD toggle & camera preset helper (pairs with F5 / floating Freelook button)
  if (cfg.darkUiTheme || cfg.freelookHelper) {
    const uiDefs = { ui_defs: ['ui/lunar_overlay_tweaks.json'] };
    entries.push({
      name: 'ui/_ui_defs.json',
      data: strToBytes(JSON.stringify(uiDefs, null, 2)),
    });

    const labels: Array<Record<string, unknown>> = [];
    if (cfg.darkUiTheme) {
      labels.push({
        'lunar_client_tag@lunar_overlay.lunar_client_tag': {},
      });
    }
    if (cfg.freelookHelper) {
      labels.push({
        'lunar_freelook_tag@lunar_overlay.lunar_freelook_tag': {},
      });
    }

    const hudTweak = {
      namespace: 'lunar_overlay',
      lunar_client_tag: {
        type: 'label',
        text: cfg.packName || 'Lunar BE Client',
        color: [0.22, 0.74, 0.97],
        font_size: 'small',
        shadow: true,
        anchor_from: 'top_left',
        anchor_to: 'top_left',
        offset: [6, 4],
      },
      lunar_freelook_tag: {
        type: 'label',
        text: 'FREELOOK READY · F5 / CAM',
        color: [0.29, 0.87, 0.5],
        font_size: 'small',
        shadow: true,
        anchor_from: 'top_left',
        anchor_to: 'top_left',
        offset: [6, 15],
      },
    };
    entries.push({
      name: 'ui/lunar_overlay_tweaks.json',
      data: strToBytes(JSON.stringify(hudTweak, null, 2)),
    });
    entries.push({
      name: 'ui/hud_screen.json',
      data: strToBytes(
        JSON.stringify(
          {
            namespace: 'hud',
            root_panel: {
              modifications: [
                {
                  array_name: 'controls',
                  operation: 'insert_front',
                  value: labels,
                },
              ],
            },
          },
          null,
          2,
        ),
      ),
    });
  }

  entries.push({
    name: 'README.txt',
    data: strToBytes(
      `LunarCraft BE Client Pack\nGenerated for original Minecraft Bedrock Edition.\n\nIncluded Modules:\n- Crosshair: ${cfg.crosshairEnabled ? cfg.crosshairStyle : 'Off'}\n- Low Fire: ${cfg.lowFire ? 'On' : 'Off'}\n- No Pumpkin Blur: ${cfg.noPumpkinBlur ? 'On' : 'Off'}\n- Dark Hotbar: ${cfg.clearHotbar ? 'On' : 'Off'}\n- FPS Boost Particles: ${cfg.fpsBoostParticles ? 'On' : 'Off'}\n- Item Physics (flat ground drop animations): ${cfg.itemPhysics ? 'On' : 'Off'}\n- Freelook Helper HUD: ${cfg.freelookHelper ? 'On' : 'Off'}\n\nInstall on Android/iOS:\n1. Open this .mcpack file directly with Minecraft.\n2. Go to Settings -> Global Resources -> Activate "${cfg.packName}".\n3. For Item Physics in worlds, ensure no higher-priority pack overrides entity/item.entity.json.\n`,
    ),
  });

  const safeSlug =
    (cfg.packName || 'lunar-be-client')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'lunar-be-client';

  return {
    blob: createZipBlob(entries),
    filename: `${safeSlug}.mcpack`,
    fileCount: entries.length,
  };
}
