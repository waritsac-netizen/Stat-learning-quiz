import {doc, serverTimestamp, setDoc} from 'firebase/firestore';
import type {UnifiedSessionSummary} from '../../features/game/sessionSummary';
import {getFirebaseClientState} from './client';
import {
  buildFirestoreErrorInfo,
  formatFirestoreFailureMessage,
  OperationType,
  type FirestoreErrorInfo,
} from './errorHandling';
import {
  buildGameSubmissionPayload,
  GAME_SUBMISSIONS_COLLECTION,
  validateGameSubmissionPayload,
} from './submissionPayload';

export type CloudSubmissionResult =
  | {
      status: 'saved';
      sessionId: string;
      alreadySubmitted: boolean;
      message: string;
    }
  | {
      status: 'not_configured';
      sessionId: string;
      message: string;
    }
  | {
      status: 'error';
      sessionId: string;
      message: string;
      diagnostic?: FirestoreErrorInfo;
    };

const submittedSessionIds = new Set<string>();
const inFlightSubmissions = new Map<string, Promise<CloudSubmissionResult>>();
let lastSubmissionAttemptMs = 0;

export const SUBMISSION_THROTTLE_MS = 1500;

export function hasSessionBeenSubmitted(sessionId: string): boolean {
  return submittedSessionIds.has(sessionId);
}

export function resetSubmissionTrackerForTests(): void {
  submittedSessionIds.clear();
  inFlightSubmissions.clear();
  lastSubmissionAttemptMs = 0;
}

export async function submitGameSessionToFirestore(params: {
  summary: UnifiedSessionSummary;
  sessionId: string;
}): Promise<CloudSubmissionResult> {
  const {summary, sessionId} = params;

  if (submittedSessionIds.has(sessionId)) {
    return {
      status: 'saved',
      sessionId,
      alreadySubmitted: true,
      message: 'ผลสรุปเซสชันนี้ถูกบันทึกไว้ในฐานข้อมูลกลางเรียบร้อยแล้ว',
    };
  }

  const existingPromise = inFlightSubmissions.get(sessionId);
  if (existingPromise) {
    return existingPromise;
  }

  const clientState = getFirebaseClientState();
  if (!clientState.isConfigured || !clientState.db) {
    return {
      status: 'not_configured',
      sessionId,
      message:
        clientState.configError ??
        'ยังไม่ได้ตั้งค่า Firebase สำหรับการบันทึกผลบนคลาวด์ — แสดงผลสรุปบนหน้าจอนี้ตามปกติ',
    };
  }

  const now = Date.now();
  if (now - lastSubmissionAttemptMs < SUBMISSION_THROTTLE_MS) {
    return {
      status: 'error',
      sessionId,
      message: 'กรุณารอสักครู่ก่อนส่งซ้ำอีกครั้ง',
    };
  }
  lastSubmissionAttemptMs = now;

  const payload = buildGameSubmissionPayload(summary, sessionId);
  const validation = validateGameSubmissionPayload(payload);
  if (!validation.isValid) {
    return {
      status: 'error',
      sessionId,
      message: `ข้อมูลสรุปเซสชันไม่ผ่านการตรวจสอบก่อนส่ง: ${validation.errors.join(', ')}`,
    };
  }

  const documentPath = `${GAME_SUBMISSIONS_COLLECTION}/${sessionId}`;
  const docRef = doc(clientState.db, GAME_SUBMISSIONS_COLLECTION, sessionId);

  const workPromise = (async (): Promise<CloudSubmissionResult> => {
    try {
      await setDoc(docRef, {
        ...payload,
        completedAt: serverTimestamp(),
      });
      submittedSessionIds.add(sessionId);
      return {
        status: 'saved',
        sessionId,
        alreadySubmitted: false,
        message: 'บันทึกสรุปผลเซสชันไปยังฐานข้อมูลกลาง (Cloud Firestore) เรียบร้อยแล้ว',
      };
    } catch (error) {
      const diagnostic = buildFirestoreErrorInfo(
        error,
        OperationType.CREATE,
        documentPath,
      );
      console.error('Firestore Error:', JSON.stringify(diagnostic));
      return {
        status: 'error',
        sessionId,
        message: formatFirestoreFailureMessage(error),
        diagnostic,
      };
    } finally {
      inFlightSubmissions.delete(sessionId);
    }
  })();

  inFlightSubmissions.set(sessionId, workPromise);
  return workPromise;
}
