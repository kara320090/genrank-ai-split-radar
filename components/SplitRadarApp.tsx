"use client";

import {useState} from "react";
import { useRouter } from "next/navigation";
import type { PageData } from "@/lib/pages";
import { source, route } from "@/lib/mix";
import {periodLabel} from "@/lib/proof";
import {Proof} from "./Proof";
import { MixLab } from "./MixLab";
import { HeaderBar } from "@/components/HeaderBar";
import { RadarTab } from "@/components/RadarTab";
import { BrandXrayTab } from "@/components/BrandXrayTab";
import { CitationsTab } from "@/components/CitationsTab";
import { QuizTab } from "@/components/QuizTab";


export function SplitRadarApp({page}: {page:PageData}) {
  const {boot,category,brand,view,detail,q,week} = page;
  const {categories} = boot.data.categories;
  const router = useRouter();
  const [showAll,expand]=useState(false);
  const bundle = category.data;
  const key = bundle.category.key;
  const quick = (bundle.rankings?.rankings ?? bundle.matrix?.rows ?? []).slice(0,6);
  const brandId = brand?.data.entity.id ?? quick[0]?.id;
  const inspect = (id:string) => router.push(route("brand",id));
  const props = {categories,selectedKey:key,bundle,loading:false,
    onSelectCategory:(next:string)=>router.push(route(view,next))};
  const tabs = [["proof","문장 교정"],["mix","비중 실험"],["category","격차 레이더"],["brand","브랜드 X-Ray"],["sources","인용 출처"],["quiz","1위 퀴즈"]];
  return (<div className="min-h-screen">
    <HeaderBar mode={category.mode} weekStart={week ?? null} stale={Boolean(category.stale || boot.stale || brand?.stale)} />
    <main className="shell">
      <div className="toolbar">
        <nav aria-label="분석 메뉴">{tabs.slice(0,2).map(([id,label]) => id === "brand" && !brandId ? null :
          <a key={id} href={route(id,id==="brand" ? brandId! : key)}
            aria-current={id===(view==="question"?"brand":view) ? "page" : undefined}>{label}</a>)}
          <details className="extras"><summary>{["proof","mix"].includes(view)?"상세 근거":view==="question"?"질문별 기록":tabs.find(([id])=>id===view)?.[1]}</summary>
            <div>{tabs.slice(2).map(([id,label])=>id==="brand"&&!brandId?null:
              <a key={id} href={route(id,id==="brand"?brandId!:key)} aria-current={id===view?"page":undefined}>{label}</a>)}</div>
          </details></nav>
        {!brand && <label>분야
          <select onFocus={()=>expand(true)} onPointerDown={()=>expand(true)} value={key} onChange={e=>props.onSelectCategory(e.target.value)}>
            {(showAll?categories:categories.filter(c=>c.key===key)).map(c=><option key={c.key} value={c.key}>{c.name_ko}</option>)}
          </select>
        </label>}
      </div>
      {view!=="proof" && !brand && <p className="sourcebar"><a href={source("c",key)} target="_blank" rel="noopener noreferrer">GenRank.com · {bundle.category.name_ko} 원문 ↗</a>
        {bundle.matrix && view!=="sources" ? "　"+periodLabel(bundle.matrix.window):week && "　측정 주 " + week}</p>}
      {view !== "category" && !brand && bundle.warnings.length > 0 && <p role="status" className="mb-3 text-sm">{bundle.warnings.join(" ")}</p>}
      {view === "proof" && <Proof key={key+detail.join("/")} bundle={bundle} detail={detail} demo={category.mode==="demo"}/>}
      {view === "mix" && <MixLab bundle={bundle} detail={detail} demo={category.mode==="demo"}/>}
      {view === "category" && <>
        {!bundle.splitAnalysis?.rows.length && <p role="status" className="notice">모델별 측정 결과가 없습니다. 다른 분야를 선택해 주세요.</p>}
        <RadarTab {...props} error={null} onInspectBrand={inspect}/>
      </>}
      {view === "brand" && brand && <BrandXrayTab overview={brand} onSelectBrand={inspect} quickBrands={quick} models={boot.data.models.models}/>}
      {view === "question" && q && brand && <section className="evidence question">
        <a href={route("brand",brand.data.entity.id)}>← {brand.data.entity.name} 전체 기록</a>
        <h2>{q.text}</h2>
        <p>{brand.data.entity.name} · {q.from_week} ~ {q.to_week} 측정 주 · 포함률 {(q.inclusion_rate_4w*100).toFixed(1)}%</p>
        <table><thead><tr><th>AI 서비스</th><th>언급 횟수</th><th>시도 횟수</th><th>언급률</th></tr></thead>
          <tbody>{q.models.map(m=><tr key={m.model_id}>
            <th>{boot.data.models.models.find(s=>s.model_id===m.model_id)?.name ?? m.model_id}</th>
            <td>{m.mentions}</td><td>{m.trials}</td><td>{m.trials ? (100*m.mentions/m.trials).toFixed(1)+"%" : "측정 없음"}</td>
          </tr>)}</tbody></table>
        {!q.models.length && <p>서비스별 측정 결과가 없습니다.</p>}
        <a href={source("q",q.slug)} target="_blank" rel="noopener noreferrer">GenRank.com 질문 원문 ↗</a>　
        <a href={source("e",brand.data.entity.slug)} target="_blank" rel="noopener noreferrer">브랜드 원문 ↗</a>
      </section>}
      {view === "sources" && <CitationsTab {...props}/>}
      {view === "quiz" && <QuizTab {...props}/>}
    </main>
      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <strong className="text-slate-700">출처: GenRank.com (Source: GenRank.com)</strong> ·
            본 서비스는 GenRank.com API v2 원시 데이터를 기반으로 시각화하며, GenRank.com이 특정 브랜드를 보증하지 않습니다.
          </p>
          <p className="text-[11px] text-slate-400">
            AI 편향 지수 및 글로벌-국내 격차(%p)는 원시 언급률을 기반으로 산출한 파생 지표입니다.
          </p>
        </div>
      </footer>
    </div>
  );
}
