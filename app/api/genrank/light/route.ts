import { loadLightBundle } from "@/lib/light-data";
import { publicError, publicResponse } from "@/lib/public-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await loadLightBundle();
    return publicResponse(
      {
        mode: "live",
        stale: data.stale,
        cached: data.cached,
        fetchedAt: data.fetchedAt,
        data,
      },
      21600,
    );
  } catch (err) {
    return publicError(err);
  }
}
