# ADR 001: Architecture Decisions for SuperApp transfers between accounts

## Status
Accepted

## Context
Project requiring structured implementation matching Gherkin specification.

## Decisions
- **Architecture Style**: Hexagonal Architecture (Ports & Adapters) (hexagonal)
- **Primary Backend Language**: typescript
- **Backend Framework**: nestjs (^10.3.0)
- **ORM / Persistence**: prisma (@prisma/client@^5.10.0)
- **Validation**: zod (zod@^3.22.4)
- **Authentication**: jwt-bcrypt (bcrypt cost factor 12, JWT TTL 3600s)
- **Backend Testing Framework**: jest (jest@^29.7.0, supertest@^6.3.4)
- **Frontend Framework**: angular
- **Frontend Language**: typescript
- **Frontend Bundler**: none
- **Frontend Unit Testing**: none
- **Frontend E2E Testing**: none

## Prohibited Layer Dependencies
Domain core must NOT import:
- `express`
- `@nestjs/common`
- `prisma`
- `typeorm`
- `axios`

## Industry Standards (Banking & Financial Services)
- **Standards**: BIAN Service Landscape <https://bian.org/servicelandscape/>; ISO 20022 Financial Services Messaging <https://www.iso20022.org/>
- **Canonical model**: BIAN Service Domains (control records, service operations) + ISO 20022 Business Model
- **Classification**: @bian:PaymentExecution; @iso20022:pacs.008; @capability:L3
- MUST: Map each feature to exactly one BIAN Service Domain (@bian:<ServiceDomain>); an internal API exposes operations of that single domain only.
- MUST: Use BIAN service operations for commands (Initiate, Update, Execute, Request, Retrieve, Control, Exchange, Notify) and the domain control record as the aggregate.
- MUST: Model payment data with ISO 20022 terms and types: Debtor/Creditor, amounts as decimal + ISO 4217 currency, never floating point.
- MUST: Monetary commands require an Idempotency-Key and must emit their events through the transactional outbox.
- MUST: Separate Inner APIs (single service domain, canonical model) from Outer APIs (channel orchestration).
- MUST: Never persist or log full card numbers (PAN), CVV or credentials; mask account identifiers in logs.

Compliance items are engineering guidance, not certification.
