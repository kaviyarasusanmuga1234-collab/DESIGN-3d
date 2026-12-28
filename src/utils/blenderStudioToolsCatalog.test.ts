import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AI_ECOSYSTEM_REPOS,
  BLENDER_14_CATEGORIES,
  CREW_AI_AGENTS,
  UNIFIED_CREATE_ITEMS,
} from './blenderStudioToolsCatalog';

test('BLENDER_14_CATEGORIES covers all 14 categories with expected counts', () => {
  assert.equal(BLENDER_14_CATEGORIES.length, 14);
  assert.equal(BLENDER_14_CATEGORIES[0].tools.length, 15); // Object Mode
  assert.equal(BLENDER_14_CATEGORIES[1].tools.length, 25); // Edit Mode Mesh
  assert.equal(BLENDER_14_CATEGORIES[2].tools.length, 15); // Transform
  assert.equal(BLENDER_14_CATEGORIES[3].tools.length, 22); // Sculpt Mode
  assert.equal(BLENDER_14_CATEGORIES[4].tools.length, 23); // Modeling
  assert.equal(BLENDER_14_CATEGORIES[5].tools.length, 9);  // Curve Tools
  assert.equal(BLENDER_14_CATEGORIES[6].tools.length, 16); // UV Editing
  assert.equal(BLENDER_14_CATEGORIES[7].tools.length, 15); // Animation
  assert.equal(BLENDER_14_CATEGORIES[8].tools.length, 16); // Rendering & Lighting
  assert.equal(BLENDER_14_CATEGORIES[9].tools.length, 15); // Material & Texture
  assert.equal(BLENDER_14_CATEGORIES[10].tools.length, 15); // Physics & Simulation
  assert.equal(BLENDER_14_CATEGORIES[11].tools.length, 15); // Video Editing
  assert.equal(BLENDER_14_CATEGORIES[12].tools.length, 14); // Advanced
  assert.equal(BLENDER_14_CATEGORIES[13].tools.length, 16); // AI Integration Categories
});

test('UNIFIED_CREATE_ITEMS combines meshes, lines/curves, and scene objects in one catalog', () => {
  const groups = new Set(UNIFIED_CREATE_ITEMS.map((i) => i.group));
  assert.ok(groups.has('Meshes'));
  assert.ok(groups.has('Lines & Curves'));
  assert.ok(groups.has('Scene Objects'));
});

test('AI_ECOSYSTEM_REPOS and CREW_AI_AGENTS cover all requested GitHub repos and 10 agents', () => {
  assert.equal(CREW_AI_AGENTS.length, 10);
  assert.ok(AI_ECOSYSTEM_REPOS.length >= 22);
  const urls = AI_ECOSYSTEM_REPOS.map((r) => r.repoUrl).join('\n');
  for (const repo of ['langchain', 'AutoGPT', 'LLaVA', 'piper', 'Qwen3-Coder', 'Open-Sora', 'CogVideo', 'DeepSeek-R1', 'llama3', 'crewAI', 'yolov8', 'FreeCAD', 'maya-usd', 'shap-e', 'TripoSR', 'chroma']) {
    assert.ok(urls.includes(repo), `Missing repo ${repo}`);
  }
});
