# Where Value Flows

**An interactive, open-source structural economic model exploring how global value ($128.0T nominal GDP, 3.55B workers) shifts under Wave 1 (Knowledge AI) and Wave 2 (Embodied Robotics) from 2026 to 2036.**

- **Live explainer:** [mahtabsoin.com/value-flows](https://mahtabsoin.com/value-flows/)
- **Author:** [Mahtab Soin](https://mahtabsoin.com) · Built with **Neon**
- **Published:** December 14, 2026 · **Version:** `v1.0.0`
- **License:** CC BY 4.0 (model, data & essay) · MIT (code)

---

## What's Inside

| File | Purpose |
| --- | --- |
| `index.html` | Zero-dependency, dual-theme (Light/Dark) interactive 5-chapter visual explainer + companion essay + agent export tools |
| `model.json` | Canonical machine-readable baseline anchors, calibrated scenarios, outputs, citation formats & changelog |
| `llms.txt` | Discreet AI-agent discovery manifest |
| `tests/invariants.mjs` | Zero-dependency Node.js audit verifying 6 hard accounting identities across 121 scenario-year combinations |
| `.github/workflows/ci.yml` | Automated CI running `node tests/invariants.mjs` on every push & PR |
| `.github/workflows/semi-annual-refresh.yml` | Scheduled May 1 & Nov 1 reminder issue to verify latest IMF / ILO / IEA / IFR releases |

---

## Verified 2026 Baselines vs. Structural Model

This is an **interactive structural thought-tool, not a crystal ball**. Every 2026 baseline figure is anchored to Oct–Nov 2026 official releases (IMF WEO Oct 2026, ILO / World Bank WDI, IEA WEO Nov 2026, IFR World Robotics Sep 2026, Goldman Sachs Physical AI Aug 2026); all 2027–2036 trajectories isolate pure AI + Robotics structural effects on a constant `$128.0T` baseline.

### Verify All Accounting Invariants Locally

```bash
node tests/invariants.mjs
```

Asserts all 6 conservation laws across **Friction & Risk**, **Sober Consensus**, **Transformative Surge**, and 8 extreme adversarial slider corners (`121` evaluations):
1. `t = 0`: `nominalGDP === 128.00`, `realGDP === 128.00`, `frictionalGap === 0`
2. `sum(sectorsNow.val) === nominalGDP`
3. `sum(regions.newGDP) === nominalGDP`
4. `humanNeeds + humanMeaning + agentMetabolic + agentObjective === nominalGDP`
5. `sum(labor + gap) === 3550M` (strictly monotonic Primary & Secondary)
6. `realGDP - nominalGDP === unpricedSurplus === cogUnpriced + roboUnpriced`

---

## For AI Agents & Researchers

- Fetch [`model.json`](./model.json) directly for parameters, baselines, and equations metadata.
- In any browser, inspect `window.VALUE_FLOWS_MODEL` (`computeEconomy(params, t)`, `getState()`, `setPreset()`, `setYear()`).
- Share any exact scenario via URL query params: `?act=1&yr=2031&preset=consensus` (or custom parameter overrides).

## Challenge an Assumption / Report an Error

Spot an accounting flaw, outdated source, or questionable elasticity? [Open a GitHub Issue](https://github.com/mahtabsoin/where-value-flows/issues/new), or click **Report an Error / Challenge an Assumption** on the live page to auto-attach your exact slider state.

## Citation

> Soin, M. (2026). *Where Value Flows: Interactive Two-Wave AI & Robotics Economic Model* (v1.0.0). https://mahtabsoin.com/value-flows/
