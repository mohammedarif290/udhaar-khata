# Udhaar Khata

An offline-first credit ledger for kirana stores. No account, server, API keys, or paid services are required for the ledger.

## Run

Use Node.js 22 or later. From the extracted project directory run:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. For a production build and its offline cache, run:

```sh
npm run build
npm run preview
```

Development mode skips service worker registration. Localhost and HTTPS are secure origins. When testing from an Android phone, use the deployed HTTPS URL.

## Deploy and install

Push the project to GitHub and connect the repository to Netlify on its free plan. The included configuration builds with `npm run build` and publishes `dist`. Open the assigned HTTPS URL. On Chrome for Android, use **Install app** in the app or Chrome menu. On iPhone, open the URL in Safari, tap **Share**, then tap **Add to Home Screen**. Open once online and allow the service worker to finish caching before going offline.

## Use

- Add a customer, then use **You Gave** for credit or **You Got** for payments. Open the customer's ledger to edit, delete, send a reminder, or share a PNG statement.
- Reports sum credit and payments within the selected dates. Pending is the sum of positive customer balances through the end date, including earlier activity. Advances do not offset another customer's debt.
- Export JSON backups under Settings. Restoring a backup replaces the current ledger after confirmation. Store backup and statement files privately because they contain customer information.
- The optional PIN gates the app on a fresh launch. It is a local screen lock and the underlying records are stored in ordinary IndexedDB. Browser storage belongs to the deployed origin. Changing browser, clearing browsing data, or changing origin requires a backup to recover the records.
- Press and hold **Hold to speak**, release it, then review the transcript, customer, direction and amount. The browser's speech engine can use an online service. Device, browser, language and ambient noise affect recognition. Typed entry and all ledger operations work offline. Voice results always require a tap before recording.
- An amount is stored in integer paise. Deleting a customer removes their transactions in the same IndexedDB transaction. Payment overages appear as advances.

## Tests

```sh
npm test
npx playwright install chromium
npm run test:e2e
```

The browser suite uses a 360 × 640 touch viewport and a production build. It covers transaction entry, draft recovery, reports, backup download, and offline reload. Voice parser cases use transcripts so they can run without a real microphone.

## Add a language

Add a locale to the `Lang` union in `src/i18n.ts`, add its translation for every dictionary key, update the locale index in `translate`, and add the locale and its display name to Settings. Update the reminder copy and the error boundary's locale selection. To add a speech locale, extend the voice preference and Settings options separately.

## Folder structure

```text
udhaar-khata/
├── .gitignore
├── README.md
├── index.html
├── netlify.toml
├── package-lock.json
├── package.json
├── playwright.config.ts
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── public/
│   ├── logo.svg
│   ├── icon-192.png
│   ├── icon-512.png
│   └── maskable.png
├── src/
│   ├── amount.ts
│   ├── data.ts
│   ├── export.ts
│   ├── forms.tsx
│   ├── hindi.ts
│   ├── i18n.ts
│   ├── main.tsx
│   ├── settings.tsx
│   ├── style.css
│   ├── ui.tsx
│   └── voice.ts
└── tests/
    ├── browser/mobile.spec.ts
    ├── data.test.ts
    └── voice.test.ts
```





## GitHub Pages

Push this directory to the main branch of a public repository. In **Settings → Pages**, select **GitHub Actions** as the source. Run **Deploy Udhaar Khata** from the **Actions** tab if the first push happened before Pages was configured. The workflow tests, builds, and publishes the app. Open the URL from the deployment summary.

## Voice commands and Docker

Run from the project folder:

```sh
docker compose up --build
```

Open http://localhost:8080. The main screen and local command engine work with no key.
For Gemini, copy .env.example to .env, set GEMINI_API_KEY, and restart the container
with docker compose up -d --force-recreate. The optional GEMINI_MODEL setting selects
the model. The server keeps the key in its environment and serves the PWA and
/api/voice from the same origin. GitHub Pages and plain Vite serve the local mode.

In local development use npm run dev for the existing PWA. To run the same local
server as Docker, set VITE_VOICE_API=/api/voice while running npm run build, then set
GEMINI_API_KEY in the environment only when running node server/index.mjs.

Pick English, Hindi, Tamil or Kannada under Voice language. Hold the mic and release,
or open Command or answer and type. The command panel shows which engine processed
the command. Confirm balance changes after reviewing each amount, date, and expected
balance. You can say yes or confirm with the button. The default date for a new
transaction is today. A named customer can be created without entering a phone number.
Existing phone numbers and reminders for those customers remain available.

Try:
- Ravi 500, then Credit, then Yes
- Ravi 200 kudutharu
- Ravi 200 kottaru
- Ramesh ko 500 udhaar diya
- Yesterday Suresh purchased groceries for 700 rupees
- Ravi bought groceries for 500 and paid 200 from his old balance
- Show today's credit transactions
- Show all customers who have pending payments
- Cancel the last transaction

A cancellation writes a linked offsetting entry after confirmation. The original
and reversal remain in the ledger and backup. Voice batches are atomic, and
repeated submissions and recent identical entries are rejected. Existing browser
records stay on their original origin. To use them on a different URL or port,
export a JSON backup and restore it there.

When Gemini is configured, it receives the command text after phone-like digits
are removed, the local date, and the voice language. No contact list, account
balances, or ledger history is sent. Customer names spoken in the command may
remain in that text. Gemini responses are advisory and pass schema checks before
the existing local ledger can accept a confirmed action.

Run npm test for multilingual transcript, storage, and optional provider scenarios.
Browser speech and spoken responses depend on installed browser and device voices.

## Hackathon setup from this GitHub repository

Run `docker compose up --build` from the repository root and open http://localhost:8080.
No .env file or API key is required. The default mode uses local command processing.

The root index.html serves the published GitHub Pages demo. Docker builds from
index.source.html. For local Vite development, copy index.source.html to index.html
in your local checkout before running npm run dev. Keep the published index.html
when committing changes to the Pages branch.
