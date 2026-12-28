import type { HandDrawPrimitiveType } from '../types/hololab';

export type CanvaSidebarId =
  | 'design'
  | 'elements'
  | 'text'
  | 'uploads'
  | 'photos'
  | 'videos'
  | 'audio'
  | 'background'
  | 'draw'
  | 'projects'
  | 'apps'
  | 'ai';

export type CanvaAspectPresetId = 'full' | '16:9' | '1:1' | '9:16' | '4:5' | 'a4';

export interface CanvaAspectPreset {
  id: CanvaAspectPresetId;
  label: string;
  dimensions: string;
  ratioW: number;
  ratioH: number;
}

export interface CanvaToolEntry {
  id: string;
  name: string;
  function: string;
}

export interface CanvaElementSpec {
  id: string;
  name: string;
  group: 'Shapes' | 'Graphics' | 'Containers';
  shape: HandDrawPrimitiveType;
}

export interface CanvaTextStyleState {
  text: string;
  fontFamily: string;
  fontSize: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color: string;
  align: 'left' | 'center' | 'right';
  lineSpacing: number;
  letterSpacing: number;
  effect: 'none' | 'shadow' | 'outline' | 'background' | 'curve' | 'neon' | '3d' | 'video';
  transparency: number;
  listMode: 'none' | 'bullets' | 'numbering';
  textTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  text3dDepth: number;
  glowColor: string;
  glowIntensity: number;
  bgColor: string;
  bgOpacity: number;
  bgPadding: number;
  bgRadius: number;
  videoOnText: boolean;
  videoUrl: string;
  videoBlendMode: 'clip' | 'backdrop';
}

export interface CanvaImageGradeState {
  brightness: number; // 50..160
  contrast: number; // 50..160
  saturation: number; // 0..200
  blur: number; // 0..12
  sharpness: number; // 0..100
  opacity: number; // 20..100
  vignette: number; // 0..80
  filter: 'none' | 'vivid' | 'warm' | 'cool' | 'mono' | 'duotone' | 'vintage' | 'drama';
  flipX: boolean;
  flipY: boolean;
}

export interface CanvaSidebarSectionSpec {
  id: CanvaSidebarId;
  label: string;
  subcomponents: string;
}

export interface CanvaFormatSpec {
  id: string;
  component: string;
  direction: 'import' | 'export';
  formats: string;
}

export const DEFAULT_CANVA_TEXT_STYLE: CanvaTextStyleState = {
  text: 'DESIGN X STUDIO',
  fontFamily: 'Plus Jakarta Sans',
  fontSize: 42,
  bold: true,
  italic: false,
  underline: false,
  color: '#f8fafc',
  align: 'center',
  lineSpacing: 1.2,
  letterSpacing: 0.02,
  effect: 'none',
  transparency: 100,
  listMode: 'none',
  textTransform: 'none',
  text3dDepth: 0,
  glowColor: '#38bdf8',
  glowIntensity: 0,
  bgColor: '#0f172a',
  bgOpacity: 0,
  bgPadding: 14,
  bgRadius: 12,
  videoOnText: false,
  videoUrl: '',
  videoBlendMode: 'clip',
};

export const DEFAULT_CANVA_IMAGE_GRADE: CanvaImageGradeState = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  blur: 0,
  sharpness: 0,
  opacity: 100,
  vignette: 0,
  filter: 'none',
  flipX: false,
  flipY: false,
};

export const CANVA_HELP_CENTER_URL = 'https://www.canva.com/help/';

export const CANVA_RESIZE_PRESETS: readonly CanvaAspectPreset[] = [
  { id: 'full', label: 'Full Viewport', dimensions: 'Responsive 3D', ratioW: 16, ratioH: 9 },
  { id: '16:9', label: 'Presentation (16:9)', dimensions: '1920 × 1080 px', ratioW: 16, ratioH: 9 },
  { id: '1:1', label: 'Social Post (1:1)', dimensions: '1080 × 1080 px', ratioW: 1, ratioH: 1 },
  { id: '9:16', label: 'Story / Reel (9:16)', dimensions: '1080 × 1920 px', ratioW: 9, ratioH: 16 },
  { id: '4:5', label: 'Poster (4:5)', dimensions: '1080 × 1350 px', ratioW: 4, ratioH: 5 },
  { id: 'a4', label: 'A4 Print Document', dimensions: '210 × 297 mm', ratioW: 210, ratioH: 297 },
] as const;

export const CANVA_SIDEBAR_SECTIONS: readonly CanvaSidebarSectionSpec[] = [
  { id: 'design', label: 'Design', subcomponents: 'Templates, Layouts' },
  { id: 'elements', label: 'Elements', subcomponents: 'Shapes, Icons, Graphics, Frames' },
  { id: 'text', label: 'Text', subcomponents: 'Headings, Subheadings, Fonts' },
  { id: 'uploads', label: 'Uploads', subcomponents: 'Images, Videos, Audio, Files' },
  { id: 'photos', label: 'Photos', subcomponents: 'Stock Photos, AI Images' },
  { id: 'videos', label: 'Videos', subcomponents: 'Stock Videos, Clips' },
  { id: 'audio', label: 'Audio', subcomponents: 'Music, Sound Effects' },
  { id: 'background', label: 'Background', subcomponents: 'Colors, Gradients, Patterns' },
  { id: 'draw', label: 'Draw', subcomponents: 'Pen, Marker, Highlighter' },
  { id: 'projects', label: 'Projects', subcomponents: 'Saved Designs, Folders' },
  { id: 'apps', label: 'Apps', subcomponents: 'External Integrations' },
  { id: 'ai', label: 'AI Tools', subcomponents: 'Magic Design, Magic Edit, AI Generation' },
] as const;

export const CANVA_MAIN_EDITOR_COMPONENTS: readonly CanvaToolEntry[] = [
  { id: 'menu_bar', name: 'Menu Bar', function: 'Main editor options' },
  { id: 'file_menu', name: 'File Menu', function: 'Manage design files' },
  { id: 'resize', name: 'Resize', function: 'Change design dimensions' },
  { id: 'undo', name: 'Undo', function: 'Undo changes' },
  { id: 'redo', name: 'Redo', function: 'Restore changes' },
  { id: 'design_name', name: 'Design Name', function: 'Rename project' },
  { id: 'share', name: 'Share', function: 'Share designs' },
  { id: 'download', name: 'Download', function: 'Export designs' },
  { id: 'present', name: 'Present', function: 'Present slides' },
  { id: 'zoom_control', name: 'Zoom Control', function: 'Zoom in/out' },
  { id: 'page_navigation', name: 'Page Navigation', function: 'Navigate pages' },
  { id: 'position_panel', name: 'Position Panel', function: 'Arrange elements' },
  { id: 'layers_panel', name: 'Layers Panel', function: 'Manage design layers' },
  { id: 'ruler', name: 'Ruler', function: 'Measure alignment' },
  { id: 'guides', name: 'Guides', function: 'Align design elements' },
] as const;

export const CANVA_DESIGN_COMPONENTS: readonly CanvaToolEntry[] = [
  { id: 'templates', name: 'Templates', function: 'Ready-made designs' },
  { id: 'elements', name: 'Elements', function: 'Shapes, graphics and icons' },
  { id: 'text', name: 'Text', function: 'Add text' },
  { id: 'uploads', name: 'Uploads', function: 'Upload files' },
  { id: 'photos', name: 'Photos', function: 'Add photographs' },
  { id: 'videos', name: 'Videos', function: 'Add videos' },
  { id: 'audio', name: 'Audio', function: 'Add music' },
  { id: 'background', name: 'Background', function: 'Change background' },
  { id: 'draw', name: 'Draw', function: 'Freehand drawing' },
  { id: 'charts', name: 'Charts', function: 'Create charts' },
  { id: 'tables', name: 'Tables', function: 'Create tables' },
  { id: 'frames', name: 'Frames', function: 'Add image frames' },
  { id: 'grids', name: 'Grids', function: 'Arrange images' },
  { id: 'stickers', name: 'Stickers', function: 'Add stickers' },
  { id: 'graphics', name: 'Graphics', function: 'Add illustrations' },
] as const;

export const CANVA_TEXT_EDITING_TOOLS: readonly CanvaToolEntry[] = [
  { id: 'font_family', name: 'Font Family', function: 'Change font' },
  { id: 'font_size', name: 'Font Size', function: 'Change text size' },
  { id: 'bold', name: 'Bold', function: 'Bold text' },
  { id: 'italic', name: 'Italic', function: 'Italic text' },
  { id: 'underline', name: 'Underline', function: 'Underline text' },
  { id: 'text_color', name: 'Text Color', function: 'Change text color' },
  { id: 'alignment', name: 'Alignment', function: 'Align text' },
  { id: 'line_spacing', name: 'Line Spacing', function: 'Adjust line spacing' },
  { id: 'letter_spacing', name: 'Letter Spacing', function: 'Adjust character spacing' },
  { id: 'text_effects', name: 'Text Effects', function: 'Apply text effects' },
  { id: 'text_shadow', name: 'Text Shadow', function: 'Add shadow' },
  { id: 'text_outline', name: 'Text Outline', function: 'Add outline' },
  { id: 'text_background', name: 'Text Background', function: 'Add background' },
  { id: 'text_transparency', name: 'Text Transparency', function: 'Adjust transparency' },
  { id: 'text_animation', name: 'Text Animation', function: 'Animate text' },
  { id: 'text_curve', name: 'Text Curve', function: 'Curve text' },
  { id: 'bullets', name: 'Bullets', function: 'Add bullet points' },
  { id: 'numbering', name: 'Numbering', function: 'Add numbered lists' },
  { id: 'text_transform', name: 'Text Transform', function: 'Change text case' },
  { id: 'text_position', name: 'Text Position', function: 'Position text' },
] as const;

export const CANVA_IMAGE_EDITING_TOOLS: readonly CanvaToolEntry[] = [
  { id: 'crop', name: 'Crop', function: 'Crop images' },
  { id: 'resize', name: 'Resize', function: 'Resize images' },
  { id: 'rotate', name: 'Rotate', function: 'Rotate images' },
  { id: 'flip', name: 'Flip', function: 'Flip images' },
  { id: 'brightness', name: 'Brightness', function: 'Adjust brightness' },
  { id: 'contrast', name: 'Contrast', function: 'Adjust contrast' },
  { id: 'saturation', name: 'Saturation', function: 'Adjust saturation' },
  { id: 'blur', name: 'Blur', function: 'Blur images' },
  { id: 'sharpness', name: 'Sharpness', function: 'Sharpen images' },
  { id: 'bg_remover', name: 'Background Remover', function: 'Remove backgrounds' },
  { id: 'magic_eraser', name: 'Magic Eraser', function: 'Remove unwanted objects' },
  { id: 'magic_edit', name: 'Magic Edit', function: 'Replace or modify image areas' },
  { id: 'auto_enhance', name: 'Auto Enhance', function: 'Enhance images' },
  { id: 'filters', name: 'Filters', function: 'Apply image filters' },
  { id: 'duotone', name: 'Duotone', function: 'Apply two-color effects' },
  { id: 'vignette', name: 'Vignette', function: 'Add edge shading' },
  { id: 'transparency', name: 'Transparency', function: 'Adjust opacity' },
  { id: 'color_adjustments', name: 'Color Adjustments', function: 'Change image colors' },
  { id: 'shadows', name: 'Shadows', function: 'Add image shadows' },
  { id: 'frames', name: 'Frames', function: 'Place images in frames' },
] as const;

export const CANVA_ELEMENTS_LIST: readonly CanvaElementSpec[] = [
  { id: 'rectangle', name: 'Rectangle', group: 'Shapes', shape: 'box' },
  { id: 'circle', name: 'Circle', group: 'Shapes', shape: 'circlePipe' },
  { id: 'square', name: 'Square', group: 'Shapes', shape: 'square' },
  { id: 'triangle', name: 'Triangle', group: 'Shapes', shape: 'triPrism' },
  { id: 'polygon', name: 'Polygon', group: 'Shapes', shape: 'hexPrism' },
  { id: 'star', name: 'Star', group: 'Shapes', shape: 'star5' },
  { id: 'line', name: 'Line', group: 'Shapes', shape: 'line3d' },
  { id: 'arrow', name: 'Arrow', group: 'Shapes', shape: 'cone' },
  { id: 'curved_line', name: 'Curved Line', group: 'Shapes', shape: 'elbowPipe' },
  { id: 'freeform', name: 'Freeform Shape', group: 'Shapes', shape: 'torusKnot' },
  { id: 'icons', name: 'Icons', group: 'Graphics', shape: 'octahedron' },
  { id: 'graphics_3d', name: '3D Graphics', group: 'Graphics', shape: 'icosahedron' },
  { id: 'illustrations', name: 'Illustrations', group: 'Graphics', shape: 'geodesicDome' },
  { id: 'emojis', name: 'Emojis', group: 'Graphics', shape: 'sphere' },
  { id: 'stickers', name: 'Stickers', group: 'Graphics', shape: 'star6' },
  { id: 'gradients', name: 'Gradients', group: 'Graphics', shape: 'capsule' },
  { id: 'patterns', name: 'Patterns', group: 'Graphics', shape: 'spurGear' },
  { id: 'decorative', name: 'Decorative Elements', group: 'Graphics', shape: 'diamondGem' },
  { id: 'frames', name: 'Frames', group: 'Containers', shape: 'rectFrame' },
  { id: 'grids', name: 'Grids', group: 'Containers', shape: 'slottedPlate' },
] as const;

export const CANVA_SHAPE_EDITING_TOOLS: readonly CanvaToolEntry[] = [
  { id: 'fill_color', name: 'Fill Color', function: 'Change shape color' },
  { id: 'border_color', name: 'Border Color', function: 'Change outline' },
  { id: 'border_weight', name: 'Border Weight', function: 'Adjust border thickness' },
  { id: 'transparency', name: 'Transparency', function: 'Change opacity' },
  { id: 'rotate', name: 'Rotate', function: 'Rotate shape' },
  { id: 'resize', name: 'Resize', function: 'Change dimensions' },
  { id: 'flip', name: 'Flip', function: 'Flip shape' },
  { id: 'corner_radius', name: 'Corner Radius', function: 'Round corners' },
  { id: 'position', name: 'Position', function: 'Arrange shape' },
  { id: 'duplicate', name: 'Duplicate', function: 'Copy shape' },
] as const;

export const CANVA_LAYER_OBJECT_TOOLS: readonly CanvaToolEntry[] = [
  { id: 'bring_forward', name: 'Bring Forward', function: 'Move layer forward' },
  { id: 'send_backward', name: 'Send Backward', function: 'Move layer backward' },
  { id: 'bring_front', name: 'Bring to Front', function: 'Move to top' },
  { id: 'send_back', name: 'Send to Back', function: 'Move to bottom' },
  { id: 'group', name: 'Group', function: 'Combine elements' },
  { id: 'ungroup', name: 'Ungroup', function: 'Separate elements' },
  { id: 'lock', name: 'Lock', function: 'Lock elements' },
  { id: 'unlock', name: 'Unlock', function: 'Unlock elements' },
  { id: 'duplicate', name: 'Duplicate', function: 'Duplicate elements' },
  { id: 'delete', name: 'Delete', function: 'Remove elements' },
  { id: 'align', name: 'Align', function: 'Align elements' },
  { id: 'distribute', name: 'Distribute', function: 'Distribute elements' },
  { id: 'position', name: 'Position', function: 'Set element position' },
  { id: 'copy_style', name: 'Copy Style', function: 'Copy formatting' },
  { id: 'paste_style', name: 'Paste Style', function: 'Apply formatting' },
] as const;

export const CANVA_VIDEO_EDITING_TOOLS: readonly CanvaToolEntry[] = [
  { id: 'timeline', name: 'Video Timeline', function: 'Manage video clips' },
  { id: 'trim', name: 'Video Trimming', function: 'Trim video' },
  { id: 'split', name: 'Split', function: 'Split clips' },
  { id: 'transitions', name: 'Transitions', function: 'Add transitions' },
  { id: 'effects', name: 'Video Effects', function: 'Apply effects' },
  { id: 'speed', name: 'Speed Control', function: 'Change video speed' },
  { id: 'audio_edit', name: 'Audio Editing', function: 'Edit audio' },
  { id: 'volume', name: 'Volume Control', function: 'Adjust volume' },
  { id: 'fade_in', name: 'Fade In', function: 'Audio/video fade in' },
  { id: 'fade_out', name: 'Fade Out', function: 'Audio/video fade out' },
  { id: 'captions', name: 'Captions', function: 'Add subtitles' },
  { id: 'text_anim', name: 'Text Animation', function: 'Animate text' },
  { id: 'filters', name: 'Video Filters', function: 'Apply filters' },
  { id: 'bg_music', name: 'Background Music', function: 'Add music' },
  { id: 'beat_sync', name: 'Beat Sync', function: 'Sync clips to music' },
  { id: 'playback', name: 'Playback', function: 'Preview video' },
  { id: 'video_crop', name: 'Video Crop', function: 'Crop video' },
  { id: 'video_resize', name: 'Video Resize', function: 'Resize video' },
  { id: 'pip', name: 'Picture-in-Picture', function: 'Layer video' },
  { id: 'export_video', name: 'Export Video', function: 'Export MP4' },
] as const;

export const CANVA_ANIMATIONS_LIST: readonly string[] = [
  'Page Animation',
  'Element Animation',
  'Text Animation',
  'Photo Animation',
  'Video Animation',
  'Motion Effects',
  'Fade',
  'Rise',
  'Pan',
  'Zoom',
  'Pop',
  'Breathe',
  'Drift',
  'Tumble',
  'Slide',
  'Rotate',
  'Wipe',
  'Match & Move',
  'Transition Effects',
  'Animation Timing',
] as const;

export const CANVA_AI_EDITING_TOOLS: readonly CanvaToolEntry[] = [
  { id: 'magic_design', name: 'Magic Design', function: 'Generate designs' },
  { id: 'magic_write', name: 'Magic Write', function: 'Generate text' },
  { id: 'magic_edit', name: 'Magic Edit', function: 'Edit image areas' },
  { id: 'magic_eraser', name: 'Magic Eraser', function: 'Remove objects' },
  { id: 'bg_remover', name: 'Background Remover', function: 'Remove image backgrounds' },
  { id: 'magic_expand', name: 'Magic Expand', function: 'Expand image composition' },
  { id: 'magic_grab', name: 'Magic Grab', function: 'Select and reposition image subjects' },
  { id: 'magic_animate', name: 'Magic Animate', function: 'Generate animations' },
  { id: 'text_to_image', name: 'Text to Image', function: 'Generate images' },
  { id: 'ai_image_editing', name: 'AI Image Editing', function: 'Modify images' },
  { id: 'ai_video_gen', name: 'AI Video Generation', function: 'Generate video' },
  { id: 'ai_background', name: 'AI Background', function: 'Generate backgrounds' },
  { id: 'ai_presentation', name: 'AI Presentation', function: 'Generate presentations' },
  { id: 'ai_translation', name: 'AI Translation', function: 'Translate content' },
  { id: 'ai_voice', name: 'AI Voice', function: 'Generate voice content' },
  { id: 'ai_captions', name: 'AI Captions', function: 'Generate captions' },
] as const;

export const CANVA_COLOR_COMPONENTS: readonly string[] = [
  'Color Picker',
  'Custom Colors',
  'Brand Colors',
  'Gradient Colors',
  'Color Palette',
  'Eyedropper',
  'Transparency',
  'Duotone',
  'Color Filters',
  'Background Colors',
  'Theme Colors',
  'Brand Kit',
] as const;

export const CANVA_FILE_FORMATS: readonly CanvaFormatSpec[] = [
  { id: 'img_in', component: 'Image Import', direction: 'import', formats: 'PNG, JPG, SVG, WebP' },
  { id: 'vid_in', component: 'Video Import', direction: 'import', formats: 'MP4 and supported video formats' },
  { id: 'aud_in', component: 'Audio Import', direction: 'import', formats: 'MP3 and supported audio formats' },
  { id: 'doc_in', component: 'Document Import', direction: 'import', formats: 'PDF, DOCX, PPTX' },
  { id: 'img_out', component: 'Image Export', direction: 'export', formats: 'PNG, JPG' },
  { id: 'doc_out', component: 'Document Export', direction: 'export', formats: 'PDF' },
  { id: 'vid_out', component: 'Video Export', direction: 'export', formats: 'MP4' },
  { id: 'ppt_out', component: 'Presentation Export', direction: 'export', formats: 'PPTX, PDF' },
  { id: 'gif_out', component: 'Animation Export', direction: 'export', formats: 'GIF' },
  { id: 'png_alpha', component: 'Transparent Export', direction: 'export', formats: 'PNG' },
] as const;

export const CANVA_ADVANCED_COMPONENTS: readonly string[] = [
  'Smart Guides',
  'Snap to Grid',
  'Rulers',
  'Margins',
  'Bleed Settings',
  'Layer Management',
  'Page Management',
  'Brand Kit',
  'Bulk Create',
  'Mockups',
  'QR Code Generator',
  'Data Charts',
  'Hyperlinks',
  'Comments',
  'Collaboration',
  'Version History',
  'Background Generator',
  'Photo Collage',
  'Presentation Recording',
  'Print Design',
] as const;

export const CANVA_CORE_ENGINES: readonly CanvaToolEntry[] = [
  { id: 'design_engine', name: 'Design Engine', function: 'Shapes, text, images and layers.' },
  { id: 'image_editor', name: 'Image Editor', function: 'Crop, filters, background removal and effects.' },
  { id: 'video_editor', name: 'Video Editor', function: 'Timeline, transitions, trimming and audio.' },
  { id: 'ai_engine', name: 'AI Engine', function: 'Image generation, text generation and AI editing.' },
  { id: 'export_engine', name: 'Export Engine', function: 'PNG, JPG, SVG, PDF, PPTX and MP4.' },
] as const;

export const CANVA_BRAND_PALETTE: readonly string[] = [
  '#7c3aed',
  '#06b6d4',
  '#38bdf8',
  '#ec4899',
  '#f59e0b',
  '#10b981',
  '#ef4444',
  '#f8fafc',
  '#94a3b8',
  '#0f172a',
] as const;

export const CANVA_FONT_FAMILIES: readonly string[] = [
  // Core & Modern Sans (28)
  'Plus Jakarta Sans', 'Inter', 'Roboto', 'Open Sans', 'Montserrat', 'Poppins', 'Lato',
  'Raleway', 'Nunito', 'Ubuntu', 'Rubik', 'Work Sans', 'DM Sans', 'Outfit', 'Sora',
  'Manrope', 'Space Grotesk', 'Syne', 'Archivo', 'Barlow', 'Kanit', 'Mulish', 'Quicksand',
  'Josefin Sans', 'Karla', 'Cabin', 'Hind', 'Figtree',
  // Display, Futuristic & 3D Headline (28)
  'Oxanium', 'Orbitron', 'Audiowide', 'Rajdhani', 'Chakra Petch', 'Exo 2', 'Teko',
  'Bebas Neue', 'Oswald', 'Anton', 'Bangers', 'Righteous', 'Russo One', 'Black Ops One',
  'Bungee', 'Press Start 2P', 'Silkscreen', 'Michroma', 'Syncopate', 'Wallpoet', 'Major Mono Display',
  'Monoton', 'Faster One', 'Bree Serif', 'Archivo Black', 'Syne Mono', 'Rubik Glitch', 'Nabla',
  // Elegant Serif (20)
  'Playfair Display', 'Merriweather', 'Lora', 'Cinzel', 'Cormorant Garamond', 'Libre Baskerville',
  'EB Garamond', 'DM Serif Display', 'Abril Fatface', 'Bodoni Moda', 'Spectral', 'Crimson Pro',
  'Bitter', 'Fraunces', 'Prata', 'Yeseva One', 'Cardo', 'Noto Serif', 'Georgia', 'Source Serif 4',
  // Script, Brush & Handwriting (18)
  'Pacifico', 'Dancing Script', 'Great Vibes', 'Satisfy', 'Lobster', 'Caveat', 'Permanent Marker',
  'Shadows Into Light', 'Kaushan Script', 'Sacramento', 'Yellowtail', 'Amatic SC', 'Courgette',
  'Allura', 'Alex Brush', 'Indie Flower', 'Kalam', 'Patrick Hand',
  // Monospace & Code (10)
  'JetBrains Mono', 'Fira Code', 'Source Code Pro', 'IBM Plex Mono', 'Space Mono',
  'Inconsolata', 'Roboto Mono', 'Ubuntu Mono', 'Share Tech Mono', 'VT323',
  // Tamil & Indic Support + System (10)
  'Noto Sans Tamil', 'Noto Serif Tamil', 'Catamaran', 'Baloo Thambi 2', 'Hind Madurai',
  'Mukta Malar', 'Kavivanar', 'Meera Inimai', 'Pavanam', 'system-ui',
] as const;

const loadedGoogleFonts = new Set<string>(['Plus Jakarta Sans', 'Oxanium', 'JetBrains Mono', 'Georgia', 'system-ui']);

export function ensureGoogleFontLoaded(fontFamily: string): void {
  if (typeof document === 'undefined') return;
  const clean = fontFamily.trim();
  if (!clean || loadedGoogleFonts.has(clean) || clean === 'Georgia' || clean === 'system-ui') return;
  loadedGoogleFonts.add(clean);
  const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(clean).replace(/%20/g, '+')}:wght@400;600;700;800&display=swap`;
  const existing = document.querySelector(`link[data-holo-font="${clean}"]`);
  if (existing) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.setAttribute('data-holo-font', clean);
  document.head.appendChild(link);
}

export function buildCanvaCanvasFilterCss(grade: CanvaImageGradeState): string {
  const parts: string[] = [];
  if (grade.brightness !== 100) parts.push(`brightness(${grade.brightness}%)`);
  if (grade.contrast !== 100) parts.push(`contrast(${grade.contrast}%)`);
  if (grade.saturation !== 100) parts.push(`saturate(${grade.saturation}%)`);
  if (grade.blur > 0) parts.push(`blur(${grade.blur}px)`);
  if (grade.filter === 'vivid') parts.push('contrast(118%) saturate(135%)');
  else if (grade.filter === 'warm') parts.push('sepia(24%) saturate(120%) brightness(105%)');
  else if (grade.filter === 'cool') parts.push('hue-rotate(190deg) saturate(110%)');
  else if (grade.filter === 'mono') parts.push('grayscale(100%) contrast(115%)');
  else if (grade.filter === 'duotone') parts.push('grayscale(100%) sepia(65%) hue-rotate(225deg) saturate(210%)');
  else if (grade.filter === 'vintage') parts.push('sepia(45%) contrast(95%) brightness(96%)');
  else if (grade.filter === 'drama') parts.push('contrast(138%) brightness(92%) saturate(85%)');
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function applyCanvaTextTransform(
  text: string,
  transform: CanvaTextStyleState['textTransform'],
  listMode: CanvaTextStyleState['listMode']
): string {
  let out = text;
  if (transform === 'uppercase') out = out.toUpperCase();
  else if (transform === 'lowercase') out = out.toLowerCase();
  else if (transform === 'capitalize') {
    out = out.replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
  if (listMode === 'bullets') {
    out = out
      .split('\n')
      .map((line) => (line.trim() ? `• ${line}` : line))
      .join('\n');
  } else if (listMode === 'numbering') {
    out = out
      .split('\n')
      .map((line, i) => (line.trim() ? `${i + 1}. ${line}` : line))
      .join('\n');
  }
  return out;
}
