import type { NextFunction, Request, Response } from 'express';
import { claimsFromAuthorization } from '../auth/jwt';
import { errorResponse } from './problem';

/** gherkin-ai.config.json security.rateLimit: per caller for every /api route, and per command (snake case). */
const CONFIGURED: { default?: string; perCommand: Record<string, string> } = {"default":"120/m","perCommand":{"send_transfer":"10/m"}};
const KEY: 'subject' | 'ip' = "subject";

type Rule = { limit: number; windowMs: number; text: string };
const UNIT_MS: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000 };

function rule(text: string | undefined): Rule | undefined {
  const m = /^(\d+)\/([smh])$/.exec((text ?? '').replace(/\s+/g, ''));
  return m && Number(m[1]) > 0 ? { limit: Number(m[1]), windowMs: UNIT_MS[m[2]], text: `${m[1]}/${m[2]}` } : undefined;
}

const buckets = new Map<string, { tokens: number; at: number }>();

/** Takes one token of the bucket: 0 when allowed, else the seconds until the next one. */
export function take(key: string, r: Rule, now = Date.now()): number {
  const rate = r.limit / r.windowMs;
  const b = buckets.get(key) ?? { tokens: r.limit, at: now };
  b.tokens = Math.min(r.limit, b.tokens + (now - b.at) * rate);
  b.at = now;
  buckets.set(key, b);
  if (buckets.size > 100_000) for (const [k, v] of buckets) if (now - v.at > 3_600_000) buckets.delete(k);
  if (b.tokens >= 1) {
    b.tokens -= 1;
    return 0;
  }
  return Math.max(1, Math.ceil((1 - b.tokens) / rate / 1000));
}

const COMMAND = /^\/api\/v1\/[^/]+\/[^/]+\/([^/]+)$/;

/** The middleware: /api routes only; the health probes and everything else pass. */
export async function rateLimit(req: Request, res: Response, next: NextFunction): Promise<void> {
  const path = (req.originalUrl ?? req.url).split('?')[0];
  if (!path.startsWith('/api/')) { next(); return; }
  const override = rule(process.env.GHK_RATE_LIMIT);
  const command = req.method === 'POST' ? COMMAND.exec(path)?.[1] : undefined;
  const perCommand = command ? rule(CONFIGURED.perCommand[command]) : undefined;
  const r = override ?? perCommand ?? rule(CONFIGURED.default);
  if (!r) { next(); return; }
  const subject = KEY === 'subject' ? (await claimsFromAuthorization(req.headers.authorization))?.subject : undefined;
  const who = subject ? `sub:${subject}` : `ip:${req.ip ?? req.socket?.remoteAddress ?? 'unknown'}`;
  const scope = !override && perCommand ? command : '*';
  const wait = take(`${who}|${scope}|${r.text}`, r);
  if (!wait) { next(); return; }
  res.setHeader('Retry-After', String(wait));
  const traceparent = req.headers.traceparent;
  const { contentType, body } = errorResponse(429, 'Too many requests: try again later', { code: 'RATE_LIMITED', instance: path, traceparent: Array.isArray(traceparent) ? traceparent[0] : traceparent });
  res.status(429).type(contentType).send(JSON.stringify(body));
}
