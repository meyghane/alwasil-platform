# SEC-01: isolated authorization prototype

Run with `node --test scripts/pro-authorization/policy.test.mjs`.

This draft is an allow-list for synthetic organization types and roles. It proves neither portal nor database isolation. Never pass a request body to this helper. The integration must derive identity from the verified server session and load current membership, resource organization, and teaching assignment from repo-owned server queries. Access a resource using both organization ID and resource ID. Apply the same predicates to each write in a single transaction, with current membership and state rechecked there. Confirm isolation for list queries, attachments, cache keys, background jobs and revocation when binding real routes.

The prototype does not grant student/guardian access, export, billing, donations, or platform-wide access. These require separate permission policies and tests. The organization owner role is scoped and does not inherit platform administration. Archived courses permit authorized reads only in this matrix; attendance edits require an active course.
