'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSystemMetricsProvider } = require('../../dist/server/services/terminal-metrics');

function cpuSample(user, nice, sys, idle, irq = 0) {
  return { times: { user, nice, sys, idle, irq } };
}

test('la primera muestra devuelve cpuPct null, calcula ramPct redondeado y available true', () => {
  const metrics = createSystemMetricsProvider({
    cpus: () => [cpuSample(100, 0, 50, 850)],
    totalmem: () => 1000,
    freemem: () => 380,
    now: () => new Date('2026-01-02T03:04:05.000Z'),
  });
  const sample = metrics.sample();
  assert.equal(sample.cpuPct, null);
  assert.equal(sample.ramPct, 62);
  assert.equal(sample.available, true);
  assert.equal(sample.collectedAt, '2026-01-02T03:04:05.000Z');
});

test('la segunda muestra usa el delta de os.cpus() y actualiza RAM', () => {
  let cpus = [cpuSample(100, 0, 50, 850)];
  let free = 380;
  const metrics = createSystemMetricsProvider({
    cpus: () => cpus,
    totalmem: () => 1000,
    freemem: () => free,
    now: () => new Date('2026-01-02T03:04:05.000Z'),
  });
  metrics.sample();
  cpus = [cpuSample(180, 0, 70, 950)];
  free = 200;
  const second = metrics.sample();
  assert.equal(second.cpuPct, 50);
  assert.equal(second.ramPct, 80);
  assert.equal(second.available, true);

  cpus = [cpuSample(180, 0, 70, 1150)];
  const third = metrics.sample();
  assert.equal(third.cpuPct, 0);
  assert.equal(third.available, true);
});

test('un fallo total devuelve available false con ambas métricas null y nunca lanza', () => {
  const metrics = createSystemMetricsProvider({
    cpus: () => {
      throw new Error('sin cpu');
    },
    totalmem: () => {
      throw new Error('sin memoria');
    },
    freemem: () => {
      throw new Error('sin memoria libre');
    },
    now: () => new Date('2026-01-02T03:04:05.000Z'),
  });
  const sample = metrics.sample();
  assert.equal(sample.available, false);
  assert.equal(sample.cpuPct, null);
  assert.equal(sample.ramPct, null);
  assert.equal(sample.collectedAt, '2026-01-02T03:04:05.000Z');
});

test('ramPct se redondea y se acota entre 0 y 100', () => {
  const identity = (free) => ({
    cpus: () => [cpuSample(1, 0, 1, 1)],
    totalmem: () => 3,
    freemem: () => free,
  });
  assert.equal(createSystemMetricsProvider(identity(1)).sample().ramPct, 67);
  assert.equal(createSystemMetricsProvider(identity(0)).sample().ramPct, 100);
  assert.equal(createSystemMetricsProvider(identity(3)).sample().ramPct, 0);
  assert.equal(createSystemMetricsProvider(identity(5)).sample().ramPct, 0);
  assert.equal(createSystemMetricsProvider(identity(-1)).sample().ramPct, 100);
  assert.equal(createSystemMetricsProvider({ ...identity(1), totalmem: () => 0 }).sample().ramPct, null);
});

test('una métrica parcial mantiene available true con el campo faltante null', () => {
  const ramOnly = createSystemMetricsProvider({
    cpus: () => [],
    totalmem: () => 1000,
    freemem: () => 500,
  });
  const ramSample = ramOnly.sample();
  assert.equal(ramSample.cpuPct, null);
  assert.equal(ramSample.ramPct, 50);
  assert.equal(ramSample.available, true);

  let cpus = [cpuSample(10, 0, 10, 80)];
  const cpuOnly = createSystemMetricsProvider({
    cpus: () => cpus,
    totalmem: () => {
      throw new Error('memoria ilegible');
    },
    freemem: () => {
      throw new Error('memoria ilegible');
    },
  });
  cpuOnly.sample();
  cpus = [cpuSample(30, 0, 30, 140)];
  const cpuSampleResult = cpuOnly.sample();
  assert.equal(cpuSampleResult.ramPct, null);
  assert.equal(cpuSampleResult.cpuPct, 40);
  assert.equal(cpuSampleResult.available, true);
});

test('entradas malformadas de cpu o una excepción externa no hacen lanzar al proveedor', () => {
  const malformed = createSystemMetricsProvider({
    cpus: () => [{}, { times: null }, { times: { user: 'x', idle: NaN } }],
    totalmem: () => 1000,
    freemem: () => 250,
  });
  const sample = malformed.sample();
  assert.equal(sample.cpuPct, null);
  assert.equal(sample.ramPct, 75);
  assert.equal(sample.available, true);

  const exploding = createSystemMetricsProvider({
    cpus: () => {
      throw new Error('boom');
    },
    totalmem: () => {
      throw new Error('boom');
    },
    freemem: () => {
      throw new Error('boom');
    },
    now: () => {
      throw new Error('reloj roto');
    },
  });
  assert.doesNotThrow(() => exploding.sample());
  const degraded = exploding.sample();
  assert.equal(degraded.available, false);
  assert.equal(degraded.cpuPct, null);
  assert.equal(degraded.ramPct, null);
  assert.equal(typeof degraded.collectedAt, 'string');
});
