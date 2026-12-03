/* Portable C8 correspondence. Terms are immutable JSON strings, tagged variables, tuples. */
(function(root){
"use strict";
const clone=x=>JSON.parse(JSON.stringify(x)), key=x=>JSON.stringify(x), eq=(a,b)=>key(a)===key(b);
const V=v=>({v});
const variable=t=>t!==null&&typeof t==="object"&&!Array.isArray(t)&&Object.keys(t).length===1&&typeof t.v==="string";
const term=t=>typeof t==="string"||variable(t)||(Array.isArray(t)&&t.every(term));
const vars=t=>variable(t)?[t.v]:Array.isArray(t)?t.flatMap(vars):[];
const rule=r=>Array.isArray(r)&&r.length===4&&r[0]==="rule"&&term(r)&&vars(r[3]).every(v=>vars(r[1]).concat(vars(r[2])).includes(v));
function match(p,t,m){if(variable(p)){if(m.has(p.v))return eq(m.get(p.v),t);m.set(p.v,t);return true}
 if(Array.isArray(p))return Array.isArray(t)&&p.length===t.length&&p.every((x,i)=>match(x,t[i],m));return eq(p,t)}
const fill=(t,m)=>variable(t)?m.get(t.v):Array.isArray(t)?t.map(x=>fill(x,m)):t;
function compose(a,b,r){if(!term(a)||!term(b)||!rule(r))return null;const m=new Map();return match(r[1],a,m)&&match(r[2],b,m)?clone(fill(r[3],m)):null}
function pystr(s){const quote=s.includes("'")&&!s.includes('"')?'"':"'";return quote+Array.from(s,c=>{const n=c.codePointAt(0);if(c===quote||c==="\\")return "\\"+c;if(c==="\n")return "\\n";if(c==="\r")return "\\r";if(c==="\t")return "\\t";if(c!==" "&&/[\p{C}\p{Z}]/u.test(c))return n<256?"\\x"+n.toString(16).padStart(2,"0"):n<65536?"\\u"+n.toString(16).padStart(4,"0"):"\\U"+n.toString(16).padStart(8,"0");return c}).join("")+quote}
const repr=t=>typeof t==="string"?pystr(t):variable(t)?"V(name="+pystr(t.v)+")":"("+t.map(repr).join(", ")+(t.length===1?",":"")+")";
function order(a,b){let x=Array.from(repr(a),c=>c.codePointAt(0)),y=Array.from(repr(b),c=>c.codePointAt(0));for(let i=0;i<Math.min(x.length,y.length);i++)if(x[i]!==y[i])return x[i]-y[i];return x.length-y.length}
const set=items=>new Map(items.map(t=>[key(t),clone(t)]));
const sorted=m=>[...m.values()].sort(order);
class Universe{
 constructor(seed=[]){if(!Array.isArray(seed)||!seed.every(term))throw Error("Invalid constituent");this._seed=set(seed);this._available=set(seed);this._history=[];this._cells=new Set();this._active=new Map();this._events=[]}
 get seed(){return clone(sorted(this._seed))}
 get available(){return clone(sorted(this._available))}
 get history(){return clone(this._history)}
 get events(){return clone(this._events)}
 get active(){return clone([...this._active.values()].sort((a,b)=>order(a[0],b[0])))}
 has(t){return this._available.has(key(t))}
 admit(source,t){if(!term(source)||!term(t))return false;this._available.set(key(t),clone(t));this._events.push(clone(["admit",source,t]));return true}
 cell(a,b,r){if(![a,b,r].every(t=>term(t)&&this.has(t)))return null;let c=compose(a,b,r);return c===null?null:[a,b,r,c]}
 integrate(c){let k=key(c);if(!this._cells.has(k)){this._cells.add(k);this._history.push(clone(c))}this._available.set(key(c[3]),clone(c[3]))}
 step(a,b,r){let c=this.cell(a,b,r);if(c===null||this._cells.has(key(c)))return false;this.integrate(c);this._events.push(clone(["compose",c]));return true}
 focus(a,t){if(!term(a)||!term(t)||this._active.has(key(a))||!this.has(t))return false;this._active.set(key(a),clone([a,t]));this._events.push(clone(["focus",a,t]));return true}
 value(a){let p=this._active.get(key(a));return p?clone(p[1]):null}
 transition(a,expected,b,r){if(!term(a)||!term(expected)||!eq(this.value(a),expected))return false;let c=this.cell(expected,b,r);if(c===null)return false;this.integrate(c);this._active.set(key(a),clone([a,c[3]]));this._events.push(clone(["transition",a,c]));return true}
 observe(){return {revision:this._events.length,available:this.available,active:this.active,history:this.history}}
 measure(){let s=this.observe();this._events.push(["observe",s.revision]);return s}
 run(rounds,attempts=null){if(!Number.isSafeInteger(rounds)||rounds<0||attempts!==null&&(!Number.isSafeInteger(attempts)||attempts<0))throw Error("Invalid bound");let tried=0;for(let i=0;i<rounds;i++){let s=this.available,rs=s.filter(rule);for(let a of s)for(let b of s)for(let r of rs){if(attempts!==null&&tried>=attempts)return tried;tried++;this.step(a,b,r)}if(this._available.size===s.length)break}return tried}
 decompose(t){return this.history.filter(c=>eq(c[3],t))}
 verify(){try{const w=new Universe(this.seed);for(const e of this._events){let ok=false;switch(e[0]){case"admit":ok=w.admit(e[1],e[2]);break;case"compose":ok=w.step(...e[1].slice(0,3));break;case"focus":ok=w.focus(e[1],e[2]);break;case"transition":ok=w.transition(e[1],...e[2].slice(0,3));break;case"observe":w.measure();ok=true;break}if(!ok||!eq(w._events.at(-1),e))return false}return eq(w.observe(),this.observe())&&eq([...w._cells].sort(),[...this._cells].sort())}catch{return false}}
}
function faces(c){if(!Array.isArray(c)||c.length!==4||!term(c))throw Error("Expected cell");return c.map((_,i)=>c.map((v,j)=>[j,v]).filter(([j])=>j!==i))}
class Bubble{constructor(parent,id,selected=[]){if(!term(id)||!selected.every(t=>term(t)&&parent.has(t)))throw Error("Unavailable seed");this.identity=clone(id);this.origin=parent.events.length;this.world=new Universe(selected)}
 integrate(receiver,t,allowRule=false){if(receiver===this.world||!term(t)||!this.world.has(t)||!this.world.verify()||rule(t)&&allowRule!==true)return false;return receiver.admit(["bubble",this.identity,String(this.origin),String(this.world.events.length)],t)}}
function generate(w,a,b,c,source){let x=V("generator-left"),y=V("generator-right"),z=V("generator-output"),r=["rule",["input-patterns",x,y],["output-pattern",z],["rule",x,y,z]],l=["input-patterns",a,b],q=["output-pattern",c];for(const t of [r,l,q])if(!w.has(t))w.admit(source,t);let out=compose(l,q,r);if(!rule(out))throw Error("Invalid generated rule");if(!w.decompose(out).some(d=>eq(d,[l,q,r,out])))if(!w.step(l,q,r))throw Error("Generation failed");return out}
// Bounded C11 completion correspondence; existing C8 forward engine retained.
function completions(w,bindings={},budget=1000){
 const roles=["this","that","relature","therefore"];
 if(!Number.isSafeInteger(budget)||budget<0||Object.keys(bindings).some(k=>!roles.includes(k)||!term(bindings[k]))||("relature" in bindings&&!rule(bindings.relature)))throw Error("Invalid inquiry");
 const available=w.available, selected=k=>k in bindings?(w.has(bindings[k])?[bindings[k]]:[]):available;
 const left=selected("this"),right=selected("that"),rules=selected("relature").filter(rule);
 let attempts=0,witnesses=[];
 for(const a of left)for(const b of right)for(const r of rules){
  if(attempts>=budget)return {witnesses,attempts,complete:false};
  attempts++;const d=compose(a,b,r);
  if(d!==null&&(!("therefore" in bindings)||eq(d,bindings.therefore)))witnesses.push([a,b,r,d]);
 }
 return {witnesses,attempts,complete:true};
}
const api={V,term,rule,compose,Universe,Bubble,faces,generate,repr,eq,order,completions};
if(typeof module!=="undefined")module.exports=api;else root.Relature=api;
})(globalThis);
