import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CANVA_ADVANCED_COMPONENTS,
  CANVA_AI_EDITING_TOOLS,
  CANVA_ANIMATIONS_LIST,
  CANVA_COLOR_COMPONENTS,
  CANVA_CORE_ENGINES,
  CANVA_DESIGN_COMPONENTS,
  CANVA_ELEMENTS_LIST,
  CANVA_FILE_FORMATS,
  CANVA_HELP_CENTER_URL,
  CANVA_IMAGE_EDITING_TOOLS,
  CANVA_LAYER_OBJECT_TOOLS,
  CANVA_MAIN_EDITOR_COMPONENTS,
  CANVA_RESIZE_PRESETS,
  CANVA_SHAPE_EDITING_TOOLS,
  CANVA_SIDEBAR_SECTIONS,
  CANVA_TEXT_EDITING_TOOLS,
  CANVA_VIDEO_EDITING_TOOLS,
  DEFAULT_CANVA_IMAGE_GRADE,
  applyCanvaTextTransform,
  buildCanvaCanvasFilterCss,
} from './canvaStudioCatalog';

test('Canva catalog matches every required section count from specification', () => {
  assert.equal(CANVA_MAIN_EDITOR_COMPONENTS.length, 15);
  assert.equal(CANVA_DESIGN_COMPONENTS.length, 15);
  assert.equal(CANVA_TEXT_EDITING_TOOLS.length, 20);
  assert.equal(CANVA_IMAGE_EDITING_TOOLS.length, 20);
  assert.equal(CANVA_ELEMENTS_LIST.length, 20);
  assert.equal(CANVA_SHAPE_EDITING_TOOLS.length, 10);
  assert.equal(CANVA_LAYER_OBJECT_TOOLS.length, 15);
  assert.equal(CANVA_VIDEO_EDITING_TOOLS.length, 20);
  assert.equal(CANVA_ANIMATIONS_LIST.length, 20);
  assert.equal(CANVA_AI_EDITING_TOOLS.length, 16);
  assert.equal(CANVA_COLOR_COMPONENTS.length, 12);
  assert.equal(CANVA_FILE_FORMATS.length, 10);
  assert.equal(CANVA_ADVANCED_COMPONENTS.length, 20);
  assert.equal(CANVA_SIDEBAR_SECTIONS.length, 12);
  assert.equal(CANVA_CORE_ENGINES.length, 5);
  assert.ok(CANVA_RESIZE_PRESETS.length >= 6);
  assert.equal(CANVA_HELP_CENTER_URL, 'https://www.canva.com/help/');
});

test('buildCanvaCanvasFilterCss returns none for default grade and composes filters cleanly', () => {
  assert.equal(buildCanvaCanvasFilterCss(DEFAULT_CANVA_IMAGE_GRADE), 'none');

  const vivid = buildCanvaCanvasFilterCss({
    ...DEFAULT_CANVA_IMAGE_GRADE,
    filter: 'vivid',
  });
  assert.match(vivid, /saturate/);
  assert.match(vivid, /contrast/);

  const mono = buildCanvaCanvasFilterCss({
    ...DEFAULT_CANVA_IMAGE_GRADE,
    filter: 'mono',
  });
  assert.match(mono, /grayscale/);

  const duotone = buildCanvaCanvasFilterCss({
    ...DEFAULT_CANVA_IMAGE_GRADE,
    filter: 'duotone',
  });
  assert.match(duotone, /hue-rotate/);

  const custom = buildCanvaCanvasFilterCss({
    ...DEFAULT_CANVA_IMAGE_GRADE,
    brightness: 120,
    contrast: 115,
    saturation: 80,
    blur: 2,
    sharpness: 50,
    filter: 'warm',
  });
  assert.match(custom, /brightness\(120%\)/);
  assert.match(custom, /contrast\(115%\)/);
  assert.match(custom, /saturate\(80%\)/);
  assert.match(custom, /blur\(2px\)/);
  assert.match(custom, /sepia/);
});

test('applyCanvaTextTransform applies case and list formatting correctly', () => {
  assert.equal(
    applyCanvaTextTransform('hello world', 'uppercase', 'none'),
    'HELLO WORLD'
  );
  assert.equal(
    applyCanvaTextTransform('HELLO WORLD', 'lowercase', 'none'),
    'hello world'
  );
  assert.equal(
    applyCanvaTextTransform('design x studio', 'capitalize', 'none'),
    'Design X Studio'
  );
  assert.equal(
    applyCanvaTextTransform('Line A\nLine B', 'none', 'bullets'),
    '• Line A\n• Line B'
  );
  assert.equal(
    applyCanvaTextTransform('First\nSecond', 'uppercase', 'numbering'),
    '1. FIRST\n2. SECOND'
  );
});

test('CANVA_FONT_FAMILIES provides 100+ unique font families and pro text defaults', async () => {
  const mod = await import('./canvaStudioCatalog');
  assert.ok(mod.CANVA_FONT_FAMILIES.length >= 100, `Expected >=100 fonts, got ${mod.CANVA_FONT_FAMILIES.length}`);
  const unique = new Set(mod.CANVA_FONT_FAMILIES);
  assert.equal(unique.size, mod.CANVA_FONT_FAMILIES.length, 'All font families must be unique');
  assert.ok(mod.CANVA_FONT_FAMILIES.includes('Noto Sans Tamil'));
  assert.equal(mod.DEFAULT_CANVA_TEXT_STYLE.videoBlendMode, 'clip');
  assert.equal(typeof mod.DEFAULT_CANVA_TEXT_STYLE.text3dDepth, 'number');
  assert.equal(typeof mod.DEFAULT_CANVA_TEXT_STYLE.glowIntensity, 'number');
});

