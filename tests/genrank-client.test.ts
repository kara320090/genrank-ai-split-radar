import { describe, expect, it, vi } from "vitest";
import { GenRankClient } from "@/lib/genrank-client";

const FIXTURE_MODELS = {
  meta: {
    api_version: "v2",
    language: "ko" as const,
    scope: "national" as const,
    region_id: null,
    methodology_version: "7.2",
    week_start: "2026-12-20",
    measured_at: "2026-12-20T00:00:00Z",
    generated_at: "2026-12-20T00:00:00Z",
  },
  models: [
    {
      model_id: "gpt",
      name: "GPT-6 Luna",
      provider: "openai",
      weight: 0.25,
      effective_from: "2026-01-01",
      web_search: true,
      collection: "api" as const,
    },
    {
      model_id: "naver_ai_briefing",
      name: "Naver AI Briefing",
      provider: "naver",
      weight: 0.23,
      effective_from: "2026-01-01",
      web_search: true,
      collection: "serp" as const,
    },
  ],
  retired: [],
};

const FIXTURE_OVERVIEW = {
  meta: FIXTURE_MODELS.meta,
  entity: {
    id: "ent-phonak",
    slug: "phonak",
    name: "Phonak",
    type: "brand",
    aliases: ["포낙"],
    website: "https://www.phonak.com",
    region_id: null,
    parent_entity_id: null,
    categories: [],
    description: null,
    region: null,
    parent: null,
    score_summary: {
      inclusion_rate_4w: 0.427,
      trials_4w: 96,
      mentions_4w: 41,
      questions: 4,
    },
  },
  categories: [],
  questions: [],
  co_mentions: [],
  sources: [],
  regions: [],
  trend: [],
  runs: [],
  partial: [],
};

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });
}

describe("GenRankClient", () => {
  it("throws API_KEY_REQUIRED when apiKey is empty without falling back to mock data", async () => {
    const fetchSpy = vi.fn();
    const client = new GenRankClient({ apiKey: "", fetchFn: fetchSpy as unknown as typeof fetch });
    expect(client.isLive).toBe(false);

    await expect(client.getModels("ko")).rejects.toMatchObject({
      status: 503,
      code: "API_KEY_REQUIRED",
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends Authorization Bearer header and serves cached result within TTL", async () => {
    let now = 1_000_000;
    const fetchFn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      expect(headers.Authorization).toBe("Bearer grk_test_key");
      expect(String(input)).toContain("/models?language=ko&scope=national");
      return jsonResponse(FIXTURE_MODELS, 200, {
        etag: '"v1-etag"',
        "x-quota-limit": "1000",
        "x-quota-remaining": "999",
      });
    });

    const client = new GenRankClient({
      apiKey: "grk_test_key",
      defaultTtlMs: 60_000,
      fetchFn: fetchFn as unknown as typeof fetch,
      nowFn: () => now,
    });

    const first = await client.getModels("ko");
    expect(first.mode).toBe("live");
    expect(first.cached).toBe(false);
    expect(first.quota?.dayRemaining).toBe(999);

    now += 10_000;
    const second = await client.getModels("ko");
    expect(second.cached).toBe(true);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it("sends If-None-Match after TTL expiry and refreshes cache on 304", async () => {
    let now = 1_000_000;
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(FIXTURE_MODELS, 200, { etag: '"abc-123"' }))
      .mockImplementationOnce(async (_url: RequestInfo | URL, init?: RequestInit) => {
        const headers = (init?.headers ?? {}) as Record<string, string>;
        expect(headers["If-None-Match"]).toBe('"abc-123"');
        return new Response(null, { status: 304 });
      });

    const client = new GenRankClient({
      apiKey: "grk_test_key",
      defaultTtlMs: 1_000,
      fetchFn: fetchFn as unknown as typeof fetch,
      nowFn: () => now,
    });

    await client.getModels("ko");
    now += 5_000;
    const refreshed = await client.getModels("ko");
    expect(refreshed.mode).toBe("live");
    expect(refreshed.cached).toBe(true);
    expect(refreshed.stale).toBe(false);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it("automatically follows 301 MOVED_PERMANENTLY entity redirects", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(
          {
            error: "Merged",
            code: "MOVED_PERMANENTLY",
            redirected_to: { id: "ent-phonak", slug: "phonak" },
          },
          301,
        ),
      )
      .mockResolvedValueOnce(jsonResponse(FIXTURE_OVERVIEW, 200));

    const client = new GenRankClient({
      apiKey: "grk_test_key",
      fetchFn: fetchFn as unknown as typeof fetch,
    });

    const res = await client.getEntityOverview("old-phonak-slug", "ko");
    expect(res.data.entity.slug).toBe("phonak");
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it("falls back to stale cached data on HTTP 429 or 503", async () => {
    let now = 1_000_000;
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(FIXTURE_MODELS, 200))
      .mockResolvedValueOnce(
        jsonResponse({ error: "Too many requests", code: "RATE_LIMITED" }, 429, {
          "retry-after": "30",
        }),
      );

    const client = new GenRankClient({
      apiKey: "grk_test_key",
      defaultTtlMs: 1_000,
      fetchFn: fetchFn as unknown as typeof fetch,
      nowFn: () => now,
    });

    await client.getModels("ko");
    now += 2_000;
    const fallback = await client.getModels("ko");
    expect(fallback.mode).toBe("live");
    expect(fallback.stale).toBe(true);
    expect(fallback.data.models.length).toBe(FIXTURE_MODELS.models.length);
  });

  it("does not hit the API again during Retry-After", async () => {
    let now = 1000;
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, 429, { "retry-after": "20" }))
      .mockResolvedValueOnce(jsonResponse(FIXTURE_MODELS));
    const client = new GenRankClient({ apiKey: "test", fetchFn, nowFn: () => now });
    await expect(client.getModels()).rejects.toMatchObject({ status: 429 });
    await expect(client.getRuns()).rejects.toMatchObject({ status: 429, retryAfter: 20 });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    now += 20001;
    expect((await client.getModels()).mode).toBe("live");
  });

  it("keeps upstream stale flags across concurrent and cached reads", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(FIXTURE_MODELS, 200, { "x-genrank-stale": "2026-12-13" }));
    const client = new GenRankClient({ apiKey: "test", fetchFn });
    const both = await Promise.all([client.getModels(), client.getModels()]);
    expect(both.every((r) => r.stale)).toBe(true);
    expect((await client.getModels()).stale).toBe(true);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});
