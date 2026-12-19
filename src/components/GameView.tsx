import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  Grid,
  MapPin,
  Menu,
  MessageSquare,
  Pickaxe,
  Plus,
  Send,
  Square,
  X,
} from 'lucide-react';
import { BLOCK_DEFS, HOTBAR_BLOCKS, MOD_DEFINITIONS } from '../data/defaults';
import { VoxelEngine } from '../game/VoxelEngine';
import {
  BlockId,
  ChatMessage,
  ClientSettings,
  GameMode,
  HudTelemetry,
  ModId,
  Waypoint,
  WorldSave,
} from '../types/client';

interface Props {
  world: WorldSave;
  settings: ClientSettings;
  onUpdateSettings: (next: ClientSettings) => void;
  onSaveWorld: (
    worldId: string,
    patch: Partial<Pick<WorldSave, 'edits' | 'playerPos' | 'waypoints' | 'gameMode'>>,
  ) => void;
  onExit: () => void;
}

const ALL_PLACEABLE_BLOCKS: BlockId[] = [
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

const INITIAL_TELEMETRY: HudTelemetry = {
  fps: 60,
  lmbCps: 0,
  rmbCps: 0,
  x: 0,
  y: 12,
  z: 0,
  yawDeg: 0,
  direction: 'N',
  reach: null,
  targetBlock: null,
  timeLabel: '06:00',
  sprinting: false,
  flying: false,
  zooming: false,
  thirdPerson: false,
  health: 20,
  hunger: 20,
  keys: { w: false, a: false, s: false, d: false, space: false, lmb: false, rmb: false },
  projectedWaypoints: [],
};

export const GameView: React.FC<Props> = ({
  world,
  settings,
  onUpdateSettings,
  onSaveWorld,
  onExit,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<VoxelEngine | null>(null);
  const joystickRef = useRef<HTMLDivElement | null>(null);
  const lookPointerRef = useRef<{ id: number; lastX: number; lastY: number } | null>(null);
  const joyPointerRef = useRef<number | null>(null);

  const [telemetry, setTelemetry] = useState<HudTelemetry>(INITIAL_TELEMETRY);
  const [blockIcons, setBlockIcons] = useState<Partial<Record<BlockId, string>>>({});
  const [hotbar, setHotbar] = useState<BlockId[]>(HOTBAR_BLOCKS);
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [gameMode, setGameMode] = useState<GameMode>(world.gameMode);
  const [waypoints, setWaypoints] = useState<Waypoint[]>(world.waypoints);
  const [paused, setPaused] = useState(false);
  const [locked, setLocked] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState<ChatMessage[]>([
    { id: 'c0', text: `Loaded ${world.name} (Seed ${world.seed}). Type /help for commands.`, kind: 'system' },
  ]);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2200);
  };

  useEffect(() => {
    setIsTouchDevice(
      window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0,
    );
  }, []);

  // Initialize Three.js engine once per world launch
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new VoxelEngine(el, world, settingsRef.current, {
      onTelemetry: (t) => setTelemetry(t),
      onPointerLockChange: (isLocked) => setLocked(isLocked),
      onEditsChanged: (edits, playerPos) => onSaveWorld(world.id, { edits, playerPos }),
      onBlockIconsReady: (icons) => setBlockIcons(icons),
      onContextLost: (lost) => setContextLost(lost),
    });
    engineRef.current = engine;
    engine.setActiveBlock(HOTBAR_BLOCKS[0]);
    if (minimapRef.current) {
      engine.setMinimapCanvas(minimapRef.current);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world.id]);

  // Keep engine synced with live settings changes
  useEffect(() => {
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  useEffect(() => {
    engineRef.current?.setMinimapCanvas(settings.mods.minimap ? minimapRef.current : null);
  }, [settings.mods.minimap]);

  useEffect(() => {
    engineRef.current?.setPaused(paused || showInventory || showChat);
  }, [paused, showInventory, showChat]);

  useEffect(() => {
    engineRef.current?.setWaypoints(waypoints);
  }, [waypoints]);

  // Keyboard shortcuts for hotbar, pause, chat, screenshot
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') {
        if (e.code === 'Escape') {
          setShowChat(false);
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyM') {
        e.preventDefault();
        if (showInventory) {
          setShowInventory(false);
        } else if (showChat) {
          setShowChat(false);
        } else {
          setPaused((prev) => !prev);
        }
        return;
      }

      if (e.code === 'KeyE') {
        e.preventDefault();
        setShowInventory((prev) => !prev);
        return;
      }

      if (e.code === 'KeyT' || e.code === 'Slash') {
        if (!paused && !showInventory) {
          e.preventDefault();
          setShowChat(true);
          setChatInput(e.code === 'Slash' ? '/' : '');
        }
        return;
      }

      if (e.code === 'KeyP' && !paused) {
        handleScreenshot();
        return;
      }

      if (e.code.startsWith('Digit')) {
        const num = Number(e.code.replace('Digit', ''));
        if (num >= 1 && num <= 9) {
          setSelectedSlot(num - 1);
          engineRef.current?.setActiveBlock(hotbar[num - 1]);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (paused || showInventory || showChat) return;
      setSelectedSlot((prev) => {
        const next = (prev + (e.deltaY > 0 ? 1 : -1) + 9) % 9;
        engineRef.current?.setActiveBlock(hotbar[next]);
        return next;
      });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheel);
    };
  }, [hotbar, paused, showInventory, showChat]);

  const handleSelectSlot = (idx: number) => {
    setSelectedSlot(idx);
    engineRef.current?.setActiveBlock(hotbar[idx]);
  };

  const handlePickInventoryBlock = (blockId: BlockId) => {
    setHotbar((prev) => {
      const next = [...prev];
      next[selectedSlot] = blockId;
      return next;
    });
    engineRef.current?.setActiveBlock(blockId);
    setShowInventory(false);
    showToast(`Equipped ${BLOCK_DEFS[blockId].name}`);
  };

  const handleAddWaypoint = (customName?: string) => {
    const pos = engineRef.current?.getPosition();
    if (!pos) return;
    const colors = ['#38BDF8', '#22C55E', '#F59E0B', '#F43F5E', '#A78BFA'];
    const wp: Waypoint = {
      id: `wp-${Date.now()}`,
      name: customName?.trim() || `Point ${waypoints.length + 1}`,
      x: Math.floor(pos.x),
      y: Math.floor(pos.y),
      z: Math.floor(pos.z),
      color: colors[waypoints.length % colors.length],
    };
    const next = [...waypoints, wp];
    setWaypoints(next);
    onSaveWorld(world.id, { waypoints: next });
    showToast(`Saved waypoint "${wp.name}"`);
  };

  const handleScreenshot = () => {
    const dataUrl = engineRef.current?.captureScreenshot();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `lunarcraft-${world.name.toLowerCase().replace(/\s+/g, '-')}.png`;
    a.click();
    showToast('Screenshot saved');
  };

  const appendChat = (text: string, kind: ChatMessage['kind'] = 'system') => {
    setChatLog((prev) => [...prev.slice(-18), { id: `m-${Date.now()}-${Math.random()}`, text, kind }]);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = chatInput.trim();
    if (!raw) return;
    setChatInput('');

    if (!raw.startsWith('/')) {
      appendChat(`<${settings.username}> ${raw}`, 'player');
      setShowChat(false);
      return;
    }

    const parts = raw.slice(1).split(/\s+/);
    const cmd = parts[0].toLowerCase();

    if (cmd === 'help') {
      appendChat('Commands: /time day|sunset|night · /gamemode creative|survival · /tp x y z · /wp add <name> · /seed · /clear');
    } else if (cmd === 'time') {
      const mode = parts[1];
      if (mode === 'day' || mode === 'sunset' || mode === 'night') {
        onUpdateSettings({ ...settings, timeMode: mode });
        engineRef.current?.setTimePreset(mode);
        appendChat(`Time set to ${mode}.`);
      } else {
        appendChat('Usage: /time day | sunset | night', 'error');
      }
    } else if (cmd === 'gamemode' || cmd === 'gm') {
      const m = parts[1] === 'creative' || parts[1] === 'c' ? 'creative' : parts[1] === 'survival' || parts[1] === 's' ? 'survival' : null;
      if (m) {
        setGameMode(m);
        engineRef.current?.setGameMode(m);
        onSaveWorld(world.id, { gameMode: m });
        appendChat(`Game mode changed to ${m}.`);
      } else {
        appendChat('Usage: /gamemode survival | creative', 'error');
      }
    } else if (cmd === 'tp') {
      const x = Number(parts[1]);
      const y = Number(parts[2]);
      const z = Number(parts[3]);
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
        engineRef.current?.teleportTo(x, y, z);
        appendChat(`Teleported to ${x}, ${y}, ${z}.`);
      } else {
        appendChat('Usage: /tp <x> <y> <z>', 'error');
      }
    } else if (cmd === 'wp' && parts[1] === 'add') {
      handleAddWaypoint(parts.slice(2).join(' '));
      appendChat('Waypoint saved at current coordinates.');
    } else if (cmd === 'seed') {
      appendChat(`World seed: ${world.seed}`);
    } else if (cmd === 'clear') {
      setChatLog([]);
    } else {
      appendChat(`Unknown command "/${cmd}". Type /help.`, 'error');
    }
    setShowChat(false);
  };

  // Virtual joystick touch handlers
  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    joyPointerRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoystick(e);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e);
  };

  const handleJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerRef.current !== e.pointerId) return;
    joyPointerRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    engineRef.current?.setTouchMove(0, 0);
  };

  const updateJoystick = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = joystickRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    engineRef.current?.setTouchMove(dx / maxR, dy / maxR);
  };

  // Touch-drag camera look pad (covers open viewport)
  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return; // Desktop uses PointerLock mousemove
    lookPointerRef.current = { id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!lookPointerRef.current || lookPointerRef.current.id !== e.pointerId) return;
    const dx = e.clientX - lookPointerRef.current.lastX;
    const dy = e.clientY - lookPointerRef.current.lastY;
    lookPointerRef.current.lastX = e.clientX;
    lookPointerRef.current.lastY = e.clientY;
    engineRef.current?.addTouchLook(dx, dy);
  };

  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerRef.current?.id === e.pointerId) {
      lookPointerRef.current = null;
    }
  };

  const toggleMod = (id: ModId) => {
    onUpdateSettings({
      ...settings,
      mods: { ...settings.mods, [id]: !settings.mods[id] },
    });
  };

  const showTouchControls =
    settings.mods.touchControls && (isTouchDevice || !settings.autoTouchDetect);

  const hudBgStyle = `rgba(9, 12, 18, ${settings.hudOpacity})`;

  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-[#090B10] no-select touch-none-game">
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full"
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
      />

      {contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#090B10]/95 p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-white/10 bg-[#10141C] p-6">
            <h2 className="font-display text-lg font-semibold text-white">Graphics Context Paused</h2>
            <p className="mt-2 text-sm text-slate-400">Your device suspended WebGL memory. Exit and relaunch the world to restore rendering.</p>
            <button
              type="button"
              onClick={onExit}
              className="mt-4 w-full rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-slate-950"
            >
              Return to Launcher
            </button>
          </div>
        </div>
      )}

      {/* 3D Projected Waypoints */}
      {settings.mods.waypoints && !paused && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {telemetry.projectedWaypoints
            .filter((wp) => wp.visible)
            .map((wp) => (
              <div
                key={wp.id}
                className="absolute -translate-x-1/2 -translate-y-full text-center"
                style={{ left: wp.x, top: wp.y }}
              >
                <div
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold font-mono text-white"
                  style={{ backgroundColor: 'rgba(9,12,18,0.72)', border: `1px solid ${wp.color}` }}
                >
                  <span>{wp.name}</span>
                  <span className="opacity-75">{wp.distance}m</span>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Center Custom Crosshair */}
      {!paused && !showInventory && !showChat && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {settings.mods.crosshair ? (
            settings.crosshairStyle === 'dot' ? (
              <span
                className="block rounded-full shadow"
                style={{
                  width: 5,
                  height: 5,
                  backgroundColor: settings.crosshairColor,
                }}
              />
            ) : settings.crosshairStyle === 'circle' ? (
              <span
                className="block rounded-full border-2"
                style={{
                  width: settings.crosshairSize + 6,
                  height: settings.crosshairSize + 6,
                  borderColor: settings.crosshairColor,
                }}
              />
            ) : (
              <svg
                width={settings.crosshairSize * 2 + 4}
                height={settings.crosshairSize * 2 + 4}
                viewBox="0 0 24 24"
                fill="none"
              >
                {settings.crosshairStyle === 'cross' && (
                  <line x1="12" y1="3" x2="12" y2="21" stroke={settings.crosshairColor} strokeWidth="2" />
                )}
                {settings.crosshairStyle === 'tshape' && (
                  <line x1="12" y1="12" x2="12" y2="21" stroke={settings.crosshairColor} strokeWidth="2" />
                )}
                <line x1="3" y1="12" x2="21" y2="12" stroke={settings.crosshairColor} strokeWidth="2" />
              </svg>
            )
          ) : (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <line x1="10" y1="3" x2="10" y2="17" stroke="white" strokeWidth="1.5" />
              <line x1="3" y1="10" x2="17" y2="10" stroke="white" strokeWidth="1.5" />
            </svg>
          )}
        </div>
      )}

      {/* Top-Left Lunar Client HUD Cluster */}
      <div className="pointer-events-none fixed left-3 top-3 safe-pt z-20 flex flex-col gap-1.5 font-mono text-[11px] sm:text-xs text-slate-100">
        {(settings.mods.fps || settings.mods.cps) && (
          <div className="flex items-center gap-1.5">
            {settings.mods.fps && (
              <div
                className="rounded-lg px-2.5 py-1 border border-white/10"
                style={{ backgroundColor: hudBgStyle }}
              >
                <span className="text-sky-300 font-semibold">{telemetry.fps}</span>{' '}
                <span className="text-slate-400">FPS</span>
              </div>
            )}
            {settings.mods.cps && (
              <div
                className="rounded-lg px-2.5 py-1 border border-white/10"
                style={{ backgroundColor: hudBgStyle }}
              >
                <span className="text-emerald-300 font-semibold">{telemetry.lmbCps}</span>
                <span className="text-slate-500"> | </span>
                <span className="text-sky-300 font-semibold">{telemetry.rmbCps}</span>{' '}
                <span className="text-slate-400">CPS</span>
              </div>
            )}
          </div>
        )}

        {settings.mods.coordinates && (
          <div
            className="w-fit rounded-lg px-2.5 py-1 border border-white/10"
            style={{ backgroundColor: hudBgStyle }}
          >
            <span className="text-slate-400">XYZ </span>
            <span className="text-white font-medium">
              {telemetry.x} {telemetry.y} {telemetry.z}
            </span>
            <span className="text-slate-500"> · </span>
            <span className="text-sky-300 font-semibold">{telemetry.direction}</span>
          </div>
        )}

        {settings.mods.reach && (
          <div
            className="w-fit rounded-lg px-2.5 py-1 border border-white/10"
            style={{ backgroundColor: hudBgStyle }}
          >
            <span className="text-slate-400">Reach </span>
            <span className="text-white font-medium">
              {telemetry.reach !== null ? `${telemetry.reach.toFixed(2)}m` : '—'}
            </span>
            {telemetry.targetBlock && (
              <>
                <span className="text-slate-500"> · </span>
                <span className="text-slate-300 font-sans">{telemetry.targetBlock}</span>
              </>
            )}
          </div>
        )}

        {settings.mods.toggleSprint && (telemetry.sprinting || telemetry.flying) && (
          <div
            className="w-fit rounded-lg px-2.5 py-1 border border-white/10 text-[10px] font-sans font-semibold text-emerald-300"
            style={{ backgroundColor: hudBgStyle }}
          >
            {telemetry.flying ? 'Flying (Creative)' : 'Sprinting (Toggled)'}
          </div>
        )}

        {settings.mods.keystrokes && (
          <div className="mt-1 grid grid-cols-3 gap-1 w-[114px] text-center font-sans text-[11px] font-semibold">
            <div />
            <div
              className="rounded-md py-1.5 border border-white/10"
              style={{ backgroundColor: telemetry.keys.w ? 'rgba(56,189,248,0.8)' : hudBgStyle }}
            >
              W
            </div>
            <div />
            <div
              className="rounded-md py-1.5 border border-white/10"
              style={{ backgroundColor: telemetry.keys.a ? 'rgba(56,189,248,0.8)' : hudBgStyle }}
            >
              A
            </div>
            <div
              className="rounded-md py-1.5 border border-white/10"
              style={{ backgroundColor: telemetry.keys.s ? 'rgba(56,189,248,0.8)' : hudBgStyle }}
            >
              S
            </div>
            <div
              className="rounded-md py-1.5 border border-white/10"
              style={{ backgroundColor: telemetry.keys.d ? 'rgba(56,189,248,0.8)' : hudBgStyle }}
            >
              D
            </div>
            <div
              className="col-span-3 rounded-md py-1 border border-white/10 text-[10px]"
              style={{ backgroundColor: telemetry.keys.space ? 'rgba(56,189,248,0.8)' : hudBgStyle }}
            >
              SPACE
            </div>
          </div>
        )}
      </div>

      {/* Top-Right Minimap + Utility Actions */}
      <div className="fixed right-3 top-3 safe-pt z-20 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => engineRef.current?.togglePerspective()}
            aria-label="Switch Camera View"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-slate-100 active:scale-95"
            style={{ backgroundColor: hudBgStyle }}
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleAddWaypoint()}
            aria-label="Add Waypoint"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-slate-100 active:scale-95"
            style={{ backgroundColor: hudBgStyle }}
          >
            <MapPin className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowChat(true)}
            aria-label="Open Chat and Commands"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-slate-100 active:scale-95"
            style={{ backgroundColor: hudBgStyle }}
          >
            <MessageSquare className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleScreenshot}
            aria-label="Take Screenshot"
            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-slate-100 active:scale-95"
            style={{ backgroundColor: hudBgStyle }}
          >
            <Camera className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setPaused(true)}
            aria-label="Open Mod Menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-white active:scale-95"
            style={{ backgroundColor: hudBgStyle }}
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>

        {settings.mods.minimap && (
          <div
            className="overflow-hidden rounded-xl border border-white/15 shadow-lg"
            style={{ backgroundColor: hudBgStyle }}
          >
            <canvas ref={minimapRef} width={88} height={88} className="block h-[76px] w-[76px] sm:h-[88px] sm:w-[88px]" />
            <div className="px-2 py-0.5 text-center font-mono text-[10px] text-slate-300 border-t border-white/10">
              {telemetry.timeLabel}
            </div>
          </div>
        )}
      </div>

      {/* Desktop Click-to-Lock Hint (only shown when unlocked on non-touch devices) */}
      {!showTouchControls && !locked && !paused && !showInventory && !showChat && (
        <div className="pointer-events-none fixed left-1/2 top-5 -translate-x-1/2 z-20 rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-slate-200"
             style={{ backgroundColor: 'rgba(9, 12, 18, 0.82)' }}>
          Click screen to play · WASD Move · Left Break · Right Place · C Zoom · F5 View · M Mods
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-16 -translate-x-1/2 z-30 rounded-xl border border-sky-400/35 bg-[#0F172A] px-4 py-2 text-xs font-semibold text-sky-200 shadow-lg">
          {toast}
        </div>
      )}

      {/* Mobile Touch Controls */}
      {showTouchControls && !paused && !showInventory && !showChat && (
        <>
          {/* Virtual Thumb Joystick (Bottom-Left) */}
          <div
            ref={joystickRef}
            onPointerDown={handleJoyStart}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyEnd}
            onPointerCancel={handleJoyEnd}
            className="fixed bottom-20 left-4 z-20 flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full border border-white/20"
            style={{ backgroundColor: `rgba(9,12,18,${settings.touchOpacity * 0.65})` }}
          >
            <div
              className="h-12 w-12 rounded-full border border-sky-300/60 bg-white/25 transition-transform duration-75"
              style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            />
          </div>

          {/* Right Thumb Action Cluster */}
          <div className="fixed bottom-20 right-4 z-20 flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              {settings.mods.zoom && (
                <button
                  type="button"
                  onPointerDown={() => engineRef.current?.setZooming(true)}
                  onPointerUp={() => engineRef.current?.setZooming(false)}
                  onPointerLeave={() => engineRef.current?.setZooming(false)}
                  className="flex h-11 px-3 items-center justify-center rounded-xl border border-white/20 text-xs font-semibold text-white active:bg-sky-500/40"
                  style={{ backgroundColor: `rgba(9,12,18,${settings.touchOpacity * 0.8})` }}
                >
                  Zoom
                </button>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.toggleTouchSprint()}
                className={`flex h-11 px-3 items-center justify-center rounded-xl border text-xs font-semibold ${
                  telemetry.sprinting
                    ? 'border-emerald-400/60 bg-emerald-500/30 text-emerald-200'
                    : 'border-white/20 text-white'
                }`}
                style={{
                  backgroundColor: telemetry.sprinting
                    ? undefined
                    : `rgba(9,12,18,${settings.touchOpacity * 0.8})`,
                }}
              >
                Sprint
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => engineRef.current?.triggerBreak()}
                className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl border border-white/25 text-white active:scale-95 active:bg-red-500/35"
                style={{ backgroundColor: `rgba(9,12,18,${settings.touchOpacity * 0.82})` }}
              >
                <Pickaxe className="h-5 w-5" />
                <span className="text-[10px] font-medium mt-0.5">Break</span>
              </button>

              <button
                type="button"
                onPointerDown={() => engineRef.current?.triggerPlace()}
                className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl border border-sky-400/40 text-sky-200 active:scale-95 active:bg-sky-500/35"
                style={{ backgroundColor: `rgba(9,12,18,${settings.touchOpacity * 0.82})` }}
              >
                <Square className="h-5 w-5" />
                <span className="text-[10px] font-medium mt-0.5">Place</span>
              </button>

              <button
                type="button"
                onPointerDown={() => engineRef.current?.setTouchJump(true)}
                onPointerUp={() => engineRef.current?.setTouchJump(false)}
                onPointerLeave={() => engineRef.current?.setTouchJump(false)}
                className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl border border-white/25 text-white active:scale-95 active:bg-emerald-500/35"
                style={{ backgroundColor: `rgba(9,12,18,${settings.touchOpacity * 0.82})` }}
              >
                <ChevronUp className="h-5 w-5" />
                <span className="text-[10px] font-medium">Jump</span>
              </button>
            </div>

            {gameMode === 'creative' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleFly()}
                  className={`flex h-10 px-3 items-center justify-center rounded-xl border text-[11px] font-semibold ${
                    telemetry.flying
                      ? 'border-sky-400/60 bg-sky-500/30 text-sky-100'
                      : 'border-white/20 text-slate-200'
                  }`}
                  style={{
                    backgroundColor: telemetry.flying
                      ? undefined
                      : `rgba(9,12,18,${settings.touchOpacity * 0.8})`,
                  }}
                >
                  {telemetry.flying ? 'Flying On' : 'Fly'}
                </button>
                {telemetry.flying && (
                  <button
                    type="button"
                    onPointerDown={() => engineRef.current?.setTouchDown(true)}
                    onPointerUp={() => engineRef.current?.setTouchDown(false)}
                    onPointerLeave={() => engineRef.current?.setTouchDown(false)}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 text-white"
                    style={{ backgroundColor: `rgba(9,12,18,${settings.touchOpacity * 0.8})` }}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Bottom Hotbar & Survival Bars */}
      <div className="fixed bottom-2 safe-pb left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[96vw]">
        {gameMode === 'survival' && (
          <div className="flex items-center justify-between w-full px-1 text-[10px] font-mono">
            <div className="flex items-center gap-0.5 text-red-400" aria-label="Health">
              {Array.from({ length: 10 }).map((_, i) => (
                <span key={i} className="inline-block h-2 w-2 rounded-[2px] bg-red-500" />
              ))}
            </div>
            <div className="flex items-center gap-0.5 text-amber-400" aria-label="Hunger">
              {Array.from({ length: 10 }).map((_, i) => (
                <span key={i} className="inline-block h-2 w-2 rounded-[2px] bg-amber-400" />
              ))}
            </div>
          </div>
        )}

        <div
          className="flex items-center gap-1 rounded-2xl border border-white/15 p-1.5 shadow-2xl overflow-x-auto max-w-[96vw]"
          style={{ backgroundColor: hudBgStyle }}
        >
          {hotbar.map((id, idx) => {
            const active = idx === selectedSlot;
            const icon = blockIcons[id];
            return (
              <button
                key={`${idx}-${id}`}
                type="button"
                onClick={() => handleSelectSlot(idx)}
                aria-label={`Slot ${idx + 1}: ${BLOCK_DEFS[id].name}`}
                className={`relative flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                  active
                    ? 'border-sky-300 bg-white/18 scale-105'
                    : 'border-white/8 bg-white/5 hover:bg-white/10'
                }`}
              >
                {icon ? (
                  <img src={icon} alt={BLOCK_DEFS[id].name} className="h-8 w-8 object-contain" />
                ) : (
                  <span
                    className="h-6 w-6 rounded-sm"
                    style={{ backgroundColor: BLOCK_DEFS[id].accentColor }}
                  />
                )}
                <span className="pointer-events-none absolute left-1 top-0.5 font-mono text-[9px] text-white/60">
                  {idx + 1}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowInventory(true)}
            aria-label="Open Block Palette"
            className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-white/12 hover:text-white"
          >
            <Grid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Block Palette / Inventory Sheet */}
      {showInventory && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/12 bg-[#10141C] p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Block Palette</h2>
                <p className="text-xs text-slate-400">
                  Tap a block to place it in hotbar slot {selectedSlot + 1}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInventory(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-[60vh] overflow-y-auto">
              {ALL_PLACEABLE_BLOCKS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handlePickInventoryBlock(id)}
                  className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-[#090B10] p-2.5 hover:border-sky-400 transition"
                >
                  {blockIcons[id] ? (
                    <img src={blockIcons[id]} alt={BLOCK_DEFS[id].name} className="h-10 w-10" />
                  ) : (
                    <span
                      className="h-8 w-8 rounded"
                      style={{ backgroundColor: BLOCK_DEFS[id].accentColor }}
                    />
                  )}
                  <span className="text-[10px] text-slate-300 text-center leading-tight truncate w-full">
                    {BLOCK_DEFS[id].name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Chat & Commands Drawer */}
      {showChat && (
        <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/12 bg-[#10141C] p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">Chat &amp; Commands</h2>
              <button
                type="button"
                onClick={() => setShowChat(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1 rounded-xl bg-[#090B10] p-3 text-xs font-mono">
              {chatLog.map((m) => (
                <div
                  key={m.id}
                  className={
                    m.kind === 'error'
                      ? 'text-red-400'
                      : m.kind === 'player'
                        ? 'text-white'
                        : 'text-sky-300'
                  }
                >
                  {m.text}
                </div>
              ))}
            </div>
            <form onSubmit={handleChatSubmit} className="flex gap-2">
              <input
                type="text"
                autoFocus
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="/time day, /gamemode creative, /help"
                className="flex-1 rounded-xl border border-white/12 bg-[#090B10] px-3 py-2.5 text-sm font-mono text-white outline-none focus:border-sky-400 min-h-[44px]"
              />
              <button
                type="submit"
                aria-label="Send"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500 text-slate-950 hover:bg-sky-400"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {['/time day', '/time sunset', '/time night', '/gamemode creative', '/gamemode survival'].map(
                (cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => setChatInput(cmd)}
                    className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-mono text-slate-300 hover:bg-white/10"
                  >
                    {cmd}
                  </button>
                ),
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pause & Live Lunar Mod Menu */}
      {paused && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-white/12 bg-[#10141C] p-5 sm:p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{world.name}</h2>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  <span className="capitalize font-sans">{gameMode}</span> · Seed {world.seed} · {telemetry.x}, {telemetry.y}, {telemetry.z}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaused(false)}
                aria-label="Resume game"
                className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 min-h-[46px]"
              >
                Resume Game
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextMode: GameMode = gameMode === 'creative' ? 'survival' : 'creative';
                  setGameMode(nextMode);
                  engineRef.current?.setGameMode(nextMode);
                  onSaveWorld(world.id, { gameMode: nextMode });
                }}
                className="rounded-xl border border-white/12 bg-white/5 py-3 text-sm font-semibold text-white hover:bg-white/10 min-h-[46px]"
              >
                Mode: {gameMode === 'creative' ? 'Creative' : 'Survival'}
              </button>
              <button
                type="button"
                onClick={onExit}
                className="rounded-xl border border-red-400/25 bg-red-500/10 py-3 text-sm font-semibold text-red-200 hover:bg-red-500/20 min-h-[46px]"
              >
                Save &amp; Exit
              </button>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-slate-200 mb-2.5">
                Quick Client Mods
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {MOD_DEFINITIONS.map((m) => {
                  const on = settings.mods[m.id];
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMod(m.id)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition min-h-[42px] ${
                        on
                          ? 'border-sky-400/50 bg-sky-500/15 text-sky-100'
                          : 'border-white/10 bg-[#090B10] text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="truncate">{m.name}</span>
                      <span className={`text-[10px] font-mono ${on ? 'text-sky-300' : 'text-slate-600'}`}>
                        {on ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/8 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 mr-1">Sky:</span>
                {(['day', 'sunset', 'night', 'cycle'] as const).map((tm) => (
                  <button
                    key={tm}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ ...settings, timeMode: tm });
                      if (tm !== 'cycle') engineRef.current?.setTimePreset(tm);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 capitalize border ${
                      settings.timeMode === tm
                        ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    {tm}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => handleAddWaypoint()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-slate-200 hover:bg-white/10"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Pin Waypoint</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
