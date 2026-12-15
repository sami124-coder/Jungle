import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

const root = 'C:/Users/Administrator/AppData/Roaming/AI World Creator/projects/project_s57syoic';
const out = `${root}/integration-staging/main-d4-d7/candidates`;
const read = p => fs.readFileSync(p, 'utf8');
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').toUpperCase();
const combat = read(`${out}/hunter/player_combat.lua`);
const hunter = read(`${out}/hunter/hunter_ai.lua`);
const potion = read(`${out}/potion/runtime-host.lua`);

test('D4 is self-contained with one authoritative combat state', () => {
  assert.doesNotMatch(combat, /require\("health_domain"\)/);
  assert.match(combat, /local HealthDomain = \{\}/);
  assert.match(combat, /local combatHealth/);
  assert.match(combat, /_G\.JungleCombatHealth = healthProvider/);
  assert.match(combat, /function ApplyDamage\(/);
  assert.match(combat, /function GetHudState\(/);
});

test('D4 timing and dead-state guards remain', () => {
  assert.match(combat, /HitInvulnerability:number=0\.6/);
  assert.match(combat, /now \+ protectionDuration/);
  assert.match(combat, /if self\.dead or not positiveFinite\(amount\)/);
  assert.match(combat, /if self\.dead or not positiveFinite\(amount\) or self\.hp >= self\.maxHealth/);
});

test('D5 consumes only after confirmed effect success', () => {
  const complete = potion.slice(potion.indexOf('local function completeUse'), potion.indexOf('local function beginDrink'));
  assert.ok(complete.indexOf('local success = applyPotion') < complete.indexOf('INVENTORY[itemId] = count - 1'));
  assert.match(complete, /if not success then return false end/);
  const request = potion.slice(potion.indexOf('function RequestUse'), potion.indexOf('function HandlePickup'));
  assert.doesNotMatch(request, /INVENTORY\[itemId\] = count - 1/);
  assert.match(request, /pendingUse/);
});

test('D5 public API and effect constants remain', () => {
  for (const name of ['RegisterUI', 'UnregisterUI', 'GetSnapshot', 'RequestUse']) assert.match(potion, new RegExp(`function ${name}\\(`));
  assert.match(potion, /local MAX_STACK = 99/);
  assert.match(potion, /SpeedMultiplier:number=1\.5/);
  assert.match(potion, /SpeedDuration:number=10/);
  assert.match(potion, /InvisibilityDuration:number=8/);
  assert.match(potion, /local gained = healActor\(actor, HealFraction\)/);
});

test('D7 Hunter is self-contained and preserves identity and contracts', () => {
  assert.doesNotMatch(hunter, /require\("hunter_ai_domain"\)/);
  assert.doesNotMatch(hunter, /^return (Domain|HunterDecision)$/m);
  assert.match(hunter, /---@id 00211a05-c76c-4f69-b88c-8755329d8d77/);
  assert.match(hunter, /local HunterDecision = \{\}/);
  assert.match(hunter, /ApplyDamage/);
  assert.match(hunter, /local function stepToward/);
  assert.match(hunter, /local function stepAir/);
});

test('world and player controller remain unchanged before authoring writes', () => {
  assert.equal(hash(`${root}/scene.data`), '9AFCDB9B18C267080B9DCE1E870950E277AD85CDB834741D1364E73611A25A0D');
  assert.equal(hash(`${root}/ai-sessions/workspace_b687xcfn/wprefabs/clay-adventurer/scripts/adventurer-control.lua`), 'D1E43F357BC5941583CCA3377527EA129B5E733BD3A330AC662FB9B99E8AFC8E');
});

test('canonical scripts equal approved staging candidates', () => {
  assert.equal(hash(`${root}/ai-sessions/workspace_81e2kz42/wprefabs/hunter-wilds/scripts/player_combat.lua`), hash(`${out}/hunter/player_combat.lua`));
  assert.equal(hash(`${root}/ai-sessions/workspace_81e2kz42/wprefabs/hunter-wilds/scripts/hunter_ai.lua`), hash(`${out}/hunter/hunter_ai.lua`));
  assert.equal(hash(`${root}/ai-sessions/workspace_9tkhm5xh/wprefabs/jungle-potion-pack/scripts/runtime-host.lua`), hash(`${out}/potion/runtime-host.lua`));
});

function bindingCount(prefab, id) {
  return prefab.nodeTransformDatas.flatMap(node => node.runtimeScriptBindings || []).filter(binding => binding.scriptId === id).length;
}

test('canonical prefab registrations are unique and contain no custom domains', () => {
  const hunterPrefab = JSON.parse(read(`${root}/ai-sessions/workspace_81e2kz42/wprefabs/hunter-wilds/prefab.json`));
  const potionPrefab = JSON.parse(read(`${root}/ai-sessions/workspace_9tkhm5xh/wprefabs/jungle-potion-pack/prefab.json`));
  assert.equal(bindingCount(hunterPrefab, '00211a05-c76c-4f69-b88c-8755329d8d77'), 1);
  assert.equal(bindingCount(hunterPrefab, '75a853ab-2564-426b-bf15-07e4d5191036'), 1);
  assert.ok(hunterPrefab.runtimeScripts['00211a05-c76c-4f69-b88c-8755329d8d77']);
  assert.ok(hunterPrefab.runtimeScripts['75a853ab-2564-426b-bf15-07e4d5191036']);
  assert.ok(!hunterPrefab.runtimeScripts['8dcc9c07-47ad-4ac5-b22c-421a789f02ce']);
  assert.ok(!hunterPrefab.runtimeScripts['d4c0a7e1-89a4-4f9c-a6b7-0a8c44e97d31']);
  const potionHost = Object.entries(potionPrefab.runtimeScripts).filter(([, script]) => script.referenceName === 'runtime-host.lua');
  assert.equal(potionHost.length, 1);
  assert.equal(bindingCount(potionPrefab, potionHost[0][0]), 1);
});

function withoutTargetContents(prefab, names) {
  const copy = structuredClone(prefab);
  for (const script of Object.values(copy.runtimeScripts || {})) {
    if (names.has(script.referenceName)) script.content = '<approved-target-content>';
  }
  return copy;
}

test('prefab hierarchy and resource references changed only in target script content', () => {
  const backup = `${root}/backups/main-integration-d4-d7-20261129-165339`;
  const hunterBefore = JSON.parse(read(`${backup}/hunter/prefab.json`));
  const hunterAfter = JSON.parse(read(`${root}/ai-sessions/workspace_81e2kz42/wprefabs/hunter-wilds/prefab.json`));
  assert.deepEqual(withoutTargetContents(hunterAfter, new Set(['player_combat.lua', 'hunter_ai.lua'])), withoutTargetContents(hunterBefore, new Set(['player_combat.lua', 'hunter_ai.lua'])));
  const potionBefore = JSON.parse(read(`${backup}/potion/prefab.json`));
  const potionAfter = JSON.parse(read(`${root}/ai-sessions/workspace_9tkhm5xh/wprefabs/jungle-potion-pack/prefab.json`));
  assert.deepEqual(withoutTargetContents(potionAfter, new Set(['runtime-host.lua'])), withoutTargetContents(potionBefore, new Set(['runtime-host.lua'])));
});

test('world configs and unrelated player script match verified backup', () => {
  const backup = `${root}/backups/main-integration-d4-d7-20261129-165339`;
  for (const name of ['scene.data', 'project.json', 'world-config.json']) assert.equal(hash(`${root}/${name}`), hash(`${backup}/${name}`));
  assert.equal(hash(`${root}/ai-sessions/workspace_b687xcfn/wprefabs/clay-adventurer/scripts/adventurer-control.lua`), hash(`${backup}/player/scripts/adventurer-control.lua`));
});
