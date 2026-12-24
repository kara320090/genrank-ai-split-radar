import {notFound} from "next/navigation";
import {origin,resolvePage} from "@/lib/pages";
import {makeCases} from "@/lib/cases";
import {periodLabel} from "@/lib/proof";
import {CaseRoom} from "@/components/CaseRoom";
import "../../../case.css";
export const revalidate=21600;
type Props={params:Promise<{week:string;number:string}>};
export async function generateMetadata({params}:Props){
 const {week,number}=await params;
 const title="미결 사건부 · 제"+number+"호 | "+week+" 측정 주";
 const description=week+" 측정 주의 사건 "+number+"에서 AI 언급 단서를 골라 익명 기록을 추리하세요. 출처 GenRank.com";
 const url=new URL("/case/"+week+"/"+number,origin);
 const imgUrl=new URL("/share/case/"+week+"/"+number,origin);
 const images=[{url:imgUrl,width:1200,height:630,alt:title}];
 return {title,description,alternates:{canonical:url},openGraph:{title,description,url,locale:"ko_KR",type:"website",images},twitter:{card:"summary_large_image" as const,title,description,images:[imgUrl]}};
}
export default async function CasePage({params}:Props){
 const {week,number}=await params;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(week)||!/^([1-9]|[1-7]\d|80)$/.test(number))notFound();
 const {category,boot}=await resolvePage("/");
 const {matrix,category:cat,splitAnalysis}=category.data;
 if(!matrix)return <main className="notice" role="alert">측정 자료를 불러오지 못했습니다. <a href="/">첫 화면에서 다시 조회</a></main>;
 if(week!==matrix.window.to_week)return <main className="notice"><h1>요청한 주차와 현재 측정 주가 다릅니다.</h1><a href="/">최신 사건 열기</a></main>;
 const rows=(splitAnalysis?.rows??[]).map(({id,slug,name,cells})=>({id,slug,name,cells}));
 if(Number(number)>makeCases(rows).length)notFound();
 return <CaseRoom initial={Number(number)-1} rows={rows} dates={matrix.window} cat={cat.key} label={cat.name_ko}
 period={periodLabel(matrix.window)} week={week} demo={category.mode==="demo"} stale={category.stale||boot.stale}/>;
}
