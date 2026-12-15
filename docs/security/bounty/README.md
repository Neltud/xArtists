# Security research boundary

xArtists maintains a separation between its production application and private security research. The private laboratory is the source of truth for research records and is accessible only to authorized collaborators.

## Repository boundaries

- Keep independent Git histories and CI pipelines. Do not merge the laboratory into this monorepo.
- This directory is reserved for sanitized governance documentation; it is not a mirror of research notes, test artifacts or confidential reports.
- Do not publish credentials, wallet secrets, third-party vulnerability details, or private research artifacts in the public repository, its issues, pull requests, or build logs.
- Follow the applicable program scope and coordinated disclosure requirements. Findings remain unconfirmed until independently validated and reviewed by the owner; do not submit or publish them automatically.

## Product integration

Any future security-themed 3D experience must undergo separate design and security review. It must not expose private research or share privileged credentials with the live application, commerce, or wallet-signing flows.

For xArtists product security reporting and operational requirements, see [SECURITY.md](../../../SECURITY.md). Authorized maintainers can locate the private laboratory through their GitHub account.
