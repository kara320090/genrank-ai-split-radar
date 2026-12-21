import { origin, resolvePage } from "@/lib/pages";
import { route } from "@/lib/mix";
export const revalidate = 21600;
export default async function sitemap() {
  const page = await resolvePage("/");
  return ["/", ...page.boot.data.categories.categories.map(c=>route("category",c.key)),
    ...(page.category.data.matrix?.rows ?? []).map(r=>route("brand",r.id))
  ].map(p=>({url:new URL(p,origin).href}));
}
