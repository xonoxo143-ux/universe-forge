/* Browser port of Program 77 blackhole_view.py:null_geodesic; same normalized RK4 equations. */
(function(root){
"use strict";
const G=6.67430e-11,C=299792458,MS=1.98847e30,B=3*Math.sqrt(3)/2;
function nullGeodesic(impact,outer=12,step=.012){
 const b=Math.max(.25,Math.min(Number(impact),outer*.95)),q0=1/outer;let q=q0,p=Math.sqrt(Math.max(1e-14,1/(b*b)-q*q+q*q*q)),phi=-Math.PI/2+Math.asin(Math.min(.999999,b/outer)),points=[];
 const f=(a,v)=>[v,-a+1.5*a*a];
 for(let i=0;i<5000;i++){
  if(q<=0||q>=1)break;let r=1/q;points.push([r*Math.cos(phi),r*Math.sin(phi)]);if(p<0&&q<=q0)break;
  const k1=f(q,p),k2=f(q+step*k1[0]/2,p+step*k1[1]/2),k3=f(q+step*k2[0]/2,p+step*k2[1]/2),k4=f(q+step*k3[0],p+step*k3[1]);
  q+=step*(k1[0]+2*k2[0]+2*k3[0]+k4[0])/6;p+=step*(k1[1]+2*k2[1]+2*k3[1]+k4[1])/6;phi+=step;
 }
 if(q>=1)points.push([Math.cos(phi),Math.sin(phi)]);
 return {b,points,captured:q>=1}
}
function validate(s){
 if(!s||s.kind!=="physics"||typeof s.title!=="string"||s.title.length>80||!Number.isFinite(s.mass)||s.mass<0||s.mass>9||!Array.isArray(s.rays)||s.rays.length>40||!s.rays.every(b=>Number.isFinite(b)&&b>=.25&&b<=11.4))throw Error("Invalid Schwarzschild construction");
 return JSON.parse(JSON.stringify(s))
}
function draw(canvas,s,observers=[]){
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext("2d"),cx=w/2,cy=h/2,k=Math.min(w,h)/26;
 ctx.fillStyle="#070b18";ctx.fillRect(0,0,w,h);
 let seed=417;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 for(let i=0;i<240;i++){ctx.fillStyle=i%5?"#a1b6d6":"#fff4d2";const x=rng()*w,y=rng()*h,r=.3+rng()*1.1;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();}
 const glow=ctx.createRadialGradient(cx,cy,B*k,cx,cy,7*k);glow.addColorStop(0,"rgba(255,170,70,.25)");glow.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
 for(let i=0;i<18;i++){ctx.beginPath();ctx.ellipse(cx,cy,(3+i*.24)*k,(.65+i*.055)*k,-.10,0,Math.PI*2);ctx.strokeStyle=["#7f3433","#bd6540","#f8a65f","#ffd391"][i%4];ctx.lineWidth=1.5;ctx.stroke();}
 const colors=["#ffb56e","#8ae5ff","#c6a6ff","#8de4b6","#ffe9a2"];
 s.rays.forEach((b,i)=>{const ray=nullGeodesic(b);for(const sign of [-1,1]){ctx.beginPath();ray.points.forEach(([x,y],j)=>j?ctx.lineTo(cx+x*k*sign,cy-y*k):ctx.moveTo(cx+x*k*sign,cy-y*k));ctx.strokeStyle=colors[i%colors.length];ctx.lineWidth=1.25;ctx.stroke();}});
 // The dashed circles represent projected radial coordinates, not a rendered observer's image.
 for(const [r,color] of [[1,"#fff0b8"],[1.5,"#fcae6b"],[B,"#7c88ad"]]){ctx.beginPath();ctx.arc(cx,cy,r*k,0,Math.PI*2);if(r===1){ctx.fillStyle="#010206";ctx.fill();}ctx.strokeStyle=color;ctx.lineWidth=1;ctx.setLineDash(r===1?[]:[4,5]);ctx.stroke();}ctx.setLineDash([]);
 for(const p of observers){ctx.strokeStyle="#7cf7e4";ctx.beginPath();ctx.arc(cx+p[0]*k,cy-p[1]*k,6,0,Math.PI*2);ctx.stroke();}
 return {cx,cy,k}
}
const api={nullGeodesic,validate,draw,critical:B,radiusKm:m=>2*G*MS*10**m/C**2/1000};
if(typeof module!=="undefined")module.exports=api;else root.ForgePhysics=api;
})(globalThis);
