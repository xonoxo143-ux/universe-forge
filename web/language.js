(function(root){
"use strict";
const C=typeof module!=="undefined"?require("./machine.js"):root.Relature;
function parse(s){
 if(typeof s!=="string"||s.length>16000)throw Error("Source limit");
 let frames=[[]],i=0;
 function quoted(){let start=i++;while(i<s.length){let c=s[i++];if(c==="\\"){i++;continue}if(c==='"')return JSON.parse(s.slice(start,i))}throw Error("Unclosed quote")}
 while(i<s.length){
  let c=s[i];if(/\s/.test(c)){i++;continue}
  if(c==="("){if(frames.length>=65)throw Error("Scope depth limit");frames.push([]);i++;continue}
  if(c===")"){if(frames.length===1)throw Error("Unexpected closing parenthesis");let a=frames.pop();frames.at(-1).push(a);i++;continue}
  let t;if(c==='"')t=quoted();
  else if(c==="?"&&s[i+1]==='"'){i++;t=C.V(quoted())}
  else{let start=i;while(i<s.length&&!/[\s()"]/.test(s[i]))i++;if(i===start)throw Error("Invalid token");let a=s.slice(start,i);t=a[0]==="?"&&a.length>1?C.V(a.slice(1)):a}
  frames.at(-1).push(t);
 }if(frames.length!==1)throw Error("Unclosed scope");return frames[0];
}
function findMatch(p,t,env=new Map()){if(p&&typeof p==="object"&&!Array.isArray(p)){if(env.has(p.v))return C.eq(env.get(p.v),t);env.set(p.v,t);return true}return Array.isArray(p)?Array.isArray(t)&&p.length===t.length&&p.every((x,i)=>findMatch(x,t[i],env)):C.eq(p,t)}
function execute(s,record=false){
 const expressions=parse(s),w=new C.Universe(),out=[],frames=[];
 if(expressions.length>100)throw Error("Operation limit");
 for(const expr of expressions){if(!Array.isArray(expr)||!expr.length)throw Error("Explicit operation required");let [op,...a]=expr,r;
 switch(op){
 case"inquire":{
  const bindings={},roles=["this","that","relature","therefore"];let projection=null;
  for(const entry of a){
   if(!Array.isArray(entry)||entry.length!==2)throw Error("Invalid inquiry role");
   const [k,v]=entry;
   if(k==="project"){if(projection!==null||!roles.includes(v))throw Error("Invalid projection");projection=v}
   else{if(!roles.includes(k)||Object.hasOwn(bindings,k))throw Error("Invalid or repeated inquiry role");bindings[k]=v}
  }
  r=C.completions(w,bindings,1000);
  if(projection!==null)r.projection=r.witnesses.map(c=>c[roles.indexOf(projection)]);
  r.activation=false;break;
 }
 case"term":if(a.length!==1)throw Error("term arity");r=a[0];break;
 case"admit":if(a.length!==2)throw Error("admit arity");r=w.admit(...a);break;
 case"find":if(a.length!==1)throw Error("find arity");r=w.available.filter(t=>findMatch(a[0],t));break;
 case"step":if(a.length!==3)throw Error("step arity");r=w.step(...a);break;
 case"focus":if(a.length!==2)throw Error("focus arity");r=w.focus(...a);break;
 case"transition":if(a.length!==4)throw Error("transition arity");r=w.transition(...a);break;
 case"decompose":if(a.length!==1)throw Error("decompose arity");r=w.decompose(a[0]);break;
 case"observe":if(a.length)throw Error("observe arity");r=w.observe();break;
 case"measure":if(a.length)throw Error("measure arity");r=w.measure();break;
 case"verify":if(a.length)throw Error("verify arity");r=w.verify();break;
 case"run":if(a.length!==2||!a.every(x=>typeof x==="string"&&/^\d+$/.test(x))||Number(a[0])>4||Number(a[1])>1000)throw Error("run limit: 4 rounds / 1000 attempts");r=w.run(...a.map(Number));break;
 default:throw Error("Unknown operation: "+op)
 }
 if(record)frames.push({expression:expr,result:r,eventCount:w.events.length});
 out.push(r);if(r===false)throw Error("Operation did not realize a consequence: "+op);if(w.events.length>3000)throw Error("Event bound");
 }const result={output:out,verified:w.verify(),events:w.events};if(record)result.frames=frames;return result;
}
function recordedState(record,tick){
 if(!record||record.verified!==true||!Array.isArray(record.events)||record.events.length>3000||!Number.isInteger(tick)||tick<0||tick>record.events.length)throw Error("Invalid recording or occurrence");
 const w=new C.Universe();
 for(const e of record.events.slice(0,tick)){
  let ok=false;
  switch(e[0]){
   case"admit":ok=w.admit(e[1],e[2]);break;
   case"compose":ok=w.step(...e[1].slice(0,3));break;
   case"focus":ok=w.focus(e[1],e[2]);break;
   case"transition":ok=w.transition(e[1],...e[2].slice(0,3));break;
   case"observe":w.measure();ok=true;break;
  }
  if(!ok||!C.eq(w.events.at(-1),e))throw Error("Recording does not replay");
 }
 if(!w.verify())throw Error("Recording verification failed");
 return {tick,event:tick?record.events[tick-1]:null,state:w.observe(),verified:true};
}
const api={parse,execute,recordedState};if(typeof module!=="undefined")module.exports=api;else root.ForgeLanguage=api;
})(globalThis);
