import type {ValidationResult} from '../../types/game';

/**
 * Configurable Student ID validation rules.
 * Does not assume a specific university Student ID format in Version 1.
 */
export const STUDENT_ID_VALIDATION_CONFIG = {
  minLength: 1,
  maxLength: 32,
  allowInternalSpaces: false,
  allowedPattern: /^[A-Za-z0-9._-]+$/,
} as const;

export function validateStudentId(rawInput: string): ValidationResult {
  const trimmed = rawInput.trim();

  if (trimmed.length === 0) {
    return {
      isValid: false,
      normalizedValue: '',
      errorMessage: 'กรุณากรอกรหัสนักศึกษา (Student ID) ก่อนเริ่มใช้งาน',
    };
  }

  if (trimmed.length < STUDENT_ID_VALIDATION_CONFIG.minLength) {
    return {
      isValid: false,
      normalizedValue: trimmed,
      errorMessage: `รหัสนักศึกษาต้องมีความยาวอย่างน้อย ${STUDENT_ID_VALIDATION_CONFIG.minLength} ตัวอักษร`,
    };
  }

  if (trimmed.length > STUDENT_ID_VALIDATION_CONFIG.maxLength) {
    return {
      isValid: false,
      normalizedValue: trimmed,
      errorMessage: `รหัสนักศึกษาต้องไม่เกิน ${STUDENT_ID_VALIDATION_CONFIG.maxLength} ตัวอักษร`,
    };
  }

  if (!STUDENT_ID_VALIDATION_CONFIG.allowInternalSpaces && /\s/.test(trimmed)) {
    return {
      isValid: false,
      normalizedValue: trimmed,
      errorMessage: 'รหัสนักศึกษาไม่ควรมีช่องว่างคั่นกลาง',
    };
  }

  if (!STUDENT_ID_VALIDATION_CONFIG.allowedPattern.test(trimmed)) {
    return {
      isValid: false,
      normalizedValue: trimmed,
      errorMessage:
        'กรุณาใช้ตัวอักษรภาษาอังกฤษ ตัวเลข หรือเครื่องหมาย . _ - เท่านั้น',
    };
  }

  return {
    isValid: true,
    normalizedValue: trimmed,
    errorMessage: null,
  };
}
