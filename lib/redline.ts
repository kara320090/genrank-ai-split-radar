import type {Comparison} from "./language";

export type Scenario="retract"|"restore"|"either";
// Per correction: retract one A or restore one missed B. Trial counts stay fixed.
// To erase a positive cross-product margin, prefer the larger denominator per edit.
// Either side alone can erase it, so a mixed strategy cannot be cheaper.
// Disjoint service counts make the cheapest k losses a tight bound.
export function stress(hit:Comparison["hit"],requested:number,mode:Scenario="retract"){
  const costs=hit.evidence.filter(e=>e.diff>0).map(({x,y})=>{
    const restore=mode==="restore"||(mode==="either"&&x.trials>y.trials);
    const margin=BigInt(x.mentions)*BigInt(y.trials)-BigInt(y.mentions)*BigInt(x.trials);
    const unit=BigInt(restore?x.trials:y.trials);
    const cost=Number((margin+unit-1n)/unit);
    const cell=restore?y:x,other=restore?x:y;
    return {name:x.name,cost,brand:restore?hit.b.name:hit.a.name,restore,
      before:cell.mentions,after:cell.mentions+(restore?cost:-cost),trials:cell.trials,
      other:other.mentions,otherTrials:other.trials};
  }).sort((a,b)=>a.cost-b.cost);
  const max=costs.reduce((s,c)=>s+c.cost,0);
  const budget=Number.isFinite(requested)?Math.min(max,Math.max(0,Math.floor(requested))):0;
  let remaining=budget;
  const removed=costs.filter(c=>{
    if(remaining<c.cost)return false;
    remaining-=c.cost;
    return true;
  });
  const floor=costs.length-removed.length;
  const majority=Math.floor(hit.n/2)+1;
  const breaksAfter=(required:number)=>hit.won<required?0:costs.slice(0,hit.won-required+1).reduce((sum,c)=>sum+c.cost,0);
  return {budget,max,floor,removed,all:breaksAfter(hit.n),most:breaksAfter(majority),
    next:floor?budget+costs[removed.length].cost-remaining:null,
    phrase:floor===hit.n?"모든":floor>=majority?"과반의":floor?"일부":"우세 표현 보류"};
}
// A concrete witness for the threshold, including the last edit in the sequence.
export function tippingPoint(hit:Comparison["hit"],mode:Scenario){
  const full=stress(hit,Number.MAX_SAFE_INTEGER,mode);
  if(!full.max)return null;
  const count=full.all||full.most||full.max;
  const edge=stress(hit,count,mode);
  const first=full.removed[0],last=edge.removed[edge.removed.length-1];
  const left=first.restore?first.other:first.before,right=first.restore?first.before:first.other;
  const leftN=first.restore?first.otherTrials:first.trials,rightN=first.restore?first.trials:first.otherTrials;
  const previous=last.after+(last.restore?-1:1);
  const change=last.brand+" "+previous+"/"+last.trials+" → "+last.after+"/"+last.trials;
  const tied=BigInt(last.after)*BigInt(last.otherTrials)===BigInt(last.other)*BigInt(last.trials);
  const witness=count+"번째 정정 예시 · "+last.name+"에서 "+change+" ("+(tied?"동률":"역전")+")";
  return {count,first,left,right,leftN,rightN,witness,from:edge.floor+1,to:edge.floor};
}
export function resilientLine(hit:Comparison["hit"],period:string,requested:number,mode:Scenario="retract"){
  const {floor}=stress(hit,requested,mode);
  const scope=period+" 기준, 두 브랜드를 측정한 AI 서비스 "+hit.n+"곳";
  if(!floor)return scope+"에서 "+hit.a.name+" 및 "+hit.b.name+"의 언급률을 조사했다.";
  return scope+" 중 적어도 "+floor+"곳에서 "+hit.a.name+" 언급률이 "+hit.b.name+"보다 높았다.";
}
export function stressMemo(hit:Comparison["hit"],requested:number,mode:Scenario="retract"){
  const s=stress(hit,requested,mode);
  const action=mode==="retract"?hit.a.name+" 언급만 취소":mode==="restore"?hit.b.name+" 누락만 복원":hit.a.name+" 언급 취소 또는 "+hit.b.name+" 누락 복원";
  const point=tippingPoint(hit,mode);
  return ["가정 실험 · "+action+" · 최대 "+s.budget+"건 · 시도 수 고정",
    "관측 우세 "+hit.won+"곳 → 최악의 경우 "+s.floor+"곳. 신뢰구간이나 미래 예측이 아님.",
    ...(point&&s.budget>=point.count?[point.witness+" · 우세 "+point.from+"곳 → "+point.to+"곳"]:[]),
    ...s.removed.map(c=>c.name+" "+c.brand+" "+c.before+"/"+c.trials+" → "+c.after+"/"+c.trials+" (상대 "+c.other+"/"+c.otherTrials+")")].join("\n");
}
