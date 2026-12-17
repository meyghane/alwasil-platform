# Mobile delivery gates

2026-12-17. Catalogue recovery remains first priority. Do not wait for the entire CRM to finish before starting mobile work. At each roadmap checkpoint evaluate readiness and proactively notify the owner when a gate passes, with evidence, next action, blockers and any approval needed.

1. Stable independent public catalogue and tested recovery: prepare shared versioned API contracts, identifiers, authentication and data rules.
2. Stable API contracts and validated mobile navigation/brand: begin iOS/Android implementation in parallel with remaining web modules. Compare cross-platform options before selecting a stack. Keep existing violet/yellow/black/white identity. No duplicate backend or business logic.
3. Test responsive web and protected staging, then installable PWA as an optional intermediate milestone, not a substitute for store apps. Use synthetic accounts and separate test data.
4. Test accounts, favorites, synchronization, offline/error behavior, accessibility, privacy, security and performance. Add features incrementally as shared services become ready.
5. Private iOS TestFlight and Android internal testing (APK for direct Android testing where appropriate, AAB for Play distribution). Provide owner test instructions and report results.
6. Store release only after acceptance, security/privacy checks, store requirements and explicit approval for fees and production release.

Report milestones proactively through existing project follow-up; no repeated status without new evidence. No production deployment without tests, no spending without approval. These are readiness gates, not fixed dates or a claim that mobile implementation has begun.
