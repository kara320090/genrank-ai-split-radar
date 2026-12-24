import { origin } from "@/lib/pages";
export default function robots() {return {rules:{userAgent:"*",allow:"/",disallow:["/api/","/replay/","/sheets/"]},sitemap:new URL("/sitemap.xml",origin).href};}
