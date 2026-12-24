import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDrawnObjectPatchFromPbrTexture,
  buildPartOverrideFromPbrTexture,
  filterPbrSurfaceTextures,
  findPbrSurfaceTextureByVoiceQuery,
  getPbrSurfaceTextureById,
  isValidPbrSurfaceTextureId,
  PBR_SURFACE_TEXTURE_CATALOG,
} from './pbrSurfaceTextureCatalog';
import {
  buildLocalConversationalVoiceAnswer,
  detectSpeechLocale,
  sanitizeVoiceReplyForSpeech,
} from './voiceReplySpeaker';

test('PBR_SURFACE_TEXTURE_CATALOG provides 50+ unique pre-defined surface textures including brushed metal, carbon fiber, and weathered rust', () => {
  assert.ok(
    PBR_SURFACE_TEXTURE_CATALOG.length >= 50,
    `Expected at least 50 PBR surface textures, got ${PBR_SURFACE_TEXTURE_CATALOG.length}`
  );
  const ids = new Set(PBR_SURFACE_TEXTURE_CATALOG.map((item) => item.id));
  assert.equal(ids.size, PBR_SURFACE_TEXTURE_CATALOG.length);

  assert.ok(isValidPbrSurfaceTextureId('brushed_metal'));
  assert.ok(isValidPbrSurfaceTextureId('carbon_fiber_twill'));
  assert.ok(isValidPbrSurfaceTextureId('weathered_rust'));

  const brushed = getPbrSurfaceTextureById('brushed_metal')!;
  assert.equal(brushed.name, 'Brushed Metal');
  assert.ok(brushed.metalness >= 0.9);
  assert.ok(brushed.anisotropy >= 0.7);

  const carbon = getPbrSurfaceTextureById('carbon_fiber_twill')!;
  assert.ok(carbon.name.includes('Carbon Fiber'));
  assert.ok(carbon.clearcoat >= 0.9);

  const rust = getPbrSurfaceTextureById('weathered_rust')!;
  assert.equal(rust.name, 'Weathered Rust');
  assert.ok(rust.roughness >= 0.8);
  assert.ok(rust.bumpScale >= 0.04);
});

test('filterPbrSurfaceTextures filters by search query and category accurately', () => {
  const metals = filterPbrSurfaceTextures('', 'metals');
  assert.ok(metals.length >= 8);
  assert.ok(metals.every((m) => m.category === 'metals'));

  const rustQuery = filterPbrSurfaceTextures('weathered rust', 'all');
  assert.ok(rustQuery.some((item) => item.id === 'weathered_rust'));

  const carbonQuery = filterPbrSurfaceTextures('carbon fiber', 'composites');
  assert.ok(carbonQuery.some((item) => item.id === 'carbon_fiber_twill'));
});

test('buildPartOverrideFromPbrTexture and buildDrawnObjectPatchFromPbrTexture map complex PBR parameters', () => {
  const spec = getPbrSurfaceTextureById('weathered_rust')!;
  const partPatch = buildPartOverrideFromPbrTexture(spec);
  assert.equal(partPatch.pbrTextureId, 'weathered_rust');
  assert.equal(partPatch.color, spec.color);
  assert.equal(partPatch.metalness, spec.metalness);
  assert.equal(partPatch.roughness, spec.roughness);
  assert.equal(partPatch.bumpScale, spec.bumpScale);

  const drawnPatch = buildDrawnObjectPatchFromPbrTexture(spec);
  assert.equal(drawnPatch.pbrTextureId, 'weathered_rust');
  assert.equal(drawnPatch.color, spec.color);
  assert.equal(drawnPatch.materialPreset, 'none');
  assert.equal(drawnPatch.holoShader, 'none');
});

test('voiceReplySpeaker detects Tamil and English locales, sanitizes speech, and answers conversational queries', () => {
  assert.equal(detectSpeechLocale('Hello Jarvis, how are you?'), 'en-US');
  assert.equal(detectSpeechLocale('வணக்கம், இது என்ன மாடல்?'), 'ta-IN');
  assert.equal(
    sanitizeVoiceReplyForSpeech('[Gemini] **Applied** Brushed Metal (M:0.96 R:0.22)'),
    'Applied Brushed Metal'
  );

  const greetingAnswer = buildLocalConversationalVoiceAnswer('Hello Jarvis, can you hear me?', {
    modelName: 'Pro Flagship Smartphone',
    partCount: 9,
    selectedPartName: 'Main Battery Pack',
    drawnCount: 2,
  });
  assert.ok(greetingAnswer);
  assert.ok(greetingAnswer.reply.includes('Pro Flagship Smartphone'));

  const textureVoice = buildLocalConversationalVoiceAnswer('Apply weathered rust texture', {
    modelName: 'Pro Flagship Smartphone',
    partCount: 9,
    selectedPartName: 'Titanium Frame',
    drawnCount: 0,
  });
  assert.ok(textureVoice);
  assert.equal(textureVoice.pbrTextureId, 'weathered_rust');
  assert.ok(textureVoice.reply.includes('Weathered Rust'));

  const matched = findPbrSurfaceTextureByVoiceQuery('carbon fiber');
  assert.equal(matched?.id, 'carbon_fiber_twill');
});
