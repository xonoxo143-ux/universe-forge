/* Generic finite game compiler. The original C8 correspondence executes state transitions. */
(function(root){
"use strict";
const C=typeof module!=="undefined"?require("./machine.js"):root.Relature;
const copy=x=>JSON.parse(JSON.stringify(x));
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const str=(x,n=100)=>typeof x==="string"&&x.length<=n;
const id=x=>str(x,40)&&/^[a-z][a-z0-9_]*$/.test(x);
const arr=(x,n)=>Array.isArray(x)&&x.length<=n;
const one=(x,values)=>values.includes(x);
const uniq=xs=>new Set(xs).size===xs.length;
const pos=(x,w,h)=>Array.isArray(x)&&x.length===2&&integer(x[0],0,w-1)&&integer(x[1],0,h-1);
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function validate(raw,capabilities=[]){
 const s=copy(raw);assert(s&&s.kind==="game","Expected a game specification");
 assert(str(s.title,80)&&s.title.trim(),"Title required");
 assert(str(s.description,1200),"Description required");
 assert(integer(s.width,1,12)&&integer(s.height,1,12),"Grid must be 1–12 cells per axis");
 const p=x=>pos(x,s.width,s.height);
 assert(p(s.start),"Start outside world");
 assert(one(s.movement,["grid","graph","none"]),"Invalid movement capability");
 s.walls=s.walls||[];s.links=s.links||[];s.resources=s.resources||[];s.objects=s.objects||[];s.rules=s.rules||[];s.relation=s.relation||"";
 assert(arr(s.walls,144)&&s.walls.every(p)&&!s.walls.some(x=>same(x,s.start)),"Invalid walls or blocked start");
 assert(arr(s.links,288)&&s.links.every(x=>Array.isArray(x)&&x.length===4&&p(x.slice(0,2))&&p(x.slice(2))),"Invalid directed links");
 assert(arr(s.resources,12)&&s.resources.every(r=>r&&id(r.id)&&str(r.label,60)&&integer(r.min,-10000,10000)&&integer(r.max,r.min,10000)&&integer(r.start,r.min,r.max))&&uniq(s.resources.map(r=>r.id)),"Invalid or duplicate resource");
 assert(arr(s.objects,24)&&s.objects.every(o=>o&&id(o.id)&&str(o.label,60)&&p([o.x,o.y])&&!s.walls.some(x=>same(x,[o.x,o.y])))&&uniq(s.objects.map(o=>o.id)),"Invalid or duplicate object");
 const rs=new Set(s.resources.map(r=>r.id)),os=new Set(s.objects.map(o=>o.id));
 assert(arr(s.rules,32)&&s.rules.length>0,"Define at least one executable rule");
 for(const r of s.rules){
  assert(r&&id(r.id)&&str(r.label,60)&&one(r.trigger,["enter","action","turn"])&&str(r.object,40)&&(!r.object||os.has(r.object)),"Invalid rule identity, trigger or object");
  assert(arr(r.conditions,8)&&r.conditions.every(c=>c&&rs.has(c.var)&&one(c.op,["eq","ne","ge","le","gt","lt"])&&integer(c.value,-10000,10000)),"Invalid condition in "+r.id);
  assert(arr(r.effects,8)&&r.effects.every(e=>e&&rs.has(e.var)&&one(e.op,["add","set"])&&integer(e.value,-10000,10000)),"Invalid effect in "+r.id);
  assert(typeof r.once==="boolean"&&one(r.outcome,["none","win","lose"])&&str(r.message,200),"Invalid result in "+r.id);
 }
 assert(uniq(s.rules.map(r=>r.id)),"Duplicate rule IDs");
 if(s.relation){assert(s.movement==="graph","Acquired relation requires graph movement");const cap=capabilities.find(c=>c.id===s.relation);assert(cap&&validPlan(cap.plan),"No acquired executable relation with that ID");}
 return s
}
function validPlan(p){return Array.isArray(p)&&(p.length===1&&one(p[0],["direct","reverse"])||p.length===3&&p[0]==="compose"&&one(p[1],["direct","reverse"])&&one(p[2],["direct","reverse"]));}
function deriveLinks(links,plan){
 assert(validPlan(plan),"Unsupported relation construction");
 const direct=links.map(x=>x.slice()),reverse=links.map(x=>x.slice(2).concat(x.slice(0,2)));
 const sets={direct,reverse};let result=[];
 if(plan.length===1)result=sets[plan[0]];
 else for(const a of sets[plan[1]])for(const b of sets[plan[2]])if(same(a.slice(2),b.slice(0,2)))result.push(a.slice(0,2).concat(b.slice(2)));
 return [...new Map(result.map(x=>[JSON.stringify(x),x])).values()];
}
const compare=(a,op,b)=>({eq:a===b,ne:a!==b,ge:a>=b,le:a<=b,gt:a>b,lt:a<b})[op];
class Game{
 constructor(raw,caps=[]){
  this.spec=validate(raw,caps);this.capabilities=copy(caps.filter(c=>c.id===this.spec.relation));
  this.source=["forge","declarative-construction","C8"];
  this.u=new C.Universe();this.log=[];this.links=this.spec.links.slice();
  if(this.capabilities.length){
   const cap=this.capabilities[0],base=["graph",JSON.stringify(this.links)],op=["relation",cap.id,JSON.stringify(cap.plan)];
   const derived=deriveLinks(this.links,cap.plan);
   this.u.admit(["web",cap.source&&cap.source.title||"public reference",cap.digest||""],op);
   this.u.admit(this.source,base);
   const law=C.generate(this.u,base,op,["derived-links",JSON.stringify(derived)],this.source);
   assert(this.u.step(base,op,law),"Relation composition failed");
   this.links=[...new Map(this.links.concat(derived).map(x=>[JSON.stringify(x),x])).values()];
  }
  this.u.admit(this.source,["specification",JSON.stringify(this.spec)]);
  const old=C.V("old"),next=C.V("next"),cause=C.V("cause");
  this.transitionLaw=C.generate(this.u,["state",old],["validated-proposal",old,next,cause],["state",next],this.source);
  const state={position:this.spec.start.slice(),values:Object.fromEntries(this.spec.resources.map(r=>[r.id,r.start])),used:[],turn:0,outcome:"none"};
  const t=["state",JSON.stringify(state)];this.u.admit(this.source,t);assert(this.u.focus("world",t),"Initial focus failed");
  this.applyTriggered("enter");
  assert(this.u.verify(),"Initial replay failed");
 }
 get state(){return JSON.parse(this.u.value("world")[1])}
 record(next,reason,detail){
  const old=this.u.value("world"),proposal=["validated-proposal",old[1],JSON.stringify(next),JSON.stringify({reason,detail})];
  // Arithmetic and condition evaluation are a supplied host contract; C8 executes and retains the transformation.
  if(!this.u.has(proposal))this.u.admit(this.source,proposal);
  assert(this.u.transition("world",old,proposal,this.transitionLaw),"C8 transition rejected");
  this.log.push({turn:next.turn,reason,detail,verified:this.u.verify()});
  assert(this.log.at(-1).verified,"Replay discrepancy");
 }
 available(rule,state=this.state){
  if(state.outcome!=="none"||rule.once&&state.used.includes(rule.id))return false;
  if(rule.object){const o=this.spec.objects.find(o=>o.id===rule.object);if(!same(state.position,[o.x,o.y]))return false;}
  return rule.conditions.every(c=>compare(state.values[c.var],c.op,c.value))
 }
 applyRule(r){
  const s=this.state;if(!this.available(r,s))return false;
  for(const e of r.effects){const def=this.spec.resources.find(x=>x.id===e.var),v=e.op==="set"?e.value:s.values[e.var]+e.value;s.values[e.var]=Math.max(def.min,Math.min(def.max,v));}
  if(r.once)s.used.push(r.id);if(r.outcome!=="none")s.outcome=r.outcome;
  this.record(s,r.id,{rule:r,message:r.message});return true;
 }
 applyTriggered(trigger){for(const r of this.spec.rules.filter(r=>r.trigger===trigger))this.applyRule(r)}
 moves(){
  const s=this.state, p=s.position;if(s.outcome!=="none")return [];
  let targets=[];
  if(this.spec.movement==="grid")targets=[[p[0]-1,p[1]],[p[0]+1,p[1]],[p[0],p[1]-1],[p[0],p[1]+1]];
  if(this.spec.movement==="graph")targets=this.links.filter(l=>same(l.slice(0,2),p)).map(l=>l.slice(2));
  return targets.filter(t=>pos(t,this.spec.width,this.spec.height)&&!same(t,p)&&!this.spec.walls.some(w=>same(w,t)))
 }
 turn(){
  const s=this.state;s.turn++;assert(s.turn<=200,"Turn limit; export or reset");this.record(s,"turn",{message:"Turn "+s.turn});
 }
 move(x,y){
  assert(this.moves().some(p=>same(p,[x,y])),"No applicable movement relationship");
  this.turn();const s=this.state;s.position=[x,y];this.record(s,"move",{message:"Moved to "+x+", "+y});this.applyTriggered("enter");this.applyTriggered("turn");return this.state;
 }
 actions(){return this.spec.rules.filter(r=>r.trigger==="action"&&this.available(r))}
 act(id){const r=this.actions().find(r=>r.id===id);assert(r,"Action conditions are not satisfied");this.turn();this.applyRule(r);this.applyTriggered("turn");return this.state}
 evidence(){return {format:"universe-forge-game-1",constitution:"A17/B17/C8/123-19",specification:this.spec,acquired:this.capabilities,state:this.state,events:this.u.events,cells:this.u.history,verified:this.u.verify(),log:this.log}}
}
const api={Game,validate,deriveLinks,validPlan};
if(typeof module!=="undefined")module.exports=api;else root.ForgeGame=api;
})(globalThis);
