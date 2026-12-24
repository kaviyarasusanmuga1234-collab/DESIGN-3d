import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESET_MODELS } from '../data/presetModels';
import {
  createCustomPartForModel,
  duplicatePartInModel,
  mirrorPartAcrossX,
  resolveTemplateByQuery,
} from './cadModelingLogic';

test('createCustomPartForModel snaps tactile button cleanly onto frame rail', () => {
  const smartphone = PRESET_MODELS[0];
  const framePart = smartphone.parts.find((p) => p.shape === 'phoneFrame') ?? smartphone.parts[0];
  const added = createCustomPartForModel({
    templateIdOrQuery: 'tactile-button',
    model: smartphone,
    anchorPart: framePart,
    now: 1700000000000,
  });

  assert.equal(added.shape, 'tactileButton');
  assert.equal(added.isUserAdded, true);
  assert.ok(added.position[0] > framePart.position[0]);
  assert.ok(added.id.startsWith('cad-tactile-button-'));
});

test('resolveTemplateByQuery resolves Tamil and English component keywords', () => {
  assert.equal(resolveTemplateByQuery('பட்டன்').shape, 'tactileButton');
  assert.equal(resolveTemplateByQuery('usb-c').shape, 'usbPort');
  assert.equal(resolveTemplateByQuery('சிப்').shape, 'icChip');
  assert.equal(resolveTemplateByQuery('ஸ்க்ரூ').shape, 'screw');
});

test('duplicatePartInModel and mirrorPartAcrossX produce valid distinct copies', () => {
  const smartphone = PRESET_MODELS[0];
  const part = {
    ...smartphone.parts[0],
    position: [0.65, 0.2, 0.1] as [number, number, number],
  };

  const dup = duplicatePartInModel(part, smartphone.parts, 1700000000100);
  assert.notEqual(dup.id, part.id);
  assert.ok(dup.position[0] > part.position[0]);

  const mirrored = mirrorPartAcrossX(part, smartphone.parts, 1700000000200);
  assert.equal(mirrored.position[0], -0.65);
  assert.equal(mirrored.position[1], 0.2);
  assert.equal(mirrored.isUserAdded, true);
});

test('parseInstantJoinAttachCommand parses Tamil and English universal object-to-object attach commands', async () => {
  const { parseInstantJoinAttachCommand } = await import('./cadModelingLogic');

  const tamilCarDisplay = parseInstantJoinAttachCommand('கார்ல டிஸ்ப்ளே ஜாயிண்ட் ஆட் பண்ணு');
  assert.ok(tamilCarDisplay, 'Expected Tamil car + display attach command to parse');
  assert.equal(tamilCarDisplay.hostQuery, 'car');
  assert.equal(resolveTemplateByQuery(tamilCarDisplay.componentQuery).id, 'display-screen');

  const engCarDisplay = parseInstantJoinAttachCommand('Add display to car');
  assert.ok(engCarDisplay);
  assert.equal(engCarDisplay.hostQuery, 'car');
  assert.equal(resolveTemplateByQuery(engCarDisplay.componentQuery).id, 'display-screen');

  const houseSolar = parseInstantJoinAttachCommand('Attach solar panel to house');
  assert.ok(houseSolar);
  assert.equal(houseSolar.hostQuery, 'house');
  assert.equal(resolveTemplateByQuery(houseSolar.componentQuery).id, 'solar-panel');

  const customOnCar = parseInstantJoinAttachCommand('Attach hologram projector to car');
  assert.ok(customOnCar);
  assert.equal(customOnCar.hostQuery, 'car');
  assert.match(customOnCar.customName, /hologram projector/i);
});

test('createCustomPartForModel mounts OLED display cleanly onto a Car host and preserves custom names', async () => {
  const { buildModularPresetModel } = await import('./blenderAssemblyLogic');
  const carModel = buildModularPresetModel('car');

  const displayPart = createCustomPartForModel({
    templateIdOrQuery: 'display-screen',
    model: carModel,
    customName: 'Car Cockpit OLED Display',
    now: 1700000000500,
  });
  assert.equal(displayPart.shape, 'displayScreen');
  assert.equal(displayPart.name, 'Car Cockpit OLED Display');
  assert.equal(displayPart.isUserAdded, true);
  assert.ok(displayPart.position[1] >= 0.45, 'Car display should sit cleanly on cockpit/cabin height');

  const customPart = createCustomPartForModel({
    templateIdOrQuery: 'quantum flux beacon',
    model: carModel,
    customName: 'Quantum Flux Beacon',
    now: 1700000000600,
  });
  assert.equal(customPart.name, 'Quantum Flux Beacon');
  assert.equal(customPart.isUserAdded, true);
});

