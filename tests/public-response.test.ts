import { describe, it, expect } from "vitest";
import { publicError, publicResponse } from "@/lib/public-response";
import { GenRankApiError } from "@/lib/genrank-client";

describe("public GenRank response helpers", () => {
  const example = {
    mode: "live" as const,
    stale: false,
    cached: false,
    fetchedAt: "2026-12-20",
    quota: { dayRemaining: 50 },
    data: { name: "Phonak" },
  };

  it("keeps quota private and shares only fresh live data", async () => {
    const response = publicResponse(example, 1800);
    expect(await response.json()).not.toHaveProperty("quota");
    expect(response.headers.get("Vercel-CDN-Cache-Control")).toContain("s-maxage=1800");
    for (const input of [{ ...example, stale: true }, { ...example, mode: "demo" as const }]) {
      expect(publicResponse(input, 1800).headers.get("Cache-Control")).toContain("no-store");
    }
  });

  it("returns safe non-cached errors with Retry-After on 429", async () => {
    const res429 = publicError(new GenRankApiError(429, "RATE_LIMITED", "slow down", 30));
    expect(res429.status).toBe(429);
    expect(res429.headers.get("Retry-After")).toBe("30");
    expect(res429.headers.get("Cache-Control")).toContain("no-store");

    const res503 = publicError(new GenRankApiError(503, "API_KEY_REQUIRED", "missing key"));
    expect(res503.status).toBe(503);
    const body = await res503.json();
    expect(body.error).toContain("불러오지 못했습니다");
  });
});
