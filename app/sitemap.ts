import {makeCases} from "@/lib/cases";
import {topics} from "@/lib/lesson";
import { origin, resolvePage } from "@/lib/pages";
import { route } from "@/lib/mix";
export const revalidate = 21600;
export default async function sitemap() {
  const page = await resolvePage("/");
  const {matrix,splitAnalysis}=page.category.data;
  const cases=matrix?makeCases(splitAnalysis?.rows??[]).map((_,i)=>route("case",matrix.window.to_week,i+1)):[];
  return ["/", ...cases, ...page.boot.data.categories.categories.filter(c=>Object.hasOwn(topics,c.key)).map(c=>route("classroom",c.key)),route("proof",page.category.data.category.key), ...page.boot.data.categories.categories.map(c=>route("category",c.key)),
    ...(page.category.data.matrix?.rows ?? []).map(r=>route("brand",r.id))
  ].map(p=>({url:new URL(p,origin).href}));
}
