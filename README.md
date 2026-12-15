# IE311 Statistics Learning Game

Interactive educational quiz and statistical calculation practice web application built for Computer Engineering students studying **IE311 Probability and Engineering Statistics**.

The app defaults to a Thai user interface with standard English statistical terminology, helping students practice **Central Tendency** (Mean, Median, Mode) and **Variability** (Range, Population/Sample Variance & Standard Deviation, Quartiles Q1/Q3, IQR, SIQR) without requiring login or account registration.

## Features

- **Student ID Entry & Validation**: Self-entered Student ID (`1–32` alphanumeric, `.`, `_`, `-` characters) without authentication or PII collection.
- **Game Setup**: Configure mode, topic (`Central Tendency`, `Variability`, `Mixed`), difficulty (`Basic`, `Intermediate`, `Advanced`), and question count (`5` or `10`).
- **Calculation Arena**: Timed calculation questions (`120s` per question) with a non-mutating **Sort Data** helper, digital scratchpad, hint system (`-10` points once per question), and step-by-step solutions.
- **Concept & Intuition Blitz**: Timed multiple-choice conceptual challenges (`40s` per question) covering interpretation, outlier effects, and measure selection.
- **Unified Summary & Local Learning Dashboard**: Accuracy, streak tracking, topic breakdown, recent local session history (`localStorage`), and create-only Cloud Firestore session summary submission (`gameSubmissions`).
- **Light & Dark Theme**: Responsive layout for desktop and mobile with accessible contrast.

## Technologies Used

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Motion
- **Build Tool**: Vite 8
- **Backend / Database**: Firebase Firestore (Spark free tier, `asia-southeast1` Singapore, create-only `gameSubmissions` collection)
- **Testing & Quality**: Node/TSX test runner (`tsx --test`), TypeScript (`tsc --noEmit`), ESLint (`@firebase/eslint-plugin-security-rules`)
- **Hosting Target**: Netlify via GitHub

## Prerequisites

- **Node.js**: `20.19+` or `22.12+` (Node `22` recommended; configured in `netlify.toml`)
- **Package Manager**: `npm` (bundled with Node.js) or `bun` (lockfile included as `bun.lock`)

## Local Installation & Running

1. **Install dependencies**:

   ```bash
   npm install
   ```

   *(If you use Bun locally, you can alternatively run `bun install`.)*

2. **Configure environment variables (optional for local UI practice, required for Cloud Firestore)**:

   Copy `.env.example` to `.env.local` and fill in your Firebase Web App values:

   ```bash
   cp .env.example .env.local
   ```

   > **Note:** Never commit `.env` or `.env.local` to GitHub. If no Firebase config is provided, the game still runs normally and displays local session summaries.

3. **Start the local development server**:

   ```bash
   npm run dev
   ```

   The app runs on `http://localhost:3000` (port `3000`).

## Building & Verifying

- **Create a production build** (outputs static files to `dist/`):

  ```bash
  npm run build
  ```

- **Preview the production build locally**:

  ```bash
  npm run preview
  ```

- **Run TypeScript type checking**:

  ```bash
  npm run lint
  ```

- **Run unit and integration tests**:

  ```bash
  npm test
  ```

- **Lint Firestore security rules**:

  ```bash
  npx eslint firestore.rules
  ```

## Related Documentation

- `DEPLOYMENT_GUIDE.md` — Step-by-step beginner guide for uploading to GitHub and deploying to Netlify.
- `SECURITY_NOTES.md` — Environment variables, Firebase security architecture, and Firestore Rules limitations.
- `PROJECT_STATUS.md` — Module-by-module completion summary and QA notes.
