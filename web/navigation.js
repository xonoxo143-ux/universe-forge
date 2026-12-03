(function(root){
"use strict";
const C=typeof module!=="undefined"?require("./machine.js"):root.Relature;
const F=["focus","forge","inspect"],W=["warranted-relation","forge","inspect"];
const dirs=["down","up","across","representation"],actions=["geometry","physics","language","inquiry","game"];
class Inspector{
 constructor(spec){
  if(spec?.format!=="forge-constitution-navigation-v1"||!Array.isArray(spec.nodes)||spec.nodes.length>64||!Array.isArray(spec.edges)||spec.edges.length>512)throw Error("Unsupported navigation contract");
  const [s,n,p,q,d]=["scope","need","point","next","direction"].map(C.V);
  const expected=[["rule",["focus",s,n,p],["warranted-relation",s,n,p,q,d],["candidate-direction",s,n,p,q,d]],["rule",["focus",s,n,p],["candidate-direction",s,n,p,q,d],["focus",s,n,q]]];
  if(!C.eq(spec.rules,expected))throw Error("Unexpected navigation rule");
  this.nodes=new Map();
  for(const x of spec.nodes){
   if(typeof x.id!=="string"||!/^[a-z][a-z-]{0,63}$/.test(x.id)||this.nodes.has(x.id)||typeof x.label!=="string"||typeof x.description!=="string"||!Array.isArray(x.actions)||!x.actions.every(a=>actions.includes(a)))throw Error("Invalid public node");
   this.nodes.set(x.id,JSON.parse(JSON.stringify(x)));
  }
  if(!this.nodes.has(spec.root))throw Error("Missing root");
  this.edges=spec.edges.map(e=>{
   if(!Array.isArray(e)||e.length!==4||!this.nodes.has(e[0])||!this.nodes.has(e[1])||e[0]===e[1]||!dirs.includes(e[2])||typeof e[3]!=="string")throw Error("Invalid public relationship");
   return e.slice();
  });
  this.rules=JSON.parse(JSON.stringify(spec.rules));this.root=spec.root;this.reset();
 }
 reset(){this.w=new C.Universe([...this.rules,[...F,this.root],...this.edges.map(([a,b,d])=>[...W,a,b,d])]);if(!this.w.focus("view",[...F,this.root]))throw Error("No starting focus");this.moves=0}
 get focus(){return this.w.value("view")[3]}
 get node(){return this.nodes.get(this.focus)}
 options(){const f=this.w.value("view");return this.edges.filter(e=>e[0]===this.focus).filter(([a,b,d])=>this.w.cell(f,[...W,a,b,d],this.rules[0])!==null).map(([a,b,d,k])=>({id:b,direction:d,relation:k,label:this.nodes.get(b).label}))}
 navigate(id,direction){
  if(this.moves>=128)throw Error("Navigation history bound; reset view to continue");
  if(!this.options().some(o=>o.id===id&&o.direction===direction))throw Error("Relationship unavailable");
  const f=this.w.value("view"),w=[...W,this.focus,id,direction],c=this.w.cell(f,w,this.rules[0]);
  if(!c)throw Error("Unresolved relationship");
  if(!this.w.has(c[3])&&!this.w.step(f,w,this.rules[0]))throw Error("Candidate unavailable");
  if(!this.w.transition("view",f,c[3],this.rules[1]))throw Error("Stale navigation");
  this.moves++;return this.node;
 }
}
// Device input is translated to a scoped operation; it is not a world rule.
class Controls{
 constructor(spec,inspector){
  if(spec?.format!=="forge-inspector-controls-v1"||!Array.isArray(spec.bindings))throw Error("Invalid control contract");
  this.keys=new Map();
  const allowed={ArrowUp:["preview","grid","up"],ArrowDown:["preview","grid","down"],ArrowLeft:["preview","grid","left"],ArrowRight:["preview","grid","right"],PageUp:["level","up"],PageDown:["level","down"],Enter:["select","preview"],Escape:["clear","preview"]};
  for(const [key,...op] of spec.bindings){if(!Object.hasOwn(allowed,key)||!C.eq(op,allowed[key])||this.keys.has(key))throw Error("Unsupported input binding");this.keys.set(key,op)}
  if(this.keys.size!==Object.keys(allowed).length)throw Error("Incomplete controls");
  this.inspector=inspector;this.clear();
 }
 current(candidate){return candidate?this.inspector.options().find(o=>o.id===candidate.id&&o.direction===candidate.direction)||null:null}
 hover(candidate){this.hovered=this.current(candidate);return this.hovered}
 clear(){this.keyboard=null;this.hovered=null;this.level=null}
 key(key){
  const op=this.keys.get(key);if(!op)return null;
  if(op[0]==="clear"){this.keyboard=null;this.level=null;return {type:"preview",candidate:null}}
  if(op[0]==="select")return {type:"select",candidate:this.current(this.keyboard)};
  if(op[0]==="level"){
   const options=this.inspector.options().filter(o=>o.direction===op[1]);
   this.level=options.length>1?op[1]:null;
   if(options.length===1){this.keyboard=null;return {type:"select",candidate:options[0]}}
   this.keyboard=options[0]||null;
   return {type:"preview",candidate:this.keyboard,direction:op[1]};
  }
  const options=this.inspector.options().filter(o=>o.direction===(this.level||"across"));
  if(!options.length){this.keyboard=null;return {type:"preview",candidate:null,direction:this.level||"across"}}
  const i=options.findIndex(o=>this.keyboard&&o.id===this.keyboard.id&&o.direction===this.keyboard.direction);
  const step={up:-2,down:2,left:-1,right:1}[op[2]];
  this.keyboard=options[i<0?(step<0?options.length-1:0):Math.max(0,Math.min(options.length-1,i+step))];
  return {type:"preview",candidate:this.keyboard};
 }
}
const api={Inspector,Controls};if(typeof module!=="undefined")module.exports=api;else root.ForgeNavigation=api;
})(globalThis);
