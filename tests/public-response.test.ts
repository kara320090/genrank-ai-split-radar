import { describe, it, expect, vi } from "vitest";
import { publicResponse } from "@/lib/public-response";
import { GET } from "@/app/api/genrank/entities/[id]/route";
import { GenRankClient, getSharedGenRankClient } from "@/lib/genrank-client";

describe("public GenRank data", () => {
  const example = {
    mode: "live" as const, stale: false, cached: false, fetchedAt: "2026-12-13",
    quota: { dayRemaining: 50 }, data: { name: "맘스터치" }
  };
  it("keeps quota private and shares only fresh data", async () => {
    const response = publicResponse(example, 1800);
    expect(await response.json()).not.toHaveProperty("quota");
    expect(response.headers.get("Vercel-CDN-Cache-Control")).toContain("s-maxage=1800");
    for (const input of [{...example, stale:true}, {...example, mode:"demo" as const}]) {
      expect(publicResponse(input, 1800).headers.get("Cache-Control")).toContain("no-store");
    }
  });

  it("accepts a Korean slug and UUID, rejects path segments before fetching", async () => {
    const demo = new GenRankClient({apiKey: ""});
    const spy = vi.spyOn(getSharedGenRankClient(), "getEntityOverview")
      .mockImplementation(() => demo.getEntityOverview("momstouch"));
    const request = (id:string) => GET(new Request("http://localhost"), { params: Promise.resolve({id}) });
    try {
      expect((await request("맘스터치")).status).toBe(200);
      expect((await request("246b178b-9833-47b1-96ca-60ce0df8aa0e")).status).toBe(200);
      expect((await request("../other")).status).toBe(400);
      expect(spy).toHaveBeenCalledTimes(2);
    } finally { spy.mockRestore(); }
  });
});
