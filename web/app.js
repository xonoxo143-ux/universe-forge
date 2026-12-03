"use strict";
const $=id=>document.getElementById(id), P=ForgePlanner, G=ForgeGame, F=ForgePhysics, L=ForgeLanguage;
let acquired=[], game=null, physics=null, observers=[], placing=false, current=null;
function text(id,value){$(id).textContent=value}
function el(tag,content,cls){let n=document.createElement(tag);if(content!==undefined)n.textContent=content;if(cls)n.className=cls;return n}
function tab(id){for(const s of document.querySelectorAll(".tab"))s.hidden=s.id!==id;for(const b of document.querySelectorAll("[data-tab]"))b.classList.toggle("active",b.dataset.tab===id)}
for(const b of document.querySelectorAll("[data-tab]"))b.onclick=()=>tab(b.dataset.tab);
function notice(id,error){text(id,error instanceof Error?error.message:String(error))}
function renderRefs(id,results){const box=$(id);box.replaceChildren();if(!results.length){box.append(el("p","No matching public reference was returned.","muted"));return}
 for(const r of results){let card=el("div",undefined,"item");card.append(el("strong",r.origin.title),el("small","Revision "+(r.origin.revision??"unknown")+" · "+r.origin.license),el("p",r.excerpt));
  try{const u=new URL(r.origin.url);if(u.protocol==="https:"&&u.hostname==="en.wikipedia.org"){const a=el("a","Read original source");a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";card.append(a)}}catch{}
  if(r.capability){card.append(el("p","Executable candidate: "+r.capability.plan.join(" → ")),el("small","Evidence: "+r.capability.evidence.join(" | ")));const b=el("button","Recruit this relation");b.onclick=()=>{remember(r.capability);b.textContent="Recruited";b.disabled=true};card.append(b)}
  else card.append(el("p","Reference only; no supported executable relation extracted.","muted"));
  box.append(card)
 }
}
function remember(c){if(!acquired.some(a=>a.id===c.id))acquired.push(c)}
function renderLibrary(q=""){const box=$("libResults");box.replaceChildren();for(const c of P.search(q)){const d=el("div",undefined,"item");d.append(el("strong",c.title),el("small",c.id),el("p",c.use));box.append(d)}if(acquired.length){box.append(el("h3","Recruited public relations"));for(const c of acquired)box.append(el("p",c.source.title+" — "+c.plan.join(" → ")))}}
function details(plan){const d=$("planDetails");d.replaceChildren();d.append(el("h3","Recruited capabilities"));for(const c of plan.needs)d.append(el("p",c.title+" — "+c.use));if(plan.missing.length){d.append(el("h3","Unresolved requirements"));for(const m of plan.missing)d.append(el("p",m,"warning"))}else d.append(el("p","All supplied clauses have a candidate binding. Realization still validates the specification.","muted"))}
$("exampleGame").onclick=()=>{$("intent").value=P.example;tab("construct")};
$("examplePhysics").onclick=()=>{$("intent").value=P.physicsExample;tab("construct")};
$("blank").onclick=()=>{$("spec").value=JSON.stringify(P.empty(),null,2);text("buildResult","Empty draft; supply at least one executable rule.")};
$("plan").onclick=async()=>{const b=$("plan");b.disabled=true;text("progress","Planning…");try{
 const intent=$("intent").value, topic=$("topic").value.trim()||intent.split(/\n|;/).map(x=>x.trim()).find(x=>/^relation\s+/i.test(x))?.replace(/^relation\s+/i,"")||"";
 let warning="";
 if($("allowWeb").checked){if(topic){text("progress","Retrieving public reference…");try{const refs=await P.research(topic);for(const r of refs)if(r.capability)remember(r.capability);renderRefs("webResults",refs);if(!refs.length)warning=" No public reference found."}catch(e){warning=" Web retrieval unavailable: "+e.message}}else warning=" No public topic supplied."}
 const plan=P.plan(intent,acquired);$("spec").value=JSON.stringify(plan.spec,null,2);details(plan);text("progress","Plan: "+plan.status+"."+warning);text("buildResult",plan.missing.length?"Partial draft: resolve or explicitly edit the remaining requirements.":"Review and realize the candidate.")
 }catch(e){notice("progress",e)}finally{b.disabled=false}};
$("libSearch").onclick=()=>renderLibrary($("libQuery").value);
$("webSearch").onclick=async()=>{const b=$("webSearch");b.disabled=true;text("webResults","Retrieving attributed public knowledge…");try{renderRefs("webResults",await P.research($("webQuery").value.trim()))}catch(e){notice("webResults",e)}finally{b.disabled=false}};
function realize(raw){if(raw.kind==="game"){game=new G.Game(raw,acquired);physics=null;current=game.spec;renderGame()}else if(raw.kind==="physics"){physics=F.validate(raw);game=null;current=physics;observers=[];renderPhysics()}else throw Error("Unknown construction kind");tab("world")}
$("build").onclick=()=>{try{realize(JSON.parse($("spec").value));text("buildResult","Realized and validated.")}catch(e){notice("buildResult",e)}};
$("resetWorld").onclick=()=>{if(current)try{realize(current)}catch(e){notice("worldDesc",e)}};
function download(name,obj){const url=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:"application/json"})),a=el("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$("exportWorld").onclick=()=>{if(game)download("universe-forge-world.json",game.evidence());else if(physics)download("universe-forge-physics.json",{format:"universe-forge-physics-1",specification:physics,observers,model:"Schwarzschild normalized RK4"})};
$("load").onclick=()=>$("loadFile").click();
$("loadFile").onchange=async()=>{try{const f=$("loadFile").files[0];if(!f)return;if(f.size>1000000)throw Error("File exceeds 1 MB");let v=JSON.parse(await f.text());$("spec").value=JSON.stringify(v.specification||v,null,2);text("buildResult","Imported draft. Acquired web relations must be recruited again from their public sources.")}catch(e){notice("buildResult",e)}};
function renderGame(){const s=game.state,sp=game.spec,board=$("board");$("gameView").hidden=false;$("physicsView").hidden=true;text("worldTitle",sp.title);text("worldDesc",sp.description);board.style.gridTemplateColumns="repeat("+sp.width+", minmax(0,1fr))";board.replaceChildren();
 const moves=game.moves(),eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 for(let y=0;y<sp.height;y++)for(let x=0;x<sp.width;x++){let p=[x,y],wall=sp.walls.some(w=>eq(w,p)),player=eq(s.position,p),reach=moves.some(m=>eq(m,p)),objs=sp.objects.filter(o=>o.x===x&&o.y===y),label=wall?"Wall":(player?"You":"")+(objs.length?(player?" · ":"")+objs.map(o=>o.label).join(" / "):"");
 let b=el("button",label||"·","cell"+(wall?" wall":"")+(player?" player":"")+(reach?" reachable":"")+(objs.length?" object":""));b.disabled=!reach;b.title="("+x+", "+y+") "+label;b.setAttribute("aria-label",b.title);b.onclick=()=>{try{game.move(x,y);renderGame()}catch(e){notice("gameMessage",e)}};board.append(b)}
 const r=$("resources");r.replaceChildren(el("h3","World state"));for(const def of sp.resources){let d=el("div",undefined,"resource");d.append(el("span",def.label),el("strong",s.values[def.id]+" / "+def.max));r.append(d)}
 r.append(el("p","Turn "+s.turn+" · "+(s.outcome==="none"?"In progress":s.outcome==="win"?"Victory":"Defeat")));
 const a=$("gameActions");a.replaceChildren();for(const rule of game.actions()){let b=el("button",rule.label);b.onclick=()=>{try{game.act(rule.id);renderGame()}catch(e){notice("gameMessage",e)}};a.append(b)}
 text("gameMessage",game.log.at(-1)?.detail?.message||"Choose an available cell or action.");text("verification",game.u.verify()?"Replay verified · "+game.u.events.length+" events":"Replay failed");
 text("gameHistory",JSON.stringify(game.u.history.slice(-6),null,2))
}
let spaceGeometry=null;
function renderPhysics(){$("physicsView").hidden=false;$("gameView").hidden=true;text("worldTitle",physics.title);text("worldDesc","Curved spacetime · non-rotating Schwarzschild model");$("mass").value=physics.mass;text("massText",(10**physics.mass).toPrecision(3)+" solar masses · "+F.radiusKm(physics.mass).toPrecision(4)+" km horizon radius");spaceGeometry=F.draw($("space"),physics,observers);text("physicsInfo","Critical impact parameter: "+F.critical.toFixed(5)+" Rs\n"+physics.rays.map(b=>{let ray=F.nullGeodesic(b);return "b = "+b.toFixed(3)+" Rs  →  "+(ray.captured?"captured":"escaped")+" ("+ray.points.length+" integration samples)"}).join("\n"))}
$("mass").oninput=()=>{if(physics){physics.mass=Number($("mass").value);renderPhysics()}};
$("addRay").onclick=()=>{if(!physics)return;try{const b=Number($("impact").value);physics=F.validate({...physics,rays:[...physics.rays,b]});current=physics;renderPhysics()}catch(e){notice("physicsInfo",e)}};
$("observer").onclick=()=>{placing=!placing;$("observer").textContent=placing?"Click a location":"Place observer"};
$("space").onclick=e=>{if(!physics||!placing)return;const rect=e.currentTarget.getBoundingClientRect(),x=(e.clientX-rect.left)*e.currentTarget.width/rect.width,y=(e.clientY-rect.top)*e.currentTarget.height/rect.height;observers.push([(x-spaceGeometry.cx)/spaceGeometry.k,(spaceGeometry.cy-y)/spaceGeometry.k]);placing=false;$("observer").textContent="Place observer";renderPhysics()};
$("runRel").onclick=()=>{try{text("relOutput",JSON.stringify(L.execute($("relSource").value),null,2))}catch(e){notice("relOutput",e)}};
$("intent").value=P.example;$("spec").value=JSON.stringify(P.plan(P.example).spec,null,2);renderLibrary();text("status","Independent browser runtime");

// Same-origin public data, no private repository token or arbitrary code execution.
async function loadPublishedExample(name){
 try{
  const response=await fetch("./library/"+name);
  if(!response.ok)throw Error("Published example unavailable");
  const source=await response.text();
  if(source.length>16000)throw Error("Published example exceeds source limit");
  L.parse(source);$("relSource").value=source;text("relOutput","Public Relature example loaded; execute explicitly.");
 }catch(e){notice("relOutput",e)}
}
$("loadPublicSpell").onclick=()=>loadPublishedExample("path.rel");
$("loadContextSpell").onclick=()=>loadPublishedExample("context.rel");

let geoContract=null;
function renderGeometry(){
 if(!geoContract)return;
 try{
  const m=ForgeGeometry.model(geoContract,Number($("geoTick").value));
  const point=([x,y])=>[160+135*x,160+135*y];
  $("geoTriangle").setAttribute("points",m.vertices.map(v=>point(v).join(",")).join(" "));
  const [x,y]=point(m.marker);$("geoMarker").setAttribute("cx",x);$("geoMarker").setAttribute("cy",y);
  text("geoPhase","Occurrence "+m.tick+" · Cycle "+m.cycle+" · Phase "+m.phase+" / 12");
  text("geoMeasures",[
   "Triangle area: "+m.areas.space.toFixed(6),
   "Circle area: "+m.areas.time.toFixed(6),
   "Square area: "+m.areas.boundary.toFixed(6),
   "Circle − triangle: "+m.areas.circleMinusTriangle.toFixed(6)+" (3 regions)",
   "Square − circle: "+m.areas.squareMinusCircle.toFixed(6)+" (4 regions)"
  ].join("\n"));
  $("geoAdvance").disabled=m.tick>=36;
  text("geoStatus","Declared public contract realized locally; no external operation.");
 }catch(e){notice("geoStatus",e)}
}
async function openGeometry(){
 tab("geometry");
 if(!geoContract){try{
  const response=await fetch("./library/geometry.json");
  if(!response.ok)throw Error("Public geometry unavailable");
  const source=await response.text();if(source.length>4096)throw Error("Geometry contract size limit");
  const candidate=JSON.parse(source);ForgeGeometry.model(candidate,0);geoContract=candidate;
 }catch(e){notice("geoStatus",e);return}}
 renderGeometry();
}
$("exampleGeometry").onclick=openGeometry;
document.querySelector('[data-tab="geometry"]').onclick=openGeometry;
$("geoTick").oninput=renderGeometry;
$("geoAdvance").onclick=()=>{if(!geoContract)return;$("geoTick").value=String(Math.min(36,Number($("geoTick").value)+1));renderGeometry()};
$("geoReset").onclick=()=>{$("geoTick").value="0";renderGeometry()};
