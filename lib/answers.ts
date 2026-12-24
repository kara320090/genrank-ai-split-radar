import type {Mystery,Suspect} from "./cases";
import type {Slip,Team} from "./lesson";

// Compact transfer, not authentication. The checksum only catches typing mistakes.
function tag(text:string){
 let n=17;
 for(const char of text)n=(n*31+char.charCodeAt(0))%46649;
 return n.toString(36).toUpperCase().padStart(3,"0");
}
export function answerCode(stamp:string,c:Mystery,side:Team,picked:string[]){
 const bits=c.pool.reduce((mask,r,i)=>picked.includes(r.id)?mask|(1n<<BigInt(i)):mask,0n);
 const data=bits.toString(36).toUpperCase().padStart(3,"0");
 const key=JSON.stringify([stamp,c.pool.map(r=>r.id),c.target.id,c.best,side,data]);
 return side+"-"+data+"-"+tag(key);
}
export function readCode(stamp:string,c:Mystery,side:Team,raw:string){
 const code=raw.toUpperCase().replace(/[\s-]/g,"");
 if(!/^[AB][A-Z0-9]{6,19}$/.test(code)||code[0]!==side)return null;
 let mask=0n;
 for(const digit of code.slice(1,-3))mask=mask*36n+BigInt(parseInt(digit,36));
 const rows=c.pool.filter((_,i)=>mask&(1n<<BigInt(i)));
 return answerCode(stamp,c,side,rows.map(r=>r.id)).replace(/-/g,"")===code?rows:null;
}
export function compareTeams(a:Suspect[],b:Suspect[],slips:[Slip,Slip]){
 const difference=(x:Suspect[],y:Suspect[])=>x.filter(r=>!y.some(t=>t.id===r.id));
 const common=a.filter(r=>b.some(t=>t.id===r.id));
 const feedback=slips.map(({team,names},i)=>{
  const list=i?b:a;
  return {team,missing:difference(names,list),extra:difference(list,names)};
 });
 return {onlyA:difference(a,b),onlyB:difference(b,a),common,feedback,
   clean:feedback.every(f=>!f.extra.length&&!f.missing.length)};
}
