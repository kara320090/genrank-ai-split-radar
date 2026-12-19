import { publicResponse, publicError } from "@/lib/public-response";
import { loadBootstrap } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return publicResponse(await loadBootstrap(), 1800);
  } catch (err) {
    return publicError(err);
  }
}
