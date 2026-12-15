/* Math Trainer: home screen, lesson player, spaced review, settings.
   Content is in content.js, sync in sync.js. Progress lives in localStorage under "mt.v1"
   (renaming that key resets everyone's progress) and is merged with the Sheet by Sync. */
(function(){
"use strict";
var UNITS=MT.UNITS,SKILLS=MT.SKILLS,U=MT.util;
var K_STATE="mt.v1",K_PREFS="mt.prefs",K_SESS="mt.sess";
var INTERVALS=[0,1,3,7,16,35,60,90,120,180]; /* days until the next review, by box */
var app=document.getElementById("app");

/* ---------- storage ---------- */
function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
function put(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function json(k){try{return JSON.parse(get(k))}catch(e){return null}}
var state=Sync.merge(json(K_STATE),null);
var prefs=Object.assign({goal:10,code:true},json(K_PREFS)||{});
function save(){put(K_STATE,JSON.stringify(state))}
function savePrefs(){put(K_PREFS,JSON.stringify(prefs))}

/* ---------- dates (local days) ---------- */
function dayKey(d){d=d||new Date();return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function dayNum(k){var p=k.split("-");return Math.round(Date.UTC(+p[0],p[1]-1,+p[2])/864e5)}
function today(){return dayNum(dayKey())}
function dayStats(k){return state.days[k||dayKey()]||{n:0,x:0}}
function streak(){
  var n=0,d=new Date();
  if(dayStats(dayKey(d)).n<prefs.goal)d.setDate(d.getDate()-1); /* today isn't over yet */
  while(dayStats(dayKey(d)).n>=prefs.goal){n++;d.setDate(d.getDate()-1)}
  return n;
}
function totalXp(){return Object.keys(state.days).reduce(function(s,k){return s+(state.days[k].x||0)},0)}

/* ---------- lessons and skills ---------- */
var ALL=[];UNITS.forEach(function(u){u.lessons.forEach(function(l){l.unit=u;ALL.push(l)})});
var BY_ID={};ALL.forEach(function(l,i){l.index=i;BY_ID[l.id]=l});
function isDone(l){var r=state.lessons[l.id];return !!(r&&r.done)}
function nextLesson(){for(var i=0;i<ALL.length;i++)if(!isDone(ALL[i]))return ALL[i];return null}
function skill(id){return state.skills[id]||{b:0,due:0,r:0,w:0,t:0}}
function dueSkills(){
  var t=today();
  return Object.keys(state.skills).filter(function(id){var s=state.skills[id];return SKILLS[id]&&s.b>0&&s.due<=t})
    .sort(function(a,b){return state.skills[a].due-state.skills[b].due});
}
var lastGen={},lastSub={};
/* where each skill is taught, for the "Unit N · title" tag on mixed questions */
var SKILL_UNIT={};UNITS.forEach(function(u,ui){u.lessons.forEach(function(l){if(!(l.skill in SKILL_UNIT))SKILL_UNIT[l.skill]=ui})});
/* Mixed skills (content.js: SKILLS[id].mix) draw from many skills. Pick one, weighted toward
   skills with a high miss rate, due for review, or just missed (box 1). Learned skills only, once there are 3. */
function subWeights(id,skipLast){
  var ids=SKILLS[id].mix,t=today(),learned=ids.filter(function(x){return skill(x).b>0}),pool=learned.length>=3?learned:ids;
  var ws=pool.map(function(x){var s=skill(x),n=s.r+s.w;
    if(skipLast&&x===lastSub[id]&&pool.length>1)return 0;
    return 1+(n?4*s.w/n:0)+(s.b>0&&s.due<=t?1:0)+(s.b===1&&s.w>0?1:0)});
  return{pool:pool,ws:ws,learned:learned.length};
}
function pickSub(id){
  var sw=subWeights(id,true),pool=sw.pool,ws=sw.ws;
  var tot=ws.reduce(function(a,b){return a+b},0),r=Math.random()*tot;
  for(var i=0;i<pool.length;i++){r-=ws[i];if(r<0)return pool[i]}
  return pool[pool.length-1];
}
function generate(id){
  if(SKILLS[id].mix){var sub=pickSub(id);lastSub[id]=sub;var m=generate(sub);m.sub=sub;m.skill=id;return m}
  var g=SKILLS[id].gens,i;
  do{i=Math.floor(Math.random()*g.length)}while(g.length>1&&i===lastGen[id]);
  lastGen[id]=i;
  var s=g[i]();s.skill=id;s.item=id+".g"+i;return s;
}
/* Review result for one skill. Right on time moves it up a box; any miss sends it back to box 1. */
function grade(id,ok){
  var s=Object.assign({},skill(id)),t=today();
  if(ok){s.r++;if(s.b===0){s.b=1;s.due=t+1}else if(s.due<=t){s.b=Math.min(s.b+1,INTERVALS.length-1);s.due=t+INTERVALS[s.b]}}
  else{s.w++;s.b=1;s.due=t+1}
  s.t=Date.now();state.skills[id]=s;
}

/* ---------- small helpers ---------- */
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function on(sel,ev,fn,root){Array.prototype.forEach.call((root||app).querySelectorAll(sel),function(n){n.addEventListener(ev,fn)})}
function codeBlock(code){return code?'<pre class="code"><code>'+esc(code)+'</code></pre>':""}
/* src: code that is part of the question itself, shown even with the code view off */
function srcBlock(src){return src?'<pre class="code src"><code>'+esc(src)+'</code></pre>':""}
function ago(iso){
  if(!iso)return"";var s=(Date.now()-new Date(iso).getTime())/1000;
  if(s<60)return"just now";if(s<3600)return Math.round(s/60)+" min ago";if(s<86400)return Math.round(s/3600)+" h ago";return Math.round(s/86400)+" days ago";
}
var ICON={
  gear:'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.6 7.6 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.6 7.6 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg>',
  close:'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>',
  back:'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M15 5l-7 7 7 7"/></svg>',
  check:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  bs:'<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M9 5h11v14H9l-6-7z"/><path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 9l5 6M17 9l-5 6"/></svg>'
};
function ring(n,goal){
  var p=Math.min(1,n/goal),r=26,c=2*Math.PI*r;
  return '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="'+r+'" class="ring-bg"/><circle cx="32" cy="32" r="'+r+'" class="ring-fg'+(p>=1?" full":"")+'" stroke-dasharray="'+(c*p)+" "+c+'" transform="rotate(-90 32 32)"/></svg>';
}
function dots(b){var s="";for(var i=1;i<=5;i++)s+='<i class="'+(b>=i?"on":"")+'"></i>';return'<span class="dots" title="Mastery '+Math.min(b,5)+' of 5">'+s+'</span>'}

/* ---------- home ---------- */
var view="home";
function home(){
  view="home";
  var d=dayStats(),due=dueSkills(),nx=nextLesson(),st=Sync.status();
  var h='<header class="bar"><h1>Math Trainer</h1><button class="icon" data-act="settings" aria-label="Settings">'+ICON.gear+'</button></header>';
  h+='<div class="stats">'
    +'<div class="stat"><b>'+streak()+'</b><span>day streak</span></div>'
    +'<div class="stat ringbox">'+ring(d.n,prefs.goal)+'<span class="ringtxt"><b>'+d.n+'</b>/'+prefs.goal+'</span><span>today</span></div>'
    +'<div class="stat"><b>'+totalXp()+'</b><span>XP</span></div></div>';
  var sv=savedSess();
  if(sv)h+='<div class="hero resume"><span class="kicker">Pick up where you left off</span><span class="title">'+esc(sv.title)+'</span><span class="sub">Step '+(sv.i+1)+' of '+sv.steps.length+'</span>'
    +'<div class="row"><button class="btn primary" data-act="resume">Resume</button><button class="btn ghost" data-act="discard">Start fresh</button></div></div>';
  if(due.length)h+='<button class="hero review" data-act="review"><span class="kicker">Review</span><span class="title">'+due.length+' skill'+(due.length>1?"s":"")+' due</span><span class="sub">'+due.map(function(id){return SKILLS[id].name}).slice(0,3).join(" · ")+'</span></button>';
  if(nx&&!(sv&&sv.lesson===nx.id))h+='<button class="hero" data-act="lesson" data-id="'+nx.id+'"><span class="kicker">'+(Object.keys(state.lessons).length?"Next lesson":"Start here")+'</span><span class="title">'+esc(nx.title)+'</span><span class="sub">'+esc(nx.unit.title)+' · lesson '+(nx.unit.lessons.indexOf(nx)+1)+'</span></button>';
  else if(!nx&&!due.length)h+='<div class="hero done"><span class="title">All lessons done</span><span class="sub">Practise any skill below. New units are on the way.</span></div>';
  UNITS.forEach(function(u,ui){
    h+='<section class="unit"><h2><span>Unit '+(ui+1)+'</span>'+esc(u.title)+'</h2><p>'+esc(u.blurb)+'</p><ol>';
    u.lessons.forEach(function(l,li){
      var done=isDone(l),next=nx&&nx.id===l.id,locked=!done&&!next;
      h+='<li><button class="lesson'+(done?" done":"")+(next?" next":"")+(locked?" locked":"")+'" data-act="lesson" data-id="'+l.id+'">'
        +'<span class="num">'+(done?ICON.check:li+1)+'</span><span class="lt">'+esc(l.title)+'</span>'+(done?dots(skill(l.skill).b):"")+'</button></li>';
    });
    h+='</ol></section>';
  });
  h+='<footer class="foot">'+(st.on?(st.error?'<span class="warn">Sync problem: '+esc(st.error)+'</span>':st.lastOk?"Synced "+ago(st.lastOk):"Sync set up · not synced yet"):'Progress is saved on this device only. <button class="link" data-act="settings">Set up sync</button>')+'</footer>';
  app.innerHTML=h;app.className="home";
  on('[data-act="settings"]',"click",settings);
  on('[data-act="review"]',"click",startReview);
  on('[data-act="resume"]',"click",resume);
  on('[data-act="discard"]',"click",function(){clearSess();home()});
  on('[data-act="lesson"]',"click",function(){openLesson(BY_ID[this.dataset.id])});
}

function openLesson(l){
  var sv=savedSess();if(sv&&sv.lesson===l.id){resume();return}
  if(isDone(l)){
    sheet('<h3>'+esc(l.title)+'</h3><p class="muted">'+esc(SKILLS[l.skill].name)+' · mastery '+Math.min(skill(l.skill).b,5)+' of 5</p>'
      +'<button class="btn primary" data-s="practice">Practise 5 problems</button><button class="btn" data-s="replay">Replay the lesson</button>',
      {practice:function(){startPractice(l.skill)},replay:function(){startLesson(l)}});
    return;
  }
  var nx=nextLesson();
  if(nx&&nx.id!==l.id){
    sheet('<h3>Skip ahead?</h3><p class="muted">This builds on “'+esc(nx.title)+'”. You can start it anyway.</p>'
      +'<button class="btn primary" data-s="go">Start “'+esc(l.title)+'”</button><button class="btn" data-s="next">Do “'+esc(nx.title)+'” first</button>',
      {go:function(){startLesson(l)},next:function(){startLesson(nx)}});
    return;
  }
  startLesson(l);
}
function sheet(html,acts){
  var bg=document.createElement("div");bg.className="sheet-bg";
  bg.innerHTML='<div class="sheet" role="dialog" aria-modal="true">'+html+'<button class="btn ghost" data-s="cancel">Cancel</button></div>';
  document.body.appendChild(bg);
  function close(){bg.remove()}
  bg.addEventListener("click",function(e){if(e.target===bg)close()});
  on("[data-s]","click",function(){var a=this.dataset.s;close();if(acts[a])acts[a]()},bg);
  var b=bg.querySelector(".btn");if(b)b.focus();
}

/* ---------- sessions ---------- */
var sess=null;
function startLesson(l){
  var steps=[];
  l.steps.forEach(function(s,i){
    if(s.t==="gen"){for(var k=0;k<(s.n||3);k++)steps.push(generate(l.skill))}
    else{var c=Object.assign({},s);c.skill=l.skill;c.item=l.id+"."+i;steps.push(c)}
  });
  begin({type:"lesson",lesson:l,title:l.title,steps:steps});
}
function startPractice(id){
  var steps=[];for(var k=0;k<5;k++)steps.push(generate(id));
  begin({type:"practice",title:SKILLS[id].name,steps:steps});
}
function startReview(){
  var due=dueSkills().slice(0,5);if(!due.length)return;
  var per=Math.max(2,Math.ceil(6/due.length)),steps=[];
  due.forEach(function(id){for(var k=0;k<per;k++)steps.push(generate(id))});
  steps=U.shuffle(steps);
  begin({type:"review",title:"Review",steps:steps});
}
function begin(s){
  sess=Object.assign(s,{i:0,asked:0,right:0,xp:0,results:{},sub:{}});
  Sync.log("start",s.lesson?s.lesson.id:s.type);
  step();
}
/* Leaving keeps your place: the session is saved after every step (saveSess) and offered on the home screen. */
function quit(){sess=null;home();Sync.soon()}
function saveSess(doneAt){
  if(!sess)return;
  put(K_SESS,JSON.stringify({type:sess.type,lesson:sess.lesson?sess.lesson.id:null,title:sess.title,steps:sess.steps,i:sess.i,
    asked:sess.asked,right:sess.right,xp:sess.xp,results:sess.results,sub:sess.sub,doneAt:doneAt==null?-1:doneAt,t:Date.now()}));
}
function savedSess(){
  var v=json(K_SESS);
  if(!v||!Array.isArray(v.steps)||!v.steps.length||typeof v.i!=="number"||v.i>=v.steps.length)return null;
  if(v.type==="lesson"&&!BY_ID[v.lesson])return null;
  return v;
}
function clearSess(){try{localStorage.removeItem(K_SESS)}catch(e){}}
function resume(){
  var v=savedSess();if(!v)return;
  sess=Object.assign(v,{lesson:v.lesson?BY_ID[v.lesson]:null,results:v.results||{},sub:v.sub||{}});
  if(sess.doneAt===sess.i)sess.i++; /* that step's answer was already counted */
  if(sess.i>=sess.steps.length){finish();return}
  step();
}

/* ---------- the player ---------- */
/* a step's static figure (js/figs.js). A broken figure is skipped rather than blocking the lesson. */
function figBlock(f){
  if(!f||!MT.fig)return "";
  try{return '<figure class="figbox">'+MT.fig(f)+(f.note?'<figcaption>'+f.note+'</figcaption>':'')+'</figure>'}catch(e){return ""}
}
var cur=null; /* {s, phase:"ask"|"right"|"wrong"|"shown", tries, input, sel, wrongSel:{}} */
function step(){
  view="player";
  var s=sess.steps[sess.i];
  cur={s:s,phase:"ask",tries:0,input:"",sel:-1,wrongSel:{}};
  saveSess();
  var h='<header class="pbar"><button class="icon" data-act="quit" aria-label="Leave">'+ICON.close+'</button>'
    +'<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="'+sess.steps.length+'" aria-valuenow="'+sess.i+'"><i style="width:'+(100*sess.i/sess.steps.length)+'%"></i></div>'
    +'<button class="icon codebtn" data-act="code" aria-pressed="'+(prefs.code?"true":"false")+'" aria-label="Show code">&lt;/&gt;</button></header>';
  h+='<main class="stage">';
  if(s.t==="read"){
    h+='<div class="read">'+s.html+'</div>'+srcBlock(s.src)+figBlock(s.fig)+(s.widget?'<div class="widget" id="widget"></div>':"")+codeBlock(s.code);
  }else{
    if(s.sub&&SKILL_UNIT[s.sub]!=null)h+='<p class="kicker srcunit">Unit '+(SKILL_UNIT[s.sub]+1)+' · '+esc(UNITS[SKILL_UNIT[s.sub]].title)+'</p>';
    h+='<div class="q">'+s.q+'</div>'+srcBlock(s.src)+figBlock(s.fig)+codeBlock(s.code);
    if(s.t==="choice"){
      h+='<div class="opts" role="radiogroup">';
      s.opts.forEach(function(o,i){h+='<button class="opt" role="radio" aria-checked="false" data-i="'+i+'">'+o+'</button>'});
      h+='</div>';
    }else{
      h+='<div class="answer" aria-live="polite"><span class="pre">'+esc(s.pre||"")+'</span><span class="val" id="val"></span><span class="caret"></span><span class="post">'+esc(s.post||"")+'</span></div>';
    }
    h+='<button class="link stuck" data-act="stuck">Stuck? Show me how</button>';
  }
  h+='</main><div class="dock" id="dock"></div>';
  app.innerHTML=h;app.className="player"+(prefs.code?"":" nocode");
  on('[data-act="quit"]',"click",quit);
  on('[data-act="stuck"]',"click",help);
  on('[data-act="code"]',"click",function(){prefs.code=!prefs.code;savePrefs();app.classList.toggle("nocode",!prefs.code);this.setAttribute("aria-pressed",String(prefs.code))});
  if(s.t==="read"&&s.widget&&WIDGETS[s.widget])WIDGETS[s.widget](document.getElementById("widget"));
  if(s.t==="choice")on(".opt","click",function(){
    if(cur.phase!=="ask"||cur.wrongSel[this.dataset.i])return;
    cur.sel=+this.dataset.i;
    Array.prototype.forEach.call(app.querySelectorAll(".opt"),function(b){b.setAttribute("aria-checked",String(+b.dataset.i===cur.sel))});
    dock();
  });
  dock();
  window.scrollTo(0,0);
}

function dock(){
  var s=cur.s,d=document.getElementById("dock"),h="";
  if(cur.phase==="ask"){
    if(s.t==="read")h='<button class="btn primary big" data-d="next">Continue</button>';
    else if(s.t==="choice")h='<button class="btn primary big" data-d="check"'+(cur.sel<0?" disabled":"")+'>Check</button>';
    else h=keypad();
  }else{
    var ok=cur.phase==="right",shown=cur.phase==="shown";
    var msg=ok?(cur.tries>1?"Got it":pick(["Correct","Nice","That's it","Right"])):shown?"The answer":"Not quite";
    var body="";
    if(cur.phase==="wrong")body=cur.hint||"Have another go.";
    else if(shown)body='<b>'+answerText(s)+'</b>'+(s.why?"<br>"+s.why:"");
    else body=s.why||"";
    h='<div class="fb '+(ok?"good":shown?"info":"bad")+'" role="status"><div class="fbt">'+msg+'</div>'+(body?'<div class="fbb">'+body+'</div>':"")+'</div>'
      +(cur.phase==="wrong"?'<div class="row"><button class="btn" data-d="show">Show answer</button><button class="btn primary" data-d="retry">Try again</button></div>'
       :'<button class="btn primary big" data-d="next">Continue</button>');
  }
  d.innerHTML=h;
  on("[data-d]","click",function(){act(this.dataset.d)},d);
  /* Keys act on pointerdown so fast repeated taps each count and never become a double-tap zoom; click only for keyboard use */
  on("[data-k]","pointerdown",function(e){if(e.pointerType==="mouse"&&e.button!==0)return;e.preventDefault();key(this.dataset.k)},d);
  on("[data-k]","click",function(e){if(e.detail===0)key(this.dataset.k)},d);
  var f=d.querySelector('[data-d="next"],[data-d="retry"]');if(f&&cur.phase!=="ask")f.focus({preventScroll:true});
}
function pick(a){return a[Math.floor(Math.random()*a.length)]}
function keypad(){
  var k=["7","8","9","bs","4","5","6","-","1","2","3","/",".","0"],h='<div class="keys">';
  k.forEach(function(x){
    var label=x==="bs"?ICON.bs:x==="-"?"−":x;
    h+='<button class="key'+(x==="bs"||x==="-"||x==="/"?" alt":"")+'" data-k="'+x+'" aria-label="'+(x==="bs"?"Delete":x==="-"?"Minus":x==="/"?"Fraction":x==="."?"Point":x)+'">'+label+'</button>';
  });
  h+='<button class="key go" data-d="check"'+(parse(cur.input)!==parse(cur.input)?" disabled":"")+'>Check</button></div>';
  return h;
}
function key(k){
  if(cur.phase!=="ask"||cur.s.t!=="num")return;
  var v=cur.input;
  if(k==="bs")v=v.slice(0,-1);
  else if(k==="-")v=v.charAt(0)==="-"?v.slice(1):"-"+v;
  else if(k==="/"){if(v.indexOf("/")<0&&/\d$/.test(v))v+="/"}
  else if(k==="."){var part=v.split("/").pop();if(part.indexOf(".")<0)v+=(/\d$/.test(v)?"":"0")+"."}
  else if(v.replace(/[^0-9]/g,"").length<10)v+=k;
  cur.input=v;
  document.getElementById("val").textContent=v.replace("-","−");
  var go=document.querySelector('[data-d="check"]');if(go)go.disabled=!(parse(v)===parse(v));
}
function parse(v){
  v=String(v||"");
  var m=v.match(/^(-?)(\d*\.?\d+)\/(\d*\.?\d+)$/);
  if(m){var den=Number(m[3]);return den?(m[1]?-1:1)*Number(m[2])/den:NaN}
  return /^-?(\d+\.?\d*|\.\d+)$/.test(v)?Number(v):NaN;
}
function tolOf(s){return s.tol!=null?s.tol:Math.max(0.01,Math.abs(s.a)*0.0005)}
function answerText(s){
  if(s.t==="choice")return s.opts[s.a];
  var a=s.a,neg=a<0;
  return (neg?"−":"")+(s.pre||"")+U.fmt(Math.abs(a),4)+(s.post||"");
}

function act(a){
  var s=cur.s;
  if(a==="next"){next();return}
  if(a==="retry"){cur.phase="ask";cur.input="";cur.sel=-1;if(s.t==="num"){document.getElementById("val").textContent="";app.querySelector(".answer").classList.remove("bad","good")}
    Array.prototype.forEach.call(app.querySelectorAll(".opt"),function(b){b.setAttribute("aria-checked","false")});dock();return}
  if(a==="show"){reveal();return}
  if(a!=="check")return;
  var ok,hint=null;
  if(s.t==="choice"){
    if(cur.sel<0)return;
    ok=cur.sel===s.a;
    if(!ok){hint=s.fb&&s.fb[cur.sel];cur.wrongSel[cur.sel]=1;var b=app.querySelector('.opt[data-i="'+cur.sel+'"]');if(b)b.classList.add("wrong")}
    else{var g=app.querySelector('.opt[data-i="'+s.a+'"]');if(g)g.classList.add("right")}
  }else{
    var v=parse(cur.input);if(v!==v)return;
    var tol=tolOf(s);
    ok=Math.abs(v-s.a)<=tol+1e-9;
    if(!ok&&s.hints)s.hints.some(function(x){
      if(Math.abs(x[0]-s.a)<=tol)return false;
      if(Math.abs(v-x[0])<=Math.max(tol,Math.abs(x[0])*0.002)+1e-9){hint=x[1];return true}
      return false;
    });
    app.querySelector(".answer").classList.toggle("bad",!ok);
    app.querySelector(".answer").classList.toggle("good",ok);
  }
  cur.tries++;
  if(cur.tries===1)record(ok);
  if(ok){cur.phase="right";dock();return}
  cur.hint=hint;
  if(cur.tries>=2){reveal();return}
  cur.phase="wrong";dock();
}
function reveal(){
  var s=cur.s;cur.phase="shown";
  if(s.t==="choice"){var g=app.querySelector('.opt[data-i="'+s.a+'"]');if(g)g.classList.add("right")}
  if(cur.tries===0){cur.tries=1;record(false)}
  dock();
}
/* First try at a question: counts toward today's goal, XP, the skill's review grade and the Sheet's log. */
function record(ok){
  var k=dayKey(),d=state.days[k]||(state.days[k]={n:0,x:0});
  d.n++;if(ok){d.x+=10;sess.xp+=10;sess.right++}
  sess.asked++;
  var sk=cur.s.skill;if(sk)sess.results[sk]=(sess.results[sk]!==false)&&ok;
  var sb=cur.s.sub;if(sb)sess.sub[sb]=(sess.sub[sb]!==false)&&ok;
  save();saveSess(sess.i);
  Sync.log("answer",cur.s.item,ok?"right":"wrong","first");
}
function next(){
  sess.i++;
  if(sess.i<sess.steps.length){step();return}
  finish();
}
function finish(){
  clearSess();
  var s=sess,score=s.asked?Math.round(100*s.right/s.asked):100,firstTime=false;
  if(s.type==="lesson"){
    var l=s.lesson,rec=state.lessons[l.id]||{done:0,best:0};
    firstTime=!rec.done;
    state.lessons[l.id]={done:rec.done||Date.now(),best:Math.max(rec.best,score)};
    var sk=skill(l.skill);
    if(sk.b===0){state.skills[l.skill]={b:1,due:today()+1,r:sk.r,w:sk.w,t:Date.now()}}
    else if(s.results[l.skill]===false)grade(l.skill,false);
  }else{
    Object.keys(s.results).forEach(function(id){grade(id,s.results[id])});
  }
  /* mixed questions also count for the skill they came from, if it's been learned */
  Object.keys(s.sub).forEach(function(id){if(skill(id).b>0)grade(id,s.sub[id])});
  save();
  Sync.log("finish",s.lesson?s.lesson.id:s.type,"",s.right+"of"+s.asked);
  Sync.now();
  view="done";
  var d=dayStats(),met=d.n>=prefs.goal;
  var h='<main class="donebox"><div class="ringbig">'+ring(d.n,prefs.goal)+'<span><b>'+d.n+'</b>/'+prefs.goal+'</span></div><p class="muted small">answers today</p>'
    +'<h2>'+(s.type==="lesson"?(firstTime?"Lesson complete":"Lesson replayed"):s.type==="review"?"Review done":"Practice done")+'</h2>'
    +'<p class="muted">'+esc(s.title)+'</p>'
    +'<div class="stats"><div class="stat"><b>'+s.right+'/'+s.asked+'</b><span>right first try</span></div><div class="stat"><b>+'+s.xp+'</b><span>XP</span></div><div class="stat"><b>'+streak()+'</b><span>day streak</span></div></div>'
    +'<p class="note">'+(met?"Daily goal reached.":(prefs.goal-d.n)+" more answers to reach today's goal.")
    +(s.type==="lesson"&&firstTime?" This skill comes back for review tomorrow.":"")+'</p>'
    +'<button class="btn primary big" data-act="home">Continue</button></main>';
  app.innerHTML=h;app.className="done";
  on('[data-act="home"]',"click",function(){sess=null;home()});
  app.querySelector(".btn").focus();
}

/* ---------- "Stuck? Show me how": the explanation again, plus a solved problem of the same kind ---------- */
function readsFor(s){
  var out=[];
  if(sess&&sess.type==="lesson"&&!s.sub){
    for(var i=sess.i-1;i>=0&&out.length<2;i--){var r=sess.steps[i];if(r.t==="read"&&!(r.widget&&r.html.length<200))out.unshift(r)}
    if(out.length)return{title:sess.lesson.title,steps:out};
  }
  var sk=s.sub||s.skill,l=null;
  for(var k=0;k<ALL.length;k++)if(ALL[k].skill===sk){l=ALL[k];break}
  if(!l)return null;
  l.steps.forEach(function(r){if(r.t==="read"&&!(r.widget&&r.html.length<200))out.push(r)});
  return out.length?{title:l.title,steps:out}:null;
}
function example(s){
  var gi=-1,sk=s.sub||s.skill,m=/^(.*)\.g(\d+)$/.exec(s.item||"");
  if(m&&SKILLS[m[1]]){sk=m[1];gi=+m[2]}
  if(!SKILLS[sk]||SKILLS[sk].mix)return null;
  var g=SKILLS[sk].gens,ex=null;
  for(var k=0;k<6;k++){ex=g[gi>=0?gi:Math.floor(Math.random()*g.length)]();if(ex.q!==s.q)break}
  if(ex)ex.same=gi>=0;
  return ex;
}
function help(){
  var s=cur.s,h='<div class="help">',rd=readsFor(s),ex=example(s);
  if(ex){
    h+='<h3>A worked example</h3><p class="muted small">'+(ex.same?"Same kind of question, different numbers.":"A practice question on this lesson's topic, solved.")+'</p>'
      +'<div class="exq">'+ex.q+'</div>'+srcBlock(ex.src)+figBlock(ex.fig)
      +'<div class="fb info"><div class="fbt">Answer: '+answerText(ex)+'</div>'+(ex.why?'<div class="fbb">'+ex.why+'</div>':"")+'</div>';
  }
  if(rd){
    h+='<h3>From the lesson</h3><p class="muted small">'+esc(rd.title)+'</p>';
    rd.steps.forEach(function(r){h+='<div class="read">'+r.html+'</div>'+srcBlock(r.src)+figBlock(r.fig)+(prefs.code?codeBlock(r.code):"")});
  }
  if(!ex&&!rd)h+='<p>Re-read the question slowly and look at the figure: what is given, and what is asked for?</p>';
  sheet(h+'</div>',{});
  var c=document.querySelector(".sheet .btn.ghost");if(c)c.textContent="Back to the question";
  var sh=document.querySelector(".sheet");if(sh)sh.scrollTop=0;
}

/* ---------- desktop keyboard ---------- */
document.addEventListener("keydown",function(e){
  if(view!=="player"||!cur||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;
  var k=e.key;
  if(cur.phase==="ask"&&cur.s.t==="num"){
    if(/^[0-9]$/.test(k)||k==="."||k==="/"){key(k);e.preventDefault()}
    else if(k==="-"){key("-");e.preventDefault()}
    else if(k==="Backspace"){key("bs");e.preventDefault()}
    else if(k==="Enter"){act("check");e.preventDefault()}
  }else if(cur.phase==="ask"&&cur.s.t==="choice"&&/^[1-9]$/.test(k)){
    var b=app.querySelector('.opt[data-i="'+(+k-1)+'"]');if(b){b.click();e.preventDefault()}
  }else if(k==="Enter"&&document.activeElement===document.body){
    var btn=document.querySelector('#dock [data-d="next"],#dock [data-d="check"]:not([disabled]),#dock [data-d="retry"]');
    if(btn){btn.click();e.preventDefault()}
  }
});

/* ---------- settings ---------- */
function settings(){
  view="settings";
  var st=Sync.status();
  var h='<header class="bar"><button class="icon" data-act="back" aria-label="Back">'+ICON.back+'</button><h1>Settings</h1><span class="icon"></span></header><main class="settings">';
  h+='<section><h2>Daily goal</h2><p class="muted">Answers a day to keep your streak.</p><div class="seg" role="radiogroup">';
  [5,10,20,30].forEach(function(g){h+='<button role="radio" aria-checked="'+(prefs.goal===g)+'" data-goal="'+g+'">'+g+'</button>'});
  h+='</div></section>';
  h+='<section><h2>Code</h2><label class="switch"><input type="checkbox" id="code"'+(prefs.code?" checked":"")+'><span>Show the code version of each idea</span></label></section>';
  h+='<section><h2>Sync between devices</h2>';
  if(st.on){
    h+='<p class="muted">'+(st.error?'<span class="warn">'+esc(st.error)+' ('+ago(st.errorAt)+')</span>':st.lastOk?"Last synced "+ago(st.lastOk)+".":"Not synced yet.")
      +(st.waiting?" "+st.waiting+" answers waiting to send.":"")+'</p>'
      +'<button class="btn primary" data-act="syncnow">Sync now</button>'
      +'<button class="btn" data-act="link">Copy setup link for another device</button>'
      +'<p class="muted small">The link includes your sync key. Send it only to yourself, then open it on the other device.</p>'
      +'<button class="btn ghost" data-act="disconnect">Turn off sync on this device</button>';
  }else{
    h+='<p class="muted">Follow <b>sync/SETUP.md</b> in the repo to make your private Sheet, then paste its web app URL and your sync key here. Or open a setup link from a device that already syncs.</p>'
      +'<label class="field"><span>Web app URL</span><input id="surl" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec"></label>'
      +'<label class="field"><span>Sync key</span><input id="skey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="16+ characters"></label>'
      +'<p class="warn" id="serr" hidden></p><button class="btn primary" data-act="connect">Connect</button>';
  }
  h+='</section>';
  h+='<section><h2>Progress</h2><p class="muted">'+Object.keys(state.lessons).length+' of '+ALL.length+' lessons done · '+totalXp()+' XP · device '+esc(st.device)+'</p>'
    +'<button class="btn ghost danger" data-act="reset">Reset progress on this device</button>'
    +(st.on?'<p class="muted small">With sync on, a reset device gets your progress back from the Sheet on the next sync.</p>':"")+'</section>';
  h+='</main>';
  app.innerHTML=h;app.className="settings";
  on('[data-act="back"]',"click",home);
  on("[data-goal]","click",function(){prefs.goal=+this.dataset.goal;savePrefs();settings()});
  on("#code","change",function(){prefs.code=this.checked;savePrefs()});
  on('[data-act="syncnow"]',"click",function(){this.disabled=true;this.textContent="Syncing…";Sync.now().then(settings)});
  on('[data-act="disconnect"]',"click",function(){if(confirm("Turn off sync on this device? Progress stays here and in the Sheet.")){Sync.configure("","");settings()}});
  on('[data-act="link"]',"click",function(){
    var link=Sync.setupLink(),btn=this;
    (navigator.clipboard?navigator.clipboard.writeText(link):Promise.reject()).then(function(){btn.textContent="Copied"},function(){prompt("Copy this link:",link)});
  });
  on('[data-act="connect"]',"click",function(){
    var ok=Sync.configure(document.getElementById("surl").value,document.getElementById("skey").value),err=document.getElementById("serr");
    if(!ok){err.hidden=false;err.textContent="Check both: the URL starts with https://script.google.com/ and the key is at least 16 characters.";return}
    var btn=this;btn.disabled=true;btn.textContent="Connecting…";
    Sync.now().then(settings);
  });
  on('[data-act="reset"]',"click",function(){
    if(!confirm("Reset all progress on this device?"))return;
    state=Sync.merge(null,null);save();home();
  });
}

/* ---------- widgets (interactive explainers) ---------- */
function slider(id,label,min,max,stepv,val,unit){
  return '<label class="sl"><span class="sll">'+label+' <b id="'+id+'v"></b>'+(unit||"")+'</span><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+stepv+'" value="'+val+'"></label>';
}
/* a figure plus its note: MT.fig alone drops `note` (figBlock adds it for lesson steps) */
function figN(f){return MT.fig(f)+(f.note?'<p class="muted small">'+f.note+'</p>':"")}
function bind(root,ids,draw){ids.forEach(function(id){root.querySelector("#"+id).addEventListener("input",draw)});draw()}
function val(root,id){var v=+root.querySelector("#"+id).value;root.querySelector("#"+id+"v").textContent=U.fmt(v,1);return v}
function gcd(a,b){return b?gcd(b,a%b):a}
function poly(pts){return pts.map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1)}).join(" ")}
/* animation helpers (Unit 31). Both stop once their widget leaves the page or a newer run starts. */
var RMOTION=!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
function tween(root,ms,f,done,raw){
  var tok=root._tw=(root._tw||0)+1,t0=null;
  if(RMOTION){f(1);if(done)done();return}
  function go(ts){
    if(!root.isConnected||root._tw!==tok)return;
    if(t0===null)t0=ts;
    var t=Math.min(1,(ts-t0)/ms);f(raw?t:t<0.5?2*t*t:1-2*(1-t)*(1-t));
    if(t<1)requestAnimationFrame(go);else if(done)done();
  }
  requestAnimationFrame(go);
}
function seq(root,list){
  var tok=root._sq=(root._sq||0)+1,t=0;
  list.forEach(function(p){t+=RMOTION?0:p[0];setTimeout(function(){if(root.isConnected&&root._sq===tok)p[1]()},t)});
}
function nf(x,dp){return U.fmt(Math.abs(x)<1e-9?0:x,dp==null?2:dp).replace("-","−")}
function vs(v,dp){return "["+v.map(function(x){return nf(x,dp)}).join(", ")+"]"}
/* an SVG arrow from (x1,y1) to (x2,y2), with an optional label past its tip */
function arr(x1,y1,x2,y2,cls,lab,mid){
  var dx=x2-x1,dy=y2-y1,L=Math.sqrt(dx*dx+dy*dy);
  if(L<2)return "";
  var ux=dx/L,uy=dy/L,hs=Math.min(11,L*0.6),bx=x2-ux*hs,by=y2-uy*hs,w=hs*0.55;
  return '<g class="'+cls+'"><line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+bx.toFixed(1)+'" y2="'+by.toFixed(1)+'"/>'
    +'<polygon points="'+poly([[x2,y2],[bx-uy*w,by+ux*w],[bx+uy*w,by-ux*w]])+'"/>'
    +(lab?'<text x="'+(mid?(x1+x2)/2-uy*13:x2+ux*15).toFixed(1)+'" y="'+(mid?(y1+y2)/2+ux*13+5:y2+uy*15+4).toFixed(1)+'" text-anchor="middle">'+lab+'</text>':"")+'</g>';
}
function svgw(w,h,label,body){return '<svg class="vec" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+label+'">'+body+'</svg>'}
function trio(rows){return rows.map(function(r){return '<span><b'+(r[2]?' class="'+r[2]+'"':"")+'>'+r[0]+'</b>'+r[1]+'</span>'}).join("")}
function on2(root,sel,f){Array.prototype.forEach.call(root.querySelectorAll(sel),function(e){e.addEventListener("click",f)})}
var WIDGETS={
  wheel:function(root){
    var id=sess&&sess.lesson&&SKILLS[sess.lesson.skill]&&SKILLS[sess.lesson.skill].mix?sess.lesson.skill:"mix-all",sw=subWeights(id),G={},order=[],rot=0,tot=0,hl=-1,C=["c1","c2","cg","cm"];
    sw.pool.forEach(function(x,i){var u=SKILL_UNIT[x],s=skill(x);if(!(u in G)){G[u]={w:0,r:0,x:0,due:0};order.push(u)}G[u].w+=sw.ws[i];G[u].r+=s.r;G[u].x+=s.w;if(s.b>0&&s.due<=today())G[u].due++;tot+=sw.ws[i]});
    var a=0,sec=order.map(function(u){var s={u:u,a0:a,a1:a+G[u].w/tot*360};a=s.a1;return s});
    root.innerHTML='<div id="whg"></div><p class="small" id="whn"></p><button class="btn" id="whs">Spin</button>';
    function pt(r,deg){var t=(deg-90)*Math.PI/180;return [(140+r*Math.cos(t)).toFixed(1),(146+r*Math.sin(t)).toFixed(1)]}
    function draw(){
      var h='<g transform="rotate('+rot.toFixed(2)+' 140 146)">';
      sec.forEach(function(s,i){
        var p0=pt(120,s.a0),p1=pt(120,s.a1),big=s.a1-s.a0>180?1:0,m=pt(88,(s.a0+s.a1)/2);
        h+=(s.a1-s.a0>=359.9?'<circle class="ws '+C[i%4]+(i===hl?" hl":"")+'" cx="140" cy="146" r="120"/>':'<path class="ws '+C[i%4]+(i===hl?" hl":"")+'" d="M140 146 L'+p0[0]+' '+p0[1]+' A120 120 0 '+big+' 1 '+p1[0]+' '+p1[1]+'Z"/>')
          +(s.a1-s.a0>9?'<text class="wn" x="'+m[0]+'" y="'+(+m[1]+5)+'" text-anchor="middle" transform="rotate('+(-rot).toFixed(2)+' '+m[0]+' '+m[1]+')">'+(s.u+1)+'</text>':"");
      });
      h+='</g><circle class="hub" cx="140" cy="146" r="14"/><polygon class="ptr" points="140,32 130,12 150,12"/>';
      root.querySelector("#whg").innerHTML=svgw(280,272,"A wheel of units, each slice sized by how likely it is to come up next",h);
    }
    function info(s){
      var g=G[s.u],n=g.r+g.x;
      return "<b>Unit "+(s.u+1)+" · "+UNITS[s.u].title+"</b>: "+nf((s.a1-s.a0)/3.6,0)+"% chance. "+(n?"You've missed "+g.x+" of "+n+" answers there":"No answers there yet")+(g.due?", and "+g.due+" skill"+(g.due>1?"s are":" is")+" due for review.":".");
    }
    root.querySelector("#whn").innerHTML=sw.learned<3?"You've learned fewer than 3 of these topics, so they all get equal slices. As you answer questions, slices grow where you miss and shrink where you're solid.":"Each numbered slice is a unit, sized by its odds of coming up next. Misses and overdue reviews make a slice bigger.";
    root.querySelector("#whs").addEventListener("click",function(){
      var r=Math.random()*360,k=0;while(k<sec.length-1&&sec[k].a1<r)k++;
      var c=sec[k].a0+(sec[k].a1-sec[k].a0)*(0.25+Math.random()*0.5),from=rot,to=rot-(((rot%360)+360)%360)+360*4+(360-c);
      hl=-1;this.disabled=true;var b=this;
      tween(root,3200,function(x){rot=from+(to-from)*(1-Math.pow(1-x,3));draw()},function(){hl=k;draw();root.querySelector("#whn").innerHTML=info(sec[k]);b.disabled=false;b.textContent="Spin again"},1);
    });
    draw();
  },
  whichtool:function(root){
    var D={
      "mix-core":[["Percent change","Compound growth","Logs","A series (sum)"],[
        ["A coffee went from $4.00 to $4.60. How big was the rise?",0,"pct","Before and after, as a share of before."],
        ["$3,000 grows 5% a year for 12 years. What's it worth?",1,"grow","A rate applied again and again: 3,000 × 1.05¹²."],
        ["At 6% a year, how long until money triples?",2,"log","The unknown is the exponent, the number of years."],
        ["You save $200 a month for 20 years. What does it all add up to?",3,"sum","Adding up many growing payments."],
        ["Sales fell from 250 to 210 units. By what share?",0,"pct","Before and after again: (210 − 250) ÷ 250."],
        ["How many times can you halve 1,024 before you reach 1?",2,"log","Counting repeated halvings: log₂ 1,024."]]],
      "mix-risk":[["Probability","Expected value","Bayes' rule","Standard deviation"],[
        ["Two dice: what are the chances of a double six?",0,"prob","Two independent events: multiply ⅙ × ⅙."],
        ["A $5 raffle ticket has a 1-in-200 chance at $800. Worth it on average?",1,"prob","Weigh each payoff by its chance and add."],
        ["Only 2% of transactions are fraud. An alert fires. How likely is this one real?",2,"bayes","Update a base rate with new evidence."],
        ["Fund A's yearly returns bounce around far more than fund B's. How do you measure that?",3,"stat","Spread around the average."],
        ["An insurer charges $300 for a 1% chance of a $20,000 claim. Fair price?",1,"ins","The average claim is 1% × $20,000."],
        ["A test is 95% accurate and you test positive for a rare illness. Chance you have it?",2,"bayes","A rare base rate plus a test result: Bayes."]]],
      "mix-invest":[["Present value","Bond pricing","Fee drag","NPV"],[
        ["You'll receive $10,000 in 6 years. What's it worth today at 5%?",0,"tvm","Money later, brought back to now."],
        ["Interest rates jump. What happens to a bond you already own?",1,"bond","Rates up, existing bond prices down."],
        ["Fund A charges 2% a year, fund B 0.2%. What does the gap cost over 30 years?",2,"fund","A yearly fee compounds against you."],
        ["A $50,000 machine saves $12,000 a year for 6 years. Buy it?",3,"cf","Cost now, cash later, at the cost of capital."],
        ["A stock pays $2 a year forever. What's it worth at 8%?",0,"val","A perpetuity: the present value of forever."],
        ["Your 10-year bond pays 3%; new ones pay 5%. Why is yours below $1,000?",1,"bond","It must be cheaper to compete with new bonds."]]],
      "mix-money":[["Marginal tax","Mortgage payment","Opportunity cost","Estate rules"],[
        ["You withdraw $8,000 from your RRSP. How much tax?",0,"tax","RRSP money is income, taxed at your marginal rate."],
        ["$500,000 borrowed at 5% over 25 years. Monthly cost?",1,"mort","A loan paid off in equal instalments."],
        ["Pay down the mortgage, or invest an extra $500 a month?",2,"rb","Compare what each use of the money earns."],
        ["Someone dies with no will, leaving a spouse and two kids. Who gets what?",3,"est","Intestacy: the province's rules decide."],
        ["A $2,000 raise moves you into a higher bracket. Do you take home less?",0,"tax","Only the dollars above the line pay the higher rate."],
        ["Buying ties up a $150,000 down payment. What is that money costing you?",2,"rb","What it could have earned invested."]]]};
    var id=sess&&sess.lesson&&D[sess.lesson.skill]?sess.lesson.skill:null,deck,k,score,busy;
    root.innerHTML='<div class="scard" id="wtc"></div><p class="small" id="wtf"></p><div class="pre2" id="wtb"></div>';
    var card=root.querySelector("#wtc"),fb=root.querySelector("#wtf"),bt=root.querySelector("#wtb");
    function start(){
      if(id)deck=shuffle(D[id][1].map(function(c){return c.concat([D[id][0]])}));
      else{deck=[];Object.keys(D).forEach(function(x){shuffle(D[x][1]).slice(0,2).forEach(function(c){deck.push(c.concat([D[x][0]]))})});deck=shuffle(deck).slice(0,6)}
      k=0;score=0;fb.textContent="Before any arithmetic: which tool does each problem need? Tap one.";show();
    }
    function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
    function show(){
      busy=0;
      if(k>=deck.length){card.className="scard in";card.innerHTML='<span class="se">🧰</span><span><b>'+score+' of '+deck.length+'</b> right first time. <button class="link" id="wta">Play again</button></span>';bt.innerHTML="";root.querySelector("#wta").addEventListener("click",start);return}
      var c=deck[k];card.className="scard in";card.innerHTML='<span class="se">'+(k+1)+'/'+deck.length+'</span><span>'+c[0]+'</span>';
      bt.innerHTML=c[4].map(function(t,i){return '<button class="btn" data-t="'+i+'">'+t+'</button>'}).join("");
      on2(bt,"[data-t]",function(){
        if(busy)return;busy=1;var c=deck[k],v=+this.dataset.t,ui=-1;UNITS.forEach(function(u,i){if(u.id===c[2])ui=i});
        var where=ui>=0?' <span class="muted">(Unit '+(ui+1)+' · '+UNITS[ui].title+')</span>':"";
        bt.querySelector('[data-t="'+c[1]+'"]').classList.add("good");
        if(v===c[1]){score++;fb.innerHTML="<b>Yes: "+c[4][c[1]]+".</b> "+c[3]+where;seq(root,[[1500,function(){k++;show()}]])}
        else{this.classList.add("bad");card.className="scard shake";fb.innerHTML="<b>This one needs: "+c[4][c[1]]+".</b> "+c[3]+where;seq(root,[[2600,function(){k++;show()}]])}
      });
    }
    start();
  },
  flowwill:function(root){
    var will=0,married=1,key="";function kf(v){return v>=1e6?"$"+nf(v/1e6,2)+"M":"$"+U.fmt(Math.round(v/1000))+"k"}
    root.innerHTML='<div class="trio" id="flt"></div><div class="heirs" id="flh"></div><p class="small" id="fln"></p>'+slider("fle","Estate ($):",400000,2000000,50000,1200000,"")+slider("flk","Children:",0,4,1,3,"")
      +'<div class="row"><button class="btn" data-f="1" aria-pressed="true">Married</button><button class="btn" data-f="0" aria-pressed="false">Common-law</button></div>'
      +'<div class="row"><button class="btn" data-w="0" aria-pressed="true">No will</button><button class="btn" data-w="1" aria-pressed="false">Will: all to partner</button></div>';
    function press(sel,v){Array.prototype.forEach.call(root.querySelectorAll("["+sel+"]"),function(b){b.setAttribute("aria-pressed",String(+b.getAttribute(sel)===v))})}
    function draw(){
      var E=val(root,"fle"),k=val(root,"flk"),P=[],sp,kid,n;
      if(will){sp=E;kid=0;n="Your will decides: everything goes to your "+(married?"spouse":"partner")+", married or not.";}
      else if(married){sp=k===0||E<=350000?E:350000+(E-350000)*(k===1?0.5:1/3);kid=k?(E-sp)/k:0;n=k?"Ontario, no will: the spouse gets the first $350,000, then "+(k===1?"half":"a third")+" of the rest. The children share what's left.":"Ontario, no will, no children: the spouse gets everything.";}
      else{sp=0;kid=k?E/k:0;n=k?"No will: a common-law partner gets <b>nothing</b> automatically. The children split it all; the partner would have to sue for support.":"No will, no children: a common-law partner gets <b>nothing</b>. It goes to parents, then siblings.";}
      P.push([married?"💍":"🤝",married?"Spouse":"Partner",sp]);
      for(var i=0;i<k;i++)P.push([["👧","👦","🧒","👶"][i],"Child "+(i+1),kid]);
      if(!will&&!married&&!k)P.push(["👵","Relatives",E]);
      var nk=P.map(function(p){return p[1]}).join()+will+married;
      if(nk!==key){
        key=nk;
        root.querySelector("#flh").innerHTML=P.map(function(p,i){return '<div class="hcol"><i class="cdr" style="animation-delay:'+(i*160)+'ms"></i><div class="hbar"><div class="hfill" style="transition-delay:'+(i*160)+'ms"></div></div><span class="he">'+p[0]+'</span><span class="hn">'+p[1]+'</span><b class="hv"></b></div>'}).join("");
        root.querySelector("#flh").offsetWidth;
      }
      Array.prototype.forEach.call(root.querySelectorAll("#flh .hcol"),function(c,i){
        c.querySelector(".hfill").style.height=(P[i][2]/E*100)+"%";c.querySelector(".hv").textContent=P[i][2]?kf(P[i][2]):"$0";c.classList.toggle("zero",!P[i][2]);
      });
      root.querySelector("#fln").innerHTML=n;
      root.querySelector("#flt").innerHTML=trio([[kf(E),"estate"],[sp?kf(sp):"$0",married?"spouse":"partner",sp?"pos":"neg"],[k?kf(kid):"—","each child"]]);
    }
    bind(root,["fle","flk"],draw);
    on2(root,"[data-f]",function(){married=+this.dataset.f;press("data-f",married);draw()});
    on2(root,"[data-w]",function(){will=+this.dataset.w;press("data-w",will);draw()});
  },
  finaltax:function(root){
    var sp=0,A=[["📈","RRIF",350000,157500,"The whole balance is income: about 45%"],["📊","Shares",260000,37500,"Gain $150,000 (cost $110,000): half taxable at 50%"],["🛡️","TFSA",90000,0,"Tax-free"]];
    root.innerHTML='<div class="trio" id="ftt"></div><div id="ftr">'+A.map(function(a,i){return '<div class="ftrow"><span class="fte">'+a[0]+'<b>'+a[1]+'</b></span><div class="ftbar" style="width:'+(a[2]/350000*100)+'%"><i class="ftx"></i></div><span class="ftv"></span><span class="ftd">'+a[4]+'</span></div>'}).join("")+'</div><p class="small" id="ftn"></p>'
      +'<div class="row"><button class="btn" data-s="0" aria-pressed="true">Leave it to adult children</button><button class="btn" data-s="1" aria-pressed="false">Leave it to a spouse</button></div>';
    function draw(){
      var tot=0;
      Array.prototype.forEach.call(root.querySelectorAll(".ftrow"),function(r,i){var t=sp?0:A[i][3];tot+=t;r.querySelector(".ftx").style.width=(t/A[i][2]*100)+"%";r.querySelector(".ftv").innerHTML=U.money(A[i][2])+(t?' <b class="neg">−'+U.money(t)+'</b>':' <b class="pos">no tax now</b>')});
      root.querySelector("#ftt").innerHTML=trio([[U.money(tot),"tax on the final return",tot?"neg":"pos"],[U.money(700000-tot),"heirs keep"],[nf(tot/7000,0)+"%","lost"]]);
      root.querySelector("#ftn").innerHTML=sp?"Left to a spouse, the RRIF rolls into their plan and the shares' gain carries over. Nothing is taxed <b>yet</b>: it's taxed when they withdraw, sell or die.":"With no spouse, you're treated as cashing in the RRIF and selling the shares on the day you die. The red bites are the tax.";
    }
    on2(root,"[data-s]",function(){sp=+this.dataset.s;Array.prototype.forEach.call(root.querySelectorAll("[data-s]"),function(b){b.setAttribute("aria-pressed",String(+b.dataset.s===sp))});draw()});
    sp=1;draw();seq(root,[[600,function(){sp=0;draw()}]]);
  },
  lanes:function(root){
    var A=[["🏦","Bank account",80000,0,0],["📊","Investments",270000,0,0],["📈","RRSP",300000,1,1],["🛡️","TFSA",60000,1,0],["☂️","Life insurance",250000,1,0]],shown=0;
    root.innerHTML='<div class="trio" id="lnt"></div><div class="lanes" id="lnl"><div class="lh"><b>🏛️ Through the estate</b><span>probate tax · months · public</span></div><div class="lh r"><b>⚡ To a beneficiary</b><span>no probate · weeks · private</span></div>'
      +A.map(function(a,i){return '<button class="lchip" data-i="'+i+'"><span>'+a[0]+'</span>'+a[1]+'<b>$'+U.fmt(a[2]/1000)+'k</b></button>'}).join("")+'</div><p class="small" id="lnn">Tap an account to name a beneficiary on it, or to take the name off.</p>';
    function draw(){
      var c=[0,0],est=0;
      A.forEach(function(a,i){var l=a[4],el=root.querySelector('[data-i="'+i+'"]');el.style.top=(58+c[l]*50)+"px";el.style.left=l?"51%":"0";c[l]++;if(!l)est+=a[2]});
      var tax=Math.max(0,est-50000)*0.015,all=A.reduce(function(s,a){return s+a[2]},0),save=Math.max(0,all-50000)*0.015-tax,from=shown;
      tween(root,500,function(x){var v=from+(tax-from)*x;shown=v;root.querySelector("#lnt").innerHTML=trio([["$"+U.fmt(est/1000)+"k","through the estate"],[U.money(Math.round(v)),"probate tax","neg"],[U.money(Math.round(save)),"saved by beneficiaries","pos"]])});
    }
    on2(root,".lchip",function(){
      var i=+this.dataset.i,a=A[i],el=this;
      if(!a[3]){el.classList.remove("shake");void el.offsetWidth;el.classList.add("shake");root.querySelector("#lnn").textContent="A "+a[1].toLowerCase()+" in your name alone can't name a beneficiary: it goes through the estate.";return}
      a[4]=1-a[4];root.querySelector("#lnn").textContent=a[4]?a[1]+": beneficiary named. It skips the estate and probate.":a[1]+": no beneficiary, so it's paid to the estate and probated.";draw();
    });
    draw();
  },
  cottagetax:function(root){
    root.innerHTML='<div class="cot">🏡 <b>The family cottage</b>, not your principal residence</div><div id="ctr"></div>'+slider("cti","Improvements, with receipts ($):",0,200000,10000,60000,"")+'<button class="btn" id="ctp">Work it out again</button>';
    function draw(anim){
      var I=val(root,"cti"),G=680000-180000-I,R=[["Worth at death",680000,"cb"],["− Bought for",180000,"cq"],["− Improvements",I,"cq"],["= Capital gain",G,"cg"],["× ½ = taxable",G/2,"cg"],["× 50% = tax",G/4,"cx"]];
      root.querySelector("#ctr").innerHTML=R.map(function(r,i){return '<div class="ctrow'+(anim?" in":"")+'" style="animation-delay:'+(i*380)+'ms"><span>'+r[0]+'</span><div class="cttrk"><i class="'+r[2]+'" style="width:'+(r[1]/680000*100)+'%"></i></div><b>'+U.money(r[1])+'</b></div>'}).join("");
    }
    root.querySelector("#cti").addEventListener("input",function(){draw(0)});
    root.querySelector("#ctp").addEventListener("click",function(){draw(1)});
    draw(1);
  },
  fairsplit:function(root){
    var S=[
      [[450,0,0,0],[0,300,0,150],[0,0,300,150],"<b>Looks equal:</b> $450k each. Child 1 gets the cottage, child 2 the RRSP, child 3 the TFSA, and cash evens it out."],
      [[450,0,0,0],[0,165,0,150],[0,0,300,150],"<b>After tax:</b> the RRSP is taxed as income at death (about 45%, $135k). Child 2's share is really worth $315k."],
      [[450,0,0,5],[0,165,0,290],[0,0,300,155],"<b>Fixed:</b> count the RRSP after tax and share the cash to match. Everyone ends up with $455k."]],cur=-1;
    var K=["cott","rrsp","tfsa","cash"],L=["🏡 Cottage","📈 RRSP","🛡️ TFSA","💵 Cash"];
    root.innerHTML='<p class="lg">'+L.map(function(l,i){return '<span class="sw '+K[i]+'"></span>'+l}).join(" ")+'</p><div class="kids">'+[1,2,3].map(function(n){return '<div class="kid"><b class="kt"></b><div class="kst">'+K.map(function(k){return '<i class="'+k+'"></i>'}).join("")+'</div><span>Child '+n+'</span></div>'}).join("")+'</div><p class="small" id="fsn"></p>'
      +'<div class="pre3"><button class="btn" data-s="0">Looks equal</button><button class="btn" data-s="1">After tax</button><button class="btn" data-s="2">Fix it</button></div>';
    function go(s){
      cur=s;var st=S[s];
      Array.prototype.forEach.call(root.querySelectorAll(".kid"),function(kd,j){var tot=0;Array.prototype.forEach.call(kd.querySelectorAll(".kst i"),function(e,q){e.style.height=(st[j][q]*0.3)+"px";tot+=st[j][q]});kd.querySelector(".kt").textContent="$"+tot+"k";kd.classList.toggle("short",tot<450)});
      root.querySelector("#fsn").innerHTML=st[3];
      Array.prototype.forEach.call(root.querySelectorAll("[data-s]"),function(b){b.setAttribute("aria-pressed",String(+b.dataset.s===s))});
    }
    on2(root,"[data-s]",function(){root._sq=(root._sq||0)+1;go(+this.dataset.s)});
    go(0);seq(root,[[2200,function(){go(1)}],[2800,function(){go(2)}]]);
  },
  wacc:function(root){
    var rE=11,rD=6.5,PR=[["Spin-off",6.5],["Warehouse",7.5],["Store",8.8],["App",9.6],["Robots",11.5]],first=1;
    root.innerHTML='<div class="trio" id="wct"></div><div class="cap" id="wcs"></div><div id="wcg"></div>'+slider("wcd","Funded by debt:",0,70,5,40,"%")+slider("wcx","Tax rate:",0,40,1,25,"%")
      +'<p class="muted small">Equity costs 11%, debt 6.5% before tax. Each bar is a project as risky as the company, with its expected return.</p>';
    bind(root,["wcd","wcx"],function(){
      var d=val(root,"wcd")/100,t=val(root,"wcx")/100,e=1-d,ad=rD*(1-t),w=e*rE+d*ad,h="",tx="",n=0,i,BW=58;
      function Y(v){return 172-v*12}
      root.querySelector("#wcs").innerHTML='<span class="ce" style="flex:'+e+'">'+(e>=0.42?"Equity "+Math.round(e*100)+"% at 11%":Math.round(e*100)+"%")+'</span>'
        +(d>0?'<span class="cd" style="flex:'+d+'">'+(d>=0.42?"Debt "+Math.round(d*100)+"% at "+nf(ad)+"%":Math.round(d*100)+"%")+'</span>':"");
      for(i=0;i<5;i++){
        var ok=PR[i][1]>=w,x=6+i*BW,bw=BW-12;if(ok)n++;
        h+='<rect class="hb '+(ok?"ok":"no")+(first?" grow":"")+'" style="animation-delay:'+(i*120)+'ms" x="'+x+'" y="'+Y(PR[i][1])+'" width="'+bw+'" height="'+(172-Y(PR[i][1])).toFixed(1)+'" rx="4"/>'
          ;tx+='<text class="tk" x="'+(x+bw/2)+'" y="190" text-anchor="middle">'+PR[i][0]+'</text><text x="'+(x+bw/2)+'" y="'+(Y(PR[i][1])-6)+'" text-anchor="middle">'+(ok?"✓":"✗")+" "+nf(PR[i][1],1)+'</text>';
      }
      h+='<line class="hurdle" x1="2" y1="'+Y(w).toFixed(1)+'" x2="298" y2="'+Y(w).toFixed(1)+'"/>'+tx;
      first=0;
      root.querySelector("#wcg").innerHTML=svgw(300,196,"Five projects compared with the WACC hurdle line",h);
      root.querySelector("#wct").innerHTML=trio([[nf(ad)+"%","debt after tax"],[nf(w)+"%","WACC (the line)"],[n+" of 5","projects clear it",n?"pos":"neg"]]);
    });
  },
  beta:function(root){
    var N=140,t=0,m=[],last=0,i;
    root.innerHTML='<div class="trio vt" id="btt"></div><div id="btg"></div><p class="lg"><span class="sw c1"></span>The market <span class="sw c2"></span>Your stock</p>'
      +slider("btb","β (beta):",0,2,0.1,1.3,"")+'<p class="muted small">Risk-free rate 2.5%, market risk premium 6.5%.</p>';
    function mk(x){return 8*Math.sin(x)+4*Math.sin(2.3*x+1)+2*Math.sin(5.1*x+2)}
    for(i=0;i<N;i++){m.push(mk(t));t+=0.06}
    function draw(){
      var b=val(root,"btb");
      function X(i){return (i*300/(N-1)).toFixed(1)}function Y(v){return (92-v*2.7).toFixed(1)}
      var h='<line class="ax" x1="0" y1="92" x2="300" y2="92"/><text class="tk" x="2" y="86">0%</text>'
        +'<polyline class="wl1" points="'+m.map(function(v,i){return X(i)+","+Y(v)}).join(" ")+'"/><polyline class="wl2 thick" points="'+m.map(function(v,i){return X(i)+","+Y(b*v)}).join(" ")+'"/>';
      root.querySelector("#btg").innerHTML=svgw(300,184,"A stock's price swings compared with the market's",h);
      root.querySelector("#btt").innerHTML=trio([[nf(b,1),"β"],[nf(b*10,0)+"%","move per 10% market move"],[nf(2.5+6.5*b)+"%","cost of equity"]]);
    }
    function frame(ts){if(!root.isConnected)return;if(ts-last>40){last=ts;m.shift();m.push(mk(t));t+=0.06;draw()}requestAnimationFrame(frame)}
    root.querySelector("#btb").addEventListener("input",draw);draw();if(!RMOTION)requestAnimationFrame(frame);
  },
  fcfwf:function(root){
    root.innerHTML='<div id="fwg"></div><p class="eq" id="fwe"></p>'+slider("fwc","Capital spending ($k):",0,300,10,180,"")+'<button class="btn" id="fwp">Build it again</button>';
    function S(v){return (122+v*0.22).toFixed(1)}
    function draw(anim){
      var cx=val(root,"fwc"),R=[["EBIT",600,"b"],["− Tax at 25%",-150,"m"],["+ Depreciation",70,"p"],["− Capital spending",-cx,"m"],["− Working capital",-40,"m"]],run=0,h="";
      R.forEach(function(r,i){
        var a=run,b=run+r[1],y=6+i*34;run=b;
        h+='<g class="'+(anim?"wr":"")+'" style="animation-delay:'+(i*420)+'ms"><text class="tk" x="0" y="'+(y+18)+'">'+r[0]+'</text>'
          +'<rect class="w'+r[2]+'" x="'+S(Math.min(a,b))+'" y="'+y+'" width="'+(Math.abs(r[1])*0.22).toFixed(1)+'" height="26" rx="3"/>'
          +'<text x="'+(+S(Math.max(a,b))+4)+'" y="'+(y+18)+'">'+(r[1]<0?"−":i?"+":"")+Math.abs(r[1])+'</text>'
          +(i?'<line class="wc" x1="'+S(a)+'" y1="'+(y-8)+'" x2="'+S(a)+'" y2="'+y+'"/>':"")+'</g>';
      });
      h+='<g class="'+(anim?"wr":"")+'" style="animation-delay:'+(5*420)+'ms"><text class="tk b" x="0" y="'+(176+18)+'">Free cash flow</text><rect class="wt" x="'+S(0)+'" y="176" width="'+(run*0.22).toFixed(1)+'" height="26" rx="3"/>'
        +'<text x="'+(+S(run)+4)+'" y="194">'+run+'</text><line class="wc" x1="'+S(run)+'" y1="168" x2="'+S(run)+'" y2="176"/></g>';
      root.querySelector("#fwg").innerHTML=svgw(300,208,"A waterfall from EBIT down to free cash flow",h);
      root.querySelector("#fwe").innerHTML="600 − 150 + 70 − "+cx+" − 40 = <b>$"+run+"k</b>";
    }
    root.querySelector("#fwc").addEventListener("input",function(){draw(0)});
    root.querySelector("#fwp").addEventListener("click",function(){draw(1)});
    draw(1);
  },
  sorter:function(root){
    var C=[["📋","A market study you already paid for: $60k",0,"Sunk: it's spent whatever you decide."],["🏞️","Land you own that could sell for $450k",1,"Opportunity cost: using it means giving up the sale."],
      ["📉","Lost sales of your old product: $90k a year",1,"Side effect: it only happens because of the project."],["🏦","Interest on the loan that pays for it",0,"Financing: the WACC already charges for it. Counting it again double-counts."],
      ["📦","Extra inventory the project needs: $30k",1,"Working capital: cash tied up only because of the project."]],k=0,score=0,busy=0;
    root.innerHTML='<div class="bins"><div class="bin"><b>✓ Count it</b><span id="sb1"></span></div><div class="bin"><b>✗ Ignore it</b><span id="sb0"></span></div></div>'
      +'<div class="scard" id="scd"></div><p class="small" id="sfb"></p><div class="row"><button class="btn" data-v="1">Count it</button><button class="btn" data-v="0">Ignore it</button></div>';
    var card=root.querySelector("#scd"),fb=root.querySelector("#sfb");
    function show(){
      busy=0;
      if(k>=C.length){card.className="scard in";card.innerHTML='<span class="se">🎉</span><span><b>'+score+' of '+C.length+'</b> right first time. <button class="link" id="sag">Sort again</button></span>';root.querySelector("#sag").addEventListener("click",reset);return}
      card.className="scard in";card.innerHTML='<span class="se">'+C[k][0]+'</span><span>'+C[k][1]+'</span>';
    }
    function reset(){k=0;score=0;root.querySelector("#sb1").innerHTML="";root.querySelector("#sb0").innerHTML="";fb.textContent="Does it change because you do the project? Tap where it goes.";show()}
    function file(ok){
      var c=C[k];card.className="scard fly"+c[2];if(ok)fb.innerHTML="<b>Yes.</b> "+c[3];
      seq(root,[[450,function(){root.querySelector("#sb"+c[2]).insertAdjacentHTML("beforeend","<i>"+c[0]+"</i>");k++;show()}]]);
    }
    on2(root,"[data-v]",function(){
      if(busy||k>=C.length)return;busy=1;
      if(+this.dataset.v===C[k][2]){score++;file(1)}
      else{card.className="scard shake";fb.innerHTML="<b>Not quite.</b> "+C[k][3];seq(root,[[1700,function(){file(0)}]])}
    });
    reset();
  },
  payrace:function(root){
    var P=[["X",[500,500,0,0],"c2",2],["Y",[200,300,500,600],"c1",3]],T=0;
    root.innerHTML='<div class="trio" id="prt"></div><div id="prg"></div><p class="small" id="prn"></p><button class="btn" id="prb">Race again</button>';
    function cum(f,t){var s=0;for(var i=0;i<4;i++){if(t>=i+1)s+=f[i];else{s+=f[i]*Math.max(0,t-i);break}}return s}
    function Y(v){return (190-v*0.11).toFixed(1)}
    function draw(){
      var h="",v;
      for(v=0;v<=1500;v+=500)h+='<line class="gl" x1="40" y1="'+Y(v)+'" x2="296" y2="'+Y(v)+'"/><text class="tk" x="36" y="'+(+Y(v)+4)+'" text-anchor="end">'+(v?"$"+U.fmt(v):"0")+'</text>';
      P.forEach(function(p,j){
        var c=cum(p[1],T),x=60+j*90,done=T>=p[3]-1e-9;
        h+='<rect class="pr '+(done?"ok":p[2])+'" x="'+x+'" y="'+Y(c)+'" width="70" height="'+(190-Y(c)).toFixed(1)+'" rx="4"/>'
          +'<text x="'+(x+35)+'" y="'+(Y(c)-6)+'" text-anchor="middle">'+U.money(Math.round(c))+'</text><text class="tk" x="'+(x+35)+'" y="206" text-anchor="middle">Project '+p[0]+'</text>';
      });
      h+='<line class="hurdle" x1="40" y1="'+Y(1000)+'" x2="296" y2="'+Y(1000)+'"/><text class="tk" x="296" y="'+(Y(1000)-5)+'" text-anchor="end">cost $1,000</text>';
      root.querySelector("#prg").innerHTML=svgw(300,212,"Two projects collecting cash toward their cost",h);
      root.querySelector("#prt").innerHTML=trio([["Year "+nf(Math.floor(T*10+1e-6)/10,1),"so far"],[T>=2?"2 years":"…","X pays back",T>=2?"pos":""],[T>=3?"3 years":"…","Y pays back",T>=3?"pos":""]]);
    }
    function run(){
      root.querySelector("#prn").textContent="Both cost $1,000. X pays $500, $500. Y pays $200, $300, $500, $600. Who reaches the line first?";
      tween(root,6000,function(x){T=4*x;draw()},function(){root.querySelector("#prn").innerHTML="Payback crowns <b>X</b>. But Y keeps paying after the line: at 8%, X's NPV is <b>−$108</b> and Y's is <b>+$280</b>. Payback ignores everything after it."});
    }
    root.querySelector("#prb").addEventListener("click",run);draw();setTimeout(function(){if(root.isConnected&&T===0)run()},500);
  },
  lever:function(root){
    var ph=0.6,paused=0,bad=0,last=0,roa=9;
    root.innerHTML='<div class="trio" id="lvt"></div><div id="lvg"></div>'+slider("lvd","Debt per $1 of equity (D/E):",0,3,0.5,1.5,"")
      +'<div class="row"><button class="btn" id="lvp">Pause</button><button class="btn" id="lvb">Bad year</button></div><p class="muted small">Debt costs 5%. The plank is hinged at 5%: more debt makes it longer, so its tip swings further. Its height is the return.</p>';
    function Y(v){return (10+(40-v)*3.3)}
    function draw(){
      var de=val(root,"lvd"),roe=5+(roa-5)*(1+de),px=44,u=58,h="",v;
      [-20,0,20,40].forEach(function(v){h+='<line class="gl" x1="'+px+'" y1="'+Y(v)+'" x2="296" y2="'+Y(v)+'"/><text class="tk" x="38" y="'+(Y(v)+4)+'" text-anchor="end">'+nf(v,0)+'%</text>'});
      h+='<line class="ax dash" x1="'+px+'" y1="'+Y(5)+'" x2="296" y2="'+Y(5)+'"/><text class="tk" x="296" y="'+(Y(5)+15)+'" text-anchor="end">debt costs 5%</text>';
      var ex=px+u*(1+de),ey=Y(roe);
      h+='<line class="plank" x1="'+px+'" y1="'+Y(5)+'" x2="'+ex.toFixed(1)+'" y2="'+ey.toFixed(1)+'"/><polygon class="fulc" points="'+px+','+(Y(5)+4)+' '+(px-10)+','+(Y(5)+20)+' '+(px+10)+','+(Y(5)+20)+'"/>';
      h+='<circle class="d1" cx="'+(px+u)+'" cy="'+Y(roa).toFixed(1)+'" r="7"/>'+(de?'<circle class="'+(roe<0?"dn":"dg")+'" cx="'+ex.toFixed(1)+'" cy="'+ey.toFixed(1)+'" r="9"/>':"");
      h+='<text x="'+(px+u)+'" y="'+(Y(roa)-12).toFixed(1)+'" text-anchor="middle">'+(de?"ROA":"ROA = ROE")+'</text>'+(de?'<text x="'+Math.min(ex,270).toFixed(1)+'" y="'+(ey+(roe>5?-14:24)).toFixed(1)+'" text-anchor="middle">ROE</text>':"");
      root.querySelector("#lvg").innerHTML=svgw(300,230,"A plank hinged at the cost of debt: return on assets near the hinge, return on equity at the tip",h);
      root.querySelector("#lvt").innerHTML=trio([[nf(roa,1)+"%","ROA"],[nf(roe,1)+"%","ROE",roe<0?"neg":"pos"],["×"+nf(1+de,1),"the swing"]]);
    }
    function frame(ts){
      if(!root.isConnected)return;
      if(ts-last>33){var dt=last?ts-last:33;last=ts;
        if(bad)roa+=(1-roa)*0.12;else if(!paused){ph+=dt/1000*0.9;roa=5+7*Math.sin(ph)}
        draw()}
      requestAnimationFrame(frame);
    }
    root.querySelector("#lvd").addEventListener("input",draw);
    root.querySelector("#lvp").addEventListener("click",function(){paused=!paused;this.textContent=paused?"Play":"Pause"});
    root.querySelector("#lvb").addEventListener("click",function(){
      if(RMOTION){roa=1;draw();return}
      bad=1;seq(root,[[2600,function(){bad=0;ph=Math.asin(Math.max(-1,Math.min(1,(roa-5)/7)));if(Math.cos(ph)<0)ph=Math.PI-ph}]]);
    });
    draw();if(!RMOTION)requestAnimationFrame(frame);
  },
  tradeoff:function(root){
    var L=40,R=292;
    function V(D){return 100+0.25*D-40*Math.pow(D/100,3)}
    function X(D){return (L+D*(R-L)/100).toFixed(1)}function Y(v){return (196-(v-80)*5.4).toFixed(1)}
    root.innerHTML='<div class="trio" id="tot"></div><div id="tog"></div><p class="lg"><span class="sw mu"></span>No taxes or distress <span class="sw c2"></span>+ tax shield <span class="sw cg"></span>Real world</p>'
      +slider("tod","Debt ($M):",0,100,5,10,"")+'<button class="btn" id="tob">Find the sweet spot</button>';
    function draw(dx){
      var D=dx==null?val(root,"tod"):dx,h="",i,a=[],b=[];
      if(dx!=null){root.querySelector("#tod").value=Math.round(D/5)*5;root.querySelector("#todv").textContent=Math.round(D)}
      [80,90,100,110].forEach(function(v){h+='<line class="gl" x1="'+L+'" y1="'+Y(v)+'" x2="'+R+'" y2="'+Y(v)+'"/><text class="tk" x="'+(L-4)+'" y="'+(+Y(v)+4)+'" text-anchor="end">$'+v+'M</text>'});
      for(i=0;i<=100;i+=25)h+='<text class="tk" x="'+X(i)+'" y="212" text-anchor="middle">'+i+'</text>';
      for(i=0;i<=100;i+=2){a.push(X(i)+","+Y(100+0.25*i));b.push(X(i)+","+Y(V(i)))}
      h+='<line class="mm" x1="'+L+'" y1="'+Y(100)+'" x2="'+R+'" y2="'+Y(100)+'"/><polyline class="wl2" points="'+a.join(" ")+'"/><polyline class="wlg" points="'+b.join(" ")+'"/>';
      h+='<line class="drop" x1="'+X(D)+'" y1="'+Y(V(D))+'" x2="'+X(D)+'" y2="196"/><circle class="dg" cx="'+X(D)+'" cy="'+Y(V(D))+'" r="8"/>';
      root.querySelector("#tog").innerHTML=svgw(300,218,"Firm value against debt: a hump where tax savings and distress costs balance",h);
      root.querySelector("#tot").innerHTML=trio([["+$"+nf(0.25*D,1)+"M","tax shield"],["−$"+nf(40*Math.pow(D/100,3),D<30?2:1)+"M","distress costs"],["$"+nf(V(D),1)+"M","firm value","pos"]]);
    }
    root.querySelector("#tod").addEventListener("input",function(){root._tw=(root._tw||0)+1;draw()});
    root.querySelector("#tob").addEventListener("click",function(){var s=+root.querySelector("#tod").value;tween(root,1200,function(x){draw(s+(45-s)*x)})});
    draw();
  },
  buyback:function(root){
    var st;
    root.innerHTML='<div class="trio" id="bbt"></div><div class="co"><div class="biz">🏭 The business <b>$800</b></div><div class="cash" id="bbc"></div><div class="shs" id="bbs"></div></div><p class="small" id="bbn"></p>'
      +'<div class="row"><button class="btn" data-m="d">Pay a $200 dividend</button><button class="btn" data-m="b">Do a $200 buyback</button></div><button class="btn ghost" id="bbr">Start over</button>';
    function rep(s,n){var o="";for(var i=0;i<n;i++)o+=s;return o}
    function paint(){
      Array.prototype.forEach.call(root.querySelectorAll("#bbs .sh:not(.gone)"),function(e){e.textContent=U.money(Math.round(st.price))});
      root.querySelector("#bbt").innerHTML=trio([[U.money(Math.round(st.price)),"share price"],["$"+nf(80/st.n),"EPS"],[U.money(Math.round(st.price+st.cashPer)),"per share: price + cash out","pos"]]);
    }
    function reset(){
      root._sq=(root._sq||0)+1;st={n:10,price:100,cashPer:0,done:0};
      root.querySelector("#bbc").innerHTML='<span class="lbl">Cash</span>'+rep('<i class="coin">$20</i>',10);
      root.querySelector("#bbs").innerHTML='<span class="lbl">Shares</span>'+rep('<i class="sh">$100</i>',10);
      root.querySelector("#bbn").textContent="An $800 business plus $200 of cash, split into 10 shares of $100. It earns $80 a year. Tap a way to hand back the cash, then start over and try the other.";
      Array.prototype.forEach.call(root.querySelectorAll("[data-m]"),function(b){b.disabled=false});paint();
    }
    on2(root,"[data-m]",function(){
      if(st.done)return;st.done=1;var m=this.dataset.m,coins=root.querySelectorAll("#bbc .coin"),list=[];
      Array.prototype.forEach.call(root.querySelectorAll("[data-m]"),function(b){b.disabled=true});
      Array.prototype.forEach.call(coins,function(c,i){list.push([i?110:150,function(){c.classList.add("gone")}])});
      if(m==="d"){
        list.push([400,function(){tween(root,700,function(x){st.price=100-20*x;st.cashPer=20*x;paint()})}]);
        list.push([800,function(){root.querySelector("#bbn").innerHTML="Every holder got $20 a share, and each share fell from $100 to $80. Still <b>$100</b> a share in total. EPS stays $8."}]);
      }else{
        list.push([400,function(){var s=root.querySelectorAll("#bbs .sh");s[8].classList.add("gone");s[9].classList.add("gone")}]);
        list.push([600,function(){st.n=8;st.cashPer=0;paint();root.querySelector("#bbn").innerHTML="The $200 bought 2 shares at $100 from holders who wanted out, and they were cancelled. 8 shares, still <b>$100</b> each. EPS jumps to $10, yet nobody got richer."}]);
      }
      seq(root,list);
    });
    root.querySelector("#bbr").addEventListener("click",reset);reset();
  },
  vecplay:function(root){
    var G=32,X0=3*G+8,Y0=5*G+8,W=9*G+16,H=7*G+16,a=[2,1],mode="add",t=1,g="",i;
    function A(f,to,cls,lab,mid){return arr(X0+f[0]*G,Y0-f[1]*G,X0+to[0]*G,Y0-to[1]*G,cls,lab,mid)}
    for(i=-3;i<=6;i++)g+='<line class="'+(i?"gl":"ax")+'" x1="'+(X0+i*G)+'" y1="8" x2="'+(X0+i*G)+'" y2="'+(H-8)+'"/>';
    for(i=-2;i<=5;i++)g+='<line class="'+(i?"gl":"ax")+'" x1="8" y1="'+(Y0-i*G)+'" x2="'+(W-8)+'" y2="'+(Y0-i*G)+'"/>';
    root.innerHTML='<div class="trio vt" id="vpt"></div><div id="vpg"></div>'+slider("vpx","b across:",-3,4,1,1,"")+slider("vpy","b up:",-2,4,1,2,"")+slider("vpk","Stretch k:",-1,3,0.5,2,"")
      +'<div class="row"><button class="btn" id="vpa">Play a + b</button><button class="btn" id="vps">Play k × a</button></div>';
    function draw(){
      var b=[val(root,"vpx"),val(root,"vpy")],k=val(root,"vpk"),h=g,o=[0,0],tr;
      if(mode==="add"){
        var s=[a[0]+b[0],a[1]+b[1]],off=[a[0]*t,a[1]*t],u=Math.max(0,2*t-1);
        h+=A(o,b,"gh","")+A(o,a,"c1","a",1)+A(off,[off[0]+b[0],off[1]+b[1]],"c2","b",1);
        if(u>0)h+=A(o,[s[0]*u,s[1]*u],"cg",u>0.99?"a+b":"");
        tr=[[vs(a),"a"],[vs(b),"b"],[u>0.99?vs(s):"…","a + b"]];
      }else{
        var m=1+(k-1)*t;
        h+=A(o,a,"gh","")+A(o,[a[0]*m,a[1]*m],"cg",t>0.99?"k×a":"");
        tr=[[vs(a),"a"],[nf(k,1),"k"],[t>0.99?vs([a[0]*k,a[1]*k]):"…","k × a"]];
      }
      root.querySelector("#vpg").innerHTML=svgw(W,H,"Vectors drawn as arrows on a grid",h);
      root.querySelector("#vpt").innerHTML=trio(tr);
    }
    ["vpx","vpy","vpk"].forEach(function(id){root.querySelector("#"+id).addEventListener("input",function(){mode=id==="vpk"?"scale":"add";t=1;root._tw=(root._tw||0)+1;draw()})});
    root.querySelector("#vpa").addEventListener("click",function(){mode="add";tween(root,1600,function(x){t=x;draw()})});
    root.querySelector("#vps").addEventListener("click",function(){mode="scale";t=0;tween(root,1000,function(x){t=x;draw()})});
    t=0;draw();setTimeout(function(){if(root.isConnected&&t===0)tween(root,1600,function(x){t=x;draw()})},500);
  },
  pythag:function(root){
    root.innerHTML='<div class="trio" id="pyt"></div><div id="pyg"></div><p class="muted small">However you set it, the two small squares hold exactly as many tiles as the big square: across² + up² = length².</p>'+slider("pyx","Across:",1,5,1,2,"")+slider("pyy","Up:",1,5,1,3,"");
    bind(root,["pyx","pyy"],function(){
      var x=val(root,"pyx"),y=val(root,"pyy"),c2=x*x+y*y,minx=-y,maxx=x+y,miny=-x,maxy=x+y,S=Math.min(30,280/(maxx-minx),250/(maxy-miny)),
        W=(maxx-minx)*S+20,H=(maxy-miny)*S+20,h="",n=0,i,j;
      function px(X){return (10+(X-minx)*S).toFixed(1)}function py(Y){return (10+(maxy-Y)*S).toFixed(1)}
      function tile(X,Y,cls){h+='<rect class="'+cls+'" x="'+px(X)+'" y="'+py(Y)+'" width="'+(S-2).toFixed(1)+'" height="'+(S-2).toFixed(1)+'" rx="2" style="animation-delay:'+(n++*35)+'ms"/>'}
      for(j=0;j<x;j++)for(i=0;i<x;i++)tile(i+0.03,-j-0.03,"t1");
      for(j=0;j<y;j++)for(i=0;i<y;i++)tile(x+i+0.03,y-j-0.03,"t2");
      h+='<polygon class="hy" style="animation-delay:'+(n*35+150)+'ms" points="'+[[0,0],[x,y],[x-y,y+x],[-y,x]].map(function(p){return px(p[0])+","+py(p[1])}).join(" ")+'"/>';
      h+='<polygon class="tri" points="'+px(0)+","+py(0)+" "+px(x)+","+py(0)+" "+px(x)+","+py(y)+'"/>';
      h+='<text x="'+px(x/2)+'" y="'+(+py(-x/2)+5)+'" text-anchor="middle">'+(x*x)+'</text><text x="'+px(x+y/2)+'" y="'+(+py(y/2)+5)+'" text-anchor="middle">'+(y*y)+'</text>'
        +'<text class="hyt" style="animation-delay:'+(n*35+300)+'ms" x="'+px((x-y)/2)+'" y="'+(+py((x+y)/2)+5)+'" text-anchor="middle">'+c2+'</text>';
      root.querySelector("#pyg").innerHTML=svgw(W,H,"Squares on the sides of a right triangle",h);
      root.querySelector("#pyt").innerHTML=trio([[x*x,x+"² tiles"],[y*y,y+"² tiles"],[nf(Math.sqrt(c2),2),"length = √"+c2]]);
    });
  },
  dotzip:function(root){
    var cart=[["☕",3,4],["🥯",2,1.5],["🍎",5,2]];
    root.innerHTML='<div class="zip" id="dzc"></div><div class="rcpt" id="dzr"></div><div class="row"><button class="btn" id="dzgo">Ring it up again</button><button class="btn" id="dzn">New cart</button></div>';
    function cartHtml(){
      var h='<span></span>'+cart.map(function(c,i){return '<span class="zi" data-c="'+i+'">'+c[0]+'</span>'}).join("");
      h+='<span class="zl">qty</span>'+cart.map(function(c,i){return '<b class="c1t" data-c="'+i+'">'+c[1]+'</b>'}).join("");
      h+='<span class="zl">price</span>'+cart.map(function(c,i){return '<b class="c2t" data-c="'+i+'">'+U.money(c[2])+'</b>'}).join("");
      root.querySelector("#dzc").innerHTML=h;
    }
    function col(k){Array.prototype.forEach.call(root.querySelectorAll("#dzc [data-c]"),function(e){e.classList.toggle("on",+e.dataset.c===k)})}
    function play(){
      var R=root.querySelector("#dzr"),tot=0,list=[];
      R.innerHTML='<p class="rt">qty · price<b id="dzt">$0</b></p>';
      cart.forEach(function(c,i){
        list.push([i?700:350,function(){col(i)}]);
        list.push([450,function(){
          var p=c[1]*c[2],from=tot;tot+=p;
          R.querySelector(".rt").insertAdjacentHTML("beforebegin",'<p class="rl">'+c[0]+' '+c[1]+' × '+U.money(c[2])+'<b>'+U.money(p)+'</b></p>');
          tween(root,400,function(x){var e=root.querySelector("#dzt");if(e)e.textContent=U.money(Math.round((from+(tot-from)*x)*100)/100)});
        }]);
      });
      list.push([700,function(){col(-1);R.querySelector(".rt").classList.add("done")}]);
      seq(root,list);
    }
    root.querySelector("#dzgo").addEventListener("click",play);
    root.querySelector("#dzn").addEventListener("click",function(){
      var em=["☕","🥯","🍎","🥛","🍌","🧀","🥐","🍫"],pr=[1,1.25,1.5,2,2.5,3,3.5,4.5];em.sort(function(){return Math.random()-0.5});
      cart=em.slice(0,3).map(function(e){return[e,1+Math.floor(Math.random()*6),pr[Math.floor(Math.random()*pr.length)]]});cartHtml();play();
    });
    cartHtml();play();
  },
  dotangle:function(root){
    var G=36,cx=150,cy=100,W=300,H=200;function pn(x){return x<-0.004?'('+nf(x)+')':nf(x)}
    root.innerHTML='<div class="trio vt" id="dat"></div><div id="dag"></div><p class="eq" id="dae"></p>'+slider("dath","Angle of b:",0,360,5,60,"°")+'<button class="btn" id="das">Spin b all the way round</button>';
    function draw(thx){
      var th=thx==null?val(root,"dath"):thx,r=th*Math.PI/180,b=[2*Math.cos(r),2*Math.sin(r)],d=Math.round(3*b[0]*100)/100,cls=d>0?"pos":d<0?"neg":"",
        bx=cx+b[0]*G,by=cy-b[1]*G,h="";
      if(thx!=null){root.querySelector("#dath").value=Math.round(th/5)*5%360;root.querySelector("#dathv").textContent=Math.round(th)%360}
      for(var i=-4;i<=4;i++)h+='<line class="gl" x1="'+(cx+i*G)+'" y1="8" x2="'+(cx+i*G)+'" y2="'+(H-8)+'"/>';
      for(i=-3;i<=3;i++)h+='<line class="gl" x1="20" y1="'+(cy+i*G)+'" x2="'+(W-20)+'" y2="'+(cy+i*G)+'"/>';
      h+='<line class="ax" x1="20" y1="'+cy+'" x2="'+(W-20)+'" y2="'+cy+'"/>';
      h+='<line class="shadow '+cls+'" x1="'+cx+'" y1="'+cy+'" x2="'+bx.toFixed(1)+'" y2="'+cy+'"/><line class="drop" x1="'+bx.toFixed(1)+'" y1="'+by.toFixed(1)+'" x2="'+bx.toFixed(1)+'" y2="'+cy+'"/>';
      if(th%360)h+='<path class="arc" d="M'+(cx+20)+' '+cy+' A20 20 0 '+(th%360>180?1:0)+' 0 '+(cx+20*Math.cos(r)).toFixed(1)+' '+(cy-20*Math.sin(r)).toFixed(1)+'"/>';
      h+=arr(cx,cy,cx+3*G,cy,"c1","a")+arr(cx,cy,bx,by,"c2","b");
      root.querySelector("#dag").innerHTML=svgw(W,H,"Two arrows and the shadow of one on the other",h);
      root.querySelector("#dat").innerHTML=trio([[vs(b),"b"],[nf(d),"a · b",cls],[d>0?"Agree":d<0?"Disagree":"Right angle","verdict",cls]]);
      root.querySelector("#dae").innerHTML='a = [3, 0], so a · b = 3 × '+pn(b[0])+' + 0 × '+pn(b[1])+' = <b>'+nf(d)+'</b>';
    }
    root.querySelector("#dath").addEventListener("input",function(){root._tw=(root._tw||0)+1;draw()});
    root.querySelector("#das").addEventListener("click",function(){var s=+root.querySelector("#dath").value;tween(root,4500,function(x){draw(s+360*x)})});
    draw();
  },
  matscan:function(root){
    var R=[["🚀 Boom",30,1],["🙂 Normal",6,3],["💥 Crash",-40,5]],shown=[0,0,0],cur=-1;
    root.innerHTML='<div class="mx"><div class="mxr mxh"><span></span><span class="c1t">Stocks</span><span class="c2t">Bonds</span><span>R × w</span></div>'
      +R.map(function(r,i){return '<div class="mxr" data-r="'+i+'"><span class="mxl">'+r[0]+'</span><span>'+nf(r[1])+'</span><span>'+nf(r[2])+'</span><span class="mxo"><b></b><span class="trk"><i></i></span></span></div>'}).join("")
      +'</div><p class="eq" id="msv"></p><p class="eq muted small" id="mse"></p>'+slider("msw","In stocks:",0,100,5,70,"%")+'<button class="btn" id="msg">Run the matrix again</button>';
    function paint(){
      var w=val(root,"msw")/100,k=cur>=0?cur:2;
      root.querySelector("#msv").innerHTML='w = [<b class="c1t">'+nf(w)+'</b>, <b class="c2t">'+nf(1-w)+'</b>]';
      R.forEach(function(r,i){
        var row=root.querySelector('[data-r="'+i+'"]'),o=Math.round((r[1]*w+r[2]*(1-w))*10)/10,bar=row.querySelector("i"),p=Math.min(50,Math.abs(o)/40*50);
        row.classList.toggle("on",i===cur);
        bar.className=o<0?"neg":"pos";bar.style.width=shown[i]?p+"%":"0";bar.style.left=shown[i]&&o<0?(50-p)+"%":"50%";
        row.querySelector("b").textContent=shown[i]?nf(o,1)+"%":"?";
      });
      root.querySelector("#mse").textContent=shown[k]?R[k][0].slice(3)+" row · w: "+nf(R[k][1])+" × "+nf(w)+" + "+nf(R[k][2])+" × "+nf(1-w)+" = "+nf(Math.round((R[k][1]*w+R[k][2]*(1-w))*10)/10,1)+"%":"Each row gets dotted with w…";
    }
    function run(){
      var list=[];shown=[0,0,0];cur=-1;paint();
      R.forEach(function(r,i){list.push([i?900:400,function(){cur=i;paint()}]);list.push([450,function(){shown[i]=1;paint()}])});
      list.push([900,function(){cur=-1;paint()}]);seq(root,list);
    }
    root.querySelector("#msw").addEventListener("input",paint);
    root.querySelector("#msg").addEventListener("click",run);
    run();
  },
  mattrans:function(root){
    var P=[["Stretch",[2,0,0,1],"Every x doubles: the house gets twice as wide."],["Shear",[1,1,0,1],"The top slides sideways, like pushing a deck of cards."],["Rotate",[0,-1,1,0],"A quarter-turn anticlockwise. Nothing changes size."],
      ["Flip",[-1,0,0,1],"A mirror: x becomes −x."],["Squash",[1,2,0.5,1],"Both columns point the same way, so the whole plane flattens onto one line. Nothing can undo that."],["Reset",[1,0,0,1],"The identity matrix: every point stays put."]],
      M=[1,0,0,1],G=34,cx=125,cy=175,W=300,H=270,house=[[0,0],[2,0],[2,1.5],[1,2.5],[0,1.5]],door=[[0.75,0],[1.25,0],[1.25,0.9],[0.75,0.9]],base="",i;
    function T(m,p){return[cx+(m[0]*p[0]+m[1]*p[1])*G,cy-(m[2]*p[0]+m[3]*p[1])*G]}
    for(i=-7;i<=7;i++)base+='<line class="gl" x1="'+(cx+i*G)+'" y1="0" x2="'+(cx+i*G)+'" y2="'+H+'"/><line class="gl" x1="0" y1="'+(cy+i*G)+'" x2="'+W+'" y2="'+(cy+i*G)+'"/>';
    root.innerHTML='<div class="mtop"><div class="mmat" id="mtm"></div><p class="small" id="mtn"></p></div><div id="mtg"></div><p class="muted small">Blue arrow: column 1, where [1, 0] lands. Orange arrow: column 2, where [0, 1] lands.</p><div class="pre3">'
      +P.map(function(p,i){return '<button class="btn" data-p="'+i+'">'+p[0]+'</button>'}).join("")+'</div>';
    function draw(m){
      var h=base,j,p,q;
      for(j=-6;j<=6;j++){p=T(m,[j,-6]);q=T(m,[j,6]);h+='<line class="'+(j?"gt":"gt0")+'" x1="'+p[0].toFixed(1)+'" y1="'+p[1].toFixed(1)+'" x2="'+q[0].toFixed(1)+'" y2="'+q[1].toFixed(1)+'"/>';
        p=T(m,[-6,j]);q=T(m,[6,j]);h+='<line class="'+(j?"gt":"gt0")+'" x1="'+p[0].toFixed(1)+'" y1="'+p[1].toFixed(1)+'" x2="'+q[0].toFixed(1)+'" y2="'+q[1].toFixed(1)+'"/>'}
      h+='<polygon class="house" points="'+poly(house.map(function(v){return T(m,v)}))+'"/><polygon class="door" points="'+poly(door.map(function(v){return T(m,v)}))+'"/>';
      p=T(m,[1,0]);q=T(m,[0,1]);h+=arr(cx,cy,p[0],p[1],"c1","")+arr(cx,cy,q[0],q[1],"c2","");
      root.querySelector("#mtg").innerHTML=svgw(W,H,"A house drawn on a grid, moved by a matrix",h);
      root.querySelector("#mtm").innerHTML='<span class="br">[</span><span class="mg"><b class="c1t">'+nf(m[0],1)+'</b><b class="c2t">'+nf(m[1],1)+'</b><b class="c1t">'+nf(m[2],1)+'</b><b class="c2t">'+nf(m[3],1)+'</b></span><span class="br">]</span>';
    }
    function go(k){
      var from=M.slice(),to=P[k][1];root.querySelector("#mtn").innerHTML='<b>'+P[k][0]+'.</b> '+P[k][2];
      Array.prototype.forEach.call(root.querySelectorAll("[data-p]"),function(b){b.setAttribute("aria-pressed",String(+b.dataset.p===k))});
      tween(root,1000,function(t){M=from.map(function(v,i){return v+(to[i]-v)*t});draw(M)});
    }
    on2(root,"[data-p]",function(){go(+this.dataset.p)});
    draw(M);root.querySelector("#mtn").innerHTML='Tap a button: the matrix moves every point of the plane.';
    seq(root,[[700,function(){go(1)}]]);
  },
  lines2:function(root){
    var par=0,L=40,Rt=290,Tp=12,B=202;
    function sx(x){return L+x*(Rt-L)/12}function sy(y){return B-y*(B-Tp)/12}
    root.innerHTML='<div class="trio" id="l2t"></div><div id="l2g"></div><p class="lg"><span class="sw c1"></span>x + y = 12,000 <span class="sw c2"></span>return = target</p><p class="small" id="l2n"></p>'
      +slider("l2r","Target return:",2,7,0.25,4.5,"%")+'<div class="row"><button class="btn" data-m="0" aria-pressed="true">Stocks 7%, bonds 2%</button><button class="btn" data-m="1" aria-pressed="false">Both pay 7%</button></div>';
    function draw(){
      var R=val(root,"l2r"),s=7,b=par?7:2,h='<defs><clipPath id="l2c"><rect x="'+L+'" y="'+Tp+'" width="'+(Rt-L)+'" height="'+(B-Tp)+'"/></clipPath></defs>',i;
      for(i=0;i<=12;i+=2)h+='<line class="'+(i?"gl":"ax")+'" x1="'+sx(i)+'" y1="'+Tp+'" x2="'+sx(i)+'" y2="'+B+'"/><line class="'+(i?"gl":"ax")+'" x1="'+L+'" y1="'+sy(i)+'" x2="'+Rt+'" y2="'+sy(i)+'"/>'
        +(i%4?"":'<text class="tk" x="'+sx(i)+'" y="'+(B+15)+'" text-anchor="middle">'+i+'</text><text class="tk" x="'+(L-6)+'" y="'+(sy(i)+4)+'" text-anchor="end">'+i+'</text>');
      h+='<text class="tk" x="'+((L+Rt)/2)+'" y="'+(B+32)+'" text-anchor="middle">Stocks x ($k)</text><text class="tk" transform="translate(12 '+((Tp+B)/2)+') rotate(-90)" text-anchor="middle">Bonds y ($k)</text>';
      h+='<g clip-path="url(#l2c)"><line class="ln1" x1="'+sx(0)+'" y1="'+sy(12)+'" x2="'+sx(12)+'" y2="'+sy(0)+'"/>'
        +'<line class="ln2'+(par&&R===7?" same":"")+'" x1="'+sx(-1)+'" y1="'+sy((12*R+s)/b).toFixed(1)+'" x2="'+sx(13)+'" y2="'+sy((12*R-13*s)/b).toFixed(1)+'"/></g>';
      var x=12*(R-b)/(s-b),n,t;
      if(!par){
        h+='<circle class="ping" cx="'+sx(x).toFixed(1)+'" cy="'+sy(12-x).toFixed(1)+'" r="7"/><circle class="hit" cx="'+sx(x).toFixed(1)+'" cy="'+sy(12-x).toFixed(1)+'" r="6"/>';
        t=[[U.money(Math.round(x*1000)),"stocks"],[U.money(Math.round((12-x)*1000)),"bonds"],["One","answer","pos"]];
        n="Two lines, one crossing point: exactly one split earns "+nf(R)+"%.";
      }else if(R===7){t=[["Any","stocks"],["Any","bonds"],["Every","split works","pos"]];n="The same line twice: every split earns 7%, so there are infinitely many answers.";}
      else{t=[["—","stocks"],["—","bonds"],["None","no answer","neg"]];n="Parallel lines never meet: when everything pays 7%, no split earns "+nf(R)+"%.";}
      root.querySelector("#l2g").innerHTML=svgw(300,242,"Two equations drawn as lines",h);
      root.querySelector("#l2t").innerHTML=trio(t);root.querySelector("#l2n").textContent=n;
    }
    bind(root,["l2r"],draw);
    on2(root,"[data-m]",function(){par=+this.dataset.m;Array.prototype.forEach.call(root.querySelectorAll("[data-m]"),function(b){b.setAttribute("aria-pressed",String(+b.dataset.m===par))});draw()});
  },
  elim:function(root){
    root.innerHTML='<div class="el" id="elb"><div class="elr"><span class="op"></span><span>x</span><span class="ey">+ y</span><span>= 17</span></div>'
      +'<div class="elr e2"><span class="op">+</span><span>x</span><span class="ey">− y</span><span>= 5</span></div>'
      +'<div class="elr e3"><span class="op"></span><span>2x</span><span class="ey"></span><span>= 22</span></div>'
      +'<div class="elr e4"><span class="op"></span><span>x</span><span></span><span>= 11</span></div></div><p class="eq" id="eln"></p><button class="btn" id="elg">Play it again</button>';
    var box=root.querySelector("#elb"),note=root.querySelector("#eln"),
      S=[["",""],["s1","Stack them and add, column by column."],["s2","+y and −y cancel each other out!"],["s3","x + x = 2x, and 17 + 5 = 22."],["s4","Halve both sides: x = 11. Then y = 17 − 11 = 6."]];
    function play(){
      var list=[];box.className="el";note.textContent="Two equations, two unknowns: x + y = 17 and x − y = 5.";
      [500,1100,1200,1100].forEach(function(ms,i){var k=i+1;list.push([ms,function(){box.classList.add(S[k][0]);note.textContent=S[k][1]}])});
      seq(root,list);
    }
    root.querySelector("#elg").addEventListener("click",play);play();
  },
  wobble:function(root){
    var N=80,ra=[],rb=[],sa=0.16/Math.sqrt(52),sb=0.06/Math.sqrt(52),ma=0.07/52,mb=0.03/52,shock=0,last=0,i;
    root.innerHTML='<div class="trio" id="wbt"></div><div id="wbg"></div><p class="lg"><span class="sw c2"></span>Stocks (16%) <span class="sw c1"></span>Bonds (6%) <span class="sw cg"></span>Your mix</p>'
      +slider("wbw","In stocks:",0,100,5,40,"%")+slider("wbp","Correlation ρ:",-1,1,0.1,0.3,"")+'<button class="btn" id="wbs">Market shock!</button><p class="muted small">Each step is a week. All three start at 100 on the left edge.</p>';
    function rn(){var u=1-Math.random(),v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
    function tick(){
      var p=+root.querySelector("#wbp").value,z1=shock?-5:rn(),z2=rn();shock=0;
      ra.push(ma+sa*z1);rb.push(mb+sb*(p*z1+Math.sqrt(Math.max(0,1-p*p))*z2));if(ra.length>N){ra.shift();rb.shift()}
    }
    for(i=0;i<N;i++)tick();
    function draw(){
      var w=val(root,"wbw")/100,p=val(root,"wbp"),s=[[100],[100],[100]],lo=100,hi=100,k,j;
      for(k=0;k<ra.length;k++){s[0].push(s[0][k]*(1+ra[k]));s[1].push(s[1][k]*(1+rb[k]));s[2].push(s[2][k]*(1+w*ra[k]+(1-w)*rb[k]))}
      s.forEach(function(a){a.forEach(function(v){lo=Math.min(lo,v);hi=Math.max(hi,v)})});
      var pad=(hi-lo)*0.08+0.5;lo-=pad;hi+=pad;
      function Y(v){return (8+(hi-v)/(hi-lo)*164).toFixed(1)}
      var h='<line class="ax dash" x1="0" y1="'+Y(100)+'" x2="300" y2="'+Y(100)+'"/>';
      [[0,"wl2"],[1,"wl1"],[2,"wlg"]].forEach(function(c){h+='<polyline class="'+c[1]+'" points="'+s[c[0]].map(function(v,j){return (j*300/N).toFixed(1)+","+Y(v)}).join(" ")+'"/>'});
      root.querySelector("#wbg").innerHTML=svgw(300,180,"Three wiggling price lines: stocks, bonds and the mix",h);
      var avg=w*16+(1-w)*6,vol=Math.sqrt(Math.max(0,w*w*256+(1-w)*(1-w)*36+2*w*(1-w)*p*96));
      root.querySelector("#wbt").innerHTML=trio([[nf(avg,1)+"%","weighted average"],[nf(vol,1)+"%","mix's volatility"],[nf(avg-vol,1),"points saved",avg-vol>0.05?"pos":""]]);
    }
    function frame(ts){if(!root.isConnected)return;if(ts-last>120){last=ts;tick();draw()}requestAnimationFrame(frame)}
    root.querySelector("#wbw").addEventListener("input",draw);root.querySelector("#wbp").addEventListener("input",draw);
    root.querySelector("#wbs").addEventListener("click",function(){shock=1;if(RMOTION){tick();draw()}});
    draw();if(!RMOTION)requestAnimationFrame(frame);
  },


  npvprof:function(root){
    var A=[-1000,1000,200,50],B=[-1000,100,300,1050];
    function npv(c,r){return c.reduce(function(s,x,i){return s+x/Math.pow(1+r,i)},0)}
    var sa=[],sb=[];for(var k=0;k<=25;k++){sa.push(Math.round(npv(A,k/100)));sb.push(Math.round(npv(B,k/100)))}
    root.innerHTML='<div id="npg"></div>'+slider("npr","Discount rate:",0,25,1,8,"%");
    bind(root,["npr"],function(){
      var r=val(root,"npr"),a=sa[r],b=sb[r],best=Math.max(a,b)<=0?"neither":a>b?"A":"B";
      root.querySelector("#npg").innerHTML=figN({k:"line",s:[sa,sb],names:["A: fast payback","B: slow payback"],x:["0%","25%"],lo:-300,hi:500,u:"$",marks:[[0,r,""],[1,r,""]],
        note:"At "+r+"%: NPV of A "+U.money(a)+", B "+U.money(b)+". Pick "+best+". IRRs (where each line crosses $0): A 20.1%, B 15.2%. The lines cross at about 11%."});
    });
  },



  rrif:function(root){
    var T={71:5.28,72:5.40,73:5.53,74:5.67,75:5.82,76:5.98,77:6.17,78:6.36,79:6.58,80:6.82,81:7.08,82:7.38,83:7.71,84:8.08,85:8.51,86:8.99,87:9.55,88:10.21,89:10.99,90:11.92,91:13.06,92:14.49,93:16.34,94:18.79,95:20};
    function rate(a){return a<71?100/(90-a):T[Math.min(a,95)]}
    root.innerHTML='<div id="rfg"></div>'+slider("rfa","Age:",65,95,1,71,"");
    bind(root,["rfa"],function(){
      var a=val(root,"rfa"),items=[];for(var x=65;x<=95;x++)items.push([String(x),Math.round(rate(x)*100)/100]);
      var r=rate(a);
      root.querySelector("#rfg").innerHTML=figN({k:"hist",items:items,hl:a-65,vals:false,max:20,cap:"Minimum withdrawal by age (%)",
        note:"Age "+a+": at least "+U.fmt(r,2)+"% this year, "+U.money(Math.round(5000*r))+" from a $500,000 RRIF."});
    });
  },
  seqrisk:function(root){
    var R=[-20,-12,-5,3,6,8,10,12,15,18];
    function run(rs,w){var b=1e6;for(var i=0;i<25;i++){b-=w;if(b<=0)return[0,i+1];b*=1+(i<10?rs[i]:5)/100}return[Math.round(b),0]}
    root.innerHTML='<div id="sqg"></div>'+slider("sqw","Withdrawal each year ($):",20000,70000,5000,45000,"");
    bind(root,["sqw"],function(){
      var w=val(root,"sqw"),g=run(R.slice().reverse(),w),b=run(R,w);
      function lab(x){return x[1]?"ran out in year "+x[1]:U.money(x[0])+" left"}
      root.querySelector("#sqg").innerHTML=figN({k:"bars",items:[["Good years first",g[0],"fc1"],["Bad years first",b[0],"fbad"]],u:"$",lw:118,max:1800000,
        note:"$1,000,000, real returns, 25 years. Good first: "+lab(g)+". Bad first: "+lab(b)+"."});
    });
  },
  lossav:function(root){
    root.innerHTML='<div id="lag"></div>'+slider("law","Win ($), vs. losing $100:",0,300,10,150,"")+slider("lak","Losses feel ×",1,3,0.25,2,"");
    bind(root,["law","lak"],function(){
      var w=val(root,"law"),k=val(root,"lak"),ev=(w-100)/2,fe=(w-k*100)/2;
      root.querySelector("#lag").innerHTML=figN({k:"bars",items:[["In dollars",ev,ev<0?"fbad":"fgood"],["How it feels",fe,fe<0?"fbad":"fc2"]],u:"$",lw:96,max:150,zero:0.5,
        note:"A 50/50 bet. Expected value = ½ × win − ½ × 100. Feels neutral once the win reaches "+U.money(k*100)+"."});
    });
  },
  panic:function(root){
    var R=[0.25,0.15,0.12,0.08,0.10,0.07];
    root.innerHTML='<div id="pag"></div>'+slider("pak","Years the seller waits in cash:",0,5,1,1,"");
    bind(root,["pak"],function(){
      var k=val(root,"pak"),hold=6500,sold=6500;
      R.forEach(function(r,i){hold*=1+r;sold*=i<k?1.02:1+r});
      root.querySelector("#pag").innerHTML=figN({k:"bars",items:[["Held on",Math.round(hold),"fc1"],["Sold, waited "+k+(k===1?" yr":" yrs"),Math.round(sold),"fbad"]],u:"$",lw:118,max:16000,
        note:"$10,000 falls 35%, then returns +25%, +15%, +12%, +8%, +10%, +7% over six years. Cash earns 2%. Gap: "+U.money(Math.round(hold-sold))+"."});
    });
  },
  respgrow:function(root){
    root.innerHTML='<div id="rgg"></div>'+slider("rgc","Put in each year ($):",0,5000,100,2500,"")+slider("rgr","Return:",0,8,0.5,5,"%");
    bind(root,["rgc","rgr"],function(){
      var c=val(root,"rgc"),r=val(root,"rgr")/100,bal=0,gr=0;
      for(var age=0;age<18;age++){var g=Math.min(0.2*c,500,7200-gr);gr+=g;bal=(bal+c+g)*(1+r)}
      var put=c*18,grow=bal-put-gr;
      root.querySelector("#rgg").innerHTML=figN({k:"bars",items:[["You put in",Math.round(put),"fc1"],["Grants",Math.round(gr),"fgood"],["Growth",Math.round(grow),"fc2"]],u:"$",lw:84,max:130000,note:"At age 18: "+U.money(Math.round(bal))+" in total. Grant: 20% up to $500 a year, $7,200 lifetime."});
    });
  },
  rdspmatch:function(root){
    root.innerHTML='<div id="rdg"></div>'+slider("rdc","Put in this year ($):",0,2500,50,900,"");
    bind(root,["rdc"],function(){
      var c=val(root,"rdc"),lo=3*Math.min(c,500)+2*Math.min(Math.max(c-500,0),1000),hi=Math.min(c,1000);
      root.querySelector("#rdg").innerHTML=figN({k:"bars",items:[["You put in",c,"fc1"],["Grant, lower income",lo,"fgood"],["Grant, higher income",hi,"fc2"]],u:"$",lw:140,max:3500,note:"Lower income: 300% on the first $500, then 200% on the next $1,000. Higher income: 100% on the first $1,000."});
    });
  },
  fxret:function(root){
    root.innerHTML='<div id="fxg"></div>'+slider("fxr","US stocks, in US$:",-20,30,1,7,"%")+slider("fxf","US$ vs. C$:",-15,15,1,-4,"%")+'<p class="muted small">Hedging cost: about 0.3% a year.</p>';
    bind(root,["fxr","fxf"],function(){
      var r=val(root,"fxr")/100,f=val(root,"fxf")/100,un=((1+r)*(1+f)-1)*100,he=r*100-0.3;
      root.querySelector("#fxg").innerHTML=figN({k:"bars",items:[["Unhedged",r2w(un),un<0?"fbad":"fc1"],["Hedged",r2w(he),he<0?"fbad":"fc2"]],u:"%",dp:1,lw:84,max:Math.max(10,Math.abs(un),Math.abs(he)),note:"Your return in Canadian dollars. Unhedged = (1 + stock return) × (1 + US$ move) − 1."});
    });
    function r2w(x){return Math.round(x*10)/10}
  },
  deduct:function(root){
    root.innerHTML='<div id="ddg"></div>'+slider("ddp","Chance of a claim each year:",0,50,1,10,"%")+'<p class="muted small">Option A: $500 deductible, $1,450 a year. Option B: $2,500 deductible, $1,100 a year.</p>';
    bind(root,["ddp"],function(){
      var p=val(root,"ddp")/100,a=1450+p*500,b=1100+p*2500;
      root.querySelector("#ddg").innerHTML=figN({k:"bars",items:[["A: $500",Math.round(a),a<=b?"fgood":"fc1"],["B: $2,500",Math.round(b),b<a?"fgood":"fc1"]],u:"$",dp:0,lw:80,max:2400,note:"Expected yearly cost (premium + chance × deductible). Break-even: a claim in 17.5% of years. Worst year: A $1,950, B $3,600."});
    });
  },
  rentbuy:function(root){
    root.innerHTML='<div class="trio" id="rbt"></div><div id="rbg"></div>'+slider("rbp","Home price ($k):",300,1500,25,700)+slider("rbr","Rent for a similar home ($):",1000,5000,50,2900)+slider("rbg2","Home price growth:",0,6,0.5,3,"%")+slider("rbi","Investment return:",2,10,0.5,6,"%")+slider("rby","Years you stay:",1,30,1,10)
      +'<p class="muted small">20% down, 4.5% mortgage over 25 years, 1.5% closing costs, 5% to sell, 2% a year tax and upkeep, rent rising 2.5% a year. Whoever pays less each month invests the difference.</p>';
    bind(root,["rbp","rbr","rbg2","rbi","rby"],function(){
      var P=val(root,"rbp")*1000,R0=val(root,"rbr"),g=Math.pow(1+val(root,"rbg2")/100,1/12)-1,ri=Math.pow(1+val(root,"rbi")/100,1/12)-1,Y=val(root,"rby");
      var D=0.2*P,L=P-D,mi=0.045/12,n=300,pmt=L*mi/(1-Math.pow(1+mi,-n)),bal=L,V=P,rent=R0,rp=D+0.015*P,op=0,buy=[0.95*P-L-0.015*P*0],rentNW=[rp],t;
      buy[0]=0.95*P-L;
      for(t=1;t<=360;t++){
        V*=1+g;var pay=t<=n?pmt:0;if(t<=n){bal=bal*(1+mi)-pmt;if(bal<0)bal=0}
        var own=pay+0.02*V/12;if(t>1&&(t-1)%12===0)rent*=1.025;
        rp*=1+ri;op*=1+ri;var d=own-rent;if(d>0)rp+=d;else op-=d;
        if(t%12===0){buy.push(V*0.95-bal+op);rentNW.push(rp)}}
      var k=Math.round(Y),be=-1;for(t=1;t<=30;t++)if(buy[t]>=rentNW[t]){be=t;break}
      function k$(v){return Math.abs(v)>=1e6?"$"+U.fmt(v/1e6,2)+"M":"$"+U.fmt(v/1000,0)+"k"}
      root.querySelector("#rbg").innerHTML=MT.fig({k:"line",s:[buy,rentNW],u:"$",dp:0,lo:Math.min(0,Math.min.apply(null,buy)),x:["Now","30 years"],marks:[[0,k,""],[1,k,""]],names:["Buy","Rent and invest"]});
      root.querySelector("#rbt").innerHTML='<span><b class="'+(buy[k]>=rentNW[k]?"pos":"")+'">'+k$(buy[k])+'</b>buy, after '+k+' yr</span><span><b class="'+(rentNW[k]>buy[k]?"pos":"")+'">'+k$(rentNW[k])+'</b>rent, after '+k+' yr</span><span><b>'+(be<0?"never":"year "+be)+'</b>buying pulls ahead</span>';
    });
  },
  minpay:function(root){
    root.innerHTML='<div id="mpg"></div>'+slider("mpb","Balance ($):",500,10000,250,3500)+slider("mpp","Minimum (% of balance):",1,5,0.5,3,"%")+slider("mpf","Your fixed payment ($):",25,600,5,100)+'<p class="muted small">At 19.99%. The minimum is never below $10.</p>';
    function run(B,pct,fixed){var b=B,m=0,int=0,path=[B];while(b>0.005&&m<1200){var i=b*19.99/1200;int+=i;b+=i;var p=fixed||Math.max(b*pct/100,10);if(p<=i&&fixed)return[Infinity,Infinity,path];b-=Math.min(p,b);m++;if(m%6===0||b<=0.005)path.push(Math.max(0,b))}return[m,int,path]}
    bind(root,["mpb","mpp","mpf"],function(){
      var B=val(root,"mpb"),a=run(B,val(root,"mpp"),0),f=run(B,0,val(root,"mpf"));
      function yrs(m){return m===Infinity?"never":m<24?m+" mo":U.fmt(m/12,1)+" yrs"}
      var n=Math.max(a[2].length,f[2].length),pad=function(p){p=p.slice();while(p.length<n)p.push(0);return p};
      root.querySelector("#mpg").innerHTML='<div class="trio"><span><b class="neg">'+yrs(a[0])+'</b>minimum only</span><span><b class="pos">'+yrs(f[0])+'</b>fixed payment</span><span><b>'+(f[1]===Infinity?"—":"$"+U.fmt(a[1]-f[1],0))+'</b>interest saved</span></div>'
        +MT.fig({k:"line",s:[pad(a[2]),f[0]===Infinity?(function(){var o=[];for(var k=0;k<n;k++)o.push(B);return o})():pad(f[2])],u:"$",dp:0,lo:0,hi:B,x:["Now",yrs(Math.max(a[0],f[0]===Infinity?a[0]:f[0]))],names:["Minimum only","Fixed payment"]});
    });
  },
  debtpay:function(root){
    root.innerHTML='<div class="trio" id="pyt"></div><div id="pyg"></div>'+slider("pyb","Balance ($):",1000,30000,500,5000)+slider("pyr","Interest rate:",0,30,0.5,18,"%")+slider("pyp","Monthly payment ($):",25,1500,25,150);
    bind(root,["pyb","pyr","pyp"],function(){
      var B=val(root,"pyb"),r=val(root,"pyr")/1200,P=val(root,"pyp"),b=B,m=0,int=0,path=[B];
      while(b>0.005&&m<600){var i=b*r;int+=i;b=b+i-P;m++;if(m%3===0||b<=0)path.push(Math.max(0,b));if(b>B*3)break}
      var never=b>0.005;
      root.querySelector("#pyg").innerHTML=MT.fig({k:"line",s:[path.length>1?path:[B,B]],u:"$",dp:0,lo:0,hi:Math.max.apply(null,path),x:["Now",never?"50 years":(m<24?m+" months":U.fmt(m/12,1)+" years")]});
      root.querySelector("#pyt").innerHTML=never?'<span><b class="neg">Never</b>paid off</span><span><b>$'+U.fmt(B*r,2)+'</b>interest a month</span><span><b class="neg">$'+U.fmt(P,0)+'</b>your payment</span>'
        :'<span><b>'+m+'</b>months</span><span><b>$'+U.fmt(int,0)+'</b>total interest</span><span><b>$'+U.fmt(B+int,0)+'</b>total paid</span>';
    });
  },
  aval:function(root){
    root.innerHTML='<div id="avg"></div>'+slider("avx","Extra each month ($):",0,600,50,200)+'<p class="muted small">Card $4,000 at 22% (min $100). Car loan $12,000 at 7% (min $300). Line of credit $1,500 at 11% (min $50).</p>';
    function sim(extra,order){var d=[[4000,22,100],[12000,7,300],[1500,11,50]],m=0,int=0;
      while(d.some(function(x){return x[0]>0.005})&&m<600){m++;var pool=extra;
        d.forEach(function(x){if(x[0]>0){var i=x[0]*x[1]/1200;x[0]+=i;int+=i}});
        d.forEach(function(x){if(x[0]<=0){pool+=x[2];return}var p=Math.min(x[2],x[0]);x[0]-=p;pool+=x[2]-p});
        order.forEach(function(k){var x=d[k];if(x[0]<=0||pool<=0)return;var p=Math.min(pool,x[0]);x[0]-=p;pool-=p})}
      return[m,int]}
    bind(root,["avx"],function(){
      var X=val(root,"avx"),a=sim(X,[0,2,1]),s=sim(X,[2,0,1]);
      root.querySelector("#avg").innerHTML=figN({k:"bars",items:[["Avalanche",Math.round(a[1]),"fgood"],["Snowball",Math.round(s[1]),"fc2"]],u:"$",dp:0,lw:84,note:"Total interest. Debt-free in "+a[0]+" months (avalanche) vs "+s[0]+" (snowball)."});
    });
  },
  rrmix:function(root){
    root.innerHTML='<div class="trio" id="rxt"></div><div id="rxg"></div>'+slider("rxw","In the stock fund:",0,200,10,100,"%")+'<p class="muted small">Stock fund: expected 8%, volatility 16%. GICs and borrowing: 3%. Over 100% means borrowing to invest. Bad year: return − 2 × volatility, about 1 year in 40.</p>';
    bind(root,["rxw"],function(){
      var w=val(root,"rxw")/100,R=3+w*5,s=16*w;
      root.querySelector("#rxg").innerHTML=MT.fig({k:"rr",pts:Math.abs(s-16)<4?[["GICs",0,3,"fmuted"],["You: all stocks",s,R,"fdot2"]]:[["GICs",0,3,"fmuted"],["Stocks",16,8],["You",s,R,"fdot2"]],line:[[0,3],[34,13.625]],xmax:35,ymax:14});
      root.querySelector("#rxt").innerHTML='<span><b>'+U.fmt(R,1)+'%</b>expected return</span><span><b>'+U.fmt(s,1)+'%</b>volatility</span><span><b class="'+(R-2*s<0?"neg":"")+'">'+(R-2*s<0?"−":"+")+U.fmt(Math.abs(R-2*s),1)+'%</b>bad year</span>';
    });
  },
  bigo:function(root){
    root.innerHTML='<label class="sl"><span class="sll">Input size n: <b id="bgnv"></b></span><input type="range" id="bgn" min="1" max="9" step="1" value="3"></label><div id="bgg"></div><p class="muted small">At 1 billion steps a second. Bars use a log scale: each notch is 10× more.</p>';
    var L2=Math.log(2)/Math.LN10,C=[["O(1)",function(){return 0}],["O(log n)",function(e){return Math.log(e*Math.LN10/Math.LN2)/Math.LN10}],["O(n)",function(e){return e}],["O(n log n)",function(e){return e+Math.log(e/L2)/Math.LN10}],["O(n²)",function(e){return 2*e}],["O(2ⁿ)",function(e){return Math.pow(10,e)*L2}]];
    function human(l){ /* l = log10 of seconds */
      if(l>17.6)return"> age of universe";var s=Math.pow(10,l);
      if(s<1e-6)return"< 1 µs";if(s<1e-3)return U.fmt(s*1e6,0)+" µs";if(s<1)return U.fmt(s*1e3,0)+" ms";if(s<60)return U.fmt(s,s<10?1:0)+" s";
      if(s<3600)return U.fmt(s/60,0)+" min";if(s<86400)return U.fmt(s/3600,0)+" hours";if(s<3.15e7)return U.fmt(s/86400,0)+" days";
      var y=s/3.15e7;return y<1e6?U.fmt(y,0)+" years":U.fmt(y/1e6,0)+" million years";}
    function draw(){
      var e=+root.querySelector("#bgn").value,n=Math.pow(10,e),h="",W=320,rowh=34,x0=86,bw=W-x0-124;
      root.querySelector("#bgnv").textContent=e<=6?U.fmt(n):"10"+["","¹","²","³","⁴","⁵","⁶","⁷","⁸","⁹"][e]+" ("+["","","","","","","","10 million","100 million","1 billion"][e]+")";
      C.forEach(function(c,k){var l=c[1](e),y=6+k*rowh,ls=l-9,w=Math.max(3,bw*Math.min(l,20)/20),slow=ls>Math.log(60)/Math.LN10;
        h+='<text x="'+(x0-6)+'" y="'+(y+19)+'" class="flbl" text-anchor="end">'+c[0]+'</text><rect x="'+x0+'" y="'+(y+5)+'" width="'+w.toFixed(1)+'" height="20" rx="4" class="'+(slow?"fbad":"fc1")+'"/><text x="'+(W-2)+'" y="'+(y+20)+'" class="fval sm" text-anchor="end">'+human(ls)+'</text>'});
      root.querySelector("#bgg").innerHTML='<svg class="chart fig" viewBox="0 0 320 '+(C.length*rowh+10)+'" role="img" aria-label="Run time for each growth rate">'+h+'</svg>';
    }
    root.querySelector("#bgn").addEventListener("input",draw);draw();
  },
  mcdice:function(root){
    root.innerHTML='<div class="trio" id="mdt"></div><div id="mdg"></div>'
      +'<div class="row"><button class="btn" data-n="10">Roll 10</button><button class="btn" data-n="100">Roll 100</button><button class="btn" data-n="1000">Roll 1,000</button></div><button class="btn ghost" id="mdr">Start over</button>';
    var c=[],n=0,i;for(i=0;i<11;i++)c.push(0);
    function draw(){
      root.querySelector("#mdg").innerHTML=MT.fig({k:"hist",items:c.map(function(v,k){return[String(k+2),n?v/n*100:0]}),u:"%",dp:0,hl:5,max:n?Math.max(20,Math.max.apply(null,c)/n*100):20,vals:false,cap:"Share of rolls giving each total of two dice"});
      root.querySelector("#mdt").innerHTML='<span><b>'+U.fmt(n)+'</b>rolls</span><span><b>'+(n?U.fmt(c[5]/n*100,1)+"%":"—")+'</b>sevens so far</span><span><b>16.7%</b>exact answer</span>';
    }
    Array.prototype.forEach.call(root.querySelectorAll("[data-n]"),function(b){b.addEventListener("click",function(){
      for(var j=0;j<+b.dataset.n;j++){c[Math.floor(Math.random()*6)+Math.floor(Math.random()*6)]++;n++}draw()})});
    root.querySelector("#mdr").addEventListener("click",function(){for(i=0;i<11;i++)c[i]=0;n=0;draw()});
    draw();
  },
  mcfan:function(root){
    root.innerHTML='<div class="trio" id="mft"></div><div id="mfg"></div>'+slider("mfr","Average return:",0,12,0.5,7,"%")+slider("mfv","Ups and downs (volatility):",0,30,1,15,"%")+slider("mfy","Years:",5,40,1,30)+'<button class="btn" id="mfa">Run again</button><p class="muted small">$10,000 invested, 500 simulated futures. 40 are drawn; the bold line is the median.</p>';
    function rn(){var u=1-Math.random(),v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
    function draw(){
      var r=val(root,"mfr")/100,v=val(root,"mfv")/100,Y=val(root,"mfy"),P=[],ends=[],k,y,med=[];
      for(k=0;k<500;k++){var p=[10000],x=10000;for(y=0;y<Y;y++){x*=Math.max(0.05,1+r+v*rn());p.push(x)}P.push(p);ends.push(x)}
      for(y=0;y<=Y;y++){var col=P.map(function(p){return p[y]}).sort(function(a,b){return a-b});med.push(col[250])}
      ends.sort(function(a,b){return a-b});
      var hi=Math.max(ends[Math.floor(ends.length*0.95)],20000),st=Math.pow(10,Math.floor(Math.log(hi)/Math.LN10));hi=Math.ceil(hi/st*2)/2*st;var loss=ends.filter(function(e){return e<10000}).length/5;
      root.querySelector("#mfg").innerHTML=MT.fig({k:"paths",s:P.slice(0,40),hl:med,lo:0,hi:hi,u:"$",ref:[10000],x:["Now",Y+" years"]});
      root.querySelector("#mft").innerHTML='<span><b>$'+U.fmt(ends[250],0)+'</b>median result</span><span><b>$'+U.fmt(ends[50],0)+'</b>worst 1 in 10</span><span><b>'+U.fmt(loss,1)+'%</b>end below $10k</span>';
    }
    bind(root,["mfr","mfv","mfy"],draw);root.querySelector("#mfa").addEventListener("click",draw);
  },
  mcret:function(root){
    root.innerHTML='<div class="trio" id="mrt"></div><div id="mrg"></div>'+slider("mrw","Spend a year ($k):",20,80,1,45)+slider("mrr","Average real return:",0,8,0.5,5,"%")+slider("mrv","Ups and downs (volatility):",0,20,1,12,"%")+'<button class="btn" id="mra">Run again</button><p class="muted small">$1,000,000 at the start, 30 years, 500 simulated futures. Red paths ran out of money.</p>';
    function rn(){var u=1-Math.random(),v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
    function draw(){
      var w=val(root,"mrw")*1000,r=val(root,"mrr")/100,v=val(root,"mrv")/100,P=[],ok=0,ends=[],bad=[],k,y;
      for(k=0;k<500;k++){var x=1e6,p=[x];for(y=0;y<30;y++){x=Math.max(0,(x-w)*(1+r+v*rn()));if(x<1)x=0;p.push(x)}P.push(p);ends.push(x);if(x>0)ok++;else if(k<40)bad.push(k)}
      ends.sort(function(a,b){return a-b});
      root.querySelector("#mrg").innerHTML=MT.fig({k:"paths",s:P.slice(0,40),bad:bad,lo:0,hi:3e6,u:"$",ref:[1e6],x:["Retire","30 years"]});
      root.querySelector("#mrt").innerHTML='<span><b class="'+(ok>=450?"pos":ok<375?"neg":"")+'">'+U.fmt(ok/5,1)+'%</b>never ran out</span><span><b>'+(ends[250]>=1e6?"$"+U.fmt(ends[250]/1e6,2)+"M":"$"+U.fmt(ends[250]/1000,0)+"k")+'</b>median left</span><span><b>'+(w/10000).toFixed(1)+'%</b>spending rate</span>';
    }
    bind(root,["mrw","mrr","mrv"],draw);root.querySelector("#mra").addEventListener("click",draw);
  },
  bayes:function(root){
    root.innerHTML='<div class="trio" id="byt"></div><div id="byg"></div>'+slider("byb","Base rate (really fraud):",1,50,1,4,"%")+slider("bys","Flags real fraud:",50,100,1,85,"%")+slider("byf","Flags honest by mistake:",0,30,1,7,"%");
    bind(root,["byb","bys","byf"],function(){
      var b=val(root,"byb")/100,s=val(root,"bys")/100,f=val(root,"byf")/100,tp=1000*b*s,fp=1000*(1-b)*f,post=tp+fp?tp/(tp+fp):0;
      root.querySelector("#byg").innerHTML=MT.fig({k:"grid",total:1000,cols:40,n:Math.round(tp),n2:Math.round(fp),cap:"1,000 transactions: blue real, orange false"});
      root.querySelector("#byt").innerHTML='<span><b>'+Math.round(tp)+'</b>real flags</span><span><b>'+Math.round(fp)+'</b>false alarms</span><span><b>'+U.fmt(post*100,1)+'%</b>of flags are real</span>';
    });
  },
  gordon:function(root){
    root.innerHTML='<div class="trio" id="gdt"></div><svg class="chart" viewBox="0 0 320 180" id="gdc" role="img" aria-label="Share value against dividend growth"></svg>'+slider("gdd","Next dividend ($):",0.5,5,0.02,2.5)+slider("gdr","Required return:",4,14,0.5,9,"%")+slider("gdg","Dividend growth:",0,7,0.25,3.5,"%");
    var svg=root.querySelector("#gdc"),W=260,H=140,x0=48,y0=150;
    bind(root,["gdd","gdr","gdg"],function(){
      var d=val(root,"gdd"),r=val(root,"gdr")/100,g=val(root,"gdg")/100,ok=r-g>0.0049,v=ok?d/(r-g):Infinity,top=Math.max(150,Math.min(400,ok?v*1.3:400)),pts=[];
      function px(x){return x0+W*x/0.07}function py(p){return y0-H*Math.min(p,top)/top}
      for(var x=0;x<=0.07001;x+=0.0025){if(r-x>0.0049)pts.push([px(x),py(d/(r-x))])}
      svg.innerHTML='<line x1="'+x0+'" x2="'+(x0+W)+'" y1="'+y0+'" y2="'+y0+'" class="axis"/><text x="'+(x0-4)+'" y="'+(y0-H+4)+'" class="lbl" text-anchor="end">$'+Math.round(top)+'</text><text x="'+(x0-4)+'" y="'+(y0+4)+'" class="lbl" text-anchor="end">$0</text>'
        +(r<=0.07?'<line x1="'+px(r)+'" x2="'+px(r)+'" y1="'+(y0-H)+'" y2="'+y0+'" class="base"/><text x="'+px(r)+'" y="'+(y0-H-4)+'" class="lbl" text-anchor="middle">g = r</text>':'')
        +'<polyline class="l1" points="'+poly(pts)+'"/>'+(ok&&v<=top?'<circle cx="'+px(g)+'" cy="'+py(v)+'" r="6" class="pt2"/>':'')
        +'<text x="'+x0+'" y="168" class="lbl">0% growth</text><text x="'+(x0+W)+'" y="168" class="lbl" text-anchor="end">7%</text>';
      root.querySelector("#gdt").innerHTML='<span><b>'+(ok?U.money(Math.round(v*100)/100):"∞")+'</b>value</span><span><b>'+U.fmt((r-g)*100,2)+'%</b>r − g</span><span><b>'+(ok?U.fmt(d/v*100,2)+"%":"–")+'</b>dividend yield</span>';
    });
  },
  compfreq:function(root){
    var F=[[1,"yearly"],[2,"twice a year"],[4,"quarterly"],[12,"monthly"],[52,"weekly"],[365,"daily"],[0,"continuously"]];
    root.innerHTML='<div class="trio" id="cft"></div><div id="cff"></div>'+slider("cfr","Stated rate:",1,30,1,9,"%")+slider("cfn","Compounding:",0,6,1,3)+'<p class="muted small" id="cfl"></p>';
    bind(root,["cfr","cfn"],function(){
      var r=val(root,"cfr")/100,k=val(root,"cfn"),fr=F[k];root.querySelector("#cfnv").textContent=fr[1];
      function ear(n){return n?Math.pow(1+r/n,n)-1:Math.exp(r)-1}
      root.querySelector("#cff").innerHTML='<p class="muted small" style="margin:6px 0 0">Extra earned over the stated '+U.fmt(r*100,0)+'%:</p>'+MT.fig({k:"bars",items:F.map(function(f,i){return[f[1],(ear(f[0])-r)*100,i===k?"fc2":"fc1"]}),u:"%",dp:3,lw:96,max:(ear(0)-r)*100||1});
      root.querySelector("#cft").innerHTML='<span><b>'+U.fmt(r*100,0)+'%</b>stated</span><span><b>'+U.fmt(ear(fr[0])*100,3)+'%</b>effective</span><span><b>'+(fr[0]?fr[0]:"∞")+'</b>times a year</span>';
      root.querySelector("#cfl").textContent=fr[0]?"Each period adds "+U.fmt(r*100/fr[0],4)+"% to the balance.":"The limit: e to the power "+r.toFixed(2)+", minus 1.";
    });
  },
  income:function(root){
    root.innerHTML='<div class="trio" id="ict"></div><div id="icf"></div>'+slider("icr","Revenue ($M):",200,2000,50,1000)+slider("icc","Cost of goods:",20,80,1,55,"% of sales")+slider("ice","Operating expenses ($M):",0,800,10,250)+'<p class="muted small">Interest $10M, tax 25%.</p>';
    bind(root,["icr","icc","ice"],function(){
      var R=val(root,"icr"),C=R*val(root,"icc")/100,X=val(root,"ice"),pre=R-C-X-10,T=Math.max(0,pre*0.25),N=pre-T;
      root.querySelector("#icf").innerHTML=MT.fig({k:"wf",items:[["Revenue",R],["Cost of goods",-C],["Expenses",-X],["Interest",-10],["Tax",-T]],total:"Net income",u:"$",dp:0});
      root.querySelector("#ict").innerHTML='<span><b>'+U.fmt((R-C)/R*100,0)+'%</b>gross margin</span><span><b>'+U.fmt((R-C-X)/R*100,1)+'%</b>operating margin</span><span><b class="'+(N<0?"neg":"")+'">'+U.fmt(N/R*100,1)+'%</b>net margin</span>';
    });
  },
  nestegg:function(root){
    root.innerHTML='<div class="trio" id="net"></div><svg class="chart" viewBox="0 0 320 180" id="nec" role="img" aria-label="Retirement savings balance over 40 years"></svg>'+slider("nes","Spend a year ($k):",20,80,1,40)+slider("ner","Real return:",0,6,0.5,2,"%")+'<p class="muted small">Starting with $1,000,000.</p>';
    var svg=root.querySelector("#nec"),W=270,H=145,x0=44,y0=160,X=1000000;
    bind(root,["nes","ner"],function(){
      var w=val(root,"nes")*1000,r=val(root,"ner")/100,b=X,pts=[[x0,y0-H*b/(2*X)]],last=null;
      for(var y=1;y<=40;y++){b=b*(1+r)-w;if(b<=0&&last===null)last=y;b=Math.max(b,0);pts.push([x0+W*y/40,y0-H*Math.min(b,2*X)/(2*X)])}
      svg.innerHTML='<line x1="'+x0+'" x2="'+(x0+W)+'" y1="'+y0+'" y2="'+y0+'" class="axis"/><line x1="'+x0+'" x2="'+(x0+W)+'" y1="'+(y0-H/2)+'" y2="'+(y0-H/2)+'" class="base"/><text x="'+(x0-4)+'" y="'+(y0-H/2+4)+'" class="lbl" text-anchor="end">$1M</text><text x="'+(x0-4)+'" y="'+(y0-H+4)+'" class="lbl" text-anchor="end">$2M</text>'
        +'<polyline class="l1" points="'+poly(pts)+'"/><text x="'+x0+'" y="174" class="lbl">Retire</text><text x="'+(x0+W)+'" y="174" class="lbl" text-anchor="end">40 yrs</text>';
      root.querySelector("#net").innerHTML='<span><b>'+U.fmt(w/X*100,1)+'%</b>withdrawal rate</span><span><b>'+(last?last+" yrs":"40+ yrs")+'</b>money lasts</span><span><b>'+U.money(Math.round(b/1000)*1000)+'</b>left at 40 yrs</span>';
    });
  },
  cpp:function(root){
    root.innerHTML='<div class="trio" id="cpt"></div><div class="bars" id="cpb"></div>'+slider("cpa","Start CPP at age:",60,70,1,65)+'<p class="muted small">$1,000 a month at 65. Totals ignore inflation increases and investment returns.</p>';
    bind(root,["cpa"],function(){
      var a=val(root,"cpa"),m=1000*(a<65?1-0.006*(65-a)*12:1+0.007*(a-65)*12),h="",ages=[75,85,95],T=ages.map(function(x){return Math.max(0,(x-a)*12*m)}),mx=(95-60)*12*1420;
      ages.forEach(function(x,k){h+='<div class="barrow"><span>Total by '+x+'</span><i style="width:'+(T[k]/mx*100)+'%"></i><b>$'+U.fmt(T[k]/1000,0)+'k</b></div>'});
      root.querySelector("#cpb").innerHTML=h;
      root.querySelector("#cpt").innerHTML='<span><b>'+U.money(Math.round(m))+'</b>a month</span><span><b>'+U.signed(Math.round((m/1000-1)*100))+'</b>vs. at 65</span><span><b>'+U.money(Math.round(m*12))+'</b>a year</span>';
    });
  },
  amort:function(root){
    root.innerHTML='<div class="trio" id="amt"></div><svg class="chart" viewBox="0 0 320 180" id="amc" role="img" aria-label="Interest and principal paid each year"></svg><div class="legend"><span class="k2">Interest</span><span class="k1">Principal</span></div>'
      +slider("aml","Loan ($k):",100,1000,50,400)+slider("amr","Rate:",1,9,0.25,5,"%")+slider("amy","Years:",10,30,1,25);
    var svg=root.querySelector("#amc"),W=280,H=150,x0=30,y0=160;
    bind(root,["aml","amr","amy"],function(){
      var L=val(root,"aml")*1000,r=val(root,"amr")/100,n=val(root,"amy"),i=r/12,m=L*i/(1-Math.pow(1+i,-n*12)),b=L,TI=0,h='',bw=W/n;
      for(var y=0;y<n;y++){var I=0;for(var k=0;k<12;k++){var it=b*i;I+=it;b-=m-it}TI+=I;
        var hi=H*I/(12*m),hp=H-hi,x=x0+y*bw;
        h+='<rect x="'+(x+1)+'" y="'+(y0-H)+'" width="'+(bw-2)+'" height="'+hi+'" class="bar2"/><rect x="'+(x+1)+'" y="'+(y0-H+hi)+'" width="'+(bw-2)+'" height="'+hp+'" class="bar1"/>'}
      h+='<line x1="'+x0+'" x2="'+(x0+W)+'" y1="'+y0+'" y2="'+y0+'" class="axis"/><text x="'+x0+'" y="174" class="lbl">Year 1</text><text x="'+(x0+W)+'" y="174" class="lbl" text-anchor="end">Year '+n+'</text>';
      svg.innerHTML=h;
      root.querySelector("#amt").innerHTML='<span><b>'+U.money(Math.round(m))+'</b>a month</span><span><b>'+U.money(Math.round(TI))+'</b>total interest</span><span><b>'+U.fmt(L*i/m*100,0)+'%</b>of payment 1 is interest</span>';
    });
  },
  prepay:function(root){
    var L=400000,i=0.05/12,m=L*i/(1-Math.pow(1+i,-300));
    function tot(x){var b=L,I=0,k=0;while(b>0.005&&k<400){var it=b*i;I+=it;b=b+it-m-x;k++}return{n:k,I:I+Math.min(b,0)}}
    var base=tot(0);
    root.innerHTML='<div class="trio" id="ppt"></div><svg class="chart" viewBox="0 0 320 180" id="ppc" role="img" aria-label="Mortgage balance with and without extra payments"></svg><div class="legend"><span class="k2">Regular payments</span><span class="k1">With extra</span></div>'+slider("ppx","Extra a month ($):",0,1500,50,300);
    var svg=root.querySelector("#ppc"),W=270,H=145,x0=44,y0=160;
    function bal(x){var b=L,P=[[x0,y0-H]];for(var k=1;k<=300;k++){b=Math.max(0,b*(1+i)-m-x);P.push([x0+W*k/300,y0-H*b/L]);if(b===0)break}return P}
    bind(root,["ppx"],function(){
      var x=val(root,"ppx"),t=tot(x);
      svg.innerHTML='<line x1="'+x0+'" x2="'+(x0+W)+'" y1="'+y0+'" y2="'+y0+'" class="axis"/><text x="'+(x0-4)+'" y="'+(y0-H+4)+'" class="lbl" text-anchor="end">$400k</text><polyline class="l2" points="'+poly(bal(0))+'"/><polyline class="l1" points="'+poly(bal(x))+'"/>'
        +'<text x="'+x0+'" y="174" class="lbl">Today</text><text x="'+(x0+W)+'" y="174" class="lbl" text-anchor="end">25 yrs</text>';
      root.querySelector("#ppt").innerHTML='<span><b>'+U.fmt(t.n/12,1)+' yrs</b>to pay off</span><span><b>'+U.money(Math.round(t.I))+'</b>total interest</span><span><b>'+U.money(Math.round(base.I-t.I))+'</b>saved</span>';
    });
  },
  fees:function(root){
    root.innerHTML='<div class="trio" id="ft"></div><svg class="chart" viewBox="0 0 320 190" id="fc" role="img" aria-label="Growth with and without a fund fee"></svg><div class="legend"><span class="k1">No fee</span><span class="k2">With the fee</span></div>'
      +slider("fm","MER:",0,2.5,0.05,1.5,"%")+slider("fr","Return before fees:",3,10,0.5,6,"%")+slider("fy","Years:",5,40,1,30);
    var svg=root.querySelector("#fc"),W=270,H=160,x0=44,y0=176;
    bind(root,["fm","fr","fy"],function(){
      var m=val(root,"fm")/100,r=val(root,"fr")/100,n=val(root,"fy"),A=[],B=[];
      for(var i=0;i<=n;i++){A.push(10000*Math.pow(1+r,i));B.push(10000*Math.pow(1+r-m,i))}
      var top=A[n];function px(i){return x0+W*i/n}function py(v){return y0-H*v/top}
      svg.innerHTML='<line x1="'+x0+'" y1="'+y0+'" x2="'+(x0+W)+'" y2="'+y0+'" class="axis"/><line x1="'+x0+'" x2="'+(x0+W)+'" y1="'+py(top)+'" y2="'+py(top)+'" class="base"/><text x="'+(x0-4)+'" y="'+(py(top)+4)+'" class="lbl" text-anchor="end">$'+U.fmt(top/1000,0)+'k</text>'
        +'<polyline class="l2" points="'+poly(B.map(function(v,i){return[px(i),py(v)]}))+'"/><polyline class="l1" points="'+poly(A.map(function(v,i){return[px(i),py(v)]}))+'"/>'
        +'<text x="'+x0+'" y="188" class="lbl">$10,000</text><text x="'+(x0+W)+'" y="188" class="lbl" text-anchor="end">'+n+' yrs</text>';
      root.querySelector("#ft").innerHTML='<span><b>'+U.money(Math.round(A[n]))+'</b>no fee</span><span><b>'+U.money(Math.round(B[n]))+'</b>with the fee</span><span><b>'+U.fmt((1-B[n]/A[n])*100,0)+'%</b>lost to fees</span>';
    });
  },
  dca:function(root){
    root.innerHTML='<div class="trio" id="dt"></div><div class="bars" id="db"></div>'+slider("dl","Lowest price ($):",5,20,1,10)+'<p class="muted small">$300 a month for 4 months. The price starts at $20, dips, then partly recovers.</p>';
    bind(root,["dl"],function(){
      var L=val(root,"dl"),P=[20,(20+L)/2,L,(20+L)/2],u=0,mx=0,h="";
      P.forEach(function(p){u+=300/p;mx=Math.max(mx,300/p)});
      P.forEach(function(p,i){h+='<div class="barrow"><span>Month '+(i+1)+' · $'+U.fmt(p,1)+'</span><i style="width:'+(300/p/mx*100)+'%"></i><b>'+U.fmt(300/p,1)+'</b></div>'});
      root.querySelector("#db").innerHTML=h;
      root.querySelector("#dt").innerHTML='<span><b>'+U.fmt(u,1)+'</b>units bought</span><span><b>'+U.money(Math.round(1200/u*100)/100)+'</b>average cost</span><span><b>'+U.money(Math.round((P[0]+P[1]+P[2]+P[3])/4*100)/100)+'</b>average price</span>';
    });
  },
  payoff:function(root){
    var mode="call";
    root.innerHTML='<div class="seg two" role="radiogroup"><button role="radio" data-m="call">Call</button><button role="radio" data-m="put">Put</button></div><div class="trio" id="yt"></div><svg class="chart" viewBox="0 0 320 180" id="yc" role="img" aria-label="Option profit at expiry against the stock price"></svg>'
      +slider("ys","Stock at expiry ($):",20,80,1,62)+slider("yk","Strike ($):",40,60,1,50)+slider("yp","Premium ($):",1,8,0.5,3.5);
    var svg=root.querySelector("#yc"),W=260,H=150,x0=50,y0=165,lo=-10,hi=30;
    function px(s){return x0+W*(s-20)/60}function py(v){return y0-H*(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo)}
    function draw(){
      Array.prototype.forEach.call(root.querySelectorAll("[data-m]"),function(b){b.setAttribute("aria-checked",String(b.dataset.m===mode))});
      var S=val(root,"ys"),K=val(root,"yk"),p=val(root,"yp"),call=mode==="call";
      function pr(s){return (call?Math.max(s-K,0):Math.max(K-s,0))-p}
      var be=call?K+p:K-p,pts=[],h='';
      for(var s=20;s<=80;s+=0.5)pts.push([px(s),py(pr(s))]);
      [-10,0,10,20,30].forEach(function(g){h+='<line x1="'+x0+'" x2="'+(x0+W)+'" y1="'+py(g)+'" y2="'+py(g)+'" class="'+(g===0?"axis":"base")+'"/><text x="'+(x0-4)+'" y="'+(py(g)+4)+'" class="lbl" text-anchor="end">'+(g<0?"−$":"$")+Math.abs(g)+'</text>'});
      h+='<line x1="'+px(K)+'" x2="'+px(K)+'" y1="'+py(hi)+'" y2="'+y0+'" class="base"/><text x="'+px(K)+'" y="12" class="lbl" text-anchor="middle">strike</text>'
        +'<polyline class="l1" points="'+poly(pts)+'"/><circle cx="'+px(be)+'" cy="'+py(0)+'" r="4" class="pt"/><circle cx="'+px(S)+'" cy="'+py(pr(S))+'" r="6" class="pt2"/>'
        +'<text x="'+x0+'" y="178" class="lbl">$20</text><text x="'+(x0+W)+'" y="178" class="lbl" text-anchor="end">$80 stock</text>';
      svg.innerHTML=h;
      var v=pr(S);
      root.querySelector("#yt").innerHTML='<span><b>'+U.money(v)+'</b>profit / share</span><span><b>'+U.money(v*100)+'</b>per contract</span><span><b>'+U.money(be)+'</b>break-even</span>';
    }
    Array.prototype.forEach.call(root.querySelectorAll("[data-m]"),function(b){b.addEventListener("click",function(){mode=b.dataset.m;draw()})});
    bind(root,["ys","yk","yp"],draw);
  },
  leverage:function(root){
    root.innerHTML='<div class="trio" id="vgt"></div><div class="bars" id="vgb"></div>'+slider("vm","Stock move by expiry:",-30,30,1,8,"%")+'<p class="muted small">$1,000 each. Stock $100; $100-strike calls at $4 cover 250 shares.</p>';
    bind(root,["vm"],function(){
      var m=val(root,"vm"),S=100*(1+m/100),sh=1000*(1+m/100),op=250*Math.max(S-100,0),top=Math.max(sh,op,1000);
      root.querySelector("#vgt").innerHTML='<span><b>'+U.money(Math.round(S*100)/100)+'</b>stock price</span><span><b>'+U.signed(m)+'</b>shares</span><span><b>'+U.signed(Math.round(op/10-100))+'</b>calls</span>';
      root.querySelector("#vgb").innerHTML='<div class="barrow"><span>Shares</span><i style="width:'+(sh/top*100)+'%"></i><b>$'+U.fmt(sh,0)+'</b></div><div class="barrow'+(op<1000?' loss':'')+'"><span>Calls</span><i style="width:'+(op/top*100)+'%"></i><b>$'+U.fmt(op,0)+'</b></div>';
    });
  },
  bondprice:function(root){
    root.innerHTML='<div class="trio" id="bpt"></div><svg class="chart" viewBox="0 0 320 180" id="bpc" role="img" aria-label="Bond price against market yield"></svg>'+slider("bc","Coupon:",1,8,0.5,4.5,"%")+slider("by","Market yield:",1,10,0.25,4,"%")+slider("bn","Years to maturity:",1,30,1,5);
    var svg=root.querySelector("#bpc"),W=270,H=140,x0=44,y0=160;
    function price(c,y,n){return y===0?1000+1000*c*n:1000*c*(1-Math.pow(1+y,-n))/y+1000*Math.pow(1+y,-n)}
    bind(root,["bc","by","bn"],function(){
      var c=val(root,"bc")/100,y=val(root,"by")/100,n=val(root,"bn"),p=price(c,y,n),pts=[],lo=400,hi=1800;
      function px(r){return x0+W*(r-0.01)/0.09}function py(v){return y0-H*(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo)}
      for(var r=0.01;r<=0.1001;r+=0.0025)pts.push([px(r),py(price(c,r,n))]);
      svg.innerHTML='<line x1="'+x0+'" x2="'+(x0+W)+'" y1="'+py(1000)+'" y2="'+py(1000)+'" class="base"/><text x="'+(x0-4)+'" y="'+(py(1000)+4)+'" class="lbl" text-anchor="end">$1,000</text>'
        +'<line x1="'+x0+'" x2="'+(x0+W)+'" y1="'+y0+'" y2="'+y0+'" class="axis"/><polyline class="l1" points="'+poly(pts)+'"/><circle cx="'+px(y)+'" cy="'+py(p)+'" r="6" class="pt2"/>'
        +'<text x="'+x0+'" y="176" class="lbl">1% yield</text><text x="'+(x0+W)+'" y="176" class="lbl" text-anchor="end">10%</text>';
      var kind=Math.abs(p-1000)<0.5?"par":p>1000?"premium":"discount";
      root.querySelector("#bpt").innerHTML='<span><b>'+U.money(Math.round(p*100)/100)+'</b>price</span><span><b>'+kind+'</b>'+(kind==="par"?"coupon = yield":kind==="premium"?"coupon > yield":"coupon < yield")+'</span><span><b>'+U.money(Math.round(c*1000))+'</b>coupon a year</span>';
    });
  },
  rates:function(root){
    var M=[[2,"k2"],[10,"k3"],[30,"k1"]];
    root.innerHTML='<div class="trio" id="rtt"></div><svg class="chart" viewBox="0 0 320 180" id="rtc" role="img" aria-label="Price of 2, 10 and 30 year bonds as yields change"></svg><div class="legend"><span class="k2">2-year</span><span class="k3">10-year</span><span class="k1">30-year</span></div>'+slider("ry","Market yield:",1,9,0.25,4,"%")+'<p class="muted small">All three pay a 4% coupon.</p>';
    var svg=root.querySelector("#rtc"),W=270,H=140,x0=44,y0=160,lo=400,hi=1800;
    function price(y,n){return 40*(1-Math.pow(1+y,-n))/y+1000*Math.pow(1+y,-n)}
    function px(r){return x0+W*(r-0.01)/0.08}function py(v){return y0-H*(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo)}
    bind(root,["ry"],function(){
      var y=val(root,"ry")/100,h='<line x1="'+x0+'" x2="'+(x0+W)+'" y1="'+py(1000)+'" y2="'+py(1000)+'" class="base"/><text x="'+(x0-4)+'" y="'+(py(1000)+4)+'" class="lbl" text-anchor="end">$1,000</text><line x1="'+x0+'" x2="'+(x0+W)+'" y1="'+y0+'" y2="'+y0+'" class="axis"/>',txt="";
      M.forEach(function(m){var pts=[];for(var r=0.01;r<=0.0901;r+=0.0025)pts.push([px(r),py(price(r,m[0]))]);
        h+='<polyline class="'+(m[1]==="k1"?"l1":m[1]==="k2"?"l2":"l3")+'" points="'+poly(pts)+'"/><circle cx="'+px(y)+'" cy="'+py(price(y,m[0]))+'" r="4" class="pt"/>';
        var p=price(y,m[0]);txt+='<span><b>'+U.money(Math.round(p))+'</b>'+m[0]+'-year ('+(p>=1000?"+":"−")+U.fmt(Math.abs(p/10-100),1)+'%)</span>'});
      h+='<text x="'+x0+'" y="176" class="lbl">1% yield</text><text x="'+(x0+W)+'" y="176" class="lbl" text-anchor="end">9%</text>';
      svg.innerHTML=h;root.querySelector("#rtt").innerHTML=txt;
    });
  },
  brackets:function(root){
    var B=[[50000,0.2],[100000,0.3],[Infinity,0.4]];
    root.innerHTML='<div class="trio" id="kt"></div><div class="bars" id="kb"></div>'+slider("ki","Income:",10000,200000,5000,75000,"");
    bind(root,["ki"],function(){
      var inc=val(root,"ki"),lo=0,t=0,rows="",marg=0;
      root.querySelector("#kiv").textContent=U.money(inc);
      B.forEach(function(b){var top=Math.min(inc,b[0]),slice=Math.max(0,top-lo);t+=slice*b[1];if(slice>0)marg=b[1];
        rows+='<div class="barrow"><span>'+Math.round(b[1]*100)+'% slice</span><i style="width:'+(100*slice/inc)+'%"></i><b>'+U.money(Math.round(slice*b[1]))+'</b></div>';lo=b[0]});
      root.querySelector("#kb").innerHTML=rows;
      root.querySelector("#kt").innerHTML='<span><b>'+U.money(Math.round(t))+'</b>tax</span><span><b>'+Math.round(marg*100)+'%</b>marginal</span><span><b>'+U.fmt(100*t/inc,1)+'%</b>average</span>';
    });
  },
  drag:function(root){
    root.innerHTML='<div class="trio" id="gt"></div><svg class="chart" viewBox="0 0 320 190" id="gc" role="img" aria-label="Sheltered versus taxed growth"></svg><div class="legend"><span class="k1">TFSA (no tax)</span><span class="k2">Taxed yearly</span></div>'
      +slider("gr","Return:",2,10,0.5,6,"%")+slider("gx","Tax rate on it:",0,50,5,35,"%")+slider("gy","Years:",5,40,1,30);
    var svg=root.querySelector("#gc"),W=290,H=160,x0=24,y0=176;
    bind(root,["gr","gx","gy"],function(){
      var r=val(root,"gr")/100,x=val(root,"gx")/100,n=val(root,"gy"),a=r*(1-x),S=[],T=[];
      for(var i=0;i<=n;i++){S.push(10000*Math.pow(1+r,i));T.push(10000*Math.pow(1+a,i))}
      var top=S[n];function px(i){return x0+W*i/n}function py(v){return y0-H*v/top}
      svg.innerHTML='<line x1="'+x0+'" y1="'+y0+'" x2="'+(x0+W)+'" y2="'+y0+'" class="axis"/><polyline class="l2" points="'+poly(T.map(function(v,i){return[px(i),py(v)]}))+'"/><polyline class="l1" points="'+poly(S.map(function(v,i){return[px(i),py(v)]}))+'"/>'
        +'<text x="'+x0+'" y="188" class="lbl">$10,000</text><text x="'+(x0+W)+'" y="188" class="lbl" text-anchor="end">'+n+' yrs</text>';
      root.querySelector("#gt").innerHTML='<span><b>'+U.money(Math.round(S[n]))+'</b>sheltered</span><span><b>'+U.money(Math.round(T[n]))+'</b>taxed yearly</span><span><b>'+U.money(Math.round(S[n]-T[n]))+'</b>lost to drag</span>';
    });
  },
  discount:function(root){
    root.innerHTML='<div class="trio" id="vt"></div><div class="bars" id="vb"></div>'+slider("vr","Discount rate:",1,15,1,7,"%")+slider("vy","Years away:",0,40,1,10);
    bind(root,["vr","vy"],function(){
      var r=val(root,"vr")/100,n=val(root,"vy"),pv=1000/Math.pow(1+r,n);
      root.querySelector("#vt").innerHTML='<span><b>$1,000</b>in '+n+' years</span><span><b>'+U.money(Math.round(pv*100)/100)+'</b>worth today</span><span><b>'+U.fmt(100-pv/10,1)+'%</b>less</span>';
      root.querySelector("#vb").innerHTML='<div class="barrow"><span>Future</span><i style="width:100%"></i><b>$1,000</b></div><div class="barrow loss"><span>Today</span><i style="width:'+(pv/10)+'%"></i><b>$'+U.fmt(pv,0)+'</b></div>';
    });
  },
  npv:function(root){
    var cost=10000,C=[3000,3000,3000,3000,3000];
    root.innerHTML='<div class="trio" id="pt2"></div><svg class="chart" viewBox="0 0 320 180" id="pn" role="img" aria-label="Cash flows and their present values"></svg><div class="legend"><span class="k2">Cash flow (outline)</span><span class="k1">Worth today</span></div>'+slider("pr","Discount rate:",0,30,1,8,"%");
    var svg=root.querySelector("#pn"),x0=30,y0=100,H=80,bw=40;
    bind(root,["pr"],function(){
      var r=val(root,"pr")/100,pv=0,h='<line x1="20" x2="310" y1="'+y0+'" y2="'+y0+'" class="axis"/>';
      function bh(v){return H*Math.abs(v)/cost}
      h+='<rect x="'+x0+'" y="'+y0+'" width="'+(bw-6)+'" height="'+bh(cost)+'" class="barneg"/><text x="'+(x0+17)+'" y="'+(y0+bh(cost)+12)+'" class="lbl" text-anchor="middle">−$10k</text>';
      C.forEach(function(c,t){var d=c/Math.pow(1+r,t+1),x=x0+bw*(t+1)+8;pv+=d;
        h+='<rect x="'+x+'" y="'+(y0-bh(c))+'" width="'+(bw-8)+'" height="'+bh(c)+'" class="barghost"/><rect x="'+(x+4)+'" y="'+(y0-bh(d))+'" width="'+(bw-16)+'" height="'+bh(d)+'" class="bar1"/>'
          +'<text x="'+(x+(bw-8)/2)+'" y="'+(y0+12)+'" class="lbl" text-anchor="middle">yr '+(t+1)+'</text>'});
      svg.innerHTML=h+'<text x="'+(x0+17)+'" y="'+(y0-4)+'" class="lbl" text-anchor="middle">now</text>';
      var npv=pv-cost;
      root.querySelector("#pt2").innerHTML='<span><b>'+U.money(Math.round(pv))+'</b>inflows today</span><span><b class="'+(npv>=0?"pos":"neg")+'">'+(npv<0?"−$":"+$")+U.fmt(Math.abs(Math.round(npv)),0)+'</b>NPV</span><span><b>'+(Math.abs(npv)<150?"≈ "+Math.round(r*100)+"%":npv>0?"Do it":"Skip it")+'</b>'+(Math.abs(npv)<150?"is the IRR":"decision")+'</span>';
    });
  },
  bell:function(root){
    root.innerHTML='<svg class="chart" viewBox="0 0 320 170" id="nb" role="img" aria-label="A bell curve with shaded standard deviations"></svg><p class="wtxt" id="nt"></p>'+slider("nm","Average return:",0,12,1,8,"%")+slider("ns","Standard deviation:",5,25,1,15," pts");
    var svg=root.querySelector("#nb"),W=290,x0=15,y0=145,lo=-60,hi=80;
    function px(x){return x0+W*(x-lo)/(hi-lo)}
    bind(root,["nm","ns"],function(){
      var m=val(root,"nm"),s=val(root,"ns"),peak=1/(s*Math.sqrt(2*Math.PI)),h="";
      function py(x){var z=(x-m)/s;return y0-120*Math.exp(-z*z/2)/(peak*Math.sqrt(2*Math.PI)*s)}
      function area(a,b,cls){var pts=[[px(a),y0]];for(var x=a;x<=b;x+=0.5)pts.push([px(x),py(x)]);pts.push([px(b),y0]);return'<polygon class="'+cls+'" points="'+poly(pts)+'"/>'}
      h+=area(Math.max(lo,m-2*s),Math.min(hi,m+2*s),"band2")+area(Math.max(lo,m-s),Math.min(hi,m+s),"band1");
      var c=[];for(var x=lo;x<=hi;x+=0.5)c.push([px(x),py(x)]);
      h+='<polyline class="l1" points="'+poly(c)+'"/><line x1="'+x0+'" y1="'+y0+'" x2="'+(x0+W)+'" y2="'+y0+'" class="axis"/>';
      [-40,-20,0,20,40,60].forEach(function(t){h+='<text x="'+px(t)+'" y="162" class="lbl" text-anchor="middle">'+(t>0?"+":"")+t+'%</text>'});
      svg.innerHTML=h;
      root.querySelector("#nt").innerHTML='<span class="sw1"></span>68% of years: <b>'+U.signed(m-s)+'</b> to <b>'+U.signed(m+s)+'</b><br><span class="sw2"></span>95% of years: <b>'+U.signed(m-2*s)+'</b> to <b>'+U.signed(m+2*s)+'</b>';
    });
  },
  scatter:function(root){
    var P=[];for(var i=0;i<70;i++){var u=Math.random()||1e-9,v=Math.random(),r=Math.sqrt(-2*Math.log(u));P.push([r*Math.cos(2*Math.PI*v),r*Math.sin(2*Math.PI*v)])}
    root.innerHTML='<svg class="chart" viewBox="0 0 320 220" id="sp" role="img" aria-label="Scatter plot of two correlated returns"></svg><p class="wtxt" id="st2"></p>'+slider("sr2","Correlation:",-1,1,0.1,0.6,"");
    var svg=root.querySelector("#sp"),cx=160,cy=105,k=30;
    bind(root,["sr2"],function(){
      var r=val(root,"sr2"),q=Math.sqrt(Math.max(0,1-r*r)),h='<line x1="20" x2="300" y1="'+cy+'" y2="'+cy+'" class="base"/><line x1="'+cx+'" x2="'+cx+'" y1="5" y2="205" class="base"/>';
      P.forEach(function(p){var x=p[0],y=r*p[0]+q*p[1];h+='<circle cx="'+Math.max(10,Math.min(310,cx+k*x)).toFixed(1)+'" cy="'+Math.max(5,Math.min(205,cy-k*y)).toFixed(1)+'" r="4" class="dot"/>'});
      h+='<text x="300" y="'+(cy-4)+'" class="lbl" text-anchor="end">stock A →</text><text x="'+(cx+4)+'" y="14" class="lbl">stock B ↑</text>';
      svg.innerHTML=h;
      root.querySelector("#st2").innerHTML=Math.abs(r)<0.15?"<b>About 0</b>: no pattern. A's day tells you nothing about B's.":r>0?"<b>Positive</b>: when A is up, B tends to be up"+(r>0.85?", almost always.":"."):"<b>Negative</b>: when A is up, B tends to be down"+(r<-0.85?", almost always.":".");
    });
  },
  mix:function(root){
    var rA=8,sA=18,rB=3,sB=6;
    root.innerHTML='<div class="trio" id="xt"></div><div class="bars" id="xb"></div><p class="muted small">Stocks: '+rA+'% return, SD '+sA+'. Bonds: '+rB+'% return, SD '+sB+'.</p>'+slider("xw","In stocks:",0,100,10,60,"%")+slider("xc","Correlation:",-1,1,0.1,0.2,"");
    bind(root,["xw","xc"],function(){
      var w=val(root,"xw")/100,c=val(root,"xc"),ret=w*rA+(1-w)*rB,lin=w*sA+(1-w)*sB,risk=Math.sqrt(Math.pow(w*sA,2)+Math.pow((1-w)*sB,2)+2*w*(1-w)*sA*sB*c);
      root.querySelector("#xt").innerHTML='<span><b>'+U.fmt(ret,1)+'%</b>return</span><span><b>'+U.fmt(risk,1)+'</b>SD (risk)</span><span><b>'+U.fmt(lin-risk,1)+'</b>risk cancelled</span>';
      root.querySelector("#xb").innerHTML='<div class="barrow"><span>If nothing cancelled</span><i style="width:'+(100*lin/sA)+'%"></i><b>'+U.fmt(lin,1)+'</b></div><div class="barrow gain"><span>Actual risk</span><i style="width:'+(100*risk/sA)+'%"></i><b>'+U.fmt(risk,1)+'</b></div>';
    });
  },
  ev:function(root){
    root.innerHTML='<div class="trio" id="et"></div><svg class="chart" viewBox="0 0 320 170" id="ec" role="img" aria-label="Running total of a repeated bet"></svg><div class="legend"><span class="k1">Running total</span><span class="k2">Expected</span></div>'
      +slider("ep","Chance to win:",5,95,5,50,"%")+slider("ew","Win pays:",1,10,0.5,3,"")+'<p class="muted small">Each play costs $1.</p><button class="btn" id="eagain">Play 200 again</button>';
    var svg=root.querySelector("#ec"),N=200,W=290,H=140,x0=24,y0=80;
    function draw(){
      var p=val(root,"ep")/100,w=val(root,"ew"),ev=p*w-1,t=0,pts=[[x0,y0]],tot=[0];
      root.querySelector("#ewv").textContent=U.money(w);
      for(var i=1;i<=N;i++){t+=(Math.random()<p?w:0)-1;tot.push(t)}
      var m=Math.max(10,Math.abs(ev*N),Math.max.apply(null,tot.map(Math.abs)));
      function py(v){return y0-(H/2)*v/m}
      tot.forEach(function(v,i){pts.push([x0+W*i/N,py(v)])});
      svg.innerHTML='<line x1="'+x0+'" y1="'+y0+'" x2="'+(x0+W)+'" y2="'+y0+'" class="axis"/><text x="'+(x0-4)+'" y="'+(y0+4)+'" class="lbl" text-anchor="end">$0</text>'
        +'<polyline class="l2" points="'+poly([[x0,y0],[x0+W,py(ev*N)]])+'"/><polyline class="l1" points="'+poly(pts.slice(1))+'"/>'
        +'<text x="'+(x0+W)+'" y="166" class="lbl" text-anchor="end">200 plays</text>';
      root.querySelector("#et").innerHTML='<span><b>'+(ev<0?"−$":"+$")+Math.abs(ev).toFixed(2)+'</b>EV per play</span><span><b>'+(ev*N<0?"−$":"+$")+U.fmt(Math.abs(ev*N),0)+'</b>expected, 200 plays</span><span><b>'+(t<0?"−$":"+$")+U.fmt(Math.abs(t),1)+'</b>this run</span>';
    }
    root.querySelector("#eagain").addEventListener("click",draw);
    bind(root,["ep","ew"],draw);
  },
  sim:function(root){
    root.innerHTML='<div class="trio" id="mt"></div><svg class="chart" viewBox="0 0 320 170" id="mc" role="img" aria-label="Share of heads as more coins are flipped"></svg>'
      +'<div class="row"><button class="btn" data-n="10">Flip 10</button><button class="btn" data-n="100">Flip 100</button><button class="btn" data-n="1000">Flip 1,000</button></div><button class="btn ghost" id="mreset">Start over</button>';
    var svg=root.querySelector("#mc"),flips=0,heads=0,hist=[],W=290,H=140,x0=34,y0=150;
    function draw(){
      var n=hist.length,pts=hist.map(function(v,i){return[x0+W*(i+1)/Math.max(n,1),y0-H*v]});
      svg.innerHTML='<line x1="'+x0+'" y1="'+y0+'" x2="'+(x0+W)+'" y2="'+y0+'" class="axis"/><line x1="'+x0+'" y1="'+(y0-H/2)+'" x2="'+(x0+W)+'" y2="'+(y0-H/2)+'" class="base"/>'
        +'<text x="'+(x0-4)+'" y="'+(y0-H/2+4)+'" class="lbl" text-anchor="end">50%</text><text x="'+(x0-4)+'" y="'+(y0-H+4)+'" class="lbl" text-anchor="end">100%</text><text x="'+(x0-4)+'" y="'+(y0+4)+'" class="lbl" text-anchor="end">0%</text>'
        +(n?'<polyline class="l1" points="'+poly(pts)+'"/>':"");
      root.querySelector("#mt").innerHTML='<span><b>'+U.fmt(flips)+'</b>flips</span><span><b>'+U.fmt(heads)+'</b>heads</span><span><b>'+(flips?U.fmt(100*heads/flips,1)+"%":"—")+'</b>heads so far</span>';
    }
    Array.prototype.forEach.call(root.querySelectorAll("[data-n]"),function(b){b.addEventListener("click",function(){
      for(var i=0;i<+b.dataset.n;i++){flips++;if(Math.random()<0.5)heads++;hist.push(heads/flips)}
      if(hist.length>600){var step=hist.length/600,h=[];for(var j=0;j<600;j++)h.push(hist[Math.floor(j*step)]);h[599]=hist[hist.length-1];hist=h}
      draw();
    })});
    root.querySelector("#mreset").addEventListener("click",function(){flips=0;heads=0;hist=[];draw()});
    draw();
  },
  slope:function(root){
    root.innerHTML='<p class="wtxt eq" id="se"></p><svg class="chart" viewBox="0 0 320 220" id="sg" role="img" aria-label="A line with adjustable slope and intercept"></svg>'+slider("sm","Slope m:",-3,3,0.5,1.5,"")+slider("sb","Start b:",-4,8,1,2,"");
    var svg=root.querySelector("#sg"),X0=0,X1=8,Y0=-8,Y1=16,L=30,T=10,W=280,H=190;
    function px(x){return L+W*(x-X0)/(X1-X0)}function py(y){return T+H*(Y1-y)/(Y1-Y0)}
    bind(root,["sm","sb"],function(){
      var m=val(root,"sm"),b=val(root,"sb"),h="";
      for(var x=X0;x<=X1;x++)h+='<line x1="'+px(x)+'" x2="'+px(x)+'" y1="'+py(Y1)+'" y2="'+py(Y0)+'" class="gridl"/>';
      for(var y=Y0;y<=Y1;y+=4)h+='<line x1="'+px(X0)+'" x2="'+px(X1)+'" y1="'+py(y)+'" y2="'+py(y)+'" class="gridl"/><text x="'+(L-4)+'" y="'+(py(y)+4)+'" class="lbl" text-anchor="end">'+y+'</text>';
      h+='<line x1="'+px(X0)+'" x2="'+px(X1)+'" y1="'+py(0)+'" y2="'+py(0)+'" class="axis"/><line x1="'+px(0)+'" x2="'+px(0)+'" y1="'+py(Y1)+'" y2="'+py(Y0)+'" class="axis"/>';
      h+='<polyline class="l1" points="'+poly([[px(X0),py(m*X0+b)],[px(X1),py(m*X1+b)]])+'"/>';
      var a=4,ya=m*a+b;
      h+='<polyline class="tri" points="'+poly([[px(a),py(ya)],[px(a+1),py(ya)],[px(a+1),py(ya+m)]])+'"/>'
        +'<text x="'+((px(a)+px(a+1))/2)+'" y="'+(py(ya)+(m>=0?14:-6))+'" class="lbl" text-anchor="middle">run 1</text>'
        +'<text x="'+(px(a+1)+4)+'" y="'+((py(ya)+py(ya+m))/2+4)+'" class="lbl">rise '+U.fmt(m,1)+'</text>'
        +'<circle cx="'+px(0)+'" cy="'+py(b)+'" r="5" class="pt2"/>';
      svg.innerHTML=h;
      root.querySelector("#se").innerHTML='y = <b>'+U.fmt(m,1)+'</b>x '+(b<0?'− <b>'+(-b):'+ <b>'+b)+'</b>'+(m===0?' · flat: no change':m>0?' · up '+U.fmt(m,1)+' per step':' · down '+U.fmt(-m,1)+' per step');
    });
  },
  race:function(root){
    root.innerHTML='<div class="trio" id="rt"></div><svg class="chart" viewBox="0 0 320 190" id="rc" role="img" aria-label="Linear versus exponential growth"></svg><div class="legend"><span class="k2">Adds a fixed amount</span><span class="k1">Grows by a percent</span></div>'
      +slider("ra","Linear adds:",50,400,25,150," a year")+slider("rr","Exponential grows:",1,15,1,6,"% a year");
    var svg=root.querySelector("#rc"),Y=40,P=1000,W=290,H=160,x0=24,y0=176;
    bind(root,["ra","rr"],function(){
      var add=val(root,"ra"),r=val(root,"rr")/100,lin=[],ex=[],cross=null;
      root.querySelector("#rav").textContent=U.money(add);
      for(var i=0;i<=Y;i++){lin.push(P+add*i);ex.push(P*Math.pow(1+r,i));if(cross===null&&i>0&&ex[i]>lin[i])cross=i}
      var top=Math.max(lin[Y],ex[Y]);function px(i){return x0+W*i/Y}function py(v){return y0-H*v/top}
      var h='<line x1="'+x0+'" y1="'+y0+'" x2="'+(x0+W)+'" y2="'+y0+'" class="axis"/>'
        +'<polyline class="l2" points="'+poly(lin.map(function(v,i){return[px(i),py(v)]}))+'"/><polyline class="l1" points="'+poly(ex.map(function(v,i){return[px(i),py(v)]}))+'"/>';
      if(cross!==null)h+='<line x1="'+px(cross)+'" x2="'+px(cross)+'" y1="'+py(ex[cross])+'" y2="'+y0+'" class="base"/><circle cx="'+px(cross)+'" cy="'+py(ex[cross])+'" r="5" class="pt"/>';
      h+='<text x="'+x0+'" y="188" class="lbl">0</text><text x="'+(x0+W)+'" y="188" class="lbl" text-anchor="end">40 yrs</text>';
      svg.innerHTML=h;
      root.querySelector("#rt").innerHTML='<span><b>'+U.money(Math.round(lin[Y]))+'</b>linear, 40 yrs</span><span><b>'+U.money(Math.round(ex[Y]))+'</b>exponential</span><span><b>'+(cross===null?"after 40":"year "+cross)+'</b>it pulls ahead</span>';
    });
  },
  drawdown:function(root){
    var S=[100,104,110,108,115,121,118,125,132,128,120,112,105,98,102,110,116,121,127,135,140,138,145,150,142,130,124,131,139,148,155,160,158,165,172,168,175,182,178,186];
    root.innerHTML='<div class="trio" id="dt2"></div><svg class="chart" viewBox="0 0 320 190" id="dc2" role="img" aria-label="A price chart with its running peak"></svg><div class="legend"><span class="k1">Price</span><span class="k2">Highest so far</span></div>'+slider("dd","Month:",1,S.length,1,14,"");
    var svg=root.querySelector("#dc2"),W=290,H=160,x0=24,y0=176,lo=80,hi=190,N=S.length-1;
    function px(i){return x0+W*i/N}function py(v){return y0-H*(v-lo)/(hi-lo)}
    bind(root,["dd"],function(){
      var k=val(root,"dd")-1,peak=0,pk=[];
      S.forEach(function(v){peak=Math.max(peak,v);pk.push(peak)});
      var dd=(pk[k]-S[k])/pk[k]*100,avg=(S[k]-S[0])/(k||1);
      svg.innerHTML='<line x1="'+x0+'" y1="'+y0+'" x2="'+(x0+W)+'" y2="'+y0+'" class="axis"/>'
        +'<polyline class="l2" points="'+poly(pk.map(function(v,i){return[px(i),py(v)]}))+'"/><polyline class="l1" points="'+poly(S.map(function(v,i){return[px(i),py(v)]}))+'"/>'
        +(dd>0?'<line x1="'+px(k)+'" x2="'+px(k)+'" y1="'+py(pk[k])+'" y2="'+py(S[k])+'" class="ddl"/>':"")
        +'<circle cx="'+px(k)+'" cy="'+py(S[k])+'" r="5" class="pt"/>'
        +'<text x="'+x0+'" y="188" class="lbl">month 1</text><text x="'+(x0+W)+'" y="188" class="lbl" text-anchor="end">month '+S.length+'</text>';
      root.querySelector("#dt2").innerHTML='<span><b>$'+S[k]+'</b>price</span><span><b>'+(dd>0?"−"+U.fmt(dd,1)+"%":"0%")+'</b>drawdown</span><span><b>'+(k?(avg<0?"−$":"+$")+Math.abs(avg).toFixed(2):"—")+'</b>avg per month</span>';
    });
  },
  savings:function(root){
    root.innerHTML='<div class="trio" id="st"></div><svg class="chart" viewBox="0 0 320 190" id="sc" role="img" aria-label="Deposits and growth over time"></svg><div class="legend"><span class="k1">Growth</span><span class="k2">Your deposits</span></div>'
      +slider("sd","Each year:",500,10000,500,1000,"")+slider("sr","Return:",0,12,1,7,"%")+slider("sy","Years:",1,40,1,30);
    var svg=root.querySelector("#sc"),W=290,H=160,x0=24,y0=176;
    bind(root,["sd","sr","sy"],function(){
      var d=val(root,"sd"),r=val(root,"sr")/100,n=val(root,"sy"),b=0,tot=[],dep=[];
      root.querySelector("#sdv").textContent=U.money(d);
      for(var y=0;y<=n;y++){if(y>0)b=b*(1+r)+d;tot.push(b);dep.push(d*y)}
      var top=Math.max(b,1),bw=W/(n+1);
      function py(v){return y0-H*v/top}
      var h='<line x1="'+x0+'" y1="'+y0+'" x2="'+(x0+W)+'" y2="'+y0+'" class="axis"/>';
      for(y=1;y<=n;y++){var x=x0+bw*y;h+='<rect x="'+x+'" y="'+py(tot[y])+'" width="'+Math.max(1,bw-1)+'" height="'+(py(dep[y])-py(tot[y]))+'" class="bar1"/><rect x="'+x+'" y="'+py(dep[y])+'" width="'+Math.max(1,bw-1)+'" height="'+(y0-py(dep[y]))+'" class="bar2"/>'}
      h+='<text x="'+x0+'" y="188" class="lbl">0</text><text x="'+(x0+W)+'" y="188" class="lbl" text-anchor="end">'+n+' yrs</text>';
      svg.innerHTML=h;
      root.querySelector("#st").innerHTML='<span><b>'+U.money(Math.round(b))+'</b>at the end</span><span><b>'+U.money(d*n)+'</b>you put in</span><span><b>'+U.fmt(b?100*(b-d*n)/b:0,0)+'%</b>is growth</span>';
    });
  },
  loan:function(root){
    root.innerHTML='<div class="trio" id="lt2"></div><div class="bars" id="lb"></div>'+slider("la","Borrow:",5000,50000,1000,20000,"")+slider("lr2","Rate:",1,15,0.5,6,"% a year")+slider("ly","Years:",1,10,1,5);
    bind(root,["la","lr2","ly"],function(){
      var L=val(root,"la"),i=val(root,"lr2")/1200,n=val(root,"ly")*12,p=L*i/(1-Math.pow(1+i,-n)),tot=p*n,int=tot-L;
      root.querySelector("#lav").textContent=U.money(L);
      root.querySelector("#lt2").innerHTML='<span><b>'+U.money(Math.round(p))+'</b>a month</span><span><b>'+U.money(Math.round(tot))+'</b>paid in total</span><span><b>'+U.money(Math.round(int))+'</b>interest</span>';
      root.querySelector("#lb").innerHTML='<div class="barrow"><span>Borrowed</span><i style="width:'+(100*L/tot)+'%"></i><b>'+U.fmt(100*L/tot,0)+'%</b></div><div class="barrow loss"><span>Interest</span><i style="width:'+(100*int/tot)+'%"></i><b>'+U.fmt(100*int/tot,0)+'%</b></div>';
    });
  },
  halving:function(root){
    root.innerHTML='<div class="trio" id="ht"></div><div class="chips" id="hc"></div>'+slider("he","List size:",1,9,1,6,"");
    bind(root,["he"],function(){
      var e=val(root,"he"),N=Math.pow(10,e),k=Math.ceil(Math.log2(N)),chips=[],n=N;
      root.querySelector("#hev").innerHTML="10<sup>"+e+"</sup> = "+U.fmt(N);
      while(n>1&&chips.length<40){chips.push(U.fmt(n));n=Math.ceil(n/2)}chips.push("1");
      function short(x){return x>=1e9?U.fmt(x/1e9,0)+"B":x>=1e6?U.fmt(x/1e6,0)+"M":x>=1e3?U.fmt(x/1e3,0)+"k":U.fmt(x,0)}
      root.querySelector("#ht").innerHTML='<span><b>'+short(N)+'</b>checks one by one</span><span><b>'+k+'</b>with binary search</span><span><b>'+short(Math.round(N/k))+'×</b>fewer</span>';
      root.querySelector("#hc").innerHTML=chips.map(function(c){return"<i>"+c+"</i>"}).join("");
    });
  },
  logscale:function(root){
    var mode="log";
    root.innerHTML='<div class="seg two" role="radiogroup"><button role="radio" data-m="lin">Normal scale</button><button role="radio" data-m="log">Log scale</button></div>'
      +'<svg class="chart" viewBox="0 0 320 190" id="lc" role="img" aria-label="Compound growth on a normal or log scale"></svg><p class="wtxt" id="lt"></p>'+slider("lr","Growth:",2,12,1,8,"% a year");
    var svg=root.querySelector("#lc"),W=270,H=160,x0=44,y0=176,Y=50,P=1000;
    function draw(){
      var r=val(root,"lr")/100,top=P*Math.pow(1+r,Y),pts=[],h="";
      Array.prototype.forEach.call(root.querySelectorAll("[data-m]"),function(b){b.setAttribute("aria-checked",String(b.dataset.m===mode))});
      function py(v){return mode==="log"?y0-H*(Math.log10(v)-3)/(Math.log10(top)-3):y0-H*v/top}
      var grid=mode==="log"?[1e3,1e4,1e5,1e6,1e7].filter(function(g){return g<=top}):[0,top/2,top];
      grid.forEach(function(g){h+='<line x1="'+x0+'" x2="'+(x0+W)+'" y1="'+py(Math.max(g,1e3))+'" y2="'+py(Math.max(g,1e3))+'" class="base"/><text x="'+(x0-4)+'" y="'+(py(Math.max(g,1e3))+4)+'" class="lbl" text-anchor="end">'+(g>=1e6?"$"+U.fmt(g/1e6,1)+"M":g>=1e3?"$"+U.fmt(g/1e3,0)+"k":"$0")+'</text>'});
      for(var i=0;i<=Y;i++)pts.push([x0+W*i/Y,py(P*Math.pow(1+r,i))]);
      h+='<polyline class="l1" points="'+poly(pts)+'"/><text x="'+x0+'" y="188" class="lbl">0</text><text x="'+(x0+W)+'" y="188" class="lbl" text-anchor="end">50 yrs</text>';
      svg.innerHTML=h;
      root.querySelector("#lt").innerHTML="$1,000 at "+Math.round(r*100)+"% for 50 years → <b>"+U.money(Math.round(top))+"</b>. "+(mode==="log"?"On a log scale, steady growth is a straight line.":"On a normal scale, the first decades look flat.");
    }
    Array.prototype.forEach.call(root.querySelectorAll("[data-m]"),function(b){b.addEventListener("click",function(){mode=b.dataset.m;draw()})});
    bind(root,["lr"],draw);
  },
  /* Two cost lines and where they cross: a and b are {fee, per, cls, name}. */
  breakeven:function(root){
    root.innerHTML='<div class="trio" id="bt"></div><svg class="chart" viewBox="0 0 320 190" id="bc" role="img" aria-label="Revenue and cost lines"></svg><div class="legend"><span class="k1">Revenue</span><span class="k2">Costs</span></div>'
      +slider("bp","Price:",10,50,1,25,"")+slider("bu","Cost to make each:",0,30,1,10,"")+slider("bf","Fixed costs:",500,6000,500,3000,"");
    var svg=root.querySelector("#bc");
    bind(root,["bp","bu","bf"],function(){
      var p=val(root,"bp"),c=val(root,"bu"),F=val(root,"bf"),m=p-c,be=m>0?F/m:Infinity;
      root.querySelector("#bpv").textContent=U.money(p);root.querySelector("#buv").textContent=U.money(c);root.querySelector("#bfv").textContent=U.money(F);
      var X=m>0?Math.max(50,Math.min(1000,Math.ceil(be*2/50)*50)):400,top=Math.max(p*X,F+c*X),W=290,H=160,x0=24,y0=176;
      function px(x){return x0+W*x/X}function py(y){return y0-H*y/top}
      var h='<line x1="'+x0+'" y1="'+y0+'" x2="'+(x0+W)+'" y2="'+y0+'" class="axis"/>'
        +'<polyline class="l2" points="'+poly([[px(0),py(F)],[px(X),py(F+c*X)]])+'"/><polyline class="l1" points="'+poly([[px(0),py(0)],[px(X),py(p*X)]])+'"/>';
      if(m>0)h+='<line x1="'+px(be)+'" y1="'+py(p*be)+'" x2="'+px(be)+'" y2="'+y0+'" class="base"/><circle cx="'+px(be)+'" cy="'+py(p*be)+'" r="5" class="pt"/>';
      h+='<text x="'+x0+'" y="188" class="lbl">0</text><text x="'+(x0+W)+'" y="188" class="lbl" text-anchor="end">'+X+' sold</text>';
      svg.innerHTML=h;
      root.querySelector("#bt").innerHTML='<span><b>'+U.money(m)+'</b>per sale</span><span><b>'+(m>0?U.fmt(Math.ceil(be),0):"never")+'</b>to break even</span><span><b>'+(m>0?U.money(Math.round(p*be)):"—")+'</b>in sales</span>';
    });
  },
  plans:function(root){
    var A={fee:50,per:10},B={fee:200,per:5},X=60;
    root.innerHTML='<div class="trio" id="pt"></div><svg class="chart" viewBox="0 0 320 190" id="pc" role="img" aria-label="Cost of two gyms by number of visits"></svg><div class="legend"><span class="k1">Gym A</span><span class="k2">Gym B</span></div>'+slider("pv","Visits a year:",0,X,1,10,"");
    var svg=root.querySelector("#pc"),W=290,H=160,x0=24,y0=176,top=A.fee+A.per*X;
    function px(x){return x0+W*x/X}function py(y){return y0-H*y/top}
    var cross=(B.fee-A.fee)/(A.per-B.per);
    bind(root,["pv"],function(){
      var n=val(root,"pv"),a=A.fee+A.per*n,b=B.fee+B.per*n;
      svg.innerHTML='<line x1="'+x0+'" y1="'+y0+'" x2="'+(x0+W)+'" y2="'+y0+'" class="axis"/>'
        +'<polyline class="l2" points="'+poly([[px(0),py(B.fee)],[px(X),py(B.fee+B.per*X)]])+'"/><polyline class="l1" points="'+poly([[px(0),py(A.fee)],[px(X),py(A.fee+A.per*X)]])+'"/>'
        +'<line x1="'+px(cross)+'" y1="'+py(A.fee+A.per*cross)+'" x2="'+px(cross)+'" y2="'+y0+'" class="base"/>'
        +'<line x1="'+px(n)+'" y1="'+py(Math.max(a,b))+'" x2="'+px(n)+'" y2="'+py(Math.min(a,b))+'" class="axis"/>'
        +'<circle cx="'+px(n)+'" cy="'+py(a)+'" r="5" class="pt"/><circle cx="'+px(n)+'" cy="'+py(b)+'" r="5" class="pt2"/>'
        +'<text x="'+(px(cross)+4)+'" y="'+(y0-4)+'" class="lbl">'+cross+' visits</text>'
        +'<text x="'+x0+'" y="188" class="lbl">0</text><text x="'+(x0+W)+'" y="188" class="lbl" text-anchor="end">'+X+' visits</text>';
      root.querySelector("#pt").innerHTML='<span><b>'+U.money(a)+'</b>Gym A</span><span><b>'+U.money(b)+'</b>Gym B</span><span><b>'+(a===b?"Same":a<b?"A":"B")+'</b>'+(a===b?"cost":"is cheaper")+'</span>';
    });
  },
  grid:function(root){
    var cells="";for(var i=0;i<100;i++)cells+="<i></i>";
    root.innerHTML='<div class="grid100">'+cells+'</div><div class="trio" id="trio"></div>'+slider("gv","Shaded:",0,100,1,25);
    var cs=root.querySelectorAll(".grid100 i");
    bind(root,["gv"],function(){
      var v=val(root,"gv"),g=gcd(v,100)||1;
      Array.prototype.forEach.call(cs,function(c,i){c.className=i<v?"on":""});
      root.querySelector("#trio").innerHTML='<span><b>'+(v/g)+"/"+(100/g)+'</b>fraction</span><span><b>'+U.fmt(v/100,2)+'</b>decimal</span><span><b>'+v+'%</b>percent</span>';
    });
  },
  recover:function(root){
    root.innerHTML='<div class="bars" id="bars"></div><p class="wtxt" id="rt"></p>'+slider("lv","Loss:",5,90,5,50,"%");
    bind(root,["lv"],function(){
      var l=val(root,"lv"),left=100-l,need=l/left*100;
      root.querySelector("#bars").innerHTML='<div class="barrow"><span>Start</span><i style="width:100%"></i><b>$100</b></div>'
        +'<div class="barrow loss"><span>After −'+l+'%</span><i style="width:'+left+'%"></i><b>$'+left+'</b></div>'
        +'<div class="barrow gain"><span>Needed</span><i style="width:100%"></i><b>+'+U.fmt(need,1)+'%</b></div>';
      root.querySelector("#rt").innerHTML="Lose <b>"+l+"%</b> and you need <b>+"+U.fmt(need,1)+"%</b> just to get back to even.";
    });
  },
  compound:function(root){
    root.innerHTML='<svg class="chart" viewBox="0 0 320 190" id="cc" role="img" aria-label="Simple versus compound growth"></svg><div class="legend"><span class="k1">Compound</span> <b id="cvc"></b><span class="k2">Simple</span> <b id="cvs"></b></div>'
      +slider("cr","Rate:",1,15,1,10,"%")+slider("cy","Years:",1,40,1,20);
    var svg=root.querySelector("#cc");
    bind(root,["cr","cy"],function(){
      var r=val(root,"cr")/100,n=val(root,"cy"),P=1000,maxV=P*Math.pow(1+r,n),W=300,H=160,x0=14,y0=176;
      var top=Math.max(maxV,P*2),cp=[],sp=[];
      for(var i=0;i<=n;i++){var x=x0+W*i/n;cp.push([x,y0-H*P*Math.pow(1+r,i)/top]);sp.push([x,y0-H*P*(1+r*i)/top])}
      svg.innerHTML='<line x1="'+x0+'" y1="'+y0+'" x2="'+(x0+W)+'" y2="'+y0+'" class="axis"/>'
        +'<line x1="'+x0+'" y1="'+(y0-H*P/top)+'" x2="'+(x0+W)+'" y2="'+(y0-H*P/top)+'" class="base"/>'
        +'<polygon class="gap" points="'+poly(cp)+" "+poly(sp.slice().reverse())+'"/>'
        +'<polyline class="l2" points="'+poly(sp)+'"/><polyline class="l1" points="'+poly(cp)+'"/>'
        +'<text x="'+(x0+W)+'" y="'+(y0-H*P/top+14)+'" class="lbl" text-anchor="end">$1,000 start</text>'
        +'<text x="'+x0+'" y="188" class="lbl">0</text><text x="'+(x0+W)+'" y="188" class="lbl" text-anchor="end">'+n+' yrs</text>';
      root.querySelector("#cvc").textContent=U.money(Math.round(maxV));
      root.querySelector("#cvs").textContent=U.money(Math.round(P*(1+r*n)));
    });
  },
  doubling:function(root){
    root.innerHTML='<div class="trio" id="dt"></div><svg class="chart" viewBox="0 0 320 170" id="dc" role="img" aria-label="Rule of 72 compared with the exact doubling time"></svg><div class="legend"><span class="k1">Exact</span><span class="k2">Rule of 72</span></div>'+slider("dr","Rate:",1,20,1,8,"%");
    var svg=root.querySelector("#dc"),W=290,H=140,x0=24,y0=150,maxY=75;
    function X(r){return x0+W*(r-1)/19}function Y(y){return y0-H*Math.min(y,maxY)/maxY}
    var ex=[],ru=[];for(var r=1;r<=20;r+=0.5){ex.push([X(r),Y(Math.log(2)/Math.log(1+r/100))]);ru.push([X(r),Y(72/r)])}
    bind(root,["dr"],function(){
      var r=val(root,"dr"),e=Math.log(2)/Math.log(1+r/100),q=72/r;
      root.querySelector("#dt").innerHTML='<span><b>'+U.fmt(q,1)+'</b>Rule of 72</span><span><b>'+U.fmt(e,1)+'</b>exact years</span><span><b>'+U.fmt(Math.abs(q-e),1)+'</b>off by</span>';
      svg.innerHTML='<line x1="'+x0+'" y1="'+y0+'" x2="'+(x0+W)+'" y2="'+y0+'" class="axis"/><polyline class="l2" points="'+poly(ru)+'"/><polyline class="l1" points="'+poly(ex)+'"/>'
        +'<line x1="'+X(r)+'" y1="'+Y(e)+'" x2="'+X(r)+'" y2="'+y0+'" class="base"/><circle cx="'+X(r)+'" cy="'+Y(e)+'" r="5" class="pt"/>'
        +'<text x="'+x0+'" y="166" class="lbl">1%</text><text x="'+(x0+W)+'" y="166" class="lbl" text-anchor="end">20%</text><text x="'+(x0+2)+'" y="'+(Y(70)+4)+'" class="lbl">70 yrs</text>';
    });
  },
  inflation:function(root){
    root.innerHTML='<div class="trio" id="it"></div><div class="bars" id="ib"></div>'+slider("ii","Inflation:",0,10,0.5,3,"% a year")+slider("iy","Years:",0,40,1,10);
    bind(root,["ii","iy"],function(){
      var i=val(root,"ii")/100,n=val(root,"iy"),v=100/Math.pow(1+i,n);
      root.querySelector("#it").innerHTML='<span><b>$100</b>in '+n+' years</span><span><b>'+U.money(Math.round(v*100)/100)+'</b>in today’s money</span><span><b>'+U.fmt(100-v,1)+'%</b>buying power lost</span>';
      root.querySelector("#ib").innerHTML='<div class="barrow"><span>Today</span><i style="width:100%"></i><b>$100</b></div><div class="barrow loss"><span>Later</span><i style="width:'+v+'%"></i><b>$'+U.fmt(v,0)+'</b></div>';
    });
  }
};

/* ---------- start ---------- */
Sync.init(function(){return state},function(s){
  state=s;save();
  if(view==="home")home();
});
function setupFromLink(){
  var link=Sync.readSetupLink();if(!link)return false;
  history.replaceState(null,"",location.pathname+location.search);
  if(!confirm("Connect this device to your progress Sheet?"))return false;
  Sync.configure(link.url,link.key);
  return true;
}
window.addEventListener("hashchange",function(){if(setupFromLink()){Sync.now().then(function(){if(view==="home"||view==="settings")home()})}});
setupFromLink();
Sync.log("open");
home();
Sync.now();
if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(function(){});
})();
