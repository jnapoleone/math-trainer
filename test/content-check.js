/* Sanity checks for lessons and problem generators: node test/content-check.js */
require("../js/content.js");
require("../js/figs.js");
const {UNITS,SKILLS}=globalThis.MT;
let errors=0,figs=0;const fail=(w,m)=>{errors++;console.log("FAIL",w,m)};
function checkStep(s,where){
  const text=JSON.stringify(Object.assign({},s,{code:undefined})); /* code samples may say Infinity or NaN on purpose */
  if(/undefined|NaN|Infinity/.test(text))fail(where,"bad text: "+text.slice(0,200));
  if(s.fig){
    let out="";
    try{out=globalThis.MT.fig(s.fig)}catch(e){fail(where,"figure: "+e.message)}
    if(/undefined|NaN|Infinity/.test(out))fail(where,"bad figure: "+JSON.stringify(s.fig).slice(0,200));
    figs++;
  }
  if(s.t==="num"){
    if(!isFinite(s.a))fail(where,"answer not finite");
    const tol=s.tol!=null?s.tol:Math.max(0.01,Math.abs(s.a)*0.0005);
    (s.hints||[]).forEach(h=>{if(!isFinite(h[0]))fail(where,"hint value")});
  }else if(s.t==="choice"){
    if(!(s.a>=0&&s.a<s.opts.length))fail(where,"answer index");
    if(new Set(s.opts).size!==s.opts.length)fail(where,"duplicate options "+s.opts.join(" | "));
    if(s.opts.length<2)fail(where,"too few options");
  }else if(s.t!=="read"&&s.t!=="gen")fail(where,"unknown type "+s.t);
}
const ids=new Set();
UNITS.forEach(u=>{
  if(ids.has(u.id))fail(u.id,"duplicate id");ids.add(u.id);
  u.lessons.forEach(l=>{
    if(ids.has(l.id))fail(l.id,"duplicate id");ids.add(l.id);
    if(!SKILLS[l.skill])fail(l.id,"no skill "+l.skill);
    l.steps.forEach((s,i)=>checkStep(s,l.id+"."+i));
  });
});
let n=0;
Object.keys(SKILLS).forEach(id=>{
  if(!/^[a-z0-9][a-z0-9-]{0,40}$/.test(id))fail(id,"skill id must be lowercase letters, digits, dashes");
  SKILLS[id].gens.forEach((g,gi)=>{for(let k=0;k<400;k++){checkStep(g(),id+".g"+gi);n++}});
});
/* widgets: every name a step uses must exist in app.js, and no name may be defined twice (the later one silently wins) */
const appSrc=require("fs").readFileSync(__dirname+"/../js/app.js","utf8"),wsrc=appSrc.slice(appSrc.indexOf("var WIDGETS={"));
const wnames=(wsrc.match(/^  [a-z0-9]+:function\(root\)/gm)||[]).map(x=>x.trim().split(":")[0]),wset=new Set();
wnames.forEach(w=>{if(wset.has(w))fail("widget "+w,"defined twice");wset.add(w)});
UNITS.forEach(u=>u.lessons.forEach(l=>l.steps.forEach((s,i)=>{if(s.widget&&!wset.has(s.widget))fail(l.id+"."+i,"no widget "+s.widget)})));
console.log(errors?errors+" problems":"OK: "+ids.size+" units/lessons, "+n+" generated problems checked, "+figs+" figures rendered");
process.exit(errors?1:0);
