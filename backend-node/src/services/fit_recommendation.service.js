const pool = require('../config/db');

const SUPPORTED_PRODUCT_KINDS = ['top', 'bottom', 'one_piece'];

const REQUIRED_MEASUREMENT_ALIASES = {
  top: [
    ['chest_width', 'width', 'half_chest', 'chest_half'],
    ['chest', 'bust', 'chest_circumference', 'bust_circumference'],
  ],
  bottom: [
    ['waist_width', 'half_waist'],
    ['waist', 'full_waist', 'waist_circumference'],
  ],
  one_piece: [
    ['bust', 'chest', 'chest_circumference', 'bust_circumference'],
    ['chest_width', 'width', 'half_chest', 'chest_half'],
  ],
};

const SECONDARY_MEASUREMENT_ALIASES = {
  top: [
    ['length', 'front_length', 'back_length'],
  ],
  bottom: [
    ['hip_width', 'half_hip'],
    ['hip', 'hip_circumference'],
    ['length', 'total_length', 'outseam'],
    ['inseam'],
  ],
  one_piece: [
    ['waist_width', 'half_waist'],
    ['waist', 'full_waist', 'waist_circumference'],
    ['hip_width', 'half_hip'],
    ['hip', 'hip_circumference'],
    ['length', 'total_length'],
  ],
};

const FIT_ALLOWANCE = {
  slim: { primaryEase: 4, secondaryEase: 1.5, tolerance: 1.5 },
  regular: { primaryEase: 8, secondaryEase: 2, tolerance: 2 },
  relaxed: { primaryEase: 10, secondaryEase: 3, tolerance: 3 },
  oversized: { primaryEase: 12, secondaryEase: 4, tolerance: 4 },
  boxy: { primaryEase: 12, secondaryEase: 4, tolerance: 4 },
  baggy: { primaryEase: 12, secondaryEase: 4, tolerance: 4 },
  wide_leg: { primaryEase: 10, secondaryEase: 4, tolerance: 4 },
  straight_leg: { primaryEase: 8, secondaryEase: 3, tolerance: 3 },
  cropped: { primaryEase: 8, secondaryEase: 4, tolerance: 4 },
};

const STRETCH_DECISION = {
  none: { extraTolerance: 0, stayBias: 0, roominessBuffer: 0 },
  low: { extraTolerance: 0.5, stayBias: 2, roominessBuffer: 0.5 },
  medium: { extraTolerance: 1, stayBias: 4, roominessBuffer: 1 },
  high: { extraTolerance: 1.5, stayBias: 6, roominessBuffer: 1.5 },
};

function noRecommendation(productId, productSlot, source, reason) {
  return {
    success: true,
    productId: Number(productId),
    recommendedSize: null,
    visibleSizeWindow: [],
    confidence: 0,
    source,
    reason,
    productSlot: productSlot || 'unknown',
  };
}

function normalizeText(value) {
  if (value === undefined || value === null) return '';
  return String(value).trim();
}

function normalizeSizeLabel(value) {
  return normalizeText(value).toLowerCase();
}

function normalizeMeasurementKey(value) {
  return normalizeText(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function normalizeNumber(value) {
  if (value === undefined || value === null || value === '') return null;
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : null;
}

function validateUserProfile(input) {
  const profile = input || {};
  const heightCm = normalizeNumber(profile.heightCm);
  const weightKg = normalizeNumber(profile.weightKg);
  const gender = normalizeText(profile.gender).toLowerCase();
  const bodyTemplate = normalizeText(profile.bodyTemplate).toLowerCase();

  if (!heightCm || heightCm < 100 || heightCm > 240) {
    const error = new Error('heightCm is required and must be numeric');
    error.statusCode = 400;
    throw error;
  }

  if (!weightKg || weightKg < 30 || weightKg > 250) {
    const error = new Error('weightKg is required and must be numeric');
    error.statusCode = 400;
    throw error;
  }

  if (!gender) {
    const error = new Error('gender is required');
    error.statusCode = 400;
    throw error;
  }

  return {
    heightCm,
    weightKg,
    gender,
    bodyTemplate,
    usualTopSize: normalizeText(profile.usualTopSize),
    usualBottomSize: normalizeText(profile.usualBottomSize),
  };
}

async function loadProduct(productId) {
  const [rows] = await pool.query(
    `
    SELECT id, product_kind, fit_type, stretch_level, status, is_active
    FROM products
    WHERE id = ?
    LIMIT 1
    `,
    [productId]
  );

  return rows[0] || null;
}

async function loadSizeChartRows(productId) {
  const [rows] = await pool.query(
    `
    SELECT
      id,
      product_id,
      size_label,
      chest_cm,
      waist_cm,
      hip_cm,
      shoulder_cm,
      sleeve_cm,
      length_cm,
      inseam_cm,
      sort_order
    FROM product_size_chart_rows
    WHERE product_id = ?
    ORDER BY sort_order ASC, id ASC
    `,
    [productId]
  );

  if (rows.length === 0) return [];

  const rowIds = rows.map((row) => row.id);
  const [measurements] = await pool.query(
    `
    SELECT size_chart_row_id, measurement_key, measurement_label, value_cm, sort_order
    FROM product_size_chart_measurements
    WHERE size_chart_row_id IN (?)
    ORDER BY sort_order ASC, id ASC
    `,
    [rowIds]
  );

  const byRowId = new Map();
  measurements.forEach((measurement) => {
    const current = byRowId.get(measurement.size_chart_row_id) || [];
    current.push({
      measurement_key: measurement.measurement_key,
      measurement_label: measurement.measurement_label,
      value_cm: normalizeNumber(measurement.value_cm),
      sort_order: Number(measurement.sort_order || 0),
    });
    byRowId.set(measurement.size_chart_row_id, current);
  });

  return rows.map((row) => ({
    id: row.id,
    productId: row.product_id,
    size_label: normalizeText(row.size_label),
    sort_order: Number(row.sort_order || 0),
    measurements: [
      ...fixedMeasurementsFromRow(row),
      ...(byRowId.get(row.id) || []),
    ],
  }));
}

function fixedMeasurementsFromRow(row) {
  const fixedFields = [
    ['chest_cm', 'chest'],
    ['waist_cm', 'waist'],
    ['hip_cm', 'hip'],
    ['shoulder_cm', 'shoulder'],
    ['sleeve_cm', 'sleeve_length'],
    ['length_cm', 'length'],
    ['inseam_cm', 'inseam'],
  ];

  return fixedFields
    .map(([field, key], index) => ({
      measurement_key: key,
      measurement_label: key,
      value_cm: normalizeNumber(row[field]),
      sort_order: 100 + index,
    }))
    .filter((measurement) => measurement.value_cm !== null);
}

function estimateBodyMeasurements(profile) {
  const height = profile.heightCm;
  const weight = profile.weightKg;
  const bmi = weight / ((height / 100) ** 2);
  const isFemale = profile.gender.includes('female') || profile.gender === 'woman';
  const template = profile.bodyTemplate;

  let chest = height * (isFemale ? 0.49 : 0.53) + (bmi - 22) * 1.15;
  let waist = height * (isFemale ? 0.39 : 0.45) + (bmi - 22) * 1.35;
  let hip = height * (isFemale ? 0.53 : 0.50) + (bmi - 22) * 1.05;

  if (['athletic', 'muscular'].includes(template)) {
    chest += isFemale ? 2.5 : 5.5;
    waist -= 1;
  } else if (['slim', 'lean'].includes(template)) {
    chest -= 3;
    waist -= 3;
    hip -= 2;
  } else if (['curvy', 'pear'].includes(template)) {
    waist += 1;
    hip += 5;
  } else if (['plus', 'broad', 'full'].includes(template)) {
    chest += 4;
    waist += 4;
    hip += 4;
  }

  return {
    chest: clamp(chest, 65, 150),
    bust: clamp(chest, 65, 150),
    waist: clamp(waist, 55, 150),
    hip: clamp(hip, 70, 160),
    topLength: clamp(height * 0.38, 50, 85),
    bottomLength: clamp(height * 0.56, 85, 120),
    inseam: clamp(height * 0.45, 65, 95),
    onePieceLength: clamp(height * 0.78, 120, 170),
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function round(value, digits = 1) {
  if (!Number.isFinite(value)) return null;
  const multiplier = 10 ** digits;
  return Math.round(value * multiplier) / multiplier;
}

function measurementsToMap(row) {
  const map = new Map();

  row.measurements.forEach((measurement) => {
    const key = normalizeMeasurementKey(measurement.measurement_key);
    const value = normalizeNumber(measurement.value_cm);

    if (!key || value === null || map.has(key)) return;
    map.set(key, value);
  });

  return map;
}

function findMeasurementValue(map, aliasGroups) {
  for (const aliases of aliasGroups) {
    for (const alias of aliases) {
      const key = normalizeMeasurementKey(alias);
      if (map.has(key)) {
        return {
          key,
          value: map.get(key),
          isHalfMeasurement: key.includes('width') || key.includes('half'),
        };
      }
    }
  }

  return null;
}

function targetForMeasurement(productKind, measurement, body, allowance, required) {
  const key = measurement?.key || '';
  const ease = required ? allowance.primaryEase : allowance.secondaryEase;

  if (['chest_width', 'width', 'half_chest', 'chest_half'].includes(key)) {
    // Top "Width" usually means flat garment width, so compare against half
    // of the estimated chest circumference plus half of the intended ease.
    return (body.chest + ease) / 2;
  }

  if (['waist_width', 'half_waist'].includes(key)) {
    return (body.waist + ease) / 2;
  }

  if (['hip_width', 'half_hip'].includes(key)) {
    return (body.hip + ease) / 2;
  }

  if (['chest', 'bust', 'chest_circumference', 'bust_circumference'].includes(key)) {
    return body.chest + ease;
  }

  if (['waist', 'full_waist', 'waist_circumference'].includes(key)) {
    return body.waist + ease;
  }

  if (['hip', 'hip_circumference'].includes(key)) {
    return body.hip + ease;
  }

  if (key === 'inseam') return body.inseam;

  if (['length', 'front_length', 'back_length', 'total_length', 'outseam'].includes(key)) {
    if (productKind === 'bottom') return body.bottomLength;
    if (productKind === 'one_piece') return body.onePieceLength;
    return body.topLength;
  }

  return null;
}

function describeMeasurementType(measurement) {
  if (!measurement) return 'unknown';
  const key = measurement.key || '';
  if (['chest_width', 'width', 'half_chest', 'chest_half'].includes(key)) {
    return 'flat_half_chest_width';
  }
  if (['waist_width', 'half_waist'].includes(key)) {
    return 'flat_half_waist_width';
  }
  if (['hip_width', 'half_hip'].includes(key)) {
    return 'flat_half_hip_width';
  }
  return 'circumference_or_length';
}

function scoreRow(row, productKind, body, allowance, stretchRules) {
  const map = measurementsToMap(row);
  const requiredMeasurement = findMeasurementValue(
    map,
    REQUIRED_MEASUREMENT_ALIASES[productKind] || []
  );

  if (!requiredMeasurement) {
    return null;
  }

  const requiredTarget = targetForMeasurement(
    productKind,
    requiredMeasurement,
    body,
    allowance,
    true
  );

  if (!requiredTarget) return null;

  const requiredDelta = requiredMeasurement.value - requiredTarget;
  const requiredMeasurementDebug = {
    key: requiredMeasurement.key,
    interpretation: describeMeasurementType(requiredMeasurement),
    chartValueCm: round(requiredMeasurement.value),
    targetCm: round(requiredTarget),
    deltaCm: round(requiredDelta),
  };

  if (requiredDelta < -(allowance.tolerance + stretchRules.extraTolerance)) {
    return {
      row,
      disqualified: true,
      hasRequired: true,
      score: -999,
      matchedCount: 1,
      requiredMeasurement: requiredMeasurementDebug,
      secondaryMeasurement: null,
    };
  }

  let score = 100 - Math.abs(requiredDelta) * 7;
  if (requiredDelta >= 0 && requiredDelta <= allowance.primaryEase) {
    score += 10;
  }
  if (requiredDelta > allowance.primaryEase * 1.8) {
    score -= Math.min(35, requiredDelta * 2);
  }

  let matchedCount = 1;
  let secondaryMeasurementDebug = null;
  const secondaryMeasurement = findMeasurementValue(
    map,
    SECONDARY_MEASUREMENT_ALIASES[productKind] || []
  );

  if (secondaryMeasurement) {
    const secondaryTarget = targetForMeasurement(
      productKind,
      secondaryMeasurement,
      body,
      allowance,
      false
    );

    if (secondaryTarget) {
      const secondaryDelta = secondaryMeasurement.value - secondaryTarget;
      score += Math.max(-12, 12 - Math.abs(secondaryDelta) * 1.5);
      matchedCount += 1;
      secondaryMeasurementDebug = {
        key: secondaryMeasurement.key,
        interpretation: describeMeasurementType(secondaryMeasurement),
        chartValueCm: round(secondaryMeasurement.value),
        targetCm: round(secondaryTarget),
        deltaCm: round(secondaryDelta),
      };
    }
  }

  return {
    row,
    disqualified: false,
    hasRequired: true,
    score,
    matchedCount,
    requiredMeasurement: requiredMeasurementDebug,
    secondaryMeasurement: secondaryMeasurementDebug,
  };
}

function getAllowance(fitType) {
  const normalized = normalizeMeasurementKey(fitType || 'regular');
  return FIT_ALLOWANCE[normalized] || FIT_ALLOWANCE.regular;
}

function getStretchRules(stretchLevel) {
  const normalized = normalizeMeasurementKey(stretchLevel || 'none');
  return STRETCH_DECISION[normalized] || STRETCH_DECISION.none;
}

function getAnchorInfo(profile, productKind, chartRows) {
  let anchorType = null;
  let anchorUsed = '';

  if (productKind === 'top') {
    anchorType = 'usualTopSize';
    anchorUsed = profile.usualTopSize;
  } else if (productKind === 'bottom') {
    anchorType = 'usualBottomSize';
    anchorUsed = profile.usualBottomSize;
  } else if (productKind === 'one_piece') {
    if (profile.usualTopSize) {
      anchorType = 'usualTopSize';
      anchorUsed = profile.usualTopSize;
    } else if (profile.usualBottomSize) {
      anchorType = 'usualBottomSize';
      anchorUsed = profile.usualBottomSize;
    }
  }

  const normalizedAnchor = normalizeSizeLabel(anchorUsed);
  const anchorIndex = normalizedAnchor
    ? chartRows.findIndex(
        (row) => normalizeSizeLabel(row.size_label) === normalizedAnchor
      )
    : -1;

  return {
    anchorUsed: anchorUsed || null,
    anchorType,
    anchorFoundInChart: anchorIndex !== -1,
    anchorIndex: anchorIndex !== -1 ? anchorIndex : null,
  };
}

function compareScores(a, b) {
  if (b.score !== a.score) return b.score - a.score;
  return a.row.sort_order - b.row.sort_order;
}

function findScoredRowForChartIndex(scoredRows, chartRows, targetIndex) {
  if (targetIndex === null || targetIndex === undefined || targetIndex < 0) {
    return null;
  }

  const targetLabel = normalizeSizeLabel(chartRows[targetIndex]?.size_label);

  return (
    scoredRows.find(
      (score) => normalizeSizeLabel(score.row.size_label) === targetLabel
    ) || null
  );
}

function findNearestEligible(eligibleRows, chartRows, startIndex, direction) {
  if (startIndex === null || startIndex === undefined || startIndex < 0) {
    return null;
  }

  if (direction === 'up') {
    for (let index = startIndex + 1; index < chartRows.length; index += 1) {
      const candidate = findScoredRowForChartIndex(eligibleRows, chartRows, index);
      if (candidate) return { candidate, index };
    }
    return null;
  }

  for (let index = startIndex - 1; index >= 0; index -= 1) {
    const candidate = findScoredRowForChartIndex(eligibleRows, chartRows, index);
    if (candidate) return { candidate, index };
  }

  return null;
}

function selectRecommendationFromAnchor({
  chartRows,
  scoredRows,
  eligibleRows,
  anchorInfo,
  allowance,
  stretchRules,
}) {
  const sortedEligibleRows = [...eligibleRows].sort(compareScores);
  const bestOverall = sortedEligibleRows[0];

  if (!anchorInfo.anchorUsed) {
    return {
      best: bestOverall,
      anchorDecision: {
        ...anchorInfo,
        recommendedIndex: chartRows.findIndex(
          (row) =>
            normalizeSizeLabel(row.size_label) ===
            normalizeSizeLabel(bestOverall.row.size_label)
        ),
        movedFromAnchor: false,
        moveDirection: null,
        moveReason:
          'No usual size anchor was provided, so the best chart-backed fit score was used.',
      },
    };
  }

  if (!anchorInfo.anchorFoundInChart) {
    return {
      best: bestOverall,
      anchorDecision: {
        ...anchorInfo,
        recommendedIndex: chartRows.findIndex(
          (row) =>
            normalizeSizeLabel(row.size_label) ===
            normalizeSizeLabel(bestOverall.row.size_label)
        ),
        movedFromAnchor: false,
        moveDirection: null,
        moveReason:
          'The usual size anchor was not found in this product size chart, so the best chart-backed fit score was used.',
      },
    };
  }

  const anchorScore = findScoredRowForChartIndex(
    scoredRows,
    chartRows,
    anchorInfo.anchorIndex
  );

  if (!anchorScore) {
    return {
      best: bestOverall,
      anchorDecision: {
        ...anchorInfo,
        recommendedIndex: chartRows.findIndex(
          (row) =>
            normalizeSizeLabel(row.size_label) ===
            normalizeSizeLabel(bestOverall.row.size_label)
        ),
        movedFromAnchor: true,
        moveDirection: null,
        moveReason:
          'The anchor size exists in the chart but does not contain enough useful measurements to score, so the closest chart-backed size was used.',
      },
    };
  }

  if (anchorScore.disqualified) {
    const upwardCandidate = findNearestEligible(
      eligibleRows,
      chartRows,
      anchorInfo.anchorIndex,
      'up'
    );

    if (upwardCandidate) {
      return {
        best: upwardCandidate.candidate,
        anchorDecision: {
          ...anchorInfo,
          recommendedIndex: upwardCandidate.index,
          movedFromAnchor: true,
          moveDirection: 'up',
          moveReason:
            'The anchor size was rejected because its required fit measurement falls below the target, so the nearest larger chart-backed size was used.',
        },
      };
    }

    return {
      best: bestOverall,
      anchorDecision: {
        ...anchorInfo,
        recommendedIndex: chartRows.findIndex(
          (row) =>
            normalizeSizeLabel(row.size_label) ===
            normalizeSizeLabel(bestOverall.row.size_label)
        ),
        movedFromAnchor: true,
        moveDirection:
          chartRows.findIndex(
            (row) =>
              normalizeSizeLabel(row.size_label) ===
              normalizeSizeLabel(bestOverall.row.size_label)
          ) > anchorInfo.anchorIndex
            ? 'up'
            : 'down',
        moveReason:
          'The anchor size was rejected by the chart fit check, so the best remaining eligible chart-backed size was used.',
      },
    };
  }

  const anchorDelta = anchorScore.requiredMeasurement?.deltaCm ?? 0;
  const moveScoreThreshold = 10 + stretchRules.stayBias;
  const nearestLarger = findNearestEligible(
    eligibleRows,
    chartRows,
    anchorInfo.anchorIndex,
    'up'
  );
  const nearestSmaller = findNearestEligible(
    eligibleRows,
    chartRows,
    anchorInfo.anchorIndex,
    'down'
  );

  if (
    nearestLarger &&
    anchorDelta < -0.75 &&
    nearestLarger.candidate.score >= anchorScore.score + moveScoreThreshold
  ) {
    return {
      best: nearestLarger.candidate,
      anchorDecision: {
        ...anchorInfo,
        recommendedIndex: nearestLarger.index,
        movedFromAnchor: true,
        moveDirection: 'up',
        moveReason:
          'The anchor size scored as slightly too tight on the required measurement, and the next larger size fit materially better.',
      },
    };
  }

  if (
    nearestSmaller &&
    anchorDelta > allowance.primaryEase + 1.5 + stretchRules.roominessBuffer &&
    nearestSmaller.candidate.score >= anchorScore.score + moveScoreThreshold
  ) {
    return {
      best: nearestSmaller.candidate,
      anchorDecision: {
        ...anchorInfo,
        recommendedIndex: nearestSmaller.index,
        movedFromAnchor: true,
        moveDirection: 'down',
        moveReason:
          'The anchor size looked clearly roomier than needed, and the next smaller size fit materially better.',
      },
    };
  }

  return {
    best: anchorScore,
    anchorDecision: {
      ...anchorInfo,
      recommendedIndex: anchorInfo.anchorIndex,
      movedFromAnchor: false,
      moveDirection: 'stay',
      moveReason:
        'The usual size anchor was kept because the chart did not provide strong enough evidence to move away from it.',
    },
  };
}

function buildVisibleSizeWindow(sizeLabels, recommendedSize) {
  const index = sizeLabels.findIndex(
    (size) => normalizeSizeLabel(size) === normalizeSizeLabel(recommendedSize)
  );

  if (index === -1) return [];
  if (sizeLabels.length <= 3) return sizeLabels;

  let start = Math.max(0, index - 1);
  let end = start + 3;

  if (end > sizeLabels.length) {
    end = sizeLabels.length;
    start = Math.max(0, end - 3);
  }

  return sizeLabels.slice(start, end);
}

function confidenceFromScore(bestScore, chartRows, matchedCount) {
  if (!bestScore || matchedCount === 0) return 0;

  const requiredDeltaAbs = Math.abs(
    bestScore.requiredMeasurement?.deltaCm ?? 99
  );
  const hasOnlyBasicChart = matchedCount <= 2;

  let confidence = matchedCount > 1 ? 58 : 42;
  confidence += Math.max(0, Math.min(14, bestScore.score - 76));
  confidence += requiredDeltaAbs <= 1.5 ? 8 : requiredDeltaAbs <= 3 ? 4 : 0;
  confidence += matchedCount >= 3 ? 8 : 0;
  confidence += chartRows.length >= 3 ? 3 : 0;

  let maxConfidence = 78;

  if (matchedCount >= 2) {
    maxConfidence = hasOnlyBasicChart ? 84 : 85;
  }

  if (matchedCount >= 3 && requiredDeltaAbs <= 1.5 && bestScore.score >= 88) {
    maxConfidence = 90;
  }

  return Math.round(clamp(confidence, matchedCount > 1 ? 50 : 30, maxConfidence));
}

function buildDebugInfo({
  body,
  best,
  scoredRows,
  chartRows,
  productKind,
  fitType,
  stretchLevel,
  anchorDecision,
  reason,
}) {
  return {
    estimatedBodyMeasurements: body
      ? {
          chestCm: round(body.chest),
          bustCm: round(body.bust),
          waistCm: round(body.waist),
          hipCm: round(body.hip),
          topLengthCm: round(body.topLength),
          bottomLengthCm: round(body.bottomLength),
          inseamCm: round(body.inseam),
          onePieceLengthCm: round(body.onePieceLength),
        }
      : null,
    productKind,
    fitType,
    stretchLevel,
    anchorUsed: anchorDecision?.anchorUsed || null,
    anchorType: anchorDecision?.anchorType || null,
    anchorFoundInChart: anchorDecision?.anchorFoundInChart || false,
    anchorIndex:
      anchorDecision?.anchorIndex === undefined ? null : anchorDecision.anchorIndex,
    recommendedIndex:
      anchorDecision?.recommendedIndex === undefined
        ? null
        : anchorDecision.recommendedIndex,
    movedFromAnchor: anchorDecision?.movedFromAnchor || false,
    moveDirection: anchorDecision?.moveDirection || null,
    moveReason: anchorDecision?.moveReason || null,
    requiredMeasurementUsed: best?.requiredMeasurement || null,
    chartValuesPerSize: chartRows.map((row) => ({
      size: row.size_label,
      measurements: row.measurements.map((measurement) => ({
        key: measurement.measurement_key,
        label: measurement.measurement_label,
        valueCm: round(measurement.value_cm),
      })),
    })),
    scoresPerSize: scoredRows.map((score) => ({
      size: score.row.size_label,
      score: round(score.score),
      disqualified: score.disqualified,
      matchedCount: score.matchedCount,
      requiredMeasurement: score.requiredMeasurement,
      secondaryMeasurement: score.secondaryMeasurement,
    })),
    decision: reason,
  };
}

function withDebug(result, debugEnabled, debugInfo) {
  if (!debugEnabled) return result;
  return {
    ...result,
    debug: debugInfo,
  };
}

async function recommendProductSize(productId, userProfileInput, options = {}) {
  const debugEnabled = options.debug === true;
  const profile = validateUserProfile(userProfileInput);
  const product = await loadProduct(productId);

  if (!product || Number(product.is_active) !== 1 || product.status !== 'approved') {
    const error = new Error('Product not found');
    error.statusCode = 404;
    throw error;
  }

  const productKind = normalizeMeasurementKey(product.product_kind || 'unknown');
  const fitType = normalizeMeasurementKey(product.fit_type || 'regular');
  const stretchLevel = normalizeMeasurementKey(product.stretch_level || 'none');
  const chartRows = await loadSizeChartRows(productId);
  const body = estimateBodyMeasurements(profile);
  const allowance = getAllowance(fitType);
  const stretchRules = getStretchRules(stretchLevel);
  const anchorInfo = getAnchorInfo(profile, productKind, chartRows);

  console.log('[Fit Engine] recommendation input', {
    productId: Number(productId),
    productKind,
    fitType,
    stretchLevel,
    anchorUsed: anchorInfo.anchorUsed,
    chartRowsCount: chartRows.length,
  });

  if (!SUPPORTED_PRODUCT_KINDS.includes(productKind)) {
    const result = noRecommendation(
      productId,
      productKind,
      'unsupported_product_kind',
      'Size recommendation is not available for this product kind yet.'
    );
    console.log('[Fit Engine] recommendation result', result);
    return withDebug(
      result,
      debugEnabled,
      buildDebugInfo({
        body,
        best: null,
        scoredRows: [],
        chartRows: [],
        productKind,
        fitType,
        stretchLevel,
        anchorDecision: anchorInfo,
        reason: 'Unsupported product kind.',
      })
    );
  }

  if (chartRows.length === 0) {
    const result = noRecommendation(
      productId,
      productKind,
      'missing_size_chart',
      'Size recommendation is unavailable because this product does not have enough size chart data.'
    );
    console.log('[Fit Engine] recommendation result', result);
    return withDebug(
      result,
      debugEnabled,
      buildDebugInfo({
        body,
        best: null,
        scoredRows: [],
        chartRows: [],
        productKind,
        fitType,
        stretchLevel,
        anchorDecision: anchorInfo,
        reason: 'No size chart rows were found.',
      })
    );
  }

  const scoredRows = chartRows
    .map((row) => scoreRow(row, productKind, body, allowance, stretchRules))
    .filter(Boolean);

  const eligibleRows = scoredRows.filter((score) => !score.disqualified);

  if (eligibleRows.length === 0) {
    const result = noRecommendation(
      productId,
      productKind,
      scoredRows.length > 0 ? 'no_size_fits_profile' : 'insufficient_measurements',
      scoredRows.length > 0
        ? 'Size recommendation is unavailable because none of the product size chart rows comfortably match your My Fit profile.'
        : 'Size recommendation is unavailable because this product does not have enough useful size chart measurements.'
    );
    console.log('[Fit Engine] recommendation result', result);
    return withDebug(
      result,
      debugEnabled,
      buildDebugInfo({
        body,
        best: null,
        scoredRows,
        chartRows,
        productKind,
        fitType,
        stretchLevel,
        anchorDecision: anchorInfo,
        reason:
          scoredRows.length > 0
            ? 'All scored sizes were below the required target measurement.'
            : 'No required measurement alias was found in the chart rows.',
      })
    );
  }

  const { best, anchorDecision } = selectRecommendationFromAnchor({
    chartRows,
    scoredRows,
    eligibleRows,
    anchorInfo,
    allowance,
    stretchRules,
  });
  const recommendedSize = best.row.size_label;
  const orderedSizeLabels = chartRows.map((row) => row.size_label);

  const result = {
    success: true,
    productId: Number(productId),
    recommendedSize,
    visibleSizeWindow: buildVisibleSizeWindow(orderedSizeLabels, recommendedSize),
    confidence: confidenceFromScore(best, chartRows, best.matchedCount),
    source: 'size_chart',
    reason:
      'Recommended using your My Fit profile and this product\'s size chart.',
    productSlot: productKind,
  };

  console.log('[Fit Engine] recommendation result', {
    productId: result.productId,
    productKind,
    fitType,
    stretchLevel,
    anchorUsed: anchorDecision.anchorUsed,
    recommendedSize: result.recommendedSize,
    source: result.source,
    confidence: result.confidence,
  });

  return withDebug(
    result,
    debugEnabled,
    buildDebugInfo({
      body,
      best,
      scoredRows,
      chartRows,
      productKind,
      fitType,
      stretchLevel,
      anchorDecision,
      reason:
        anchorDecision.moveReason,
    })
  );
}

module.exports = {
  recommendProductSize,
};
