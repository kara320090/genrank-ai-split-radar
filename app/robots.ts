import { origin } from "@/lib/pages";
export default function robots() {return {rules:{userAgent:"*",allow:"/",disallow:"/api/"},sitemap:new URL("/sitemap.xml",origin).href};}
