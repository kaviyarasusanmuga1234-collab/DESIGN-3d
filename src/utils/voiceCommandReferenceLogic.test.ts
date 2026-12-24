import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VOICE_COMMAND_CATALOG,
  VOICE_COMMAND_CATEGORIES,
  filterVoiceCommands,
  groupVoiceCommandsByCategory,
} from './voiceCommandReferenceLogic';

test('VOICE_COMMAND_CATALOG covers all 3 categories and all 10 Live Voice tools', () => {
  const categoriesPresent = new Set(VOICE_COMMAND_CATALOG.map((c) => c.category));
  for (const expected of VOICE_COMMAND_CATEGORIES) {
    assert.ok(
      categoriesPresent.has(expected),
      `Missing category ${expected} in VOICE_COMMAND_CATALOG`
    );
  }

  const toolNames = new Set(VOICE_COMMAND_CATALOG.map((c) => c.toolName));
  const expectedTools = [
    'createObject',
    'switchPresetObject',
    'setExplodeLevel',
    'selectOrRemovePart',
    'redesignPart',
    'triggerAction',
    'toggleWearMode',
    'setRenderMode',
    'runSimulation',
    'addComponentToModel',
  ] as const;

  for (const tool of expectedTools) {
    assert.ok(toolNames.has(tool), `Missing Live Voice tool ${tool}`);
  }
});

test('filterVoiceCommands filters accurately by category, Tamil text, transliteration, and English', () => {
  const partOnly = filterVoiceCommands(VOICE_COMMAND_CATALOG, {
    category: 'Part Modification',
  });
  assert.ok(partOnly.length >= 4);
  assert.ok(partOnly.every((c) => c.category === 'Part Modification'));

  const tamilMatch = filterVoiceCommands(VOICE_COMMAND_CATALOG, {
    query: 'பேட்டரி',
  });
  assert.equal(tamilMatch.length, 2);

  const tanglishMatch = filterVoiceCommands(VOICE_COMMAND_CATALOG, {
    query: 'nuttu boltu',
  });
  assert.equal(tanglishMatch.length, 1);
  assert.equal(tanglishMatch[0].id, 'create-audi-car');

  const englishMatch = filterVoiceCommands(VOICE_COMMAND_CATALOG, {
    category: 'Lab Control',
    query: 'hologram',
  });
  assert.equal(englishMatch.length, 1);
  assert.equal(englishMatch[0].toolName, 'setRenderMode');

  const empty = filterVoiceCommands(VOICE_COMMAND_CATALOG, {
    query: 'nonexistent-xyz-command',
  });
  assert.equal(empty.length, 0);
});

test('groupVoiceCommandsByCategory preserves canonical ordering and omits empty groups', () => {
  const allGroups = groupVoiceCommandsByCategory(VOICE_COMMAND_CATALOG);
  assert.deepEqual(
    allGroups.map((g) => g.category),
    ['Model Creation', 'Part Modification', 'Lab Control']
  );

  const labOnly = filterVoiceCommands(VOICE_COMMAND_CATALOG, {
    category: 'Lab Control',
  });
  const labGroups = groupVoiceCommandsByCategory(labOnly);
  assert.equal(labGroups.length, 1);
  assert.equal(labGroups[0].category, 'Lab Control');
});
