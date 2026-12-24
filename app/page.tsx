import {resolvePage,meta} from "@/lib/pages";
import {periodLabel} from "@/lib/proof";
import {CaseRoom} from "@/components/CaseRoom";
import "./case.css";
export const revalidate=21600;
export function generateMetadata(){return meta("/");}
export default async function HomePage(){
 const {category,boot}=await resolvePage("/");
 const {matrix,category:cat,splitAnalysis}=category.data;
 const rows=(splitAnalysis?.rows??[]).map(({id,slug,name,cells})=>({id,slug,name,cells}));
 return <CaseRoom dates={matrix?.window??{from_week:"",to_week:""}} rows={rows} cat={cat.key} label={cat.name_ko}
  period={matrix?periodLabel(matrix.window):""} demo={category.mode==="demo"}
  stale={category.stale||boot.stale} week={matrix?.window.to_week??""}/>;
}
