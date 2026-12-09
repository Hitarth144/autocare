/**
 * One-off Roboflow damage-model smoke test.
 *
 * Usage (PowerShell):
 *   $env:ROBOFLOW_API_KEY = 'your key'
 *   node ai-tests/roboflow-damage.mjs path\to\vehicle-photo.jpg
 *
 * The key is read only from the environment and sent in the Authorization
 * header. It is never written to disk or included in the request URL.
 */
import fs from 'node:fs';
import path from 'node:path';

const apiKey = process.env.ROBOFLOW_API_KEY;
const imagePath = process.argv[2];

if (!apiKey) {
  console.error('Missing ROBOFLOW_API_KEY environment variable.');
  process.exit(1);
}
if (!imagePath || !fs.existsSync(path.resolve(imagePath))) {
  console.error('Pass an existing local image path as the first argument.');
  process.exit(1);
}

const image = fs.readFileSync(path.resolve(imagePath));
if (image.byteLength > 20 * 1024 * 1024) {
  console.error('Image exceeds Roboflow Serverless API 20 MB request limit.');
  process.exit(1);
}

const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 45000);
try {
  const response = await fetch(
    'https://serverless.roboflow.com/vehicle-damage-detection-nuiry/2',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: image.toString('base64'),
      signal: controller.signal,
    },
  );

  const result = await response.json();
  if (!response.ok) {
    console.error(`Roboflow returned HTTP ${response.status}:`, result);
    process.exitCode = 1;
  } else {
    console.log(JSON.stringify(result, null, 2));
  }
} finally {
  clearTimeout(timeout);
}
