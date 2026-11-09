# Google Cloud Run Deployment Guide: bin chicken ESP32 Tool

## Root Cause of the Error
The error message:
> `"Failed. Details: The user-provided container failed to start and listen on the port defined provided by the PORT=3000 environment variable within the allocated timeout."`

happened due to:
1. **Server Startup Crash**: `server.ts` was importing `{ Request, Response }` as named runtime exports from CommonJS `express`, causing Node's ESM loader to immediately crash with `SyntaxError: Named export 'Request' not found` on container launch before `app.listen()` could be called.
2. **Missing `NODE_ENV=production`**: Without `NODE_ENV=production`, `server.ts` defaulted to development mode, attempting to start Vite's internal development server and HMR WebSocket rather than serving prebuilt static assets.
3. **Missing Multi-Stage Dockerfile**: The container build lacked a dedicated multi-stage build configuration to run `npm run build` and populate `dist/`.

Both issues have been resolved in the codebase and a production multi-stage `Dockerfile` + `.dockerignore` has been added.

---

## Deploying to Google Cloud Run

### Option 1: One-Line Source Deploy (Recommended)
You can deploy directly from your project directory using the Google Cloud CLI:

```bash
gcloud run deploy bin-chicken \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest
```

*Note: If you have your Gemini API key in plain text instead of Secret Manager, use:*
```bash
  --set-env-vars NODE_ENV=production,GEMINI_API_KEY="YOUR_KEY_HERE"
```

---

### Option 2: Build Container Image via Google Cloud Build & Artifact Registry

1. **Submit container build to Google Cloud Build:**
```bash
# Replace YOUR_PROJECT_ID with your GCP project ID
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/bin-chicken:latest
```

2. **Deploy the built container to Cloud Run:**
```bash
gcloud run deploy bin-chicken \
  --image gcr.io/YOUR_PROJECT_ID/bin-chicken:latest \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --port 3000 \
  --set-env-vars NODE_ENV=production
```

---

### Option 3: Local Docker Testing Before Deployment

You can test the container locally on your workstation to verify that it starts and serves properly:

```bash
# 1. Build the Docker container
docker build -t bin-chicken:local .

# 2. Run the container on port 3000
docker run -p 3000:3000 -e NODE_ENV=production -e PORT=3000 bin-chicken:local

# 3. Open in browser
# http://localhost:3000
```

---

## Key Container Settings Enforced:
- **Host Binding**: Server explicitly binds to `0.0.0.0` (required for Cloud Run ingress).
- **Dynamic Port**: Server reads `process.env.PORT` automatically (Cloud Run dynamically assigns `$PORT` at runtime, defaulting to 8080 or 3000).
- **Optimized Size**: Uses `node:22-slim` multi-stage build, omitting heavy devDependencies in the final runner stage.
