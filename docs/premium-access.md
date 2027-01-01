# Premium access (manual approval)

The public GitHub Pages demo remains free. A separate Firebase Spark project may host the enabled site, with the same static application. No checkout, card details, payment gateway, passwords, or automated payment processing. Google authentication proves identity, **not** Premium access. The Firestore server rules are the access check.

## Provision and deploy (project owner)

1. Create a new Firebase project on Spark; no Google Analytics or billing is necessary. Enable **Authentication → Sign-in method → Google** and select the support email. Register a web app and enable one **Cloud Firestore Standard/Native mode** database in a suitable region. Do not use test-mode rules.
2. In Authentication settings, verify the Firebase Hosting domain is authorized. The application's auth domain uses `PROJECT.firebaseapp.com`. If using `localhost` for local integration testing, add it temporarily to the authorizations list; not required for production.
3. Copy the public SDK values into a private local `.env.local`, following `.env.example`. Only explicitly enable Premium after the public contact address is confirmed. Firebase web API keys identify a Firebase project; they are not secret credentials or access grants. Never put OAuth client secrets, service-account keys or admin credentials into VITE variables, source control, or the browser.
4. Deploy strict rules before uploading even a single private lesson: `firebase deploy --only firestore:rules --project PROJECT_ID`. Verify that unauthenticated/non-entitled requests are rejected. Deploy enabled `dist` only to Firebase Hosting. Run `npm ci && npm run check && npm test && npm run build`, then `firebase deploy --only hosting --project PROJECT_ID`. The unchanged GitHub Pages workflow builds without Premium config; it neither contacts Firebase nor links to Premium.
5. Firestore lesson documents at `premiumLessons/<lesson-id>` contain protected structured guide data. Upload only with authenticated owner-console/IAM access or a local Admin SDK upload tool, never put these documents in the public repo, build, browser bundle or publicly visible CI logs. The browser can request a single exact ID only after a verified entitlement; collection listing and all client writes remain forbidden. Firestore documents have size limits (keep each lesson below 1 MiB).

## Manual access and revocation

1. Learner signs in with Google and emails the confirmed public contact requesting premium; the learner's exact authenticated email can be used to locate the UID in **Firebase Authentication → Users**. Verify privately that the payment is settled and email matches the Google account. Do not record bank/card details in Firestore.
2. In the project's Google/Firebase console, create `entitlements/<UID>` with fields:
   - `email` (string): exact case-sensitive Google email from Authentication.
   - `active` (boolean): `true`.
   - `expiresAt` (optional timestamp): a future UTC expiration moment, or omitted/null for access without a set expiration.
3. The learner is authorized immediately after the live grant reaches the app; it checks server-backed entitlement snapshots. Manual revocation: set active=false or delete the document. Expiration is evaluated against Firestore server time, not browser time. The UI hides protected content on logout, revocation, expiry and loss of confirmed access. Data already read by an authorized learner cannot be retroactively erased from their own notes or screenshots.
4. Only trusted IAM administrators may grant or change accounts/content. **There is no browser-admin role or client grant endpoint.** The rules restrict access to verified Google accounts and the exact UID/email; clients cannot write grants, enumerate users or list protected lessons. Audit administrative access and use two-factor authentication on owner accounts.

## Security and data minimization

Google OAuth sign-in requests basic account identity only. Auth uses session persistence; private content reads use Firestore Lite's server-only SDK and are never put into a public static bundle, offline app cache, or persistent local storage by this app. The grant document is readable only by its authenticated UID; it should contain no sensitive payment information. The app's entitlement listener uses memory-only caching and refuses cached-only snapshots. Rule enforcement remains independent of the browser's state. Public lesson metadata is not secret; only protected lesson documents are.

No access system can prevent an authorized person copying already-visible teaching content. This architecture prevents unauthenticated and unpaid retrieval, not DRM. Spark quota exhaustion can temporarily make services unavailable, so the public demo should remain available independently.

Official references: [Google sign-in](https://firebase.google.com/docs/auth/web/google-signin), [rules conditions](https://firebase.google.com/docs/firestore/security/rules-conditions), [verified token fields](https://firebase.google.com/docs/reference/rules/rules.firestore.Request), [listen metadata](https://firebase.google.com/docs/firestore/query-data/listen), [Firestore Lite](https://firebase.google.com/docs/firestore/solutions/firestore-lite), [pricing](https://firebase.google.com/pricing).
