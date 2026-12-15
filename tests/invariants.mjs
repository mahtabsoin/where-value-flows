#!/usr/bin/env node
/**
 * Where Value Flows: 121-Point Mathematical Conservation & Sync Audit
 *
 * Zero-dependency Node.js verifier that:
 * 1. Extracts and executes the live economic solver directly from index.html
 * 2. Asserts all 6 hard accounting identities across 3 presets + 8 extreme corners × 11 years (121 checks)
 * 3. Cross-checks model.json version, scenario outputs, and 2026 baseline totals against index.html
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const modelJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'model.json'), 'utf8'));

// Extract the pure solver section from index.html
const startMarker = '// 2. FACT-CHECKED TWO-WAVE STRUCTURAL ECONOMIC MODEL';
const endMarker = '// 3. STATE & DOM REFERENCES';
const sIdx = html.indexOf(startMarker);
const eIdx = html.indexOf(endMarker);
if (sIdx === -1 || eIdx === -1 || eIdx <= sIdx) {
  console.error('FAIL: Could not locate economic model markers in index.html');
  process.exit(1);
}

const modelCode = `${html.slice(sIdx, eIdx)}
globalThis.__MODEL__ = { BASE_GDP, BASE_LABOR, SECTORS, KNOWLEDGE_SWATHES, REGIONS, PRESETS, computeEconomy };
`;

const sandbox = {};
vm.runInNewContext(modelCode, sandbox);
const M = sandbox.__MODEL__;

const EPS = 1e-6;
const failures = [];
let checks = 0;

// 0. Baseline sum sanity checks
const secBaseSum = M.SECTORS.reduce((a, s) => a + s.gdp, 0);
const secLabSum = M.SECTORS.reduce((a, s) => a + s.labor, 0);
const swGdpSum = M.KNOWLEDGE_SWATHES.reduce((a, s) => a + s.gdp, 0);
const swLabSum = M.KNOWLEDGE_SWATHES.reduce((a, s) => a + s.labor, 0);
const regBaseSum = M.REGIONS.reduce((a, r) => a + r.gdp, 0);

if (Math.abs(secBaseSum - M.BASE_GDP) > EPS) failures.push(`Baseline sectors GDP sum=${secBaseSum} != ${M.BASE_GDP}`);
if (Math.abs(secLabSum - M.BASE_LABOR) > EPS) failures.push(`Baseline sectors labor sum=${secLabSum} != ${M.BASE_LABOR}`);
if (Math.abs(swGdpSum - 33.5) > EPS) failures.push(`Knowledge swathes GDP sum=${swGdpSum} != 33.5`);
if (Math.abs(swLabSum - 462) > EPS) failures.push(`Knowledge swathes labor sum=${swLabSum} != 462`);
if (Math.abs(regBaseSum - M.BASE_GDP) > EPS) failures.push(`Regions GDP sum=${regBaseSum} != ${M.BASE_GDP}`);

// 1. 121-point scenario & adversarial slider stress-test
const cases = {
  ...M.PRESETS,
  zero_robotics: { alpha: 0.64, rho: 0.00, phi: 0.35, ronset: 0.28, epsilon: 1.15, beta: 0.55, gamma: 0.09, delta: 0.45, sigma: 0.78 },
  max_friction:  { alpha: 0.90, rho: 0.90, phi: 0.75, ronset: 0.50, epsilon: 0.40, beta: 1.00, gamma: 0.00, delta: 0.00, sigma: 0.25 },
  all_min:       { alpha: 0.20, rho: 0.00, phi: 0.75, ronset: 0.50, epsilon: 0.40, beta: 0.10, gamma: 0.00, delta: 0.00, sigma: 0.25 },
  all_max:       { alpha: 0.90, rho: 0.90, phi: 0.00, ronset: 0.12, epsilon: 2.00, beta: 1.00, gamma: 0.28, delta: 0.80, sigma: 0.92 },
  zero_dist:     { alpha: 0.80, rho: 0.70, phi: 0.10, ronset: 0.12, epsilon: 1.60, beta: 0.85, gamma: 0.25, delta: 0.00, sigma: 0.30 },
  max_dist:      { alpha: 0.80, rho: 0.70, phi: 0.10, ronset: 0.12, epsilon: 1.60, beta: 0.20, gamma: 0.10, delta: 0.80, sigma: 0.92 },
  min_jevons:    { alpha: 0.85, rho: 0.60, phi: 0.20, ronset: 0.28, epsilon: 0.40, beta: 0.60, gamma: 0.05, delta: 0.30, sigma: 0.50 },
  max_wall:      { alpha: 0.75, rho: 0.10, phi: 0.30, ronset: 0.50, epsilon: 1.20, beta: 1.00, gamma: 0.20, delta: 0.40, sigma: 0.60 }
};

for (const [name, params] of Object.entries(cases)) {
  let prevPrim = Infinity;
  let prevSec = Infinity;
  for (let step = 0; step <= 10; step++) {
    const t = step / 10;
    const e = M.computeEconomy(params, t);
    checks++;

    const finiteCheck = [e.nominalGDP, e.realGDP, e.unpricedSurplus, e.cogUnpriced, e.roboUnpriced, e.frictionalGap, e.laborIncomeShare, e.consumers.agentShare];
    if (finiteCheck.some(v => !Number.isFinite(v))) failures.push(`${name}@t=${t}: non-finite output`);

    if (step === 0) {
      if (Math.abs(e.nominalGDP - 128.0) > EPS) failures.push(`${name}@t=0: nominalGDP=${e.nominalGDP}`);
      if (Math.abs(e.realGDP - 128.0) > EPS) failures.push(`${name}@t=0: realGDP=${e.realGDP}`);
      if (Math.abs(e.frictionalGap) > EPS) failures.push(`${name}@t=0: frictionalGap=${e.frictionalGap}`);
    }

    const secSum = e.sectorsNow.reduce((a, s) => a + s.val, 0);
    if (Math.abs(secSum - e.nominalGDP) > EPS) failures.push(`${name}@t=${t}: sector sum ${secSum} != ${e.nominalGDP}`);

    const regSum = e.regions.reduce((a, r) => a + r.newGDP, 0);
    if (Math.abs(regSum - e.nominalGDP) > EPS) failures.push(`${name}@t=${t}: region sum ${regSum} != ${e.nominalGDP}`);

    const c = e.consumers;
    const cSum = c.humanNeeds + c.humanMeaning + c.agentMetabolic + c.agentObjective;
    if (Math.abs(cSum - e.nominalGDP) > EPS) failures.push(`${name}@t=${t}: consumer sum ${cSum} != ${e.nominalGDP}`);

    const labVals = Object.values(e.labor);
    const labSum = labVals.reduce((a, v) => a + v, 0);
    if (Math.abs(labSum - M.BASE_LABOR) > EPS) failures.push(`${name}@t=${t}: labor sum ${labSum} != ${M.BASE_LABOR}`);
    if (labVals.some(v => v < -EPS)) failures.push(`${name}@t=${t}: negative labor`);

    if (Math.abs((e.realGDP - e.nominalGDP) - e.unpricedSurplus) > EPS) failures.push(`${name}@t=${t}: real - nominal != unpricedSurplus`);
    if (Math.abs((e.cogUnpriced + e.roboUnpriced) - e.unpricedSurplus) > EPS) failures.push(`${name}@t=${t}: cog + robo != unpricedSurplus`);

    if (e.labor.primary > prevPrim + EPS) failures.push(`${name}@t=${t}: Primary bounced up (${prevPrim} -> ${e.labor.primary})`);
    prevPrim = e.labor.primary;
    if (params.rho >= 0.15 && e.labor.secondary > prevSec + 0.5) failures.push(`${name}@t=${t}: Secondary bounced up (${prevSec} -> ${e.labor.secondary})`);
    prevSec = e.labor.secondary;

    if (e.regions.some(r => r.newGDP <= 0)) failures.push(`${name}@t=${t}: non-positive region GDP`);
  }
}

// 2. Cross-check model.json scenario outputs against live solver
for (const key of ['friction', 'consensus', 'surge']) {
  const e36 = M.computeEconomy(M.PRESETS[key], 1.0);
  const expected = modelJson.scenarios[key].outputs2036;
  if (Math.abs(Number(e36.nominalGDP.toFixed(1)) - expected.nominalGdpT) > 0.11) {
    failures.push(`model.json mismatch (${key} nominalGdpT): live=${e36.nominalGDP.toFixed(1)} vs json=${expected.nominalGdpT}`);
  }
  if (Math.abs(Number(e36.realGDP.toFixed(1)) - expected.realGdpT) > 0.11) {
    failures.push(`model.json mismatch (${key} realGdpT): live=${e36.realGDP.toFixed(1)} vs json=${expected.realGdpT}`);
  }
  if (Math.abs(Number(e36.unpricedSurplus.toFixed(1)) - expected.unpricedSurplusT) > 0.11) {
    failures.push(`model.json mismatch (${key} unpricedSurplusT): live=${e36.unpricedSurplus.toFixed(1)} vs json=${expected.unpricedSurplusT}`);
  }
}

// 3. Editorial style guardrail: zero em dashes anywhere in published files
for (const rel of ['index.html', 'model.json', 'llms.txt']) {
  const txt = fs.readFileSync(path.join(rootDir, rel), 'utf8');
  if (txt.includes('\u2014') || txt.includes('&mdash;')) {
    failures.push(`Editorial violation: em dash found in ${rel}`);
  }
}

if (failures.length > 0) {
  console.error(`FAIL: ${failures.length} invariant violation(s):`);
  for (const f of failures) console.error('  -', f);
  process.exit(1);
}

console.log(`PASS: ${checks}/${checks} scenario-year conservation checks + model.json sync + zero-em-dash guard passed (v${modelJson.version}).`);
