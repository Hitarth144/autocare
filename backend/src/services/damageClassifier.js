// Loads the trained car-damage DL model (converted from Keras -> ONNX) and
// runs inference on a photo buffer. Model + labels live in backend/ml/.
//
// Why ONNX instead of the original .keras/.tflite files directly:
// Node.js can't load a Keras file natively. We converted it once (offline)
// to the ONNX format, which the `onnxruntime-node` package can load with
// zero native build steps (prebuilt binaries ship inside the npm package,
// so `npm install` just works on Windows/Mac/Linux without extra tools).
//
// The exported ONNX graph already includes the MobileNetV2 preprocessing
// step (pixel scaling), so this file just needs to hand it raw 0-255 RGB
// pixel values resized to 224x224 — no manual normalization needed here.

import onnxruntime from 'onnxruntime-node';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { InferenceSession, Tensor } = onnxruntime;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODEL_PATH = path.join(__dirname, '../../ml/car_part_damage_model.onnx');
const CLASS_NAMES_PATH = path.join(__dirname, '../../ml/class_names.json');

const IMG_SIZE = 224;

let sessionPromise = null;
let classNames = null;

function getSession() {
  if (!sessionPromise) {
    sessionPromise = InferenceSession.create(MODEL_PATH);
  }
  return sessionPromise;
}

function getClassNames() {
  if (!classNames) {
    classNames = JSON.parse(fs.readFileSync(CLASS_NAMES_PATH, 'utf-8'));
  }
  return classNames;
}

/**
 * Classifies a car photo (as a raw image buffer — jpg/png/whatever multer
 * received) into one of the trained damage classes.
 * Returns { label, confidence, all_scores }.
 */
export class InvalidDamagePhotoError extends Error {}

export async function classifyDamageImage(imageBuffer) {
  let data;
  try {
    data = await sharp(imageBuffer)
      .autoOrient()
      .resize(IMG_SIZE, IMG_SIZE, { fit: 'fill' })
      .removeAlpha()
      .toColourspace('srgb')
      .raw()
      .toBuffer();
  } catch (cause) {
    throw new InvalidDamagePhotoError('Photo could not be decoded. Try a JPEG or PNG image.', { cause });
  }

  const session = await getSession();
  const names = getClassNames();

  const floatData = Float32Array.from(data);

  const inputName = session.inputNames[0];
  const outputName = session.outputNames[0];

  const tensor = new Tensor('float32', floatData, [1, IMG_SIZE, IMG_SIZE, 3]);
  const results = await session.run({ [inputName]: tensor });
  const scores = Array.from(results[outputName].data);

  const allScores = {};
  names.forEach((name, i) => {
    allScores[name] = scores[i];
  });

  let bestIdx = 0;
  for (let i = 1; i < scores.length; i++) {
    if (scores[i] > scores[bestIdx]) bestIdx = i;
  }

  return {
    label: names[bestIdx],
    confidence: scores[bestIdx],
    all_scores: allScores,
  };
}
