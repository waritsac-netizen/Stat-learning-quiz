/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useRef, useState} from 'react';
import {TopBar} from './components/TopBar';
import {DEFAULT_GAME_CONFIG} from './features/game/constants';
import {
  clearLocalSessionHistory,
  createLocalHistoryEntry,
  loadLocalSessionHistory,
  saveLocalSessionEntry,
  updateLocalSessionCloudStatus,
  type LocalSessionHistoryEntry,
} from './features/game/localHistory';
import type {UnifiedSessionSummary} from './features/game/sessionSummary';
import {useTheme} from './hooks/useTheme';
import {generateSessionId} from './lib/firebase/submissionPayload';
import {submitGameSessionToFirestore} from './lib/firebase/submissions';
import {validateStudentId} from './lib/validation/studentId';
import {CalculationArenaScreen} from './pages/CalculationArenaScreen';
import {ConceptBlitzScreen} from './pages/ConceptBlitzScreen';
import {GameSetupScreen} from './pages/GameSetupScreen';
import {
  UnifiedSummaryScreen,
  type CloudSaveUiState,
} from './pages/UnifiedSummaryScreen';
import {WelcomeScreen} from './pages/WelcomeScreen';
import type {GameConfig, ScreenId} from './types/game';

const IDLE_CLOUD_SAVE_STATE: CloudSaveUiState = {
  status: 'idle',
  sessionId: null,
  message: null,
};

export default function App() {
  const {theme, toggleTheme} = useTheme();
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('welcome');
  const [studentIdInput, setStudentIdInput] = useState('');
  const [validatedStudentId, setValidatedStudentId] = useState<string | null>(null);
  const [studentIdError, setStudentIdError] = useState<string | null>(null);
  const [gameConfig, setGameConfig] = useState<GameConfig>(DEFAULT_GAME_CONFIG);
  const [arenaSessionKey, setArenaSessionKey] = useState(0);
  const [blitzSessionKey, setBlitzSessionKey] = useState(0);
  const [lastSessionSummary, setLastSessionSummary] =
    useState<UnifiedSessionSummary | null>(null);
  const [cloudSaveState, setCloudSaveState] =
    useState<CloudSaveUiState>(IDLE_CLOUD_SAVE_STATE);
  const [localHistory, setLocalHistory] = useState<LocalSessionHistoryEntry[]>(() =>
    loadLocalSessionHistory(),
  );

  const studentIdInputRef = useRef<HTMLInputElement | null>(null);

  const runCloudSubmission = async (
    summary: UnifiedSessionSummary,
    sessionId: string,
  ) => {
    setCloudSaveState({
      status: 'saving',
      sessionId,
      message: 'กำลังบันทึกสรุปผลเซสชันไปยัง Cloud Firestore...',
    });

    const result = await submitGameSessionToFirestore({summary, sessionId});

    setCloudSaveState((prev) => {
      // Ignore stale responses if the user started a newer session
      if (prev.sessionId !== sessionId) {
        return prev;
      }
      return {
        status: result.status,
        sessionId,
        message: result.message,
      };
    });

    setLocalHistory(updateLocalSessionCloudStatus(sessionId, result.status));
  };

  const handleStudentIdChange = (nextValue: string) => {
    setStudentIdInput(nextValue);
    if (studentIdError) {
      setStudentIdError(null);
    }
    if (validatedStudentId !== null && nextValue.trim() !== validatedStudentId) {
      setValidatedStudentId(null);
    }
  };

  const handleStartLearning = () => {
    const result = validateStudentId(studentIdInput);
    if (!result.isValid) {
      setStudentIdError(result.errorMessage);
      setValidatedStudentId(null);
      studentIdInputRef.current?.focus();
      return;
    }

    setStudentIdError(null);
    setStudentIdInput(result.normalizedValue);
    setValidatedStudentId(result.normalizedValue);
    setCurrentScreen('setup');
  };

  const handleNavigate = (targetScreen: ScreenId) => {
    if (targetScreen === 'welcome') {
      setCurrentScreen('welcome');
      return;
    }

    if (!validatedStudentId) {
      const result = validateStudentId(studentIdInput);
      if (!result.isValid) {
        setCurrentScreen('welcome');
        setStudentIdError(result.errorMessage);
        setTimeout(() => {
          studentIdInputRef.current?.focus();
        }, 0);
        return;
      }
      setStudentIdInput(result.normalizedValue);
      setValidatedStudentId(result.normalizedValue);
    }

    setStudentIdError(null);
    setCurrentScreen(targetScreen);
  };

  const handleStartGame = () => {
    setLastSessionSummary(null);
    setCloudSaveState(IDLE_CLOUD_SAVE_STATE);
    if (gameConfig.mode === 'calculation') {
      setArenaSessionKey((prev) => prev + 1);
    } else {
      setBlitzSessionKey((prev) => prev + 1);
    }
    handleNavigate('game');
  };

  const handleSessionComplete = (summary: UnifiedSessionSummary) => {
    const sessionId = generateSessionId();
    setLastSessionSummary(summary);
    setLocalHistory(
      saveLocalSessionEntry(
        createLocalHistoryEntry(summary, sessionId, 'pending'),
      ),
    );
    setCurrentScreen('summary');
    void runCloudSubmission(summary, sessionId);
  };

  const handleRetryCloudSave = () => {
    if (!lastSessionSummary || !cloudSaveState.sessionId) {
      return;
    }
    void runCloudSubmission(lastSessionSummary, cloudSaveState.sessionId);
  };

  const handleClearLocalHistory = () => {
    clearLocalSessionHistory();
    setLocalHistory([]);
  };

  const handlePlayAgain = () => {
    const activeMode = lastSessionSummary?.config.mode ?? gameConfig.mode;
    setLastSessionSummary(null);
    setCloudSaveState(IDLE_CLOUD_SAVE_STATE);
    if (activeMode === 'calculation') {
      setArenaSessionKey((prev) => prev + 1);
    } else {
      setBlitzSessionKey((prev) => prev + 1);
    }
    setCurrentScreen('game');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <TopBar
        currentScreen={currentScreen}
        hasValidStudentId={validatedStudentId !== null}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNavigate={handleNavigate}
      />

      <main className="flex-1">
        {currentScreen === 'welcome' && (
          <WelcomeScreen
            studentIdInput={studentIdInput}
            validationError={studentIdError}
            inputRef={studentIdInputRef}
            onStudentIdChange={handleStudentIdChange}
            onStartLearning={handleStartLearning}
          />
        )}

        {currentScreen === 'setup' && validatedStudentId && (
          <GameSetupScreen
            studentId={validatedStudentId}
            config={gameConfig}
            onUpdateConfig={setGameConfig}
            onStartGame={handleStartGame}
            onBackToWelcome={() => handleNavigate('welcome')}
          />
        )}

        {currentScreen === 'game' &&
          validatedStudentId &&
          (gameConfig.mode === 'calculation' ? (
            <CalculationArenaScreen
              studentId={validatedStudentId}
              config={gameConfig}
              sessionInstanceKey={arenaSessionKey}
              onExitToSetup={() => handleNavigate('setup')}
              onSessionComplete={handleSessionComplete}
            />
          ) : (
            <ConceptBlitzScreen
              studentId={validatedStudentId}
              config={gameConfig}
              sessionInstanceKey={blitzSessionKey}
              onExitToSetup={() => handleNavigate('setup')}
              onSessionComplete={handleSessionComplete}
            />
          ))}

        {currentScreen === 'summary' && validatedStudentId && (
          <UnifiedSummaryScreen
            summary={lastSessionSummary}
            cloudSaveState={cloudSaveState}
            localHistory={localHistory}
            onRetryCloudSave={handleRetryCloudSave}
            onClearLocalHistory={handleClearLocalHistory}
            onPlayAgain={handlePlayAgain}
            onBackToSetup={() => handleNavigate('setup')}
            onBackToWelcome={() => handleNavigate('welcome')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          IE311 Probability and Engineering Statistics · Cloud Firestore &amp; Learning Summary
        </div>
      </footer>
    </div>
  );
}
