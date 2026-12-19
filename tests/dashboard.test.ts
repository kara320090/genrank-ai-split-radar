import { afterEach, expect, it, vi } from "vitest";
import { requestData } from "@/lib/request";
import { publicError } from "@/lib/public-response";
import { GenRankApiError } from "@/lib/genrank-client";
import { loadBootstrap, loadCategory } from "@/lib/dashboard";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("waits out Retry-After, then makes exactly one retry", async () => {
  vi.useFakeTimers();
  const limited = publicError(new GenRankApiError(429, "RATE_LIMITED", "limit", 3));
  const fetcher = vi.fn().mockResolvedValueOnce(limited).mockResolvedValueOnce(new Response("ok"));
  vi.stubGlobal("fetch", fetcher);
  const notify = vi.fn();
  const data = requestData("/api/test", new AbortController().signal, notify);
  await vi.advanceTimersByTimeAsync(100);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(4000);
  expect((await data).status).toBe(200);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(notify).toHaveBeenLastCalledWith("");
});

it("does not retry a daily quota failure or return upstream messages", async () => {
  const failure = publicError(new GenRankApiError(429, "QUOTA_EXCEEDED", "internal details", 3600));
  const fetcher = vi.fn().mockResolvedValue(failure);
  vi.stubGlobal("fetch", fetcher);
  const response = await requestData("/api/test", new AbortController().signal, vi.fn());
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(await response.text()).not.toContain("internal details");
});

it("keeps private metadata out of the server-rendered dashboard", async () => {
  vi.stubEnv("GENRANK_API_KEY", "");
  try {
    const bootstrap = await loadBootstrap();
    const category = await loadCategory("services-restaurant-brands");
    expect(bootstrap.data.categories.categories.length).toBeGreaterThan(0);
    expect(category.data.rankings?.rankings[0].name).toBe("맘스터치");
    expect(category.data.citationProfile?.models.length).toBe(6);
    for (const payload of [bootstrap, category]) expect(payload).not.toHaveProperty("quota");
  } finally { vi.unstubAllEnvs(); }
});
