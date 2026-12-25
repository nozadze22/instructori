import type { WorkerEnv } from "../env.js";

type RedisPipelineResult = { result?: unknown };

export class RedisClient {
  constructor(
    private readonly baseUrl: string,
    private readonly token: string,
    fetchImpl?: typeof fetch,
  ) {
    this.fetchImpl =
      fetchImpl ?? (((input, init) => fetch(input, init)) as typeof fetch);
  }

  private readonly fetchImpl: typeof fetch;

  static fromEnv(env: WorkerEnv): RedisClient | null {
    const url = env.UPSTASH_REDIS_REST_URL?.trim();
    const token = env.UPSTASH_REDIS_REST_TOKEN?.trim();
    if (!url || !token) {
      return null;
    }
    return new RedisClient(url.replace(/\/$/, ""), token);
  }

  async incrWithExpire(key: string, ttlSeconds: number): Promise<number> {
    const response = await this.fetchImpl(`${this.baseUrl}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, ttlSeconds],
      ]),
    });
    if (!response.ok) {
      throw new Error(`Redis pipeline failed: ${response.status}`);
    }
    const data = (await response.json()) as RedisPipelineResult[];
    return Number(data[0]?.result ?? 0);
  }

  async get(key: string): Promise<string | null> {
    const response = await this.fetchImpl(
      `${this.baseUrl}/get/${encodeURIComponent(key)}`,
      {
        headers: { Authorization: `Bearer ${this.token}` },
      },
    );
    if (!response.ok) {
      return null;
    }
    const json = (await response.json()) as { result: string | null };
    return json.result;
  }

  async setex(key: string, ttlSeconds: number, value: string): Promise<void> {
    await this.fetchImpl(`${this.baseUrl}/setex/${encodeURIComponent(key)}/${ttlSeconds}/${encodeURIComponent(value)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}` },
    });
  }
}