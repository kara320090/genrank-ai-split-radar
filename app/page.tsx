import { SplitRadarApp } from "@/components/SplitRadarApp";
import { meta, resolvePage } from "@/lib/pages";

export const revalidate = 21600;
export function generateMetadata() { return meta("/"); }
export default async function HomePage() {
  return <SplitRadarApp page={await resolvePage("/")} />;
}
