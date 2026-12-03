(function(root){
"use strict";
// Bounded geometric projection of a public data contract; no host operations.
function model(spec,tick){
 const d=spec?.definitions, rules=spec?.rules;
 if(spec?.format!=="forge-geometric-projection-v1"||!d||!rules||
 d.radius!==1||d.triangleSides!==3||d.squareSides!==4||d.ticksPerCycle!==12||d.maxCycles!==3||
 rules.triangle!=="regular polygon inscribed in circle"||
 rules.square!=="axis-aligned square circumscribed about circle"||
 rules.phase!=="tick modulo ticksPerCycle"||
 rules.occurrence!=="retain tick and completed cycle count"||
 rules.difference!=="retain enclosed area differences and contact points")throw Error("Unsupported geometric contract");
 if(!Number.isInteger(tick)||tick<0||tick>d.ticksPerCycle*d.maxCycles)throw Error("Tick outside declared scope");
 const r=d.radius, phase=tick%d.ticksPerCycle,cycle=Math.floor(tick/d.ticksPerCycle);
 const vertices=Array.from({length:d.triangleSides},(_,i)=>{const a=-Math.PI/2+2*Math.PI*i/d.triangleSides;return [r*Math.cos(a),r*Math.sin(a)]});
 const area=Math.abs(vertices.reduce((a,[x,y],i)=>{const [u,v]=vertices[(i+1)%vertices.length];return a+x*v-y*u},0))/2;
 const circle=Math.PI*r*r, square=4*r*r, angle=-Math.PI/2+2*Math.PI*phase/d.ticksPerCycle;
 return {vertices,r,tick,phase,cycle,marker:[r*Math.cos(angle),r*Math.sin(angle)],areas:{space:area,time:circle,boundary:square,circleMinusTriangle:circle-area,squareMinusCircle:square-circle},gaps:{circleMinusTriangle:3,squareMinusCircle:4}};
}
const api={model};if(typeof module!=="undefined")module.exports=api;else root.ForgeGeometry=api;
})(globalThis);
