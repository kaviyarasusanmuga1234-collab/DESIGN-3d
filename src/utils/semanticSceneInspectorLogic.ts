import type {
  BlueprintModel,
  DrawnObject3D,
  SemanticMergeMode,
  Vec3Tuple,
} from '../types/hololab';
import {
  detectSemanticMergeRelationship,
  performSemanticSmartMerge,
} from './unifiedStudioLogic';

export type SemanticNodeCategory =
  | 'vehicle'
  | 'motor'
  | 'house'
  | 'fan'
  | 'display'
  | 'pcb'
  | 'sensor'
  | 'power'
  | 'actuator'
  | 'custom';

export interface SceneInspectableNode {
  id: string;
  label: string;
  sourceKind: 'drawn_object' | 'blueprint_model' | 'virtual_ready';
  category: SemanticNodeCategory;
  position: Vec3Tuple;
  scale: Vec3Tuple;
  isMergedCompound?: boolean;
  childCount?: number;
}

export interface LogicalAssemblySuggestion {
  id: string;
  sourceId: string;
  sourceLabel: string;
  sourceCategory: SemanticNodeCategory;
  targetId: string;
  targetLabel: string;
  targetCategory: SemanticNodeCategory;
  title: string;
  rationale: string;
  mergeMode: Exclude<SemanticMergeMode, 'auto_smart'>;
  actionKind: 'merge_drawn_pair' | 'spawn_and_mount_motor_in_car' | 'attach_drawn_to_blueprint';
  distanceMeters: number;
  deltaVector: Vec3Tuple;
  alignmentScore: number; // 0 to 100
  badgeText: string;
  isPrimaryMotorCarMount?: boolean;
}

export function computeEuclideanDistance3D(a: Vec3Tuple, b: Vec3Tuple): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Number(Math.sqrt(dx * dx + dy * dy + dz * dz).toFixed(3));
}

export function computeDeltaVector3D(source: Vec3Tuple, target: Vec3Tuple): Vec3Tuple {
  return [
    Number((source[0] - target[0]).toFixed(2)),
    Number((source[1] - target[1]).toFixed(2)),
    Number((source[2] - target[2]).toFixed(2)),
  ];
}

export function classifyObjectSemanticCategory(
  name: string,
  shape = '',
  pcbVariant?: string
): SemanticNodeCategory {
  const text = `${name} ${shape} ${pcbVariant ?? ''}`.toLowerCase();
  if (/(car|chassis|vehicle|rover|truck|sedan|suv|buggy|f1|கார்)/.test(text)) {
    return 'vehicle';
  }
  if (/(fan|propeller|blade|விசிறி|ஃபேன்)/.test(text)) {
    return 'fan';
  }
  if (/(motor|engine|turbine|rotor|piston|v8|stator|மோட்டார்|என்ஜின்)/.test(text)) {
    return 'motor';
  }
  if (/(house|home|room|building|gable|arch|ஹவுஸ்|வீடு)/.test(text)) {
    return 'house';
  }
  if (/(display|screen|monitor|phone|smartphone|tv|oled|hud|டிஸ்ப்ளே)/.test(text)) {
    return 'display';
  }
  if (/(esp32|arduino|pcb|board|stm32|rpi|raspberry|microchip|\bic\b)/.test(text)) {
    return 'pcb';
  }
  if (/(battery|power|lipo|regulator|solar|cell)/.test(text)) {
    return 'power';
  }
  if (/(sensor|ultrasonic|lidar|camera|imu|radar)/.test(text)) {
    return 'sensor';
  }
  if (/(servo|wheel|arm|actuator|relay|gear)/.test(text)) {
    return 'actuator';
  }
  return 'custom';
}

export function classifyDrawnObjectCategory(obj: DrawnObject3D): SemanticNodeCategory {
  return classifyObjectSemanticCategory(obj.name, obj.shape, obj.pcbVariant);
}

export function createDefaultCarDrawnObject(position: Vec3Tuple = [-0.75, 0.35, 0]): DrawnObject3D {
  return {
    id: `drawn-car-chassis-${Date.now()}`,
    name: 'Sports Car Chassis',
    shape: 'chassisFrame',
    position,
    rotation: [0, 0, 0],
    scale: [1.8, 0.75, 2.9],
    uniformScale: 1,
    color: '#ef4444',
    finish: 'metallic',
    materialPreset: 'brushed_titanium',
    emissiveIntensity: 0.22,
    createdAt: Date.now(),
  };
}

export function createDefaultMotorDrawnObject(position: Vec3Tuple = [1.25, 0.35, 0.45]): DrawnObject3D {
  return {
    id: `drawn-brushless-motor-${Date.now() + 1}`,
    name: 'High-Torque Brushless Motor',
    shape: 'inductorCoil',
    position,
    rotation: [0, 0, 0],
    scale: [0.65, 0.58, 0.72],
    uniformScale: 1,
    color: '#38bdf8',
    finish: 'metallic',
    materialPreset: 'carbon_fiber',
    emissiveIntensity: 0.35,
    createdAt: Date.now() + 1,
  };
}

export function buildSceneInspectableNodes(params: {
  activeModel?: BlueprintModel | null;
  drawnObjects: DrawnObject3D[];
}): SceneInspectableNode[] {
  const { activeModel, drawnObjects } = params;
  const nodes: SceneInspectableNode[] = [];

  if (activeModel) {
    nodes.push({
      id: `blueprint:${activeModel.id}`,
      label: `${activeModel.name} (Stage Model)`,
      sourceKind: 'blueprint_model',
      category: classifyObjectSemanticCategory(activeModel.name, activeModel.category),
      position: [0, 0, 0],
      scale: [1.6, 1.2, 1.6],
      childCount: activeModel.parts.length,
    });
  }

  for (const obj of drawnObjects) {
    nodes.push({
      id: obj.id,
      label: obj.name || '3D Object',
      sourceKind: 'drawn_object',
      category: classifyDrawnObjectCategory(obj),
      position: obj.position,
      scale: obj.scale,
      isMergedCompound: obj.shape === 'merged',
      childCount: obj.children?.length ?? 1,
    });
  }

  return nodes;
}

function describeLogicalConnection(
  hostLabel: string,
  hostCat: SemanticNodeCategory,
  guestLabel: string,
  guestCat: SemanticNodeCategory,
  mode: Exclude<SemanticMergeMode, 'auto_smart'>,
  dist: number
): {
  title: string;
  rationale: string;
  badgeText: string;
  isPrimaryMotorCarMount: boolean;
} {
  if (mode === 'inside_engine_bay' || (hostCat === 'vehicle' && guestCat === 'motor')) {
    return {
      title: `Mount ${guestLabel} Inside ${hostLabel}`,
      rationale: `Motor is ${dist.toFixed(2)}m from ${hostLabel}. Automatically scales & seats the motor assembly inside the vehicle engine bay with a translucent cutaway hood.`,
      badgeText: 'ENGINE BAY MOUNT',
      isPrimaryMotorCarMount: true,
    };
  }
  if (mode === 'inside_ceiling' || (hostCat === 'house' && guestCat === 'fan')) {
    return {
      title: `Mount ${guestLabel} to ${hostLabel} Ceiling`,
      rationale: `Fan is ${dist.toFixed(2)}m from ${hostLabel}. Suspends rotor assembly flush under the interior ceiling with cutaway visibility.`,
      badgeText: 'CEILING FIXTURE',
      isPrimaryMotorCarMount: false,
    };
  }
  if (mode === 'inside_cockpit' || (hostCat === 'vehicle' && guestCat === 'display')) {
    return {
      title: `Integrate ${guestLabel} into ${hostLabel} Cockpit`,
      rationale: `Display is ${dist.toFixed(2)}m from ${hostLabel}. Embeds telemetry screen into the interior dashboard console.`,
      badgeText: 'COCKPIT HUD',
      isPrimaryMotorCarMount: false,
    };
  }
  if (guestCat === 'pcb' && (hostCat === 'vehicle' || hostCat === 'motor')) {
    return {
      title: `Dock ${guestLabel} onto ${hostLabel}`,
      rationale: `Controller PCB (${dist.toFixed(2)}m offset) aligns with ${hostLabel} mounting rail for direct PWM drive control.`,
      badgeText: 'ECU / PCB DOCK',
      isPrimaryMotorCarMount: false,
    };
  }
  if ((guestCat === 'sensor' || guestCat === 'power' || guestCat === 'actuator') && hostCat === 'pcb') {
    return {
      title: `Connect ${guestLabel} to ${hostLabel} Bus`,
      rationale: `Peripheral module is ${dist.toFixed(2)}m from ${hostLabel}. Co-aligns pins and locks module to the board assembly.`,
      badgeText: `${guestCat.toUpperCase()} BUS`,
      isPrimaryMotorCarMount: false,
    };
  }
  return {
    title: `Merge ${guestLabel} with ${hostLabel}`,
    rationale: `Relative distance ${dist.toFixed(2)}m. Unifies both 3D objects into a single logical assembly (${mode.replace(/_/g, ' ')}).`,
    badgeText: 'LOGICAL SNAP',
    isPrimaryMotorCarMount: false,
  };
}

export function analyzeSceneForLogicalAssemblies(params: {
  activeModel?: BlueprintModel | null;
  drawnObjects: DrawnObject3D[];
}): {
  nodes: SceneInspectableNode[];
  suggestions: LogicalAssemblySuggestion[];
} {
  const { activeModel, drawnObjects } = params;
  const nodes = buildSceneInspectableNodes({ activeModel, drawnObjects });
  const suggestions: LogicalAssemblySuggestion[] = [];
  const seenPairs = new Set<string>();

  // 1. Inspect all pairs of 3D objects in drawnObjects based on real-time 3D positions & semantic types
  for (let i = 0; i < drawnObjects.length; i++) {
    for (let j = i + 1; j < drawnObjects.length; j++) {
      const objA = drawnObjects[i];
      const objB = drawnObjects[j];

      const { host, guest, resolvedMode } = detectSemanticMergeRelationship(
        objA,
        objB,
        'auto_smart'
      );

      const hostCat = classifyDrawnObjectCategory(host);
      const guestCat = classifyDrawnObjectCategory(guest);

      let effectiveMode = resolvedMode;
      if (hostCat === 'vehicle' && guestCat === 'motor') {
        effectiveMode = 'inside_engine_bay';
      } else if (hostCat === 'house' && guestCat === 'fan') {
        effectiveMode = 'inside_ceiling';
      } else if (hostCat === 'vehicle' && guestCat === 'display') {
        effectiveMode = 'inside_cockpit';
      } else if (
        (hostCat === 'vehicle' && (guestCat === 'pcb' || guestCat === 'sensor' || guestCat === 'power')) ||
        (hostCat === 'pcb' && (guestCat === 'sensor' || guestCat === 'power' || guestCat === 'actuator'))
      ) {
        effectiveMode = 'snap_top';
      }

      const dist = computeEuclideanDistance3D(guest.position, host.position);
      const delta = computeDeltaVector3D(guest.position, host.position);

      // Compute semantic + spatial alignment score (higher when semantically paired and closer in 3D space)
      const isSemanticMatch =
        (hostCat === 'vehicle' && (guestCat === 'motor' || guestCat === 'pcb' || guestCat === 'display' || guestCat === 'sensor' || guestCat === 'power')) ||
        (hostCat === 'house' && guestCat === 'fan') ||
        (hostCat === 'pcb' && (guestCat === 'sensor' || guestCat === 'power' || guestCat === 'actuator' || guestCat === 'motor'));

      if (!isSemanticMatch && dist > 4.2 && drawnObjects.length > 3) {
        continue;
      }

      const pairKey = [host.id, guest.id].sort().join('::');
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      const baseScore = isSemanticMatch ? 98 : 86;
      const alignmentScore = Math.max(58, Math.min(99, Math.round(baseScore - dist * 8)));

      const desc = describeLogicalConnection(
        host.name,
        hostCat,
        guest.name,
        guestCat,
        effectiveMode,
        dist
      );

      suggestions.push({
        id: `assembly:${guest.id}->${host.id}`,
        sourceId: guest.id,
        sourceLabel: guest.name,
        sourceCategory: guestCat,
        targetId: host.id,
        targetLabel: host.name,
        targetCategory: hostCat,
        title: desc.title,
        rationale: desc.rationale,
        mergeMode: effectiveMode,
        actionKind: 'merge_drawn_pair',
        distanceMeters: dist,
        deltaVector: delta,
        alignmentScore,
        badgeText: desc.badgeText,
        isPrimaryMotorCarMount: desc.isPrimaryMotorCarMount,
      });
    }
  }

  // 2. Check if there is already a Car + Motor merged object or active pair
  const hasMergedMotorCar = drawnObjects.some(
    (o) =>
      o.shape === 'merged' &&
      /(car|chassis|vehicle)/i.test(o.name) &&
      /(motor|engine)/i.test(o.name)
  );
  const existingCarObj = drawnObjects.find((o) => classifyDrawnObjectCategory(o) === 'vehicle');
  const existingMotorObj = drawnObjects.find((o) => classifyDrawnObjectCategory(o) === 'motor');

  // If the user has only a Car or only a Motor or neither in drawnObjects, always surface the
  // signature Logical Assembly suggestion ("Mount Brushless Motor Inside Car Model") so it can be
  // merged with a single click at any time.
  if (!hasMergedMotorCar && !(existingCarObj && existingMotorObj)) {
    const virtualCarPos: Vec3Tuple = existingCarObj ? existingCarObj.position : [0, 0.35, 0];
    const virtualMotorPos: Vec3Tuple = existingMotorObj
      ? existingMotorObj.position
      : [1.35, 0.35, 0.45];
    const dist = computeEuclideanDistance3D(virtualMotorPos, virtualCarPos);
    const delta = computeDeltaVector3D(virtualMotorPos, virtualCarPos);

    suggestions.push({
      id: 'assembly:mount-motor-in-car',
      sourceId: existingMotorObj?.id ?? 'virtual:brushless-motor',
      sourceLabel: existingMotorObj?.name ?? 'High-Torque Brushless Motor',
      sourceCategory: 'motor',
      targetId: existingCarObj?.id ?? 'virtual:sports-car-chassis',
      targetLabel: existingCarObj?.name ?? 'Sports Car Chassis',
      targetCategory: 'vehicle',
      title: `Mount ${existingMotorObj?.name ?? 'Brushless Motor'} Inside ${existingCarObj?.name ?? 'Car Model'}`,
      rationale: `Motor (${dist.toFixed(2)}m relative offset) aligns with the front powertrain bay of ${existingCarObj?.name ?? 'Sports Car Chassis'}. Single-click merge installs the motor inside the car engine bay with a cutaway hood.`,
      mergeMode: 'inside_engine_bay',
      actionKind: 'spawn_and_mount_motor_in_car',
      distanceMeters: dist,
      deltaVector: delta,
      alignmentScore: 96,
      badgeText: 'ENGINE BAY MOUNT',
      isPrimaryMotorCarMount: true,
    });
  }

  // 3. Also check if any drawn object (like a motor, PCB, or sensor) can be logically attached to the active Blueprint stage model
  if (activeModel && drawnObjects.length > 0) {
    const modelCat = classifyObjectSemanticCategory(activeModel.name, activeModel.category);
    for (const obj of drawnObjects) {
      if (obj.shape === 'merged') continue;
      const objCat = classifyDrawnObjectCategory(obj);
      const dist = computeEuclideanDistance3D(obj.position, [0, 0, 0]);
      if (dist <= 0.15) continue; // already docked at stage origin

      if (
        (modelCat === 'vehicle' && (objCat === 'motor' || objCat === 'pcb' || objCat === 'sensor')) ||
        (modelCat === 'display' && (objCat === 'pcb' || objCat === 'power')) ||
        suggestions.length < 3
      ) {
        const delta = computeDeltaVector3D(obj.position, [0, 0, 0]);
        const score = Math.max(62, Math.min(94, Math.round(94 - dist * 10)));
        suggestions.push({
          id: `assembly:${obj.id}->blueprint:${activeModel.id}`,
          sourceId: obj.id,
          sourceLabel: obj.name,
          sourceCategory: objCat,
          targetId: `blueprint:${activeModel.id}`,
          targetLabel: activeModel.name,
          targetCategory: modelCat,
          title: `Align & Dock ${obj.name} into ${activeModel.name}`,
          rationale: `${obj.name} is ${dist.toFixed(2)}m from the active ${activeModel.name} assembly core. Single-click merge locks it into the primary chassis bay.`,
          mergeMode: objCat === 'motor' ? 'inside_engine_bay' : 'insert_inside',
          actionKind: 'attach_drawn_to_blueprint',
          distanceMeters: dist,
          deltaVector: delta,
          alignmentScore: score,
          badgeText: 'STAGE CORE DOCK',
        });
      }
    }
  }

  suggestions.sort((a, b) => {
    if (a.isPrimaryMotorCarMount && !b.isPrimaryMotorCarMount) return -1;
    if (!a.isPrimaryMotorCarMount && b.isPrimaryMotorCarMount) return 1;
    return b.alignmentScore - a.alignmentScore;
  });

  return { nodes, suggestions };
}

export function applyLogicalAssemblyMerge(params: {
  suggestion: LogicalAssemblySuggestion;
  drawnObjects: DrawnObject3D[];
}): {
  updatedDrawnObjects: DrawnObject3D[];
  mergedObject: DrawnObject3D;
  announcementTamil: string;
  announcementEnglish: string;
} {
  const { suggestion, drawnObjects } = params;

  if (suggestion.actionKind === 'merge_drawn_pair') {
    const host = drawnObjects.find((o) => o.id === suggestion.targetId);
    const guest = drawnObjects.find((o) => o.id === suggestion.sourceId);

    if (host && guest) {
      const { mergedObject, summary } = performSemanticSmartMerge(
        host,
        guest,
        suggestion.mergeMode,
        suggestion.title
      );
      const remaining = drawnObjects.filter(
        (o) => o.id !== host.id && o.id !== guest.id
      );
      return {
        updatedDrawnObjects: [...remaining, mergedObject],
        mergedObject,
        announcementTamil: suggestion.isPrimaryMotorCarMount
          ? 'மோட்டார் கார் மாடலுக்குள் வெற்றிகரமாகப் பொருத்தப்பட்டது'
          : 'பகுதி இணைக்கப்பட்டது',
        announcementEnglish: summary,
      };
    }
  }

  if (suggestion.actionKind === 'spawn_and_mount_motor_in_car') {
    const existingCar = drawnObjects.find((o) => o.id === suggestion.targetId);
    const existingMotor = drawnObjects.find((o) => o.id === suggestion.sourceId);

    const carObj = existingCar ?? createDefaultCarDrawnObject([0, 0.35, 0]);
    const motorObj = existingMotor ?? createDefaultMotorDrawnObject([1.35, 0.35, 0.45]);

    const { mergedObject, summary } = performSemanticSmartMerge(
      carObj,
      motorObj,
      'inside_engine_bay',
      'mount motor inside car engine bay'
    );

    const remaining = drawnObjects.filter(
      (o) => o.id !== carObj.id && o.id !== motorObj.id
    );

    return {
      updatedDrawnObjects: [...remaining, mergedObject],
      mergedObject,
      announcementTamil: 'மோட்டார் கார் மாடலுக்குள் வெற்றிகரமாகப் பொருத்தப்பட்டது',
      announcementEnglish: summary,
    };
  }

  // attach_drawn_to_blueprint: dock the drawn object cleanly into the active stage model's core bay
  const targetDrawn = drawnObjects.find((o) => o.id === suggestion.sourceId);
  if (targetDrawn) {
    const dockedPos: Vec3Tuple =
      suggestion.mergeMode === 'inside_engine_bay' ? [0, 0.12, 0.28] : [0, 0.15, 0];
    const dockedObject: DrawnObject3D = {
      ...targetDrawn,
      position: dockedPos,
    };
    const updatedDrawnObjects = drawnObjects.map((o) =>
      o.id === targetDrawn.id ? dockedObject : o
    );
    return {
      updatedDrawnObjects,
      mergedObject: dockedObject,
      announcementTamil: 'பகுதி இணைக்கப்பட்டது',
      announcementEnglish: `Docked ${targetDrawn.name} into ${suggestion.targetLabel} core bay.`,
    };
  }

  // Fallback
  const fallbackCar = createDefaultCarDrawnObject([0, 0.35, 0]);
  const fallbackMotor = createDefaultMotorDrawnObject([1.35, 0.35, 0.45]);
  const { mergedObject, summary } = performSemanticSmartMerge(
    fallbackCar,
    fallbackMotor,
    'inside_engine_bay'
  );
  return {
    updatedDrawnObjects: [...drawnObjects, mergedObject],
    mergedObject,
    announcementTamil: 'பகுதி இணைக்கப்பட்டது',
    announcementEnglish: summary,
  };
}
