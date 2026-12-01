# Microsoft Azure Deployment Guide — TMO Grading Queue

## Recommended Azure Architecture

1. **Compute — Azure Container Apps (Consumption Plan)**
   - **`tmo-web` (`apps/web` — Next.js 16 Standalone BFF)**:
     - **Ingress**: `External` (Port `3000`, HTTPS enabled)
     - **Environment Variables**:
       - `BACKEND_URL=http://tmo-api` (internal Container Apps service discovery)
   - **`tmo-api` (`apps/api` — NestJS 11 Clean Architecture)**:
     - **Ingress**: `Internal` only (Port `4000` — zero public internet exposure; both REST and `/api/bff/queue/stream` SSE run through `tmo-web`)
     - **Environment Variables**:
       - `DB_SERVER=<your-server>.database.windows.net`
       - `DB_NAME=TmoGradingQueue`
       - `DB_USER=<sql-user>`
       - `DB_PASSWORD=<secretref:db-password>`
       - `DB_ENCRYPT=true`
       - `DB_TRUST_SERVER_CERTIFICATE=false`
       - `JWT_SECRET=<secretref:jwt-secret>`
       - `STORAGE_DRIVER=azure-blob`
       - `AZURE_BLOB_CONTAINER_URL=https://<account>.blob.core.windows.net/tmo-documents`
       - `AZURE_BLOB_SAS_TOKEN=<secretref:blob-sas>`

2. **Database — Azure SQL Database (Serverless or Basic/S0)**
   - Run migrations (`001_init.sql` through `006_realtime_rowversion.sql`) via `npm run db:migrate`.
   - `RealtimeService` uses **Subscriber-Aware `ROWVERSION` Polling**: when 0 clients have SSE open, 0 queries hit Azure SQL so **Azure SQL Serverless Auto-Pause** works cleanly.

3. **Storage — Azure Blob Storage**
   - Create private container `tmo-documents` for signed PDF score sheets (`pdfs/*`) and pre-registered signatures (`signatures/*`).
   - Alternatively, keep `STORAGE_DRIVER=local` and mount an **Azure Files** volume to `/app/storage`.

## Building Container Images on Azure Container Registry (ACR)

Run from the monorepo root (`tmo/`):

```bash
az acr build --registry <acrName> --image tmo-api:latest --file apps/api/Dockerfile .
az acr build --registry <acrName> --image tmo-web:latest --file apps/web/Dockerfile .
```
