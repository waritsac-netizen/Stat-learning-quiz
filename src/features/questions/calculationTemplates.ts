import {
  calculateIqr,
  calculateMean,
  calculateMedian,
  calculateMode,
  calculateQuartiles,
  calculateRange,
  calculateSiqr,
  calculateStandardDeviation,
  calculateVariance,
  NUMERIC_ANSWER_TOLERANCE,
  type ModeStatus,
  type StatisticsScope,
} from '../../lib/statistics/index';
import type {Difficulty} from '../../types/game';
import {
  generateModeDataset,
  generateOutlierDataset,
  generateUniqueDataset,
} from './datasets';
import type {RandomSource} from './random';
import type {
  CalculationExpectedAnswer,
  CalculationMeasure,
  CalculationQuestion,
  CalculationSolutionMetadata,
  QuestionTopic,
} from './types';

export const QUARTILE_CONVENTION_NOTE =
  'ใช้หลักการ Median of Halves: เรียงข้อมูลจากน้อยไปมาก หากจำนวนข้อมูลเป็นคี่ให้ตัดมัธยฐานตัวกลางออกก่อนแบ่งครึ่งบน-ล่าง หากเป็นคู่ให้แบ่งครึ่งเท่ากัน แล้วหามัธยฐานของครึ่งล่าง (Q1) และครึ่งบน (Q3)';

interface MeasureBlueprint {
  measure: CalculationMeasure;
  topic: QuestionTopic;
  scope: StatisticsScope | null;
  formulaName: string;
  formulaExpression: string;
  conventionNote: string | null;
}

const MEASURE_BLUEPRINTS: Record<CalculationMeasure, MeasureBlueprint> = {
  mean: {
    measure: 'mean',
    topic: 'central_tendency',
    scope: null,
    formulaName: 'Arithmetic Mean',
    formulaExpression: 'Mean = Σxᵢ / n',
    conventionNote: null,
  },
  median: {
    measure: 'median',
    topic: 'central_tendency',
    scope: null,
    formulaName: 'Median',
    formulaExpression:
      'คี่: ค่าตำแหน่งกลาง x₍₍ₙ₊₁₎/₂₎ | คู่: (x₍ₙ/₂₎ + x₍ₙ/₂₊₁₎) / 2',
    conventionNote: null,
  },
  mode: {
    measure: 'mode',
    topic: 'central_tendency',
    scope: null,
    formulaName: 'Mode',
    formulaExpression: 'ค่าที่มีความถี่สูงสุด (และมากกว่า 1 ครั้ง)',
    conventionNote: null,
  },
  range: {
    measure: 'range',
    topic: 'variability',
    scope: null,
    formulaName: 'Range',
    formulaExpression: 'Range = max(x) − min(x)',
    conventionNote: null,
  },
  population_variance: {
    measure: 'population_variance',
    topic: 'variability',
    scope: 'population',
    formulaName: 'Population Variance',
    formulaExpression: 'σ² = Σ(xᵢ − μ)² / N',
    conventionNote: 'คำนวณแบบประชากร (Population) โดยหารด้วย N',
  },
  sample_variance: {
    measure: 'sample_variance',
    topic: 'variability',
    scope: 'sample',
    formulaName: 'Sample Variance',
    formulaExpression: 's² = Σ(xᵢ − x̄)² / (n − 1)',
    conventionNote: 'คำนวณแบบตัวอย่าง (Sample) โดยหารด้วย n − 1',
  },
  population_sd: {
    measure: 'population_sd',
    topic: 'variability',
    scope: 'population',
    formulaName: 'Population Standard Deviation',
    formulaExpression: 'σ = √(Σ(xᵢ − μ)² / N)',
    conventionNote: 'คำนวณแบบประชากร (Population) โดยหารด้วย N ก่อนถอดรากที่สอง',
  },
  sample_sd: {
    measure: 'sample_sd',
    topic: 'variability',
    scope: 'sample',
    formulaName: 'Sample Standard Deviation',
    formulaExpression: 's = √(Σ(xᵢ − x̄)² / (n − 1))',
    conventionNote: 'คำนวณแบบตัวอย่าง (Sample) โดยหารด้วย n − 1 ก่อนถอดรากที่สอง',
  },
  q1: {
    measure: 'q1',
    topic: 'variability',
    scope: null,
    formulaName: 'First Quartile (Q1)',
    formulaExpression: 'Q1 = Median of Lower Half',
    conventionNote: QUARTILE_CONVENTION_NOTE,
  },
  q3: {
    measure: 'q3',
    topic: 'variability',
    scope: null,
    formulaName: 'Third Quartile (Q3)',
    formulaExpression: 'Q3 = Median of Upper Half',
    conventionNote: QUARTILE_CONVENTION_NOTE,
  },
  iqr: {
    measure: 'iqr',
    topic: 'variability',
    scope: null,
    formulaName: 'Interquartile Range (IQR)',
    formulaExpression: 'IQR = Q3 − Q1',
    conventionNote: QUARTILE_CONVENTION_NOTE,
  },
  siqr: {
    measure: 'siqr',
    topic: 'variability',
    scope: null,
    formulaName: 'Semi-Interquartile Range (SIQR)',
    formulaExpression: 'SIQR = (Q3 − Q1) / 2 = IQR / 2',
    conventionNote: QUARTILE_CONVENTION_NOTE,
  },
};

export function getCalculationMeasuresFor(
  topic: QuestionTopic,
  difficulty: Difficulty,
): CalculationMeasure[] {
  if (topic === 'central_tendency') {
    if (difficulty === 'basic') {
      return ['mean', 'median', 'mode'];
    }
    if (difficulty === 'intermediate') {
      return ['mean', 'median', 'mode'];
    }
    return ['mode', 'mean', 'median'];
  }

  // Variability
  if (difficulty === 'basic') {
    return ['range', 'population_variance', 'population_sd', 'q1', 'q3'];
  }
  if (difficulty === 'intermediate') {
    return [
      'sample_variance',
      'sample_sd',
      'population_variance',
      'population_sd',
      'q1',
      'q3',
      'iqr',
    ];
  }
  return [
    'sample_variance',
    'sample_sd',
    'population_variance',
    'population_sd',
    'iqr',
    'siqr',
  ];
}

function buildDatasetForMeasure(
  rng: RandomSource,
  measure: CalculationMeasure,
  difficulty: Difficulty,
  forcedModeStatus?: ModeStatus,
): {dataset: number[]; modeVariant?: ModeStatus} {
  if (measure === 'mode') {
    let targetStatus: ModeStatus;
    if (forcedModeStatus) {
      targetStatus = forcedModeStatus;
    } else if (difficulty === 'basic') {
      targetStatus = rng.pick(['single_mode', 'no_mode']);
    } else if (difficulty === 'intermediate') {
      targetStatus = rng.pick(['no_mode', 'single_mode', 'multiple_modes']);
    } else {
      targetStatus = rng.pick(['multiple_modes', 'no_mode']);
    }

    const size =
      difficulty === 'basic'
        ? rng.pick([5, 6])
        : difficulty === 'intermediate'
          ? rng.pick([6, 7])
          : rng.pick([7, 8, 9]);
    const maxVal = difficulty === 'basic' ? 16 : 28;

    return {
      dataset: generateModeDataset(rng, targetStatus, size, 1, maxVal),
      modeVariant: targetStatus,
    };
  }

  if (measure === 'mean' || measure === 'median') {
    if (difficulty === 'basic') {
      return {
        dataset: generateUniqueDataset(rng, 5, 2, 20, {
          requireIntegerMean: measure === 'mean',
        }),
      };
    }
    if (difficulty === 'intermediate') {
      const evenSize = rng.pick([6, 8]);
      return {
        dataset: generateUniqueDataset(rng, evenSize, 4, 30),
      };
    }
    // Advanced: dataset with outlier and larger odd/even size (7-9)
    const size = rng.pick([7, 8, 9]);
    return {
      dataset: generateOutlierDataset(rng, size, 10, 26),
    };
  }

  if (measure === 'range') {
    const size = difficulty === 'basic' ? 5 : rng.pick([6, 7]);
    return {
      dataset: generateUniqueDataset(rng, size, 3, 32),
    };
  }

  if (
    measure === 'population_variance' ||
    measure === 'population_sd' ||
    measure === 'sample_variance' ||
    measure === 'sample_sd'
  ) {
    if (difficulty === 'basic') {
      return {
        dataset: generateUniqueDataset(rng, 5, 2, 18, {
          requireIntegerMean: true,
        }),
      };
    }
    if (difficulty === 'intermediate') {
      const size = rng.pick([5, 6]);
      return {
        dataset: generateUniqueDataset(rng, size, 3, 25, {
          requireIntegerMean: rng.next() > 0.4,
        }),
      };
    }
    const size = rng.pick([7, 8]);
    return {
      dataset:
        rng.next() > 0.5
          ? generateOutlierDataset(rng, size, 8, 22)
          : generateUniqueDataset(rng, size, 5, 35),
    };
  }

  // Quartiles (q1, q3, iqr, siqr)
  if (difficulty === 'basic') {
    // n = 7 odd overall -> lower and upper halves have size 3 (direct middle pick)
    return {
      dataset: generateUniqueDataset(rng, 7, 2, 28),
    };
  }
  if (difficulty === 'intermediate') {
    // n = 8 or 9 -> halves have size 4 (even half size, requires averaging middle pair of each half)
    const size = rng.pick([6, 8, 9]);
    return {
      dataset: generateUniqueDataset(rng, size, 4, 38),
    };
  }
  // Advanced: n = 8 or 9 with outlier or multi-step IQR/SIQR
  const size = rng.pick([8, 9]);
  return {
    dataset: generateOutlierDataset(rng, size, 12, 32),
  };
}

function buildPromptAndHints(
  measure: CalculationMeasure,
  dataset: number[],
): {prompt: string; instructions: string; hint: string} {
  const n = dataset.length;
  switch (measure) {
    case 'mean':
      return {
        prompt: `จงคำนวณหาค่าเฉลี่ยเลขคณิต (Mean) ของชุดข้อมูลจำนวน ${n} ค่าต่อไปนี้`,
        instructions: 'กรอกคำตอบเป็นตัวเลข (รองรับทศนิยมไม่เกิน 2 ตำแหน่ง)',
        hint: 'นำผลรวมของข้อมูลทั้งหมดหารด้วยจำนวนข้อมูล (Mean = Σx / n)',
      };
    case 'median':
      return {
        prompt: `จงหาค่ามัธยฐาน (Median) ของชุดข้อมูลจำนวน ${n} ค่าต่อไปนี้`,
        instructions: 'เรียงข้อมูลจากน้อยไปมากก่อน แล้วกรอกคำตอบเป็นตัวเลข',
        hint:
          n % 2 === 1
            ? 'เรียงข้อมูลจากน้อยไปมาก แล้วเลือกค่าที่อยู่ตรงกลางพอดี'
            : 'เรียงข้อมูลจากน้อยไปมาก แล้วนำค่ากลางสองตัวมาบวกกันหารด้วย 2',
      };
    case 'mode':
      return {
        prompt: `จงหาค่าฐานนิยม (Mode) ของชุดข้อมูลจำนวน ${n} ค่าต่อไปนี้`,
        instructions:
          'ระบุค่าที่มีความถี่สูงสุดทั้งหมด (หากมีหลายค่าให้คั่นด้วยเครื่องหมายจุลภาค เช่น 4, 9 และหากทุกค่าปรากฏเพียงครั้งเดียวให้ระบุว่า No mode)',
        hint: 'นับความถี่ของข้อมูลแต่ละตัว หากทุกตัวซ้ำเพียง 1 ครั้งถือว่าไม่มีฐานนิยม (No mode) และอาจมีฐานนิยมได้มากกว่า 1 ค่า',
      };
    case 'range':
      return {
        prompt: `จงคำนวณหาค่าพิสัย (Range) ของชุดข้อมูลจำนวน ${n} ค่าต่อไปนี้`,
        instructions: 'กรอกคำตอบเป็นตัวเลข (ค่าสูงสุด − ค่าต่ำสุด)',
        hint: 'หาค่ามากที่สุด (Max) และค่าน้อยที่สุด (Min) ของชุดข้อมูล แล้วนำมาลบกัน',
      };
    case 'population_variance':
      return {
        prompt: `กำหนดให้ชุดข้อมูลจำนวน ${n} ค่าต่อไปนี้เป็นข้อมูลประชากร (Population) จงคำนวณหาค่าความแปรปรวนของประชากร (Population Variance, σ²)`,
        instructions:
          'ใช้สูตรประชากร (Population) ที่หารด้วย N และกรอกคำตอบเป็นตัวเลข (ทศนิยมไม่เกิน 2 ตำแหน่ง)',
        hint: 'คำนวณค่าเฉลี่ยประชากร μ ก่อน จากนั้นหาผลรวมของ (xᵢ − μ)² แล้วหารด้วย N',
      };
    case 'sample_variance':
      return {
        prompt: `กำหนดให้ชุดข้อมูลจำนวน ${n} ค่าต่อไปนี้เป็นกลุ่มตัวอย่าง (Sample) จงคำนวณหาค่าความแปรปรวนของตัวอย่าง (Sample Variance, s²)`,
        instructions:
          'ใช้สูตรตัวอย่าง (Sample) ที่หารด้วย n − 1 และกรอกคำตอบเป็นตัวเลข (ทศนิยมไม่เกิน 2 ตำแหน่ง)',
        hint: 'คำนวณค่าเฉลี่ยตัวอย่าง x̄ ก่อน จากนั้นหาผลรวมของ (xᵢ − x̄)² แล้วหารด้วย n − 1',
      };
    case 'population_sd':
      return {
        prompt: `กำหนดให้ชุดข้อมูลจำนวน ${n} ค่าต่อไปนี้เป็นข้อมูลประชากร (Population) จงคำนวณหาค่าส่วนเบี่ยงเบนมาตรฐานของประชากร (Population Standard Deviation, σ)`,
        instructions:
          'ใช้สูตรประชากร (Population) ที่หารด้วย N แล้วถอดรากที่สอง กรอกคำตอบเป็นตัวเลข',
        hint: 'หาค่าความแปรปรวนของประชากร σ² = Σ(xᵢ − μ)² / N แล้วถอดรากที่สอง (√σ²)',
      };
    case 'sample_sd':
      return {
        prompt: `กำหนดให้ชุดข้อมูลจำนวน ${n} ค่าต่อไปนี้เป็นกลุ่มตัวอย่าง (Sample) จงคำนวณหาค่าส่วนเบี่ยงเบนมาตรฐานของตัวอย่าง (Sample Standard Deviation, s)`,
        instructions:
          'ใช้สูตรตัวอย่าง (Sample) ที่หารด้วย n − 1 แล้วถอดรากที่สอง กรอกคำตอบเป็นตัวเลข',
        hint: 'หาค่าความแปรปรวนของตัวอย่าง s² = Σ(xᵢ − x̄)² / (n − 1) แล้วถอดรากที่สอง (√s²)',
      };
    case 'q1':
      return {
        prompt: `จงคำนวณหาควอร์ไทล์ที่ 1 (First Quartile, Q1) ของชุดข้อมูลจำนวน ${n} ค่าต่อไปนี้`,
        instructions: QUARTILE_CONVENTION_NOTE,
        hint: 'เรียงข้อมูลจากน้อยไปมาก แบ่งข้อมูลครึ่งล่างตามหลัก Median of Halves แล้วหามัธยฐานของครึ่งล่าง',
      };
    case 'q3':
      return {
        prompt: `จงคำนวณหาควอร์ไทล์ที่ 3 (Third Quartile, Q3) ของชุดข้อมูลจำนวน ${n} ค่าต่อไปนี้`,
        instructions: QUARTILE_CONVENTION_NOTE,
        hint: 'เรียงข้อมูลจากน้อยไปมาก แบ่งข้อมูลครึ่งบนตามหลัก Median of Halves แล้วหามัธยฐานของครึ่งบน',
      };
    case 'iqr':
      return {
        prompt: `จงคำนวณหาพิสัยระหว่างควอร์ไทล์ (Interquartile Range, IQR) ของชุดข้อมูลจำนวน ${n} ค่าต่อไปนี้`,
        instructions: QUARTILE_CONVENTION_NOTE,
        hint: 'หา Q1 และ Q3 ด้วยวิธี Median of Halves จากนั้นคำนวณ IQR = Q3 − Q1',
      };
    case 'siqr':
      return {
        prompt: `จงคำนวณหาส่วนเบี่ยงเบนควอร์ไทล์ (Semi-Interquartile Range, SIQR) ของชุดข้อมูลจำนวน ${n} ค่าต่อไปนี้`,
        instructions: QUARTILE_CONVENTION_NOTE,
        hint: 'หา IQR = Q3 − Q1 ด้วยวิธี Median of Halves จากนั้นนำมาหารด้วย 2 (SIQR = IQR / 2)',
      };
  }
}

export function buildCalculationQuestionFromEngine(params: {
  id: string;
  measure: CalculationMeasure;
  difficulty: Difficulty;
  rng: RandomSource;
  forcedModeStatus?: ModeStatus;
}): CalculationQuestion {
  const {id, measure, difficulty, rng, forcedModeStatus} = params;
  const blueprint = MEASURE_BLUEPRINTS[measure];
  const {dataset} = buildDatasetForMeasure(
    rng,
    measure,
    difficulty,
    forcedModeStatus,
  );

  let expectedAnswer: CalculationExpectedAnswer;
  let solutionMetadata: CalculationSolutionMetadata;

  switch (measure) {
    case 'mean': {
      const engineResult = calculateMean(dataset);
      expectedAnswer = {kind: 'scalar', value: engineResult.mean};
      solutionMetadata = {
        ...blueprint,
        engineResult,
      };
      break;
    }
    case 'median': {
      const engineResult = calculateMedian(dataset);
      expectedAnswer = {kind: 'scalar', value: engineResult.median};
      solutionMetadata = {
        ...blueprint,
        engineResult,
      };
      break;
    }
    case 'mode': {
      const engineResult = calculateMode(dataset);
      expectedAnswer = {
        kind: 'mode',
        status: engineResult.status,
        modes: engineResult.modes,
      };
      solutionMetadata = {
        ...blueprint,
        engineResult,
      };
      break;
    }
    case 'range': {
      const engineResult = calculateRange(dataset);
      expectedAnswer = {kind: 'scalar', value: engineResult.range};
      solutionMetadata = {
        ...blueprint,
        engineResult,
      };
      break;
    }
    case 'population_variance': {
      const engineResult = calculateVariance(dataset, 'population');
      expectedAnswer = {kind: 'scalar', value: engineResult.variance};
      solutionMetadata = {
        ...blueprint,
        engineResult,
      };
      break;
    }
    case 'sample_variance': {
      const engineResult = calculateVariance(dataset, 'sample');
      expectedAnswer = {kind: 'scalar', value: engineResult.variance};
      solutionMetadata = {
        ...blueprint,
        engineResult,
      };
      break;
    }
    case 'population_sd': {
      const engineResult = calculateStandardDeviation(dataset, 'population');
      expectedAnswer = {kind: 'scalar', value: engineResult.standardDeviation};
      solutionMetadata = {
        ...blueprint,
        engineResult,
      };
      break;
    }
    case 'sample_sd': {
      const engineResult = calculateStandardDeviation(dataset, 'sample');
      expectedAnswer = {kind: 'scalar', value: engineResult.standardDeviation};
      solutionMetadata = {
        ...blueprint,
        engineResult,
      };
      break;
    }
    case 'q1': {
      const engineResult = calculateQuartiles(dataset);
      expectedAnswer = {kind: 'scalar', value: engineResult.q1};
      solutionMetadata = {
        ...blueprint,
        engineResult,
      };
      break;
    }
    case 'q3': {
      const engineResult = calculateQuartiles(dataset);
      expectedAnswer = {kind: 'scalar', value: engineResult.q3};
      solutionMetadata = {
        ...blueprint,
        engineResult,
      };
      break;
    }
    case 'iqr': {
      const engineResult = calculateIqr(dataset);
      expectedAnswer = {kind: 'scalar', value: engineResult.iqr};
      solutionMetadata = {
        ...blueprint,
        engineResult,
      };
      break;
    }
    case 'siqr': {
      const engineResult = calculateSiqr(dataset);
      expectedAnswer = {kind: 'scalar', value: engineResult.siqr};
      solutionMetadata = {
        ...blueprint,
        engineResult,
      };
      break;
    }
  }

  const {prompt, instructions, hint} = buildPromptAndHints(measure, dataset);

  return {
    id,
    mode: 'calculation',
    dataset,
    measure,
    scope: blueprint.scope,
    expectedAnswer,
    tolerance: NUMERIC_ANSWER_TOLERANCE,
    topic: blueprint.topic,
    difficulty,
    prompt,
    instructions,
    hint,
    solutionMetadata,
  };
}
