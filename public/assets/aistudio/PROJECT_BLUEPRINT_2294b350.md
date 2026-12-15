# PROJECT_BLUEPRINT.md
# IE311 Statistics Learning Game

**Document status:** Architecture baseline — approved for implementation  
**Version:** 1.0  
**Date:** 15 December 2026  
**Development platform:** Google AI Studio Build Mode  
**Frontend:** React + TypeScript  
**Database:** Firebase Cloud Firestore (Spark plan)  
**Hosting:** Netlify via GitHub  
**Firestore location:** `asia-southeast1` (Singapore)

---

## 1. Project Goal

Build a responsive educational web application for Computer Engineering students studying **IE311 Probability and Engineering Statistics**. The application helps students practise manual calculation and develop conceptual understanding of:

- Measures of Central Tendency: Mean, Median, Mode
- Measures of Variability: Range, Variance, Standard Deviation, Quartiles, IQR and SIQR

The application is a learning game, not a formal examination or identity-verification system.

## 2. Users and Access Model

### 2.1 Student experience
- No account creation and no sign-in.
- Students enter a Student ID before starting.
- Student ID is used as a label on submitted game results, not as proof of identity.
- Do not request names, email addresses, phone numbers, or other personal data in Version 1.
- A student can play without connecting to Firebase if the application is configured to allow local-only play; show a clear save-status message.

### 2.2 Security decision: unauthenticated shared submission (A2)
The owner has selected Student ID only, without login, while storing game submissions in shared Firestore.

**Important limitation:** An unauthenticated client cannot prove that a Student ID belongs to the person entering it. A user can impersonate another ID or submit fabricated data. Firestore Security Rules can validate document shape and deny reads/updates/deletes, but cannot reliably enforce per-student ownership or robust rate limits without authentication or a trusted server.

### 2.3 Version 1 security boundary
- Firestore collection `gameSubmissions` is **create-only** for unauthenticated clients.
- Deny all client reads, updates, and deletes.
- Validate allowed keys, field types, string lengths, numeric ranges, and document size in Firestore Rules.
- Do not store answer-by-answer free text, scratchpad content, or sensitive personal data.
- Store only minimal game summary fields and topic performance aggregates.
- Do not build a public leaderboard or student-specific cloud history in V1.
- Display the current session summary locally in the browser.
- Never put service-account credentials, private keys, or secret API keys in frontend code.
- Firebase web configuration is public client configuration; security must come from Firestore Rules.
- Add basic client-side submission throttling for user experience only; it is not a security control.
- Clearly disclose that Student ID is self-entered and results are not identity-verified.
- If verified student identity, cloud history, instructor dashboards, or reliable abuse prevention becomes necessary, pause and upgrade the design to authenticated access (recommended: Google Sign-In with an approved student allowlist / Security Level 2).

**No Cloud Functions, Cloud Run, Cloud Storage, or paid services** in V1. Do not enable billing or ask the user to attach a payment card.

## 3. Version 1 Scope

### MUST HAVE
1. Student ID entry and validation (format configurable; do not assume a real university ID pattern until supplied).
2. Selectable game length: 5 or 10 questions.
3. Two game modes:
   - Calculation Arena
   - Concept & Intuition Blitz
4. Topic selector:
   - Central Tendency
   - Variability
   - Mixed
5. Difficulty selector:
   - Basic
   - Intermediate
   - Advanced
6. Calculation question generator with datasets normally containing 5–9 values.
7. Conceptual multiple-choice questions with four options.
8. Timers:
   - Calculation: 120 seconds per question
   - Concept: 40 seconds per question
9. Hint action with a 10% deduction from that question's available score.
10. Early answer submission and timeout handling.
11. Step-by-step solutions.
12. Digital scratchpad.
13. Score, accuracy, streak, and per-topic performance for the current session.
14. Session summary with strengths and topics to review.
15. Responsive layout and Dark/Light theme.
16. Optional Firestore submission of minimal session summary under the A2 limitations.

### SHOULD HAVE
- Accessible keyboard interaction and visible focus.
- Clear empty, loading, save-success, save-failure, and offline states.
- A locally retained recent-session summary on the same device, with a clear-data action.
- A question review screen for the current session.

### COULD HAVE
- Sound effects with mute control.
- Subtle badges for personal session milestones.
- Additional question templates after the core engine is verified.

### LATER (not in V1)
- Instructor dashboard and downloadable class reports.
- Verified student identity and authenticated student history.
- Public leaderboard.
- Instructor question authoring.
- AI-generated questions or AI tutoring.
- Email, Google Sheets, or Calendar integration.

## 4. Game Workflow

1. Welcome screen explains the learning purpose and the Student ID limitation.
2. Student enters Student ID.
3. Student chooses game mode.
4. Student chooses topic, difficulty, and 5 or 10 questions.
5. App displays one question and starts the appropriate timer.
6. Student may use the hint, sort-data helper, scratchpad, or submit an answer.
7. On submission or timeout, freeze the question state and show correctness.
8. Show step-by-step solution, formula, substitution, and final result.
9. Student proceeds to the next question.
10. After the final question, show session summary and topic-level strengths / review areas.
11. Optionally submit the minimal session summary to Firestore. If saving fails, retain the on-screen result and explain that it was not saved.

### Question states
`ready` → `in_progress` → `answered` or `timed_out` → `solution_viewed` → `next_question`  
Final question → `session_completed`

Do not allow double submission, timer restart exploits, or multiple scoring of one question.

## 5. Game Rules and Scoring

- Game length: user selects 5 or 10 questions.
- Calculation timer: 120 seconds per question.
- Concept timer: 40 seconds per question.
- Hint penalty: deduct 10% of the question's maximum points; never reduce the question score below zero.
- Default question score: 100 points before hint penalty. Keep scoring constants centralized and configurable.
- Correct answer earns the available question points.
- Incorrect or timed-out answer earns zero in V1.
- Streak increments for correct answers and resets for incorrect or timed-out answers.
- Track correct, incorrect, timed-out, hint-used, and response-time counts.
- Do not award speed bonuses in V1; prioritize learning and fairness.
- Session score is the sum of question scores. Display accuracy separately as correct / total questions.

## 6. Statistical Standards

All statistical calculations must be implemented in plain TypeScript/JavaScript without an external statistics library. Use a single calculation engine as the source of truth for question generation, answer checking, and solutions.

### 6.1 Central tendency
- Mean: arithmetic mean, `sum(x) / n`.
- Median: sort values ascending; for odd `n`, use the middle value; for even `n`, average the two middle values.
- Mode:
  - Return every value tied for the highest positive frequency.
  - If all values occur once, classify the dataset as `No mode`.
  - Support multimodal datasets.
  - Avoid ambiguous question wording; if multiple modes exist, ask for all modes or explicitly ask whether a mode exists.

### 6.2 Variability
- Range: `max(x) - min(x)`.
- Population variance: `σ² = Σ(xᵢ - μ)² / N`.
- Population standard deviation: `σ = √σ²`.
- Sample variance: `s² = Σ(xᵢ - x̄)² / (n - 1)`.
- Sample standard deviation: `s = √s²`.
- Every variance / standard deviation question must explicitly identify Population or Sample.
- Use full precision internally. Round only for display and answer comparison.

### 6.3 Quartiles
Use the **Median of Halves** method:
1. Sort the complete dataset ascending.
2. Find the overall median.
3. If `n` is odd, exclude the overall median from both halves.
4. If `n` is even, split into equal lower and upper halves.
5. `Q1` is the median of the lower half; `Q3` is the median of the upper half.
6. `IQR = Q3 - Q1`.
7. `SIQR = IQR / 2`.

This method must be stated in the UI help / instructions because quartile conventions vary among textbooks and software.

### 6.4 Numerical answer checking
- Accept numeric input with up to two decimal places in the UI.
- Compare unrounded expected values to the submitted numeric value using absolute tolerance `<= 0.05`.
- Do not use string equality for numeric answers.
- Reject empty, NaN, Infinity, and malformed numeric input.
- Normalize decimal input safely; do not silently interpret commas as decimal separators unless explicitly supported.
- For multi-part questions, validate each requested field independently.
- For Mode, compare normalized sets of values, not a single scalar, when the question requests all modes.
- Display expected values to two decimal places where appropriate, while preserving exact integer values without unnecessary trailing zeros if that improves readability.

## 7. Question Generator Requirements

### 7.1 Dataset generation
- Typical dataset size: 5–9 values.
- Use deterministic seeded generation in unit tests; random generation in normal play.
- Prefer integer datasets and controlled patterns that yield hand-calculable results.
- Avoid unintended duplicate patterns unless a Mode question requires them.
- Include explicit generator constraints per question template.
- Validate generated questions by recomputing the expected answer through the shared calculation engine.
- Never ship a question if its answer is undefined, ambiguous, outside allowed input range, or inconsistent with its explanation.
- Do not generate a question asking for Sample variance / SD with fewer than two observations.

### 7.2 Difficulty
- Basic: smaller integers, clear single-step calculations, limited topic scope.
- Intermediate: mixed operations, even-sized datasets, sample/population distinction, or two-step interpretation.
- Advanced: larger or less uniform datasets, multiple modes, outlier effects, compare/interpret questions, and multi-step reasoning.
- Difficulty must affect the actual cognitive demand, not merely the label.

### 7.3 Concept questions
- Four options (A–D), exactly one correct answer unless explicitly identified as multi-select (not used in V1).
- Distractors should represent plausible misconceptions.
- Store a concise explanation for why the correct answer is correct.
- Avoid trick wording and avoid requiring a graph-reading capability unless the graph is actually rendered and accessible.

## 8. Data Model (Firestore)

### Collection: `gameSubmissions`
One document per completed game session.

Suggested fields:
- `schemaVersion`: number (initially 1)
- `studentId`: string (self-entered pseudonymous identifier; max length and allowed characters configurable)
- `sessionId`: string (random UUID generated client-side; not an authentication token)
- `mode`: `"calculation" | "concept"`
- `topicSelection`: `"central_tendency" | "variability" | "mixed"`
- `difficulty`: `"basic" | "intermediate" | "advanced"`
- `questionCount`: number (5 or 10)
- `correctCount`: number
- `incorrectCount`: number
- `timedOutCount`: number
- `hintCount`: number
- `score`: number (bounded, integer)
- `accuracy`: number (0–100)
- `durationSeconds`: number (bounded)
- `topicStats`: map with only approved topic keys and numeric counts
- `completedAt`: timestamp (server timestamp preferred if supported by the client SDK)
- `appVersion`: string

Do not store:
- scratchpad text
- full answer text
- names / email / phone
- access tokens or credentials
- sensitive personal data

### Firestore access
- Unauthenticated `create` only.
- `read`, `update`, and `delete` denied to clients.
- Strict allowlist of document fields and type/range checks.
- Keep document size small.
- Security Rules must be tested in Firebase Emulator if available; if emulator setup is not available, inspect and document rules carefully and label them not yet verified.
- A client-side Student ID is not trusted identity. Do not claim that Firestore Rules make it so.

### Local session data
- Current session state remains in React state.
- Optional local history may use localStorage with a versioned key and a clear-history control.
- Do not store sensitive data in localStorage.
- If Firestore submission fails, do not block the student from seeing the session result.

## 9. UI / UX Requirements

- Modern Tech / Developer aesthetic, inspired by coding practice platforms without copying proprietary UI.
- Minimal, focused screen; avoid excessive cards, panels, nested menus, and decorative elements.
- Mobile-first responsive design.
- Large touch targets and numeric input ergonomics.
- Light and Dark themes with a visible toggle.
- Thai UI language by default, with clear English statistical terms in parentheses where useful.
- Use a Thai-capable font such as Noto Sans Thai.
- Confirm whether dates should use B.E. or A.D. before displaying calendar dates; V1 does not need date-of-birth or calendar input.
- Use clear timer progress indication and accessible text; do not rely on color alone.
- Provide keyboard focus, labels, readable contrast, and reduced-motion respect.
- Scratchpad can be a simple text area in V1; do not persist its contents.

## 10. Technical Architecture

- React + TypeScript.
- Use the project framework already generated by Google AI Studio; do not silently replace it.
- Use plain TypeScript modules for statistics, question generation, scoring, and validation.
- Keep calculation logic independent from UI components.
- Firebase modular Web SDK for Firestore only.
- No Firebase Authentication in V1.
- No Cloud Functions, Cloud Run, Cloud Storage, or paid services.
- Netlify builds and hosts the static frontend from GitHub.
- Use environment variables for public Firebase configuration where appropriate; remember that frontend Firebase config is public and is not a secret.
- Do not add a Gemini API key or any private credential to frontend code.
- Do not add an external math library.

### Suggested source organization
Adapt to the existing AI Studio project layout; do not force a restructure if it is already working.

- `src/components/`
- `src/pages/`
- `src/features/game/`
- `src/features/questions/`
- `src/lib/statistics/`
- `src/lib/firebase/`
- `src/lib/validation/`
- `src/styles/`
- `src/types/`
- `src/tests/`

## 11. Error, Loading, and Empty States

- Invalid Student ID: explain allowed format without revealing whether an ID belongs to a real student.
- No question available: show a recoverable message and do not start the timer.
- Question generation error: do not display a partial or invalid question.
- Timer expiry: submit timeout exactly once and show the solution.
- Firestore unavailable: allow local gameplay and show “Result not saved to shared database.”
- Save success: show a brief confirmation.
- Empty dashboard: show session-specific summary; do not imply there is historical data.
- Invalid numeric answer: show a clear inline message.

## 12. Deployment

1. Create Firebase project without enabling billing.
2. Create Firestore database in `asia-southeast1`.
3. Apply and test Firestore Rules before enabling shared submissions.
4. Register a Firebase Web App and configure public web config.
5. Connect GitHub repository to Netlify.
6. Set build command and publish directory according to the generated project (commonly `npm run build` and `dist` for Vite; verify actual framework output).
7. Add required public Firebase environment variables in Netlify.
8. Deploy preview first; test desktop and mobile.
9. Promote to production only after the owner verifies the acceptance checklist.

Do not promise “zero errors” before testing. Deployment readiness is verified only after the owner tests the deployed URL.

## 13. Acceptance Criteria

### Statistics
- Unit tests cover odd/even median, no mode, one mode, multiple modes, population/sample variance and SD, odd/even Median of Halves quartiles, IQR, SIQR, and tolerance boundaries.
- Question generator output is revalidated by the same calculation engine.
- Displayed solution matches the answer checker.

### Gameplay
- Both modes work.
- Topic, difficulty, and question-count selectors work.
- Timer starts once and expires once.
- Hint penalty is applied once.
- Double submit is prevented.
- Summary counts and score match the question results.

### UX
- Works at mobile and desktop widths.
- Theme toggle works.
- Keyboard and touch use are practical.
- Loading, empty, error, timeout, and save states are understandable.

### Data / Security
- Firestore rules allow only valid unauthenticated creates.
- Client reads, updates, and deletes are denied.
- No secret credentials are exposed.
- Student ID limitations are disclosed.
- No unsupported claim of identity verification or anti-cheating protection.

## 14. Frozen Decisions Log

| Decision | Approved value |
|---|---|
| Project | IE311 Statistics Learning Game |
| Build approach | New application |
| Authentication | No login; Student ID entry |
| Shared storage | Firestore create-only submissions (A2) |
| Firestore location | `asia-southeast1` Singapore |
| Firebase plan | Spark; no billing / no card |
| Frontend | React + TypeScript |
| Hosting | Netlify via GitHub |
| Game modes | Calculation Arena; Concept & Intuition Blitz |
| Topics | Central Tendency; Variability; Mixed |
| Difficulty | Basic; Intermediate; Advanced |
| Game length | User chooses 5 or 10 |
| Timers | 120 sec calculation; 40 sec concept |
| Hint penalty | 10% of question maximum |
| Numeric tolerance | ±0.05 |
| Quartiles | Median of Halves |
| Modules | 8 |

Any change to framework, database collections, authentication model, hosting, Firestore location, or statistical conventions requires explicit owner approval.

## 15. Milestone Plan

1. Module 1 — Foundation & UI Design
2. Module 2 — Statistical Calculation Engine
3. Module 3 — Question Generator
4. Module 4 — Calculation Arena
5. Module 5 — Concept & Intuition Blitz
6. Module 6 — Solution & Scoring System
7. Module 7 — Firebase & Learning Dashboard (V1 session summary + create-only submission; no cloud history dashboard)
8. Module 8 — Final QA & Deployment

**Development rule:** One module at a time. Save a restore point before each module. The owner tests the result before the next module begins.
