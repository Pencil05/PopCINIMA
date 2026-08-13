# Security Model and Response

PopMovie trusts only hosting-provided identity headers at the server boundary.
Every privileged route performs explicit RBAC checks. Browser visibility is not
authorization. Audit records and moderation history make sensitive actions
attributable.

Request JSON is size-bounded before and after reading, and external values are
validated. Uploads use allowlisted media declarations, safe keys, quotas,
multipart limits, server-side inspection extension points, and private R2.
Playback grants are signed, short lived, identity scoped, and revalidated at
delivery. Security headers prevent MIME sniffing, framing, broad browser device
permissions, unsafe object embedding, and cross-origin resource reuse.

For an incident, preserve audit and structured logs, rotate affected signing
secrets, suspend implicated publication or accounts, invalidate active delivery
through state changes, and review object access. Do not delete evidence during
triage. Record remediation in a forward migration or reviewed code change.
