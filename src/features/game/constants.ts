import type {
  Difficulty,
  GameConfig,
  GameMode,
  QuestionCount,
  TopicSelection,
} from '../../types/game';

export interface OptionMeta<T extends string | number> {
  value: T;
  title: string;
  englishLabel: string;
  description: string;
  detail?: string;
}

export const GAME_MODE_OPTIONS: OptionMeta<GameMode>[] = [
  {
    value: 'calculation',
    title: 'Calculation Arena',
    englishLabel: 'โหมดคำนวณ',
    description: 'ฝึกคำนวณค่าทางสถิติด้วยตนเองและกรอกคำตอบเป็นตัวเลข',
    detail: 'เวลาต่อข้อ 120 วินาที · กระดาษทดและชุดข้อมูล',
  },
  {
    value: 'concept',
    title: 'Concept & Intuition Blitz',
    englishLabel: 'โหมดแนวคิด',
    description: 'ฝึกความเข้าใจทฤษฎีและการตีความด้วยคำถามปรนัย 4 ตัวเลือก',
    detail: 'เวลาต่อข้อ 40 วินาที · ทดสอบความแม่นยำเชิงแนวคิด',
  },
];

export const TOPIC_OPTIONS: OptionMeta<TopicSelection>[] = [
  {
    value: 'central_tendency',
    title: 'Central Tendency',
    englishLabel: 'ค่าแนวโน้มเข้าสู่ส่วนกลาง',
    description: 'Mean, Median และ Mode',
  },
  {
    value: 'variability',
    title: 'Variability',
    englishLabel: 'การกระจายของข้อมูล',
    description: 'Range, Variance, SD, Quartiles, IQR และ SIQR',
  },
  {
    value: 'mixed',
    title: 'Mixed',
    englishLabel: 'คละทุกหัวข้อ',
    description: 'รวมโจทย์ทั้ง Central Tendency และ Variability',
  },
];

export const DIFFICULTY_OPTIONS: OptionMeta<Difficulty>[] = [
  {
    value: 'basic',
    title: 'Basic',
    englishLabel: 'ระดับพื้นฐาน',
    description: 'ชุดข้อมูลขนาดเล็ก คำนวณตรงไปตรงมา',
  },
  {
    value: 'intermediate',
    title: 'Intermediate',
    englishLabel: 'ระดับปานกลาง',
    description: 'แยก Population / Sample และข้อมูลจำนวนคู่-คี่',
  },
  {
    value: 'advanced',
    title: 'Advanced',
    englishLabel: 'ระดับขั้นสูง',
    description: 'วิเคราะห์หลายขั้นตอน ค่าผิดปกติ และหลายฐานนิยม',
  },
];

export const QUESTION_COUNT_OPTIONS: OptionMeta<QuestionCount>[] = [
  {
    value: 5,
    title: '5 Questions',
    englishLabel: '5 ข้อ',
    description: 'รอบฝึกสั้นสำหรับทบทวนรวดเร็ว',
  },
  {
    value: 10,
    title: '10 Questions',
    englishLabel: '10 ข้อ',
    description: 'รอบฝึกมาตรฐานครอบคลุมหัวข้อ',
  },
];

export const DEFAULT_GAME_CONFIG: GameConfig = {
  mode: 'calculation',
  topic: 'central_tendency',
  difficulty: 'basic',
  questionCount: 5,
};

export function validateGameConfig(config: Partial<GameConfig> | null): {
  isValid: boolean;
  errorMessage: string | null;
} {
  if (!config) {
    return {
      isValid: false,
      errorMessage: 'ไม่พบการตั้งค่าเกม กรุณาเลือกโหมด หัวข้อ ระดับความยาก และจำนวนข้อ',
    };
  }

  const validModes: GameMode[] = ['calculation', 'concept'];
  const validTopics: TopicSelection[] = ['central_tendency', 'variability', 'mixed'];
  const validDifficulties: Difficulty[] = ['basic', 'intermediate', 'advanced'];
  const validCounts: QuestionCount[] = [5, 10];

  if (!config.mode || !validModes.includes(config.mode)) {
    return {isValid: false, errorMessage: 'กรุณาเลือกโหมดการเล่น (Game Mode)'};
  }
  if (!config.topic || !validTopics.includes(config.topic)) {
    return {isValid: false, errorMessage: 'กรุณาเลือกหัวข้อ (Topic Selection)'};
  }
  if (!config.difficulty || !validDifficulties.includes(config.difficulty)) {
    return {isValid: false, errorMessage: 'กรุณาเลือกระดับความยาก (Difficulty)'};
  }
  if (!config.questionCount || !validCounts.includes(config.questionCount)) {
    return {isValid: false, errorMessage: 'กรุณาเลือกจำนวนข้อ (5 หรือ 10 ข้อ)'};
  }

  return {isValid: true, errorMessage: null};
}

export function getModeLabel(mode: GameMode): string {
  return mode === 'calculation' ? 'Calculation Arena' : 'Concept & Intuition Blitz';
}

export function getTopicLabel(topic: TopicSelection): string {
  if (topic === 'central_tendency') return 'Central Tendency';
  if (topic === 'variability') return 'Variability';
  return 'Mixed (ทุกหัวข้อ)';
}

export function getDifficultyLabel(difficulty: Difficulty): string {
  if (difficulty === 'basic') return 'Basic (พื้นฐาน)';
  if (difficulty === 'intermediate') return 'Intermediate (ปานกลาง)';
  return 'Advanced (ขั้นสูง)';
}
