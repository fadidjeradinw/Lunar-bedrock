import { ClientProfile, CrosshairStyle, ScriptTemplate } from '../types/client';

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

function hexToRgbNorm(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [1, 0.18, 0.3];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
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

async function renderFlarialPackIcon(accent: string): Promise<Uint8Array> {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#0E0B0E');
  grad.addColorStop(1, '#1E1519');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 112, 112);

  // Geometric Flarial-style winged "F" emblem
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(36, 30);
  ctx.lineTo(96, 30);
  ctx.lineTo(86, 48);
  ctx.lineTo(54, 48);
  ctx.lineTo(54, 60);
  ctx.lineTo(82, 60);
  ctx.lineTo(74, 76);
  ctx.lineTo(54, 76);
  ctx.lineTo(54, 98);
  ctx.lineTo(36, 98);
  ctx.closePath();
  ctx.fill();

  return canvasToBytes(c);
}

async function renderCrosshairPng(
  style: CrosshairStyle,
  color: string,
  thickness: number,
  outline: boolean,
): Promise<Uint8Array> {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 16, 16);
  const t = Math.max(1, Math.min(3, Math.round(thickness)));
  const start = Math.floor(8 - t / 2);

  const drawShape = (fill: string, pad: number) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = fill;
    if (style === 'dot') {
      ctx.fillRect(7 - pad, 7 - pad, 2 + pad * 2, 2 + pad * 2);
    } else if (style === 'circle') {
      ctx.lineWidth = 1.4 + pad;
      ctx.beginPath();
      ctx.arc(8, 8, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillRect(7 - pad, 7 - pad, 2 + pad * 2, 2 + pad * 2);
    } else if (style === 'tshape') {
      ctx.fillRect(3 - pad, start - pad, 10 + pad * 2, t + pad * 2);
      ctx.fillRect(start - pad, start - pad, t + pad * 2, 6 + pad * 2);
    } else if (style === 'arrow') {
      ctx.lineWidth = t + pad * 1.4;
      ctx.beginPath();
      ctx.moveTo(4, 10);
      ctx.lineTo(8, 5);
      ctx.lineTo(12, 10);
      ctx.stroke();
    } else {
      ctx.fillRect(2 - pad, start - pad, 12 + pad * 2, t + pad * 2);
      ctx.fillRect(start - pad, 2 - pad, t + pad * 2, 12 + pad * 2);
    }
  };

  if (outline) {
    drawShape('rgba(0,0,0,0.85)', 1);
  }
  drawShape(color, 0);
  return canvasToBytes(c);
}

async function renderLowFirePng(frame: number, heightPct: number, soulTint: boolean): Promise<Uint8Array> {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 16, 16);

  const maxH = Math.max(2, Math.min(12, Math.round((heightPct / 100) * 14)));
  for (let x = 0; x < 16; x++) {
    const wave = (x * 5 + frame * 3) % Math.max(2, Math.ceil(maxH * 0.55));
    const h = Math.max(2, maxH - wave);
    ctx.fillStyle = soulTint
      ? frame === 0
        ? '#0EA5E9'
        : '#38BDF8'
      : frame === 0
        ? '#F97316'
        : '#FB923C';
    ctx.fillRect(x, 16 - h, 1, h);
    if (h >= 3) {
      ctx.fillStyle = soulTint ? '#BAE6FD' : '#FDE047';
      ctx.fillRect(x, 15, 1, 1);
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

async function renderDarkHotbarSlot(
  selected: boolean,
  accent: string,
  opacityPct: number,
): Promise<Uint8Array> {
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
    const a = Math.max(0.25, Math.min(0.95, opacityPct / 100));
    ctx.fillStyle = `rgba(14, 11, 14, ${a.toFixed(2)})`;
    ctx.fillRect(0, 0, 20, 22);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, 19, 21);
  }
  return canvasToBytes(c);
}

function makeFogJson(identifier: string, start: number, end: number, color: string) {
  return {
    format_version: '1.16.100',
    'minecraft:fog_settings': {
      description: { identifier },
      distance: {
        air: { fog_start: start, fog_end: end, fog_color: color, render_distance_type: 'fixed' },
        water: { fog_start: start, fog_end: end, fog_color: '#1b3a4b', render_distance_type: 'fixed' },
        lava: { fog_start: start, fog_end: end, fog_color: '#8f2d14', render_distance_type: 'fixed' },
        powder_snow: { fog_start: start, fog_end: end, fog_color: '#dbeafe', render_distance_type: 'fixed' },
      },
    },
  };
}

export async function buildFlarialMcpack(
  profile: ClientProfile,
  accentHex: string,
): Promise<{ blob: Blob; filename: string; fileCount: number; enabledList: string[] }> {
  const entries: ZipEntry[] = [];
  const enabledList: string[] = [];
  const m = profile.modules;
  const isOn = (id: string) => Boolean(m[id]?.enabled);

  const manifest = {
    format_version: 2,
    header: {
      name: profile.packName.trim() || 'Flarial BE Pack',
      description: `Flarial-inspired Bedrock client pack (${profile.name}) — built for original Minecraft Bedrock Edition`,
      uuid: makeUuid(),
      version: [2, 0, 0],
      min_engine_version: [1, 20, 0],
    },
    modules: [
      {
        description: 'Flarial BE Client Resources',
        type: 'resources',
        uuid: makeUuid(),
        version: [2, 0, 0],
      },
    ],
  };

  entries.push({ name: 'manifest.json', data: strToBytes(JSON.stringify(manifest, null, 2)) });
  entries.push({ name: 'pack_icon.png', data: await renderFlarialPackIcon(accentHex) });

  // Custom Crosshair
  if (isOn('crosshair')) {
    const s = m.crosshair.settings;
    enabledList.push(`Crosshair (${s.style})`);
    entries.push({
      name: 'textures/ui/crosshair.png',
      data: await renderCrosshairPng(
        (s.style as CrosshairStyle) || 'cross',
        String(s.color || accentHex),
        Number(s.thickness || 2),
        Boolean(s.outline),
      ),
    });
  }

  // Low Fire
  if (isOn('low_fire')) {
    const s = m.low_fire.settings;
    const h = Number(s.fireHeight || 35);
    const soul = Boolean(s.hideOverlay);
    enabledList.push(`Low Fire (${h}%)`);
    entries.push({ name: 'textures/blocks/fire_0.png', data: await renderLowFirePng(0, h, soul) });
    entries.push({ name: 'textures/blocks/fire_1.png', data: await renderLowFirePng(1, h, soul) });
  }

  // No Pumpkin Blur
  if (isOn('no_pumpkin')) {
    enabledList.push('No Pumpkin Blur');
    entries.push({ name: 'textures/misc/pumpkinblur.png', data: await renderTransparentPng(16) });
  }

  // Glass Dark Hotbar
  if (isOn('dark_hotbar')) {
    const s = m.dark_hotbar.settings;
    const borderCol = s.useThemeAccent ? accentHex : '#FFFFFF';
    const op = Number(s.slotOpacity || 72);
    enabledList.push(`Glass Hotbar (${op}%)`);
    const slotBytes = await renderDarkHotbarSlot(false, borderCol, op);
    for (let i = 0; i <= 8; i++) {
      entries.push({ name: `textures/ui/hotbar_${i}.png`, data: slotBytes });
    }
    entries.push({
      name: 'textures/ui/selected_hotbar_slot.png',
      data: await renderDarkHotbarSlot(true, borderCol, op),
    });
  }

  // FPS Boost weather removal
  if (isOn('fps_boost')) {
    const s = m.fps_boost.settings;
    enabledList.push('FPS Boost');
    if (s.noWeather !== false) {
      const empty = await renderTransparentPng(8);
      entries.push({ name: 'textures/environment/rain.png', data: empty });
      entries.push({ name: 'textures/environment/snow.png', data: empty });
    }
  }

  // Clear Fog + Fullbright Fog Helper
  if (isOn('no_fog') || isOn('fullbright')) {
    const nf = m.no_fog?.settings || {};
    if (isOn('no_fog')) enabledList.push('Clear Fog');
    if (isOn('fullbright')) enabledList.push('Fullbright Helper');

    if (nf.overworldFog !== false || isOn('fullbright')) {
      entries.push({
        name: 'fogs/default_fog_setting.json',
        data: strToBytes(JSON.stringify(makeFogJson('minecraft:fog_default', 256, 512, '#cfd8e3'), null, 2)),
      });
    }
    if (nf.waterFog !== false) {
      entries.push({
        name: 'fogs/ocean_fog_setting.json',
        data: strToBytes(JSON.stringify(makeFogJson('minecraft:fog_ocean', 48, 220, '#1e4e6e'), null, 2)),
      });
    }
    if (nf.lavaFog !== false) {
      entries.push({
        name: 'fogs/lava_fog_setting.json',
        data: strToBytes(JSON.stringify(makeFogJson('minecraft:fog_lava', 18, 96, '#8f2d14'), null, 2)),
      });
    }
    if (nf.snowFog !== false) {
      entries.push({
        name: 'fogs/powder_snow_fog_setting.json',
        data: strToBytes(JSON.stringify(makeFogJson('minecraft:fog_powder_snow', 32, 160, '#e2e8f0'), null, 2)),
      });
    }
  }

  // Item Physics (Real Bedrock entity + animation + controller)
  if (isOn('item_physics')) {
    const s = m.item_physics.settings;
    const rot = Number(s.rotationSpeed || 180);
    const scale = Number(s.groundScale || 0.92);
    const flat = s.flatDrop !== false;
    enabledList.push(`Item Physics (${rot}°/s)`);

    entries.push({
      name: 'animations/flarial_item_physics.animation.json',
      data: strToBytes(
        JSON.stringify(
          {
            format_version: '1.8.0',
            animations: {
              'animation.flarial.item_physics.ground': {
                loop: true,
                bones: {
                  root: {
                    position: [0, flat ? -0.22 : 0, 0],
                    rotation: [flat ? 90 : 0, 'math.mod(query.entity_id * 37, 360)', 0],
                    scale,
                  },
                },
              },
              'animation.flarial.item_physics.air': {
                loop: true,
                bones: {
                  root: {
                    rotation: [`query.life_time * ${rot}`, `query.life_time * ${Math.round(rot * 0.65)}`, 0],
                    scale,
                  },
                },
              },
            },
          },
          null,
          2,
        ),
      ),
    });

    entries.push({
      name: 'animation_controllers/flarial_item_physics.animation_controllers.json',
      data: strToBytes(
        JSON.stringify(
          {
            format_version: '1.10.0',
            animation_controllers: {
              'controller.animation.flarial.item_physics': {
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
          },
          null,
          2,
        ),
      ),
    });

    entries.push({
      name: 'entity/item.entity.json',
      data: strToBytes(
        JSON.stringify(
          {
            format_version: '1.10.0',
            'minecraft:client_entity': {
              description: {
                identifier: 'minecraft:item',
                materials: { default: 'entity_alphatest' },
                animations: {
                  item_ground: 'animation.flarial.item_physics.ground',
                  item_air: 'animation.flarial.item_physics.air',
                  physics_ctrl: 'controller.animation.flarial.item_physics',
                },
                scripts: {
                  animate: ['physics_ctrl'],
                },
              },
            },
          },
          null,
          2,
        ),
      ),
    });
  }

  // JSON UI Minimalist tag + Freelook HUD helper
  const showClientTag = isOn('no_hurt_cam') && m.no_hurt_cam.settings.showClientTag !== false;
  const showFreelookHint = isOn('freelook') && m.freelook.settings.hudHint !== false;
  if (showClientTag || showFreelookHint) {
    if (showClientTag) enabledList.push('Flarial HUD Tag');
    if (showFreelookHint) enabledList.push('Freelook HUD Hint');

    entries.push({
      name: 'ui/_ui_defs.json',
      data: strToBytes(JSON.stringify({ ui_defs: ['ui/flarial_tweaks.json'] }, null, 2)),
    });

    const rgb = hexToRgbNorm(accentHex);
    const labels: Array<Record<string, unknown>> = [];
    if (showClientTag) labels.push({ 'flarial_tag@flarial_ui.flarial_tag': {} });
    if (showFreelookHint) labels.push({ 'flarial_freelook@flarial_ui.flarial_freelook': {} });

    entries.push({
      name: 'ui/flarial_tweaks.json',
      data: strToBytes(
        JSON.stringify(
          {
            namespace: 'flarial_ui',
            flarial_tag: {
              type: 'label',
              text: `${profile.packName || 'Flarial BE'} · ${profile.name}`,
              color: rgb,
              font_size: 'small',
              shadow: true,
              anchor_from: 'top_left',
              anchor_to: 'top_left',
              offset: [6, 4],
            },
            flarial_freelook: {
              type: 'label',
              text: 'FREELOOK READY · F5 / CAM',
              color: [0.95, 0.95, 0.98],
              font_size: 'small',
              shadow: true,
              anchor_from: 'top_left',
              anchor_to: 'top_left',
              offset: [6, showClientTag ? 15 : 4],
            },
          },
          null,
          2,
        ),
      ),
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
      `Flarial BE Client Pack (${profile.name})\nGenerated for original Minecraft Bedrock Edition.\n\nIncluded Modules (${enabledList.length}):\n${enabledList.map((x) => `- ${x}`).join('\n')}\n\nHow to Install:\n1. Open this .mcpack file directly with Minecraft Bedrock.\n2. Settings -> Global Resources -> Activate "${profile.packName}".\n3. Put it at the top of your active packs so Item Physics & Crosshair apply.\n`,
    ),
  });

  const slug =
    (profile.packName || 'flarial-be-pack')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'flarial-be-pack';

  return {
    blob: createZipBlob(entries),
    filename: `${slug}.mcpack`,
    fileCount: entries.length,
    enabledList,
  };
}

export async function buildScriptsBehaviorPack(
  selectedScripts: ScriptTemplate[],
  packName: string,
  accentHex: string,
): Promise<{ blob: Blob; filename: string }> {
  const entries: ZipEntry[] = [];
  const manifest = {
    format_version: 2,
    header: {
      name: `${packName} Scripts BP`,
      description: `Bedrock Script API utilities inspired by flarialmc/scripts (${selectedScripts.map((s) => s.name).join(', ')})`,
      uuid: makeUuid(),
      version: [1, 0, 0],
      min_engine_version: [1, 20, 80],
    },
    modules: [
      {
        type: 'script',
        language: 'javascript',
        uuid: makeUuid(),
        entry: 'scripts/main.js',
        version: [1, 0, 0],
      },
    ],
    dependencies: [
      {
        module_name: '@minecraft/server',
        version: '1.11.0',
      },
    ],
  };

  const mergedCode = [
    `// Generated by Flarial BE Studio — ${selectedScripts.length} script modules`,
    `// Enable Beta APIs in World Settings before activating.`,
    '',
    ...selectedScripts.map((s) => `// === ${s.name} ===\n${s.code}\n`),
  ].join('\n');

  entries.push({ name: 'manifest.json', data: strToBytes(JSON.stringify(manifest, null, 2)) });
  entries.push({ name: 'pack_icon.png', data: await renderFlarialPackIcon(accentHex) });
  entries.push({ name: 'scripts/main.js', data: strToBytes(mergedCode) });

  return {
    blob: createZipBlob(entries),
    filename: 'flarial-be-scripts.mcpack',
  };
}
