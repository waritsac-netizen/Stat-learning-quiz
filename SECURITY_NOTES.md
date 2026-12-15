# Security Notes — IE311 Statistics Learning Game (V1)

This document summarizes how environment variables, Firebase configuration, Firestore Security Rules, and student identifiers are handled for GitHub and Netlify deployment.

---

## 1. Environment Variable Handling

- All browser-accessible environment variables use the Vite `VITE_` prefix (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, and optional `VITE_FIREBASE_FIRESTORE_DATABASE_ID`).
- Vite replaces `import.meta.env.VITE_*` values at **build time** (`npm run build`), so any variable prefixed with `VITE_` is embedded in the compiled JavaScript bundle served to browsers.
- `.env.example` contains **variable names and safe placeholder values only**.
- `.gitignore` blocks `.env`, `.env.local`, `.env.production`, and all `.env*` files except `.env.example`.
- In `src/lib/firebase/client.ts`, `VITE_FIREBASE_*` environment variables take priority over the fallback `firebase-applet-config.json` (used for AI Studio preview). If `firebase-applet-config.json` is omitted in a pure Netlify environment-variable build, the build still succeeds.

---

## 2. Firebase Security Considerations

- **Public Web Config vs. Secret Credentials**: Firebase Web App configuration values (`apiKey`, `projectId`, `appId`, etc.) are **public client identifiers** required by the Firebase Web SDK. They are **not** equivalent to Firebase Admin SDK service account credentials or private keys.
- **Security Comes from Rules, Not Hiding Client Config**: Database security relies strictly on `firestore.rules`, not on obscuring frontend configuration values.
- **No Admin SDK or Paid Services**: This application uses the client-side Firebase Web SDK only on the **Spark (Free)** plan with Firestore in **`asia-southeast1` (Singapore)**. No Cloud Functions, Cloud Run backend, or Admin credentials are used.

---

## 3. Firestore Rules (`firestore.rules`) & Limitations

The rules in `firestore.rules` enforce an unauthenticated **create-only** boundary (`A2`) on the `gameSubmissions/{submissionId}` collection:

- **Global Default-Deny**: All collections and documents default to `allow read, write: if false;`.
- **No Reads, Updates, or Deletes**: Clients cannot read (`get`/`list`), modify (`update`), or delete (`delete`) any document in `gameSubmissions`.
- **Strict 17-Key Allowlist**: Every submitted document must contain the exact 17 expected fields (`hasAll` and `hasOnly`)—blocking extra shadow/ghost fields, scratchpad notes, answer text, or PII fields (`name`, `email`, `phone`).
- **Type, Bounds, and Consistency Checks**:
  - `schemaVersion == 1`, `questionCount in [5, 10]`, valid `mode` / `topicSelection` / `difficulty` enums.
  - `correctCount + incorrectCount + timedOutCount == questionCount`.
  - `score` bounded in `[0, questionCount * 100]` and `accuracy` bounded in `[0, 100]`.
  - `topicStats` restricted to `central_tendency` and `variability` with consistent totals.
  - `completedAt == request.time` (enforces server-side timestamp).
  - `submissionId == data.sessionId` and valid ID format (`^[a-zA-Z0-9_-]{8,64}$`).

### Known Limitations
- **Static Linting vs. Live Emulator**: `firestore.rules` has been verified statically with `@firebase/eslint-plugin-security-rules`, **not** executed against a live Firebase Local Emulator Suite in this workspace. Test rules against the Firebase Rules Playground or Emulator before broad classroom rollout.
- **Abuse / Spam Protection**: Because V1 permits unauthenticated `create` writes, anyone with the public web config could theoretically craft valid create payloads within schema limits. Client-side throttling (`1500ms`) prevents accidental double-submits, and Firebase App Check / Auth can be added in a future version if needed.

---

## 4. Student ID Verification Limitations

- **No Login / No Authentication in V1**: By design, students do not create accounts or sign in.
- **Self-Entered Identifier**: The Student ID (`^[A-Za-z0-9._-]{1,32}$`) is entered manually by the user and is **not independently verified** against a university roster or Firebase Auth identity.
- **Data Minimization**: Only minimal session summary metrics are stored in Firestore; recent detailed history stays locally in the browser (`localStorage` under `ie311_recent_sessions_v1`) with a user-controlled Clear History button.

---

## 5. What Must NEVER Be Committed to GitHub

Never commit or upload any of the following to a GitHub repository:
- `.env`, `.env.local`, `.env.production`, or any file containing real environment overrides.
- **Firebase Service Account JSON files** (e.g., `*-firebase-adminsdk-*.json`) or private API keys/tokens (`.pem`, `.key`, OAuth client secrets).
- Exported student PII spreadsheets, gradebooks, or database dumps.
- Local build artifacts or dependencies (`dist/`, `node_modules/`, `.netlify/`).
