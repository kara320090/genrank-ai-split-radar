import { origin } from "@/lib/pages";
export default function robots() {return {rules:{userAgent:"*",allow:"/",disallow:["/api/","/sheets/","/replay/"]},sitemap:new URL("/sitemap.xml",origin).href};}
