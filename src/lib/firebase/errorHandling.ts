export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | null;
    email: string | null;
    emailVerified: boolean | null;
    isAnonymous: boolean | null;
    tenantId: string | null;
    providerInfo: {
      providerId: string | null;
      email: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    // Version 1 intentionally has no Firebase Authentication (self-entered Student ID only)
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: [],
    },
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error:', serialized);
  throw new Error(serialized);
}

export function formatFirestoreFailureMessage(error: unknown): string {
  const rawMessage =
    error instanceof Error ? error.message : String(error ?? '');
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return 'ไม่สามารถบันทึกลงฐานข้อมูลกลางได้ (สิทธิ์การเขียนถูกปฏิเสธตามกฎความปลอดภัยของ Firestore) แต่ผลสรุปเซสชันนี้ยังคงแสดงบนหน้าจอตามปกติ';
  }

  if (lower.includes('quota exceeded')) {
    return 'ไม่สามารถบันทึกลงฐานข้อมูลกลางได้ชั่วคราวเนื่องจากโควตาการใช้งานรายวันเต็มแล้ว แต่ผลสรุปเซสชันนี้ยังคงแสดงบนหน้าจอตามปกติ';
  }

  if (
    lower.includes('offline') ||
    lower.includes('unavailable') ||
    lower.includes('network')
  ) {
    return 'ไม่สามารถเชื่อมต่อฐานข้อมูลกลางได้ในขณะนี้ (ออฟไลน์หรือเครือข่ายขัดข้อง) แต่ผลสรุปเซสชันนี้ยังคงแสดงบนหน้าจอตามปกติ';
  }

  return 'ไม่สามารถบันทึกผลลงฐานข้อมูลกลางได้ในขณะนี้ (Result not saved to shared database) แต่คุณยังดูผลสรุปและเฉลยของเซสชันนี้ได้ครบถ้วน';
}
