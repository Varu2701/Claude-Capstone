# Traceability Matrix

Based on: docs/requirements.md (Version 2, Draft)   Version: 2   Status: Draft

Later stages extend the Architecture, Plan task, Code and Test columns. A cell reads `Not Found` until the downstream artifact exists.

## 1. Story item to requirements
| Source item (user-story/_extracted.md) | Requirements |
|----------------------------------------|--------------|
| S1 Add new tasks with a title | FR-1, FR-2, FR-3, FR-4, FR-6 |
| S2 View all added tasks | FR-5, FR-6, FR-7 |
| S3 Mark tasks as completed | FR-8, FR-6 |
| S4 Edit existing tasks | FR-10, FR-11, FR-2, FR-6 |
| S5 Delete tasks | FR-12, FR-6 |
| S6 Distinguish completed and pending | FR-9, NFR-6 |
| Implied: storage failure, corrupt data | FR-13, FR-14, NFR-3, NFR-4 |
| Implied: quality attributes | NFR-1 to NFR-12 |
| Acceptance criteria / NFRs in story | Not Found (derived in requirements.md, assumption A1) |

## 1a. Error texts and assumptions (docs/requirements.md sections 3 and 6)
| ID | Meaning | Referenced by | Architecture / Code / Test |
|----|---------|---------------|----------------------------|
| E1 | Title required | FR-2, FR-10 | Not Found |
| E2 | Title over 255 characters | FR-2, FR-10 | Not Found |
| E3 | Save failed | FR-8, FR-12, FR-13, FR-14 | Not Found |
| E4 | Stored data unreadable | FR-14 | Not Found |
| E5 | Storage unavailable at load (new in version 2) | FR-13, A9, A10 | Not Found |
| A1-A10 | Assumptions awaiting product owner confirmation (OI-3) | A3 covers E1-E4, A9 covers E5, A10 covers in-memory fallback in FR-13 | Not Found |

## 2. Requirement to downstream artifacts
| Requirement | Source item | Architecture component | Plan task(s) | Code file(s) | Test(s) | Status |
|-------------|-------------|------------------------|--------------|--------------|---------|--------|
| FR-1 | S1 | Not Found | Not Found | Not Found | Not Found | Specified |
| FR-2 | S1, S4 | Not Found | Not Found | Not Found | Not Found | Specified |
| FR-3 | S1 | Not Found | Not Found | Not Found | Not Found | Specified |
| FR-4 | S1 | Not Found | Not Found | Not Found | Not Found | Specified |
| FR-5 | S2 | Not Found | Not Found | Not Found | Not Found | Specified |
| FR-6 | S1-S5 | Not Found | Not Found | Not Found | Not Found | Specified |
| FR-7 | S2 | Not Found | Not Found | Not Found | Not Found | Specified |
| FR-8 | S3 | Not Found | Not Found | Not Found | Not Found | Specified |
| FR-9 | S6 | Not Found | Not Found | Not Found | Not Found | Specified |
| FR-10 | S4 | Not Found | Not Found | Not Found | Not Found | Specified |
| FR-11 | S4 | Not Found | Not Found | Not Found | Not Found | Specified |
| FR-12 | S5 | Not Found | Not Found | Not Found | Not Found | Specified |
| FR-13 | Implied (uses E3, E5; assumptions A7, A10) | Not Found | Not Found | Not Found | Not Found | Specified |
| FR-14 | Implied | Not Found | Not Found | Not Found | Not Found | Specified |
| NFR-1 | Implied | Not Found | Not Found | Not Found | Not Found | Specified |
| NFR-2 | Implied | Not Found | Not Found | Not Found | Not Found | Specified |
| NFR-3 | Implied | Not Found | Not Found | Not Found | Not Found | Specified |
| NFR-4 | Implied | Not Found | Not Found | Not Found | Not Found | Specified |
| NFR-5 | Implied | Not Found | Not Found | Not Found | Not Found | Specified |
| NFR-6 | S6 | Not Found | Not Found | Not Found | Not Found | Specified |
| NFR-7 | Implied | Not Found | Not Found | Not Found | Not Found | Specified |
| NFR-8 | Implied | Not Found | Not Found | Not Found | Not Found | Specified |
| NFR-9 | Implied | Not Found | Not Found | Not Found | Not Found | Specified |
| NFR-10 | Implied | Not Found | Not Found | Not Found | Not Found | Specified |
| NFR-11 | Implied | Not Found | Not Found | Not Found | Not Found | Specified |
| NFR-12 | Implied | Not Found | Not Found | Not Found | Not Found | Specified |
