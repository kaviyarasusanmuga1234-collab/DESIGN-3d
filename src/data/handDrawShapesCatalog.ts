import type {
  HandDrawPrimitiveType,
  HandDrawShapeFamily,
  Vec3Tuple,
} from '../types/hololab';

export interface HandDrawShapeCatalogItem {
  id: HandDrawPrimitiveType;
  family: HandDrawShapeFamily;
  label: string;
  tamilLabel: string;
  shortcut: string;
  defaultScale: Vec3Tuple;
  keywords: string;
}

export const HAND_DRAW_SHAPE_FAMILIES: readonly {
  id: HandDrawShapeFamily;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'pipes', label: 'Pipes & Tubes', shortLabel: 'Pipes' },
  { id: 'circle', label: 'Circle & Curves', shortLabel: 'Circle' },
  { id: 'rectangle', label: 'Rect & Beams', shortLabel: 'Rect' },
  { id: 'triangle', label: 'Tri & Prisms', shortLabel: 'Prism' },
  { id: 'polyhedra', label: 'Polyhedra & Stars', shortLabel: 'Poly' },
  { id: 'mechanical', label: 'Mechanical & Gears', shortLabel: 'Mech' },
  { id: 'architecture', label: 'Architecture', shortLabel: 'Arch' },
  { id: 'aerospace', label: 'Aero & Vehicle', shortLabel: 'Aero' },
  { id: 'electronics', label: 'Electronics & IC', shortLabel: 'Tech' },
  { id: 'symbols', label: 'Symbols & Organic', shortLabel: 'Design' },
] as const;

export const HAND_DRAW_SHAPES: readonly HandDrawShapeCatalogItem[] = [
  // =========================================================================
  // 1. PIPES & TUBES (14)
  // =========================================================================
  { id: 'pipe3d', family: 'pipes', label: '3D Pipe', tamilLabel: '3D பைப்', shortcut: 'P3', defaultScale: [0.68, 1.3, 0.68], keywords: 'flange tube cylinder hollow conduit' },
  { id: 'elbowPipe', family: 'pipes', label: 'Elbow Pipe', tamilLabel: 'எல்போ பைப்', shortcut: 'EL', defaultScale: [0.95, 0.95, 0.95], keywords: 'bend 90 curve corner joint' },
  { id: 'line3d', family: 'pipes', label: '3D Line', tamilLabel: '3D லைன்', shortcut: 'L', defaultScale: [1, 1, 1], keywords: 'stroke freehand path wire' },
  { id: 'tPipe', family: 'pipes', label: 'T-Junction Pipe', tamilLabel: 'டி-பைப்', shortcut: 'TP', defaultScale: [1.15, 0.9, 0.72], keywords: 'tee branch splitter plumbing' },
  { id: 'crossPipe', family: 'pipes', label: '4-Way Cross Pipe', tamilLabel: 'கிராஸ் பைப்', shortcut: 'XP', defaultScale: [1.15, 1.15, 0.72], keywords: 'four way hub manifold junction' },
  { id: 'uBendPipe', family: 'pipes', label: 'U-Bend Pipe', tamilLabel: 'யூ-பெண்ட்', shortcut: 'UB', defaultScale: [0.95, 1.05, 0.55], keywords: '180 return loop trap hairpin' },
  { id: 'yJunctionPipe', family: 'pipes', label: 'Y-Splitter Pipe', tamilLabel: 'ஒய்-பைப்', shortcut: 'YP', defaultScale: [1.05, 1.15, 0.68], keywords: 'wye fork dual exhaust' },
  { id: 'sCurvePipe', family: 'pipes', label: 'S-Curve Pipe', tamilLabel: 'எஸ்-பைப்', shortcut: 'SC', defaultScale: [1.1, 1.05, 0.58], keywords: 'offset serpentine conduit exhaust' },
  { id: 'flangedReducer', family: 'pipes', label: 'Pipe Reducer', tamilLabel: 'ரெடியூசர்', shortcut: 'PR', defaultScale: [0.85, 1.15, 0.85], keywords: 'tapered funnel adapter coupler' },
  { id: 'manifoldPipe', family: 'pipes', label: '4-Port Manifold', tamilLabel: 'மேனிபோல்ட்', shortcut: 'MF', defaultScale: [1.35, 0.78, 0.68], keywords: 'header intake distributor block' },
  { id: 'coilPipe', family: 'pipes', label: 'Helical Coil Pipe', tamilLabel: 'காயில் பைப்', shortcut: 'HC', defaultScale: [0.88, 1.25, 0.88], keywords: 'heat exchanger spiral radiator' },
  { id: 'ventDuct', family: 'pipes', label: 'HVAC Vent Duct', tamilLabel: 'வென்ட் டக்ட்', shortcut: 'VD', defaultScale: [1.15, 0.72, 1.25], keywords: 'air duct rectangular louver' },
  { id: 'hexPipe', family: 'pipes', label: 'Hex Hollow Pipe', tamilLabel: 'ஹெக்ஸ் பைப்', shortcut: 'HP', defaultScale: [0.82, 0.82, 1.2], keywords: 'hexagonal sleeve tube conduit' },
  { id: 'octPipe', family: 'pipes', label: 'Octagon Pipe', tamilLabel: 'ஆக்டகன் பைப்', shortcut: 'OP', defaultScale: [0.84, 0.84, 1.2], keywords: 'octagonal conduit duct sleeve' },

  // =========================================================================
  // 2. CIRCLE & CURVES (12)
  // =========================================================================
  { id: 'circlePipe', family: 'circle', label: 'Circle Pipe', tamilLabel: 'சர்க்கிள் பைப்', shortcut: 'CP', defaultScale: [0.92, 0.92, 0.72], keywords: 'ring hollow cylinder duct collar' },
  { id: 'circleLine', family: 'circle', label: 'Circle Line', tamilLabel: 'சர்க்கிள் லைன்', shortcut: 'CL', defaultScale: [1.05, 1.05, 1.05], keywords: 'hoop loop ring halo' },
  { id: 'cylinder', family: 'circle', label: 'Cylinder', tamilLabel: 'சிலிண்டர்', shortcut: 'C', defaultScale: [0.68, 1.08, 0.68], keywords: 'rod drum column tube' },
  { id: 'sphere', family: 'circle', label: 'Sphere', tamilLabel: 'ஸ்பியர்', shortcut: 'O', defaultScale: [0.75, 0.75, 0.75], keywords: 'ball orb globe round' },
  { id: 'torus', family: 'circle', label: 'Torus', tamilLabel: 'டோரஸ்', shortcut: 'T', defaultScale: [0.88, 0.88, 0.88], keywords: 'donut ring tire arc reactor' },
  { id: 'capsule', family: 'circle', label: 'Capsule', tamilLabel: 'கேப்சூல்', shortcut: 'U', defaultScale: [0.58, 1.05, 0.58], keywords: 'pill stadium rounded cylinder' },
  { id: 'cone', family: 'circle', label: 'Cone', tamilLabel: 'கோன்', shortcut: 'N', defaultScale: [0.78, 1.1, 0.78], keywords: 'funnel spire tip pointer' },
  { id: 'hemisphere', family: 'circle', label: 'Hemisphere', tamilLabel: 'அரைக்கோளம்', shortcut: 'HM', defaultScale: [0.95, 0.55, 0.95], keywords: 'half sphere bowl dome cap' },
  { id: 'ellipsoid', family: 'circle', label: 'Ellipsoid Egg', tamilLabel: 'நீள்வட்டம்', shortcut: 'EP', defaultScale: [0.72, 1.08, 0.72], keywords: 'oval egg pod spheroid' },
  { id: 'frustum', family: 'circle', label: 'Truncated Cone', tamilLabel: 'ஃபிரஸ்டம்', shortcut: 'FR', defaultScale: [0.88, 0.95, 0.88], keywords: 'frustum lamp shade hopper' },
  { id: 'discRing', family: 'circle', label: 'Flat Disc Ring', tamilLabel: 'டிஸ்க் ரிங்', shortcut: 'DR', defaultScale: [1.1, 0.16, 1.1], keywords: 'record platter washer disk' },
  { id: 'torusKnot', family: 'circle', label: 'Torus Knot', tamilLabel: 'டோரஸ் நாட்', shortcut: 'TK', defaultScale: [0.95, 0.95, 0.95], keywords: 'trefoil sculpture braided loop' },

  // =========================================================================
  // 3. RECTANGLE & STRUCTURAL (12)
  // =========================================================================
  { id: 'box', family: 'rectangle', label: 'Box Cube', tamilLabel: 'பாக்ஸ்', shortcut: 'B', defaultScale: [0.85, 0.85, 0.85], keywords: 'cube block brick solid' },
  { id: 'square', family: 'rectangle', label: 'Square Plate', tamilLabel: 'ஸ்கொயர்', shortcut: 'Q', defaultScale: [1.1, 0.1, 1.1], keywords: 'tile slab platform panel base' },
  { id: 'rectPipe', family: 'rectangle', label: 'Rect Pipe', tamilLabel: 'ரெக்ட் பைப்', shortcut: 'RP', defaultScale: [0.82, 0.82, 1.25], keywords: 'hollow square box tube duct' },
  { id: 'rectBeam', family: 'rectangle', label: 'Structural I-Beam', tamilLabel: 'ரெக்ட் பீம்', shortcut: 'RB', defaultScale: [0.65, 0.65, 1.45], keywords: 'steel girder h-beam joist' },
  { id: 'rectFrame', family: 'rectangle', label: 'Rect Frame', tamilLabel: 'ரெக்ட் பிரேம்', shortcut: 'RF', defaultScale: [1.15, 0.9, 0.25], keywords: 'border picture screen bezel' },
  { id: 'chamferCube', family: 'rectangle', label: 'Chamfered Block', tamilLabel: 'சாம்ஃபர் கியூப்', shortcut: 'CC', defaultScale: [0.88, 0.88, 0.88], keywords: 'bevel octagon die chamfer' },
  { id: 'lBracket', family: 'rectangle', label: 'L-Angle Bracket', tamilLabel: 'எல்-பிராக்கெட்', shortcut: 'LB', defaultScale: [0.9, 0.9, 0.6], keywords: 'corner brace angle iron mount' },
  { id: 'uChannel', family: 'rectangle', label: 'U-Channel Rail', tamilLabel: 'யூ-சேனல்', shortcut: 'UC', defaultScale: [0.82, 0.58, 1.35], keywords: 'trough track rail steel strut' },
  { id: 'tBeam', family: 'rectangle', label: 'T-Section Beam', tamilLabel: 'டி-பீம்', shortcut: 'TB', defaultScale: [0.86, 0.72, 1.35], keywords: 'tee rail structural steel' },
  { id: 'cPurlin', family: 'rectangle', label: 'C-Channel Purlin', tamilLabel: 'சி-சேனல்', shortcut: 'CG', defaultScale: [0.76, 0.68, 1.35], keywords: 'lipped channel framing girder' },
  { id: 'trussBar', family: 'rectangle', label: '3D Lattice Truss', tamilLabel: 'டிரஸ் பார்', shortcut: 'TR', defaultScale: [0.58, 0.58, 1.65], keywords: 'scaffold tower bridge gantry' },
  { id: 'slottedPlate', family: 'rectangle', label: 'Slotted Mount Plate', tamilLabel: 'ஸ்லாட் பிளேட்', shortcut: 'SP', defaultScale: [1.2, 0.14, 0.78], keywords: 'mounting bracket flange plate' },

  // =========================================================================
  // 4. TRIANGLE & PRISMS (12)
  // =========================================================================
  { id: 'triPrism', family: 'triangle', label: 'Tri Prism', tamilLabel: 'ட்ரையாங்கிள் பிரிசம்', shortcut: 'T3', defaultScale: [0.88, 0.88, 1.05], keywords: 'triangular wedge tent roof' },
  { id: 'triPipe', family: 'triangle', label: 'Tri Pipe', tamilLabel: 'ட்ரையாங்கிள் பைப்', shortcut: 'TD', defaultScale: [0.9, 0.9, 1.15], keywords: 'hollow triangle duct frame' },
  { id: 'pyramid', family: 'triangle', label: 'Square Pyramid', tamilLabel: 'பிரமிட்', shortcut: 'PY', defaultScale: [0.9, 0.95, 0.9], keywords: 'egyptian apex four sided' },
  { id: 'tetrahedron', family: 'triangle', label: 'Tetrahedron', tamilLabel: 'டெட்ராஹெட்ரான்', shortcut: 'TE', defaultScale: [0.92, 0.92, 0.92], keywords: 'platonic 4-face d4 dice' },
  { id: 'hexPrism', family: 'triangle', label: 'Hex Prism', tamilLabel: 'ஹெக்ஸ்', shortcut: 'H6', defaultScale: [0.84, 0.68, 0.84], keywords: 'hexagon 6-sided honeycomb' },
  { id: 'wedgeRamp', family: 'triangle', label: 'Right Wedge Ramp', tamilLabel: 'வெட்ஜ் ராம்ப்', shortcut: 'WR', defaultScale: [1.05, 0.62, 0.86], keywords: 'slope incline doorstop ramp' },
  { id: 'pentPrism', family: 'triangle', label: 'Pentagon Prism', tamilLabel: 'பென்டகன்', shortcut: 'P5', defaultScale: [0.86, 0.76, 0.86], keywords: '5-sided polygon column' },
  { id: 'octPrism', family: 'triangle', label: 'Octagon Prism', tamilLabel: 'ஆக்டகன்', shortcut: 'O8', defaultScale: [0.88, 0.74, 0.88], keywords: '8-sided stop sign pillar' },
  { id: 'decPrism', family: 'triangle', label: 'Decagon Prism', tamilLabel: 'டெககன்', shortcut: 'D0', defaultScale: [0.88, 0.74, 0.88], keywords: '10-sided column drum' },
  { id: 'pentPyramid', family: 'triangle', label: 'Pentagon Pyramid', tamilLabel: 'பென்ட பிரமிட்', shortcut: 'PP', defaultScale: [0.9, 0.98, 0.9], keywords: '5-sided spire apex' },
  { id: 'hexPyramid', family: 'triangle', label: 'Hexagon Pyramid', tamilLabel: 'ஹெக்ஸ் பிரமிட்', shortcut: 'HX', defaultScale: [0.9, 0.98, 0.9], keywords: '6-sided spire turret' },
  { id: 'bipyramid', family: 'triangle', label: 'Hex Bipyramid', tamilLabel: 'பைபிரமிட்', shortcut: 'BP', defaultScale: [0.76, 1.25, 0.76], keywords: 'crystal plumbob spindle dual' },

  // =========================================================================
  // 5. POLYHEDRA & STARS (12)
  // =========================================================================
  { id: 'octahedron', family: 'polyhedra', label: 'Octahedron', tamilLabel: 'ஆக்டாஹெட்ரான்', shortcut: 'OC', defaultScale: [0.88, 0.88, 0.88], keywords: 'platonic 8-face d8 crystal' },
  { id: 'dodecahedron', family: 'polyhedra', label: 'Dodecahedron', tamilLabel: 'டோடெகாஹெட்ரான்', shortcut: 'DD', defaultScale: [0.88, 0.88, 0.88], keywords: 'platonic 12-face d12 pentagon' },
  { id: 'icosahedron', family: 'polyhedra', label: 'Icosahedron', tamilLabel: 'ஐகோசாஹெட்ரான்', shortcut: 'IC', defaultScale: [0.88, 0.88, 0.88], keywords: 'platonic 20-face d20 sphere' },
  { id: 'geodesicDome', family: 'polyhedra', label: 'Geodesic Dome', tamilLabel: 'ஜியோடெசிக் டோம்', shortcut: 'GD', defaultScale: [1.1, 0.65, 1.1], keywords: 'buckyball habitat dome greenhouse' },
  { id: 'rhombicPrism', family: 'polyhedra', label: 'Rhombic Prism', tamilLabel: 'ரோம்பிக் பிரிசம்', shortcut: 'RH', defaultScale: [0.88, 0.85, 0.88], keywords: 'diamond kite parallelogram' },
  { id: 'crystalSpire', family: 'polyhedra', label: 'Quartz Crystal', tamilLabel: 'கிரிஸ்டல்', shortcut: 'QZ', defaultScale: [0.58, 1.38, 0.58], keywords: 'gem shard energy kyber spire' },
  { id: 'star4', family: 'polyhedra', label: '4-Point Star', tamilLabel: '4-முனை ஸ்டார்', shortcut: 'S4', defaultScale: [1.0, 1.0, 0.28], keywords: 'sparkle compass ninja shuriken' },
  { id: 'star5', family: 'polyhedra', label: '5-Point Star', tamilLabel: '5-முனை ஸ்டார்', shortcut: 'S5', defaultScale: [1.0, 1.0, 0.28], keywords: 'pentagram badge award emblem' },
  { id: 'star6', family: 'polyhedra', label: '6-Point Star', tamilLabel: '6-முனை ஸ்டார்', shortcut: 'S6', defaultScale: [1.0, 1.0, 0.28], keywords: 'hexagram snowflake burst' },
  { id: 'star8', family: 'polyhedra', label: '8-Point Star', tamilLabel: '8-முனை ஸ்டார்', shortcut: 'S8', defaultScale: [1.0, 1.0, 0.28], keywords: 'octagram sunburst medal' },
  { id: 'diamondGem', family: 'polyhedra', label: 'Cut Diamond Gem', tamilLabel: 'வைரம்', shortcut: 'DG', defaultScale: [0.88, 0.78, 0.88], keywords: 'jewel brilliant facet ruby' },
  { id: 'twistedPrism', family: 'polyhedra', label: 'Twisted Tower', tamilLabel: 'முறுக்கு கோபுரம்', shortcut: 'TW', defaultScale: [0.76, 1.32, 0.76], keywords: 'spiral sculpture helix skyscraper' },

  // =========================================================================
  // 6. MECHANICAL & GEARS (14)
  // =========================================================================
  { id: 'spurGear', family: 'mechanical', label: 'Spur Gear', tamilLabel: 'ஸ்பர் கியர்', shortcut: 'SG', defaultScale: [1.05, 1.05, 0.28], keywords: 'cog wheel sprocket teeth transmission' },
  { id: 'bevelGear', family: 'mechanical', label: 'Bevel Gear', tamilLabel: 'பெவல் கியர்', shortcut: 'BG', defaultScale: [1.0, 0.52, 1.0], keywords: 'conical differential drive pinion' },
  { id: 'internalRingGear', family: 'mechanical', label: 'Ring Gear', tamilLabel: 'ரிங் கியர்', shortcut: 'RG', defaultScale: [1.15, 1.15, 0.28], keywords: 'planetary outer gear ring' },
  { id: 'hexBolt', family: 'mechanical', label: 'Hex Bolt', tamilLabel: 'ஹெக்ஸ் போல்ட்', shortcut: 'HB', defaultScale: [0.58, 1.15, 0.58], keywords: 'screw fastener hardware stud' },
  { id: 'hexNut', family: 'mechanical', label: 'Hex Nut', tamilLabel: 'ஹெக்ஸ் நட்', shortcut: 'HN', defaultScale: [0.76, 0.34, 0.76], keywords: 'fastener threaded collar hardware' },
  { id: 'flatWasher', family: 'mechanical', label: 'Machined Washer', tamilLabel: 'வாஷர்', shortcut: 'FW', defaultScale: [0.92, 0.14, 0.92], keywords: 'spacer shim gasket ring' },
  { id: 'ballBearing', family: 'mechanical', label: 'Ball Bearing', tamilLabel: 'பால் பேரிங்', shortcut: 'BB', defaultScale: [1.0, 1.0, 0.36], keywords: 'roller raceway hub mechanical' },
  { id: 'coilSpring', family: 'mechanical', label: 'Coil Spring', tamilLabel: 'காயில் ஸ்பிரிங்', shortcut: 'CS', defaultScale: [0.68, 1.25, 0.68], keywords: 'suspension shock helix compression' },
  { id: 'pistonHead', family: 'mechanical', label: 'Engine Piston', tamilLabel: 'பிஸ்டன்', shortcut: 'PI', defaultScale: [0.78, 1.05, 0.78], keywords: 'cylinder motor combustion rod' },
  { id: 'camLobe', family: 'mechanical', label: 'Camshaft Lobe', tamilLabel: 'கேம் லோப்', shortcut: 'CL', defaultScale: [0.95, 1.05, 0.32], keywords: 'eccentric valve actuator oval' },
  { id: 'pulleyWheel', family: 'mechanical', label: 'Grooved Pulley', tamilLabel: 'புல்லி', shortcut: 'PW', defaultScale: [1.0, 0.38, 1.0], keywords: 'sheave belt wheel hoist' },
  { id: 'flywheel', family: 'mechanical', label: 'Spoked Flywheel', tamilLabel: 'ஃபிளைவீல்', shortcut: 'FL', defaultScale: [1.12, 0.34, 1.12], keywords: 'inertia wheel clutch rotor' },
  { id: 'turbineRotor', family: 'mechanical', label: 'Turbine Rotor', tamilLabel: 'டர்பைன் ரோட்டார்', shortcut: 'TU', defaultScale: [1.15, 0.45, 1.15], keywords: 'impeller jet fan blades compressor' },
  { id: 'threadedShaft', family: 'mechanical', label: 'Threaded Shaft', tamilLabel: 'திரெட்டட் ஷாஃப்ட்', shortcut: 'TS', defaultScale: [0.42, 1.4, 0.42], keywords: 'leadscrew spindle axle rod' },

  // =========================================================================
  // 7. ARCHITECTURE & CIVIL (12)
  // =========================================================================
  { id: 'archway', family: 'architecture', label: 'Roman Archway', tamilLabel: 'ரோமன் ஆர்ச்', shortcut: 'AR', defaultScale: [1.15, 1.15, 0.45], keywords: 'gate doorway bridge portal vault' },
  { id: 'gothicArch', family: 'architecture', label: 'Gothic Arch', tamilLabel: 'கோதிக் ஆர்ச்', shortcut: 'GA', defaultScale: [1.05, 1.28, 0.42], keywords: 'pointed cathedral lancet window' },
  { id: 'romanColumn', family: 'architecture', label: 'Fluted Column', tamilLabel: 'தூண்', shortcut: 'RC', defaultScale: [0.58, 1.48, 0.58], keywords: 'pillar doric pedestal temple' },
  { id: 'staircase', family: 'architecture', label: 'Step Staircase', tamilLabel: 'படிக்கட்டு', shortcut: 'ST', defaultScale: [1.05, 0.95, 1.15], keywords: 'steps stairs flight riser' },
  { id: 'spiralStairs', family: 'architecture', label: 'Spiral Staircase', tamilLabel: 'சுழல் படிக்கட்டு', shortcut: 'SS', defaultScale: [1.05, 1.45, 1.05], keywords: 'helical tower steps winding' },
  { id: 'domeRoof', family: 'architecture', label: 'Cupola Dome Roof', tamilLabel: 'குவிமாடம்', shortcut: 'DM', defaultScale: [1.15, 0.85, 1.15], keywords: 'observatory rotunda mosque pavilion' },
  { id: 'gableRoof', family: 'architecture', label: 'Gable House Roof', tamilLabel: 'கூரை', shortcut: 'GR', defaultScale: [1.25, 0.65, 1.35], keywords: 'pitched roof eaves barn house' },
  { id: 'bridgeDeck', family: 'architecture', label: 'Arch Bridge Span', tamilLabel: 'பாலம்', shortcut: 'BR', defaultScale: [1.65, 0.68, 0.65], keywords: 'viaduct overpass span deck' },
  { id: 'balustrade', family: 'architecture', label: 'Balcony Railing', tamilLabel: 'கைப்பிடி', shortcut: 'BL', defaultScale: [1.45, 0.62, 0.24], keywords: 'fence railing parapet guard' },
  { id: 'windowFrame', family: 'architecture', label: 'Mullion Window', tamilLabel: 'ஜன்னல்', shortcut: 'WF', defaultScale: [1.05, 1.2, 0.22], keywords: 'casement glass sash pane' },
  { id: 'parapetWall', family: 'architecture', label: 'Castle Battlement', tamilLabel: 'கோட்டை சுவர்', shortcut: 'PA', defaultScale: [1.4, 0.78, 0.34], keywords: 'crenellation fortress parapet wall' },
  { id: 'obelisk', family: 'architecture', label: 'Monument Obelisk', tamilLabel: 'நினைவுத்தூண்', shortcut: 'OB', defaultScale: [0.52, 1.65, 0.52], keywords: 'monolith spire tower monument' },

  // =========================================================================
  // 8. AEROSPACE & VEHICLES (12)
  // =========================================================================
  { id: 'airfoilWing', family: 'aerospace', label: 'Airfoil Wing', tamilLabel: 'விமான இறக்கை', shortcut: 'AW', defaultScale: [1.6, 0.26, 0.72], keywords: 'plane naca blade aero lift' },
  { id: 'rocketNose', family: 'aerospace', label: 'Rocket Nosecone', tamilLabel: 'ராக்கெட் முனை', shortcut: 'RN', defaultScale: [0.68, 1.35, 0.68], keywords: 'ogive missile fairing spacecraft' },
  { id: 'thrusterNozzle', family: 'aerospace', label: 'Rocket Nozzle', tamilLabel: 'த்ரஸ்டர்', shortcut: 'TN', defaultScale: [0.85, 1.15, 0.85], keywords: 'bell engine exhaust jet thruster' },
  { id: 'fuselageTube', family: 'aerospace', label: 'Jet Fuselage', tamilLabel: 'விமான உடல்', shortcut: 'FT', defaultScale: [0.68, 0.68, 1.75], keywords: 'aircraft hull body cabin pod' },
  { id: 'tailFin', family: 'aerospace', label: 'Swept Tail Fin', tamilLabel: 'வால் துடுப்பு', shortcut: 'TF', defaultScale: [0.16, 1.1, 0.95], keywords: 'stabilizer rudder vertical shark' },
  { id: 'propellerBlade', family: 'aerospace', label: '4-Blade Propeller', tamilLabel: 'புரொப்பல்லர்', shortcut: 'PB', defaultScale: [1.45, 0.28, 1.45], keywords: 'drone rotor quadcopter fan' },
  { id: 'radarDish', family: 'aerospace', label: 'Parabolic Radar Dish', tamilLabel: 'ரேடார் டிஷ்', shortcut: 'RD', defaultScale: [1.15, 0.72, 1.15], keywords: 'satellite antenna parabola bowl' },
  { id: 'solarPanel', family: 'aerospace', label: 'Solar Array Wing', tamilLabel: 'சோலார் பேனல்', shortcut: 'SO', defaultScale: [1.55, 0.14, 0.85], keywords: 'photovoltaic satellite wing grid' },
  { id: 'alloyWheel', family: 'aerospace', label: 'Car Alloy Wheel', tamilLabel: 'அலாய் சக்கரம்', shortcut: 'AL', defaultScale: [1.05, 1.05, 0.44], keywords: 'car tire rim spoke automotive' },
  { id: 'spoilerWing', family: 'aerospace', label: 'GT Car Spoiler', tamilLabel: 'கார் ஸ்பாய்லர்', shortcut: 'SW', defaultScale: [1.45, 0.42, 0.55], keywords: 'car rear wing downforce race' },
  { id: 'rollCage', family: 'aerospace', label: 'Tubular Roll Cage', tamilLabel: 'ரோல் கேஜ்', shortcut: 'RL', defaultScale: [1.2, 0.82, 1.35], keywords: 'buggy chassis frame tubular safety' },
  { id: 'chassisFrame', family: 'aerospace', label: 'Vehicle Chassis', tamilLabel: 'சேசிஸ் பிரேம்', shortcut: 'CF', defaultScale: [1.05, 0.28, 1.65], keywords: 'car underbody ladder platform base' },

  // =========================================================================
  // 9. ELECTRONICS & TECH (10)
  // =========================================================================
  { id: 'microchipIc', family: 'electronics', label: 'Microchip IC', tamilLabel: 'மைக்ரோசிப்', shortcut: 'MC', defaultScale: [0.95, 0.24, 0.95], keywords: 'cpu processor chip pins qfp' },
  { id: 'heatsinkFin', family: 'electronics', label: 'Finned Heatsink', tamilLabel: 'ஹீட்சிங்க்', shortcut: 'HS', defaultScale: [1.1, 0.58, 0.95], keywords: 'cooling aluminum radiator fins' },
  { id: 'capacitorCan', family: 'electronics', label: 'Capacitor Can', tamilLabel: 'கெப்பாசிட்டர்', shortcut: 'CA', defaultScale: [0.58, 1.05, 0.58], keywords: 'electrolytic cylinder electronic' },
  { id: 'ledDiode', family: 'electronics', label: 'LED Dome Diode', tamilLabel: 'எல்இடி', shortcut: 'LD', defaultScale: [0.56, 1.05, 0.56], keywords: 'light bulb indicator emitter' },
  { id: 'pcbBoard', family: 'electronics', label: 'PCB Circuit Board', tamilLabel: 'சர்க்யூட் போர்டு', shortcut: 'PC', defaultScale: [1.35, 0.14, 0.95], keywords: 'motherboard arduino circuit display' },
  { id: 'inductorCoil', family: 'electronics', label: 'Toroid Inductor', tamilLabel: 'இண்டக்டர்', shortcut: 'IN', defaultScale: [0.95, 0.95, 0.42], keywords: 'choke ferrite copper winding coil' },
  { id: 'usbConnector', family: 'electronics', label: 'USB-C Port Shell', tamilLabel: 'யுஎஸ்பி போர்ட்', shortcut: 'US', defaultScale: [0.85, 0.36, 0.95], keywords: 'plug socket port charger header' },
  { id: 'batteryCell', family: 'electronics', label: '18650 Battery Cell', tamilLabel: 'பேட்டரி செல்', shortcut: 'BT', defaultScale: [0.52, 1.25, 0.52], keywords: 'lithium power cell energy' },
  { id: 'antennaMast', family: 'electronics', label: 'Dipole Antenna', tamilLabel: 'ஆண்டெனா', shortcut: 'AN', defaultScale: [0.85, 1.45, 0.45], keywords: 'signal tower radio telemetry wifi' },
  { id: 'sensorLens', family: 'electronics', label: 'Camera Optical Lens', tamilLabel: 'கேமரா லென்ஸ்', shortcut: 'SL', defaultScale: [0.92, 0.92, 0.78], keywords: 'lidar optic barrel aperture sensor' },

  // =========================================================================
  // 10. SYMBOLS & ORGANIC (10)
  // =========================================================================
  { id: 'heart3d', family: 'symbols', label: '3D Heart', tamilLabel: 'இதயம்', shortcut: 'HT', defaultScale: [0.95, 0.95, 0.38], keywords: 'love organ emblem valentine' },
  { id: 'arrow3d', family: 'symbols', label: '3D Pointer Arrow', tamilLabel: 'அம்புக்குறி', shortcut: 'AW', defaultScale: [1.25, 0.65, 0.28], keywords: 'direction vector sign indicator' },
  { id: 'plusCross', family: 'symbols', label: '3D Plus Cross', tamilLabel: 'கூட்டல் குறி', shortcut: 'PL', defaultScale: [0.95, 0.95, 0.32], keywords: 'medical add swiss cross hub' },
  { id: 'chevron3d', family: 'symbols', label: 'Chevron Wing', tamilLabel: 'செவ்ரான்', shortcut: 'CV', defaultScale: [1.1, 0.72, 0.28], keywords: 'rank arrow stripe emblem v-shape' },
  { id: 'crescentMoon', family: 'symbols', label: 'Crescent Moon', tamilLabel: 'பிறை நிலவு', shortcut: 'CM', defaultScale: [0.95, 1.0, 0.3], keywords: 'lunar sickle arc emblem' },
  { id: 'shieldCrest', family: 'symbols', label: 'Armor Shield', tamilLabel: 'கவசம்', shortcut: 'SH', defaultScale: [0.92, 1.15, 0.28], keywords: 'emblem crest badge captain defense' },
  { id: 'hourglass', family: 'symbols', label: 'Hourglass Vase', tamilLabel: 'மணற்கடிகாரம்', shortcut: 'HG', defaultScale: [0.76, 1.25, 0.76], keywords: 'timer hyperboloid waist sculpture' },
  { id: 'mobiusLoop', family: 'symbols', label: 'Mobius Ribbon', tamilLabel: 'மோபியஸ் லூப்', shortcut: 'ML', defaultScale: [1.05, 0.65, 1.05], keywords: 'infinity twist loop topology' },
  { id: 'waveRibbon', family: 'symbols', label: '3D Sine Wave', tamilLabel: 'அலை வடிவம்', shortcut: 'WV', defaultScale: [1.45, 0.65, 0.48], keywords: 'audio ripple frequency acoustic' },
  { id: 'helixDouble', family: 'symbols', label: 'DNA Double Helix', tamilLabel: 'டிஎன்ஏ ஹெலிக்ஸ்', shortcut: 'DN', defaultScale: [0.72, 1.45, 0.72], keywords: 'dna spiral bio strand molecule' },
] as const;

export const SHAPE_CATALOG_BY_ID: ReadonlyMap<
  HandDrawPrimitiveType,
  HandDrawShapeCatalogItem
> = new Map(HAND_DRAW_SHAPES.map((item) => [item.id, item]));
