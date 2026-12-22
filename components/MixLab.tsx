"use client";
import {periodLabel} from "@/lib/proof";

import { useEffect, useMemo, useState } from "react";
import { CalendarPlus, Clipboard, Link2, ArrowUpRight } from "lucide-react";
import type { CategoryBundle, SplitBrandRow } from "@/types/genrank";
import { reversalTest, audienceShare, compare, pairs, percent, route, simulate, source, type Pair } from "@/lib/mix";
import { meeting } from "@/lib/meeting";

type Props = { bundle: CategoryBundle; detail: string[]; demo: boolean };
type Baseline = { week: string; diff: number; mix: number };

function Plot({pair, mix, scores}: {pair: Pair; mix: number; scores: number[]}) {
  const values = [...pair.g, ...pair.d];
  const low = Math.max(0, Math.floor(Math.min(...values) * 100 - 1));
  const high = Math.min(100, Math.ceil(Math.max(...values) * 100 + 1));
  const y = (v: number) => 96 - (v * 100 - low) * 92 / (high - low);
  return <div className="plot">
    <div><span>{high}%</span><span>{low}%</span></div>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img"
      aria-label={"국내 포털 비중을 0%에서 100%로 바꿀 때 " + [pair.a,pair.b].map((r,i) =>
        r.name + " " + percent(pair.g[i]) + " → " + percent(pair.d[i])).join(", ")}>
      {[4,27,50,73,96].map(v => <path key={v} d={"M0 " + v + "h100"} stroke="#d7dedb" vectorEffect="non-scaling-stroke"/>)}
      {pair.cross !== null && <path d={"M"+pair.cross+" 0v100"} stroke="#687971" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />}
      {["#007863","#c44520"].map((color,i) => <line key={color} x1="0" x2="100" y1={y(pair.g[i])} y2={y(pair.d[i])}
        stroke={color} strokeDasharray={i ? "9 4" : undefined} vectorEffect="non-scaling-stroke" strokeWidth="3.5"/>)}
      <path d={"M"+mix+" 0v100"} stroke="#152825" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>
    </svg>
    {scores.map((s,i) => <i key={i} className={"pin tone"+i} style={{left: mix+"%",top:y(s)+"%"}} />)}
  </div>;
}

export function MixLab({bundle, detail, demo}: Props) {
  const {category, matrix, splitAnalysis} = bundle;
  const choices = useMemo(() => pairs(splitAnalysis?.rows ?? []), [splitAnalysis]);
  const rows = splitAnalysis?.rows ?? [];
  const [aId,setA] = useState(detail[0] ?? choices[0]?.a.id);
  const [bId,setB] = useState(detail[1] ?? choices[0]?.b.id);
  const [mix,setMix] = useState(Number(detail[2] ?? 50));
  const [message, setMessage] = useState("");
  const [manual, setManual] = useState("");
  const [saved,setSaved] = useState<Baseline | null>(null);
  const key = ["mix-v1",demo,category.key,aId,bId].join(":");
  useEffect(() => {
    setSaved(null);
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? "null");
      if (typeof v?.week === "string" && Number.isFinite(v.diff) && Number.isInteger(v.mix) && v.mix >= 0 && v.mix <= 100) setSaved(v);
    } catch { /* Browser storage is optional. */ }
  }, [key]);
  const path = route("mix", category.key, aId ?? "", bId ?? "", mix);
  function change(a: string,b: string,m: number) {
    setA(a); setB(b); setMix(m); setMessage(""); setManual("");
    window.history.replaceState(null, "", route("mix", category.key, a, b, m));
  }
  const a = rows.find(r => r.id === aId), b = rows.find(r => r.id === bId);
  const pair = a && b && compare(a,b);
  if (!matrix || !pair || !a || !b) return <section className="notice" role="status">
    <h2>이 조합은 지금 비교할 수 없습니다.</h2>
    <p>두 브랜드가 모두 측정된 글로벌 AI와 국내 포털 AI가 각각 한 곳 이상 필요합니다. 측정 목록은 매주 달라집니다.</p>
    <a href={choices.length ? route("mix", category.key) : "/"}>비교 가능한 조합으로 돌아가기 →</a>
  </section>;

  const {scores, line, decisive, diff} = simulate(pair,mix);
  const week = matrix.window.to_week;
  const swing = pair.cross;
  const threshold = swing === null ? "비중을 바꿔도 우열이 뒤집히지 않습니다."
    : "약 " + swing.toFixed(1) + "%에서 동률 · 그 아래는 " + (pair.d[0]>pair.d[1]?b.name:a.name) + " 우세";
  const test = reversalTest(pair,mix);
  const fragile = test ? test.behind.name + " 언급이 최소 " + test.total +
    "건 더 있었다면 순서가 바뀝니다." : diff && Math.abs(diff)>1e-10 ?
    "뒤진 브랜드의 미언급을 모두 언급으로 바꿔도 역전할 수 없습니다." : "현재는 동률입니다.";
  const driver = decisive[0];
  const evidence = Math.abs(driver.points) < 1e-8 ? "현재 비중에서 차이를 만드는 서비스가 없습니다."
    : "격차에 가장 크게 기여한 곳은 " + driver.x.name + "입니다. " +
      (driver.points > 0 ? a.name : b.name) + "에 " + Math.abs(driver.points).toFixed(2) + "%p 유리합니다.";
  const brief = [
    (demo ? "[예시] " : "") + category.name_ko + " · " + periodLabel(matrix.window),
    "국내 포털 AI " + mix + "% / 글로벌 AI " + (100-mix) + "% 가정 · " + line,
    a.name + " " + percent(scores[0]) + " / " + b.name + " " + percent(scores[1]),
    "국내 포털 비중 기준 · " + threshold, evidence, "가상 검산 · " + fragile, "다음 회의에서 같은 비중으로 격차와 질문별 언급 내역을 다시 확인하세요.",
    "그룹 내 서비스별 동일 가중치 적용. 가상 언급률이며 공식 순위 및 실제 점유율과 다릅니다.",
    "출처: GenRank.com " + source("c",category.key),
    ...[a,b].map(r => r.name+" "+source("e",r.slug))
  ].join("\n");
  async function act(kind: "link" | "brief" | "ics") {
    const url = location.origin + path;
    const content = kind === "link" ? url : brief + "\n" + url;
    setManual("");
    if (kind !== "ics") {
      try {
        await navigator.clipboard.writeText(content);
        setMessage(kind === "link" ? "같은 조건을 최신 데이터로 여는 링크를 복사했습니다." : "회의 메모와 링크를 복사했습니다.");
      } catch { setMessage("아래 내용을 직접 복사하세요."); setManual(content); }
      return;
    }
    const file = meeting("AI 언급률 재확인 · " + a?.name + " / " + b?.name, brief,url);
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(new Blob([file],{type:"text/calendar;charset=utf-8"}));
    anchor.download = "split-radar-" + week + ".ics";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href),5000);
    try {
      const baseline = {week, mix, diff};
      localStorage.setItem(key,JSON.stringify(baseline)); setSaved(baseline);
      setMessage("이 기기에 기준값을 저장했습니다. 내려받은 일정을 열어 7일 뒤 오전 10시(한국 시간)로 등록하세요.");
    } catch { setMessage("내려받은 일정에서 기준값을 확인하세요. 브라우저 저장이 차단됐습니다."); }
  }
  function select(r: SplitBrandRow, other: SplitBrandRow, i: number) {
    return <div className={"pick tone"+i}>
      <label><b>{i ? "B" : "A"}</b>
        <select aria-label={i ? "비교 브랜드 B" : "비교 브랜드 A"} value={r.id}
          onChange={e => i ? change(aId,e.target.value,mix) : change(e.target.value,bId,mix)}>
          {rows.map(opt => <option key={opt.id} value={opt.id} disabled={!compare(opt,other)}>{opt.name}</option>)}
        </select>
      </label>
      <strong>{percent(scores[i])}</strong>
    </div>;
  }
  const delta = saved ? (simulate(pair,saved.mix).diff - saved.diff)*100 : 0;
  return <article className="lab">
    <div className="experiment">
      <section>
        <p className="eyebrow">01 / 채널 비중 실험　·　{category.name_ko}</p>
        <h2>{swing === null ? <>이용 비중을 바꿔도<br/>결과가 같을까요?</> : <>국내 포털 {Math.floor(swing)+1}%부터<br/><span className={pair.d[0]>pair.d[1]?"tone0":"tone1"}>{pair.d[0]>pair.d[1]?a.name:b.name}</span> 우세</>}</h2>
        <p className="hint">우리 고객이 쓰는 AI 비중을 바꿔 두 브랜드의 언급률을 비교하세요.</p>
        {select(a,b,0)}{select(b,a,1)}
        <div className="result" aria-live="polite"><strong>{line}</strong><p>{threshold}</p></div>
        <details className="stress">
          <summary>{fragile}</summary>
          <p>현재 비중에서 앞선 브랜드와 시도 횟수를 고정하고, 뒤진 브랜드가 빠진 응답을 언급으로 바꾸는 가정입니다. 영향이 큰 응답부터 더하며 동률은 역전으로 세지 않습니다.</p>
          {test && <><ul>{test.plan.map(step=><li key={step.name}>{step.name} · {step.mentions}/{step.trials} → {step.mentions+step.count}/{step.trials} (가정)</li>)}</ul>
          <p>바뀐 격차는 {test.newGap.toFixed(2)}%p입니다. 가능한 한 가지 조합이며, 실제 응답을 수정하지 않습니다.</p></>}
        </details>
      </section>
      <section className="chart">
        <div className="axis"><span>가중 언급률</span><span>{periodLabel(matrix.window)}</span></div>
        <Plot pair={pair} scores={scores} mix={mix}/>
        <div className="rail">
          <input aria-label="국내 포털 AI 이용 비중" aria-valuetext={mix+"퍼센트"} type="range" min="0" max="100" value={mix}
            onChange={e => change(aId,bId,Number(e.target.value))}/>
          <div className="axis"><strong>글로벌 AI {100-mix}%</strong><strong>국내 포털 AI {mix}%</strong></div>
        </div>
        <div className="steps">
          {[0,50,100].map(m => <button key={m} aria-pressed={mix===m} onClick={() => change(aId,bId,m)}>{m===0 ? "글로벌만" : m===100 ? "국내만" : "반반"}</button>)}
          {swing !== null && <button onClick={() => change(aId,bId,mix > swing ? Math.ceil(swing)-1 : Math.floor(swing)+1)}>역전 전후 보기 ⇄</button>}
        </div>
        <details className="traffic">
          <summary>우리 회사 유입 건수로 비중 계산하기</summary>
          <form onSubmit={e=>{
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const share = audienceShare(Number(data.get("global")),Number(data.get("domestic")));
            if (share === null) { setMessage("전체 유입 건수가 1 이상이어야 합니다."); return; }
            change(aId,bId,share);
            setMessage("유입 건수를 기준으로 국내 포털 비중을 " + share + "%로 반올림해 적용했습니다.");
          }}>
            <label>글로벌 AI<input name="global" type="number" min="0" max="999999999" required /></label>
            <label>국내 포털 AI<input name="domestic" type="number" min="0" max="999999999" required /></label>
            <button type="submit">적용</button>
          </form>
          <p>같은 기간의 유입 건수를 입력하세요. 원본 건수는 전송하거나 저장하지 않습니다. 주소에는 반올림한 비중만 포함됩니다.</p>
        </details>
        <p className="hint">서비스별 언급률에 가정한 비중을 적용한 값입니다. 실제 이용률이나 공식 순위를 의미하지 않습니다.</p>
      </section>
    </div>
    <section className="actions">
      <div><p className="eyebrow">02 / 이번 주 회의 메모</p><p>{evidence}</p></div>
      <div className="tools">
        <button onClick={() => act("brief")}><Clipboard/>메모 복사</button>
        <button onClick={() => act("link")}><Link2/>조건 공유</button>
        <button onClick={() => act("ics")}><CalendarPlus/>다음 주 재검토 .ics</button>
      </div>
    </section>
    <p role="status">{message}</p>
    {manual && <textarea aria-label="직접 복사" className="w-full border p-3" rows={4} readOnly value={manual} onFocus={e=>e.target.select()}/>}
    {saved && <p className="hint">{saved.week} 저장 기준 · 국내 {saved.mix}%에서 A−B 격차 {(saved.diff*100).toFixed(2)}%p
      {week === saved.week ? " · 같은 측정 주입니다." : " → 최신 자료와 비교한 변화 " + (delta>0?"+":"") + delta.toFixed(2) + "%p"}
      <button className="ml-3 underline" onClick={() => {try {localStorage.removeItem(key);} catch {} setSaved(null);setMessage("");}}>기준 삭제</button>
    </p>}
    <div className="evidence">
      <h3>어디서 차이가 났을까요?</h3>
      <div className="flex flex-wrap gap-4">
        {[a,b].map(r => <span key={r.id}><a href={route("brand",r.id)}>{r.name} 질문별 분석 →</a>　<a target="_blank" rel="noopener noreferrer" href={source("e",r.slug)}>원문 ↗</a></span>)}
      </div>
      <table><caption className="sr-only">서비스별 언급 횟수와 시도 횟수</caption>
        <thead><tr><th>서비스</th><th className="tone0">A · {a.name}</th><th className="tone1">B · {b.name}</th><th>격차 기여도</th></tr></thead>
        <tbody>{decisive.map(c => <tr key={c.x.model_id}><th>{c.x.name}</th><td>{c.x.mentions} / {c.x.trials}</td><td>{c.y.mentions} / {c.y.trials}</td>
          <td>{c.points>0?"+":""}{c.points.toFixed(2)}%p</td></tr>)}</tbody>
      </table>
      <p className="hint">언급 횟수 / 시도 횟수 · 두 브랜드 모두 측정된 서비스만 그룹 안에서 똑같이 가중합니다. 각 서비스의 A−B 언급률 차이에 해당 가중치를 곱한 값이 기여도입니다. 합계는 반올림 전 격차와 같습니다.</p>
      <details><summary>첫 조합을 고른 기준과 계산식</summary>
        <p>측정 목록에서 우세 브랜드가 바뀌는 조합을 우선하고, 국내만 이용할 때와 글로벌만 이용할 때 격차 변화가 가장 큰 조합을 보여 줍니다. 가중 언급률 = 글로벌 평균 × (1−국내 비중) + 국내 평균 × 국내 비중. 두 직선이 내부에서 교차할 때만 역전으로 봅니다. 작은 차이는 표본에 민감합니다.</p>
      </details>
      <a href={source("c",category.key)} target="_blank" rel="noopener noreferrer">출처: GenRank.com · {category.name_ko} <ArrowUpRight className="inline w-4"/></a>
    </div>
  </article>;
}
