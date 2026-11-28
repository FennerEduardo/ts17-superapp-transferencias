# ts17-superapp-transferencias

Reference project of gherkin-ai 3.6 (banking): a SuperApp transfers service (NestJS, PostgreSQL, RabbitMQ) with an
Angular frontend, and its NestJS BFF in `bff/`. Generated entirely by `ghk generate` from `features/`.

What it shows, with the tests that prove it:

| Feature | Behaviour | Generated test |
|---|---|---|
| `@owner:customer_id` on accounts and transfers | Another customer's account or transfer answers 404 | IT8 |
| `api.errors: "problem"` | RFC 9457 errors with stable codes | IT9 |
| `security.rateLimit` (120/m, SendTransfer 10/m) | 429 with Retry-After | IT10 |
| `money` / `currency` rules | Amounts as decimal text with the COP scale | runtime tests |
| `mask:last4` / `sensitive` | Account numbers masked in reads, documents never stored | runtime tests |
| Idempotency-Key | A duplicated transfer moves money once | IT2 |

Regenerate: `ghk generate -f features/<feature>.feature --yes` (and the same in `bff/`).
