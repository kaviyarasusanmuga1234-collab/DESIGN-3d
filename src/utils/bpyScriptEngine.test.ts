import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BPY_SCRIPT_TEMPLATES,
  analyzeBpyScript,
  exportSceneToBpyScript,
  generateBpyScriptFromPrompt,
} from './bpyScriptEngine';

test('BPY script templates all parse cleanly into real 3D objects and layers', () => {
  assert.ok(BPY_SCRIPT_TEMPLATES.length >= 5);
  for (const tpl of BPY_SCRIPT_TEMPLATES) {
    const result = analyzeBpyScript(tpl.code);
    assert.ok(result.objects.length >= 3, `Expected >= 3 objects for template ${tpl.id}`);
    assert.ok(result.layers.length >= result.objects.length);
  }
});

test('analyzeBpyScript parses meshes, curves/lines, colors, materials, modifiers, keyframes, and world background', () => {
  const code = `
import bpy
bpy.data.worlds["World"].color = (0.05, 0.1, 0.2)
bpy.ops.mesh.primitive_cube_add(location=(1, 2, 3), scale=(0.5, 0.8, 0.2))
box = bpy.context.active_object
box.name = "MyPhone"
mat = bpy.data.materials.new("GlassBlue")
mat.inputs["Base Color"] = (0.0, 0.5, 1.0, 1.0)
mat.inputs["Metallic"] = 0.8
bpy.ops.object.modifier_add(type="BEVEL")
box.keyframe_insert(data_path="rotation_euler")

bpy.ops.curve.primitive_bezier_curve_add(location=(0, 1, 0), scale=(2.0, 0.1, 0.1))
line = bpy.context.active_object
line.name = "BeamLine"
line.color = "#22d3ee"
`;
  const res = analyzeBpyScript(code);
  assert.equal(res.objects.length, 2);
  assert.equal(res.objects[0].object.name, 'MyPhone');
  assert.deepEqual(res.objects[0].object.position, [1, 2, 3]);
  assert.equal(res.objects[0].object.color, '#0080ff');
  assert.deepEqual(res.objects[0].modifiers, ['bevel']);
  assert.equal(res.objects[0].animation, 'spinY');
  assert.equal(res.objects[1].object.name, 'BeamLine');
  assert.equal(res.objects[1].object.shape, 'line3d');
  assert.equal(res.objects[1].object.color, '#22d3ee');
  assert.equal(res.worldColorHex, '#0d1a33');
  assert.equal(res.counts.meshes, 1);
  assert.equal(res.counts.linesAndCurves, 1);
  assert.equal(res.counts.modifiers, 1);
  assert.equal(res.counts.materials, 1);
  assert.equal(res.counts.animations, 1);
});

test('generateBpyScriptFromPrompt supports English and Tamil requests and round-trips through analyzer', () => {
  const carScript = generateBpyScriptFromPrompt('create a red sports car');
  assert.match(carScript, /Car_Body/);
  assert.ok(analyzeBpyScript(carScript).objects.length >= 6);

  const spheresScript = generateBpyScriptFromPrompt('create 3 cyan spheres with bevel and spin');
  const parsed = analyzeBpyScript(spheresScript);
  assert.equal(parsed.objects.length, 3);
  assert.equal(parsed.objects[0].object.shape, 'sphere');
  assert.equal(parsed.objects[0].object.color, '#22d3ee');
  assert.deepEqual(parsed.objects[0].modifiers, ['bevel']);
  assert.equal(parsed.objects[0].animation, 'spinY');

  const tamilPhone = generateBpyScriptFromPrompt('மொபைல் மாடல் உருவாக்கு');
  assert.match(tamilPhone, /Smartphone_Frame/);
});

test('exportSceneToBpyScript outputs valid bpy that re-analyzes cleanly', () => {
  const res = analyzeBpyScript(BPY_SCRIPT_TEMPLATES[2].code);
  const exported = exportSceneToBpyScript(
    res.objects.map((o) => o.object),
    'Test Scene'
  );
  assert.match(exported, /import bpy/);
  const reParsed = analyzeBpyScript(exported);
  assert.equal(reParsed.objects.length, res.objects.length);
});
