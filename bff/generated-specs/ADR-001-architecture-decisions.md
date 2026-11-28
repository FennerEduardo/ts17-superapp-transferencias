# ADR 001: Architecture Decisions for SuperApp transfers between accounts

## Status
Accepted

## Context
Project requiring structured implementation matching Gherkin specification.

## Decisions
- **Architecture Style**: Hexagonal Architecture (Ports & Adapters) (hexagonal)
- **Primary Backend Language**: typescript
- **Backend Framework**: nestjs (^10.3.0)
- **ORM / Persistence**: none (@prisma/client@^5.10.0)
- **Validation**: zod (zod@^3.22.4)
- **Authentication**: jwt (bcrypt cost factor 12, JWT TTL 3600s)
- **Backend Testing Framework**: jest (jest@^29.7.0, supertest@^6.3.4)

## Prohibited Layer Dependencies
Domain core must NOT import:
- `express`
- `@nestjs/common`
- `prisma`
- `typeorm`
- `axios`
