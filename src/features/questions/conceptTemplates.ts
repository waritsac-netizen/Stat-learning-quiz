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
  formatStatisticForDisplay,
} from '../../lib/statistics/index';
import type {Difficulty} from '../../types/game';
import {
  generateModeDataset,
  generateOutlierDataset,
  generateUniqueDataset,
} from './datasets';
import type {RandomSource} from './random';
import type {
  ConceptCategory,
  ConceptOption,
  ConceptOptionLabel,
  ConceptQuestion,
  QuestionTopic,
} from './types';

interface ConceptTemplateDraft {
  templateId: string;
  topic: QuestionTopic;
  difficulty: Difficulty;
  conceptCategory: ConceptCategory;
  prompt: string;
  correctText: string;
  distractors: [string, string, string];
  explanation: string;
  hint: string;
  dataset?: number[];
}

export interface ConceptTemplateDefinition {
  templateId: string;
  topic: QuestionTopic;
  difficulty: Difficulty;
  conceptCategory: ConceptCategory;
  build: (rng: RandomSource) => ConceptTemplateDraft;
}

const OPTION_LABELS: readonly ConceptOptionLabel[] = ['A', 'B', 'C', 'D'];

export const CONCEPT_TEMPLATES: ConceptTemplateDefinition[] = [
  // ============================================================
  // CENTRAL TENDENCY — BASIC
  // ============================================================
  {
    templateId: 'ct_basic_mean_definition',
    topic: 'central_tendency',
    difficulty: 'basic',
    conceptCategory: 'definition',
    build: () => ({
      templateId: 'ct_basic_mean_definition',
      topic: 'central_tendency',
      difficulty: 'basic',
      conceptCategory: 'definition',
      prompt: 'ค่าเฉลี่ยเลขคณิต (Arithmetic Mean) ของชุดข้อมูลคำนวณจากความสัมพันธ์ใด',
      correctText: 'ผลรวมของข้อมูลทั้งหมดหารด้วยจำนวนข้อมูล (Σx / n)',
      distractors: [
        'ค่าของข้อมูลที่อยู่ตำแหน่งกึ่งกลางหลังจากเรียงลำดับแล้ว',
        'ค่าที่มีความถี่ปรากฏซ้ำมากที่สุดในชุดข้อมูล',
        'ผลต่างระหว่างค่าสูงสุดกับค่าต่ำสุดหารด้วย 2',
      ],
      explanation:
        'ค่าเฉลี่ยเลขคณิต (Mean) คือผลรวมของค่าสังเกตทั้งหมดหารด้วยจำนวนข้อมูลทั้งหมด (Σx / n) ส่วนค่าตรงกลางคือ Median และค่าที่ซ้ำมากที่สุดคือ Mode',
      hint: 'นึกถึงการเฉลี่ยคะแนนสอบของนักศึกษาทุกคนในห้อง',
    }),
  },
  {
    templateId: 'ct_basic_median_sorting',
    topic: 'central_tendency',
    difficulty: 'basic',
    conceptCategory: 'definition',
    build: () => ({
      templateId: 'ct_basic_median_sorting',
      topic: 'central_tendency',
      difficulty: 'basic',
      conceptCategory: 'definition',
      prompt: 'ขั้นตอนแรกที่จำเป็นต้องทำเสมอในการหาค่ามัธยฐาน (Median) คือข้อใด',
      correctText: 'เรียงลำดับข้อมูลจากน้อยไปมาก (หรือมากไปน้อย) ก่อนหาตำแหน่งกลาง',
      distractors: [
        'นำข้อมูลทุกตัวมาบวกกันแล้วหารด้วยจำนวนข้อมูล',
        'ตัดข้อมูลที่มีค่าน้อยที่สุดและมากที่สุดออกทันที',
        'นับความถี่ของข้อมูลที่ซ้ำกันมากที่สุด',
      ],
      explanation:
        'มัธยฐาน (Median) คือค่าที่แบ่งชุดข้อมูลออกเป็นสองส่วนเท่าๆ กันในเชิงลำดับ ดังนั้นจึงต้องเรียงลำดับข้อมูลก่อนเสมอ',
      hint: 'ถ้าไม่เรียงข้อมูล ตำแหน่งตรงกลางในอาร์เรย์จะขึ้นอยู่กับลำดับที่สุ่มมา',
    }),
  },
  {
    templateId: 'ct_basic_no_mode_dataset',
    topic: 'central_tendency',
    difficulty: 'basic',
    conceptCategory: 'dataset_interpretation',
    build: (rng) => {
      const dataset = generateModeDataset(rng, 'no_mode', 5, 2, 24);
      const modeResult = calculateMode(dataset);
      return {
        templateId: 'ct_basic_no_mode_dataset',
        topic: 'central_tendency',
        difficulty: 'basic',
        conceptCategory: 'dataset_interpretation',
        dataset,
        prompt: `พิจารณาชุดข้อมูล [${dataset.join(', ')}] ข้อใดสรุปเกี่ยวกับฐานนิยม (Mode) ได้ถูกต้องที่สุด`,
        correctText: 'ชุดข้อมูลนี้ไม่มีฐานนิยม (No mode) เนื่องจากทุกค่าปรากฏเพียง 1 ครั้ง',
        distractors: [
          `ฐานนิยมคือ ${modeResult.sortedValues[Math.floor(modeResult.count / 2)]} เพราะอยู่ตรงกลาง`,
          `ฐานนิยมคือ ${modeResult.sortedValues[modeResult.count - 1]} เพราะมีค่ามากที่สุด`,
          'ชุดข้อมูลนี้มีฐานนิยมเท่ากับ 0 เสมอเมื่อไม่มีตัวซ้ำ',
        ],
        explanation: `จากชุดข้อมูล [${dataset.join(', ')}] ทุกค่ามีความถี่เท่ากับ ${modeResult.maxFrequency} จึงจัดเป็นกรณี No mode (ห้ามตอบว่า Mode = 0 เพราะ 0 คือตัวเลขหนึ่ง)`,
        hint: 'ตรวจสอบว่ามีตัวเลขใดปรากฏมากกว่า 1 ครั้งหรือไม่',
      };
    },
  },
  {
    templateId: 'ct_basic_mean_balance',
    topic: 'central_tendency',
    difficulty: 'basic',
    conceptCategory: 'interpretation',
    build: () => ({
      templateId: 'ct_basic_mean_balance',
      topic: 'central_tendency',
      difficulty: 'basic',
      conceptCategory: 'interpretation',
      prompt: 'หากนำค่าเบี่ยงเบนจากค่าเฉลี่ย (xᵢ − Mean) ของข้อมูลทุกตัวมารวมกัน ผลรวมที่ได้จะเป็นเท่าใดเสมอ',
      correctText: 'เท่ากับ 0 เสมอ (Σ(xᵢ − x̄) = 0)',
      distractors: [
        'เท่ากับค่าความแปรปรวน (Variance) เสมอ',
        'เท่ากับจำนวนข้อมูล n เสมอ',
        'เป็นค่าบวกเสมอเมื่อข้อมูลทุกตัวเป็นจำนวนเต็มบวก',
      ],
      explanation:
        'ค่าเฉลี่ยเลขคณิตเปรียบเสมือนจุดสมดุลของข้อมูล ผลรวมของส่วนเบี่ยงเบนทางบวกและทางลบจึงหักล้างกันได้ Σ(xᵢ − x̄) = 0 เสมอ',
      hint: 'เหตุใดสูตร Variance จึงต้องยกกำลังสองของ (xᵢ − x̄) ก่อนนำมาบวกกัน',
    }),
  },

  // ============================================================
  // CENTRAL TENDENCY — INTERMEDIATE
  // ============================================================
  {
    templateId: 'ct_int_outlier_mean_vs_median',
    topic: 'central_tendency',
    difficulty: 'intermediate',
    conceptCategory: 'outlier_sensitivity',
    build: (rng) => {
      const dataset = generateOutlierDataset(rng, 7, 12, 22);
      const meanRes = calculateMean(dataset);
      const medianRes = calculateMedian(dataset);
      const meanHigher = meanRes.mean > medianRes.median;
      return {
        templateId: 'ct_int_outlier_mean_vs_median',
        topic: 'central_tendency',
        difficulty: 'intermediate',
        conceptCategory: 'outlier_sensitivity',
        dataset,
        prompt: `ชุดข้อมูล [${dataset.join(', ')}] มีค่าผิดปกติ (Outlier) ปะปนอยู่ หากต้องการตัวแทนค่ากลางที่ไม่ถูกดึงด้วยค่าสุดโต่ง ควรเลือกวัดใดและเหตุใด`,
        correctText: `ควรเลือก Median (${formatStatisticForDisplay(medianRes.median)}) เพราะทนทานต่อค่าผิดปกติมากกว่า Mean (${formatStatisticForDisplay(meanRes.mean)})`,
        distractors: [
          `ควรเลือก Mean (${formatStatisticForDisplay(meanRes.mean)}) เพราะใช้ข้อมูลทุกตัวจึงไม่เอนเอียงตามค่าผิดปกติ`,
          'ควรเลือก Mode เพราะชุดข้อมูลที่มี Outlier จะมีฐานนิยมเพียงค่าเดียวเสมอ',
          `ควรเลือกค่าเฉลี่ยของค่าต่ำสุดและสูงสุดเพราะให้ค่าใกล้เคียง ${meanHigher ? 'Mean' : 'Median'}`,
        ],
        explanation: `ค่าผิดปกติจะดึงค่า Mean ไปเป็น ${formatStatisticForDisplay(meanRes.mean)} ในขณะที่ Median พิจารณาจากตำแหน่งกลางจึงอยู่ที่ ${formatStatisticForDisplay(medianRes.median)} ซึ่งสะท้อนกลุ่มข้อมูลหลักได้ดีกว่า`,
        hint: 'เปรียบเทียบผลกระทบของค่าที่สูงหรือต่ำผิดปกติต่อ Mean กับ Median',
      };
    },
  },
  {
    templateId: 'ct_int_even_median_concept',
    topic: 'central_tendency',
    difficulty: 'intermediate',
    conceptCategory: 'dataset_interpretation',
    build: (rng) => {
      const dataset = generateUniqueDataset(rng, 6, 5, 30);
      const medianRes = calculateMedian(dataset);
      const [m1, m2] = medianRes.middleValues;
      return {
        templateId: 'ct_int_even_median_concept',
        topic: 'central_tendency',
        difficulty: 'intermediate',
        conceptCategory: 'dataset_interpretation',
        dataset,
        prompt: `ชุดข้อมูลเรียงลำดับ [${medianRes.sortedValues.join(', ')}] มีจำนวนคู่ (n = 6) ข้อใดอธิบายค่ามัธยฐาน (Median) ได้ถูกต้อง`,
        correctText: `Median = ${formatStatisticForDisplay(medianRes.median)} โดยเฉลี่ยค่าตำแหน่งกลางสองตัวคือ ${m1} และ ${m2}`,
        distractors: [
          `Median = ${m1} โดยเลือกค่าแรกของคู่กลางเสมอ`,
          `Median = ${m2} โดยเลือกค่าหลังของคู่กลางเสมอ`,
          'ชุดข้อมูลจำนวนคู่ไม่มีค่ามัธยฐานที่แน่นอน',
        ],
        explanation: `เมื่อ n = 6 (จำนวนคู่) มัธยฐานคือค่าเฉลี่ยของข้อมูลตำแหน่งที่ 3 และ 4 คือ (${m1} + ${m2}) / 2 = ${formatStatisticForDisplay(medianRes.median)}`,
        hint: 'สำหรับจำนวนคู่ ไม่มีค่าใดอยู่ตรงกลางเพียงตัวเดียว จึงต้องเฉลี่ยสองตัวกลาง',
      };
    },
  },
  {
    templateId: 'ct_int_mode_categorical',
    topic: 'central_tendency',
    difficulty: 'intermediate',
    conceptCategory: 'interpretation',
    build: () => ({
      templateId: 'ct_int_mode_categorical',
      topic: 'central_tendency',
      difficulty: 'intermediate',
      conceptCategory: 'interpretation',
      prompt: 'เมื่อเก็บข้อมูลประเภทกลุ่ม (Nominal Data) เช่น ระบบปฏิบัติการที่นักศึกษาใช้งาน (Windows, macOS, Linux) ค่ากลางใดเหมาะสมที่สุด',
      correctText: 'Mode (ฐานนิยม) เพราะนับความถี่ได้โดยไม่ต้องเรียงลำดับหรือคำนวณทางคณิตศาสตร์',
      distractors: [
        'Mean (ค่าเฉลี่ยเลขคณิต) เพราะใช้ข้อมูลทุกตัวอย่างครบถ้วน',
        'Median (มัธยฐาน) เพราะสามารถเรียงลำดับตัวอักษรได้',
        'Variance (ความแปรปรวน) เพราะบอกสัดส่วนของแต่ละระบบปฏิบัติการได้',
      ],
      explanation:
        'ข้อมูลเชิงคุณภาพแบบ Nominal ไม่มีลำดับและนำมาบวกหารไม่ได้ Mode จึงเป็นมาตรวัดแนวโน้มเข้าสู่ส่วนกลางเพียงตัวเดียวที่ใช้อธิบายความนิยมสูงสุดได้',
      hint: 'ข้อมูลเชิงชื่อกลุ่มไม่สามารถนำมาบวกหารหรือเรียงค่ามากน้อยได้',
    }),
  },
  {
    templateId: 'ct_int_shift_mean_median',
    topic: 'central_tendency',
    difficulty: 'intermediate',
    conceptCategory: 'measure_relationship',
    build: () => ({
      templateId: 'ct_int_shift_mean_median',
      topic: 'central_tendency',
      difficulty: 'intermediate',
      conceptCategory: 'measure_relationship',
      prompt: 'หากอาจารย์บวกคะแนนพิเศษ +5 คะแนนให้ข้อมูลทุกตัวในชุดข้อมูล ค่า Mean และ Median จะเปลี่ยนแปลงอย่างไร',
      correctText: 'ทั้ง Mean และ Median จะเพิ่มขึ้น 5 คะแนนเท่ากัน',
      distractors: [
        'Mean เพิ่มขึ้น 5 แต่ Median เท่าเดิม',
        'Mean เพิ่มขึ้น 5/n และ Median เพิ่มขึ้น 5',
        'ทั้ง Mean และ Median ไม่เปลี่ยนแปลง เพราะค่าเบี่ยงเบนเท่าเดิม',
      ],
      explanation:
        'การบวกค่าคงที่ k ให้ข้อมูลทุกตัวจะเลื่อนตำแหน่งการกระจายทั้งชุดไปทางขวา k หน่วย ทำให้ Mean, Median และ Mode เพิ่มขึ้น k หน่วยเท่ากัน',
      hint: 'ลองคิดถึงเส้นจำนวนที่ทุกจุดขยับไปทางขวาพร้อมกัน 5 หน่วย',
    }),
  },

  // ============================================================
  // CENTRAL TENDENCY — ADVANCED
  // ============================================================
  {
    templateId: 'ct_adv_skewness_mean_median',
    topic: 'central_tendency',
    difficulty: 'advanced',
    conceptCategory: 'measure_relationship',
    build: () => ({
      templateId: 'ct_adv_skewness_mean_median',
      topic: 'central_tendency',
      difficulty: 'advanced',
      conceptCategory: 'measure_relationship',
      prompt: 'ในการวัดเวลาตอบสนองของเซิร์ฟเวอร์ (Response Time) พบว่าค่า Mean สูงกว่า Median อย่างชัดเจน ลักษณะการกระจายข้อมูลมีแนวโน้มเป็นอย่างไร',
      correctText: 'ข้อมูลเบ้ขวา (Right-skewed) มีค่าสูงผิดปกติอยู่ทางด้านขวาคอยดึง Mean ให้สูงขึ้น',
      distractors: [
        'ข้อมูลเบ้ซ้าย (Left-skewed) มีค่าต่ำผิดปกติอยู่ทางด้านซ้าย',
        'ข้อมูลสมมาตรสมบูรณ์ (Symmetric) โดย Mean และ Median ต้องต่างกันเสมอ',
        'ข้อมูลไม่มีฐานนิยม (No mode) และส่วนเบี่ยงเบนมาตรฐานเป็นศูนย์',
      ],
      explanation:
        'เมื่อข้อมูลเบ้ขวา (Positively/Right-skewed) หางของข้อมูลทางขวาที่มีค่าสูงจะดึงค่า Mean ให้สูงกว่า Median',
      hint: 'Mean ไวต่อค่าสุดโต่งมากกว่า Median — หางยาวฝั่งใดก็จะดึง Mean ไปฝั่งนั้น',
    }),
  },
  {
    templateId: 'ct_adv_multimodal_interpretation',
    topic: 'central_tendency',
    difficulty: 'advanced',
    conceptCategory: 'dataset_interpretation',
    build: (rng) => {
      const dataset = generateModeDataset(rng, 'multiple_modes', 8, 2, 22);
      const modeRes = calculateMode(dataset);
      return {
        templateId: 'ct_adv_multimodal_interpretation',
        topic: 'central_tendency',
        difficulty: 'advanced',
        conceptCategory: 'dataset_interpretation',
        dataset,
        prompt: `ชุดข้อมูล [${dataset.join(', ')}] มีการกระจายของความถี่แบบใดและฐานนิยม (Mode) คือค่าใด`,
        correctText: `เป็นข้อมูลหลายฐานนิยม (Multimodal) โดยมีฐานนิยมคือ ${modeRes.modes.join(' และ ')} (ซ้ำสูงสุด ${modeRes.maxFrequency} ครั้ง)`,
        distractors: [
          'ต้องนำค่าที่ซ้ำสูงสุดทั้งหมดมาหาค่าเฉลี่ยเพื่อตอบเป็น Mode เพียงค่าเดียว',
          'ถือว่าไม่มีฐานนิยม (No mode) เพราะมีค่าซ้ำกันเกิน 1 ตัว',
          `ฐานนิยมคือ ${modeRes.modes[modeRes.modes.length - 1]} เพียงตัวเดียวเพราะมีค่ามากที่สุด`,
        ],
        explanation: `ค่า ${modeRes.modes.join(' และ ')} ต่างมีความถี่สูงสุดเท่ากันที่ ${modeRes.maxFrequency} ครั้ง จึงถือเป็นฐานนิยมทั้งหมด (Multimodal) ไม่นำมาเฉลี่ยรวมกัน`,
        hint: 'หากมีหลายค่าที่มีความถี่สูงสุดเท่ากัน ให้นับเป็นฐานนิยมทั้งหมด',
      };
    },
  },
  {
    templateId: 'ct_adv_symmetric_relationship',
    topic: 'central_tendency',
    difficulty: 'advanced',
    conceptCategory: 'measure_relationship',
    build: () => ({
      templateId: 'ct_adv_symmetric_relationship',
      topic: 'central_tendency',
      difficulty: 'advanced',
      conceptCategory: 'measure_relationship',
      prompt: 'สำหรับข้อมูลที่มีการแจกแจงแบบสมมาตรและมียอดเดียว (Unimodal Symmetric Distribution) ความสัมพันธ์ระหว่าง Mean, Median และ Mode ข้อใดถูกต้อง',
      correctText: 'Mean = Median = Mode (ทั้งสามค่ามีค่าเท่ากันหรือใกล้เคียงกันมาก)',
      distractors: [
        'Mean > Median > Mode เสมอ',
        'Mode > Median > Mean เสมอ',
        'Median = 0 และ Mean = Mode เสมอ',
      ],
      explanation:
        'ในโค้งการแจกแจงแบบสมมาตรและมียอดเดียว จุดยอดสูงสุด (Mode), จุดแบ่งครึ่งพื้นที่ (Median) และจุดศูนย์ถ่วง (Mean) จะตรงกันที่จุดกึ่งกลางเดียวกัน',
      hint: 'นึกถึงรูปร่างระฆังคว่ำ (Normal Distribution) ที่สมมาตรซ้าย-ขวา',
    }),
  },

  // ============================================================
  // VARIABILITY — BASIC
  // ============================================================
  {
    templateId: 'var_basic_sd_zero',
    topic: 'variability',
    difficulty: 'basic',
    conceptCategory: 'interpretation',
    build: () => ({
      templateId: 'var_basic_sd_zero',
      topic: 'variability',
      difficulty: 'basic',
      conceptCategory: 'interpretation',
      prompt: 'หากชุดข้อมูลหนึ่งมีค่าส่วนเบี่ยงเบนมาตรฐาน (Standard Deviation) เท่ากับ 0 ข้อใดสรุปได้ถูกต้อง',
      correctText: 'ข้อมูลทุกตัวในชุดมีค่าเท่ากันหมด ไม่มีการกระจาย',
      distractors: [
        'ค่าเฉลี่ยของชุดข้อมูลต้องเท่ากับ 0 ด้วย',
        'ชุดข้อมูลมีค่าผิดปกติหักล้างกันพอดี',
        'จำนวนข้อมูลในชุดต้องมีอย่างน้อย 10 ค่า',
      ],
      explanation:
        'Standard Deviation เป็นศูนย์เมื่อทุกค่าเบี่ยงเบนจากค่าเฉลี่ยเท่ากับ 0 (xᵢ − Mean = 0 ทุกตัว) นั่นคือข้อมูลทุกตัวมีค่าเท่ากันทั้งหมด',
      hint: 'SD เป็นรากที่สองของค่าเฉลี่ยกำลังสองของส่วนเบี่ยงเบน — ผลบวกกำลังสองเป็นศูนย์ได้เมื่อใด',
    }),
  },
  {
    templateId: 'var_basic_range_limitation',
    topic: 'variability',
    difficulty: 'basic',
    conceptCategory: 'spread',
    build: () => ({
      templateId: 'var_basic_range_limitation',
      topic: 'variability',
      difficulty: 'basic',
      conceptCategory: 'spread',
      prompt: 'ข้อจำกัดสำคัญที่สุดของพิสัย (Range = Max − Min) เมื่อใช้เป็นตัววัดการกระจายของข้อมูลคืออะไร',
      correctText: 'พิจารณาเฉพาะค่าสูงสุดและค่าต่ำสุดเพียง 2 ตัว จึงไวต่อค่าผิดปกติและละเลยข้อมูลตรงกลาง',
      distractors: [
        'Range ให้ค่าติดลบได้บ่อยเมื่อข้อมูลมีค่าน้อยกว่า 0',
        'Range ต้องใช้การถอดรากที่สองจึงคำนวณด้วยมือได้ยาก',
        'Range คำนวณได้เฉพาะข้อมูลประชากร (Population) เท่านั้น',
      ],
      explanation:
        'Range ใช้เพียงค่า Max และ Min เท่านั้น หากมีค่าผิดปกติเพียงตัวเดียว Range จะขยายตัวทันทีโดยไม่สะท้อนการกระจายของข้อมูลส่วนใหญ่',
      hint: 'สูตรของ Range ใช้ตัวเลขกี่ตัวจากชุดข้อมูลทั้งหมด',
    }),
  },
  {
    templateId: 'var_basic_variance_sd_relation',
    topic: 'variability',
    difficulty: 'basic',
    conceptCategory: 'measure_relationship',
    build: () => ({
      templateId: 'var_basic_variance_sd_relation',
      topic: 'variability',
      difficulty: 'basic',
      conceptCategory: 'measure_relationship',
      prompt: 'เหตุใดในงานวิศวกรรมจึงนิยมรายงานค่า Standard Deviation (ส่วนเบี่ยงเบนมาตรฐาน) มากกว่า Variance (ความแปรปรวน) เมื่อตีความผล',
      correctText: 'เพราะ Standard Deviation มีหน่วยเดียวกับข้อมูลเดิม ส่วน Variance มีหน่วยเป็นกำลังสองของข้อมูล',
      distractors: [
        'เพราะ Standard Deviation ไม่ขึ้นอยู่กับค่าเฉลี่ย (Mean)',
        'เพราะ Variance สามารถมีค่าติดลบได้ในข้อมูลตัวอย่าง (Sample)',
        'เพราะ Standard Deviation มีค่ามากกว่า Variance เสมอ',
      ],
      explanation:
        'การคำนวณ Variance ยกกำลังสองของความต่างทำให้หน่วยกลายเป็นกำลังสอง (เช่น ms²) การถอดรากที่สองเป็น Standard Deviation (√Variance) จึงคืนหน่วยกลับมาเท่ากับข้อมูลเดิม (เช่น ms)',
      hint: 'พิจารณาหน่วยของข้อมูลเมื่อนำ (xᵢ − Mean) มายกกำลังสองเทียบกับเมื่อถอดรากที่สอง',
    }),
  },
  {
    templateId: 'var_basic_quartile_halves_rule',
    topic: 'variability',
    difficulty: 'basic',
    conceptCategory: 'definition',
    build: () => ({
      templateId: 'var_basic_quartile_halves_rule',
      topic: 'variability',
      difficulty: 'basic',
      conceptCategory: 'definition',
      prompt: 'ตามหลักการ Median of Halves สำหรับชุดข้อมูลที่เรียงลำดับแล้วและมีจำนวนเป็นคี่ (เช่น n = 7) การแบ่งครึ่งเพื่อหา Q1 และ Q3 ต้องทำอย่างไร',
      correctText: 'ตัดค่ามัธยฐานตัวกลาง (Q2) ออกก่อน แล้วแบ่งข้อมูลที่เหลือเป็นครึ่งล่างและครึ่งบนอย่างละเท่ากัน',
      distractors: [
        'รวมค่ามัธยฐานตัวกลางเข้าไปในทั้งครึ่งล่างและครึ่งบนพร้อมกัน',
        'ตัดเฉพาะค่าต่ำสุดและค่าสูงสุดออกแล้วแบ่งครึ่งที่เหลือ',
        'นำค่ามัธยฐานตัวกลางไปรวมเฉพาะกับครึ่งล่างเท่านั้น',
      ],
      explanation:
        'ตามวิธี Median of Halves เมื่อ n เป็นคี่ จะตัดค่ามัธยฐานกลางออกจากการแบ่งครึ่ง ทำให้ครึ่งล่างและครึ่งบนมีจำนวนเท่ากัน (เช่น n = 7 จะแบ่งได้ครึ่งละ 3 ตัว) แล้วจึงหามัธยฐานของแต่ละครึ่งเป็น Q1 และ Q3',
      hint: 'ทบทวนกติกา Median of Halves สำหรับกรณีจำนวนข้อมูลเป็นคี่',
    }),
  },

  // ============================================================
  // VARIABILITY — INTERMEDIATE
  // ============================================================
  {
    templateId: 'var_int_sample_vs_population_denominator',
    topic: 'variability',
    difficulty: 'intermediate',
    conceptCategory: 'sample_vs_population',
    build: () => ({
      templateId: 'var_int_sample_vs_population_denominator',
      topic: 'variability',
      difficulty: 'intermediate',
      conceptCategory: 'sample_vs_population',
      prompt: 'ความแตกต่างหลักในการคำนวณ Sample Variance (s²) เทียบกับ Population Variance (σ²) คือข้อใด',
      correctText: 'Sample Variance (s²) หารด้วย n − 1 เพื่อลดความเอนเอียงในการประมาณค่าจากตัวอย่าง ส่วน Population Variance (σ²) หารด้วย N',
      distractors: [
        'Sample Variance (s²) หารด้วย n + 1 ส่วน Population Variance (σ²) หารด้วย N',
        'Sample Variance ใช้ค่า Median แทน Mean ในการคำนวณ ส่วน Population Variance ใช้ Mean',
        'Sample Variance ไม่ต้องยกกำลังสองส่วนเบี่ยงเบน ส่วน Population Variance ต้องยกกำลังสอง',
      ],
      explanation:
        'Sample Variance ใช้ตัวหาร n − 1 (Degrees of Freedom) เพื่อให้เป็นตัวประมาณค่าที่ไม่เอนเอียง (Unbiased Estimator) ของ Population Variance σ² ซึ่งหารด้วย N ทั้งหมด',
      hint: 'สังเกตตัวหารในสูตร s² กับ σ²',
    }),
  },
  {
    templateId: 'var_int_sample_greater_than_population',
    topic: 'variability',
    difficulty: 'intermediate',
    conceptCategory: 'dataset_interpretation',
    build: (rng) => {
      const dataset = generateUniqueDataset(rng, 5, 4, 20);
      const popVar = calculateVariance(dataset, 'population');
      const sampleVar = calculateVariance(dataset, 'sample');
      return {
        templateId: 'var_int_sample_greater_than_population',
        topic: 'variability',
        difficulty: 'intermediate',
        conceptCategory: 'dataset_interpretation',
        dataset,
        prompt: `สำหรับชุดข้อมูล [${dataset.join(', ')}] เมื่อเปรียบเทียบ Sample Variance (s²) กับ Population Variance (σ²) ค่าใดมีค่ามากกว่าและเพราะเหตุใด`,
        correctText: `Sample Variance s² (${formatStatisticForDisplay(sampleVar.variance)}) มากกว่า Population Variance σ² (${formatStatisticForDisplay(popVar.variance)}) เพราะตัวหาร n − 1 เล็กกว่า N`,
        distractors: [
          `Population Variance σ² (${formatStatisticForDisplay(popVar.variance)}) มากกว่าเสมอเพราะประชากรมีข้อมูลมากกว่า`,
          'ทั้ง s² และ σ² มีค่าเท่ากันพอดีเมื่อ n = 5',
          'ไม่สามารถเปรียบเทียบกันได้เพราะใช้ค่าเฉลี่ยคนละสูตร',
        ],
        explanation: `จากชุดข้อมูลนี้ ผลรวมกำลังสองของส่วนเบี่ยงเบนเท่ากันคือ ${formatStatisticForDisplay(popVar.sumOfSquaredDeviations)} แต่ Sample Variance หารด้วย n − 1 = ${sampleVar.denominator} ได้ ${formatStatisticForDisplay(sampleVar.variance)} ขณะที่ Population Variance หารด้วย N = ${popVar.denominator} ได้ ${formatStatisticForDisplay(popVar.variance)}`,
        hint: 'ตัวตั้ง Σ(xᵢ − Mean)² เท่ากัน แต่ตัวหาร n − 1 กับ n ต่างกัน',
      };
    },
  },
  {
    templateId: 'var_int_iqr_meaning',
    topic: 'variability',
    difficulty: 'intermediate',
    conceptCategory: 'interpretation',
    build: (rng) => {
      const dataset = generateUniqueDataset(rng, 8, 10, 45);
      const qRes = calculateQuartiles(dataset);
      const iqrRes = calculateIqr(dataset);
      return {
        templateId: 'var_int_iqr_meaning',
        topic: 'variability',
        difficulty: 'intermediate',
        conceptCategory: 'interpretation',
        dataset,
        prompt: `ชุดข้อมูล [${qRes.sortedValues.join(', ')}] เมื่อคำนวณตามวิธี Median of Halves ได้ Q1 = ${formatStatisticForDisplay(qRes.q1)} และ Q3 = ${formatStatisticForDisplay(qRes.q3)} ค่า IQR = ${formatStatisticForDisplay(iqrRes.iqr)} บอกข้อมูลส่วนใด`,
        correctText: 'ช่วงการกระจายของข้อมูล 50% ตรงกลางของชุดข้อมูล (ระหว่าง Q1 ถึง Q3)',
        distractors: [
          'ช่วงการกระจายของข้อมูลทั้งหมด 100% ตั้งแต่ค่าต่ำสุดถึงสูงสุด',
          'ค่าเฉลี่ยของข้อมูลครึ่งบนลบด้วยค่าเฉลี่ยของข้อมูลครึ่งล่าง',
          'ส่วนเบี่ยงเบนมาตรฐานของข้อมูลตัวอย่างที่ตัดค่าซ้ำออกแล้ว',
        ],
        explanation: `ตามหลัก Median of Halves จะได้ Q1 = ${formatStatisticForDisplay(qRes.q1)} และ Q3 = ${formatStatisticForDisplay(qRes.q3)} ดังนั้น IQR = Q3 − Q1 = ${formatStatisticForDisplay(iqrRes.iqr)} ซึ่งเป็นความกว้างของข้อมูล 50% ตรงกลาง`,
        hint: 'Q1 คือเปอร์เซ็นไทล์ที่ 25 และ Q3 คือเปอร์เซ็นไทล์ที่ 75',
      };
    },
  },
  {
    templateId: 'var_int_siqr_relation',
    topic: 'variability',
    difficulty: 'intermediate',
    conceptCategory: 'measure_relationship',
    build: (rng) => {
      const dataset = generateUniqueDataset(rng, 7, 5, 35);
      const siqrRes = calculateSiqr(dataset);
      return {
        templateId: 'var_int_siqr_relation',
        topic: 'variability',
        difficulty: 'intermediate',
        conceptCategory: 'measure_relationship',
        dataset,
        prompt: `หากชุดข้อมูล [${siqrRes.quartiles.sortedValues.join(', ')}] มีค่า IQR = ${formatStatisticForDisplay(siqrRes.iqr)} (ตามวิธี Median of Halves) ค่า SIQR (Semi-Interquartile Range) มีค่าเท่าใดและสัมพันธ์กับ IQR อย่างไร`,
        correctText: `SIQR = ${formatStatisticForDisplay(siqrRes.siqr)} ซึ่งเท่ากับครึ่งหนึ่งของ IQR (IQR / 2)`,
        distractors: [
          `SIQR = ${formatStatisticForDisplay(siqrRes.iqr * 2)} ซึ่งเท่ากับสองเท่าของ IQR`,
          `SIQR = ${formatStatisticForDisplay(Math.sqrt(siqrRes.iqr))} ซึ่งเท่ากับรากที่สองของ IQR`,
          'SIQR เท่ากับ Q3 + Q1 หารด้วย 2 เสมอ',
        ],
        explanation: `คำว่า Semi หมายถึงครึ่งหนึ่ง ดังนั้น SIQR = (Q3 − Q1) / 2 = IQR / 2 = ${formatStatisticForDisplay(siqrRes.iqr)} / 2 = ${formatStatisticForDisplay(siqrRes.siqr)}`,
        hint: 'SIQR ย่อมาจาก Semi-Interquartile Range',
      };
    },
  },

  // ============================================================
  // VARIABILITY — ADVANCED
  // ============================================================
  {
    templateId: 'var_adv_outlier_iqr_vs_sd',
    topic: 'variability',
    difficulty: 'advanced',
    conceptCategory: 'outlier_sensitivity',
    build: (rng) => {
      const base = generateUniqueDataset(rng, 6, 12, 22);
      const sortedBase = [...base].sort((a, b) => a - b);
      const withOutlier = [...sortedBase, sortedBase[sortedBase.length - 1] + 80];
      const baseSd = calculateStandardDeviation(sortedBase, 'sample');
      const outlierSd = calculateStandardDeviation(withOutlier, 'sample');
      const baseIqr = calculateIqr(sortedBase);
      const outlierIqr = calculateIqr(withOutlier);
      return {
        templateId: 'var_adv_outlier_iqr_vs_sd',
        topic: 'variability',
        difficulty: 'advanced',
        conceptCategory: 'outlier_sensitivity',
        dataset: withOutlier,
        prompt: `เมื่อเพิ่มค่าผิดปกติสูงมากเข้าไปในชุดข้อมูล (จาก Sample SD = ${formatStatisticForDisplay(baseSd.standardDeviation)} เป็น ${formatStatisticForDisplay(outlierSd.standardDeviation)}, และ IQR จาก ${formatStatisticForDisplay(baseIqr.iqr)} เป็น ${formatStatisticForDisplay(outlierIqr.iqr)} ตามวิธี Median of Halves) ข้อใดสรุปได้ถูกต้อง`,
        correctText: 'IQR และ SIQR ทนทานต่อค่าผิดปกติได้ดีกว่า Sample SD และ Range อย่างมาก',
        distractors: [
          'Sample SD ไม่ได้รับผลกระทบจากค่าผิดปกติเพราะใช้ตัวหาร n − 1',
          'Range เปลี่ยนแปลงน้อยกว่า IQR เมื่อเพิ่มค่าผิดปกติเข้าไป',
          'ค่าผิดปกติทำให้ Sample Variance ลดลงเสมอเพราะจำนวนข้อมูล n เพิ่มขึ้น',
        ],
        explanation: `ค่าผิดปกติถูกยกกำลังสองในสูตร Sample SD จึงพุ่งจาก ${formatStatisticForDisplay(baseSd.standardDeviation)} เป็น ${formatStatisticForDisplay(outlierSd.standardDeviation)} ขณะที่ IQR อาศัยตำแหน่งควอร์ไทล์ (Median of Halves) จึงเปลี่ยนเพียงเล็กน้อยจาก ${formatStatisticForDisplay(baseIqr.iqr)} เป็น ${formatStatisticForDisplay(outlierIqr.iqr)}`,
        hint: 'เปรียบเทียบว่ามาตรวัดใดใช้ค่ายกกำลังสองของระยะห่าง กับมาตรวัดใดใช้ตำแหน่งลำดับ',
      };
    },
  },
  {
    templateId: 'var_adv_linear_transform_sd',
    topic: 'variability',
    difficulty: 'advanced',
    conceptCategory: 'measure_relationship',
    build: () => ({
      templateId: 'var_adv_linear_transform_sd',
      topic: 'variability',
      difficulty: 'advanced',
      conceptCategory: 'measure_relationship',
      prompt: 'หากแปลงข้อมูลชุดหนึ่งด้วยสมการ yᵢ = 3xᵢ + 10 โดยเดิมชุดข้อมูลมี Sample Standard Deviation เท่ากับ s ค่า Sample Standard Deviation ของชุดข้อมูลใหม่ (y) จะเป็นเท่าใด',
      correctText: 'เท่ากับ 3s (การคูณด้วย 3 ขยายการกระจาย 3 เท่า แต่การบวก +10 ไม่เปลี่ยนการกระจาย)',
      distractors: [
        'เท่ากับ 3s + 10 (ทั้งตัวคูณและตัวบวกส่งผลต่อส่วนเบี่ยงเบนมาตรฐาน)',
        'เท่ากับ 9s (เพราะต้องยกกำลังสองเหมือนสูตรความแปรปรวน)',
        'เท่ากับ s (ไม่เปลี่ยนแปลงทั้งจากการคูณและการบวก)',
      ],
      explanation:
        'การบวกค่าคงที่ (+10) เพียงเลื่อนตำแหน่งข้อมูลทั้งชุดจึงไม่เปลี่ยน SD ส่วนการคูณด้วยค่าคงที่ a (3) จะขยายระยะห่างทุกค่าจากค่าเฉลี่ย |a| เท่า ดังนั้น SD ใหม่ = |3|s = 3s (ส่วน Variance จะเป็น 9s²)',
      hint: 'แยกผลของการเลื่อนตำแหน่ง (+10) กับการขยายสเกล (×3) ออกจากกัน',
    }),
  },
  {
    templateId: 'var_adv_compare_consistency',
    topic: 'variability',
    difficulty: 'advanced',
    conceptCategory: 'spread',
    build: () => ({
      templateId: 'var_adv_compare_consistency',
      topic: 'variability',
      difficulty: 'advanced',
      conceptCategory: 'spread',
      prompt: 'อัลกอริทึม A และ B มีค่าเฉลี่ยเวลาทำงานเท่ากันที่ 50 ms แต่อัลกอริทึม A มี Population SD = 2.1 ms และ B มี Population SD = 9.4 ms ข้อใดตีความได้ถูกต้อง',
      correctText: 'อัลกอริทึม A มีความสม่ำเสมอ (Consistency) ของเวลาทำงานสูงกว่า B เพราะการกระจายต่ำกว่า',
      distractors: [
        'อัลกอริทึม B ทำงานเร็วกว่า A ในทุกกรณี',
        'อัลกอริทึม B มีข้อมูลกระจายรอบค่าเฉลี่ยแคบกว่า A',
        'อัลกอริทึม A และ B มีความสม่ำเสมอเท่ากันเพราะค่าเฉลี่ยเท่ากัน',
      ],
      explanation:
        'เมื่อค่าเฉลี่ยเท่ากัน ค่า Population Standard Deviation (σ) ที่ต่ำกว่าแสดงว่าข้อมูลเกาะกลุ่มใกล้ค่าเฉลี่ยมากกว่า นั่นคือความผันผวนน้อยกว่าและสม่ำเสมอกว่า',
      hint: 'SD ที่น้อยลงหมายถึงข้อมูลอยู่ใกล้ค่าเฉลี่ยมากขึ้นหรือห่างออกไป',
    }),
  },
  {
    templateId: 'var_adv_sample_size_n1_invalid',
    topic: 'variability',
    difficulty: 'advanced',
    conceptCategory: 'sample_vs_population',
    build: () => ({
      templateId: 'var_adv_sample_size_n1_invalid',
      topic: 'variability',
      difficulty: 'advanced',
      conceptCategory: 'sample_vs_population',
      prompt: 'เหตุใดจึงไม่สามารถคำนวณ Sample Variance (s²) และ Sample Standard Deviation (s) เมื่อมีข้อมูลตัวอย่างเพียง 1 ค่า (n = 1)',
      correctText: 'เพราะตัวหาร n − 1 จะกลายเป็น 0 ทำให้ไม่สามารถหารได้ (และตัวอย่าง 1 ค่าไม่สามารถวัดการกระจายของตัวอย่างได้)',
      distractors: [
        'เพราะค่าเฉลี่ย x̄ ของข้อมูล 1 ค่าไม่สามารถคำนวณได้',
        'เพราะ Sample Variance ของ n = 1 มีค่าเป็นจำนวนลบเสมอ',
        'เพราะข้อมูล 1 ค่าต้องใช้สูตร IQR แทนเสมอ',
      ],
      explanation:
        'ในสูตร Sample Variance s² = Σ(xᵢ − x̄)² / (n − 1) เมื่อ n = 1 ตัวเศษเป็น 0 และตัวหาร n − 1 = 0 จึงไม่นิยาม (Undefined) ต้องมีข้อมูลอย่างน้อย n ≥ 2 เสมอ',
      hint: 'ลองแทน n = 1 ลงในตัวส่วนของสูตร Sample Variance',
    }),
  },
];

export function getConceptTemplatesFor(
  topic: QuestionTopic,
  difficulty: Difficulty,
): ConceptTemplateDefinition[] {
  return CONCEPT_TEMPLATES.filter(
    (template) => template.topic === topic && template.difficulty === difficulty,
  );
}

export function materializeConceptQuestion(
  id: string,
  template: ConceptTemplateDefinition,
  rng: RandomSource,
): ConceptQuestion {
  const draft = template.build(rng);

  const rawOptions = [
    {text: draft.correctText, isCorrect: true},
    {text: draft.distractors[0], isCorrect: false},
    {text: draft.distractors[1], isCorrect: false},
    {text: draft.distractors[2], isCorrect: false},
  ];

  const shuffled = rng.shuffle(rawOptions);
  const options = shuffled.map((entry, idx) => ({
    label: OPTION_LABELS[idx],
    text: entry.text,
  })) as [ConceptOption, ConceptOption, ConceptOption, ConceptOption];

  const correctIndex = shuffled.findIndex((entry) => entry.isCorrect);
  const correctOption = OPTION_LABELS[correctIndex];

  return {
    id,
    templateId: draft.templateId,
    mode: 'concept',
    prompt: draft.prompt,
    options,
    correctOption,
    explanation: draft.explanation,
    topic: draft.topic,
    difficulty: draft.difficulty,
    conceptCategory: draft.conceptCategory,
    hint: draft.hint,
    ...(draft.dataset ? {dataset: draft.dataset} : {}),
  };
}
