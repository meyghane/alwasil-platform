# Public catalogue parity audit

`node --test scripts/catalogue-parity/compare.test.mjs`

`node scripts/catalogue-parity/cli.mjs local-input.json` expects `{projection:[{path,state}], indexedPaths:[path], observations:[{path,status,canonicalPath,indexable}]}`. Paths are local `/fiches/UUID/slug`. `projection` must be the actual public eligibility projection or an explicitly verified fixture set, never a sitemap, draft table, or guessed statuses. HTTP observations are optional and externally supplied; this script never makes network calls, writes files, modifies publication state, or requests data from Neon. A sample with missing observations cannot certify completeness. Audit the same snapshot and production version to avoid cache drift. Exit 1 means remaining discrepancies or unverifiable completeness; bad input fails closed. No files containing live data belong in this branch.
