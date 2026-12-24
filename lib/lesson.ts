import type {Mystery,Suspect} from "./cases";

export const topics = {
  "services-restaurant-brands":"외식",
  "animals-wildlife":"야생 동물",
  "products-food-snacks":"과자",
  "products-office":"학용품",
};

export type Team="A"|"B";
export type Slip={team:Team;ids:number[];names:Suspect[]};
export function divide(c:Mystery):[Slip,Slip]|null {
  // Each proper subset of a shortest solution leaves an extra candidate.
  // Fix the first clue on A to remove mirror-image partitions.
  const full=(1<<c.best.length)-1;
  let result:[Slip,Slip]|null=null;
  let gap=Infinity;
  for(let mask=1;mask<full;mask+=2){
    const a=c.best.filter((_,j)=>mask&(1<<j));
    const b=c.best.filter((_,j)=>!(mask&(1<<j)));
    const left=c.match(a),right=c.match(b);
    if(Math.min(left.length,right.length)<=c.truth.length)continue;
    const score=Math.abs(left.length-right.length)*10+Math.abs(a.length-b.length);
    if(score<gap){
      gap=score;
      result=[{team:"A",ids:a,names:left},{team:"B",ids:b,names:right}];
    }
  }
  return result;
}

export function checkList(picked:string[],slip:Slip) {
  const correct=new Set(slip.names.map(r=>r.id));
  const given=new Set(picked);
  const missing=slip.names.filter(r=>!given.has(r.id));
  const extra=picked.filter(id=>!correct.has(id));
  return {missing,extra,ok:!missing.length&&!extra.length};
}

export function discussion(c:Mystery){
  const [x,y]=c.truth;
  if(y)return x.name+"와 "+y.name+"의 언급 횟수가 같습니다. 답변의 어떤 부분을 더 봐야 둘을 구별할 수 있을까요?";
  const i=c.best[0];
  const other=c.match(c.best.slice(1)).find(r=>r.id!==x.id);
  return other?x.cells[i].name+"의 기록이 사라지면 "+other.name+"도 남습니다. 두 이름을 가르는 수치는 무엇인가요?":"어떤 단서로 결론을 내렸나요?";
}
