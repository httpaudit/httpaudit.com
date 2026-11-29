/**
 * Key-value storage: Upstash Redis over its REST API when configured (Vercel's Upstash integration
 * sets KV_REST_API_URL and KV_REST_API_TOKEN), otherwise an in-memory stand-in for local development
 * that supports the handful of Redis commands this app uses.
 */
export type Command = (string | number)[];

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
export const kvKind: "redis" | "memory" = url && token ? "redis" : "memory";

async function redis(commands: Command[]): Promise<unknown[]> {
  const res = await fetch(`${url!.replace(/\/$/, "")}/pipeline`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`Redis returned ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  return out.map((o) => {
    if (o.error) throw new Error(o.error);
    return o.result ?? null;
  });
}

type Entry =
  | { t: "str"; v: string; exp?: number }
  | { t: "hash"; v: Map<string, string>; exp?: number }
  | { t: "zset"; v: Map<string, number>; exp?: number }
  | { t: "list"; v: string[]; exp?: number }
  | { t: "set"; v: Set<string>; exp?: number };

const g = globalThis as unknown as { __httpauditKv?: Map<string, Entry> };
const mem = (g.__httpauditKv ??= new Map());

function live(key: string): Entry | undefined {
  const e = mem.get(key);
  if (e?.exp && e.exp <= Date.now()) {
    mem.delete(key);
    return undefined;
  }
  return e;
}

function of<T extends Entry["t"]>(key: string, t: T): Extract<Entry, { t: T }> {
  const e = live(key);
  if (e && e.t === t) return e as Extract<Entry, { t: T }>;
  const fresh = { t, v: t === "hash" || t === "zset" ? new Map() : t === "list" ? [] : t === "set" ? new Set() : "" } as Extract<Entry, { t: T }>;
  mem.set(key, fresh);
  return fresh;
}

/** Redis-style start/stop (inclusive, negatives count from the end) to slice bounds. */
function bounds(len: number, start: number, stop: number): [number, number] {
  const s = Math.max(0, start < 0 ? len + start : start);
  const e = Math.min(len - 1, stop < 0 ? len + stop : stop);
  return [s, e + 1];
}

function memory(commands: Command[]): unknown[] {
  return commands.map(([name, ...a]) => {
    const args = a.map(String);
    const key = args[0]!;
    switch (String(name).toUpperCase()) {
      case "GET": {
        const e = live(key);
        return e?.t === "str" ? e.v : null;
      }
      case "SET": {
        const ex = args.findIndex((x) => x.toUpperCase() === "EX");
        mem.set(key, { t: "str", v: args[1]!, exp: ex > 0 ? Date.now() + Number(args[ex + 1]) * 1000 : undefined });
        return "OK";
      }
      case "INCR": {
        const e = of(key, "str");
        e.v = String(Number(e.v || 0) + 1);
        return Number(e.v);
      }
      case "DEL":
        return args.filter((k) => mem.delete(k)).length;
      case "EXPIRE": {
        const e = live(key);
        if (e) e.exp = Date.now() + Number(args[1]) * 1000;
        return e ? 1 : 0;
      }
      case "HGET":
        return of(key, "hash").v.get(args[1]!) ?? null;
      case "HSET": {
        const h = of(key, "hash").v;
        for (let i = 1; i < args.length; i += 2) h.set(args[i]!, args[i + 1]!);
        return 1;
      }
      case "HMGET": {
        const h = of(key, "hash").v;
        return args.slice(1).map((f) => h.get(f) ?? null);
      }
      case "HDEL":
        return args.slice(1).filter((f) => of(key, "hash").v.delete(f)).length;
      case "ZADD":
        of(key, "zset").v.set(args[2]!, Number(args[1]));
        return 1;
      case "ZREM":
        return args.slice(1).filter((m) => of(key, "zset").v.delete(m)).length;
      case "ZRANGE": {
        const asc = [...of(key, "zset").v].sort((x, y) => x[1] - y[1] || x[0].localeCompare(y[0])).map(([m]) => m);
        const list = args.some((x) => x.toUpperCase() === "REV") ? asc.reverse() : asc;
        const [s, e] = bounds(list.length, Number(args[1]), Number(args[2]));
        return list.slice(s, e);
      }
      case "ZREMRANGEBYRANK": {
        const z = of(key, "zset").v;
        const asc = [...z].sort((x, y) => x[1] - y[1]).map(([m]) => m);
        const [s, e] = bounds(asc.length, Number(args[1]), Number(args[2]));
        const gone = asc.slice(s, e);
        gone.forEach((m) => z.delete(m));
        return gone.length;
      }
      case "LPUSH": {
        const l = of(key, "list");
        l.v.unshift(...args.slice(1).reverse());
        return l.v.length;
      }
      case "LTRIM": {
        const l = of(key, "list");
        const [s, e] = bounds(l.v.length, Number(args[1]), Number(args[2]));
        l.v = l.v.slice(s, e);
        return "OK";
      }
      case "LRANGE": {
        const l = of(key, "list").v;
        const [s, e] = bounds(l.length, Number(args[1]), Number(args[2]));
        return l.slice(s, e);
      }
      case "SADD": {
        const s = of(key, "set").v;
        const before = s.size;
        args.slice(1).forEach((m) => s.add(m));
        return s.size - before;
      }
      case "SREM":
        return args.slice(1).filter((m) => of(key, "set").v.delete(m)).length;
      case "SMEMBERS":
        return [...of(key, "set").v];
      default:
        throw new Error(`kv: unsupported command ${name}`);
    }
  });
}

/** Runs commands in order (one round trip with Redis) and returns each result. */
export async function kv(commands: Command[]): Promise<unknown[]> {
  if (!commands.length) return [];
  return kvKind === "redis" ? redis(commands) : memory(commands);
}

export async function kv1(...command: Command): Promise<unknown> {
  const [result] = await kv([command]);
  return result;
}

export function parseJson<T>(value: unknown): T | undefined {
  if (typeof value !== "string") return undefined;
  try {
    return JSON.parse(value) as T;
  } catch {
    return undefined;
  }
}
