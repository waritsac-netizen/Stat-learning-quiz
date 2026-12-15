# Deployment Guide — GitHub & Netlify (Beginner Step-by-Step)

This guide explains how to publish the **IE311 Statistics Learning Game** to the web for free using **GitHub** (to store your project files) and **Netlify** (to build and host the website). No programming background is required.

Before you begin, make sure you have:
- Your project folder downloaded on your computer (containing `package.json`, `netlify.toml`, `index.html`, `src/`, etc.).
- Your Firebase Web App configuration values from the **Firebase Console** (we will add these safely inside Netlify in Step 9).

---

## Part A — Put Your Project on GitHub

### Step 1: Create or Sign In to GitHub
1. Open your web browser and go to [https://github.com](https://github.com).
2. Click **Sign in** if you already have an account, or click **Sign up** and follow the prompts to create a free account.

### Step 2: Create a New GitHub Repository
1. After signing in, click the **`+`** icon in the top-right corner of GitHub and select **New repository**.
2. In **Repository name**, enter a clear name such as `ie311-statistics-learning-game`.
3. Choose **Public** or **Private** (Netlify works with both).
4. Leave **"Add a README file"** unchecked (your project already has its own `README.md`).
5. Click **Create repository**.

### Step 3: Upload or Push the Project to GitHub
You can do this using GitHub's website upload tool (no command line required) or using Git on your computer:

- **Option 1 — Using the GitHub Website (Easiest for Beginners):**
  1. On your new empty repository page, click the link **uploading an existing file**.
  2. Open your project folder on your computer.
  3. **Important:** Do **not** upload `node_modules/`, `dist/`, or any `.env` / `.env.local` file if you see them. (These are ignored automatically when using Git, and Netlify installs dependencies automatically.)
  4. Drag and drop the project files and folders (`src`, `public`, `package.json`, `bun.lock`, `netlify.toml`, `index.html`, `tsconfig.json`, `vite.config.ts`, `firestore.rules`, `.env.example`, `.gitignore`, `README.md`, etc.) into the GitHub upload box.
  5. Scroll down to **Commit changes**, keep **"Commit directly to the main branch"** selected, and click **Commit changes**.

- **Option 2 — Using Git from a Terminal:**
  ```bash
  git init
  git add .
  git commit -m "Initial commit: IE311 Statistics Learning Game"
  git branch -M main
  git remote add origin https://github.com/<your-username>/<your-repo-name>.git
  git push -u origin main
  ```
  *(Note: `.gitignore` automatically blocks `node_modules/`, `dist/`, and `.env*` files except `.env.example`.)*

---

## Part B — Connect GitHub to Netlify

### Step 4: Sign In to Netlify
1. Go to [https://www.netlify.com](https://www.netlify.com).
2. Click **Log in** (or **Sign up** for a free Starter account).
3. Choose **Sign in with GitHub** so Netlify can easily read your repository.

### Step 5: Connect Netlify to Your GitHub Repository
1. In your Netlify dashboard, click **Add new site** → **Import an existing project**.
2. Click **Deploy with GitHub**.
3. If asked, authorize Netlify to access your GitHub repositories (either all repositories or just `ie311-statistics-learning-game`).
4. Select your **`ie311-statistics-learning-game`** repository from the list.

### Step 6: Select the Correct Branch
1. On the site configuration screen, find **Branch to deploy**.
2. Make sure it is set to **`main`** (or whichever default branch you pushed to in Step 3).

### Step 7: Enter the Build Command
1. Find the **Build command** field.
2. Make sure it is set to:
   ```text
   npm run build
   ```
   *(Because `netlify.toml` is already in your project, Netlify should fill this in automatically.)*

### Step 8: Enter the Publish Directory
1. Find the **Publish directory** field.
2. Make sure it is set to:
   ```text
   dist
   ```

### Step 9: Add the Required Environment Variables in Netlify
Before deploying (or right after creating the site), click **Add environment variables** (or later go to **Site configuration** → **Environment variables** → **Add a variable**) and add your Firebase Web App values from **Firebase Console → Project settings → Your apps (Web app)**:

| Variable Name | Required? | Where to Find / Example Value |
|---|---|---|
| `VITE_FIREBASE_API_KEY` | Yes | Firebase Web App `apiKey` (e.g., `AIza...`) |
| `VITE_FIREBASE_AUTH_DOMAIN` | Yes | Firebase Web App `authDomain` (`<project-id>.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | Yes | Firebase Web App `projectId` |
| `VITE_FIREBASE_STORAGE_BUCKET` | Recommended | Firebase Web App `storageBucket` (`<project-id>.firebasestorage.app`) |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Recommended | Firebase Web App `messagingSenderId` |
| `VITE_FIREBASE_APP_ID` | Yes | Firebase Web App `appId` (`1:...:web:...`) |
| `VITE_FIREBASE_FIRESTORE_DATABASE_ID` | Only if non-default | Leave blank if your Firestore database is `(default)`; otherwise enter your exact Firestore database ID |

> **Firebase Console Reminders (Spark Free Plan):**
> - Ensure Cloud Firestore is created in **`asia-southeast1` (Singapore)** on the **Spark (Free)** plan.
> - Ensure the security rules in `firestore.rules` are published in **Firebase Console → Firestore Database → Rules**.
> - Do **not** add any Firebase Service Account JSON or private keys to Netlify environment variables.

### Step 10: Start the First Deployment
1. Click **Deploy site** (or **Deploy ie311-statistics-learning-game**).
2. Wait 1–3 minutes while Netlify installs dependencies and runs `npm run build`.
3. If you added environment variables **after** the first deploy, go to **Deploys** → **Trigger deploy** → **Clear cache and deploy site** so Vite embeds the environment variables into the build.

---

## Part C — Verify Your Published Site

### Step 11: Check the Published Website
1. Once Netlify shows **Published**, click the generated site URL (for example, `https://your-site-name.netlify.app`).
2. Confirm the Welcome screen loads in Thai with the Student ID input and light/dark theme toggle.

### Step 12: Test the Application After Deployment
Run through these quick checks on your live Netlify URL:
1. **Student ID Validation**: Try entering an empty ID (should show a Thai validation error), then enter a valid Student ID (e.g., `66010001`) and click start.
2. **Calculation Arena (5 questions)**: Start a 5-question session, test **Sort Data**, the scratchpad, a hint (`-10` points), and verify step-by-step solutions appear cleanly.
3. **Concept & Intuition Blitz (5 questions)**: Complete a 5-question concept session and verify explanations appear after each answer.
4. **SPA Refresh Test**: Navigate to any screen (such as Game Setup or Summary) and refresh the browser page (`F5` / Reload). The app must reload cleanly without a `404 Page Not Found` error (handled by `netlify.toml` SPA redirects).
5. **Cloud Firestore Save Check**: At the end of a completed 5-question session, confirm the summary screen shows that the session summary was saved to Cloud Firestore (and verify the new document appears under `gameSubmissions` in Firebase Console).
6. **Mobile Check**: Open the site on a phone or resize your browser window narrow to confirm the mobile top navigation bar and answer inputs fit comfortably without horizontal scrolling.
