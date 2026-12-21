import { SplitRadarApp } from "@/components/SplitRadarApp";
import { makePath, meta, resolvePage } from "@/lib/pages";
export const revalidate = 21600;
type Props = { params: Promise<Parameters<typeof makePath>[0]> };
export async function generateMetadata({params}: Props) { return meta(makePath(await params)); }
export default async function ViewPage({params}: Props) {
  const page = await resolvePage(makePath(await params));
  return <SplitRadarApp key={page.path} page={page} />;
}
