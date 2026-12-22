import {source} from "./mix";
import {stressMemo} from "./redline";
import type {Review} from "./manuscript";

const esc=(text:string)=>text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
 .replaceAll('"',"&quot;").replaceAll("'","&#39;");

// No scripts, external resources, draft text or rejected claims in the clean file.
export function dispatch(review:Review,period:string,cat:string){
  if(review.pending||!review.output.trim()||!(review.notes.length||review.warnings.length))return null;
  const {notes,output,warnings}=review;
  const cite=(kind:"c"|"e",key:string,name:string)=>'<a rel="noreferrer" href="'+esc(source(kind,key))+'">'+esc(name)+'</a>';
  const parts=notes.map(({hit,budget,mode,held},i)=>{
    const {a,b}=hit;
    return '<section><h3>'+(i+1)+'. '+cite("e",a.slug,a.name)+' / '+cite("e",b.slug,b.name)+'</h3>'+
      '<p>언급 횟수 / 시도 횟수 · 공통 '+hit.n+'곳 중 '+hit.won+'곳 우세, '+hit.tie+'곳 동률, '+hit.lost+'곳 열세</p>'+
      '<table><thead><tr><th>서비스</th><th>'+esc(a.name)+'</th><th>'+esc(b.name)+'</th></tr></thead><tbody>'+
      hit.evidence.map(({x,y})=>'<tr><td>'+esc(x.name)+'</td><td>'+x.mentions+'/'+x.trials+'</td><td>'+y.mentions+'/'+y.trials+'</td></tr>').join("")+
      '</tbody></table>'+(!held&&budget!==undefined?'<pre>'+esc(stressMemo(hit,budget,mode))+'</pre>':'')+'</section>';
  });
  return ['<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;;style-src &#39;unsafe-inline&#39;"><title>교정본 · 측정 근거</title>',
    '<style>body{max-width:720px;margin:4vw auto;padding:20px;color:#163d34;font:16px/1.65 system-ui;overflow-wrap:anywhere}pre{font:inherit;white-space:pre-wrap}a{color:inherit}section{break-inside:avoid;margin:26px 0}table{width:100%;text-align:left;border-collapse:collapse}th,td{border-bottom:1px solid #bbb;padding:4px}h2{border-top:3px double;padding-top:15px}small{color:#5c645d}</style>',
    '<body><small>보도자료 교정실　/　'+esc(period)+'</small><h1>교정본</h1><pre>'+esc(output)+'</pre>',
    '<h2>근거 부록</h2>'+cite("c",cat,"GenRank.com 분야 원문")+' · '+esc(period),
    '<p>언급률 자료입니다. 추천 순위, 통계적 유의성 또는 원고 전체의 사실성을 보증하지 않습니다. 링크의 측정값은 갱신될 수 있습니다.</p>',
    ...parts,
    ...warnings.filter(w=>w.decision.mode==="source").map(w=>'<section><b>담당자 제공 근거 · 별도 검증 필요</b><p>'+esc(w.original)+'</p><pre>'+esc(w.decision.reference??"")+'</pre></section>'),
    '</body></html>'].join("\n");
}
