# Deploy Doraha on Railway

## 1. Check your copy

Extract the archive. Open the folder containing `Dockerfile` and `package.json` in VS Code. Use Node.js 24 LTS. Run `npm run verify`, then `npm start` and open http://localhost:3000. Stop with Ctrl+C.

## 2. Publish the repository

Keep your existing Git history if you have one. Copy the files into the existing repository or create a new empty GitHub repository. The directory containing Dockerfile is the service root. Include .github and the ignore files. Do not commit .env, database files, tokens, personal project exports or test-results.

For a new, empty repository, replace YOUR_ACCOUNT and YOUR_REPOSITORY before running these commands. Review the staged files before committing.

```sh
git init
git add .
git status
git commit -m "Build Doraha brief review, comparison and client workflow"
git branch -M main
git remote add origin https://github.com/YOUR_ACCOUNT/YOUR_REPOSITORY.git
git push -u origin main
```

## 3. Create one Railway service

1. Choose **New Project → Deploy from GitHub repo** and select the repository. If you pushed the parent directory instead, set the service root to the directory that actually contains Dockerfile.
2. Railway detects the root Dockerfile. Leave custom build and start commands empty. The build runs the verification suite. The final image runs Node 24 and listens on Railway's assigned PORT at 0.0.0.0.
3. For persistent team accounts, attach a volume to this service at **/data**. Leave DB_PATH unset. The service reads RAILWAY_VOLUME_MOUNT_PATH and stores doraha.db there. Keep **one replica**. Without the volume, the Railway build serves the guest workspace and disables accounts. No volume is required for guest-only review.
4. Set the HTTP health check path to **/health**. Generate a domain in **Settings → Networking → Public Networking**. Use the application port Railway detects. Apply the staged changes and wait for the deployment to finish.
5. Inspect the startup log for “team storage active” or “guest only”. Check the generated HTTPS address. When using a custom domain for emails, set APP_URL to its full HTTPS origin without a trailing slash.

## 4. Optional service variables

| Feature | Railway variables |
| --- | --- |
| Local or manual review | None |
| Gemini | GEMINI_API_KEY and optionally GEMINI_MODEL |
| Groq | GROQ_API_KEY and optionally GROQ_MODEL |
| OpenAI-compatible server | AI_BASE_URL ending at the version path, AI_API_KEY, AI_MODEL |
| Preferred provider | AI_PROVIDER set to gemini, groq or custom |
| Email | RESEND_API_KEY and MAIL_FROM with a verified sender. APP_URL overrides the generated public URL |
| Per-address AI request limit | REQUESTS_PER_10_MIN defaults to 30 |
| Reminder interval | REMIND_HOURS defaults to 48 |

Keep the public demo in local mode unless you have provider capacity. The server accepts AI requests from guests when a key is configured. Check your provider's usage and budget limits. Slack is configured by a team owner under **Project tools → Team**. Do not paste credentials into a client message or the GitHub repository.

## 5. Verify the public service

Replace the example address with the generated URL.

```sh
npm run smoke -- https://YOUR-SERVICE.up.railway.app
```

The remote check loads the application, fonts, local analysis and readiness endpoint. It does not create accounts or call a model.

- Open the project and source repository in a signed-out browser. Complete a fresh request all the way to Copy full brief. Try a second request with a payment exclusion.
- If using AI, select AI assisted and run an original request. Check for the provider label and inspect the phrases. A fallback notice means the live integration still needs attention.
- If using the volume, create a test project. Redeploy once, sign in again and confirm the project remains. Enable volume backups if appropriate. Never detach or replace the volume to fix a configuration issue.
- Use docs/Round2.html on your laptop to fill in the two public URLs. Verify the roles and disclosure, then save as PDF. Open both URLs from the exported PDF.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Application failed to respond | Check the service root, build logs, generated port and /health. Remove custom start commands. |
| No Sign in button | Attach the volume to the same service. Remove any DB_PATH override outside the volume. Redeploy. |
| Local analysis despite a key | Check the active environment, provider model ID, limits and provider connection. |
| Reset button absent | Configure both email variables and an HTTPS public origin. |
| Database permission error | Confirm the mount is writable and the service uses the supplied image. |
| Deployment takes a moment during replacement | SQLite uses one mounted volume. Keep the previous image and a backup available. |

Official documentation covers [Dockerfile detection](https://docs.railway.com/builds/dockerfiles), [volumes](https://docs.railway.com/volumes), [health checks](https://docs.railway.com/deployments/healthchecks) and [public networking](https://docs.railway.com/networking/public-networking).

