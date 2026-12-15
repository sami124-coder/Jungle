import fs from 'node:fs';

const [, , command, input, output, namesArg] = process.argv;

function readGlb(file) {
  const buffer = fs.readFileSync(file);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error('Not a GLB');
  const version = buffer.readUInt32LE(4);
  const total = buffer.readUInt32LE(8);
  let offset = 12;
  let json = null;
  let bin = null;
  while (offset < total) {
    const length = buffer.readUInt32LE(offset);
    const type = buffer.readUInt32LE(offset + 4);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8').replace(/\0+$/g, ''));
    if (type === 0x004e4942) bin = Buffer.from(data);
    offset += 8 + length;
    offset = (offset + 3) & ~3;
  }
  return { json, bin };
}

function writeGlb(file, json, bin) {
  let jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8');
  const jsonPad = (4 - (jsonBuffer.length % 4)) % 4;
  if (jsonPad) jsonBuffer = Buffer.concat([jsonBuffer, Buffer.alloc(jsonPad, 0x20)]);
  const binPad = bin ? (4 - (bin.length % 4)) % 4 : 0;
  const binBuffer = bin ? Buffer.concat([bin, Buffer.alloc(binPad, 0)]) : null;
  const total = 12 + 8 + jsonBuffer.length + (binBuffer ? 8 + binBuffer.length : 0);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(total, 8);
  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBuffer.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4);
  const parts = [header, jsonHeader, jsonBuffer];
  if (binBuffer) {
    const binHeader = Buffer.alloc(8);
    binHeader.writeUInt32LE(binBuffer.length, 0);
    binHeader.writeUInt32LE(0x004e4942, 4);
    parts.push(binHeader, binBuffer);
  }
  fs.writeFileSync(file, Buffer.concat(parts));
}

function collectDescendants(json, index, target) {
  const node = json.nodes[index];
  target.add(index);
  if (node.children) node.children.forEach((child) => collectDescendants(json, child, target));
}

function remove(rootNames) {
  const targets = new Set();
  json.nodes.forEach((node, index) => {
    if (rootNames.includes(node.name)) collectDescendants(json, index, targets);
  });
  const filter = (items) => items.filter((item) => !targets.has(item));
  json.nodes.forEach((node) => {
    if (node.children) node.children = filter(node.children);
  });
  json.scenes.forEach((scene) => {
    scene.nodes = filter(scene.nodes);
  });
  return targets;
}

const { json, bin } = readGlb(input);
let jsonRoot = json;
let removed = 0;

globalThis.json = jsonRoot;

if (command === 'list') {
  const parent = new Map();
  json.nodes.forEach((node, index) => {
    (node.children || []).forEach((child) => parent.set(child, index));
  });
  json.nodes.forEach((node, index) => {
    const p = parent.has(index) ? `${parent.get(index)}:${json.nodes[parent.get(index)].name}` : 'scene';
    console.log(`${index}\t${node.name || '(unnamed)'}\tmesh=${node.mesh ?? '-'}\tparent=${p}`);
  });
} else if (command === 'remove') {
  const names = namesArg.split(',');
  const targets = new Set();
  json.nodes.forEach((node, index) => {
    if (names.includes(node.name)) collectDescendants(json, index, targets);
  });
  const filter = (items) => items.filter((item) => !targets.has(item));
  json.nodes.forEach((node) => {
    if (node.children) node.children = filter(node.children);
  });
  json.scenes.forEach((scene) => {
    scene.nodes = filter(scene.nodes);
  });
  removed = targets.size;
  writeGlb(output, json, bin);
  console.log(`removed ${removed} nodes`);
} else {
  console.log('usage: list <glb> | remove <glb> <out.glb> "Name1,Name2"');
}
