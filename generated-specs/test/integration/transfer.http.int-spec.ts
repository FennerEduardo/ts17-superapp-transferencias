// HTTP contract of the application layer (POST /api/v1/transfer/:id/:command, GET /api/v1/transfer[/:id]) against PostgreSQL.
// Requires DATABASE_URL (and AMQP_URL for the relay worker). Run with: npm run test:integration
import { randomUUID } from 'crypto';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import { Pool } from 'pg';
import { AppModule } from '../../src/app.module';
import { migrate, pgConnectionString } from '../../src/runtime/schema';
import { signJwt, TENANT_CLAIM } from '../../src/auth/jwt';

const SECRET = 'integration-test-secret-with-32-chars!';
process.env.JWT_SECRET = SECRET;

describe('Transfer HTTP application layer', () => {
  let app: INestApplication;
  let pool: Pool;
  let base: string;
  const tenant = `tenant-${randomUUID()}`;
  /** Every role the service's features name: the token of a user allowed to do everything. */
  const ROLES: string[] = [];
  const PAYLOAD: Record<string, unknown> = {"amount":"1250.00","currency":"USD","creditor_account":"sample text value","reference":"sample text value"};
  const REQUIRED: string[] = ["amount","currency","creditor_account"];
  const COMMAND_ROLES: string[] = [];
  // A subject too: the features with @owner give what a caller creates to its `sub`.
  const token = (claims: Record<string, unknown>) => `Bearer ${signJwt({ sub: 'it-user', roles: ROLES, ...claims }, SECRET)}`;
  const post = (path: string, headers: Record<string, string>, body: unknown = PAYLOAD) =>
    fetch(`${base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const get = (path: string, headers: Record<string, string>) => fetch(`${base}${path}`, { headers });

  beforeAll(async () => {
    pool = new Pool({ connectionString: pgConnectionString() });
    await migrate(pool);
    app = await NestFactory.create(AppModule, { logger: false });
    await app.listen(0);
    base = (await app.getUrl()).replace('[::1]', '127.0.0.1');
  });

  afterAll(async () => {
    await app?.close();
    await pool?.end();
  });

  it('rejects requests without a valid token, and never trusts X-Tenant-Id', async () => {
    const id = randomUUID();
    expect((await post(`/api/v1/transfer/${id}/send_transfer`, {})).status).toBe(401);
    expect((await post(`/api/v1/transfer/${id}/send_transfer`, { 'x-tenant-id': tenant })).status).toBe(401);
    expect((await post(`/api/v1/transfer/${id}/send_transfer`, { authorization: token({ sub: 'u1' }) })).status).toBe(401);
    expect((await post(`/api/v1/transfer/${id}/send_transfer`, { authorization: `Bearer ${signJwt({ [TENANT_CLAIM]: tenant }, 'wrong-secret')}` })).status).toBe(401);
  });

  it('runs a command into the outbox for the token tenant, idempotently', async () => {
    const id = randomUUID();
    const headers = { authorization: token({ [TENANT_CLAIM]: tenant }), 'idempotency-key': randomUUID(), 'x-tenant-id': 'someone-else' };
    const first = await post(`/api/v1/transfer/${id}/send_transfer`, headers);
    expect(first.status).toBe(202);
    const replay = await post(`/api/v1/transfer/${id}/send_transfer`, headers);
    expect(replay.status).toBe(200);
    expect((await replay.json()).status).toBe('replayed');

    const { rows } = await pool.query('SELECT tenant_id FROM ghk_outbox WHERE aggregate_id = $1', [id]);
    expect(rows).toEqual([{ tenant_id: tenant }]);
  });

  it('maps domain validation errors to 422', async () => {
    const res = await post(`/api/v1/transfer/${randomUUID()}/no_such_command`, { authorization: token({ [TENANT_CLAIM]: tenant }) });
    expect(res.status).toBe(422);
  });

  it('reads back what the commands wrote, for the token tenant only', async () => {
    const id = randomUUID();
    const auth = { authorization: token({ [TENANT_CLAIM]: tenant }) };
    expect((await post(`/api/v1/transfer/${id}/send_transfer`, auth)).status).toBe(202);
    const one = await get(`/api/v1/transfer/${id}`, auth);
    expect(one.status).toBe(200);
    expect(await one.json()).toMatchObject({ id, version: 1, ...{"amount":"1250.00","currency":"USD","creditor_account":"*************alue","reference":"sample text value"} });
    const page = await (await get(`/api/v1/transfer?size=200`, auth)).json();
    expect(page.items.map((i: { id: string }) => i.id)).toContain(id);
    expect((await get(`/api/v1/transfer/${id}`, { authorization: token({ [TENANT_CLAIM]: `other-${tenant}` }) })).status).toBe(404);
    // Without a token: the default tenant when the feature reads in public, else 401.
    expect((await get(`/api/v1/transfer`, {})).status).toBe(401);
  });

  it('rejects a payload that breaks the fields of the feature with 422 and the fields', async () => {
    if (!REQUIRED.length) return;
    const res = await post(`/api/v1/transfer/${randomUUID()}/send_transfer`, { authorization: token({ [TENANT_CLAIM]: tenant }) }, {});
    expect(res.status).toBe(422);
    expect((await res.json()).errors.map((e: { field: string }) => e.field)).toContain(REQUIRED[0]);
  });

  it('answers 403 when the token lacks the role the feature requires', async () => {
    if (!COMMAND_ROLES.length) return;
    const res = await post(`/api/v1/transfer/${randomUUID()}/send_transfer`, { authorization: token({ [TENANT_CLAIM]: tenant, roles: [] }) });
    expect(res.status).toBe(403);
  });

  it('answers errors as RFC 9457 problem details (IT9)', async () => {
    const send = async (method: 'GET' | 'POST', url: string, headers: Record<string, string>, body: unknown = PAYLOAD) => {
      const res = method === 'POST' ? await post(url, headers, body) : await get(url, headers);
      return { status: res.status, type: res.headers.get('content-type') ?? '', body: await res.json() };
    };
    const problem = (res: { status: number; type: string; body: Record<string, unknown> }, status: number, code: string) => {
      expect(res.status).toBe(status);
      expect(res.type).toMatch(/^application\/problem\+json/);
      expect(res.body).toMatchObject({ type: expect.any(String), title: expect.any(String), status, code });
      expect(typeof res.body.instance).toBe('string');
    };
    const auth = { authorization: token({ [TENANT_CLAIM]: tenant }) };
    const id = randomUUID();
    problem(await send('POST', `/api/v1/transfer/${id}/send_transfer`, {}), 401, 'UNAUTHENTICATED');
    const domain = await send('POST', `/api/v1/transfer/${id}/no_such_command`, { ...auth, traceparent: '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01' });
    problem(domain, 422, 'DOMAIN_RULE');
    expect(domain.body.traceId).toBe('0af7651916cd43dd8448eb211c80319c');
    if (REQUIRED.length) {
      const invalid = await send('POST', `/api/v1/transfer/${id}/send_transfer`, auth, {});
      problem(invalid, 422, 'VALIDATION');
      expect((invalid.body.errors as { field: string }[]).map(e => e.field)).toContain(REQUIRED[0]);
    }
    problem(await send('GET', `/api/v1/transfer/${randomUUID()}`, auth), 404, 'NOT_FOUND');
  });
  it('lets each customer see and change only what they own (IT8, OWASP API1 BOLA)', async () => {
    const send = async (method: 'GET' | 'POST', url: string, headers: Record<string, string>, body: unknown = PAYLOAD) => {
      const res = method === 'POST' ? await post(url, headers, body) : await get(url, headers);
      return { status: res.status, type: res.headers.get('content-type') ?? '', body: await res.json() };
    };
    const id = randomUUID();
    const as = (sub: string, extra: Record<string, unknown> = {}) => ({ authorization: token({ [TENANT_CLAIM]: tenant, sub, ...extra }) });
    const a = as(`customer-a-${id}`);
    const b = as(`customer-b-${id}`);
    expect((await send('POST', `/api/v1/transfer/${id}/send_transfer`, a)).status).toBe(202);
    expect((await send('GET', `/api/v1/transfer/${id}`, a)).status).toBe(200);
    expect((await send('GET', `/api/v1/transfer/${id}`, b)).status).toBe(404);
    expect((await send('POST', `/api/v1/transfer/${id}/send_transfer`, b)).status).toBe(404);
    const ids = async (who: Record<string, string>) => ((await send('GET', '/api/v1/transfer?size=200', who)).body.items as { id: string }[]).map(i => i.id);
    expect(await ids(a)).toContain(id);
    expect(await ids(b)).not.toContain(id);
    process.env.GHK_OWNER_BYPASS_ROLES = 'teller';
    try {
      expect((await send('GET', `/api/v1/transfer/${id}`, as('teller-1', { roles: [...[], 'teller'] }))).status).toBe(200);
    } finally {
      delete process.env.GHK_OWNER_BYPASS_ROLES;
    }
  });

  it('limits each caller and answers 429 with Retry-After (IT10, OWASP API4)', async () => {
    const saved = process.env.GHK_RATE_LIMIT;
    process.env.GHK_RATE_LIMIT = '3/m';
    try {
      const caller = (sub: string) => ({ authorization: token({ [TENANT_CLAIM]: tenant, sub }) });
      const flood = caller(`flood-${randomUUID()}`);
      const statuses: number[] = [];
      for (let i = 0; i < 4; i++) {
        const res = await post(`/api/v1/transfer/${randomUUID()}/send_transfer`, flood);
        statuses.push(res.status);
        if (i === 3) {
          expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
        }
      }
      expect(statuses).toEqual([202, 202, 202, 429]);
      expect((await post(`/api/v1/transfer/${randomUUID()}/send_transfer`, caller(`calm-${randomUUID()}`))).status).toBe(202);
    } finally {
      if (saved === undefined) delete process.env.GHK_RATE_LIMIT;
      else process.env.GHK_RATE_LIMIT = saved;
    }
  });


  it('reports liveness and database readiness without a token', async () => {
    expect((await fetch(`${base}/health`)).status).toBe(200);
    expect((await fetch(`${base}/health/ready`)).status).toBe(200);
  });
});
