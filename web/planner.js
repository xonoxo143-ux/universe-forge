(function(root){
"use strict";
const caps=[
{id:"state",title:"State",use:"Named integer resources, bounded values and identity."},
{id:"space",title:"Spatial construction",use:"Grid dimensions, positions, walls and directed connections."},
{id:"movement",title:"Movement",use:"Adjacent or directed graph transitions."},
{id:"rules",title:"Rule composition",use:"Enter, action, turn triggers; conditions; add or set effects; outcomes."},
{id:"history",title:"Derivation and replay",use:"Executable C8 compositions, history and verification."},
{id:"physics",title:"Schwarzschild physics",use:"Numerical null rays, impact parameters, mass and observer markers."},
{id:"web",title:"Web acquisition",use:"Public Wikipedia definitions, source attribution and bounded extraction."},
{id:"relation",title:"Acquired relations",use:"Convert supported quantified binary definitions into direct, reverse or composed graph edges."},
{id:"language",title:"Symbolic language",use:"Admit, find, step, focus, transition, decompose, run and verify."}
];
const example="title Crystal expedition\nsize 6 5\nstart 0 0\nmovement grid\nresource crystals 0 0 4\nresource energy 14 0 14\nobject crystal_a 1 0\nobject crystal_b 3 2\nobject exit 5 4\nwall 2 1\nwall 2 2\nrule gather_a enter crystal_a once -> add crystals 1\nrule gather_b enter crystal_b once -> add crystals 1\nrule fatigue turn * -> add energy -1\nrule victory enter exit if crystals ge 2 -> win\nrule exhausted turn * if energy eq 0 -> lose";
const physicsExample="black hole\nmass 6\nray 2.4\nray 2.58\nray 2.62\nray 3.1\nray 5";
const words=s=>String(s).toLowerCase().match(/[a-z0-9_-]+/g)||[];
const search=q=>{let w=words(q);return caps.slice().sort((a,b)=>score(b)-score(a));function score(c){return w.filter(x=>(c.title+" "+c.use).toLowerCase().includes(x)).length}};
const fmt=s=>s.replace(/_/g," ").replace(/^./,x=>x.toUpperCase());
const num=s=>{if(!/^-?\d+$/.test(s))throw Error("Expected integer: "+s);return Number(s)};
function empty(title="New world"){return {kind:"game",title:title.slice(0,80),description:"A world composed from declared rules.",width:5,height:5,start:[0,0],movement:"grid",walls:[],links:[],resources:[],objects:[],rules:[],relation:""}}
function plan(intent,acquired=[]){
 if(typeof intent!=="string"||!intent.trim()||intent.length>12000)throw Error("Supply an intention of 1–12000 characters.");
 let lines=intent.trim().split(/\n|;/).map(x=>x.trim()).filter(Boolean);
 let spec=empty(),missing=[],used=new Set(["state","history","rules"]),physics=false;
 if(/^black hole\b/i.test(lines[0])){physics=true;spec={kind:"physics",title:"Schwarzschild laboratory",mass:6,rays:[]};used=new Set(["physics"]);lines[0]=lines[0].replace(/^black hole\s*/i,"");}
 for(let line of lines){if(!line)continue;const x=line.split(/\s+/),op=x.shift().toLowerCase();
 try{
 if(physics){
  if(op==="mass"&&x.length===1)spec.mass=Number(x[0]);
  else if(op==="ray"&&x.length===1)spec.rays.push(Number(x[0]));
  else if(op==="title"&&x.length)spec.title=x.join(" ");
  else missing.push(line);
  continue;
 }
 switch(op){
 case"title":if(!x.length)throw Error("title");spec.title=x.join(" ");break;
 case"description":spec.description=x.join(" ");break;
 case"size":if(x.length!==2)throw Error("size");[spec.width,spec.height]=x.map(num);used.add("space");break;
 case"start":if(x.length!==2)throw Error("start");spec.start=x.map(num);used.add("space");break;
 case"movement":if(x.length!==1)throw Error("movement");spec.movement=x[0];used.add("movement");break;
 case"wall":if(x.length!==2)throw Error("wall");spec.walls.push(x.map(num));used.add("space");break;
 case"link":if(x.length!==4)throw Error("link");spec.links.push(x.map(num));used.add("movement");break;
 case"resource":if(x.length!==4)throw Error("resource");spec.resources.push({id:x[0],label:fmt(x[0]),start:num(x[1]),min:num(x[2]),max:num(x[3])});break;
 case"object":if(x.length!==3)throw Error("object");spec.objects.push({id:x[0],label:fmt(x[0]),x:num(x[1]),y:num(x[2])});used.add("space");break;
 case"relation":{
  let topic=x.join(" ").toLowerCase(),cap=acquired.find(c=>c.id===topic||c.source.title.toLowerCase()===topic);
  if(!cap){missing.push("Unacquired relation: "+topic);break;}spec.relation=cap.id;spec.movement="graph";used.add("relation");used.add("web");break;
 }
 case"rule":{
  const sep=x.indexOf("->");if(sep<3)throw Error("rule requires ->");
  const r={id:x[0],label:fmt(x[0]),trigger:x[1],object:x[2]==="*"?"":x[2],conditions:[],effects:[],once:false,outcome:"none",message:fmt(x[0])};
  let before=x.slice(3,sep);if(before[0]==="once"){r.once=true;before.shift()}
  if(before.length){if(before.shift()!=="if")throw Error("condition requires if");
   while(before.length){if(before.length<3)throw Error("condition incomplete");let [v,o,n]=before.splice(0,3);r.conditions.push({var:v,op:o,value:num(n)});if(before.length&&before.shift()!=="and")throw Error("conditions require and")}
  }
  let after=x.slice(sep+1);if(!after.length)throw Error("effect required");
  while(after.length){let effect=after.shift();if(effect==="win"||effect==="lose"){if(r.outcome!=="none")throw Error("Multiple outcomes");r.outcome=effect}
   else{if(!["add","set"].includes(effect)||after.length<2)throw Error("Unknown effect");r.effects.push({var:after.shift(),op:effect,value:num(after.shift())})}
   if(after.length&&after.shift()!=="and")throw Error("effects require and");
  }spec.rules.push(r);break;
 }
 default:missing.push(line);
 }
 }catch(e){missing.push(line+" ("+e.message+")")}
 }
 if(physics&&!spec.rays.length)spec.rays=[2.4,2.58,2.62,3.1,4,6];
 if(!physics&&!spec.rules.length)missing.push("No executable rules were specified.");
 return {spec,missing,needs:caps.filter(c=>used.has(c.id)),status:missing.length?"partial / unresolved":"candidate"};
}
// Port of the existing narrow relation extractor; retain exact matching source and evidence.
function relationPlan(ref,topic){
 if(ref.origin.title.toLowerCase()!==topic.toLowerCase())return null;
 let lead=ref.body.split(/\n==/)[0],d=ref.body.match(/^== Definition ==\s*\n([\s\S]*?)(?=\n==|$)/m);if(d)lead+="\n"+d[1];
 const candidates=new Map();
 const atom=s=>{const m=s.trim().match(/^([a-z])\s*([A-Z])\s*([a-z])$/);if(!m)throw Error("atom");return m.slice(1)};
 const orient=(a,s,e)=>a[0]===s&&a[2]===e?"direct":a[0]===e&&a[2]===s?"reverse":null;
 for(const line of lead.split("\n")){
  try{
   const m=line.trim().match(/^for all ([a-z](?:\s*,\s*[a-z]|\s+and\s+[a-z])*)\s*(?:∈|in)\s*[A-Z],\s*(.+?)[.,;]?\s*$/);if(!m)continue;
   const vars=new Set(m[1].replace(/and/g,"").match(/[a-z]/g)),txt=m[2],pairs=[];
   if(txt.startsWith("if ")&&txt.includes(", then ")){const [body,head]=txt.slice(3).split(", then ");pairs.push([body.split(" and ").map(atom),atom(head)])}
   else if(txt.includes(" if and only if ")){const [a,b]=txt.split(" if and only if ").map(atom);pairs.push([[a],b],[[b],a])}
   for(const [body,head] of pairs){
    const all=[...body,head],bound=new Set(body.flatMap(a=>[a[0],a[2]])),actual=new Set(all.flatMap(a=>[a[0],a[2]]));
    if(body.length<1||body.length>2||new Set(all.map(a=>a[1])).size!==1||actual.size!==vars.size||[...actual].some(v=>!vars.has(v))||head[0]===head[2]||!bound.has(head[0])||!bound.has(head[2]))continue;
    const [a,,b]=head;let p=null;
    if(body.length===1){const dir=orient(body[0],a,b);if(dir)p=[dir]}
    else{const mid=[...bound].filter(v=>v!==a&&v!==b);if(mid.length===1)for(const [x,y] of [body,[body[1],body[0]]]){const l=orient(x,a,mid[0]),r=orient(y,mid[0],b);if(l&&r){p=["compose",l,r];break}}}
    if(p){const k=JSON.stringify(p),r=candidates.get(k)||{plan:p,evidence:[]};r.evidence.push(line);candidates.set(k,r)}
   }
  }catch{}
 }
 return candidates.size===1?[...candidates.values()][0]:null;
}
async function research(topic){
 if(typeof topic!=="string"||!/^[-\w][\w ,.'():-]{0,119}$/.test(topic.trim()))throw Error("Enter a short public research topic.");
 const params=new URLSearchParams({action:"query",generator:"search",gsrsearch:topic,gsrlimit:"1",gsrnamespace:"0",prop:"extracts|revisions|info",explaintext:"1",rvprop:"ids",inprop:"url",format:"json",formatversion:"2",origin:"*"});
 const res=await fetch("https://en.wikipedia.org/w/api.php?"+params,{credentials:"omit",redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error("Public provider returned HTTP "+res.status);
 const text=await res.text();if(text.length>1800000)throw Error("Reference exceeded size bound");
 const data=JSON.parse(text);if(data.error)throw Error("Public provider returned an error");
 const pages=data.query?.pages||[],out=[];
 for(const p of pages){if(!p.extract)continue;
  const body=p.extract,hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(body))),v=>v.toString(16).padStart(2,"0")).join("");
  const origin={title:p.title,pageid:p.pageid,revision:p.revisions?.[0]?.revid,url:p.fullurl,license:"CC BY-SA; see source page"};
  const candidate=relationPlan({origin,body},topic);
  out.push({origin,excerpt:body.slice(0,2400),digest:hash,capability:candidate?{id:"web-"+hash.slice(0,12),plan:candidate.plan,evidence:candidate.evidence,source:origin,digest:hash}:null});
 }return out;
}
const api={caps,search,example,physicsExample,empty,plan,relationPlan,research};
if(typeof module!=="undefined")module.exports=api;else root.ForgePlanner=api;
})(globalThis);
