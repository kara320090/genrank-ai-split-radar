import type {
  ApiEnvelope,
  CategoriesResponse,
  CategoryCitationsResponse,
  CategoryHistoryResponse,
  CategoryMatrixResponse,
  CategoryRankingsResponse,
  EntityOverviewResponse,
  EntitySearchResponse,
  GenRankErrorBody,
  GenRankRedirectBody,
  ModelsResponse,
  QuotaInfo,
  RunsResponse,
} from "@/types/genrank";
import {
  DEMO_MODELS,
  DEMO_RUNS,
  getDemoCategories,
  getDemoCitations,
  getDemoEntityOverview,
  getDemoHistory,
  getDemoMatrix,
  getDemoRankings,
  searchDemoEntities,
} from "@/lib/demo-data";

const BASE_URL = "https://www.genrank.com/api/v2";
const MAX_CACHE_ENTRIES = 500;

export class GenRankApiError extends Error {
  status: number;
  code: string;
  retryAfter?: number;

  constructor(status: number, code: string, message: string, retryAfter?: number) {
    super(message);
    this.name = "GenRankApiError";
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

interface CacheEntry {
  stale: boolean;
  data: unknown;
  etag: string | null;
  fetchedAt: string;
  expiresAt: number;
  quota?: QuotaInfo;
}

export interface GenRankClientOptions {
  apiKey?: string;
  baseUrl?: string;
  defaultTtlMs?: number;
  runsTtlMs?: number;
  fetchFn?: typeof fetch;
  nowFn?: () => number;
}

function parseIntHeader(headers: Headers, name: string): number | undefined {
  const val = headers.get(name);
  if (!val) return undefined;
  const parsed = Number.parseInt(val, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function extractQuota(headers: Headers): QuotaInfo | undefined {
  const limit = parseIntHeader(headers, "x-ratelimit-limit");
  const remaining = parseIntHeader(headers, "x-ratelimit-remaining");
  const dayLimit = parseIntHeader(headers, "x-quota-limit");
  const dayRemaining = parseIntHeader(headers, "x-quota-remaining");
  const monthLimit = parseIntHeader(headers, "x-quota-month-limit");
  const monthRemaining = parseIntHeader(headers, "x-quota-month-remaining");
  if (
    limit === undefined &&
    remaining === undefined &&
    dayLimit === undefined &&
    dayRemaining === undefined &&
    monthLimit === undefined &&
    monthRemaining === undefined
  ) {
    return undefined;
  }
  return { limit, remaining, dayLimit, dayRemaining, monthLimit, monthRemaining };
}

export class GenRankClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly defaultTtlMs: number;
  private readonly runsTtlMs: number;
  private readonly fetchFn: typeof fetch;
  private readonly nowFn: () => number;
  private readonly cache = new Map<string, CacheEntry>();
  private limitedUntil = 0;
  private readonly inFlight = new Map<string, Promise<ApiEnvelope<unknown>>>();

  constructor(options: GenRankClientOptions = {}) {
    this.apiKey = (options.apiKey ?? process.env.GENRANK_API_KEY ?? "").trim();
    this.baseUrl = (options.baseUrl ?? BASE_URL).replace(/\/+$/, "");
    const envTtlSec = Number.parseInt(process.env.GENRANK_CACHE_TTL_SECONDS ?? "", 10);
    this.defaultTtlMs =
      options.defaultTtlMs ?? (Number.isFinite(envTtlSec) && envTtlSec > 0 ? envTtlSec * 1000 : 6 * 60 * 60 * 1000);
    this.runsTtlMs = options.runsTtlMs ?? 30 * 60 * 1000;
    this.fetchFn = options.fetchFn ?? fetch;
    this.nowFn = options.nowFn ?? (() => Date.now());
  }

  get isLive(): boolean {
    return this.apiKey.length > 0;
  }

  private wrapDemo<T>(data: T): ApiEnvelope<T> {
    return {
      mode: "demo",
      stale: false,
      cached: false,
      fetchedAt: new Date(this.nowFn()).toISOString(),
      data,
    };
  }

  private setCache(key: string, entry: CacheEntry) {
    if (this.cache.size >= MAX_CACHE_ENTRIES && !this.cache.has(key)) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }
    this.cache.set(key, entry);
  }

  private async requestLive<T>(
    path: string,
    params: Record<string, string | number | undefined>,
    ttlMs: number
  ): Promise<ApiEnvelope<T>> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== "") {
        qs.set(k, String(v));
      }
    }
    const queryStr = qs.toString();
    const url = `${this.baseUrl}${path}${queryStr ? `?${queryStr}` : ""}`;
    const cacheKey = url;
    const now = this.nowFn();
    const cached = this.cache.get(cacheKey);

    if (cached && cached.expiresAt > now) {
      return {
        mode: "live",
        stale: cached.stale,
        cached: true,
        fetchedAt: cached.fetchedAt,
        quota: cached.quota,
        data: cached.data as T,
      };
    }

    if (this.limitedUntil > now) {
      if (cached) {
        return { mode: "live", cached: true, stale: true, data: cached.data as T,
          fetchedAt: cached.fetchedAt, quota: cached.quota };
      }
      throw new GenRankApiError(429, "RATE_LIMITED", "API 호출 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.", Math.ceil((this.limitedUntil - now) / 1000));
    }

    const pending = this.inFlight.get(cacheKey);
    if (pending) {
      return (await pending) as ApiEnvelope<T>;
    }

    const task = (async (): Promise<ApiEnvelope<unknown>> => {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${this.apiKey}`,
        Accept: "application/json",
      };
      if (cached?.etag) {
        headers["If-None-Match"] = cached.etag;
      }

      try {
        const res = await this.fetchFn(url, {
          method: "GET",
          headers,
          cache: "no-store",
          redirect: "manual",
          signal: AbortSignal.timeout(10000),
        });

        const quota = extractQuota(res.headers);
        const staleHeader = res.headers.get("x-genrank-stale");

        if (res.status === 304 && cached) {
          const refreshed: CacheEntry = {
            ...cached,
            stale: Boolean(staleHeader),
            expiresAt: this.nowFn() + ttlMs,
            quota: quota ?? cached.quota,
          };
          this.setCache(cacheKey, refreshed);
          return {
            mode: "live",
            stale: Boolean(staleHeader),
            cached: true,
            fetchedAt: refreshed.fetchedAt,
            quota: refreshed.quota,
            data: refreshed.data,
          };
        }

        if (res.status === 301) {
          const body = (await res.json()) as GenRankRedirectBody;
          const target = body?.redirected_to?.slug || body?.redirected_to?.id;
          throw new GenRankApiError(301, "MOVED_PERMANENTLY", target ?? body?.error ?? "Moved permanently");
        }

        if (res.status === 429 || res.status === 503) {
          const retryAfter = parseIntHeader(res.headers, "retry-after");
          if (res.status === 429) {
            this.limitedUntil = Math.max(this.limitedUntil, this.nowFn() + (retryAfter ?? 60) * 1000);
          }
          if (cached) {
            return {
              mode: "live",
              stale: true,
              cached: true,
              fetchedAt: cached.fetchedAt,
              quota: quota ?? cached.quota,
              data: cached.data,
            };
          }
          let errBody: GenRankErrorBody | null = null;
          try {
            errBody = (await res.json()) as GenRankErrorBody;
          } catch {
            errBody = null;
          }
          throw new GenRankApiError(
            res.status,
            errBody?.code ?? (res.status === 429 ? "RATE_LIMITED" : "UNAVAILABLE"),
            errBody?.error ?? `GenRank API returned HTTP ${res.status}`,
            retryAfter
          );
        }

        if (!res.ok) {
          let errBody: GenRankErrorBody | null = null;
          try {
            errBody = (await res.json()) as GenRankErrorBody;
          } catch {
            errBody = null;
          }
          throw new GenRankApiError(
            res.status,
            errBody?.code ?? "INTERNAL_ERROR",
            errBody?.error ?? `GenRank API returned HTTP ${res.status}`
          );
        }

        const data = (await res.json()) as T;
        const fetchedAt = new Date(this.nowFn()).toISOString();
        const entry: CacheEntry = {
          stale: Boolean(staleHeader),
          data,
          etag: res.headers.get("etag"),
          fetchedAt,
          expiresAt: this.nowFn() + ttlMs,
          quota,
        };
        this.setCache(cacheKey, entry);
        return {
          mode: "live",
          stale: Boolean(staleHeader),
          cached: false,
          fetchedAt,
          quota,
          data,
        };
      } catch (err) {
        if (err instanceof GenRankApiError) {
          throw err;
        }
        if (cached) {
          return {
            mode: "live",
            stale: true,
            cached: true,
            fetchedAt: cached.fetchedAt,
            quota: cached.quota,
            data: cached.data,
          };
        }
        throw new GenRankApiError(
          503,
          "NETWORK_ERROR",
          "GenRank 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요."
        );
      } finally {
        this.inFlight.delete(cacheKey);
      }
    })();

    this.inFlight.set(cacheKey, task);
    return (await task) as ApiEnvelope<T>;
  }

  async getModels(language: "ko" | "en" = "ko"): Promise<ApiEnvelope<ModelsResponse>> {
    if (!this.isLive) return this.wrapDemo(DEMO_MODELS);
    return this.requestLive<ModelsResponse>("/models", { language, scope: "national" }, this.defaultTtlMs);
  }

  async getRuns(language: "ko" | "en" = "ko", weeks = 4): Promise<ApiEnvelope<RunsResponse>> {
    if (!this.isLive) return this.wrapDemo(DEMO_RUNS);
    return this.requestLive<RunsResponse>("/runs", { language, scope: "national", weeks }, this.runsTtlMs);
  }

  async getCategories(
    language: "ko" | "en" = "ko",
    q?: string,
    limit = 1000
  ): Promise<ApiEnvelope<CategoriesResponse>> {
    if (!this.isLive) {
      const base = getDemoCategories();
      if (q && q.trim().length > 0) {
        const needle = q.trim().toLowerCase();
        const filtered = base.categories.filter(
          (c) =>
            c.name_ko.toLowerCase().includes(needle) ||
            c.name_en.toLowerCase().includes(needle) ||
            c.key.toLowerCase().includes(needle)
        );
        return this.wrapDemo({ ...base, total: filtered.length, categories: filtered });
      }
      return this.wrapDemo(base);
    }
    return this.requestLive<CategoriesResponse>("/categories", { language, q, limit }, this.defaultTtlMs);
  }

  async getCategoryRankings(
    key: string,
    language: "ko" | "en" = "ko",
    limit = 30
  ): Promise<ApiEnvelope<CategoryRankingsResponse>> {
    if (!this.isLive) {
      const data = getDemoRankings(key);
      if (!data) throw new GenRankApiError(404, "NOT_FOUND", `Category not found: ${key}`);
      return this.wrapDemo(data);
    }
    return this.requestLive<CategoryRankingsResponse>(
      `/categories/${encodeURIComponent(key)}/rankings`,
      { language, limit },
      this.defaultTtlMs
    );
  }

  async getCategoryMatrix(
    key: string,
    language: "ko" | "en" = "ko",
    limit = 15
  ): Promise<ApiEnvelope<CategoryMatrixResponse>> {
    if (!this.isLive) {
      const data = getDemoMatrix(key);
      if (!data) throw new GenRankApiError(404, "NOT_FOUND", `Category not found: ${key}`);
      return this.wrapDemo(data);
    }
    return this.requestLive<CategoryMatrixResponse>(
      `/categories/${encodeURIComponent(key)}/matrix`,
      { language, limit },
      this.defaultTtlMs
    );
  }

  async getCategoryHistory(
    key: string,
    language: "ko" | "en" = "ko",
    weeks = 12,
    top = 5
  ): Promise<ApiEnvelope<CategoryHistoryResponse>> {
    if (!this.isLive) {
      const data = getDemoHistory(key);
      if (!data) throw new GenRankApiError(404, "NOT_FOUND", `Category not found: ${key}`);
      return this.wrapDemo(data);
    }
    return this.requestLive<CategoryHistoryResponse>(
      `/categories/${encodeURIComponent(key)}/history`,
      { language, weeks, top },
      this.defaultTtlMs
    );
  }

  async getCategoryCitations(
    key: string,
    language: "ko" | "en" = "ko",
    limit = 20,
    urls = 3
  ): Promise<ApiEnvelope<CategoryCitationsResponse>> {
    if (!this.isLive) {
      const data = getDemoCitations(key);
      if (!data) throw new GenRankApiError(404, "NOT_FOUND", `Category not found: ${key}`);
      return this.wrapDemo(data);
    }
    return this.requestLive<CategoryCitationsResponse>(
      `/categories/${encodeURIComponent(key)}/citations`,
      { language, limit, urls },
      this.defaultTtlMs
    );
  }

  async searchEntities(
    q: string,
    language: "ko" | "en" = "ko",
    limit = 10
  ): Promise<ApiEnvelope<EntitySearchResponse>> {
    if (!this.isLive) {
      return this.wrapDemo(searchDemoEntities(q));
    }
    return this.requestLive<EntitySearchResponse>("/entities/search", { q, language, limit }, this.defaultTtlMs);
  }

  async getEntityOverview(
    idOrSlug: string,
    language: "ko" | "en" = "ko",
    hops = 0
  ): Promise<ApiEnvelope<EntityOverviewResponse>> {
    if (!this.isLive) {
      const data = getDemoEntityOverview(idOrSlug);
      if (!data) throw new GenRankApiError(404, "NOT_FOUND", `Entity not found: ${idOrSlug}`);
      return this.wrapDemo(data);
    }
    try {
      return await this.requestLive<EntityOverviewResponse>(
        `/entities/${encodeURIComponent(idOrSlug)}/overview`,
        { language },
        this.defaultTtlMs
      );
    } catch (err) {
      if (err instanceof GenRankApiError && err.status === 301 && err.code === "MOVED_PERMANENTLY" && hops < 2) {
        const nextId = err.message;
        if (nextId && nextId !== idOrSlug) {
          return this.getEntityOverview(nextId, language, hops + 1);
        }
      }
      throw err;
    }
  }
}

const globalForGenRank = globalThis as typeof globalThis & { __genRankClient?: GenRankClient };

export function getSharedGenRankClient(): GenRankClient {
  if (!globalForGenRank.__genRankClient) {
    globalForGenRank.__genRankClient = new GenRankClient();
  }
  return globalForGenRank.__genRankClient;
}
