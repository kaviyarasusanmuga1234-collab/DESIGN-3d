import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import http from 'http';
import path from 'path';
import dns from 'node:dns/promises';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  Behavior,
  FunctionResponseScheduling,
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';
import {
  buildArPreviewUrl,
  resolveArBaseUrl,
  type ArSyncSessionPayload,
} from './src/utils/arSyncLogic.ts';
import { extractLiveErrorMessage } from './src/utils/voiceAudioLogic.ts';
import {
  formatGeminiApiError,
  isGeminiQuotaError,
  isTransientGeminiError,
} from './src/utils/geminiQuotaLogic.ts';
import { normalizeVoiceCommandResponse } from './src/utils/voiceActionLogic.ts';
import {
  isAllowedOpenSource3DUrl,
  resolveSmartObjectAction,
  searchOpenSource3DModels,
} from './src/utils/unifiedStudioLogic.ts';
import { ONLINE_REAL_ECE_CATALOG } from './src/utils/customComponentLibrary.ts';
import { isBlockedInternalHostname } from './src/utils/mcpManagerLogic.ts';
import { snapPartsToConnectedAssembly } from './src/utils/edgeContour3d.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function createGeminiClient(apiVersion?: 'v1beta'): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING, description: 'Concise engineering name of the 3D object' },
    category: { type: Type.STRING, description: 'Short engineering category' },
    summary: { type: Type.STRING, description: 'Short 1-sentence technical summary' },
    wearAnchor: {
      type: Type.STRING,
      description: 'One of: hand, chest, forearm, head, workbench',
    },
    defaultScale: { type: Type.NUMBER, description: 'Scale multiplier between 0.7 and 1.3' },
    parts: {
      type: Type.ARRAY,
      description:
        '16 to 22 modular 3D parts representing authentic real-life components AND 4 to 6 precision fasteners (bolt, nut, screw).',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          category: { type: Type.STRING },
          specs: { type: Type.STRING, description: 'Authentic real-world spec (e.g. MediaTek Dimensity 6080 6nm SoC, M14x1.5 Lug Bolt)' },
          shape: {
            type: Type.STRING,
            description:
              'One of: box, roundedPlate, cylinder, torus, sphere, cone, capsule, ring, bevelHex, phoneFrame, cameraArray, circuitBoard, batteryPack, copperCoil, turbineFan, faceplate, helmetCrown, gauntletShell, pipe, carChassis, wheel, engineBlock, bolt, nut, screw, gear, brakeDisc, spoiler, headlight, tvPanel, displayScreen, icChip, tactileButton, usbPort, heatsink, speakerModule, suspensionStrut, windowGlass, doorPanel, doorFrame, doorHinge, doorHandle, fanBlade, wallPanel, roofSlope',
          },
          position: {
            type: Type.ARRAY,
            items: { type: Type.NUMBER },
            description: '[x, y, z] assembled position within [-2.4, 2.4]',
          },
          rotation: {
            type: Type.ARRAY,
            items: { type: Type.NUMBER },
            description: '[rx, ry, rz] Euler radians',
          },
          scale: {
            type: Type.ARRAY,
            items: { type: Type.NUMBER },
            description: '[sx, sy, sz] dimensions (0.06..3.6; 0.12..0.22 for bolts/nuts/screws)',
          },
          explodeOffset: {
            type: Type.ARRAY,
            items: { type: Type.NUMBER },
            description: '[dx, dy, dz] outward separation vector (magnitude ~0.9 to 2.8)',
          },
          color: { type: Type.STRING, description: 'Hex color like #94a3b8' },
          metalness: { type: Type.NUMBER, description: '0 to 1' },
          roughness: { type: Type.NUMBER, description: '0.08 to 0.9' },
          emissive: { type: Type.STRING, description: 'Hex emissive color or #000000' },
          emissiveIntensity: { type: Type.NUMBER, description: '0 to 1.5' },
          opacity: { type: Type.NUMBER, description: '0.25 to 1.0' },
          textureType: {
            type: Type.STRING,
            description: 'One of: none, brushedMetal, oledScreen, tvScreen, pcb, carbon',
          },
          actionBehavior: {
            type: Type.STRING,
            description: 'One of: none, spinY, spinZ, pulseGlow, hingeOpen, floatPulse, recoil',
          },
        },
        required: [
          'id',
          'name',
          'category',
          'specs',
          'shape',
          'position',
          'rotation',
          'scale',
          'explodeOffset',
          'color',
          'metalness',
          'roughness',
        ],
      },
    },
  },
  required: ['name', 'category', 'summary', 'wearAnchor', 'parts'],
};

const REDESIGN_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    color: { type: Type.STRING, description: 'Updated hex color code' },
    finish: {
      type: Type.STRING,
      description:
        'One of: titanium, starkGold, crimsonAlloy, matteCarbon, opticalGlass, copperCoil, pcbEmerald, obsidianGlass, holoCyan',
    },
    metalness: { type: Type.NUMBER },
    roughness: { type: Type.NUMBER },
    scaleMultiplier: {
      type: Type.ARRAY,
      items: { type: Type.NUMBER },
      description: '[mx, my, mz] multiplier between 0.5 and 1.8',
    },
    emissive: { type: Type.STRING },
    emissiveIntensity: { type: Type.NUMBER },
    shape: {
      type: Type.STRING,
      description:
        'Optional shape change from: box, roundedPlate, cylinder, torus, sphere, cone, capsule, ring, bevelHex, phoneFrame, cameraArray, circuitBoard, batteryPack, copperCoil, turbineFan, faceplate, helmetCrown, gauntletShell, pipe, carChassis, wheel, engineBlock, bolt, nut, screw, gear, brakeDisc, spoiler, headlight, tvPanel, displayScreen, icChip, tactileButton, usbPort, heatsink, speakerModule, suspensionStrut, windowGlass, doorPanel, doorFrame, doorHinge, doorHandle, fanBlade, wallPanel, roofSlope',
    },
    notes: { type: Type.STRING, description: 'Short engineering redesign note in English' },
    summaryTamil: { type: Type.STRING, description: 'Short redesign confirmation in natural Tamil' },
  },
  required: ['color', 'finish', 'metalness', 'roughness', 'scaleMultiplier', 'notes', 'summaryTamil'],
};

const LIVE_TOOLS: FunctionDeclaration[] = [
  {
    name: 'createObject',
    description:
      'ALWAYS call this immediately whenever the user asks (in Tamil or English) to create, build, generate, or show ANY 3D object, vehicle, car (such as an Audi car), machine, gadget, or image/model with exact internal parts down to nuts, bolts, and screws.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        prompt: {
          type: Type.STRING,
          description:
            'Detailed English engineering description of the requested object including specific assemblies and fasteners (e.g., "Audi R8 sports car with chassis, V10 engine block, 4 wheels, brake discs, headlights, rear spoiler, exhaust pipes, lug bolts, lock nuts, and Torx screws")',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'switchPresetObject',
    description:
      'Switches immediately to one of the pre-engineered ultra-detailed lab models: smartphone, arc-reactor, gauntlet, helmet, or turbine.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        presetId: {
          type: Type.STRING,
          description: 'One of: smartphone, arc-reactor, gauntlet, helmet, turbine',
        },
      },
      required: ['presetId'],
    },
  },
  {
    name: 'setExplodeLevel',
    description:
      'Separates or reassembles all parts of the current 3D object. Use 1.0 for full exploded teardown, 0.5 for half separated, 0.0 for fully assembled.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        level: {
          type: Type.NUMBER,
          description: 'Explode ratio between 0.0 and 1.0',
        },
      },
      required: ['level'],
    },
  },
  {
    name: 'selectOrRemovePart',
    description:
      'Selects, removes/detaches, or re-attaches a specific internal part of the current 3D object (such as battery, camera, display, motherboard, core, faceplate).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        partQuery: {
          type: Type.STRING,
          description: 'Name of the part in English or Tamil (e.g. battery, camera, screen, பேட்டரி, கேமரா)',
        },
        remove: {
          type: Type.BOOLEAN,
          description: 'True to pull/remove the part out for inspection, false to re-attach it',
        },
      },
      required: ['partQuery', 'remove'],
    },
  },
  {
    name: 'redesignPart',
    description:
      'Redesigns a specific part of the current 3D object according to the user instructions (e.g. gold finish, bigger size, transparent glass, glowing cyan).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        partQuery: {
          type: Type.STRING,
          description: 'Name of the part to redesign (or "selected" for the currently selected part)',
        },
        instructions: {
          type: Type.STRING,
          description: 'Redesign instructions in Tamil or English',
        },
      },
      required: ['partQuery', 'instructions'],
    },
  },
  {
    name: 'triggerAction',
    description:
      'Runs an interactive animation or action on the current 3D object: activate (power up / open faceplate / spin turbine / fire repulsor), scan (holographic diagnostic scan), assembly (explode & reassemble), or idle.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: 'One of: idle, activate, scan, assembly',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'toggleWearMode',
    description: 'Turns Iron Man HUD Wear / Try-On AR mode on or off.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        enabled: { type: Type.BOOLEAN },
      },
      required: ['enabled'],
    },
  },
  {
    name: 'setRenderMode',
    description: 'Switches the 3D model display between realistic PBR materials and Iron Man translucent hologram wireframe mode.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        mode: {
          type: Type.STRING,
          description: 'Either realistic or hologram',
        },
      },
      required: ['mode'],
    },
  },
  {
    name: 'runSimulation',
    description:
      'Runs an interactive real-time 3D engineering simulation: city_drive (driving on a city highway with live speed & wheel spin), airflow (CFD aerodynamic wind tunnel streamlines, drag & downforce), damage_test (high-speed thermal & structural damage/fracture test), chip_test (electronic chip, power rail & circuit signal pulse test), or none (stop simulation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        mode: {
          type: Type.STRING,
          description: 'One of: none, city_drive, airflow, damage_test, chip_test',
        },
        speedKmh: {
          type: Type.NUMBER,
          description: 'Optional speed in km/h (0 to 360). Use 280-340 for high-speed damage tests.',
        },
      },
      required: ['mode'],
    },
  },
  {
    name: 'addComponentToModel',
    description:
      'Instantly creates ANY requested 3D object or component and joins/attaches it onto a host model (e.g., adding a display screen to a car, solar panel to a house, headlights, radar sensor, wheels, engine, battery, fan, spoiler, button, USB port, or any custom object name). If a host model like car, house, fan, door, or smartphone is specified, it switches to or builds that host automatically before joining.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        componentType: {
          type: Type.STRING,
          description:
            'Component or object name/type: display-screen, tv-panel, headlight, wheel, engine, battery, turbine-fan, exhaust-pipe, radar-sensor, solar-panel, window-glass, door-handle, arc-core, tactile-button, usb-port, ic-chip, camera-lens, heatsink, speaker, screw, bolt, spoiler, gear, or ANY custom object name',
        },
        hostObjectQuery: {
          type: Type.STRING,
          description:
            'Optional host model to join onto (e.g., car, fan, door, house, smartphone, helmet, turbine, gauntlet, arc-reactor)',
        },
        targetPartQuery: {
          type: Type.STRING,
          description: 'Optional specific part to attach near (e.g., dashboard, roof, frame, chassis, front, rear, selected)',
        },
        label: {
          type: Type.STRING,
          description: 'Optional custom label for the newly created and joined component',
        },
      },
      required: ['componentType'],
    },
  },
  {
    name: 'toggleThermalAnalysis',
    description:
      'Turns the glowing FLIR Thermal Analysis heat-dissipation shader overlay ON or OFF during High-Speed simulation mode, visualizing hot spots and heat dissipation across complex parts.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        enabled: {
          type: Type.BOOLEAN,
          description: 'True to enable High-Speed Thermal Analysis shader overlay, false to disable it',
        },
        speedKmh: {
          type: Type.NUMBER,
          description: 'Optional High-Speed velocity in km/h (e.g. 280 to 360)',
        },
      },
      required: ['enabled'],
    },
  },
  {
    name: 'voiceEditPart',
    description:
      'Performs an instant CAD voice edit on the selected part, a named part, or all parts: change material finish, hex color, scale percentage, X/Y/Z offset, Y rotation, or clone/mirror/delete/reset.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        partQuery: {
          type: Type.STRING,
          description: 'Target part name, "selected" for active selection, or "all" for every part',
        },
        operation: {
          type: Type.STRING,
          description: 'One of: material, scale, transform, clone, mirror, delete, reset',
        },
        finish: {
          type: Type.STRING,
          description: 'Optional finish: titanium, starkGold, crimsonAlloy, matteCarbon, opticalGlass, copperCoil, pcbEmerald, obsidianGlass, holoCyan',
        },
        color: {
          type: Type.STRING,
          description: 'Optional color name or hex code like #d97706',
        },
        scalePercent: {
          type: Type.NUMBER,
          description: 'Optional scale percentage between 55 and 165',
        },
        offsetX: { type: Type.NUMBER, description: 'Optional X position nudge (-2 to 2)' },
        offsetY: { type: Type.NUMBER, description: 'Optional Y position nudge (-2 to 2)' },
        offsetZ: { type: Type.NUMBER, description: 'Optional Z position nudge (-2 to 2)' },
        rotateYDeg: { type: Type.NUMBER, description: 'Optional Y-axis rotation delta in degrees (-180 to 180)' },
      },
      required: ['operation'],
    },
  },
  {
    name: 'voiceLabAction',
    description:
      'Executes an instant lab voice action such as starting/stopping gravity collision physics, pulsing an impact test, toggling FEA stress heat-map, toggling Unirig auto-skeleton, running Dreamloom auto-fix, capturing a snapshot, or resetting camera/model.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description:
            'One of: start_gravity, stop_gravity, pulse_impact, reset_impacts, toggle_stress_heatmap, toggle_rig_skeleton, auto_fix_render, capture_view, reset_camera, reset_all',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'buildAndAssembleObject',
    description:
      'Builds an object PART-BY-PART using automated Blender tools (creating tires, windows, doors, blades, walls, roof, hinges, handles individually) and animates snapping all parts together into the completed 3D assembly. Use for car, fan, door, or house requests.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        kind: {
          type: Type.STRING,
          description: 'One of: car, fan, door, house',
        },
        autoAnimate: {
          type: Type.BOOLEAN,
          description: 'True to automatically attach signature animation after assembling (e.g., spin fan blades, roll tires, swing door)',
        },
      },
      required: ['kind'],
    },
  },
  {
    name: 'runBlenderTool',
    description:
      'Automatically executes a Blender Studio modeling tool on the active 3D model or selected part: extrude, bevel, subdivide, array, mirror, scale, rotate, move, wireframe, shade_smooth, separate, join_snap, armature, or animate.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        tool: {
          type: Type.STRING,
          description:
            'One of: extrude, bevel, subdivide, array, mirror, scale, rotate, move, wireframe, shade_smooth, separate, join_snap, armature, animate',
        },
        partQuery: {
          type: Type.STRING,
          description: 'Optional part name, "selected", or "all"',
        },
        arrayCount: {
          type: Type.NUMBER,
          description: 'Optional copy count (1 to 4) for array modifier',
        },
      },
      required: ['tool'],
    },
  },
  {
    name: 'addPartAnimation',
    description:
      'Attaches a custom voice-requested animation to specific parts of the 3D model (e.g., spin fan blades fast, swing door open and close on hinges, roll car tires, slide windows, bounce, oscillate, orbit, pulseGlow, or stop/clear animations).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        instruction: {
          type: Type.STRING,
          description: 'Natural description of the requested animation in Tamil or English',
        },
        partQuery: {
          type: Type.STRING,
          description: 'Target parts such as blade, tire, wheel, door, window, roof, selected, or all',
        },
        animationType: {
          type: Type.STRING,
          description:
            'One of: spinY, spinZ, spinX, wheelRoll, hingeOpen, slideX, slideY, bounce, oscillate, orbit, pulseGlow, none',
        },
        speed: {
          type: Type.NUMBER,
          description: 'Animation speed multiplier between 0.3 and 3.5 (e.g., 2.2 for fast)',
        },
      },
      required: ['instruction'],
    },
  },
  {
    name: 'handDrawAction',
    description:
      'Controls the Hand Draw 3D Studio (3D XYZ axes, drawing 3D lines and Blender shapes like box, square, sphere, cylinder, cone, pyramid, torus, capsule, hexPrism, recoloring/adjusting drawn shapes, matching & merging two drawn objects, deleting drawn objects, and saving models locally).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description:
            'One of: open_studio, close_studio, add_shape, add_line3d, color_selected, adjust_selected, snap_match, merge_objects, delete_selected, clear_all, toggle_axis_snap, save_local',
        },
        shape: {
          type: Type.STRING,
          description:
            'Optional 3D shape: line3d, box, square, sphere, cylinder, cone, pyramid, torus, capsule, hexPrism',
        },
        color: {
          type: Type.STRING,
          description: 'Optional hex color like #38bdf8, #f59e0b, #ef4444, #10b981',
        },
        scaleFactor: {
          type: Type.NUMBER,
          description: 'Optional scale multiplier (e.g. 1.25 for bigger, 0.8 for smaller)',
        },
        enabled: {
          type: Type.BOOLEAN,
          description: 'Optional boolean for toggle_axis_snap (true = ON, false = OFF)',
        },
        offsetX: { type: Type.NUMBER, description: 'Optional X position adjustment' },
        offsetY: { type: Type.NUMBER, description: 'Optional Y position adjustment' },
        rotateY: { type: Type.NUMBER, description: 'Optional Y rotation radians' },
        enableHandCamera: { type: Type.BOOLEAN, description: 'True to also activate hand tracking camera' },
        includeLabModel: { type: Type.BOOLEAN, description: 'True when saving all models locally' },
        saveName: { type: Type.STRING, description: 'Optional name for the locally saved model' },
      },
      required: ['action'],
    },
  },
];

const VOICE_COMMAND_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    confirmation: {
      type: Type.STRING,
      description: 'Short 1-sentence confirmation in the user language (Tamil or English)',
    },
    commands: {
      type: Type.ARRAY,
      description: '1 to 3 executable Stark HoloLab tool commands',
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description:
              'Tool name: handDrawAction, buildAndAssembleObject, runBlenderTool, addPartAnimation, toggleThermalAnalysis, voiceEditPart, voiceLabAction, runSimulation, setExplodeLevel, selectOrRemovePart, triggerAction, setRenderMode, toggleWearMode, addComponentToModel, switchPresetObject, redesignPart, createObject',
          },
          argsJson: {
            type: Type.STRING,
            description: 'Compact JSON object string of arguments for this tool call',
          },
        },
        required: ['name', 'argsJson'],
      },
    },
  },
  required: ['confirmation', 'commands'],
};

async function bootstrap() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '28mb' }));

  // Ephemeral in-memory store for Sync to AR mobile WebXR sessions (2h TTL, max 64)
  const AR_SESSION_TTL_MS = 2 * 60 * 60 * 1000;
  const arSessions = new Map<
    string,
    { payload: ArSyncSessionPayload; createdAt: number }
  >();

  const pruneArSessions = () => {
    const now = Date.now();
    for (const [id, entry] of arSessions.entries()) {
      if (now - entry.createdAt > AR_SESSION_TTL_MS) {
        arSessions.delete(id);
      }
    }
    while (arSessions.size > 64) {
      const oldestKey = arSessions.keys().next().value;
      if (!oldestKey) break;
      arSessions.delete(oldestKey);
    }
  };

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'stark-hololab' });
  });

  // Sync to AR: store selected holographic model state & return mobile WebXR URL
  app.post('/api/ar-sessions', (req, res) => {
    const payload = req.body as Partial<ArSyncSessionPayload> | undefined;
    if (!payload?.model || !Array.isArray(payload.model.parts) || payload.model.parts.length === 0) {
      res.status(400).json({ error: 'Valid 3D holographic model payload is required.' });
      return;
    }

    pruneArSessions();
    const sessionId = `ar-${crypto.randomBytes(4).toString('hex')}`;
    const stored: ArSyncSessionPayload = {
      model: payload.model,
      partOverrides: payload.partOverrides ?? {},
      explodeLevel: typeof payload.explodeLevel === 'number' ? payload.explodeLevel : 0,
      renderMode: payload.renderMode === 'hologram' ? 'hologram' : 'realistic',
      selectedPartId: typeof payload.selectedPartId === 'string' ? payload.selectedPartId : null,
      partName: typeof payload.partName === 'string' ? payload.partName : undefined,
    };

    const createdAt = Date.now();
    arSessions.set(sessionId, { payload: stored, createdAt });

    const reqOrigin = `${req.protocol}://${req.get('host')}`;
    const baseUrl = resolveArBaseUrl(process.env.APP_URL, reqOrigin);
    const arUrl = buildArPreviewUrl(baseUrl, {
      sessionId,
      modelId: stored.model.id,
      explodeLevel: stored.explodeLevel,
      renderMode: stored.renderMode,
      partId: stored.selectedPartId,
    });

    res.json({
      sessionId,
      arUrl,
      expiresAt: createdAt + AR_SESSION_TTL_MS,
    });
  });

  // Fetch synced AR model state by session ID for mobile WebXR preview
  app.get('/api/ar-sessions/:id', (req, res) => {
    pruneArSessions();
    const entry = arSessions.get(req.params.id);
    if (!entry) {
      res.status(404).json({ error: 'AR sync session not found or expired.' });
      return;
    }
    res.json({
      sessionId: req.params.id,
      payload: entry.payload,
    });
  });

  // Serve exact version-matched MediaPipe WASM runtime locally (zero CORS / CDN mismatch)
  const mpWasmDir = path.resolve(__dirname, 'node_modules/@mediapipe/tasks-vision/wasm');
  app.use('/mediapipe-wasm', express.static(mpWasmDir));

  // Same-origin cached proxy for MediaPipe hand_landmarker.task model
  let cachedHandModel: Buffer | null = null;
  app.get('/api/mediapipe/hand_landmarker.task', async (_req, res) => {
    try {
      if (!cachedHandModel) {
        const upstream = await fetch(
          'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
        );
        if (!upstream.ok) {
          throw new Error(`Model download failed (${upstream.status})`);
        }
        cachedHandModel = Buffer.from(await upstream.arrayBuffer());
      }
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cachedHandModel);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch hand model';
      res.status(502).json({ error: msg });
    }
  });

  // Quota-aware web research cache (15m TTL) + cooldown circuit breaker for 429 rate limits
  const RESEARCH_CACHE_TTL_MS = 15 * 60 * 1000;
  const SEARCH_QUOTA_COOLDOWN_MS = 5 * 60 * 1000;
  let searchQuotaCooldownUntil = 0;
  const researchCache = new Map<
    string,
    {
      researchSummary: string;
      sources: Array<{ title: string; uri: string }>;
      createdAt: number;
    }
  >();

  const withTimeout = <T,>(promise: Promise<T>, ms: number, label: string): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`));
      }, ms);
      promise.then(
        (val) => {
          clearTimeout(timer);
          resolve(val);
        },
        (err) => {
          clearTimeout(timer);
          reject(err);
        }
      );
    });

  const generateStructuredJson = async (params: {
    contents: string;
    referenceImage?: { mimeType: string; data: string };
    systemInstruction: string;
    responseSchema: Record<string, unknown>;
  }): Promise<unknown> => {
    const ai = createGeminiClient();
    const requestContents = params.referenceImage
      ? [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: params.referenceImage.mimeType,
                  data: params.referenceImage.data,
                },
              },
              { text: params.contents },
            ],
          },
        ]
      : params.contents;

    const attempts: Array<{
      model: string;
      thinkingLevel: ThinkingLevel;
      timeoutMs: number;
      delayMs: number;
    }> = [
      {
        model: 'gemini-4-hydrogen',
        thinkingLevel: ThinkingLevel.LOW,
        timeoutMs: 36000,
        delayMs: 0,
      },
      {
        model: 'gemini-3.5-flash-lite',
        thinkingLevel: ThinkingLevel.MINIMAL,
        timeoutMs: 28000,
        delayMs: 300,
      },
    ];

    let lastErr: unknown = null;
    for (const attempt of attempts) {
      if (attempt.delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, attempt.delayMs));
      }
      try {
        const response = await withTimeout(
          ai.models.generateContent({
            model: attempt.model,
            contents: requestContents,
            config: {
              systemInstruction: params.systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: params.responseSchema,
              thinkingConfig: { thinkingLevel: attempt.thinkingLevel },
            },
          }),
          attempt.timeoutMs,
          attempt.model
        );

        const rawText = (response.text ?? '')
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '');
        if (!rawText) {
          throw new Error(`Empty JSON response from ${attempt.model}`);
        }
        return JSON.parse(rawText);
      } catch (err) {
        lastErr = err;
        if (!isTransientGeminiError(err) && attempt.model === 'gemini-4-hydrogen') {
          break;
        }
      }
    }

    throw lastErr instanceof Error ? lastErr : new Error('Gemini JSON generation failed');
  };

  const researchProductWithLensAndSearch = async (params: {
    prompt: string;
    referenceImage?: { mimeType: string; data: string };
  }): Promise<{
    researchSummary: string;
    sources: Array<{ title: string; uri: string }>;
  }> => {
    const cacheKey = !params.referenceImage
      ? params.prompt.trim().toLowerCase()
      : null;

    if (cacheKey) {
      const cached = researchCache.get(cacheKey);
      if (cached && Date.now() - cached.createdAt < RESEARCH_CACHE_TTL_MS) {
        return {
          researchSummary: cached.researchSummary,
          sources: cached.sources,
        };
      }
    }

    // If web search grounding recently hit 429 quota limits, skip extra search call cleanly
    if (Date.now() < searchQuotaCooldownUntil) {
      return { researchSummary: '', sources: [] };
    }

    const ai = createGeminiClient();
    const parts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (params.referenceImage?.data && params.referenceImage?.mimeType) {
      parts.push({
        inlineData: {
          mimeType: params.referenceImage.mimeType,
          data: params.referenceImage.data,
        },
      });
    }

    parts.push({
      text: `Perform a concise real-world engineering teardown research${
        params.referenceImage ? ' AND visual photo analysis (Google Lens style)' : ''
      } for: "${params.prompt}".
Identify and list in plain bullet points (max 220 words):
1. Exact official product/vehicle model name, overall proportions (L x W x H ratio), and distinctive exterior design cues (colors, body lines, bezel style, camera layout, lights).
2. Authentic real-world internal Bill of Materials (exact SoC/chipset or engine model, display/panel tech, battery/power supply capacity, camera/sensor modules, cooling/heatsink, speakers, ports, physical buttons, and real screws/bolts/nuts specs).`,
    });

    // Prefer gemini-3.1-flash-lite first to conserve quota, falling back to gemini-4-hydrogen if needed
    const searchModels: Array<{ model: string; thinkingLevel: ThinkingLevel }> = [
      { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
      { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    ];

    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    for (const candidate of searchModels) {
      try {
        response = await withTimeout(
          ai.models.generateContent({
            model: candidate.model,
            contents: [{ role: 'user', parts }],
            config: {
              tools: [{ googleSearch: {} }],
              thinkingConfig: { thinkingLevel: candidate.thinkingLevel },
            },
          }),
          15000,
          `gemini-research-${candidate.model}`
        );
        break;
      } catch (err) {
        if (isGeminiQuotaError(err)) {
          searchQuotaCooldownUntil = Date.now() + SEARCH_QUOTA_COOLDOWN_MS;
          return { researchSummary: '', sources: [] };
        }
      }
    }

    if (!response) {
      return { researchSummary: '', sources: [] };
    }

    const text = (response.text ?? '').trim();
    const rawChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const seen = new Set<string>();
    const sources: Array<{ title: string; uri: string }> = [];
    for (const chunk of rawChunks) {
      const uri = chunk.web?.uri;
      if (uri && !seen.has(uri)) {
        seen.add(uri);
        sources.push({
          title: chunk.web?.title?.trim() || uri,
          uri,
        });
      }
    }

    const result = {
      researchSummary: text,
      sources: sources.slice(0, 8),
    };

    if (cacheKey && result.researchSummary) {
      researchCache.set(cacheKey, { ...result, createdAt: Date.now() });
      while (researchCache.size > 64) {
        const oldest = researchCache.keys().next().value;
        if (!oldest) break;
        researchCache.delete(oldest);
      }
    }

    return result;
  };

  // 1. AI 3D Multi-Part Object Blueprint Generator (Google Search Grounded Teardown + Visual Lens + Screws/Bolts)
  app.post('/api/objects/generate', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const useWebResearch = req.body?.useWebResearch !== false;
    const rawImg = req.body?.referenceImage as
      | { mimeType?: unknown; data?: unknown }
      | undefined;
    const referenceImage =
      rawImg &&
      typeof rawImg.mimeType === 'string' &&
      typeof rawImg.data === 'string' &&
      rawImg.data.length > 0 &&
      /^image\/(png|jpeg|jpg|webp)$/i.test(rawImg.mimeType)
        ? {
            mimeType: rawImg.mimeType === 'image/jpg' ? 'image/jpeg' : rawImg.mimeType,
            data: rawImg.data,
          }
        : undefined;

    if (!prompt && !referenceImage) {
      res.status(400).json({ error: 'Please describe an object or attach a reference photo.' });
      return;
    }

    const effectivePrompt =
      prompt || 'Identify the exact product/vehicle in this reference image and reconstruct it inch-by-inch in 3D';

    try {
      let researchSummary = '';
      let sources: Array<{ title: string; uri: string }> = [];

      if (useWebResearch) {
        const researched = await researchProductWithLensAndSearch({
          prompt: effectivePrompt,
          referenceImage,
        });
        researchSummary = researched.researchSummary;
        sources = researched.sources;
      }

      const researchSection = researchSummary
        ? `\nVerified Real-World Specs & Visual Reference Research:\n${researchSummary}\nUse these EXACT real-world component names, specs, materials, proportions, and colors.`
        : '';

      const parsed = (await generateStructuredJson({
        referenceImage,
        contents: `Design a hyper-accurate, real-world proportional 3D CAD teardown assembly for: "${effectivePrompt}".${researchSection}

CRITICAL GEOMETRY & PROPORTION RULES (centered near [0,0,0]):
- ALWAYS split the object into separate, individually named physical sub-components that can be built one-by-one and snapped together (never merge everything into 1 block):
  * If a CAR/VEHICLE: use "carChassis" body shell, 4 distinct "wheel" tires at all 4 wheel arches, separate "windowGlass" windshield/rear/side windows, separate left & right "doorPanel" doors, "brakeDisc" or "suspensionStrut" assemblies, "engineBlock", 2 "headlight" units, "spoiler", exhaust "pipe", PLUS 4–6 bolts/nuts/screws.
  * If a FAN: use separate ceiling/base mount, downrod "cylinder", "copperCoil" stator, motor housing, 3-4 separate "fanBlade" airfoil blades angled radially around the hub, LED cap, and locking bolts.
  * If a DOOR: use separate "doorFrame" jamb, sculpted "doorPanel" leaf, "windowGlass" vision pane, 3 separate "doorHinge" barrel hinges, "doorHandle" lever & lockset, and sill plate.
  * If a HOUSE/BUILDING: use separate foundation "roundedPlate", 4 separate "wallPanel" exterior walls, 2 pitched "roofSlope" roof panels, separate "doorFrame" + "doorPanel" entrance door, 3+ separate "windowGlass" framed windows, and chimney.
  * If a SMARTPHONE (e.g. Redmi Note 13 5G, iPhone, Galaxy): use vertical smartphone aspect ratio (~[1.05, 2.15, 0.14]): "phoneFrame", "displayScreen" (front +z with textureType "oledScreen"), "cameraArray" (rear -z matching real ring layout), "circuitBoard" (textureType "pcb") + dedicated "icChip" (exact real SoC name like MediaTek Dimensity 6080), "batteryPack" (exact mAh), "heatsink", "speakerModule", "usbPort", "tactileButton" (side power/volume), rear glass plate, PLUS 4–6 M1.4 "screw" fasteners.
  * If a SMART TV (e.g. Samsung Neo QLED 4K TV): use widescreen 16:9 ratio (~[3.1, 1.8, 0.14]): "tvPanel" (front +z with textureType "tvScreen"), rear metal chassis cover, "circuitBoard" Mainboard + "icChip" (Quantum 4K Processor), T-Con timing "circuitBoard", Power Supply PCB, LED backlight diffuser plate, dual "speakerModule", "usbPort" / HDMI I/O block, center metallic stand base, PLUS 4–6 VESA "bolt" and chassis "screw" fasteners.
  * For any other machine/gadget/furniture: pick the closest real engineering shapes and split every functional sub-part individually plus 4–6 "bolt", "nut", and "screw" fasteners.
- Give every part clear outward explodeOffset vectors (magnitude 0.9..2.6) so step-by-step creation and exploding reveal every component cleanly.
- Use authentic real-life part names, authentic technical specs, and realistic PBR colors/metalness/roughness.`,
        systemInstruction:
          'You are a senior industrial CAD teardown engineer. Return ONLY valid compact JSON matching the schema. Reconstruct the exact real-world product requested—never substitute a generic placeholder—down to real chips, boards, panels, actuators, and individual screws, bolts, and nuts.',
        responseSchema: BLUEPRINT_SCHEMA,
      })) as Record<string, unknown>;

      res.json({
        model: {
          ...parsed,
          ...(researchSummary ? { researchSummary } : {}),
          ...(sources.length > 0 ? { sources } : {}),
        },
        sources,
        researchSummary,
      });
    } catch (err) {
      const formatted = formatGeminiApiError(err, 'Object generation failed');
      console.error('[api/objects/generate]', formatted.message);
      res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // 2. AI Part Redesign Endpoint
  app.post('/api/parts/redesign', async (req, res) => {
    const modelName = typeof req.body?.modelName === 'string' ? req.body.modelName : '3D Object';
    const part = req.body?.part;
    const instructions =
      typeof req.body?.instructions === 'string' ? req.body.instructions.trim() : '';

    if (!part || !instructions) {
      res.status(400).json({ error: 'Part and redesign instructions are required.' });
      return;
    }

    try {
      const redesign = await generateStructuredJson({
        contents: `Redesign the part "${part.name}" (${part.tamilName}) of "${modelName}".
Current properties: shape=${part.shape}, color=${part.color}, metalness=${part.metalness}, roughness=${part.roughness}, specs=${part.specs}.
User redesign request: "${instructions}".
Return updated visual material, color, finish, and scale multipliers plus a crisp Tamil confirmation.`,
        systemInstruction:
          'You are an industrial CAD designer. Translate the user request (in Tamil or English) into realistic PBR material and scale changes matching the JSON schema.',
        responseSchema: REDESIGN_SCHEMA,
      });

      res.json({ redesign });
    } catch (err) {
      const formatted = formatGeminiApiError(err, 'Part redesign failed');
      console.error('[api/parts/redesign]', formatted.message);
      res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // 2b. Voice Editing & Voice Action Command Interpreter (English & Tamil -> Structured CAD Commands)
  app.post('/api/voice/command', async (req, res) => {
    const instruction =
      typeof req.body?.instruction === 'string' ? req.body.instruction.trim() : '';
    const modelName =
      typeof req.body?.modelName === 'string' ? req.body.modelName : '3D Assembly';
    const selectedPartName =
      typeof req.body?.selectedPartName === 'string' ? req.body.selectedPartName : 'None';
    const partNames = Array.isArray(req.body?.partNames)
      ? req.body.partNames.filter((x: unknown): x is string => typeof x === 'string').slice(0, 24)
      : [];

    if (!instruction) {
      res.status(400).json({ error: 'Voice edit or action instruction is required.' });
      return;
    }

    try {
      const parsed = (await generateStructuredJson({
        contents: `Active 3D Model: "${modelName}"
Selected Part: "${selectedPartName}"
Available Parts: ${partNames.join(', ') || 'Default assembly'}
User Voice Input (Tamil or English): "${instruction}"

You are J.A.R.V.I.S., the Stark HoloLab voice assistant.
1. ALWAYS write a natural, helpful 1-2 sentence spoken response in "confirmation" in the user's language (Tamil or English) directly answering their question or confirming the 3D action.
2. If the user is asking a conversational question (e.g., "Hello Jarvis, can you hear me?", "What model is this?", "How many parts are in this assembly?"), answer it clearly in "confirmation" and return an empty commands array [].
3. If the user is giving a 3D command, convert it into 1-3 executable tool calls in "commands".
Tool reference:
- handDrawAction: {"action": "open_studio|close_studio|add_shape|add_line3d|color_selected|adjust_selected|snap_match|merge_objects|delete_selected|clear_all|toggle_axis_snap|save_local", "shape": "line3d|box|square|sphere|cylinder|cone|pyramid|torus|capsule|hexPrism", "color": "#hex", "scaleFactor": number, "enabled": true|false, "includeLabModel": true|false, "saveName": "string"}
- buildAndAssembleObject: {"kind": "car|fan|door|house", "autoAnimate": true|false}
- runBlenderTool: {"tool": "extrude|bevel|subdivide|array|mirror|scale|rotate|move|wireframe|shade_smooth|separate|join_snap|armature|animate", "partQuery": "selected|all|<part>", "arrayCount": 2}
- addPartAnimation: {"instruction": "user animation request", "partQuery": "blade|tire|door|window|roof|selected|all", "animationType": "spinY|spinZ|spinX|wheelRoll|hingeOpen|slideX|slideY|bounce|oscillate|orbit|pulseGlow|none", "speed": 0.5..3.5}
- toggleThermalAnalysis: {"enabled": true|false, "speedKmh": 320}
- voiceEditPart: {"partQuery": "selected"|"all"|"<part>", "operation": "material"|"scale"|"transform"|"clone"|"mirror"|"delete"|"reset", "finish": "titanium|starkGold|crimsonAlloy|matteCarbon|opticalGlass|copperCoil|pcbEmerald|obsidianGlass|holoCyan", "color": "#hex", "scalePercent": 55..165, "offsetX": number, "offsetY": number, "offsetZ": number, "rotateYDeg": number}
- voiceLabAction: {"action": "start_gravity|stop_gravity|pulse_impact|reset_impacts|toggle_stress_heatmap|toggle_rig_skeleton|auto_fix_render|capture_view|reset_camera|reset_all"}
- runSimulation: {"mode": "none|city_drive|airflow|damage_test|chip_test", "speedKmh": number}
- setExplodeLevel: {"level": 0..1}
- selectOrRemovePart: {"partQuery": "<part>", "remove": true|false}
- triggerAction: {"action": "idle|activate|scan|assembly"}
- setRenderMode: {"mode": "realistic|hologram"}
- toggleWearMode: {"enabled": true|false}
- addComponentToModel: {"componentType": "display-screen|tv-panel|headlight|wheel|engine|battery|turbine-fan|exhaust-pipe|radar-sensor|solar-panel|window-glass|door-handle|arc-core|tactile-button|usb-port|ic-chip|camera-lens|heatsink|speaker|screw|bolt|spoiler|gear|<any custom object>", "hostObjectQuery": "car|house|fan|door|smartphone|<optional host>", "targetPartQuery": "frame|dashboard|roof|selected", "label": "string"}
- switchPresetObject: {"presetId": "smartphone|arc-reactor|gauntlet|helmet|turbine"}
- createObject: {"prompt": "detailed English CAD prompt"}`,
        systemInstruction:
          'You are Stark HoloLab voice assistant & command compiler. Always populate confirmation with a spoken reply to the user in their language, and return commands array where each command has name and argsJson (stringified JSON object).',
        responseSchema: VOICE_COMMAND_SCHEMA,
      })) as {
        confirmation?: string;
        commands?: Array<{ name?: string; argsJson?: string }>;
      };

      const decodedCommands = (Array.isArray(parsed?.commands) ? parsed.commands : []).map(
        (entry) => {
          let args: Record<string, unknown> = {};
          if (typeof entry.argsJson === 'string' && entry.argsJson.trim()) {
            try {
              const obj = JSON.parse(entry.argsJson) as unknown;
              if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
                args = obj as Record<string, unknown>;
              }
            } catch {
              args = {};
            }
          }
          return { name: entry.name, args };
        }
      );

      const normalized = normalizeVoiceCommandResponse({
        confirmation: parsed?.confirmation,
        commands: decodedCommands,
      });

      res.json({
        ...normalized,
        modelUsed: 'gemini-3.8-live / gemini-3.1-flash-lite',
      });
    } catch (err) {
      const formatted = formatGeminiApiError(err, 'Voice command failed');
      console.error('[api/voice/command]', formatted.message);
      res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // 2c. Google Search-Grounded AI 3D Shape & Pipe Analyzer for Hand Draw Studio
  const HAND_DRAW_ANALYZE_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING, description: 'Concise 3D shape or object name' },
      summary: { type: Type.STRING, description: 'Short 1-sentence structural summary' },
      parts: {
        type: Type.ARRAY,
        description:
          '2 to 10 accurately positioned primitive parts that assemble cleanly into the requested 3D shape or object',
        items: {
          type: Type.OBJECT,
          properties: {
            shape: {
              type: Type.STRING,
              description:
                'One of: pipe3d, elbowPipe, circlePipe, circleLine, cylinder, sphere, torus, capsule, cone, box, square, rectPipe, rectBeam, rectFrame, triPrism, triPipe, pyramid, tetrahedron, hexPrism',
            },
            position: {
              type: Type.ARRAY,
              items: { type: Type.NUMBER },
              description: '[x, y, z] relative offset within [-2.2, 2.2] so parts connect seamlessly',
            },
            rotation: {
              type: Type.ARRAY,
              items: { type: Type.NUMBER },
              description: '[rx, ry, rz] Euler radians',
            },
            scale: {
              type: Type.ARRAY,
              items: { type: Type.NUMBER },
              description: '[sx, sy, sz] dimensions between 0.12 and 2.5',
            },
            color: { type: Type.STRING, description: 'Hex color like #38bdf8' },
            finish: {
              type: Type.STRING,
              description: 'One of: glossy, matte, metallic, neon',
            },
            materialPreset: {
              type: Type.STRING,
              description:
                'One of: none, carbon_fiber, brushed_titanium, glowing_neon, holo_grid, stark_gold, holo_crystal',
            },
            emissiveIntensity: {
              type: Type.NUMBER,
              description: 'Holographic glow intensity 0.0 to 2.5',
            },
          },
          required: ['shape', 'position', 'rotation', 'scale', 'color', 'finish'],
        },
      },
    },
    required: ['name', 'parts'],
  };

  app.post('/api/hand-draw/analyze-shape', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Please describe a 3D shape or object to analyze.' });
      return;
    }

    try {
      const researched = await researchProductWithLensAndSearch({
        prompt: `3D geometry proportions and structural components of: ${prompt}`,
      });

      const researchContext = researched.researchSummary
        ? `\nGoogle Search Reference Geometry & Proportions:\n${researched.researchSummary}`
        : '';

      const parsed = (await generateStructuredJson({
        contents: `Analyze and construct an accurate, realistic 3D composite shape for: "${prompt}".${researchContext}

RULES:
- Decompose into 2 to 10 precisely connected 3D parts centered near [0, 0, 0] with exact flush contact positions (no floating disconnected pieces).
- Use the richest matching CAD primitives: pipe3d, elbowPipe, circlePipe, circleLine, cylinder, sphere, torus, capsule, cone, box, square, rectPipe, rectBeam, rectFrame, triPrism, triPipe, pyramid, tetrahedron, hexPrism.
- Assign authentic colors, finishes, and optional holographic materialPreset (carbon_fiber, brushed_titanium, glowing_neon, holo_grid, stark_gold, holo_crystal).`,
        systemInstruction:
          'You are a precision 3D CAD geometry architect. Return ONLY valid JSON matching the schema with accurately connected part coordinates.',
        responseSchema: HAND_DRAW_ANALYZE_SCHEMA,
      })) as Record<string, unknown>;

      res.json({
        shapeSpec: parsed,
        sources: researched.sources,
        researchSummary: researched.researchSummary,
      });
    } catch (err) {
      const formatted = formatGeminiApiError(err, 'AI shape analysis failed');
      console.error('[api/hand-draw/analyze-shape]', formatted.message);
      res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // 2b. Mobile QR 3D Model (.GLB) Share & Instant Download Store (max 24 models, 2h TTL)
  const sharedModels = new Map<
    string,
    { id: string; fileName: string; title: string; buffer: Buffer; createdAt: number }
  >();
  const pruneSharedModels = () => {
    const now = Date.now();
    for (const [id, entry] of sharedModels.entries()) {
      if (now - entry.createdAt > AR_SESSION_TTL_MS) {
        sharedModels.delete(id);
      }
    }
    while (sharedModels.size > 24) {
      const oldest = sharedModels.keys().next().value;
      if (!oldest) break;
      sharedModels.delete(oldest);
    }
  };

  const escapeHtml = (input: string) =>
    input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  app.post('/api/share-model', (req, res) => {
    const rawBase64 = typeof req.body?.glbBase64 === 'string' ? req.body.glbBase64 : '';
    const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : 'Stark 3D Object';
    if (!rawBase64) {
      res.status(400).json({ error: 'Missing GLB model payload.' });
      return;
    }
    const cleanB64 = rawBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanB64, 'base64');
    if (buffer.byteLength === 0 || buffer.byteLength > 24 * 1024 * 1024) {
      res.status(400).json({ error: '3D model size must be between 1 byte and 24 MB.' });
      return;
    }

    pruneSharedModels();
    const id = crypto.randomBytes(6).toString('hex');
    const safeTitle = rawTitle.slice(0, 64) || 'Stark 3D Object';
    const safeSlug =
      safeTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'stark-3d-object';
    const fileName = `${safeSlug}.glb`;
    sharedModels.set(id, {
      id,
      fileName,
      title: safeTitle,
      buffer,
      createdAt: Date.now(),
    });

    const reqOrigin = `${req.get('x-forwarded-proto') || req.protocol || 'http'}://${req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`}`;
    const baseUrl = resolveArBaseUrl(process.env.SHARED_APP_URL || process.env.APP_URL, reqOrigin);

    res.json({
      id,
      fileName,
      title: safeTitle,
      sizeBytes: buffer.byteLength,
      pageUrl: `${baseUrl}/share/${id}`,
      downloadUrl: `${baseUrl}/api/share-model/${id}/download`,
    });
  });

  app.get('/api/share-model/:id/download', (req, res) => {
    pruneSharedModels();
    const entry = sharedModels.get(req.params.id);
    if (!entry) {
      res.status(404).json({ error: 'Shared 3D model link expired or not found.' });
      return;
    }
    res.setHeader('Content-Type', 'model/gltf-binary');
    res.setHeader('Content-Disposition', `attachment; filename="${entry.fileName}"`);
    res.setHeader('Content-Length', String(entry.buffer.byteLength));
    res.send(entry.buffer);
  });

  app.get('/share/:id', (req, res) => {
    pruneSharedModels();
    const entry = sharedModels.get(req.params.id);
    if (!entry) {
      res.status(404).send('<!doctype html><html><body style="background:#050b18;color:#e2e8f0;font-family:sans-serif;display:grid;place-items:center;height:100vh"><div><h2>3D Model Link Expired</h2><p>Scan a fresh QR code from Stark Studio.</p></div></body></html>');
      return;
    }
    const safeTitle = escapeHtml(entry.title);
    const safeFile = escapeHtml(entry.fileName);
    const kb = (entry.buffer.byteLength / 1024).toFixed(1);
    const downloadPath = `/api/share-model/${encodeURIComponent(entry.id)}/download`;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${safeTitle} — Mobile 3D Download</title>
  <style>
    body{margin:0;min-height:100vh;background:#050b18;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;padding:24px;}
    .card{max-width:420px;width:100%;background:#0b162c;border:1px solid #1e3a5f;border-radius:18px;padding:26px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.55);}
    .badge{display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(56,189,248,.16);color:#7dd3fc;font-size:12px;font-weight:700;margin-bottom:12px;}
    h1{margin:0 0 8px;font-size:20px;color:#fff;}
    p{margin:0 0 20px;font-size:13px;color:#94a3b8;}
    .btn{display:block;width:100%;box-sizing:border-box;padding:14px 18px;border-radius:12px;background:#0ea5e9;color:#fff;font-weight:700;font-size:15px;text-decoration:none;}
    .meta{margin-top:14px;font-size:11px;color:#64748b;}
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">STARK STUDIO · MOBILE 3D READY</div>
    <h1>${safeTitle}</h1>
    <p>File: <strong>${safeFile}</strong> (${kb} KB · Standard 3D GLB)</p>
    <a class="btn" id="dl" href="${downloadPath}" download="${safeFile}">Download 3D Object (.GLB)</a>
    <div class="meta">Tap above to save directly to your phone. Opens in iOS Quick Look, Android 3D Viewer, or Blender.</div>
  </div>
  <script>setTimeout(function(){var a=document.getElementById('dl');if(a)a.click();},550);</script>
</body>
</html>`);
  });

  // 2c. Open-Source 3D Model Library Search & Safe HTTPS Proxy (Khronos GitHub glTF-Sample-Assets)
  app.get('/api/opensource-3d/search', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    res.json({ items: searchOpenSource3DModels(q) });
  });

  app.get('/api/opensource-3d/fetch', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl || !isAllowedOpenSource3DUrl(rawUrl)) {
      res.status(400).json({ error: 'URL must be an allowed HTTPS open-source 3D repository (GitHub / jsDelivr).' });
      return;
    }
    try {
      const upstream = await fetch(rawUrl);
      if (!upstream.ok) {
        res.status(502).json({ error: `Open-source repository returned HTTP ${upstream.status}` });
        return;
      }
      const arr = Buffer.from(await upstream.arrayBuffer());
      if (arr.byteLength > 24 * 1024 * 1024) {
        res.status(413).json({ error: 'Remote 3D model exceeds 24MB limit.' });
        return;
      }
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'model/gltf-binary');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(arr);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to fetch remote open-source 3D model.',
      });
    }
  });

  // 2d. AI Context-Specific Object Action Planner (Gemini 4 Hydrogen with deterministic fallback)
  app.post('/api/ai-action', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const modelName = typeof req.body?.modelName === 'string' ? req.body.modelName : '';
    if (!prompt) {
      res.status(400).json({ error: 'Please enter an object action prompt.' });
      return;
    }
    const localResolved = resolveSmartObjectAction(prompt, modelName);
    try {
      const ai = createGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Active 3D Object: "${modelName}". User Action Request: "${prompt}".
Pick the single best live 3D action mode from: fan_spin, phone_reels, phone_gaming, phone_lights_blink, car_drive, car_door_open, car_lights_blink, motor_rev, door_swing, hover_float, orbit_360, pulse_glow, none.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mode: { type: Type.STRING },
              speed: { type: Type.NUMBER },
              label: { type: Type.STRING },
              recommendedBackground: { type: Type.STRING },
            },
            required: ['mode', 'speed', 'label'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        mode?: string;
        speed?: number;
        label?: string;
        recommendedBackground?: string;
      };
      res.json({
        mode: parsed.mode || localResolved.mode,
        speed: Number.isFinite(parsed.speed) ? Math.max(0.3, Math.min(3, Number(parsed.speed))) : localResolved.speed,
        label: parsed.label || localResolved.label,
        recommendedBackground: parsed.recommendedBackground || localResolved.recommendedBackground,
      });
    } catch {
      res.json(localResolved);
    }
  });

  // 2e. Model Context Protocol (MCP) JSON-RPC 2.0 Server Endpoint for Claude, ChatGPT, Blender & External Tools
  const MCP_TOOLS = [
    {
      name: 'create_3d_object',
      description: 'Create any 3D object, vehicle, gadget, or parametric shape in Stark HoloLab Studio.',
      inputSchema: {
        type: 'object',
        properties: { prompt: { type: 'string' } },
        required: ['prompt'],
      },
    },
    {
      name: 'bend_shape',
      description: 'Bend the selected 3D shape or line by degrees (-180 to +180) along Y or X axis.',
      inputSchema: {
        type: 'object',
        properties: {
          degrees: { type: 'number' },
          axis: { type: 'string', enum: ['y', 'x'] },
        },
        required: ['degrees'],
      },
    },
    {
      name: 'smart_merge',
      description: 'Semantically mount/merge objects (e.g. fan inside house ceiling, motor inside car hood, display inside car).',
      inputSchema: {
        type: 'object',
        properties: { instruction: { type: 'string' } },
        required: ['instruction'],
      },
    },
    {
      name: 'run_object_action',
      description: 'Trigger live context actions (car_drive, car_door_open, car_lights_blink, phone_reels, phone_gaming, fan_spin, motor_rev).',
      inputSchema: {
        type: 'object',
        properties: { prompt: { type: 'string' } },
        required: ['prompt'],
      },
    },
    {
      name: 'build_pcb_circuit',
      description: 'Generate a 3D ESP32/Raspberry Pi/Arduino PCB circuit with test firmware.',
      inputSchema: {
        type: 'object',
        properties: { prompt: { type: 'string' } },
        required: ['prompt'],
      },
    },
    {
      name: 'set_background',
      description: 'Switch studio background (live_camera, highway_traffic, indoor_room, showroom, space, ocean, desert).',
      inputSchema: {
        type: 'object',
        properties: { preset: { type: 'string' } },
        required: ['preset'],
      },
    },
    {
      name: 'export_glb',
      description: 'Export the active unified 3D design to standard .GLB for Blender, Paint 3D, or Mobile QR download.',
      inputSchema: { type: 'object', properties: {} },
    },
  ];

  const MCP_RESOURCES = [
    {
      uri: 'stark://lab/capabilities',
      name: 'Stark Studio Live Capabilities',
      description: 'Active CAD engine, Photoshop-3D unified tools, Tamil Gesture Voice, and Smart Merge actions.',
      mimeType: 'application/json',
    },
    {
      uri: 'stark://ece/catalog-summary',
      name: 'Real-Life ECE & PCB Library Summary',
      description: 'Live count of online ECE components, sensors, boards, and PCB verification tools.',
      mimeType: 'application/json',
    },
    {
      uri: 'stark://mcp/tool-schemas',
      name: 'MCP Tool Input Schemas',
      description: 'JSON-RPC 2.0 tool schemas exposed for Claude Desktop, ChatGPT Actions, and Blender bridges.',
      mimeType: 'application/json',
    },
  ];

  function dispatchInternalMcpRpc(rpc: {
    id?: string | number | null;
    method?: string;
    params?: Record<string, unknown>;
  }): { status: number; body: Record<string, unknown> } {
    const id = rpc?.id ?? 1;
    const method = typeof rpc?.method === 'string' ? rpc.method : 'tools/list';

    if (method === 'initialize') {
      return {
        status: 200,
        body: {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: '2025-03-26',
            serverInfo: { name: 'stark-hololab-mcp', version: '2.1.0' },
            capabilities: {
              tools: { listChanged: false },
              resources: { listChanged: false },
            },
          },
        },
      };
    }

    if (method === 'tools/list') {
      return {
        status: 200,
        body: {
          jsonrpc: '2.0',
          id,
          result: { tools: MCP_TOOLS },
        },
      };
    }

    if (method === 'resources/list') {
      return {
        status: 200,
        body: {
          jsonrpc: '2.0',
          id,
          result: { resources: MCP_RESOURCES },
        },
      };
    }

    if (method === 'resources/read') {
      const uri = String(rpc?.params?.uri ?? '');
      if (uri === 'stark://lab/capabilities') {
        return {
          status: 200,
          body: {
            jsonrpc: '2.0',
            id,
            result: {
              contents: [
                {
                  uri,
                  mimeType: 'application/json',
                  text: JSON.stringify(
                    {
                      studio: 'Stark HoloLab Unified CAD + ECE Studio',
                      protocolVersion: '2025-03-26',
                      features: [
                        'Unified Photoshop + 3D + Freehand Draw',
                        '4-Corner Crop & Individual Corner Bend',
                        'Tamil Gesture-to-Voice Feedback (ta-IN)',
                        'Live Camera 3D Object Scanner',
                        '3000+ ECE Sensors, Boards & PCB Components',
                      ],
                      timestamp: new Date().toISOString(),
                    },
                    null,
                    2
                  ),
                },
              ],
            },
          },
        };
      }
      if (uri === 'stark://ece/catalog-summary') {
        return {
          status: 200,
          body: {
            jsonrpc: '2.0',
            id,
            result: {
              contents: [
                {
                  uri,
                  mimeType: 'application/json',
                  text: JSON.stringify(
                    {
                      onlineCatalogCount: ONLINE_REAL_ECE_CATALOG.length,
                      categories: ['sensors (1000+)', 'boards (1000+)', 'pcbElectrical (1000+)'],
                      calculators: ['LED Series Resistor', 'IPC-2221 Trace Width', 'RC Cutoff', '555 Astable'],
                      timestamp: new Date().toISOString(),
                    },
                    null,
                    2
                  ),
                },
              ],
            },
          },
        };
      }
      if (uri === 'stark://mcp/tool-schemas') {
        return {
          status: 200,
          body: {
            jsonrpc: '2.0',
            id,
            result: {
              contents: [
                {
                  uri,
                  mimeType: 'application/json',
                  text: JSON.stringify({ tools: MCP_TOOLS }, null, 2),
                },
              ],
            },
          },
        };
      }
      return {
        status: 404,
        body: {
          jsonrpc: '2.0',
          id,
          error: { code: -32002, message: `Unknown MCP resource URI: ${uri}` },
        },
      };
    }

    if (method === 'tools/call') {
      const toolName = String(rpc?.params?.name ?? '');
      const toolArgs = (rpc?.params?.arguments ?? {}) as Record<string, unknown>;
      const valid = MCP_TOOLS.some((t) => t.name === toolName);
      if (!valid) {
        return {
          status: 400,
          body: {
            jsonrpc: '2.0',
            id,
            error: { code: -32601, message: `Unknown MCP tool: ${toolName}` },
          },
        };
      }
      return {
        status: 200,
        body: {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: JSON.stringify(
                  {
                    status: 'dispatched',
                    tool: toolName,
                    arguments: toolArgs,
                    executedAt: new Date().toISOString(),
                  },
                  null,
                  2
                ),
              },
            ],
            isError: false,
          },
        },
      };
    }

    return {
      status: 200,
      body: {
        jsonrpc: '2.0',
        id,
        result: {
          ok: true,
          server: 'stark-hololab-mcp',
          toolsCount: MCP_TOOLS.length,
          resourcesCount: MCP_RESOURCES.length,
        },
      },
    };
  }

  app.post('/api/mcp', (req, res) => {
    const rpc = req.body as {
      jsonrpc?: string;
      id?: string | number | null;
      method?: string;
      params?: Record<string, unknown>;
    };
    const out = dispatchInternalMcpRpc(rpc);
    res.status(out.status).json(out.body);
  });

  async function validateExternalMcpUrlSafe(rawUrl: string): Promise<{ ok: true; url: URL } | { ok: false; reason: string }> {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return { ok: false, reason: 'Invalid external MCP URL.' };
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, reason: `Protocol ${parsed.protocol} is not permitted.` };
    }
    if (isBlockedInternalHostname(parsed.hostname)) {
      return { ok: false, reason: 'Blocked private, loopback, or metadata hostname.' };
    }
    try {
      const records = await dns.lookup(parsed.hostname, { all: true });
      if (!records || records.length === 0) {
        return { ok: false, reason: `DNS lookup returned no addresses for ${parsed.hostname}.` };
      }
      for (const rec of records) {
        if (isBlockedInternalHostname(rec.address)) {
          return { ok: false, reason: `Resolved address for ${parsed.hostname} is private or restricted.` };
        }
      }
    } catch (err) {
      return {
        ok: false,
        reason: err instanceof Error ? `DNS resolution failed: ${err.message}` : 'DNS resolution failed.',
      };
    }
    return { ok: true, url: parsed };
  }

  async function postExternalMcpJsonRpc(
    targetUrl: URL,
    method: string,
    params: Record<string, unknown>,
    id: number,
    bearerToken?: string
  ): Promise<Record<string, unknown>> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      };
      if (bearerToken && bearerToken.trim()) {
        headers.Authorization = `Bearer ${bearerToken.trim()}`;
      }
      const resp = await fetch(targetUrl.toString(), {
        method: 'POST',
        headers,
        body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
        redirect: 'manual',
        signal: controller.signal,
      });
      if (resp.status >= 300 && resp.status < 400) {
        throw new Error(`Redirect (${resp.status}) blocked for security; provide the final MCP URL.`);
      }
      const text = await resp.text();
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}: ${text.slice(0, 180) || resp.statusText}`);
      }
      // Handle either direct JSON or SSE `data: {...}` frames
      const trimmed = text.trim();
      if (trimmed.startsWith('{')) {
        return JSON.parse(trimmed) as Record<string, unknown>;
      }
      const dataLine = trimmed
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l.startsWith('data:') && l.slice(5).trim().startsWith('{'));
      if (dataLine) {
        return JSON.parse(dataLine.slice(5).trim()) as Record<string, unknown>;
      }
      throw new Error('MCP server returned non-JSON-RPC payload.');
    } finally {
      clearTimeout(timer);
    }
  }

  // SSRF-safe MCP Connection Manager Bridge (supports local /api/mcp and external Claude/ChatGPT/Custom MCP HTTP endpoints)
  app.post('/api/mcp/connect', async (req, res) => {
    const endpointUrl = typeof req.body?.endpointUrl === 'string' ? req.body.endpointUrl.trim() : '';
    const action = typeof req.body?.action === 'string' ? req.body.action : 'handshake';
    const bearerToken = typeof req.body?.bearerToken === 'string' ? req.body.bearerToken : undefined;
    const toolName = typeof req.body?.toolName === 'string' ? req.body.toolName : '';
    const toolArgs =
      req.body?.toolArgs && typeof req.body.toolArgs === 'object'
        ? (req.body.toolArgs as Record<string, unknown>)
        : {};
    const resourceUri = typeof req.body?.resourceUri === 'string' ? req.body.resourceUri : '';

    if (!endpointUrl) {
      res.status(400).json({ ok: false, error: 'MCP endpoint URL is required.' });
      return;
    }

    const startedAt = Date.now();
    const isInternal = endpointUrl === '/api/mcp' || endpointUrl.startsWith('/api/mcp?');

    if (isInternal) {
      if (action === 'tools/call') {
        const callRes = dispatchInternalMcpRpc({
          id: 10,
          method: 'tools/call',
          params: { name: toolName, arguments: toolArgs },
        });
        res.status(callRes.status).json({
          ok: callRes.status < 400,
          latencyMs: Date.now() - startedAt,
          response: callRes.body,
          error: (callRes.body as { error?: { message?: string } })?.error?.message,
        });
        return;
      }

      if (action === 'resources/read') {
        const readRes = dispatchInternalMcpRpc({
          id: 11,
          method: 'resources/read',
          params: { uri: resourceUri },
        });
        res.status(readRes.status).json({
          ok: readRes.status < 400,
          latencyMs: Date.now() - startedAt,
          response: readRes.body,
          error: (readRes.body as { error?: { message?: string } })?.error?.message,
        });
        return;
      }

      const initRes = dispatchInternalMcpRpc({ id: 1, method: 'initialize', params: {} }).body as {
        result?: { serverInfo?: { name?: string; version?: string }; protocolVersion?: string };
      };
      const toolsRes = dispatchInternalMcpRpc({ id: 2, method: 'tools/list', params: {} }).body as {
        result?: { tools?: unknown[] };
      };
      const resourcesRes = dispatchInternalMcpRpc({ id: 3, method: 'resources/list', params: {} })
        .body as {
        result?: { resources?: unknown[] };
      };
      res.json({
        ok: true,
        serverInfo: initRes.result?.serverInfo,
        protocolVersion: initRes.result?.protocolVersion,
        tools: toolsRes.result?.tools ?? [],
        resources: resourcesRes.result?.resources ?? [],
        latencyMs: Date.now() - startedAt,
      });
      return;
    }

    const safety = await validateExternalMcpUrlSafe(endpointUrl);
    if (!safety.ok) {
      res.status(400).json({
        ok: false,
        latencyMs: Date.now() - startedAt,
        error: safety.reason,
      });
      return;
    }

    try {
      if (action === 'tools/call') {
        const rpcData = await postExternalMcpJsonRpc(
          safety.url,
          'tools/call',
          { name: toolName, arguments: toolArgs },
          10,
          bearerToken
        );
        res.json({
          ok: !rpcData.error,
          latencyMs: Date.now() - startedAt,
          response: rpcData,
          error: (rpcData.error as { message?: string } | undefined)?.message,
        });
        return;
      }

      if (action === 'resources/read') {
        const rpcData = await postExternalMcpJsonRpc(
          safety.url,
          'resources/read',
          { uri: resourceUri },
          11,
          bearerToken
        );
        res.json({
          ok: !rpcData.error,
          latencyMs: Date.now() - startedAt,
          response: rpcData,
          error: (rpcData.error as { message?: string } | undefined)?.message,
        });
        return;
      }

      const initData = (await postExternalMcpJsonRpc(
        safety.url,
        'initialize',
        {
          protocolVersion: '2025-03-26',
          capabilities: {},
          clientInfo: { name: 'stark-hololab-studio', version: '2.1.0' },
        },
        1,
        bearerToken
      )) as {
        result?: { serverInfo?: { name?: string; version?: string }; protocolVersion?: string };
        error?: { message?: string };
      };
      if (initData.error) {
        throw new Error(initData.error.message || 'initialize rejected by MCP server.');
      }

      const toolsData = (await postExternalMcpJsonRpc(
        safety.url,
        'tools/list',
        {},
        2,
        bearerToken
      )) as { result?: { tools?: unknown[] } };

      let resources: unknown[] = [];
      try {
        const resourcesData = (await postExternalMcpJsonRpc(
          safety.url,
          'resources/list',
          {},
          3,
          bearerToken
        )) as { result?: { resources?: unknown[] } };
        if (Array.isArray(resourcesData.result?.resources)) {
          resources = resourcesData.result.resources;
        }
      } catch {
        // Optional MCP capability
      }

      res.json({
        ok: true,
        serverInfo: initData.result?.serverInfo,
        protocolVersion: initData.result?.protocolVersion,
        tools: Array.isArray(toolsData.result?.tools) ? toolsData.result.tools : [],
        resources,
        latencyMs: Date.now() - startedAt,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        latencyMs: Date.now() - startedAt,
        error: err instanceof Error ? err.message : 'External MCP connection failed.',
      });
    }
  });

  // 2f. All-in-One AI Hub Chat Endpoint (Gemini 4 Hydrogen + MCP Context)
  app.post('/api/ai-hub/chat', async (req, res) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const provider = typeof req.body?.provider === 'string' ? req.body.provider : 'gemini';
    const sceneContext = typeof req.body?.sceneContext === 'string' ? req.body.sceneContext : '';
    if (!message) {
      res.status(400).json({ error: 'Please enter a message.' });
      return;
    }

    try {
      const ai = createGeminiClient();
      const response = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Active 3D/ECE Workbench Context: ${sceneContext || 'Stark Studio 3D CAD & Electronics Lab'}
Selected AI Profile: ${provider}
User Message (Tamil or English): "${message}"

Respond clearly and concisely (max 4 sentences) in the user's language (Tamil or English). If they ask about 3D CAD modeling, PCB/ECE circuits, ESP32/Raspberry Pi firmware, or Blender/Paint 3D workflows, give accurate engineering advice and actionable steps.`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
        22000,
        'ai-hub-chat'
      );
      const reply = (response.text ?? '').trim();
      res.json({
        reply: reply || 'Command processed in Stark Studio.',
        provider,
        model: 'gemini-4-hydrogen',
      });
    } catch (err) {
      const formatted = formatGeminiApiError(err, 'AI chat request failed');
      res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // 2g. Real-Life Online ECE Component Search & SSRF-Safe Download Proxy (KiCad / GitHub Catalog)
  app.get('/api/ece-online/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const localMatches = ONLINE_REAL_ECE_CATALOG.filter((item) => {
      if (!q) return true;
      return `${item.id} ${item.name} ${item.category} ${item.voltage} ${item.description} ${item.source}`
        .toLowerCase()
        .includes(q);
    });
    res.json({
      items: localMatches,
      total: localMatches.length,
    });
  });

  app.post('/api/ece-online/download', async (req, res) => {
    const componentId = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
    const targetUrl = typeof req.body?.downloadUrl === 'string' ? req.body.downloadUrl.trim() : '';
    const catalogItem =
      ONLINE_REAL_ECE_CATALOG.find((c) => c.id === componentId) ??
      (targetUrl ? ONLINE_REAL_ECE_CATALOG.find((c) => c.downloadUrl === targetUrl) : undefined);

    if (!catalogItem && !targetUrl) {
      res.status(400).json({ error: 'Specify a valid online ECE component ID or repository URL.' });
      return;
    }

    const fetchUrl = catalogItem?.downloadUrl ?? targetUrl;
    let upstreamText = '';
    let fetchedFromRemote = false;

    if (fetchUrl && (isAllowedOpenSource3DUrl(fetchUrl) || fetchUrl.startsWith('https://raw.githubusercontent.com/'))) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const upstream = await fetch(fetchUrl, {
          signal: controller.signal,
          headers: { 'User-Agent': 'stark-hololab-ece-fetch' },
        });
        clearTimeout(timer);
        if (upstream.ok) {
          upstreamText = (await upstream.text()).slice(0, 12000);
          fetchedFromRemote = true;
        }
      } catch {
        // Upstream KiCad footprint fetch optional; verified local CAD parametric spec still returned cleanly
      }
    }

    res.json({
      component: catalogItem ?? null,
      fetchedFromRemote,
      sourceUrl: fetchUrl,
      kicadSnippet: upstreamText || null,
    });
  });

  // 2h. Live Camera 3D Object Scanner (Gemini Vision Multi-Object Segmentation & Pro Sub-Part Analyzer)
  const CAMERA_SCAN_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      sceneSummary: { type: Type.STRING, description: 'Short detection summary in English/Tamil' },
      candidates: {
        type: Type.ARRAY,
        description: 'All distinct physical objects visible in the webcam frame (1 to 5 items).',
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            label: { type: Type.STRING, description: 'Specific detected object name (e.g. Smartphone, Human Hand, Coffee Mug, PCB Board)' },
            category: { type: Type.STRING, description: 'hand | mobile | bottle | laptop | pcb | mug | glasses | gadget | prop' },
            confidence: { type: Type.NUMBER, description: '0.1 to 1.0' },
            bboxNormalized: {
              type: Type.ARRAY,
              items: { type: Type.NUMBER },
              description: '[x, y, width, height] normalized 0..1 bounding box inside frame',
            },
            aspectRatio3D: {
              type: Type.ARRAY,
              items: { type: Type.NUMBER },
              description: '[sx, sy, sz] estimated 3D proportions between 0.25 and 2.2',
            },
            primaryColor: { type: Type.STRING, description: 'Dominant hex color like #38bdf8' },
            secondaryColor: { type: Type.STRING, description: 'Accent hex color like #0f172a' },
            finish: { type: Type.STRING, description: 'glossy | matte | metallic | neon' },
            description: { type: Type.STRING },
          },
          required: [
            'id',
            'label',
            'category',
            'confidence',
            'bboxNormalized',
            'aspectRatio3D',
            'primaryColor',
            'secondaryColor',
            'finish',
            'description',
          ],
        },
      },
    },
    required: ['sceneSummary', 'candidates'],
  };

  app.post('/api/camera-scan/analyze', async (req, res) => {
    const rawImg = req.body?.image as { mimeType?: unknown; data?: unknown } | undefined;
    const rawBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const hint = typeof req.body?.hint === 'string' ? req.body.hint.trim() : '';

    let referenceImage: { mimeType: string; data: string } | undefined;
    if (
      rawImg &&
      typeof rawImg.mimeType === 'string' &&
      typeof rawImg.data === 'string' &&
      rawImg.data.length > 0 &&
      /^image\/(png|jpeg|jpg|webp)$/i.test(rawImg.mimeType)
    ) {
      referenceImage = {
        mimeType: rawImg.mimeType === 'image/jpg' ? 'image/jpeg' : rawImg.mimeType,
        data: rawImg.data,
      };
    } else if (rawBase64.startsWith('data:image/')) {
      const m = rawBase64.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/i);
      if (m) {
        referenceImage = {
          mimeType: m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase(),
          data: m[2],
        };
      }
    }

    if (!referenceImage && !hint) {
      res.status(400).json({ error: 'Provide a live camera frame or object hint to scan.' });
      return;
    }

    try {
      const result = await generateStructuredJson({
        referenceImage,
        contents: `${referenceImage ? 'Inspect this live webcam frame carefully' : 'Analyze this physical object description'} ${hint ? `(User Hint: "${hint}") ` : ''}and list EVERY clearly distinct foreground object separately (for example, if a Hand is holding a Smartphone, list BOTH "Human Hand" AND "Smartphone" as separate selectable candidates so the user can choose which one to print in 3D!).
Estimate accurate 3D proportions [sx, sy, sz], normalized 2D bounding box [x, y, w, h], exact colors, and material finish for each candidate.`,
        systemInstruction:
          'You are a precision 3D computer vision scanner. Return ONLY compact JSON listing every prominent object so the user can choose which object to scan into a multi-grid 3D CAD mesh.',
        responseSchema: CAMERA_SCAN_SCHEMA,
      });
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiApiError(err, 'Camera 3D scan analysis failed');
      console.error('[api/camera-scan/analyze]', formatted.message);
      res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // Live 3D Object Creating: captures live camera frame or uploaded photo, analyzes in 3D via Gemini Vision, and generates a multi-part 3D BlueprintModel
  const LIVE_3D_CREATE_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      analysis: {
        type: Type.OBJECT,
        properties: {
          detectedObject: { type: Type.STRING, description: 'Exact real-world object detected in the camera frame' },
          category: { type: Type.STRING, description: 'Engineering or product category' },
          materialProfile: { type: Type.STRING, description: 'Observed materials (e.g. Brushed Aluminum, Matte Polymer, Optical Glass)' },
          estimatedDimensionsCm: {
            type: Type.ARRAY,
            items: { type: Type.NUMBER },
            description: 'Estimated real-world [widthCm, heightCm, depthCm]',
          },
          confidence: { type: Type.NUMBER, description: 'Detection confidence from 0.5 to 0.99' },
          notes: { type: Type.STRING, description: 'Concise 1-sentence 3D structural observation of the captured object' },
        },
        required: ['detectedObject', 'category', 'materialProfile', 'estimatedDimensionsCm', 'confidence', 'notes'],
      },
      model: BLUEPRINT_SCHEMA,
    },
    required: ['analysis', 'model'],
  };

  app.post('/api/live-3d-create', async (req, res) => {
    const rawBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const hint = typeof req.body?.hint === 'string' ? req.body.hint.trim() : '';

    let referenceImage: { mimeType: string; data: string } | undefined;
    if (rawBase64.startsWith('data:image/')) {
      const m = rawBase64.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/i);
      if (m) {
        referenceImage = {
          mimeType: m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase(),
          data: m[2],
        };
      }
    }

    if (!referenceImage && !hint) {
      res.status(400).json({ error: 'Capture a live camera frame, upload a photo, or describe the object to create in 3D.' });
      return;
    }

    try {
      const result = await generateStructuredJson({
        referenceImage,
        contents: `${
          referenceImage
            ? 'Carefully inspect this live captured camera frame and identify the primary physical object being shown to the camera.'
            : 'Analyze this real-world object description.'
        } ${hint ? `User Hint: "${hint}". ` : ''}
Perform a complete 3D spatial reconstruction:
1. Identify the exact object, its real-world proportions in centimeters [width, height, depth], dominant colors, and materials.
2. Decompose the object into 10 to 16 authentic, individually positioned 3D CAD sub-parts (body, panels, grips, screens, lenses, buttons, wheels, blades, fasteners, etc.) centered around [0, 0, 0] with accurate relative positions, scales, PBR colors, metalness, roughness, and outward explodeOffset vectors so every part can be moved, rotated, exploded, and inspected in 3D.`,
        systemInstruction:
          'You are a real-time computer vision & 3D CAD reconstruction engineer. Return ONLY valid compact JSON matching the schema so the captured real-world object is recreated accurately in 3D.',
        responseSchema: LIVE_3D_CREATE_SCHEMA,
      });
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiApiError(err, 'Live 3D object creation failed');
      console.error('[api/live-3d-create]', formatted.message);
      res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // Server-side Google Search Grounded Reference Verification (Gemini Interactions API)
  app.post('/api/reference-search', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!query || query.length > 160) {
      res.status(400).json({ error: 'Provide a valid object or product name (1–160 characters) to search.' });
      return;
    }

    try {
      const ai = createGeminiClient();
      const prompt = `Search Google for real-world structural reference specifications of: "${query}".
Return ONLY a valid compact JSON object (no markdown fences) with these exact fields:
{
  "name": "Clean product/object name",
  "summary": "2-sentence structural description describing real proportions, silhouette, and signature details",
  "proportions": "Typical real-world dimensions or ratio (e.g. '65cm diameter × 22cm width' or '1.88m tall humanoid')",
  "recommendedArchetype": "one of: iron_man | humanoid | tire | vehicle | mechanical | object",
  "parts": ["5 to 8 key physical sub-parts visible on the real product"],
  "colors": ["3 to 4 realistic hex color codes like #18181b"],
  "materials": ["3 to 4 realistic surface materials like matte rubber, brushed alloy"],
  "parts3d": [
    { "name": "Part name", "shape": "box|sphere|cylinder|cone|torus|capsule|pyramid", "colorHex": "#18181b", "material": "matte rubber", "position": [0, 0, 0], "rotation": [0, 0, 0], "scale": [0.5, 0.5, 0.5] }
  ]
}
Include 6 to 10 accurate positioned parts in "parts3d" centered around [0, 0, 0] matching real proportions.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      let rawText = '';
      const sources: Array<{ title: string; url: string }> = [];
      const seenUrls = new Set<string>();

      for (const step of interaction.steps ?? []) {
        if (step.type !== 'model_output') continue;
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            rawText += block.text ?? '';
            for (const ann of (block as { annotations?: Array<{ type?: string; title?: string; url?: string }> }).annotations ?? []) {
              if (ann.type === 'url_citation' && typeof ann.url === 'string' && ann.url.startsWith('http')) {
                if (!seenUrls.has(ann.url)) {
                  seenUrls.add(ann.url);
                  sources.push({
                    title: typeof ann.title === 'string' && ann.title.trim() ? ann.title.trim() : new URL(ann.url).hostname,
                    url: ann.url,
                  });
                }
              }
            }
          }
        }
      }

      const jsonMatch = rawText.replace(/```json\s*/gi, '').replace(/```/g, '').match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        res.status(502).json({ error: 'Search returned an unexpected format. Please try again.' });
        return;
      }
      const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
      const validArchetypes = new Set(['iron_man', 'humanoid', 'tire', 'vehicle', 'mechanical', 'object']);
      const rawArch = typeof parsed.recommendedArchetype === 'string' ? parsed.recommendedArchetype : 'object';
      const fallbackArch = /iron\s*man|mark\s*(vi|6)/i.test(query)
        ? 'iron_man'
        : /tire|tyre|wheel/i.test(query)
          ? 'tire'
          : /human|character|hero|robot|person/i.test(query)
            ? 'humanoid'
            : 'object';

      const validShapes = new Set(['box', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'pyramid']);
      const rawParts3d = Array.isArray(parsed.parts3d) ? parsed.parts3d : [];
      const parts3d = rawParts3d
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .slice(0, 12)
        .map((p, idx) => ({
          name: typeof p.name === 'string' && p.name.trim() ? p.name.trim() : `Part ${idx + 1}`,
          shape: typeof p.shape === 'string' && validShapes.has(p.shape) ? p.shape : 'box',
          colorHex: typeof p.colorHex === 'string' && /^#[0-9a-f]{6}$/i.test(p.colorHex) ? p.colorHex : '#38bdf8',
          material: typeof p.material === 'string' ? p.material : 'metallic',
          position: Array.isArray(p.position) && p.position.length === 3 ? p.position.map(Number) : [0, 0, 0],
          rotation: Array.isArray(p.rotation) && p.rotation.length === 3 ? p.rotation.map(Number) : [0, 0, 0],
          scale: Array.isArray(p.scale) && p.scale.length === 3 ? p.scale.map(Number) : [0.4, 0.4, 0.4],
        }));

      res.json({
        query,
        name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : query,
        summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : '',
        proportions: typeof parsed.proportions === 'string' ? parsed.proportions.trim() : 'Standard 1:1 scale',
        recommendedArchetype: validArchetypes.has(rawArch) ? rawArch : fallbackArch,
        parts: Array.isArray(parsed.parts) ? parsed.parts.filter((p): p is string => typeof p === 'string').slice(0, 10) : [],
        colors: Array.isArray(parsed.colors) ? parsed.colors.filter((c): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)).slice(0, 6) : [],
        materials: Array.isArray(parsed.materials) ? parsed.materials.filter((m): m is string => typeof m === 'string').slice(0, 6) : [],
        parts3d,
        sources: sources.slice(0, 8),
      });
    } catch (err) {
      const formatted = formatGeminiApiError(err, 'Google Search reference verification failed');
      console.error('[api/reference-search]', formatted.message);
      res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // Server-side YOLO-style Detection + Tripo-style Multi-Part 3D Blueprint Analyzer
  app.post('/api/yolo-tripo-analyze', async (req, res) => {
    const rawBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const hint = typeof req.body?.hint === 'string' ? req.body.hint.trim().slice(0, 160) : '';

    let mimeType = '';
    let base64Data = '';

    if (rawBase64.startsWith('data:image/')) {
      const m = rawBase64.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/i);
      if (m) {
        mimeType = m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase();
        base64Data = m[2];
      }
    }

    if (!base64Data) {
      res.status(400).json({ error: 'Attach or upload a valid PNG/JPEG/WebP image for YOLO & Tripo 3D analysis.' });
      return;
    }

    try {
      const ai = createGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'image',
            data: base64Data,
            mime_type: mimeType as 'image/png' | 'image/jpeg' | 'image/webp',
          },
          {
            type: 'text',
            text: `Run a YOLO-style multi-part object detection pass AND a Tripo-style TRUE 3D multi-part mesh reconstruction plan on this image.${hint ? ` User hint: "${hint}".` : ''}
Detect 5 to 10 major visible parts with accurate normalized bounding boxes [x, y, w, h] in 0..1 coordinates, confidence 0.55..0.99, dominant hex color, and surface material.
For "parts", output 6 to 12 individually positioned 3D CAD sub-parts centered around [0, 0, 0] (coordinates in -1.2 to 1.2 range, scales in 0.08 to 1.4 range, rotation in radians) using shapes: box | sphere | cylinder | cone | torus | capsule | pyramid so the reconstructed object visibly matches the real silhouette and proportions of the photo! Also specify the 3D archetype and whether a humanoid skeletal rig should be attached.`,
          },
        ],
        response_format: {
          type: 'object',
          properties: {
            objectName: { type: 'string' },
            archetype: {
              type: 'string',
              enum: ['iron_man', 'humanoid', 'tire', 'vehicle', 'mechanical', 'object'],
            },
            riggable: { type: 'boolean' },
            summary: { type: 'string' },
            colors: { type: 'array', items: { type: 'string' } },
            detections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  label: { type: 'string' },
                  confidence: { type: 'number' },
                  bbox: { type: 'array', items: { type: 'number' } },
                  colorHex: { type: 'string' },
                  material: { type: 'string' },
                },
                required: ['id', 'label', 'confidence', 'bbox', 'colorHex', 'material'],
              },
            },
            parts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  shape: {
                    type: 'string',
                    enum: ['box', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'pyramid'],
                  },
                  colorHex: { type: 'string' },
                  material: { type: 'string' },
                  position: { type: 'array', items: { type: 'number' } },
                  rotation: { type: 'array', items: { type: 'number' } },
                  scale: { type: 'array', items: { type: 'number' } },
                  metalness: { type: 'number' },
                  roughness: { type: 'number' },
                  emissiveIntensity: { type: 'number' },
                },
                required: ['name', 'shape', 'colorHex', 'material', 'position', 'rotation', 'scale'],
              },
            },
          },
          required: ['objectName', 'archetype', 'riggable', 'summary', 'colors', 'detections', 'parts'],
        },
        store: false,
      });

      let textOut = '';
      for (const step of interaction.steps ?? []) {
        if (step.type !== 'model_output') continue;
        for (const block of step.content ?? []) {
          if (block.type === 'text') textOut += block.text ?? '';
        }
      }
      const jsonMatch = textOut.replace(/```json\s*/gi, '').replace(/```/g, '').match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Model returned malformed JSON for 3D analysis.');
      }
      const parsed = JSON.parse(jsonMatch[0]) as {
        objectName?: string;
        archetype?: string;
        riggable?: boolean;
        summary?: string;
        colors?: string[];
        detections?: unknown[];
        parts?: Array<{
          name: string;
          shape: 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'capsule' | 'pyramid';
          colorHex: string;
          material: string;
          position?: [number, number, number];
          rotation?: [number, number, number];
          scale?: [number, number, number];
          metalness?: number;
          roughness?: number;
          emissiveIntensity?: number;
        }>;
      };
      // Automatically snap any disconnected/floating sub-parts flush so zero parts float!
      const rawParts = Array.isArray(parsed.parts) ? parsed.parts : [];
      const snapped = snapPartsToConnectedAssembly(rawParts, 0.03);
      res.json({
        ...parsed,
        parts: snapped.parts,
        autoConnectedCount: snapped.snappedCount,
        engineUsed: typeof req.body?.engine === 'string' ? req.body.engine : 'tripo_sr',
        providerUsed: 'gemini-helium',
      });
    } catch (err) {
      const formatted = formatGeminiApiError(err, 'YOLO & Tripo 3D analysis failed');
      console.error('[api/yolo-tripo-analyze]', formatted.message);
      res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // Helper: optionally query local Ollama/Qwen endpoint safely with short timeout
  async function tryCallLocalOllama(params: {
    endpoint?: string;
    modelName: string;
    prompt: string;
    timeoutMs?: number;
  }): Promise<string | null> {
    const base = (params.endpoint || 'http://localhost:11434').replace(/\/+$/, '');
    try {
      const u = new URL(base);
      const isLocalHost =
        u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '::1';
      if (!isLocalHost || (u.protocol !== 'http:' && u.protocol !== 'https:')) {
        return null;
      }
    } catch {
      return null;
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), params.timeoutMs ?? 4500);
    try {
      const resp = await fetch(`${base}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          model: params.modelName,
          prompt: params.prompt,
          format: 'json',
          stream: false,
        }),
      });
      if (!resp.ok) return null;
      const data = (await resp.json()) as { response?: string };
      return typeof data.response === 'string' && data.response.trim() ? data.response : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  // Check if local Ollama / Qwen service is running on localhost
  app.post('/api/local-ai-status', async (req, res) => {
    const rawEndpoint =
      typeof req.body?.endpoint === 'string' && req.body.endpoint.trim()
        ? req.body.endpoint.trim().replace(/\/+$/, '')
        : 'http://localhost:11434';
    try {
      const u = new URL(rawEndpoint);
      const isLocalHost =
        u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '::1';
      if (!isLocalHost || (u.protocol !== 'http:' && u.protocol !== 'https:')) {
        res.json({
          available: false,
          models: [],
          reason: 'Local endpoint must be http://localhost:11434 or http://127.0.0.1',
        });
        return;
      }
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1600);
      const resp = await fetch(`${rawEndpoint}/api/tags`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!resp.ok) {
        res.json({ available: false, models: [], reason: `HTTP ${resp.status} from local Ollama.` });
        return;
      }
      const data = (await resp.json()) as { models?: Array<{ name?: string }> };
      const models = (data.models ?? [])
        .map((m) => (typeof m.name === 'string' ? m.name : ''))
        .filter(Boolean);
      res.json({ available: true, models, endpoint: rawEndpoint });
    } catch {
      res.json({
        available: false,
        models: [],
        reason: 'Local Ollama/Qwen not detected. Automatically using Gemini Cloud with self-healing.',
      });
    }
  });

  // Universal AI 3D Builder — creates ANY requested object with connected sharp-edged parts.
  // Supports Local Ollama/Qwen first with automatic seamless fallback to Gemini Helium!
  app.post('/api/ai-build-3d', async (req, res) => {
    const userPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 320) : '';
    const provider = typeof req.body?.provider === 'string' ? req.body.provider : 'gemini';
    const localEndpoint =
      typeof req.body?.localEndpoint === 'string' ? req.body.localEndpoint.trim() : 'http://localhost:11434';
    const customModel = typeof req.body?.localModel === 'string' ? req.body.localModel.trim() : '';

    if (!userPrompt) {
      res.status(400).json({ error: 'Please describe the 3D object you want to create.' });
      return;
    }

    const planPrompt = `You are a precision CAD & 3D mesh architect. Build a TIGHTLY CONNECTED, SHARP-EDGED multi-part 3D model for: "${userPrompt}".
Return ONLY valid JSON (no markdown):
{
  "objectName": "Clean name",
  "archetype": "one of: iron_man | humanoid | tire | car | lorry | house | vehicle | mechanical | object",
  "riggable": false,
  "summary": "1 sentence description",
  "colors": ["#hex1", "#hex2", "#hex3"],
  "parts": [
    {
      "name": "Part Name",
      "shape": "box | sphere | cylinder | cone | torus | capsule | pyramid",
      "colorHex": "#hex",
      "material": "metallic | matte | glossy | neon",
      "position": [x, y, z],
      "rotation": [rx, ry, rz],
      "scale": [sx, sy, sz],
      "emissiveIntensity": 0
    }
  ]
}
CRITICAL RULES:
- Include 8 to 14 distinct sub-parts.
- Every single part MUST physically touch/connect to its parent or neighbor — NO floating gaps!
- If the request is a sports car/sedan, set archetype="car".
- If it is a lorry/truck, set archetype="lorry".
- If it is a house/home/building, set archetype="house".
- If it is Iron Man Mark VI, set archetype="iron_man".`;

    const modelNameMap: Record<string, string> = {
      ollama_qwen: customModel || 'qwen2.5-coder:7b',
      ollama_llama: customModel || 'llama3.2:latest',
      ollama_deepseek: customModel || 'deepseek-r1:7b',
      qwen_local: customModel || 'qwen2.5:7b',
    };

    const sanitizeAndSnap = (rawJson: string, usedProvider: string, healed = false) => {
      const cleaned = rawJson.replace(/```json\s*/gi, '').replace(/```/g, '').match(/\{[\s\S]*\}/);
      if (!cleaned) return null;
      const parsed = JSON.parse(cleaned[0]) as Record<string, unknown>;
      const validShapes = new Set(['box', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'pyramid']);
      const validArch = new Set([
        'iron_man', 'humanoid', 'tire', 'car', 'lorry', 'house', 'vehicle', 'mechanical', 'object',
      ]);
      const rawParts = Array.isArray(parsed.parts) ? parsed.parts : [];
      const sanitizedParts = rawParts
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .slice(0, 14)
        .map((p, idx) => ({
          name: typeof p.name === 'string' && p.name.trim() ? p.name.trim() : `Part ${idx + 1}`,
          shape: (typeof p.shape === 'string' && validShapes.has(p.shape) ? p.shape : 'box') as
            | 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'capsule' | 'pyramid',
          colorHex:
            typeof p.colorHex === 'string' && /^#[0-9a-f]{6}$/i.test(p.colorHex)
              ? p.colorHex
              : '#38bdf8',
          material: typeof p.material === 'string' ? p.material : 'metallic',
          position: (Array.isArray(p.position) && p.position.length === 3
            ? p.position.map((n) => (Number.isFinite(Number(n)) ? Number(n) : 0))
            : [0, 0, 0]) as [number, number, number],
          rotation: (Array.isArray(p.rotation) && p.rotation.length === 3
            ? p.rotation.map((n) => (Number.isFinite(Number(n)) ? Number(n) : 0))
            : [0, 0, 0]) as [number, number, number],
          scale: (Array.isArray(p.scale) && p.scale.length === 3
            ? p.scale.map((n) => Math.max(0.06, Number.isFinite(Number(n)) ? Number(n) : 0.4))
            : [0.4, 0.4, 0.4]) as [number, number, number],
          emissiveIntensity:
            typeof p.emissiveIntensity === 'number' && Number.isFinite(p.emissiveIntensity)
              ? p.emissiveIntensity
              : 0,
        }));
      const snapped = snapPartsToConnectedAssembly(sanitizedParts, 0.03);
      const rawArch = typeof parsed.archetype === 'string' ? parsed.archetype : 'object';
      return {
        objectName:
          typeof parsed.objectName === 'string' && parsed.objectName.trim()
            ? parsed.objectName.trim()
            : userPrompt,
        archetype: validArch.has(rawArch) ? rawArch : 'object',
        riggable: Boolean(parsed.riggable),
        summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : '',
        colors: Array.isArray(parsed.colors)
          ? parsed.colors.filter((c): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c))
          : ['#38bdf8', '#94a3b8'],
        detections: [],
        parts: snapped.parts,
        snappedCount: snapped.snappedCount,
        providerUsed: usedProvider,
        healed,
      };
    };

    // 1. Try local Ollama/Qwen if requested
    let fallbackReason = '';
    if (provider in modelNameMap) {
      const localResp = await tryCallLocalOllama({
        endpoint: localEndpoint,
        modelName: modelNameMap[provider]!,
        prompt: planPrompt,
      });
      if (localResp) {
        try {
          const built = sanitizeAndSnap(localResp, `${provider} (${modelNameMap[provider]})`, false);
          if (built && built.parts.length >= 2) {
            res.json(built);
            return;
          }
          fallbackReason = 'Local model JSON lacked multi-part structure; auto-healed via Gemini.';
        } catch {
          fallbackReason = 'Local model returned invalid JSON; auto-healed via Gemini.';
        }
      } else {
        fallbackReason = 'Local Ollama/Qwen unreachable; automatically switched to Gemini Cloud.';
      }
    }

    // 2. Gemini Cloud (with built-in self-healing connectivity solver!)
    try {
      const ai = createGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: planPrompt,
        response_format: { type: 'text', mime_type: 'application/json' },
        store: false,
      });
      let textOut = '';
      for (const step of interaction.steps ?? []) {
        if (step.type !== 'model_output') continue;
        for (const block of step.content ?? []) {
          if (block.type === 'text') textOut += block.text ?? '';
        }
      }
      const built = sanitizeAndSnap(textOut, 'gemini-helium', Boolean(fallbackReason));
      if (!built || built.parts.length === 0) {
        throw new Error('Could not parse structured 3D blueprint.');
      }
      res.json({ ...built, fallbackReason: fallbackReason || undefined });
    } catch (err) {
      const formatted = formatGeminiApiError(err, 'AI 3D build failed');
      console.error('[api/ai-build-3d]', formatted.message);
      res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // AI Self-Healing Error Detector & Automatic 3D Rebuild using Gemini API
  app.post('/api/ai-self-heal', async (req, res) => {
    const errorMessage =
      typeof req.body?.errorMessage === 'string' ? req.body.errorMessage.trim().slice(0, 600) : 'Unknown 3D build error';
    const userPrompt =
      typeof req.body?.userPrompt === 'string' ? req.body.userPrompt.trim().slice(0, 260) : 'precision 3D model';
    const failedParts = Array.isArray(req.body?.parts) ? req.body.parts.slice(0, 14) : [];

    try {
      const ai = createGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `You are an autonomous 3D CAD self-healing engine.
A 3D model build encountered an error and must be diagnosed, repaired, and rebuilt cleanly.
Requested Object: "${userPrompt}"
Error Message: "${errorMessage}"
Previous Parts Snapshot (may be empty or disconnected): ${JSON.stringify(failedParts).slice(0, 2000)}

Return ONLY valid JSON:
{
  "diagnosis": "Concise 1-sentence root cause explanation",
  "fixApplied": "Concise 1-sentence description of how you fixed and reconnected the model",
  "objectName": "Repaired model name",
  "archetype": "one of: iron_man | humanoid | tire | car | lorry | house | vehicle | mechanical | object",
  "riggable": false,
  "summary": "1 sentence description",
  "colors": ["#hex1", "#hex2", "#hex3"],
  "parts": [
    {
      "name": "Connected Part",
      "shape": "box | sphere | cylinder | cone | torus | capsule | pyramid",
      "colorHex": "#hex",
      "material": "metallic | matte | glossy | neon",
      "position": [x, y, z],
      "rotation": [rx, ry, rz],
      "scale": [sx, sy, sz]
    }
  ]
}
Ensure 8 to 12 tightly connected parts with ZERO floating gaps.`,
        response_format: { type: 'text', mime_type: 'application/json' },
        store: false,
      });

      let textOut = '';
      for (const step of interaction.steps ?? []) {
        if (step.type !== 'model_output') continue;
        for (const block of step.content ?? []) {
          if (block.type === 'text') textOut += block.text ?? '';
        }
      }

      const cleaned = textOut.replace(/```json\s*/gi, '').replace(/```/g, '').match(/\{[\s\S]*\}/);
      if (!cleaned) {
        throw new Error('Self-heal response was not valid JSON.');
      }
      const parsed = JSON.parse(cleaned[0]) as Record<string, unknown>;
      const validShapes = new Set(['box', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'pyramid']);
      const validArch = new Set([
        'iron_man', 'humanoid', 'tire', 'car', 'lorry', 'house', 'vehicle', 'mechanical', 'object',
      ]);
      const rawParts = Array.isArray(parsed.parts) ? parsed.parts : [];
      const sanitized = rawParts
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .slice(0, 14)
        .map((p, idx) => ({
          name: typeof p.name === 'string' && p.name.trim() ? p.name.trim() : `Part ${idx + 1}`,
          shape: (typeof p.shape === 'string' && validShapes.has(p.shape) ? p.shape : 'box') as
            | 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'capsule' | 'pyramid',
          colorHex:
            typeof p.colorHex === 'string' && /^#[0-9a-f]{6}$/i.test(p.colorHex)
              ? p.colorHex
              : '#38bdf8',
          material: typeof p.material === 'string' ? p.material : 'metallic',
          position: (Array.isArray(p.position) && p.position.length === 3
            ? p.position.map((n) => (Number.isFinite(Number(n)) ? Number(n) : 0))
            : [0, 0, 0]) as [number, number, number],
          rotation: (Array.isArray(p.rotation) && p.rotation.length === 3
            ? p.rotation.map((n) => (Number.isFinite(Number(n)) ? Number(n) : 0))
            : [0, 0, 0]) as [number, number, number],
          scale: (Array.isArray(p.scale) && p.scale.length === 3
            ? p.scale.map((n) => Math.max(0.06, Number.isFinite(Number(n)) ? Number(n) : 0.4))
            : [0.4, 0.4, 0.4]) as [number, number, number],
        }));

      const snapped = snapPartsToConnectedAssembly(sanitized, 0.03);
      const rawArch = typeof parsed.archetype === 'string' ? parsed.archetype : 'object';
      res.json({
        healed: true,
        diagnosis: typeof parsed.diagnosis === 'string' ? parsed.diagnosis : 'Detected invalid or disconnected 3D geometry.',
        fixApplied:
          typeof parsed.fixApplied === 'string'
            ? parsed.fixApplied
            : `Rebuilt model and auto-connected ${snapped.snappedCount} joints.`,
        objectName:
          typeof parsed.objectName === 'string' && parsed.objectName.trim()
            ? parsed.objectName.trim()
            : userPrompt,
        archetype: validArch.has(rawArch) ? rawArch : 'object',
        riggable: Boolean(parsed.riggable),
        summary: typeof parsed.summary === 'string' ? parsed.summary : '',
        colors: Array.isArray(parsed.colors)
          ? parsed.colors.filter((c): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c))
          : ['#38bdf8', '#94a3b8'],
        detections: [],
        parts: snapped.parts,
        snappedCount: snapped.snappedCount,
        providerUsed: 'gemini-helium-self-heal',
      });
    } catch (err) {
      const formatted = formatGeminiApiError(err, 'AI Self-Heal rebuild failed');
      console.error('[api/ai-self-heal]', formatted.message);
      res.status(formatted.statusCode).json({ error: formatted.message });
    }
  });

  // Phase 1 S-S-M-P-C 3D Meta-Prompt Optimizer for AI-to-Blender Pipeline
  app.post('/api/optimize-3d-prompt', async (req, res) => {
    const idea = typeof req.body?.idea === 'string' ? req.body.idea.trim().slice(0, 320) : '';
    const goal = typeof req.body?.goal === 'string' ? req.body.goal.trim() : 'game_asset';
    if (!idea) {
      res.status(400).json({ error: 'Please enter a rough 3D object idea first.' });
      return;
    }

    const triTarget =
      goal === 'animated_character'
        ? '18,000 – 35,000 tris (A-pose symmetrical topology for Rigify/Mixamo)'
        : goal === 'product_render'
          ? '40,000 – 120,000 tris (high-detail bevels & studio PBR)'
          : '10,000 – 25,000 tris (clean game-ready low/mid-poly)';

    try {
      const ai = createGeminiClient();
      const interaction = await Promise.race([
        ai.interactions.create({
          model: 'gemini-helium',
          input: `Act as an expert 3D Technical Artist specializing in AI-to-3D generation (Tripo AI, Meshy, Blender).
Convert this simple object idea into a highly optimized 3D generation prompt using this exact S-S-M-P-C structure.
Target Goal: ${goal} (${triTarget})
My Object Idea: "${idea}"

Constraints:
- Single isolated 3D asset only, NO background environments, NO ground planes, NO multiple disconnected objects.
- Avoid smoke, fire, glowing particles, or glass transparency that breaks 3D meshes.
- Keep "optimizedPrompt" under 60 words as a single comma-separated paragraph.

Return ONLY valid JSON:
{
  "subject": "...",
  "style": "...",
  "materials": "...",
  "structurePose": "...",
  "lightingFraming": "...",
  "optimizedPrompt": "single comma-separated paragraph under 60 words"
}`,
          response_format: { type: 'text', mime_type: 'application/json' },
          store: false,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('optimize_timeout')), 9000)
        ),
      ]);

      let textOut = '';
      for (const step of interaction.steps ?? []) {
        if (step.type !== 'model_output') continue;
        for (const block of step.content ?? []) {
          if (block.type === 'text') textOut += block.text ?? '';
        }
      }
      const match = textOut.replace(/```json\s*/gi, '').replace(/```/g, '').match(/\{[\s\S]*\}/);
      if (!match) {
        throw new Error('Prompt optimizer returned invalid format.');
      }
      const parsed = JSON.parse(match[0]) as Record<string, unknown>;
      res.json({
        subject: typeof parsed.subject === 'string' ? parsed.subject : idea,
        style: typeof parsed.style === 'string' ? parsed.style : 'hard-surface stylized 3D asset',
        materials: typeof parsed.materials === 'string' ? parsed.materials : 'matte painted alloy, brushed metal, subtle roughness',
        structurePose: typeof parsed.structurePose === 'string' ? parsed.structurePose : 'symmetrical geometry, watertight solid mesh',
        lightingFraming: typeof parsed.lightingFraming === 'string' ? parsed.lightingFraming : 'neutral white studio lighting, centered, plain background',
        optimizedPrompt:
          typeof parsed.optimizedPrompt === 'string' && parsed.optimizedPrompt.trim()
            ? parsed.optimizedPrompt.trim()
            : `A single isolated ${idea}, ${goal === 'animated_character' ? 'symmetrical A-pose, ' : ''}clean watertight solid geometry, brushed metallic and matte PBR surfaces, centered full-object view, neutral studio lighting, plain background, no floor, no particles.`,
        triTarget,
      });
    } catch {
      // Deterministic S-S-M-P-C fallback so Phase 1 never fails with a system error!
      const isChar = goal === 'animated_character';
      res.json({
        subject: `Single isolated ${idea} with crisp distinct proportions`,
        style: goal === 'product_render' ? 'photorealistic showcase studio asset' : 'clean game-ready hard-surface 3D asset',
        materials: 'matte anodized surfaces, brushed aluminum trim, balanced PBR roughness and metallic maps',
        structurePose: isChar ? 'symmetrical A-pose, watertight solid geometry' : 'symmetrical geometry, tightly connected watertight solid mesh',
        lightingFraming: 'neutral white studio lighting, centered full-object view, plain background, no floor',
        optimizedPrompt: `A single isolated ${idea}${isChar ? ' in a symmetrical A-pose' : ''}, clean hard-surface ${goal.replace('_', ' ')} style, brushed metal and matte PBR surfaces, watertight solid geometry, crisp silhouette, centered full-object view, neutral studio lighting, plain background, no floor, no glowing particles.`,
        triTarget,
        fallbackUsed: true,
      });
    }
  });

  // Mount Vite middleware in dev, or serve built dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);

  // 3. Real-Time Bilingual (English/Tamil) Gemini Live Voice Assistant WebSocket Bridge (/api/live)
  const wss = new WebSocketServer({ server, path: '/api/live' });

  wss.on('connection', async (clientWs: WebSocket) => {
    let liveSession: {
      sendRealtimeInput: (payload: Record<string, unknown>) => void;
      sendToolResponse: (payload: Record<string, unknown>) => void;
      close: () => void;
    } | null = null;
    let clientClosed = false;
    let readySent = false;
    let errorSent = false;

    const sendToClient = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        try {
          clientWs.send(JSON.stringify(payload));
        } catch {
          // ignore broken pipe
        }
      }
    };

    const sendReadyOnce = () => {
      if (readySent || clientClosed) return;
      readySent = true;
      sendToClient({ type: 'ready' });
    };

    const sendErrorOnce = (message: string) => {
      if (errorSent || clientClosed) return;
      errorSent = true;
      sendToClient({ type: 'error', message });
    };

    // Keep WebSocket alive behind Cloud Run / reverse proxies
    const heartbeat = setInterval(() => {
      if (clientWs.readyState === WebSocket.OPEN) {
        try {
          clientWs.ping();
        } catch {
          // ignore
        }
      }
    }, 20000);

    // Register client handlers immediately BEFORE awaiting Gemini Live connect
    clientWs.on('message', (rawData) => {
      if (!liveSession || clientClosed) return;
      try {
        const msg = JSON.parse(rawData.toString()) as {
          type?: string;
          data?: string;
          text?: string;
        };
        if (msg.type === 'audio' && typeof msg.data === 'string' && msg.data.length > 0) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
          const cleanText = msg.text.trim();
          const sessionWithClientContent = liveSession as unknown as {
            sendClientContent?: (params: {
              turns: Array<{ role: string; parts: Array<{ text: string }> }>;
              turnComplete: boolean;
            }) => void;
          };
          if (typeof sessionWithClientContent.sendClientContent === 'function') {
            sessionWithClientContent.sendClientContent({
              turns: [{ role: 'user', parts: [{ text: cleanText }] }],
              turnComplete: true,
            });
          } else {
            liveSession.sendRealtimeInput({ text: cleanText });
          }
        }
      } catch (err) {
        console.error('[ws /api/live send]', extractLiveErrorMessage(err));
      }
    });

    clientWs.on('close', () => {
      clientClosed = true;
      clearInterval(heartbeat);
      try {
        liveSession?.close();
      } catch {
        // ignore close error
      }
      liveSession = null;
    });

    try {
      const ai = createGeminiClient('v1beta');
      const liveSystemInstruction =
        'You are J.A.R.V.I.S., the real-time voice engineering & editing assistant for Stark HoloLab. ' +
        'ALWAYS reply out loud with a natural, helpful 1-2 sentence spoken answer in the exact language the user speaks (Tamil or English). Never stay silent after a question or tool call. ' +
        'CRITICAL RULE: Whenever the user asks in Tamil or English to create/assemble a car ("கார் கிரியேட் பண்ணு"), ceiling/stand fan ("ஃபேன் உருவாக்கு"), door ("கதவு/டோர் கிரியேட் பண்ணு"), or house ("வீடு/ஹவுஸ் கிரியேட் பண்ணு") part-by-part, IMMEDIATELY call buildAndAssembleObject with kind: "car", "fan", "door", or "house" so every individual sub-part (tires, windows, doors, blades, walls, roof) is created separately and assembled together! For any specific brand teardown (Audi R8, Redmi Note 13, Samsung TV) or any other custom 3D object, IMMEDIATELY call createObject with a rich English prompt splitting every component down to nuts, bolts, and screws. ' +
        'When the user asks to run Blender tools (Extrude, Bevel, Subdivide, Array, Mirror, Wireframe, Shade Smooth, Separate, Join/Snap, Armature), IMMEDIATELY call runBlenderTool! ' +
        'When the user asks to add ANY animation in Tamil or English (e.g., "ஃபேன் பிளேட் சுத்துற மாதிரி அனிமேஷன் ஆட் பண்ணு", "கதவு திறந்து மூடுற மாதிரி அனிமேஷன் போடு", "டயர் சுத்து", "விண்டோ ஸ்லைடு ஆகு", "bounce", "stop animation"), IMMEDIATELY call addPartAnimation with instruction, partQuery, animationType, and speed! ' +
        'Only use switchPresetObject for the 5 built-in presets (smartphone, arc-reactor, gauntlet, helmet, turbine). ' +
        'When they ask to explode or assemble parts, call setExplodeLevel (1.0 or 0.0). ' +
        'When they ask to pull/remove or attach a part (wheel, tire, window, door, blade, wall, roof, engine, bolt, nut, screw, battery, camera, display, core, faceplate), call selectOrRemovePart. ' +
        'For instant voice editing of materials, color, scale, position, rotation, cloning, mirroring, deleting, or resetting parts (e.g., "இந்த பார்ட்டை காப்பர் மெட்டீரியலா மாத்து", "scale to 130%", "duplicate this part", "mirror part"), call voiceEditPart immediately. Use redesignPart only for open-ended creative redesigns. ' +
        'When they ask to instantly create and join/attach ANY object onto another object (e.g., "கார்ல டிஸ்ப்ளே ஜாயிண்ட் ஆட் பண்ணு", "Add display to car", "Attach solar panel to house", "ஃபிரேம்ல ஒரு பட்டன் ஆட் பண்ணு"), IMMEDIATELY call addComponentToModel with componentType, hostObjectQuery (if host is mentioned), and label! ' +
        'When they ask for Thermal Analysis, heat map, heat dissipation, or hot spots in High-Speed mode (e.g., "தெர்மல் அனாலிசிஸ் ஆன் பண்ணு", "show thermal hot spots"), IMMEDIATELY call toggleThermalAnalysis with enabled: true and speedKmh (default 320). ' +
        'When they ask to simulate driving in a city ("சிட்டில போனா எப்படி இருக்கும்"), check airflow/aerodynamics ("ஏர் ஃப்ளோ எப்படி இருக்கும்"), test high-speed damage/stress ("ஹை ஸ்பீட்ல போனா என்ன டேமேஜ் வருது"), or test how a chip/circuit works ("சிப் எப்படி ஒர்க் ஆகுதுன்னு டெஸ்ட் பண்ணு"), IMMEDIATELY call runSimulation with mode city_drive, airflow, damage_test, or chip_test (and speedKmh if mentioned). ' +
        'For instant lab actions like gravity physics, impact pulse, stress FEA heatmap, auto-rig skeleton, render fix, camera reset, or snapshot capture, call voiceLabAction. ' +
        'When they ask to activate, scan, or cycle the model, call triggerAction. ' +
        'When they ask to open hand drawing, draw 3D lines, create 3D shapes (box, square, sphere, cylinder, cone, pyramid, torus, capsule, hexPrism), toggle Axis Snap ("axis snap on/off" -> action: "toggle_axis_snap"), color/adjust drawn shapes, snap/align two selected 3D objects ("snap this", "snap", "ஸ்னாப் பண்ணு" -> action: "snap_match"), match & merge two drawn objects ("ரெண்டு ஆப்ஜெக்டையும் மேட்ச் பண்ணு" -> action: "merge_objects"), delete drawn shapes, or save created models locally ("லோக்கல்ல சேவ் பண்ணு"), IMMEDIATELY call handDrawAction! ' +
        'When they ask to wear/try on or switch hologram/realistic view, call toggleWearMode or setRenderMode.';

      let usingExtendedThinking = true;

      const buildCallbacks = () => ({
        onopen: () => {
          // Wait for setupComplete or post-connect fallback to signal ready
        },
        onmessage: (message: LiveServerMessage) => {
          if (clientClosed || clientWs.readyState !== WebSocket.OPEN) return;

          if (message.setupComplete) {
            sendReadyOnce();
          }

          const content = message.serverContent;
          if (content?.inputTranscription?.text) {
            sendToClient({
              type: 'inputTranscript',
              text: content.inputTranscription.text,
            });
          }
          if (content?.outputTranscription?.text) {
            sendToClient({
              type: 'outputTranscript',
              text: content.outputTranscription.text,
            });
          }
          if (content?.interrupted) {
            sendToClient({ type: 'interrupted' });
          }

          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              sendToClient({
                type: 'audio',
                data: part.inlineData.data,
              });
            }
          }

          // Forward Gemini tool calls straight to the 3D HoloLab client & acknowledge to Gemini
          const calls = message.toolCall?.functionCalls ?? [];
          if (calls.length > 0 && liveSession) {
            const responses = calls.map((call) => {
              sendToClient({
                type: 'toolCommand',
                command: {
                  name: call.name,
                  args: call.args ?? {},
                },
              });
              return {
                id: call.id,
                name: call.name,
                response: {
                  status: 'ok',
                  message: `Executed ${call.name} in Stark HoloLab. Please speak a brief 1-sentence confirmation answer to the user.`,
                },
                ...(usingExtendedThinking
                  ? { scheduling: FunctionResponseScheduling.WHEN_IDLE }
                  : {}),
              };
            });

            try {
              liveSession.sendToolResponse({ functionResponses: responses });
            } catch (err) {
              console.error('[ws /api/live toolResponse]', extractLiveErrorMessage(err));
            }
          }
        },
        onerror: (err: unknown) => {
          const msg = extractLiveErrorMessage(err, 'Gemini Live stream error');
          console.error('[ws /api/live onerror]', msg);
          sendErrorOnce(msg);
        },
        onclose: (ev: unknown) => {
          const closeEv = ev as { code?: number; reason?: string } | undefined;
          const code = closeEv?.code;
          const reason = closeEv?.reason?.trim();
          if (code && code !== 1000 && code !== 1005) {
            const msg = reason || `Gemini Live session closed (code ${code}).`;
            console.error('[ws /api/live onclose]', code, msg);
            sendErrorOnce(msg);
          }
          clearInterval(heartbeat);
          liveSession = null;
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.close();
          }
        },
      });

      const nonBlockingTools: FunctionDeclaration[] = LIVE_TOOLS.map((decl) => ({
        ...decl,
        behavior: Behavior.NON_BLOCKING,
      }));

      let session;
      try {
        session = await ai.live.connect({
          model: 'gemini-3.8-live-extended-thinking',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } },
            },
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            tools: [{ functionDeclarations: nonBlockingTools }],
            systemInstruction: liveSystemInstruction,
          },
          callbacks: buildCallbacks(),
        });
      } catch (primaryErr) {
        console.warn(
          '[ws /api/live] falling back to gemini-3.8-live:',
          extractLiveErrorMessage(primaryErr)
        );
        usingExtendedThinking = false;
        session = await ai.live.connect({
          model: 'gemini-3.8-live',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            tools: [{ functionDeclarations: LIVE_TOOLS }],
            systemInstruction: liveSystemInstruction,
          },
          callbacks: buildCallbacks(),
        });
      }

      if (clientClosed) {
        session.close();
        return;
      }

      liveSession = session as unknown as typeof liveSession;
      // Fallback ready signal if setupComplete fired before resolve
      setTimeout(() => {
        if (!clientClosed && !errorSent && liveSession) {
          sendReadyOnce();
        }
      }, 250);
    } catch (err) {
      const msg = extractLiveErrorMessage(err, 'Failed to connect Gemini Live');
      console.error('[ws /api/live catch]', msg);
      sendErrorOnce(msg);
      clearInterval(heartbeat);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.close();
      }
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Stark HoloLab server running at http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start Stark HoloLab server:', err);
  process.exit(1);
});
