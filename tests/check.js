"use strict";
const assert=require("node:assert/strict"),P=require("../web/planner"),G=require("../web/game"),F=require("../web/physics"),L=require("../web/language");
let q=P.plan(P.example);assert.deepEqual(q.missing,[]);let g=new G.Game(q.spec);assert.equal(g.state.values.crystals,0);g.move(1,0);assert.equal(g.state.values.crystals,1);g.move(1,1);assert.throws(()=>g.move(2,1));assert(g.u.verify());
let other=P.plan("title New market\nsize 1 1\nmovement none\nresource gold 5 0 20\nresource food 0 0 5\nrule buy action * if gold ge 2 -> add gold -2 and add food 1\nrule finish action * if food ge 2 -> win");
assert.deepEqual(other.missing,[]);g=new G.Game(other.spec);g.act("buy");g.act("buy");assert.equal(g.state.values.gold,1);assert.equal(g.state.values.food,2);assert.throws(()=>g.act("buy"));g.act("finish");assert.equal(g.state.outcome,"win");assert(g.evidence().verified);
assert(P.plan("make an infinite multiplayer VR game").missing.length);assert.throws(()=>new G.Game(P.empty()));
const ref={origin:{title:"Transitive relation"},body:"for all a, b and c ∈ X, if a R b and b R c, then a R c."};let p=P.relationPlan(ref,"Transitive relation");assert.deepEqual(p.plan,["compose","direct","direct"]);assert.equal(P.relationPlan(ref,"Wrong title"),null);let c={id:"web-test",source:ref.origin,plan:p.plan,digest:"fixture"};q=P.plan("title New graph\nsize 3 1\nmovement graph\nlink 0 0 1 0\nlink 1 0 2 0\nrelation Transitive relation\nobject goal 2 0\nrule finish enter goal -> win",[c]);assert.deepEqual(q.missing,[]);g=new G.Game(q.spec,[c]);assert(g.moves().some(x=>x[0]===2));g.move(2,0);assert.equal(g.state.outcome,"win");assert(g.u.verify());
assert(F.nullGeodesic(2.4).captured);assert(!F.nullGeodesic(3.5).captured);assert(Math.abs(F.radiusKm(0)-2.953)<.01);assert.equal(P.plan(P.physicsExample).missing.length,0);
assert(L.execute("(admit source A) (admit source B) (admit source (rule A B C)) (step A B (rule A B C)) (find C) (verify)").verified);
assert.throws(()=>L.execute("(shell echo)"));assert.throws(()=>L.parse("("));
console.log("PASS: two independently specified games, conditional actions, invalid movement, web relation fixture and graph composition, black-hole integration, symbolic execution, replay, rejection.");

// Private-derived, explicitly public synthetic reference data.
const fs=require("node:fs"),path=require("node:path"),C=require("../web/machine");
const lib=path.join(__dirname,"../web/library");
const receipt=JSON.parse(fs.readFileSync(path.join(lib,"completion.json"),"utf8"));
assert.equal(receipt.format,"forge-public-completion-v1");
const scope=new C.Universe(receipt.seed),before=scope.observe();
for(const row of receipt.cases){
 const actual=C.completions(scope,Object.fromEntries(row.bindings),row.budget);
 assert.deepEqual(actual,{witnesses:row.witnesses,attempts:row.attempts,complete:row.complete});
 assert.deepEqual(scope.observe(),before);
}
assert(scope.verify());
const example=L.execute(fs.readFileSync(path.join(lib,"path.rel"),"utf8"));
assert.deepEqual(example.output[3].projection,[["path","middle","destination"]]);
assert.equal(example.output[3].activation,false);assert(example.verified);
console.log("PASS: "+receipt.cases.length+" C11 completion comparisons and recruited text-only example");

// Synthetic contextual correspondence, never an external command.
const context=L.execute(fs.readFileSync(path.join(lib,"context.rel"),"utf8"));
assert.deepEqual(context.output[5].projection,[["resolved","light","physics","noun","illumination"]]);
assert.equal(context.output[5].activation,false);assert.equal(context.output[6],true);
assert.equal(context.output[7].length,1);assert(context.verified);
const src=fs.readFileSync(path.join(lib,"context.rel"),"utf8");
assert.throws(()=>L.execute(src.replace("(step (query light physics noun) (binding light physics noun illumination)","(step (query light physics noun) (binding light weight adjective low-weight)")));
console.log("PASS: contextual interpretation, nonactivating inquiry, explicit composition, producing cell and wrong-context rejection");

const geo=require("../web/geometry");
const contract=JSON.parse(fs.readFileSync(path.join(lib,"geometry.json"),"utf8"));
const m=geo.model(contract,0),close=(a,b)=>assert(Math.abs(a-b)<1e-10);
close(m.areas.space,3*Math.sqrt(3)/4);close(m.areas.time,Math.PI);close(m.areas.boundary,4);
assert(m.areas.circleMinusTriangle>0&&m.areas.squareMinusCircle>0);
assert.deepEqual(m.gaps,{circleMinusTriangle:3,squareMinusCircle:4});
for(const [x,y] of m.vertices){close(Math.hypot(x,y),1);assert(Math.abs(x)<=1&&Math.abs(y)<=1)}
for(let t=0;t<=36;t++){const q=geo.model(contract,t);assert.equal(q.cycle*12+q.phase,t);close(Math.hypot(...q.marker),1)}
assert.deepEqual(m.marker,geo.model(contract,12).marker);assert.notEqual(m.tick,geo.model(contract,12).tick);
assert.throws(()=>geo.model(contract,37));assert.throws(()=>geo.model(contract,0.5));
assert.throws(()=>geo.model({...contract,definitions:{...contract.definitions,radius:2}},0));
console.log("PASS: nested geometry, nonzero gaps, recurrence and distinct occurrences, invalid scope rejected");

const nav=require("../web/navigation");
const navSpec=JSON.parse(fs.readFileSync(path.join(lib,"navigation.json"),"utf8"));
const inspect=new nav.Inspector(navSpec);
assert.equal(inspect.focus,"stage");
assert.throws(()=>inspect.navigate("black-hole","down"));
for(const [id,d] of [["physics","down"],["black-hole","down"],["light","across"],["light-word","representation"],["letters-light","down"],["light-word","up"],["light","representation"],["physics","up"],["stage","up"]])inspect.navigate(id,d);
assert.equal(inspect.focus,"stage");assert.equal(inspect.moves,9);assert(inspect.w.verify());
for(const [a,b,d] of navSpec.edges){
 const q=new nav.Inspector({...navSpec,root:a});assert(q.options().some(o=>o.id===b&&o.direction===d));q.navigate(b,d);assert.equal(q.focus,b);assert(q.w.verify());
}
assert.throws(()=>new nav.Inspector({...navSpec,rules:[]}));
assert.throws(()=>new nav.Inspector({...navSpec,nodes:[...navSpec.nodes,{id:"bad",label:"Bad",description:"Bad",actions:["shell"]}]}));
console.log("PASS: "+navSpec.nodes.length+" public nodes, "+navSpec.edges.length+" navigation relationships, replay and invalid action rejection");

// Record real interpreter events; reconstruct every prefix and compare with
// separate explicit execution of the same input expressions.
const recording=L.execute(fs.readFileSync(path.join(lib,"context.rel"),"utf8"),true);
assert(recording.verified);assert.equal(recording.frames.length,9);
assert.equal(recording.frames[4].eventCount,recording.frames[5].eventCount);
assert.equal(recording.frames[6].eventCount,recording.frames[5].eventCount+1);
const snapshot=JSON.stringify(recording);
for(let k=0;k<=recording.events.length;k++){
 const r=L.recordedState(recording,k);assert(r.verified);assert.equal(r.state.revision,k);
 assert.equal(r.state.history.length,k<6?0:1);
}
assert.deepEqual(L.recordedState(recording,6).state.history[0][3],["resolved","light","physics","noun","illumination"]);
assert.equal(JSON.stringify(recording),snapshot);
const damaged=JSON.parse(snapshot);damaged.events[5][1][3]=["resolved","wrong"];
assert.throws(()=>L.recordedState(damaged,6));
assert.throws(()=>L.recordedState(recording,recording.events.length+1));
const recurrent=L.execute("(admit example A) (admit example B) (admit example (rule A B B)) (focus view A) (transition view A B (rule A B B)) (measure) (verify)",true);
for(let k=0;k<=recurrent.events.length;k++)assert(L.recordedState(recurrent,k).verified);
assert.deepEqual(L.recordedState(recurrent,recurrent.events.length).state.active,[["view","B"]]);
console.log("PASS: actual recorded event prefixes, nonactivating inquiry, producing cell, state transition, measure, tamper rejection and immutable playback");

// Input interpretation must not select or mutate a world merely on hover,
// keyboard preview or camera movement. Select only a declared current relation.
const controlSpec=JSON.parse(fs.readFileSync(path.join(lib,"controls.json"),"utf8"));
const inputInspector=new nav.Inspector(navSpec),controls=new nav.Controls(controlSpec,inputInspector);
const initial=JSON.stringify(inputInspector.w.observe());
const candidate=controls.key("PageDown").candidate;
assert(candidate&&candidate.direction==="down");
assert.equal(controls.hover(inputInspector.options()[1]).id,inputInspector.options()[1].id);
assert.equal(controls.key("ArrowRight").candidate.direction,"down");
assert.equal(controls.key("Enter").type,"select");
assert.equal(controls.key("PageUp").candidate,null);
assert.equal(controls.key("Enter").candidate,null);
assert.equal(JSON.stringify(inputInspector.w.observe()),initial);
controls.key("PageDown");const chosen=controls.key("Enter").candidate;
inputInspector.navigate(chosen.id,chosen.direction);assert.equal(inputInspector.focus,chosen.id);assert(inputInspector.w.verify());
controls.clear();const parent=controls.key("PageUp");assert.equal(parent.type,"select");assert.equal(parent.candidate.id,"stage");
const peer=controls.key("ArrowDown").candidate;assert(peer&&peer.direction==="across");
assert.equal(controls.current(chosen),null);
controls.clear();assert.equal(controls.key("Enter").candidate,null);
assert.equal(controls.key("x"),null);
assert.throws(()=>new nav.Controls({...controlSpec,bindings:[...controlSpec.bindings,["x","shell"]]},inputInspector));
for(const n of navSpec.nodes){
 const q=new nav.Inspector({...navSpec,root:n.id}),c=new nav.Controls(controlSpec,q),before=JSON.stringify(q.w.observe());
 for(const [key,d] of [["PageUp","up"],["PageDown","down"]]){
  const r=c.key(key),opts=q.options().filter(o=>o.direction===d);
  assert.equal(r.type,opts.length===1?"select":"preview");
  if(r.candidate)assert.equal(r.candidate.direction,d);
 }
 for(const key of ["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Enter","Escape"])c.key(key);
 assert.equal(JSON.stringify(q.w.observe()),before);
}
console.log("PASS: all 26 contexts distinguish abstraction levels, peer navigation, explicit selection and absent relations");
