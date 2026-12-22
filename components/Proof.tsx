"use client";
import {CopyDesk} from "./CopyDesk";
import {useEffect,useState} from "react";
import {audit,periodLabel,opening,citation,proofPath,type Claim} from "@/lib/proof";
import {source,route} from "@/lib/mix";
import type {CategoryBundle,SplitBrandRow as Brand} from "@/types/genrank";
import {FileDown,ClipboardCheck,BookmarkCheck} from "lucide-react";

type Saved={name:string;url:string;week:string;result:string};
export function Proof({bundle,detail,demo}:{bundle:CategoryBundle;detail:string[];demo:boolean}){
  const rows=bundle.splitAnalysis?.rows??[];
  const first=opening(rows);
  const [ids,setIds]=useState(detail.length?detail:[first?.a.id??"",first?.b.id??"","all"]);
  const [draft,setDraft]=useState(false);
  const [msg,say]=useState("");
  const [manual,setManual]=useState("");
  const [saved,save]=useState<Saved[]>([]);
  const storage="proof-1-"+demo;
  useEffect(()=>{try{
    const items=JSON.parse(localStorage.getItem(storage)??"[]");
    if(Array.isArray(items))save(items.filter(s=>typeof s?.url==="string"&&/^\/proof\/[a-zA-Z0-9_%-]+\/[a-zA-Z0-9_%-]+\/[a-zA-Z0-9_%-]+\/(all|never|most)$/.test(s.url)&&[s.name,s.week,s.result].every(v=>typeof v==="string")).slice(0,8));
  }catch{}},[storage]);
  const a=rows.find(r=>r.id===ids[0]),b=rows.find(r=>r.id===ids[1]);
  const kind=ids[2] as Claim;
  const {category:cat,matrix}=bundle;
  const period=(demo?"[예시] ":"")+cat.name_ko+" · "+(matrix?periodLabel(matrix.window):"");
  const hit=a&&b&&audit(a,b,kind,period);
  if(!a||!b||!hit||!matrix)return <div className="notice"><h2>공통으로 측정된 서비스가 부족합니다.</h2>
    <p>측정 목록이 바뀌었거나 시도 횟수가 부족해 이 문장을 판단할 수 없습니다.</p><a href={first?route("proof",cat.key):"/"}>최신 예문 열기</a>　<a href={route("category",cat.key)}>분야 자료 확인</a></div>;
  const {n,won,tie,lost,holds,line,reason,evidence}=hit;
  const week=matrix.window.to_week;
  const url=proofPath(cat.key,a,b,kind);
  const then=saved.find(s=>s.url===url);
  const scope=kind==="all"?"모든":kind==="most"?"과반의":"모든";
  const phrase=kind==="never"?"언급률이 낮지 않았다":"더 자주 언급됐다";
  const original=a.name+", "+scope+" AI에서 "+b.name+"보다 "+phrase;

  const report=[line,reason,"서비스별 언급 횟수 / 시도 횟수",
    ...evidence.map(({x,y})=>x.name+" · "+x.mentions+"/"+x.trials+" / "+y.mentions+"/"+y.trials),
    citation(cat.key,a,b)].join("\n");
  function change(next:string[]){
    setIds(next);setDraft(false);say("");setManual("");
    history.replaceState(null,"",route("proof",cat.key,...next));
  }
  function remember(items:Saved[]){
    try{localStorage.setItem(storage,JSON.stringify(items));save(items);say("이 브라우저에 검토 목록을 저장했습니다. 다음 측정 주에 같은 문장을 열어 변화를 확인하세요.");}
    catch{say("저장할 수 없습니다. 근거 파일을 내려받아 보관하세요.");}
  }
  function choose(r:Brand,idx:number){
    return <label>{idx?"비교 대상":"검토할 브랜드"}<select value={r.id} onChange={e=>{const next=[...ids];next[idx]=e.target.value;change(next)}}>
      {rows.map(o=><option key={o.id} value={o.id} disabled={o.id===ids[1-idx]}>{o.name}</option>)}</select></label>;
  }
  return <article className="proof">
    <div className="prooflead"><div><a href={source("c",cat.key)} target="_blank" rel="noreferrer">GenRank.com ↗　</a>{period}</div><a href="#shelf">다음 주 검토함 ({saved.length}) ↓</a></div>
    {!detail.length&&<CopyDesk rows={rows} period={period} cat={cat.key} a={a} b={b}/>}
    <div id="single" className="flex items-center justify-between flex-wrap gap-2"><h2>한 문장 검산하기</h2><a className="desklink" href="#copydesk">내 원고 검산하기 ↓</a></div>
    <div className="picks">{choose(a,0)}{choose(b,1)}
      <label>주장<select value={kind} onChange={e=>change([a.id,b.id,e.target.value])}>
        <option value="all">모든 곳에서 우세</option><option value="most">과반에서 우세</option><option value="never">한 곳도 열세 없음</option>
      </select></label></div>
    <div className="paper">
      <section aria-live="polite">
        <p className="kicker">01　/　검토용 예문</p>
        <h3>“{a.name}, <mark className={holds?"pass":""}>{scope} AI에서</mark> {b.name}보다 {phrase}”</h3>
        <p className="verdict">{holds?"공통 표본 내 성립":"수정 필요"}　·　{n}곳 중 {won}곳 우세, {tie}곳 동률, {lost}곳 열세</p>
        <p>{reason}</p>
        <div className="rewrite">
          <h4>02　/　{draft?"확정한 회의 문장":"측정 범위를 명시한 수정안"}</h4>
          <p>{line}</p>
        </div>
        <div className="proofbuttons">
          <button className="go" onClick={async()=>{
            setDraft(true);const text=report+"\n"+location.origin+url;
            try{await navigator.clipboard.writeText(text);say("수정 문장과 측정 근거, 원문 링크를 복사했습니다.");}
            catch{setManual(text);say("아래에 준비된 문장을 직접 복사하세요.");}
          }}><ClipboardCheck/>수정안 복사</button>
          <button onClick={()=>remember([{name:original,url,week,result:audit(a,b,kind)!.line},...saved.filter(s=>s.url!==url)].slice(0,8))}><BookmarkCheck/>{then?"기준 갱신":"다음 주 재검토"}</button>
          <button onClick={()=>{const link=document.createElement("a");link.href=URL.createObjectURL(new Blob(["\uFEFF"+report+"\n"+location.origin+url],{type:"text/plain;charset=utf-8"}));link.download="proof-"+week+".txt";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4500)}}><FileDown/>근거 저장</button>
        </div>
        <p role="status">{msg}</p>{manual&&<textarea rows={4} className="w-full border" aria-label="복사용 문장" readOnly value={manual} onFocus={e=>e.target.select()}/>}
      </section>
      <section className="tape">
        <h4>누적 검산표　/　{periodLabel(matrix.window)}</h4>
        <p>언급 횟수 ÷ 시도 횟수</p>
        <table><thead><tr><th>서비스</th>{[a,b].map(r=><th key={r.id}><a href={source("e",r.slug)} target="_blank" rel="noreferrer">{r.name} ↗</a></th>)}</tr></thead>
          <tbody>{evidence.map(({x,y,diff})=><tr key={x.model_id}><th>{x.name}</th>
            <td className={diff>0?"winner":""}>{x.mentions}/{x.trials}</td><td className={diff<0?"counter":""}>{y.mentions}/{y.trials}</td></tr>)}</tbody>
        </table>
        <p><a href={source("c",cat.key)} target="_blank" rel="noreferrer">출처: GenRank.com · {cat.name_ko} ↗</a></p>
        <p>두 브랜드의 유효한 시도가 있는 서비스만 셉니다. 동률은 우세에 포함하지 않습니다. 브랜드 품질이나 전체 AI를 평가하는 수치가 아닙니다.</p>
      </section>
    </div>
    {!detail.length?null:<CopyDesk rows={rows} period={period} cat={cat.key} a={a} b={b}/>}
    <section id="shelf"><h3>다음 주 검토함</h3>
      {then&&<p>{then.week} 종료 구간 · {then.result}<br/>{then.week===week?"같은 측정 주입니다.":then.result===audit(a,b,kind)!.line?"새 측정에서도 우세·동률·열세 수가 같습니다.":"지난번과 결과가 달라졌습니다. 수정안을 다시 확인하세요."}</p>}
      {!saved.length&&<p>‘다음 주 재검토’를 누르면 이 기기에 최근 8개 문장이 남습니다. 다음 측정 주에 다시 열면 이전 결과와 대조합니다.</p>}
      {saved.map(s=><p key={s.url}><a href={s.url}>{s.week} 종료 · {s.name} →</a>　<button onClick={()=>remember(saved.filter(v=>v.url!==s.url))}>목록에서 빼기</button></p>)}
    </section>
    <p><a href={route("mix",cat.key,a.id,b.id,50)}>고객의 AI 이용 비중을 바꿔 보기 →</a>　<a href={route("brand",a.id)}>{a.name} 질문별 기록 →</a></p>
  </article>;
}
