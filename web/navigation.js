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
const api={Inspector};if(typeof module!=="undefined")module.exports=api;else root.ForgeNavigation=api;
})(globalThis);
