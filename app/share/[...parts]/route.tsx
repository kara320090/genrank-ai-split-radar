import {topics} from "@/lib/lesson";
import {periodLabel} from "@/lib/proof";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { resolvePage, views } from "@/lib/pages";
import { route } from "@/lib/mix";

export const revalidate = 21600;
export async function GET(_: Request, {params}: {params:Promise<{parts:string[]}>}) {
  const {parts} = await params;
  const lesson=parts.length===2&&parts[0]==="classroom"&&Object.hasOwn(topics,parts[1]);
  const mystery=parts.length===3&&parts[0]==="case"&&/^\d{4}-\d{2}-\d{2}$/.test(parts[1])&&/^[1-9]\d?$/.test(parts[2]);
  const page = await resolvePage(lesson?route("proof",parts[1]):mystery||parts.join("/") === "home" ? "/" : route(...parts));
  const font = await readFile(join(process.cwd(),"node_modules/pretendard/dist/web/static/woff/Pretendard-Bold.woff"));
  const title = lesson?topics[parts[1] as keyof typeof topics]+" · 두 명단이 겹치는 곳은?":mystery?parts[1]+" · 사건 "+parts[2]+"호":page.title.length > 55 ? page.title.slice(0,53)+"…" : page.title;
  return new ImageResponse(<div style={{display:"flex",width:"100%",height:"100%",background:"#112d29",
    color:"white",padding:"64px 78px",fontFamily:"Pretendard",flexDirection:"column",justifyContent:"space-between"}}>
    <div style={{display:"flex",fontSize:34,color:"#95ebca"}}>{lesson?"미결 사건부　/　두 모둠 수업":page.path==="/"?"미결 사건부　/　이번 주의 사건":"AI 편향 레이더　/　"+views[page.view]}</div>
    <div style={{display:"flex",fontSize:title.length > 32 ? 62 : 76,lineHeight:1.25,letterSpacing:-2}}>{title}</div>
    <svg width="1040" height="90" viewBox="0 0 1040 90"><path d="M0 82 L1040 8" stroke="#95ebca" strokeWidth="8"/><path d="M0 8 L1040 82" stroke="#ff946e" strokeWidth="8"/></svg>
    <div style={{display:"flex",fontSize:28}}>{page.category.mode === "demo" ? "예시 데이터" : page.category.data.matrix && ["proof","mix","category"].includes(page.view) ? periodLabel(page.category.data.matrix.window) : "측정 주 " + (page.week ?? "미정")}　·　출처: GenRank.com</div>
  </div>,{width:1200,height:630,fonts:[{name:"Pretendard",data:font,weight:700}]});
}
