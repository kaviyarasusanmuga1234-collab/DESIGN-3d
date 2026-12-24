import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BLENDER_ALPHABET,
  BLENDER_AZ_CATALOG,
  BLENDER_EDIT_SELECTIONS,
  BLENDER_MESH_CLEANUP,
  BLENDER_MESH_EDIT_TOOLS,
  BLENDER_MODIFIERS_CATALOG,
  BLENDER_OBJECT_CREATIONS,
  BLENDER_OBJECT_MANAGEMENT,
  BLENDER_OBJECT_PROPERTIES,
  BLENDER_OBJECT_TRANSFORMS,
  BLENDER_OFFICIAL_RESOURCES,
  BLENDER_TRANSFORM_EDITING,
  BLENDER_WORKFLOW_STEPS,
  BLENDER_WORKSPACES,
  buildBlenderChairObject,
  buildBlenderObject3D,
  buildBlenderPythonScript,
  buildBlenderTableObject,
  filterBlenderAZCatalog,
  parseBlenderVoiceCommand,
} from './blenderCompleteCatalog.ts';

test('Blender A-Z catalog covers all 26 letters A through Z with unique ids', () => {
  const letters = new Set(BLENDER_AZ_CATALOG.map((item) => item.letter));
  for (const letter of BLENDER_ALPHABET) {
    assert.ok(letters.has(letter), `Missing letter ${letter} in BLENDER_AZ_CATALOG`);
  }
  const ids = new Set(BLENDER_AZ_CATALOG.map((item) => item.id));
  assert.equal(ids.size, BLENDER_AZ_CATALOG.length, 'Duplicate IDs in BLENDER_AZ_CATALOG');
  assert.ok(BLENDER_AZ_CATALOG.length >= 140, 'Expected rich A-Z catalog');
});

test('All requested Blender sections match exact counts and completeness', () => {
  assert.equal(BLENDER_WORKSPACES.length, 14);
  assert.equal(BLENDER_OBJECT_CREATIONS.length, 22);
  assert.equal(BLENDER_OBJECT_TRANSFORMS.length, 15);
  assert.ok(BLENDER_OBJECT_MANAGEMENT.length >= 14);
  assert.equal(BLENDER_EDIT_SELECTIONS.length, 12);
  assert.equal(BLENDER_MESH_EDIT_TOOLS.length, 20);
  assert.equal(BLENDER_TRANSFORM_EDITING.length, 15);
  assert.equal(BLENDER_MESH_CLEANUP.length, 10);
  assert.equal(BLENDER_MODIFIERS_CATALOG.length, 20);
  assert.equal(BLENDER_OBJECT_PROPERTIES.length, 11);
  assert.equal(BLENDER_WORKFLOW_STEPS.length, 13);
  assert.equal(BLENDER_OFFICIAL_RESOURCES.length, 5);
});

test('All 22 Object Creation builders produce valid DrawnObject3D records', () => {
  for (const spec of BLENDER_OBJECT_CREATIONS) {
    const obj = buildBlenderObject3D(spec.id, []);
    assert.ok(obj.id.length > 0);
    assert.ok(obj.name.length > 0);
    assert.equal(obj.position.length, 3);
    assert.equal(obj.rotation.length, 3);
    assert.equal(obj.scale.length, 3);
    if (obj.shape === 'merged') {
      assert.ok(obj.children && obj.children.length >= 3, `${spec.id} merged object needs children`);
    }
  }
});

test('Chair and Table composite builders create multi-part furniture assemblies', () => {
  const chair = buildBlenderChairObject([]);
  assert.equal(chair.shape, 'merged');
  assert.ok(chair.children && chair.children.length >= 6);

  const table = buildBlenderTableObject([chair]);
  assert.equal(table.shape, 'merged');
  assert.ok(table.children && table.children.length >= 7);
});

test('filterBlenderAZCatalog filters accurately by letter and query', () => {
  const onlyB = filterBlenderAZCatalog('', 'B');
  assert.ok(onlyB.length >= 8);
  assert.ok(onlyB.every((item) => item.letter === 'B'));

  const bevel = filterBlenderAZCatalog('bevel', 'ALL');
  assert.ok(bevel.some((item) => item.name.toLowerCase().includes('bevel')));

  const none = filterBlenderAZCatalog('xyznonexistenttool', 'ALL');
  assert.equal(none.length, 0);
});

test('parseBlenderVoiceCommand handles all requested natural commands', () => {
  const cCube = parseBlenderVoiceCommand('Create a cube');
  assert.equal(cCube?.kind, 'spawn_object');
  assert.equal(cCube?.creationId, 'cube');

  const cChair = parseBlenderVoiceCommand('Create a 3D chair');
  assert.equal(cChair?.kind, 'spawn_chair');

  const cTable = parseBlenderVoiceCommand('Convert this cube into a table');
  assert.equal(cTable?.kind, 'convert_to_table');

  const cMove = parseBlenderVoiceCommand('Move the object 5 units on X axis');
  assert.equal(cMove?.kind, 'move_axis');
  assert.equal(cMove?.axis, 'x');
  assert.equal(cMove?.value, 5);

  const cRot = parseBlenderVoiceCommand('Rotate 45 degrees');
  assert.equal(cRot?.kind, 'rotate_degrees');
  assert.equal(cRot?.value, 45);

  const cBevel = parseBlenderVoiceCommand('Apply bevel modifier');
  assert.equal(cBevel?.kind, 'apply_modifier');
  assert.equal(cBevel?.modifierId, 'bevel');

  const cDup = parseBlenderVoiceCommand('Duplicate this object');
  assert.equal(cDup?.kind, 'duplicate');

  const cRed = parseBlenderVoiceCommand('Change object material to red');
  assert.equal(cRed?.kind, 'set_material_color');
  assert.equal(cRed?.colorHex, '#ef4444');

  const cEdit = parseBlenderVoiceCommand('Enter Edit Mode');
  assert.equal(cEdit?.kind, 'switch_mode');
  assert.equal(cEdit?.mode, 'edit');

  const cSculpt = parseBlenderVoiceCommand('Switch to Sculpting workspace');
  assert.equal(cSculpt?.kind, 'switch_workspace');
  assert.equal(cSculpt?.workspaceId, 'sculpting');

  const cXray = parseBlenderVoiceCommand('Toggle X-Ray mode');
  assert.equal(cXray?.kind, 'toggle_xray');

  const cOpen = parseBlenderVoiceCommand('Open Blender A-Z studio');
  assert.equal(cOpen?.kind, 'open_studio');
});

test('buildBlenderPythonScript formats runnable bpy automation script', () => {
  const emptyScript = buildBlenderPythonScript([]);
  assert.ok(emptyScript.includes('import bpy'));

  const script = buildBlenderPythonScript([
    { id: '1', timestamp: '10:00:00', label: 'Add Cube', code: 'bpy.ops.mesh.primitive_cube_add()' },
    { id: '2', timestamp: '10:00:05', label: 'Bevel', code: 'obj.modifiers.new("Bevel", type="BEVEL")' },
  ]);
  assert.ok(script.includes('import bpy'));
  assert.ok(script.includes('bpy.ops.mesh.primitive_cube_add()'));
  assert.ok(script.includes('obj.modifiers.new("Bevel", type="BEVEL")'));
});
