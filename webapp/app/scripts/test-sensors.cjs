const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const filename = path.join(__dirname, '../src/utils/sensorDisplay.ts');
const mod = new Module(filename, module);
mod.filename = filename;
mod.paths = module.paths;
mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { sensorDisplay, LIGHT_FULL_SCALE_LUX } = mod.exports;
const empty = { humidity: null, temperature: null, light: null, water: null, range: null };

test('missing readings remain unknown, including the binary water sensor', () => {
  const view = sensorDisplay(empty);
  assert.equal(view.humidityText, '—');
  assert.equal(view.temperatureText, '—');
  assert.equal(view.lightText, '—');
  assert.equal(view.waterLabel, 'нет данных');
  assert.equal(view.rangeText, 'Нет показаний');
  assert.equal(view.lightFill, 0);
});

test('lux is converted to the percentage gauge while keeping the physical reading accessible', () => {
  const view = sensorDisplay({ ...empty, light: LIGHT_FULL_SCALE_LUX * 0.65 });
  assert.equal(view.lightText, '65');
  assert.equal(view.lightFill, 0.65);
  assert.match(view.lightLabel, /1300 люкс/);
});

test('temperature uses Russian decimals and actual session limits', () => {
  const view = sensorDisplay({ ...empty, temperature: 24.6, range: { lowest: 22.1, highest: 25 } });
  assert.equal(view.temperatureText, '24,6');
  assert.equal(view.temperatureFill, 24.6 / 40);
  assert.equal(view.rangeText, 'Мин 22,1° · макс 25,0°');
});

test('invalid values never produce NaN geometry and gauges stay within their tracks', () => {
  const invalid = sensorDisplay({ ...empty, humidity: NaN, temperature: Infinity, light: -200 });
  assert.equal(invalid.humidityText, '—');
  assert.equal(invalid.temperatureText, '—');
  assert.equal(invalid.lightFill, 0);
  const high = sensorDisplay({ ...empty, humidity: 150, temperature: 80, light: 5000 });
  assert.equal(high.humidityFill, 1);
  assert.equal(high.temperatureFill, 1);
  assert.equal(high.lightFill, 1);
});

test('water presence follows the binary hardware reading', () => {
  assert.equal(sensorDisplay({ ...empty, water: 1 }).waterLabel, 'да');
  assert.equal(sensorDisplay({ ...empty, water: 0 }).waterLabel, 'нет');
});
