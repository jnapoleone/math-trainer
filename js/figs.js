/* Static figures for lesson steps and questions: a step's `fig` field, e.g. {k:"bars", items:[["Before",40],["After",50]], u:"$"}.
   Each figure type is a function that returns SVG (or HTML) markup. Plain data in, string out, so generators can make figures too
   and test/content-check.js can render every one. Colours come from CSS classes (see .fig in index.html). */
(function(){
var W=320;
function f2(x,dp){dp=dp==null?2:dp;return Number(x).toLocaleString("en-US",{maximumFractionDigits:dp})}
function fm(v,u,dp){
  var neg=v<0,a=Math.abs(v),s;
  if(u==="$")s="$"+(a>=1e6&&a%1e4===0?f2(a/1e6,2)+"M":f2(a,dp==null?2:dp));
  else if(u==="%")s=f2(a,dp==null?2:dp)+"%";
  else s=f2(a,dp==null?2:dp)+(u||"");
  return (neg?"−":"")+s;
}
function fs(v,u,dp){if(u==="$"&&Math.abs(v)>=1e6)return (v<0?"−":"")+"$"+f2(Math.abs(v)/1e6,1)+"M";return u==="$"&&Math.abs(v)>=10000?(v<0?"−":"")+"$"+f2(Math.abs(v)/1000,1)+"k":fm(v,u,dp)}
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}
function svg(h,body,label){return '<svg class="chart fig" viewBox="0 0 '+W+' '+h+'" role="img" aria-label="'+esc(label||"Figure")+'">'+body+'</svg>'}
function t(x,y,s,cls,anchor){return '<text x="'+r1(x)+'" y="'+r1(y)+'" class="'+(cls||"lbl")+'"'+(anchor?' text-anchor="'+anchor+'"':'')+'>'+s+'</text>'}
/* label under a column: split onto two lines if it won't fit */
function tw(x,y,s,w,cls){var ws=String(s).split(" ");if(String(s).length*6.2<=w||ws.length<2)return t(x,y,esc(s),cls,"middle");
  var k=Math.ceil(ws.length/2);return '<text x="'+r1(x)+'" y="'+r1(y)+'" class="'+cls+'" text-anchor="middle"><tspan x="'+r1(x)+'">'+esc(ws.slice(0,k).join(" "))+'</tspan><tspan x="'+r1(x)+'" dy="12">'+esc(ws.slice(k).join(" "))+'</tspan></text>'}
function r1(x){return Math.round(x*10)/10}
function rect(x,y,w,h,cls,rx){return '<rect x="'+r1(x)+'" y="'+r1(y)+'" width="'+r1(Math.max(w,0))+'" height="'+r1(Math.max(h,0))+'" class="'+cls+'"'+(rx?' rx="'+rx+'"':'')+'/>'}
function line(x1,y1,x2,y2,cls){return '<line x1="'+r1(x1)+'" y1="'+r1(y1)+'" x2="'+r1(x2)+'" y2="'+r1(y2)+'" class="'+cls+'"/>'}
function pl(pts,cls){return '<polyline class="'+cls+'" points="'+pts.map(function(p){return r1(p[0])+","+r1(p[1])}).join(" ")+'"/>'}
var ARROW='<defs><marker id="fa" viewBox="0 0 10 10" refX="7" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="fhead"/></marker><marker id="fab" viewBox="0 0 10 10" refX="7" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="fhead bad"/></marker><marker id="fac" viewBox="0 0 10 10" refX="7" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="fhead c2"/></marker></defs>';

var FIGS={
  /* 10×10 grid: n squares in colour 1, then n2 in colour 2 */
  grid:function(f){
    var N=f.total||100,C=f.cols||10,pitch=Math.min(20,300/C),g=pitch>10?3:1.5,sz=pitch-g,x0=(W-(C*pitch-g))/2,h="",n=f.n||0,n2=f.n2||0;
    for(var i=0;i<N;i++){var r=Math.floor(i/C),c=i%C,v=f.on?(f.on.indexOf(i)>=0?"fc1":"fempty"):i<n?"fc1":i<n+n2?"fc2":"fempty";
      h+=rect(x0+c*pitch,4+r*pitch,sz,sz,v,pitch>10?3:1)}
    var H=4+Math.ceil(N/C)*pitch;
    if(f.cap){h+=t(W/2,H+14,esc(f.cap),"flbl","middle");H+=22}
    return svg(H+2,h,f.cap||(n+" out of "+N));
  },
  /* two-level frequency tree: root label, b [[label, [[leafLabel, count, cls], …]], …] */
  tree2:function(f){
    var leaves=[];f.b.forEach(function(b,i){b[1].forEach(function(l){leaves.push([i,l])})});
    var rowh=40,H=leaves.length*rowh+8,h="",ry=H/2,mid=[];
    f.b.forEach(function(b,i){var ys=[];leaves.forEach(function(L,k){if(L[0]===i)ys.push(4+k*rowh+rowh/2)});mid.push((ys[0]+ys[ys.length-1])/2)});
    h+=rect(4,ry-18,74,36,"fbox",8)+tw(41,ry+(String(f.root).length*6.2>70?-3:5),f.root,70,"fval xs");
    f.b.forEach(function(b,i){var y=mid[i];h+=line(78,ry,112,y,"fline2")+rect(112,y-18,92,36,"fbox",8)+tw(158,y+(String(b[0]).length*6.2>86?-3:5),b[0],86,"fval xs")});
    leaves.forEach(function(L,k){var y=4+k*rowh+rowh/2,l=L[1];h+=line(204,mid[L[0]],226,y,"fline2")+rect(226,y-16,W-228,32,l[2]||"fbox",8)+tw(226+(W-228)/2,y+(String(l[0]).length*6.2>88?-3:5),l[0],88,"fval xs")});
    return svg(H,h,f.label||"Frequency tree");
  },
  /* horizontal bars: items [label, value, cls] */
  bars:function(f){
    var it=f.items,rowh=34,lw=f.lw||96,vw=f.vw||74,x0=lw+4,bw=W-x0-vw,mx=f.max||Math.max.apply(null,it.map(function(i){return Math.abs(i[1])}))||1,
      neg=it.some(function(i){return i[1]<0}),z=neg?x0+bw*(f.zero||0.4):x0,h="";
    if(neg)bw=bw-(z-x0);
    it.forEach(function(i,k){var y=6+k*rowh,len=bw*Math.abs(i[1])/mx*(neg&&i[1]<0?(z-x0)/bw:1);
      h+=t(lw,y+17,esc(i[0]),"flbl","end");
      h+=rect(i[1]<0?z-len:z,y+4,len,20,i[2]||(i[1]<0?"fbad":"fc1"),4);
      h+=t(W-2,y+19,fm(i[1],f.u,f.dp),"fval","end")});
    if(neg)h+=line(z,2,z,6+it.length*rowh,"faxis");
    return svg(10+it.length*rowh,h,f.label||"Bar chart");
  },
  /* one bar split into parts [label, value, cls], with a legend */
  split:function(f){
    var tot=f.parts.reduce(function(a,p){return a+p[1]},0),x=10,bw=W-20,h="",y0=f.title?22:6;
    if(f.title)h+=t(W/2,14,esc(f.title),"flbl","middle");
    f.parts.forEach(function(p,i){var w=bw*p[1]/tot;h+=rect(x,y0,w,30,p[2]||["fc1","fc2","fgood","fmuted"][i%4],0);
      if(w>46&&!f.nopct)h+=t(x+w/2,y0+20,Math.round(p[1]/tot*100)+"%","fin","middle");x+=w});
    var y=y0+48;
    f.parts.forEach(function(p,i){h+=rect(12,y-11,12,12,p[2]||["fc1","fc2","fgood","fmuted"][i%4],3)+t(30,y,esc(p[0]),"flbl")+t(W-10,y,fm(p[1],f.u,f.dp),"fval","end");y+=22});
    if(f.total){h+=line(10,y-12,W-10,y-12,"fline")+t(30,y+4,esc(f.total),"flbl b")+t(W-10,y+4,fm(tot,f.u,f.dp),"fval","end");y+=22}
    return svg(y-6,h,f.label||"Split bar");
  },
  /* cash flows on a timeline: v [amounts], l [labels] */
  flows:function(f){
    var v=f.v,n=v.length,mx=Math.max.apply(null,v.map(Math.abs))||1,anyNeg=v.some(function(x){return x<0}),anyPos=v.some(function(x){return x>0}),
      U=anyPos?(anyNeg?70:96):0,D=anyNeg?(anyPos?44:80):0,ax=22+U,step=(W-48)/Math.max(n-1,1),h=ARROW;
    v.forEach(function(x,i){var cx=n===1?W/2:24+i*step,len=Math.max(12,(x<0?D:U)*Math.abs(x)/mx);
      if(x!==0)h+='<line x1="'+r1(cx)+'" y1="'+r1(ax)+'" x2="'+r1(cx)+'" y2="'+r1(x<0?ax+len:ax-len)+'" class="'+(x<0?"farrow bad":"farrow")+'" marker-end="url(#'+(x<0?"fab":"fa")+')"/>';
      if(x>0)h+=t(cx,ax-len-8,fm(x,f.u,f.dp),"fval sm","middle");
      else if(x<0)h+=t(cx+6,ax+len-2,fm(x,f.u,f.dp),"fval sm bad");
      if(f.l)h+=t(cx,ax+D+22,esc(f.l[i]),"flbl sm","middle")});
    h+=line(10,ax,W-10,ax,"faxis");
    return svg(ax+D+(f.l?30:10),h,f.label||"Cash flows over time");
  },
  /* line chart: s [[ys], [ys]], x [left label, right label], marks [[seriesIdx, i, label]] */
  line:function(f){
    var S=f.s,all=[].concat.apply([],S),lo=f.lo!=null?f.lo:Math.min(0,Math.min.apply(null,all)),hi=f.hi!=null?f.hi:Math.max.apply(null,all),
      x0=46,x1=W-12,y0=f.h?f.h-22:148,y1=24,h="";
    function px(i,n){return x0+(x1-x0)*i/(n-1)}function py(v){return y0-(y0-y1)*(v-lo)/((hi-lo)||1)}
    h+=line(x0,y0,x1,y0,"faxis")+line(x0,y0,x0,y1,"faxis");
    h+=t(x0-4,py(hi)+4,fs(hi,f.u,f.dp),"flbl sm","end")+t(x0-4,py(lo)+4,fs(lo,f.u,f.dp),"flbl sm","end");
    if(lo<0&&hi>0)h+=line(x0,py(0),x1,py(0),"fbase")+t(x0-4,py(0)+4,fm(0,f.u),"flbl sm","end");
    S.forEach(function(ys,k){h+=pl(ys.map(function(v,i){return[px(i,ys.length),py(v)]}),["fl1","fl2","fl3"][k])});
    (f.marks||[]).forEach(function(m){var ys=S[m[0]],x=px(m[1],ys.length),y=py(ys[m[1]]);h+='<circle cx="'+r1(x)+'" cy="'+r1(y)+'" r="5" class="'+(m[0]?"fdot2":"fdot")+'"/>'+t(x>W-60?x-8:x+8,y<y1+14?y+18:y-8,esc(m[2]),"fval sm",x>W-60?"end":null)});
    if(f.x)h+=t(x0,y0+15,esc(f.x[0]),"flbl sm")+t(x1,y0+15,esc(f.x[1]),"flbl sm","end");
    var H=y0+22;
    if(f.names){var lx=x0;f.names.forEach(function(nm,k){h+=line(lx,H+4,lx+16,H+4,["fl1","fl2","fl3"][k])+t(lx+20,H+8,esc(nm),"flbl sm");lx+=30+nm.length*6.5});H+=18}
    return svg(H,h,f.label||"Line chart");
  },
  /* n dots, the first `hit` highlighted */
  dots:function(f){
    var n=f.n,cols=f.cols||Math.min(n,10),rows=Math.ceil(n/cols),d=Math.min(26,(W-20)/cols),h="",x0=(W-cols*d)/2;
    for(var i=0;i<n;i++){var c=i%cols,r=Math.floor(i/cols);h+='<circle cx="'+r1(x0+c*d+d/2)+'" cy="'+r1(6+r*d+d/2)+'" r="'+r1(d*0.36)+'" class="'+(i<f.hit?"fc1":"fempty")+'"/>'}
    var H=12+rows*d;if(f.cap){h+=t(W/2,H+8,esc(f.cap),"flbl","middle");H+=16}
    return svg(H,h,f.cap||(f.hit+" of "+n));
  },
  /* number line: lo, hi, m [[value, label, cls]], jumps [[from, to, label]] */
  numline:function(f){
    var J=f.jumps||[],below=J.length>1,x0=20,x1=W-20,y=J.length?62:40,h=ARROW+line(x0,y,x1,y,"faxis");
    function px(v){return x0+(x1-x0)*(v-f.lo)/(f.hi-f.lo)}
    var M=(f.m||[]).slice().sort(function(a,b){return a[0]-b[0]}),up={};
    M.forEach(function(m,k){if(k>0&&!up[k-1]&&px(m[0])-px(M[k-1][0])<70&&!J.length)up[k]=1});
    (f.ticks||[]).forEach(function(v){var near=M.some(function(m){return Math.abs(px(m[0])-px(v))<24});h+=line(px(v),y-4,px(v),y+4,"faxis")+(near?"":t(px(v),y+18,fm(v,f.u,f.dp),"flbl sm","middle"))});
    J.forEach(function(j,k){var a=px(j[0]),b=px(j[1]),m=(a+b)/2,dn=below&&k%2===1;
      if(dn)h+='<path d="M'+r1(a)+','+(y+28)+' Q'+r1(m)+','+(y+72)+' '+r1(b)+','+(y+28)+'" class="fjump" marker-end="url(#fac)"/>'+t(m,y+66,esc(j[2]),"fval sm","middle");
      else h+='<path d="M'+r1(a)+','+(y-6)+' Q'+r1(m)+','+(y-42)+' '+r1(b)+','+(y-6)+'" class="fjump" marker-end="url(#fac)"/>'+t(m,y-30,esc(j[2]),"fval sm","middle")});
    M.forEach(function(m,k){h+='<circle cx="'+r1(px(m[0]))+'" cy="'+y+'" r="6" class="'+(m[2]||"fdot")+'"/>'+t(px(m[0]),up[k]?y-12:y+20,esc(m[1]),"fval sm","middle")});
    return svg(y+(below?76:28),h,f.label||"Number line");
  },
  /* option profit at expiry */
  payoff:function(f){
    var lo=f.lo,hi=f.hi,call=f.type==="call",K=f.K,p=f.p,x0=40,x1=W-12,y0=150,y1=12,pts=[];
    function pr(s){return (call?Math.max(s-K,0):Math.max(K-s,0))-p}
    var plo=-p*1.6,phi=Math.max(pr(lo),pr(hi))*1.05;
    function px(s){return x0+(x1-x0)*(s-lo)/(hi-lo)}function py(v){return y0-(y0-y1)*(v-plo)/(phi-plo)}
    for(var s=lo;s<=hi+1e-9;s+=(hi-lo)/60)pts.push([px(s),py(pr(s))]);
    var h=line(x0,py(0),x1,py(0),"faxis")+t(x0-4,py(0)+4,"$0","flbl sm","end")+t(x0-4,py(-p)+4,fm(-p,"$"),"flbl sm","end")
      +line(px(K),y1,px(K),y0,"fbase")+t(px(K),y0+14,"strike "+fm(K,"$"),"flbl sm","middle")+pl(pts,"fl1");
    var be=call?K+p:K-p;h+='<circle cx="'+r1(px(be))+'" cy="'+r1(py(0))+'" r="4" class="fdot2"/>';
    if(f.S!=null)h+='<circle cx="'+r1(px(f.S))+'" cy="'+r1(py(pr(f.S)))+'" r="6" class="fdot"/>'+t(px(f.S)+(px(f.S)>W-80?-8:8),py(pr(f.S))-8,"stock "+fm(f.S,"$"),"fval sm",px(f.S)>W-80?"end":null);
    h+=t(x0,12,(call?"Call":"Put")+": profit per share","flbl sm");
    return svg(y0+20,h,(call?"Call":"Put")+" profit at expiry");
  },
  /* small statement table: rows [label, value, style] (style: "", "sub" indented, "total", "neg", "head") */
  table:function(f){
    var h='<table class="ftable"><caption>'+esc(f.title||"")+'</caption>';
    f.rows.forEach(function(r){var st=r[2]||"";
      h+='<tr class="'+st+'"><th scope="row">'+esc(r[0])+'</th><td>'+(r[1]===""||r[1]==null?"":typeof r[1]==="number"?fm(r[1],f.u,f.dp):esc(r[1]))+'</td></tr>'});
    return h+'</table>';
  },
  /* waterfall: items [label, value] (negative = takes away), ends with a total bar */
  wf:function(f){
    var it=f.items,n=it.length+1,cw=(W-20)/n,run=0,mx=0,lo=0,h="",y0=150,top=16,bot=150;
    it.forEach(function(i){run+=i[1];mx=Math.max(mx,run);lo=Math.min(lo,run)});
    function py(v){return top+(bot-top)*(mx-v)/((mx-lo)||1)}
    run=0;
    it.forEach(function(i,k){var a=run,b=run+i[1],x=10+k*cw;run=b;
      h+=rect(x+4,py(Math.max(a,b)),cw-8,Math.max(2,Math.abs(py(a)-py(b))),k===0?"fc1":i[1]<0?"fbad":"fgood",3)+t(x+cw/2,py(Math.max(a,b))-4,fm(i[1],f.u,f.dp),"fval sm","middle")+tw(x+cw/2,y0+16,i[0],cw,"flbl xs")});
    var x=10+it.length*cw;
    if(f.ask){var ab=lo<0?bot:py(0);h+=rect(x+4,top,cw-8,ab-top,"fask",3)+t(x+cw/2,(top+ab)/2+6,"?","fop","middle")}  /* lo<0: span the whole range so the sign stays hidden */  /* question mode: don't give away the total */
    else h+=rect(x+4,py(Math.max(run,0)),cw-8,Math.max(2,Math.abs(py(run)-py(0))),run<0?"fbad":"fc2",3)+t(x+cw/2,py(Math.max(run,0))-4,fm(run,f.u,f.dp),"fval sm","middle");
    h+=tw(x+cw/2,y0+16,f.total||"Total",cw,"flbl xs b");
    h+=line(8,py(0),W-8,py(0),"faxis");
    return svg(y0+34,h,f.label||"Waterfall chart");
  },
  /* chain of boxes joined by operations: nodes [text], ops [text] */
  chain:function(f){
    var n=f.nodes.length,gap=(W-16)/n,L=Math.max.apply(null,f.nodes.map(function(s){return String(s).length})),want=L*7.8+18,bw=Math.min(gap-20,Math.max(60,want)),small=want>bw,h=ARROW;
    f.nodes.forEach(function(s,i){var cx=8+gap*i+gap/2,cls=f.hl===i?"fbox hl":"fbox";
      h+=rect(cx-bw/2,28,bw,36,cls,8)+t(cx,51,esc(s),small?"fval xs":"fval","middle");
      if(i<n-1){var a=cx+bw/2+2,b=cx+gap-bw/2-2;h+='<line x1="'+r1(a)+'" y1="46" x2="'+r1(b)+'" y2="46" class="farrow" marker-end="url(#fa)"/>'+t((a+b)/2,20,esc(f.ops[i]),"fop","middle")}});
    if(f.back){h+='<path d="M'+r1(8+gap*(n-0.5))+',70 Q'+W/2+',108 '+r1(8+gap*0.5)+',70" class="fjump bad" marker-end="url(#fab)"/>'+t(W/2,104,esc(f.back),"fop bad","middle");return svg(112,h,f.label||"Steps")}
    return svg(72,h,f.label||"Steps");
  },
  /* balance scale for an equation: left, right */
  balance:function(f){
    var h=line(W/2,40,W/2,110,"fbeam")+'<path d="M'+(W/2-26)+',118 L'+(W/2+26)+',118 L'+W/2+',104 z" class="fbase2"/>'+line(40,40,W-40,40,"fbeam")
      +line(70,40,70,58,"fbase")+line(W-70,40,W-70,58,"fbase")
      +rect(20,58,100,36,"fbox",8)+rect(W-120,58,100,36,"fbox",8)+t(70,81,esc(f.left),"fval","middle")+t(W-70,81,esc(f.right),"fval","middle");
    if(f.op)h+=t(W/2,22,esc(f.op),"fop","middle");
    return svg(124,h,f.left+" = "+f.right);
  },
  /* one-level probability tree: b [[probLabel, outcomeLabel, cls]] */
  tree:function(f){
    var n=f.b.length,H=Math.max(90,n*44+10),h='<circle cx="34" cy="'+H/2+'" r="7" class="fdot"/>';
    if(f.root)h+=t(34,H/2-14,esc(f.root),"flbl sm","middle");
    f.b.forEach(function(b,i){var y=(i+0.5)*H/n;var my=(H/2+y)/2;h+=line(41,H/2,170,y,"fline2")+t(100,Math.abs(y-H/2)<4?my-6:y<H/2?my-9:my+17,esc(b[0]),"fop sm","middle")+rect(176,y-17,W-182,34,b[2]||"fbox",8)+(String(b[1]).length*7.2>W-190?tw(176+(W-182)/2,y-2,b[1],W-190,"fval xs"):t(176+(W-182)/2,y+5,esc(b[1]),"fval","middle"))});
    return svg(H,h,f.label||"Probability tree");
  },
  /* donut: parts [label, value, cls] */
  pie:function(f){
    var tot=f.parts.reduce(function(a,p){return a+p[1]},0),cx=84,cy=84,R=70,r=40,a=-Math.PI/2,h="",cls=["fc1","fc2","fgood","fmuted","fbad"];
    f.parts.forEach(function(p,i){var b=a+2*Math.PI*p[1]/tot,large=b-a>Math.PI?1:0;
      if(p[1]/tot>0.9999){h+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(R+r)/2+'" class="fring '+(p[2]||cls[i%5])+'" stroke-width="'+(R-r)+'"/>'}
      else h+='<path d="M'+r1(cx+R*Math.cos(a))+','+r1(cy+R*Math.sin(a))+' A'+R+','+R+' 0 '+large+' 1 '+r1(cx+R*Math.cos(b))+','+r1(cy+R*Math.sin(b))+' L'+r1(cx+r*Math.cos(b))+','+r1(cy+r*Math.sin(b))+' A'+r+','+r+' 0 '+large+' 0 '+r1(cx+r*Math.cos(a))+','+r1(cy+r*Math.sin(a))+' z" class="'+(p[2]||cls[i%5])+'"/>';
      a=b;
      var y=34+i*26;h+=rect(176,y-11,12,12,p[2]||cls[i%5],3)+t(194,y,esc(p[0]),"flbl")+t(W-6,y,f.u==="%"?Math.round(p[1]/tot*100)+"%":fm(p[1],f.u,f.dp),"fval","end")});
    if(f.center)h+=t(cx,cy+5,esc(f.center),"fval","middle");
    return svg(Math.max(172,34+f.parts.length*26),h,f.label||"Pie chart");
  },
  /* bell curve with a shaded band (in standard deviations) */
  bell:function(f){
    var x0=10,x1=W-10,y0=120,top=14,pts=[],h="",m=f.mean,s=f.sd,lo=f.from==null?-1:f.from,hi=f.to==null?1:f.to;
    function px(z){return x0+(x1-x0)*(z+3.2)/6.4}function py(z){return y0-(y0-top)*Math.exp(-z*z/2)}
    var band=[[px(Math.max(lo,-3.2)),y0]];for(var z=Math.max(lo,-3.2);z<=Math.min(hi,3.2)+1e-9;z+=0.05)band.push([px(z),py(z)]);band.push([px(Math.min(hi,3.2)),y0]);
    h+='<polygon class="fband" points="'+band.map(function(p){return r1(p[0])+","+r1(p[1])}).join(" ")+'"/>';
    for(z=-3.2;z<=3.2;z+=0.05)pts.push([px(z),py(z)]);
    h+=pl(pts,"fl1")+line(x0,y0,x1,y0,"faxis");
    [-2,-1,0,1,2].forEach(function(z){h+=line(px(z),y0,px(z),y0+4,"faxis")+t(px(z),y0+16,fm(m+z*s,f.u,f.dp),"flbl sm","middle")});
    if(f.cap)h+=t(px((Math.max(lo,-3)+Math.min(hi,3))/2),y0-24,esc(f.cap),"fval","middle");
    return svg(y0+22,h,f.label||"Bell curve");
  },
  /* list of tiles, e.g. series terms: items [text], hl index */
  tiles:function(f){
    var n=f.items.length,gap=f.ops?18:6,bw=Math.min(56,(W-10-(n-1)*gap)/n),x0=(W-(n*bw+(n-1)*gap))/2,h="";
    f.items.forEach(function(s,i){var x=x0+i*(bw+gap),hh=f.grow?Math.max(5,70*(f.vals[i]/Math.max.apply(null,f.vals))):34,y=f.grow?84-hh:10;
      h+=rect(x,y,bw,hh,i===f.hl?"fc2":"fc1",6)+t(x+bw/2,f.grow?100:32,esc(s),f.grow?"fval sm":"fin","middle");
      if(f.ops&&i<n-1)h+=t(x+bw+gap/2,f.grow?60:31,esc(f.ops[i]),"fop sm","middle")});
    if(f.cap)h+=t(W/2,f.grow?120:66,esc(f.cap),"flbl","middle");
    return svg(f.grow?(f.cap?128:108):(f.cap?74:52),h,f.label||"Sequence");
  },
  /* histogram: items [label, value, cls], vertical columns; hl index; vals:false hides the numbers */
  hist:function(f){
    var it=f.items,n=it.length,gap=n>8?2:6,cw=(W-16-(n-1)*gap)/n,mx=f.max||Math.max.apply(null,it.map(function(i){return i[1]}))||1,y0=132,top=20,h="",show=f.vals!==false&&n<=12;
    it.forEach(function(i,k){var x=8+k*(cw+gap),hh=(y0-top)*i[1]/mx;
      h+=rect(x,y0-hh,cw,hh,i[2]||(k===f.hl?"fc2":"fc1"),3);
      if(show)h+=t(x+cw/2,y0-hh-5,fm(i[1],f.u,f.dp),"fval sm","middle");
      if(n<=12||k%Math.ceil(n/8)===0)h+=t(x+cw/2,y0+15,esc(i[0]),"flbl sm","middle")});
    h+=line(4,y0,W-4,y0,"faxis");
    var H=y0+22;if(f.cap){h+=t(W/2,H+10,esc(f.cap),"flbl","middle");H+=20}
    return svg(H,h,f.label||f.cap||"Histogram");
  },
  /* many simulated paths: s [[ys], …], bad [indexes drawn red], hl [ys] drawn bold, ref [value, label], x [left, right] */
  paths:function(f){
    var S=f.s,all=[].concat.apply([],S),lo=f.lo!=null?f.lo:Math.min(0,Math.min.apply(null,all)),hi=f.hi!=null?f.hi:Math.max.apply(null,all),
      x0=50,x1=W-12,y0=f.h?f.h-22:150,y1=12,h="",bad=f.bad||[];
    function px(i,n){return x0+(x1-x0)*i/(n-1)}function py(v){v=Math.max(lo,Math.min(hi,v));return y0-(y0-y1)*(v-lo)/((hi-lo)||1)}
    h+=line(x0,y0,x1,y0,"faxis")+line(x0,y0,x0,y1,"faxis");
    h+=t(x0-4,py(hi)+4,fs(hi,f.u,f.dp),"flbl sm","end")+t(x0-4,py(lo)+4,fs(lo,f.u,f.dp),"flbl sm","end");
    S.forEach(function(ys,k){h+=pl(ys.map(function(v,i){return[px(i,ys.length),py(v)]}),"fpath"+(bad.indexOf(k)>=0?" bad":""))});
    if(f.ref)h+=line(x0,py(f.ref[0]),x1,py(f.ref[0]),"fbase")+(Math.min(Math.abs(py(f.ref[0])-py(lo)),Math.abs(py(f.ref[0])-py(hi)))>14?t(x0-4,py(f.ref[0])+4,fs(f.ref[0],f.u,f.dp),"flbl sm","end"):"")+(f.ref[1]?t(x1,py(f.ref[0])-5,esc(f.ref[1]),"fval sm","end"):"");
    if(f.hl)h+=pl(f.hl.map(function(v,i){return[px(i,f.hl.length),py(v)]}),"fl1");
    if(f.x)h+=t(x0,y0+15,esc(f.x[0]),"flbl sm")+t(x1,y0+15,esc(f.x[1]),"flbl sm","end");
    var H=y0+22;if(f.cap){h+=t(W/2,H+10,esc(f.cap),"flbl","middle");H+=20}
    return svg(H,h,f.label||f.cap||"Simulated paths");
  },
  /* risk-return chart: pts [[label, risk %, return %, cls]], line [[risk, ret], [risk, ret]] drawn dashed, xmax, ymax */
  rr:function(f){
    var xm=f.xmax||25,ym=f.ymax||12,x0=40,x1=W-14,y0=150,y1=12,h=ARROW;
    function px(v){return x0+(x1-x0)*v/xm}function py(v){return y0-(y0-y1)*v/ym}
    h+=line(x0,y0,x1,y0,"faxis")+line(x0,y0,x0,y1,"faxis");
    h+=t(x0-4,py(ym)+4,ym+"%","flbl sm","end")+t(x0-4,y0+4,"0%","flbl sm","end")+t(x1,y0+15,xm+"%","flbl sm","end")+t((x0+x1)/2,y0+15,"Risk (volatility) →","flbl sm","middle");
    h+=t(x0+4,y1+2,"↑ Return","flbl sm");
    if(f.line)h+=line(px(f.line[0][0]),py(f.line[0][1]),px(f.line[1][0]),py(f.line[1][1]),"fbase");
    f.pts.forEach(function(p){var x=px(p[1]),y=py(p[2]),right=x>W-90;
      h+='<circle cx="'+r1(x)+'" cy="'+r1(y)+'" r="6" class="'+(p[3]||"fdot")+'"/>'+t(right?x-10:x+10,y+4,esc(p[0]),"fval sm",right?"end":null)});
    var H=y0+22;if(f.cap){h+=t(W/2,H+8,esc(f.cap),"flbl","middle");H+=20}
    return svg(H,h,f.label||f.cap||"Risk and return");
  }
};
function render(f){
  var fn=FIGS[f&&f.k];
  if(!fn)throw new Error("Unknown figure type: "+(f&&f.k));
  return fn(f);
}
var root=typeof window!=="undefined"?window:globalThis;
root.MT=root.MT||{};root.MT.fig=render;root.MT.FIGS=FIGS;
})();
