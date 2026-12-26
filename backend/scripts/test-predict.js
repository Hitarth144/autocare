import fs from 'node:fs';
import path from 'node:path';
import { classifyDamageImage } from '../src/services/damageClassifier.js';

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log('Usage: node backend/scripts/test-predict.js <image1.jpg> [image2.jpg ...]');
  process.exit(0);
}

for (const filePath of args) {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    console.error(`[SKIP] File not found: ${resolved}`);
    continue;
  }
  const buffer = fs.readFileSync(resolved);
  const result = await classifyDamageImage(buffer);
  console.log(filePath, '=>', JSON.stringify(result));
}
