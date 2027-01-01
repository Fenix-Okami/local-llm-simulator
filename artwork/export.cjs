// Optional developer utility. The simulator itself needs no build step.
const {readFileSync, mkdirSync, writeFileSync, copyFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

// Load the same classic scripts as the page, without needing a browser.
const context = vm.createContext();
for (const file of ['../icons', '../data', '../catalog', '../support', 'draw', 'graphics', 'computers', 'boards', 'engines', 'models', 'controls']) {
  const filename = join(__dirname, file + '.js');
  vm.runInContext(readFileSync(filename, 'utf8'), context, {filename});
}
const {Art, TYPES, HW, DEV, ENG, MODELS, PICK, DEVS, F, Q, BENCH, SCORES} =
  vm.runInContext('({Art, TYPES, HW, DEV, ENG, MODELS, PICK, DEVS, F, Q, BENCH, SCORES})', context);

const types = Object.values(TYPES);
const capacities = [...new Set(types.flatMap(t => t.rams || []))].sort((a,b) => a-b);
const names = (items, keys = Object.keys(items)) => Object.fromEntries(keys.map(k => [k, items[k].n]));
const providers = [...new Set(PICK.map(k => MODELS[k].by))];
assert.deepEqual(providers.sort(), Object.values(DEVS).sort(), 'Provider rows do not match the model list');
for (const format of Object.values(F)) {
  assert(Q[format.c], 'Unknown precision for ' + format.n);
}
const groups = {
  hardware: names(TYPES),
  devices: names({...HW, ...DEV}, types.flatMap(t => t.dev)),
  engines: names(ENG),
  providers: Object.fromEntries(providers.map(name => [name, name])),
  memory: Object.fromEntries(capacities.map(n => ['ram'+n, n+' GB'])),
  precision: Object.fromEntries(Object.entries(Q).map(([k, bits]) => [k, bits+'-bit'])),
  views: {chart:'Chart', grid:'Grid'},
  tabs: {quant:'Quantization', support:'Engine support', bench:'Benchmarks', setup:'Setup', src:'Speed reports'},
  benchmarks: {all:'Combined', ...names(BENCH)},
  scores: names(SCORES),
  systems: {win:'Windows', apple:'macOS', linux:'Linux'}
};

const output = process.argv[2];
const files = new Map();
for (const [group, entries] of Object.entries(groups)) {
  for (const [key, title] of Object.entries(entries)) {
    const svg = Art.svg(key, title);
    assert(svg.includes('<title>'), 'Missing illustration for ' + key);
    assert(!/undefined|NaN|currentColor|<image\b|<script\b/.test(svg), 'Incomplete SVG for ' + key);
    const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length, 'Duplicate ID in ' + key);
    for (const [,id] of svg.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) {
      assert(ids.includes(id), 'Unresolved reference in ' + key + ' to ' + id);
    }
    const file = title.toLowerCase().replace('τ³', 'tau3').replace(/[^a-z0-9]+/g, '-').replace(/-$/, '') + '.svg';
    const path = join(group, file);
    assert(!files.has(path), 'Duplicate file ' + path);
    files.set(path, svg);
  }
}
if (output) {
  for (const group of Object.keys(groups)) mkdirSync(join(output, group), {recursive:true});
  for (const [path, svg] of files) writeFileSync(join(output, path), svg + '\n');
  copyFileSync(join(__dirname, '..', 'LICENSE'), join(output, 'LICENSE'));
  copyFileSync(join(__dirname, 'SOURCES.md'), join(output, 'SOURCES.md'));
}
console.log(`Checked ${files.size} illustrations.` + (output ? ' Exported to ' + output : ''));
