AL-WASIL D1 snapshot candidate (code only, no deployment)
Base integration: local Mac commit da0f707f09c9f9f7429c8eaf30ea23eb457cee41
Worker read/publish, D1 transport and initial multi-chunk SQLite tests ran on Mac before connection loss.
Latest retention changes tested here using Node SQLite adapter; no Cloudflare requests.
Apply the two separate SQL schema files only to the matching empty D1 DBs.
Read Worker: module catalog-d1-read-worker.mjs + catalog-d1-common.mjs;
bind PUBLIC_CATALOG_DB only, secret CATALOG_READ_TOKEN.
Publisher: catalog-d1-publish-worker.mjs + common;
bind PUBLIC_CATALOG_DB and PRIVATE_RECOVERY_DB, secret CATALOG_WRITE_TOKEN.
Optional publisher scheduled cron: CATALOG_SYNC_TRIGGER_TOKEN and CATALOG_SYNC_ENDPOINT.
Reader URL: https://<read-worker>.alwasil-secours.workers.dev/ ; GET head.json + snapshots/<sha>.json.
Writer URL: https://<publish-worker>.alwasil-secours.workers.dev/ ; GET head.json,recovery.json, PUT/GET stage, POST commit/prune.
Both require independent >=32-character random bearer values, not Cloudflare account tokens.
Keep private DB separate; no private recovery read binding in public reader.
Source runner in Mac isolated candidate selects CATALOG_STORAGE_PROVIDER=d1 and uses CATALOG_D1_PUBLISH_BASE_URL/CATALOG_D1_WRITE_TOKEN; public reader existing PUBLIC_CATALOG_BASE_URL/PUBLIC_CATALOG_READ_TOKEN.
Vercel secured sync endpoint POST /api/cron/catalog-sync accepts independent CATALOG_SYNC_TRIGGER_TOKEN. Set CATALOG_SYNC_ENDPOINT to its verified HTTPS URL, CATALOG_SYNC_DATABASE_URL dedicated least-privilege read-only role, CATALOG_RECOVERY_KEY_HEX 64 hex, CATALOG_MIN_PUBLIC_ITEMS threshold. No GitHub PAT needed; publisher Worker cron 2h makes POST as fallback. Vercel Node24 / node:sqlite / runtime maxDuration test required.
Important: Workers Free 100k requests/day and 10 ms CPU/request, D1 500MB per database; actual synthetic preview CPU/time and throughput test mandatory before production. Snapshots chunked 128KiB; retention trims noncurrent chunks >48h and refuses staged commits >24h. Keep latest full local backup independently.
No user data, URLs containing credentials or secrets included.

