/**
 * AutoCare Intelligence - Local Photo AI Agent Test Script
 *
 * Usage:
 *   GEMINI_API_KEY=your_key GEMINI_MODEL=gemini-2.5-flash node ai-tests/test-local-photos.mjs
 *
 * Place test photos in ai-tests/photos/ and list them in testCases below.
 * Never invents results: if GEMINI_API_KEY or a photo file is missing, it reports SKIPPED.
 */

import fs from 'node:fs';
import path from 'node:path';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const testCases = [
  { file: 'ai-tests/photos/tyre-good.jpg', task: 'component', component: 'tyre', expected: 'good' },
  { file: 'ai-tests/photos/odometer.jpg', task: 'odometer', expected: 'numeric km' },
  { file: 'ai-tests/photos/plate.jpg', task: 'plate', expected: 'alphanumeric plate' },
  { file: 'ai-tests/photos/bill.jpg', task: 'bill', expected: 'service_date + total_cost' },
];

async function run() {
  console.log(`Model: ${GEMINI_MODEL}`);
  console.log('| file | expected | actual | correct or not |');
  console.log('| --- | --- | --- | --- |');

  for (const tc of testCases) {
    if (!GEMINI_API_KEY) {
      console.log(`| ${tc.file} | ${tc.expected} | SKIPPED (no GEMINI_API_KEY) | N/A |`);
      continue;
    }

    const fullPath = path.resolve(tc.file);
    if (!fs.existsSync(fullPath)) {
      console.log(`| ${tc.file} | ${tc.expected} | SKIPPED (file not found) | N/A |`);
      continue;
    }

    const base64Data = fs.readFileSync(fullPath).toString('base64');
    const prompt =
      tc.task === 'component'
        ? `Inspect ${tc.component} and return JSON { "condition": "good|warning|critical|unclear", "confidence": "low|medium|high" }`
        : `Extract ${tc.task} data as JSON.`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: 'image/jpeg', data: base64Data } }] }],
          generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
        }),
      },
    );

    const json = await res.json();
    const actual = json?.candidates?.[0]?.content?.parts?.[0]?.text || `HTTP ${res.status}`;
    console.log(`| ${tc.file} | ${tc.expected} | ${actual.replace(/\n/g, ' ')} | manual check |`);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
