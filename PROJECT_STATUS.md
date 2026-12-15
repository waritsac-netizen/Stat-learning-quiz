# PROJECT_STATUS.md — IE311 Statistics Learning Game (V1)

## Module Completion Status
- **Module 1 — Foundation & UI Design**: Complete (`WelcomeScreen`, `GameSetupScreen`, `TopBar`, Light/Dark theme, `Noto Sans Thai`, Student ID validation without login/PII).
- **Module 2 — Statistical Calculation Engine**: Complete (`src/lib/statistics/*`; Mean, Median, Mode [`no_mode`/`single_mode`/`multiple_modes`], Range, Population/Sample Variance & SD, Median of Halves Quartiles Q1/Q3/IQR/SIQR, `±0.05` tolerance).
- **Module 3 — Question Generator**: Complete (`src/features/questions/*`; 5–9 value datasets, Central Tendency / Variability / Mixed, Basic / Intermediate / Advanced, explicit Population/Sample and Median of Halves notes, revalidated via Module 2).
- **Module 4 — Calculation Arena**: Complete (`CalculationArenaScreen`, 120s timer, non-mutating Sort Data, digital scratchpad, `-10` hint once, step-by-step `CalculationSolutionPanel`).
- **Module 5 — Concept & Intuition Blitz**: Complete (`ConceptBlitzScreen`, 40s timer, 4 shuffled A–D options, option change before submit, `-10` hint once, `ConceptSolutionPanel`).
- **Module 6 — Solution & Scoring System**: Complete (`scoring.ts`, `sessionSummary.ts`, `UnifiedSummaryScreen`; 100 pts correct, `-10` hint never below 0, 0 on incorrect/timeout, streak tracking, accuracy including timeouts, topic breakdown).
- **Module 7 — Firebase Integration & Learning Dashboard**: Complete (`firebase-blueprint.json`, `firestore.rules`, `src/lib/firebase/*`, `LocalLearningDashboardPanel`; create-only `gameSubmissions` with retry/offline fallback and local-only recent history with clear-history action).
- **Module 8 — Final QA & Deployment**: Complete (audit completed, confirmed defects fixed, `netlify.toml` and QA integration tests added).

## Module 8 QA Audit & Fixes Applied
1. **Build Portability (`HIGH`)**: Replaced direct static JSON import in `src/lib/firebase/client.ts` with Vite `import.meta.glob` so `npm run build` succeeds even when `firebase-applet-config.json` is omitted in pure env-var Netlify deployments.
2. **Input Validation Parity (`MEDIUM`)**: Enforced the `<= 2` decimal places rule on Mode numeric tokens in `src/features/game/answerChecker.ts`, matching scalar inputs.
3. **Mobile Navigation (`MEDIUM`)**: Added responsive mobile TopBar navigation links (`< md`) in `src/components/TopBar.tsx`.
4. **Solution Display Consistency (`LOW`)**: Aligned Variance/SD substitution mean precision (4 decimals) in `src/components/CalculationSolutionPanel.tsx`.
5. **Cleanup & Deployment Prep**: Removed superseded placeholder page files and added `netlify.toml` + `finalQa.test.ts`.

## Security & Architecture Notes
- **Access Boundary (A2)**: V1 has no Firebase Authentication. `Student ID` is self-entered and not independently verified.
- **Firestore Rules (`firestore.rules`)**: `gameSubmissions` allows `create` only with strict 17-key allowlist, type/bounds/enum checks, and `completedAt == request.time`. All `read`, `update`, and `delete` operations are denied. Rules passed `@firebase/eslint-plugin-security-rules`; test against Firebase Emulator before scaling broadly.
- **Netlify + GitHub Deployment**:
  1. Push repository to GitHub (`dist/`, `node_modules/`, `.env*` ignored except `.env.example`).
  2. Connect GitHub repo in Netlify (`npm run build`, publish `dist` via `netlify.toml`).
  3. Configure `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` (and optional `VITE_FIREBASE_FIRESTORE_DATABASE_ID`) in Netlify Environment Variables.
  4. Verify Firestore database is in `asia-southeast1` (Singapore) on the Spark (free) plan and deploy `firestore.rules` in Firebase Console.
