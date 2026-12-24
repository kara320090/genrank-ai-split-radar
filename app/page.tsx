import {resolvePage,resolveSpotlightEvidence,meta,origin} from "@/lib/pages";
import {periodLabel} from "@/lib/proof";
import {source} from "@/lib/mix";
import {CaseRoom} from "@/components/CaseRoom";
import "./case.css";
export const revalidate=21600;
export async function generateMetadata(){
 try{return await meta("/");}
 catch{
  const title="미결 사건부 · AI 언급 기록으로 푸는 교실 추리극 | AI 편향 레이더";
  const description="미디어 수업 첫 3분, 단서를 하나씩 열어 이름을 밝혀 보세요. 증거 불충분도 정답입니다. 출처: GenRank.com";
  const image=new URL("/share/home",origin);
  return {title,description,alternates:{canonical:origin},openGraph:{title,description,url:origin,locale:"ko_KR",type:"website",images:[{url:image,width:1200,height:630,alt:title}]},twitter:{card:"summary_large_image" as const,title,description,images:[image]}};
 }
}
export default async function HomePage(){
 try{
  const {category,boot}=await resolvePage("/");
  const {matrix,category:cat,splitAnalysis}=category.data;
  const rows=(splitAnalysis?.rows??[]).map(({id,slug,name,cells})=>({id,slug,name,cells}));
  const spotlight=matrix?await resolveSpotlightEvidence(rows,matrix.window):[];
  return <CaseRoom dates={matrix?.window??{from_week:"",to_week:""}} rows={rows} cat={cat.key} label={cat.name_ko}
   period={matrix?periodLabel(matrix.window):""} demo={false}
   stale={category.stale||boot.stale} week={matrix?.window.to_week??""} spotlight={spotlight}/>;
 }catch{
  return <main className="room"><div className="casewrap notice" role="alert">
   <h1>GenRank.com API에서 이번 주 측정 자료를 불러오지 못했습니다.</h1>
   <p>예시 데이터로 대체하지 않고 오류를 그대로 알립니다. 환경 변수(GENRANK_API_KEY) 또는 API 응답 상태를 확인한 뒤 다시 조회해 주세요.</p>
   <p><a href={source("c","services-restaurant-brands")} target="_blank" rel="noreferrer">GenRank.com 외식 원문 ↗</a>　<a href="/">다시 조회</a></p>
  </div></main>;
 }
}
