import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyXrayMetrics,
  computeLungZoneFeatures,
  formatFileSize,
  parseEvaluationMetrics,
  validateImageFile,
} from './predictionLogic';

test('validateImageFile accepts valid JPG, JPEG, and PNG files within size limit', () => {
  assert.equal(validateImageFile({ name: 'chest.jpg', type: 'image/jpeg', size: 102400 }).valid, true);
  assert.equal(validateImageFile({ name: 'scan.JPEG', type: 'image/jpeg', size: 204800 }).valid, true);
  assert.equal(validateImageFile({ name: 'xray.png', type: 'image/png', size: 512000 }).valid, true);
});

test('validateImageFile rejects unsupported file formats, empty files, and oversized files', () => {
  const pdfResult = validateImageFile({ name: 'report.pdf', type: 'application/pdf', size: 50000 });
  assert.equal(pdfResult.valid, false);
  assert.match(pdfResult.error ?? '', /JPG, JPEG, or PNG/);

  const txtResult = validateImageFile({ name: 'notes.txt', type: 'text/plain', size: 120 });
  assert.equal(txtResult.valid, false);

  const emptyResult = validateImageFile({ name: 'empty.png', type: 'image/png', size: 0 });
  assert.equal(emptyResult.valid, false);
  assert.match(emptyResult.error ?? '', /empty/i);

  const hugeResult = validateImageFile({
    name: 'huge.png',
    type: 'image/png',
    size: 11 * 1024 * 1024,
  });
  assert.equal(hugeResult.valid, false);
  assert.match(hugeResult.error ?? '', /10 MB/);
});

test('computeLungZoneFeatures and classifyXrayMetrics distinguish clear dark lungs from opaque asymmetric lungs', () => {
  const size = 150;
  // Synthetic clear normal chest X-ray buffer (dark symmetric lungs ~ brightness 45/255)
  const normalBuffer = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    normalBuffer[i * 4] = 45;
    normalBuffer[i * 4 + 1] = 45;
    normalBuffer[i * 4 + 2] = 45;
    normalBuffer[i * 4 + 3] = 255;
  }

  const normalFeatures = computeLungZoneFeatures(normalBuffer, size, size);
  const normalPrediction = classifyXrayMetrics(normalFeatures);
  assert.equal(normalPrediction.prediction, 'Normal');
  assert.ok(normalPrediction.confidenceScore >= 50 && normalPrediction.confidenceScore <= 99.4);

  // Synthetic pneumonia chest X-ray buffer (bright hazy opacity in right lower lung zone)
  const pneumoniaBuffer = new Uint8ClampedArray(normalBuffer);
  for (let y = Math.floor(size * 0.48); y < Math.floor(size * 0.72); y++) {
    for (let x = Math.floor(size * 0.62); x < Math.floor(size * 0.84); x++) {
      const idx = (y * size + x) * 4;
      pneumoniaBuffer[idx] = 210;
      pneumoniaBuffer[idx + 1] = 210;
      pneumoniaBuffer[idx + 2] = 210;
    }
  }

  const pneumoniaFeatures = computeLungZoneFeatures(pneumoniaBuffer, size, size);
  const pneumoniaPrediction = classifyXrayMetrics(pneumoniaFeatures);
  assert.equal(pneumoniaPrediction.prediction, 'Pneumonia Detected');
  assert.ok(pneumoniaFeatures.bilateralAsymmetry > normalFeatures.bilateralAsymmetry);
  assert.ok(pneumoniaPrediction.rawScore >= 0.5);
});

test('parseEvaluationMetrics returns null when metrics are absent or incomplete, and parses valid test metrics', () => {
  assert.equal(parseEvaluationMetrics(null), null);
  assert.equal(parseEvaluationMetrics({ accuracy: 0.92 }), null);

  const parsed = parseEvaluationMetrics({
    evaluatedAt: '2026-11-14T10:00:00Z',
    testSampleCount: 624,
    accuracy: 0.9135,
    precision: 0.902,
    recall: 0.9615,
    f1Score: 0.9308,
    confusionMatrix: {
      trueNormal: 195,
      falsePneumonia: 39,
      falseNormal: 15,
      truePneumonia: 375,
    },
  });

  assert.ok(parsed);
  assert.equal(parsed.testSampleCount, 624);
  assert.equal(parsed.confusionMatrix.truePneumonia, 375);
});

test('formatFileSize formats bytes, KB, and MB cleanly', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.00 MB');
});
