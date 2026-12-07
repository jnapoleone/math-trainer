/* Progress sync through a private Google Sheet (see sync/Code.gs and sync/SETUP.md).

   Each device keeps its own copy of progress. A sync sends this device's progress plus a log of answers,
   the Sheet merges it with what it already has, and sends the merged progress back. Merging is
   order-independent, so devices can sync in any order, offline for days, without losing anything.

   The web app URL and the sync key are typed in on each device (or opened from a setup link) and kept
   in that browser only. They are never in this code: the site is public even if the repo is private.

   mergeState() is copied verbatim into sync/Code.gs. Change both together. */
(function(){
"use strict";

/* ---------- merge (keep identical to sync/Code.gs) ---------- */
function mergeState(a, b) {
  var ID = /^[a-z0-9][a-z0-9-]{0,40}$/, DAY = /^\d{4}-\d{2}-\d{2}$/, MAX_DAYS = 400;
  function n(x) { x = Number(x); return isFinite(x) && x >= 0 ? Math.floor(x) : 0; }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  var out = { v: 1, skills: {}, lessons: {}, days: {} };
  [a, b].forEach(function (s) {
    s = obj(s);
    var sk = obj(s.skills), le = obj(s.lessons), da = obj(s.days);
    Object.keys(sk).forEach(function (id) {
      if (!ID.test(id)) return;
      var x = obj(sk[id]);
      var c = { b: Math.min(n(x.b), 9), due: n(x.due), r: n(x.r), w: n(x.w), t: n(x.t) };
      var o = out.skills[id];
      if (!o || c.t > o.t) out.skills[id] = c; /* the most recently updated copy wins */
    });
    Object.keys(le).forEach(function (id) {
      if (!ID.test(id)) return;
      var x = obj(le[id]);
      var c = { done: n(x.done), best: Math.min(n(x.best), 100) };
      var o = out.lessons[id];
      if (!o) { out.lessons[id] = c; return; }
      o.done = o.done && c.done ? Math.min(o.done, c.done) : (o.done || c.done); /* first completion */
      o.best = Math.max(o.best, c.best);
    });
    Object.keys(da).forEach(function (d) {
      if (!DAY.test(d)) return;
      var x = obj(da[d]);
      var o = out.days[d] || (out.days[d] = { n: 0, x: 0 });
      o.n = Math.max(o.n, n(x.n)); o.x = Math.max(o.x, n(x.x));
    });
  });
  var keys = Object.keys(out.days).sort();
  keys.slice(0, Math.max(0, keys.length - MAX_DAYS)).forEach(function (d) { delete out.days[d]; });
  return out;
}

/* ---------- storage ---------- */
var K_CFG="mt.sync",K_DEV="mt.device",K_Q="mt.queue",K_OK="mt.syncOk",K_ERR="mt.syncErr";
function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
function put(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function del(k){try{localStorage.removeItem(k)}catch(e){}}
function json(k){try{return JSON.parse(get(k))}catch(e){return null}}

function randomId(){
  try{var b=new Uint8Array(6);crypto.getRandomValues(b);return Array.prototype.map.call(b,function(x){return("0"+x.toString(16)).slice(-2)}).join("")}
  catch(e){return(Math.random().toString(16).slice(2)+"000000000000").slice(0,12)}
}
var dev=get(K_DEV);if(!/^[0-9a-f]{12}$/.test(dev||"")){dev=randomId();put(K_DEV,dev)}

function cfg(){var c=json(K_CFG);return c&&c.url&&c.key?c:null}
var hooks={get:function(){return null},set:function(){}};
var busy=false,seq=0,timer=null;

/* Only letters, digits and _.:- in log fields, or the Sheet drops the row. */
function word(s){return String(s==null?"":s).replace(/[^A-Za-z0-9_.:-]+/g,"-").replace(/^[^A-Za-z0-9]+/,"").slice(0,60)}
function log(kind,item,result,value){
  var q=json(K_Q);if(!Array.isArray(q))q=[];
  var now=new Date();
  q.push({id:dev+"-"+now.getTime().toString(36)+"-"+(seq++),at:now.toISOString(),kind:word(kind),item:word(item),result:word(result),value:word(value)});
  if(q.length>3000)q=q.slice(q.length-3000);
  put(K_Q,JSON.stringify(q));
}

function body(c,batch){return JSON.stringify({k:c.key,d:dev,s:hooks.get(),e:batch})}

/* Send now and merge back what the Sheet has. Resolves to true when synced. */
function now(){
  var c=cfg();
  if(!c||!window.fetch)return Promise.resolve(false);
  if(busy)return Promise.resolve(false);
  busy=true;
  var q=json(K_Q);if(!Array.isArray(q))q=[];
  var batch=q.slice(0,200);
  return fetch(c.url,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},credentials:"omit",cache:"no-store",redirect:"follow",body:body(c,batch)})
    .then(function(r){return r.json()})
    .then(function(j){
      busy=false;
      if(!j||j.ok!==true){
        var why=j&&j.error==="key"?"Wrong sync key":j&&j.error==="setup"?"The Sheet has no SYNC_KEY set":j&&j.error==="big"?"Progress too big to save":"The Sheet refused the update";
        put(K_ERR,new Date().toISOString()+"|"+why);return false;
      }
      var sent={};batch.forEach(function(e){sent[e.id]=1});
      var left=(json(K_Q)||[]).filter(function(e){return !sent[e.id]});
      put(K_Q,JSON.stringify(left));
      put(K_OK,new Date().toISOString());del(K_ERR);
      hooks.set(mergeState(hooks.get(),j.s));
      if(left.length)setTimeout(now,500);
      return true;
    })
    .catch(function(){busy=false;put(K_ERR,new Date().toISOString()+"|No connection to the Sheet");return false});
}
/* Leaving the page: fire and forget. Events stay queued; the Sheet ignores repeats. */
function leaving(){
  var c=cfg();if(!c||!window.fetch)return;
  var q=json(K_Q)||[];
  try{fetch(c.url,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},credentials:"omit",keepalive:true,body:body(c,q.slice(0,100))}).catch(function(){})}catch(e){}
}
function soon(){clearTimeout(timer);timer=setTimeout(now,3000)}

function status(){
  var c=cfg(),ok=get(K_OK),err=get(K_ERR),q=json(K_Q);
  return{on:!!c,url:c?c.url:"",lastOk:ok||"",error:err?err.split("|")[1]:"",errorAt:err?err.split("|")[0]:"",waiting:Array.isArray(q)?q.length:0,device:dev};
}
function configure(url,key){
  url=String(url||"").trim();key=String(key||"").trim();
  if(!url&&!key){del(K_CFG);del(K_ERR);return true}
  if(!/^https:\/\/script\.google(usercontent)?\.com\//.test(url)||key.length<16)return false;
  put(K_CFG,JSON.stringify({url:url,key:key}));del(K_ERR);
  return true;
}
/* A link that sets up another device: the URL and key ride in the #hash, which browsers never send to a server. */
function setupLink(){
  var c=cfg();if(!c)return "";
  return location.origin+location.pathname+"#sync="+btoa(JSON.stringify({u:c.url,k:c.key})).replace(/=+$/,"");
}
function readSetupLink(){
  var m=location.hash.match(/^#sync=([A-Za-z0-9+/_-]+)$/);if(!m)return null;
  try{var o=JSON.parse(atob(m[1]));return o&&o.u&&o.k?{url:o.u,key:o.k}:null}catch(e){return null}
}

window.Sync={
  merge:mergeState,device:dev,
  init:function(get,set){hooks.get=get;hooks.set=set},
  log:log,now:now,soon:soon,status:status,configure:configure,setupLink:setupLink,readSetupLink:readSetupLink
};
document.addEventListener("visibilitychange",function(){if(document.visibilityState==="hidden")leaving();else now()});
window.addEventListener("online",function(){now()});
})();
