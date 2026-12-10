// Node-side parity test for the ML health-score model (see
// claude/ml-health-engine-design.md section 16.9). Confirms this repo's
// onnxruntime-node inference matches the Python/onnxruntime predictions
// for the SAME 5 known rows (health_score_parity_fixture.json) -- if the
// Node-side one-hot encoding or feature order ever drifts from
// export_onnx.py, this test catches it instead of silently serving wrong
// health scores.
//
// Not wired into `npm test` (which uses node:test with a specific glob) --
// run it directly:
//   cd backend && node src/tests/healthScorePredictor.paritytest.js

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { predictHealthScore } from '../services/healthScorePredictor.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'health_score_parity_fixture.json'), 'utf-8')
);

const TOLERANCE = 0.3; // small floating-point/runtime slack, not a real discrepancy budget

async function run() {
  console.log(`Running parity test on ${fixture.rows.length} known rows...\n`);
  let allPass = true;

  for (let i = 0; i < fixture.rows.length; i++) {
    const row = fixture.rows[i];
    const expected = fixture.expected_health_scores[i];
    let actual;
    try {
      actual = await predictHealthScore(row);
    } catch (err) {
      console.log(`Row ${i}: ERROR -- ${err.message}`);
      allPass = false;
      continue;
    }
    const diff = Math.abs(actual - expected);
    const pass = diff <= TOLERANCE;
    if (!pass) allPass = false;
    console.log(
      `Row ${i}: expected=${expected}, got=${actual}, diff=${diff.toFixed(2)} -- ${pass ? 'PASS' : 'FAIL'}`
    );
  }

  console.log(
    allPass
      ? '\nALL ROWS PASS -- Node onnxruntime-node inference matches the Python model.'
      : '\nMISMATCH FOUND -- check health_score_feature_order.json is in sync with export_onnx.py, and that healthScorePredictor.js\'s one-hot/derivation logic has not drifted.'
  );
  process.exit(allPass ? 0 : 1);
}

run();
