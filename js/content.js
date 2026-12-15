/* Lessons and practice problems.

   UNITS -> lessons -> steps. Each lesson practises one skill (SKILLS), and each skill has generators that
   make fresh problems with random numbers, used in lessons ("gen" steps), practice and spaced review.

   Ids are saved in progress and in the sync Sheet: never rename or reuse a unit, lesson or skill id.
   Add new lessons at the end of a unit, and new units at the end of UNITS.

   Step types
     {t:"read", html, code?, widget?}                         explainer; widget is a key of WIDGETS in app.js
     {t:"choice", q, opts:[...], a, why?, fb?:{index:msg}, code?}
     {t:"num", q, a, pre?, post?, tol?, why?, hints?:[[value,msg],...], code?}
     {t:"gen", n?}                                            n generated problems from the lesson's skill
   In html, <span class="f">...</span> shows a formula. */
(function(){
"use strict";

/* ---------- helpers ---------- */
function ri(a,b){return a+Math.floor(Math.random()*(b-a+1))}
function pick(a){return a[Math.floor(Math.random()*a.length)]}
function r2(x){return Math.round(x*100)/100}
function r4(x){return Math.round(x*10000)/10000}
/* a worked example box for read steps: we("question", ["step 1", "step 2", ...]) */
function we(q,steps){return "<div class='we'><p class='wet'>Worked example</p><p class='weq'>"+q+"</p><ol>"+steps.map(function(x){return "<li>"+x+"</li>"}).join("")+"</ol></div>"}
function fmt(x,dp){
  dp=dp==null?2:dp;
  return Number(x).toLocaleString("en-US",{maximumFractionDigits:dp});
}
function money(x){
  var whole=Math.abs(x-Math.round(x))<1e-9;
  return (x<0?"−$":"$")+Math.abs(x).toLocaleString("en-US",{minimumFractionDigits:whole?0:2,maximumFractionDigits:2});
}
function pct(x){return (x<0?"−":"")+fmt(Math.abs(x))+"%"}
function signed(x){return (x>0?"+":x<0?"−":"")+fmt(Math.abs(x))+"%"}
/* Simplified example tax brackets for the taxes unit. Not real rates: real brackets change every year. */
var BRACKETS=[[50000,0.2],[100000,0.3],[Infinity,0.4]];
function taxOn(inc){var t=0,lo=0;BRACKETS.forEach(function(b){if(inc>lo)t+=(Math.min(inc,b[0])-lo)*b[1];lo=b[0]});return r2(t)}
function topRate(inc){for(var i=0;i<BRACKETS.length;i++)if(inc<=BRACKETS[i][0])return BRACKETS[i][1];return BRACKETS[BRACKETS.length-1][1]}
function taxWhy(inc){
  var parts=[],lo=0;
  BRACKETS.forEach(function(b){if(inc>lo){var slice=Math.min(inc,b[0])-lo;parts.push(fmt(slice)+" × "+b[1])}lo=b[0]});
  return parts.join(" + ")+" = "+money(taxOn(inc));
}
/* superscript for figure text (SVG can't use <sup>): whole numbers only, decimals fall back to ^ */
function sup(x){x=String(x).replace("-","−");if(!/^−?[0-9]+$/.test(x))return "^"+x;var m={"0":"⁰","1":"¹","2":"²","3":"³","4":"⁴","5":"⁵","6":"⁶","7":"⁷","8":"⁸","9":"⁹","−":"⁻"};return x.split("").map(function(c){return m[c]}).join("")}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
/* Multiple choice with the right answer shuffled in. wrongs: [[text, feedback?], ...] */
function choice(q,right,wrongs,why,code){
  var seen={},opts=[{x:right,f:null}];seen[right]=1;
  wrongs.forEach(function(w){w=Array.isArray(w)?w:[w];if(!seen[w[0]]){seen[w[0]]=1;opts.push({x:w[0],f:w[1]||null})}});
  opts=shuffle(opts);
  var fb={};opts.forEach(function(o,i){if(o.f)fb[i]=o.f});
  return{t:"choice",q:q,opts:opts.map(function(o){return o.x}),a:opts.findIndex(function(o){return o.x===right}),why:why,fb:fb,code:code};
}

/* ---------- skills and their problem generators ---------- */
var SKILLS={

"pct-convert":{name:"Percents, decimals, fractions",gens:[
  function(){
    var d=pick([0.03,0.05,0.07,0.12,0.25,0.4,0.45,0.6,0.08,0.125,0.9,1.25,1.5,0.015,0.035]);
    return{t:"num",q:"Write <b>"+d+"</b> as a percent.",a:r4(d*100),post:"%",
      hints:[[d,"That's the decimal unchanged. Multiply by 100: move the point two places right."],[r4(d*10),"Move the point two places, not one."],[r4(d*1000),"Too far. Move the point two places right."]],
      why:"Multiply by 100: "+d+" × 100 = "+fmt(d*100,4)+"<br>(The point moves two places right.) Add the % sign: "+fmt(d*100,4)+"%"};
  },
  function(){
    var p=pick([4,8,15,30,45,60,75,2.5,120,250,0.5,12.5]);
    return{t:"num",q:"Write <b>"+p+"%</b> as a decimal.",a:r4(p/100),
      hints:[[p,"Percent means out of 100, so divide by 100."],[r4(p/10),"Move the point two places left, not one."],[r4(p/1000),"Too far. Move the point two places left."]],
      why:"Drop the % sign and divide by 100: "+p+" ÷ 100 = "+fmt(p/100,4)+"<br>(The point moves two places left.)"};
  },
  function(){
    var f=pick([[1,2],[1,4],[3,4],[1,5],[2,5],[3,5],[4,5],[1,8],[3,8],[7,10],[3,20],[9,20],[7,25],[1,25],[3,2]]);
    var d=f[0]/f[1];
    return{t:"num",q:"Write <b>"+f[0]+"/"+f[1]+"</b> as a percent.",a:r4(d*100),post:"%",
      hints:[[r4(d),"That's the decimal. Multiply by 100 to get the percent."]],
      why:"Divide top by bottom: "+f[0]+" ÷ "+f[1]+" = "+fmt(d,4)+"<br>Multiply by 100: "+fmt(d,4)+" × 100 = "+fmt(d*100,4)+"%"};
  }
]},

"pct-of":{name:"Percent of a number",gens:[
  function(){
    var p=pick([5,10,15,20,25,30,40,50,60,75]),y=20*ri(1,20),a=p*y/100;
    return{fig:{k:"grid",n:p,cap:p+" of every 100"},t:"num",q:"What is <b>"+p+"% of "+y+"</b>?",a:a,
      hints:[[p*y,"Turn the percent into a decimal first: "+p+"% = "+p/100+"."],[y-a,"That's what's left after taking "+p+"% away. The question asks for the "+p+"% itself."]],
      why:p+"% as a decimal: "+p/100+"<br>Multiply: "+p/100+" × "+y+" = "+fmt(a)};
  },
  function(){
    var bill=pick([40,48,60,80,120,36,90,150]),tip=pick([15,18,20]),a=r2(bill*tip/100);
    return{t:"num",q:"A "+money(bill)+" restaurant bill. You tip "+tip+"%. How much is the tip?",a:a,pre:"$",
      hints:[[r2(bill+a),"That's the bill plus the tip. The question asks for the tip alone."]],
      why:"The tip is "+tip+"% of "+money(bill)+"<br>"+tip+"% as a decimal: "+tip/100+"<br>Multiply: "+tip/100+" × "+bill+" = "+money(a)};
  },
  function(){
    var price=pick([20,50,80,100,150,200,250,40]),tax=pick([5,8,13,15]),a=r2(price*(1+tax/100));
    return{t:"num",q:"A "+money(price)+" item plus "+tax+"% sales tax. What's the total?",a:a,pre:"$",
      hints:[[r2(price*tax/100),"That's just the tax. The total is the price plus the tax."]],
      why:"Tax: "+tax/100+" × "+price+" = "+money(r2(price*tax/100))+"<br>Total: "+money(price)+" + "+money(r2(price*tax/100))+" = "+money(a)+"<br>(Shortcut: "+price+" × "+(1+tax/100)+")"};
  },
  function(){
    var price=pick([40,60,80,120,250,500,90]),off=pick([10,15,20,25,30,40]),a=r2(price*(1-off/100));
    return{t:"num",q:"A "+money(price)+" jacket is "+off+"% off. What's the sale price?",a:a,pre:"$",
      hints:[[r2(price*off/100),"That's the discount. Subtract it from the price."],[r2(price*(1+off/100)),"A discount lowers the price. Multiply by (1 − "+off/100+")."]],
      why:"Discount: "+off/100+" × "+price+" = "+money(r2(price*off/100))+"<br>Sale price: "+money(price)+" − "+money(r2(price*off/100))+" = "+money(a)+"<br>(Shortcut: you pay "+(100-off)+"%, so "+price+" × "+r2(1-off/100)+")"};
  },
  function(){
    var c=pick([[8,50],[4,75],[16,25],[12,50],[6,50],[18,50],[36,25],[44,25],[3,200]]),a=c[0]*c[1]/100;
    return{t:"num",q:"What is <b>"+c[0]+"% of "+c[1]+"</b>? Try the swap trick.",a:a,
      hints:[[c[0]*c[1],"Divide by 100: percent means out of 100."]],
      why:"Swap: "+c[0]+"% of "+c[1]+" = "+c[1]+"% of "+c[0]+"<br>"+c[1]+"% as a decimal: "+c[1]/100+"<br>Multiply: "+c[1]/100+" × "+c[0]+" = "+fmt(a)};
  }
]},

"pct-change":{name:"Percent change",gens:[
  function(){
    var o,p,n,tries=0;
    do{o=pick([20,25,40,50,80,100,120,200,250,400,500,800]);p=pick([-50,-40,-25,-20,-10,-5,5,10,15,20,25,30,40,50,60,75,100,150]);n=r2(o*(1+p/100));tries++}
    while(Math.abs(n*100-Math.round(n*100))>1e-6&&tries<20);
    return{fig:{k:"bars",items:[["Before",o],["After",n,"fc2"]],u:"$"},t:"num",q:"A price goes from <b>"+money(o)+"</b> to <b>"+money(n)+"</b>. What's the percent change? (Use − for a drop.)",a:p,post:"%",
      hints:[[r2((n-o)/n*100),"You divided by the new price. Divide by where it started: "+money(o)+"."],[r2(n-o),"That's the change in dollars. Divide it by the starting price."],[-p,"Check the sign: the price went "+(p>0?"up":"down")+"."]],
      why:"Change: "+fmt(n)+" − "+fmt(o)+" = "+fmt(r2(n-o))+"<br>Divide by the start: "+fmt(r2(n-o))+" ÷ "+fmt(o)+" = "+fmt(p/100)+"<br>As a percent: "+signed(p)};
  },
  function(){
    var o=pick([40,60,80,120,200,250,400]),p=pick([-25,-20,-10,10,15,20,25,50]),a=r2(o*(1+p/100));
    return{t:"num",q:"A "+money(o)+" stock "+(p>0?"rises ":"falls ")+Math.abs(p)+"%. What's it worth now?",a:a,pre:"$",
      hints:[[r2(Math.abs(o*p/100)),"That's the size of the change. Apply it to the starting price."],[r2(o*(1-p/100)),"Check the direction: it "+(p>0?"rose":"fell")+"."]],
      why:"A "+(p>0?"rise":"fall")+" of "+Math.abs(p)+"% is a multiplier of "+r2(1+p/100)+"<br>"+o+" × "+r2(1+p/100)+" = "+money(a)};
  },
  function(){
    var o=pick([40000,48000,50000,60000,80000]),p=pick([5,10,20,25,50]),n=o*(1+p/100);
    return{t:"num",q:"After a "+p+"% raise, a salary is <b>"+money(n)+"</b>. What was it before the raise?",a:o,pre:"$",
      hints:[[r2(n*(1-p/100)),"Taking "+p+"% off the new salary doesn't undo the raise: the "+p+"% was of the old salary. Divide by "+(1+p/100)+"."]],
      why:"New = old × "+(1+p/100)+"<br>So old = "+fmt(n)+" ÷ "+(1+p/100)+" = "+money(o)+"<br>Check: "+p+"% of "+fmt(o)+" is "+fmt(o*p/100)+", and "+fmt(o)+" + "+fmt(o*p/100)+" = "+fmt(n)+" ✓"};
  }
]},

"pct-chain":{name:"Back-to-back changes",gens:[
  function(){
    var c=pick([[10,-10],[-10,10],[20,-20],[50,-50],[-50,50],[20,30],[10,10],[50,50],[-20,-25],[25,-20],[-40,50],[100,-50],[-30,30]]);
    var a=r2(((1+c[0]/100)*(1+c[1]/100)-1)*100);
    return{fig:{k:"chain",nodes:["start","?","?"],ops:[signed(c[0]),signed(c[1])]},t:"num",q:"A price changes <b>"+signed(c[0])+"</b>, then <b>"+signed(c[1])+"</b>. What's the overall percent change? (Use − for a drop.)",a:a,post:"%",
      hints:[[c[0]+c[1],"Percents don't add when they happen one after another. Multiply the factors: "+r2(1+c[0]/100)+" × "+r2(1+c[1]/100)+"."]],
      why:"Multipliers: "+signed(c[0])+" is × "+r2(1+c[0]/100)+", "+signed(c[1])+" is × "+r2(1+c[1]/100)+"<br>Multiply: "+r2(1+c[0]/100)+" × "+r2(1+c[1]/100)+" = "+r4((1+c[0]/100)*(1+c[1]/100))+"<br>Subtract 1 for the change: "+signed(a)};
  },
  function(){
    var l=pick([10,20,25,40,50,60,75,80,90]),a=r2(l/(100-l)*100);
    return{fig:{k:"numline",lo:0,hi:100,ticks:[0,25,50,75,100],m:[[100,"start"],[100-l,"after the loss","fdot2"]],jumps:[[100,100-l,"−"+l+"%"],[100-l,100,"+?"]]},t:"num",q:"An investment loses <b>"+l+"%</b>. What percent gain gets it back to where it started?",a:a,post:"%",tol:0.1,
      hints:[[l,"The gain happens on a smaller amount, so it has to be bigger than "+l+"%."]],
      why:"Start with $100. After −"+l+"% you have $"+(100-l)+"<br>Back to $100 needs +$"+l+"<br>As a percent of $"+(100-l)+": "+l+" ÷ "+(100-l)+" = "+fmt(a,1)+"%"};
  }
]},

"pct-points":{name:"Percentage points and fees",gens:[
  function(){
    var c=pick([[2,3],[4,5],[1.5,4.5],[5,4],[3,6],[0.5,1],[6,4.5],[2.5,5],[8,6]]),a=r2(c[1]-c[0]);
    return{t:"num",q:"An interest rate goes from "+c[0]+"% to "+c[1]+"%. How many <b>percentage points</b> did it change? (Use − for a drop.)",a:a,post:" pts",
      hints:[[r2((c[1]-c[0])/c[0]*100),"That's the percent change. Percentage points are a plain subtraction: "+c[1]+" − "+c[0]+"."]],
      why:"Percentage points are a plain subtraction:<br>"+c[1]+" − "+c[0]+" = "+fmt(a)+" points"};
  },
  function(){
    var c=pick([[2,3],[4,5],[1.5,4.5],[5,4],[3,6],[0.5,1],[6,4.5],[2.5,5],[8,6]]),a=r2((c[1]-c[0])/c[0]*100);
    return{t:"num",q:"An interest rate goes from "+c[0]+"% to "+c[1]+"%. What's the <b>percent change</b> in the rate? (Use − for a drop.)",a:a,post:"%",
      hints:[[r2(c[1]-c[0]),"That's the change in percentage points. For percent change, divide by the starting rate."],[r2(c[1]/c[0]*100),"That's the new rate as a percent of the old one. Subtract 100 for the change."]],
      why:"Change in points: "+c[1]+" − "+c[0]+" = "+fmt(r2(c[1]-c[0]))+"<br>Divide by the starting rate: "+fmt(r2(c[1]-c[0]))+" ÷ "+c[0]+" = "+fmt(r4((c[1]-c[0])/c[0]))+"<br>As a percent: "+signed(a)};
  },
  function(){
    var c=pick([[8,2],[6,1.5],[10,1],[5,1],[7,2],[4,1],[8,1],[6,2]]),a=r2(c[1]/c[0]*100);
    return{t:"num",q:"A fund earns "+c[0]+"% a year before fees, and the fee is "+c[1]+"% a year. What percent of the return do the fees take?",a:a,post:"%",tol:0.1,
      hints:[[c[1],"That's the fee rate. Compare the fee with the return: "+c[1]+" ÷ "+c[0]+"."],[r2(c[0]-c[1]),"That's what you keep. The question asks what share the fee takes."]],
      why:"Fee ÷ return: "+c[1]+" ÷ "+c[0]+" = "+fmt(r4(c[1]/c[0]))+"<br>"+fmt(a,1)+"% of the return goes to fees"};
  }
]},

"grow-factor":{name:"Growth factors",gens:[
  function(){
    var p=pick([3,4,5,6,7,8,9,12,15,2.5,25,-5,-10,-12,-20,-3]),a=r4(1+p/100),d=r4(Math.abs(p)/100);
    var words=p>0?"a <b>"+p+"% rise</b>":"a <b>"+(-p)+"% drop</b>";
    return{t:"num",q:"What's the growth factor for "+words+"?",a:a,
      hints:[[r4(p/100),"That's just the rate. Add the 100% you keep: 1 + ("+r4(p/100)+")."],[r4(1-p/100),"That's the factor for the opposite direction."],[r4(1+p/10),"Check the decimal: "+Math.abs(p)+"% = "+d+"."]],
      why:Math.abs(p)+"% as a decimal: "+d+"<br>"+(p>0?"A rise, so add it to 1: 1 + ":"A drop, so take it from 1: 1 − ")+d+" = "+a};
  },
  function(){
    var f=pick([1.04,1.09,1.15,1.025,0.92,0.85,0.97,1.5,2]),d=r4(f-1),a=r2(d*100);
    return{t:"num",q:"A growth factor of <b>"+f+"</b> means what percent change? (Type − for a drop.)",a:a,post:"%",
      hints:[[r2(f*100),"Subtract 1 first (the part you keep), then multiply by 100."],[d,"That's the decimal. Multiply by 100 for the percent."]],
      why:"Subtract 1: "+f+" − 1 = "+(d<0?"−"+(-d):d)+"<br>Multiply by 100: "+signed(a)+(a<0?" (a drop)":" (a rise)")};
  },
  function(){
    var b=pick([1000,2000,2500,4000,5000,800]),p=pick([3,4,5,6,8,10]),f=r4(1+p/100),a=r2(b*f);
    return{t:"num",q:"A "+money(b)+" balance grows "+p+"% this year. What's the new balance?",a:a,pre:"$",
      hints:[[r2(b*p/100),"That's the growth alone. The new balance includes what you started with."]],
      why:"Growth factor: 1 + "+r4(p/100)+" = "+f+"<br>New balance: "+fmt(b)+" × "+f+" = "+money(a),code:"let balance = "+b+";\nbalance *= "+f+"; // +"+p+"%"};
  }
]},

"grow-simple":{name:"Simple vs. compound",gens:[
  function(){
    var P=pick([1000,2000,5000,10000,500]),r=pick([10,5,20]),n=pick([2,3]),f=r4(1+r/100),b=P,lines=["Growth factor: "+f];
    for(var y=1;y<=n;y++){var nb=r2(b*f);lines.push("Year "+y+": "+fmt(b)+" × "+f+" = "+money(nb));b=nb}
    return{t:"num",q:money(P)+" earns "+r+"% a year, <b>compounded</b>. What's the balance after "+n+" years?",a:b,pre:"$",
      hints:[[r2(P*(1+r*n/100)),"That's simple interest. With compounding, each year's "+r+"% is on the bigger balance."]],
      why:lines.join("<br>")};
  },
  function(){
    var P=pick([1000,2000,5000]),r=pick([4,5,6,10]),n=pick([5,10,20]),I=P*r/100,a=r2(P+I*n);
    return{t:"num",q:money(P)+" earns <b>simple interest</b> of "+r+"% a year: "+money(I)+" every year. What's the balance after "+n+" years?",a:a,pre:"$",
      hints:[[r2(P*Math.pow(1+r/100,n)),"That's compound interest. Simple interest pays the same dollars every year."],[r2(I*n),"That's the interest alone. Add the "+money(P)+" you started with."]],
      why:"Interest each year: "+r+"% of "+fmt(P)+" = "+money(I)+"<br>"+n+" years: "+n+" × "+fmt(I)+" = "+money(I*n)+"<br>Balance: "+fmt(P)+" + "+fmt(I*n)+" = "+money(a)};
  },
  function(){
    var P=pick([100,1000,200]),f=pick([1.1,1.5,2]),n=3,r=Math.round((f-1)*100),b1=r2(P*f),b2=r2(b1*f),b3=r2(b2*f);
    var right=money(b3);
    return choice("What is <b>b</b> after this loop runs?",right,
      [[money(r2(P*(1+(f-1)*n))),"That's simple growth: it adds the same "+money(P*(f-1))+" each time. Here each pass multiplies the new b."],
       [money(r2(P*f*n)),"That multiplies by "+f+" once and then by 3. The loop multiplies by "+f+" three times."],
       [money(b1),"The loop body runs 3 times, not once."]],
      "The loop runs 3 times, multiplying b by "+f+" each time:<br>"+fmt(P)+" × "+f+" = "+fmt(b1)+"<br>"+fmt(b1)+" × "+f+" = "+fmt(b2)+"<br>"+fmt(b2)+" × "+f+" = "+right,
      "let b = "+P+";\nfor (let y = 0; y < 3; y++) {\n  b *= "+f+"; // +"+r+"%\n}");
  }
]},

"grow-fv":{name:"Future and present value",gens:[
  function(){
    var c=pick([[5,10,1.629],[7,10,1.967],[6,12,2.012],[8,9,1.999],[4,20,2.191],[10,10,2.594],[6,20,3.207],[7,30,7.612],[5,30,4.322],[3,15,1.558],[8,25,6.848]]);
    var P=pick([1000,2000,5000,10000,25000]),a=r2(P*c[2]);
    return{t:"num",q:"(1."+(c[0]<10?"0":"")+c[0]+")<sup>"+c[1]+"</sup> ≈ "+c[2]+". What does "+money(P)+" grow to in "+c[1]+" years at "+c[0]+"% a year?",a:a,pre:"$",tol:P*0.001+1,
      hints:[[r2(P*(1+c[0]*c[1]/100)),"That's simple interest. Use the factor: "+money(P)+" × "+c[2]+"."],[r2(P/c[2]),"That divides by the factor, which goes back in time. Growing forward multiplies."]],
      why:"The factor is given: "+c[2]+"<br>Growing forward, so multiply<br>FV = "+fmt(P)+" × "+c[2]+" = "+money(a)};
  },
  function(){
    var c=pick([[5,10,1.629],[7,10,1.967],[6,12,2.012],[4,20,2.191],[10,10,2.594],[6,20,3.207]]);
    var T=pick([10000,20000,50000,100000]),a=r2(T/c[2]);
    return{t:"num",q:"(1."+(c[0]<10?"0":"")+c[0]+")<sup>"+c[1]+"</sup> ≈ "+c[2]+". How much do you need to invest today to have "+money(T)+" in "+c[1]+" years at "+c[0]+"%?",a:a,pre:"$",tol:T*0.001+1,
      hints:[[r2(T*c[2]),"That grows "+money(T)+" forward. To go back in time, divide by the factor."]],
      why:"The factor is given: "+c[2]+"<br>Going back in time, so divide<br>PV = "+fmt(T)+" ÷ "+c[2]+" = "+money(a)};
  },
  function(){
    var P=pick([1000,2000,5000]),r=pick([4,5,6,8]),n=pick([10,15,20]),g="1.0"+r;
    return choice("Which works out "+money(P)+" invested at "+r+"% a year for "+n+" years?",
      fmt(P)+" × "+g+"<sup>"+n+"</sup>",
      [[fmt(P)+" × 0.0"+r+"<sup>"+n+"</sup>","0.0"+r+" is the rate on its own. The factor is 1 + rate."],
       [fmt(P)+" × "+g+" × "+n,"That multiplies by "+n+" instead of compounding "+n+" times."],
       [fmt(P)+" × (1 + 0.0"+r+" × "+n+")","That's simple interest: no interest on interest."]],
      "P = "+fmt(P)+", r = 0.0"+r+", n = "+n+"<br>FV = P × (1 + r)<sup>n</sup> = "+fmt(P)+" × "+g+"<sup>"+n+"</sup>",
      "const fv = "+P+" * Math.pow("+g+", "+n+");");
  }
]},

"grow-72":{name:"The Rule of 72",gens:[
  function(){
    var r=pick([2,3,4,6,8,9,12,18,24]),a=72/r;
    return{t:"num",q:"Using the Rule of 72, about how many years does money take to double at <b>"+r+"%</b> a year?",a:a,post:" years",
      hints:[[r2(r/72),"Flip it: 72 ÷ rate."],[r2(100/r),"Use 72, not 100: 72 ÷ "+r+"."]],
      why:"Years to double ≈ 72 ÷ rate<br>72 ÷ "+r+" = "+a+" years"};
  },
  function(){
    var n=pick([4,6,8,9,12,18,24]),a=72/n;
    return{t:"num",q:"You want your money to double in <b>"+n+" years</b>. About what yearly return do you need?",a:a,post:"%",
      hints:[[r2(100/n),"Use 72, not 100: 72 ÷ "+n+"."]],
      why:"Rate ≈ 72 ÷ years<br>72 ÷ "+n+" = "+a+"%"};
  },
  function(){
    var r=pick([6,8,9,12,18]),d=pick([2,3,4]),P=pick([1000,5000,10000]),yrs=72/r*d,a=P*Math.pow(2,d);
    return{t:"num",q:"About how much does "+money(P)+" grow to in "+yrs+" years at "+r+"%? (How many times does it double?)",a:a,pre:"$",
      hints:[[P*d,"Doubling "+d+" times is × 2"+(d===2?"²":d===3?"³":"⁴")+" = × "+Math.pow(2,d)+", not × "+d+"."],[P*2,"It doubles every "+72/r+" years, so in "+yrs+" years it doubles "+d+" times."]],
      why:"Doubling time: 72 ÷ "+r+" = "+72/r+" years<br>"+yrs+" ÷ "+72/r+" = "+d+" doublings: × "+Math.pow(2,d)+"<br>"+fmt(P)+" × "+Math.pow(2,d)+" = "+money(a)};
  }
]},

"grow-real":{name:"Inflation and real returns",gens:[
  function(){
    var n=pick([4,5,6,7,8,10]),i=pick([1,2,2.5,3,4,6]),a=r2(n-i);
    return{t:"num",q:"An investment returns "+n+"% a year and inflation is "+i+"%. Roughly what's the <b>real</b> return? (Type − for a negative.)",a:a,post:"%",tol:0.05,
      hints:[[r2(n+i),"Inflation eats into your return, so subtract it."]],
      why:"Real ≈ return − inflation<br>"+n+" − "+i+" = "+pct(a)+(a<0?": you lose buying power":" a year in buying power")};
  },
  function(){
    var c=pick([[2,10,1.219],[3,10,1.344],[2,20,1.486],[3,20,1.806],[4,10,1.48],[5,10,1.629],[3,24,2.033]]);
    var a=r2(1000/c[2]);
    return{t:"num",q:"Prices rise "+c[0]+"% a year for "+c[1]+" years (1.0"+c[0]+"<sup>"+c[1]+"</sup> ≈ "+c[2]+"). In today's dollars, what will $1,000 then be worth?",a:a,pre:"$",tol:1.5,
      hints:[[r2(1000*c[2]),"That's how much prices grew. Your money buys less, so divide by the factor."],[r2(1000*(1-c[0]*c[1]/100)),"Close, but inflation compounds. Divide by the factor: 1000 ÷ "+c[2]+"."]],
      why:"Prices end up "+c[2]+" times higher<br>Undo it by dividing: 1,000 ÷ "+c[2]+" = "+money(a)};
  },
  function(){
    var i=pick([2,3,4,6,8]),a=72/i;
    return{t:"num",q:"With inflation at "+i+"% a year, about how many years until prices double (and cash buys half as much)?",a:a,post:" years",
      hints:[[r2(100/i),"Use the Rule of 72: 72 ÷ "+i+"."]],
      why:"Rule of 72: 72 ÷ rate<br>72 ÷ "+i+" = "+a+" years"};
  }
]},

"alg-eval":{name:"Using formulas",gens:[
  function(){
    var p=pick([5,8,12,20,25]),c=pick([1,2,3,4]),q=pick([40,100,150,200,250]),F=pick([200,500,1000]);
    var a=p*q-(F+c*q);
    return{t:"num",q:"profit = price × units − (fixed + unit cost × units)<br><br>You sell "+q+" units at "+money(p)+". Each costs "+money(c)+" to make and fixed costs are "+money(F)+". What's the profit? (Type − for a loss.)",a:a,pre:"$",
      hints:[[p*q-F,"You left out the cost of making each unit: "+c+" × "+q+"."],[p*q-c*q,"You left out the fixed costs."],[p*q-F+c*q,"The minus applies to everything in the brackets, so subtract both costs."]],
      why:"Revenue: "+p+" × "+q+" = "+money(p*q)+"<br>Costs: "+fmt(F)+" + "+c+" × "+q+" = "+money(F+c*q)+"<br>Profit: "+fmt(p*q)+" − "+fmt(F+c*q)+" = "+money(a)+(a<0?" (a loss)":"")};
  },
  function(){
    var A=ri(2,9),B=ri(2,12),x=ri(2,9),right=String(A*x+B);
    return choice("What does <b>f("+x+")</b> return?",right,
      [[String(A*(x+B)),"That's "+A+" × ("+x+" + "+B+"). Multiplication happens before addition."],[String(A*x-B),"Check the sign: it's + "+B+"."],[String(A+B*x),"Check which number multiplies x."],[String(A+x+B),"The * multiplies: "+A+" × "+x+" first."]],
      "Replace x with "+x+": "+A+" × "+x+" + "+B+"<br>× first: "+A*x+" + "+B+" = "+right,
      "function f(x) {\n  return "+A+" * x + "+B+";\n}");
  },
  function(){
    var P=pick([1000,2000,5000,10000]),r=pick([2,3,4,5,6]),t=pick([2,3,4,5]),a=P*r*t/100;
    return{t:"num",q:"Simple interest: <span class='f'>I = P × r × t</span><br><br>P = "+money(P)+", r = "+r+"% a year, t = "+t+" years. How much interest?",a:a,pre:"$",
      hints:[[P*r*t,"Turn the percent into a decimal first: "+r+"% = "+r/100+"."],[P*r/100,"That's one year. Multiply by the "+t+" years."],[P+a,"That's the balance. The question asks for the interest alone."]],
      why:"Rate as a decimal: "+r+"% = "+r/100+"<br>"+fmt(P)+" × "+r/100+" × "+t+" = "+money(a)};
  }
]},

"alg-solve":{name:"Solving equations",gens:[
  function(){
    var x=ri(3,40),a=ri(2,12),k=ri(0,2),q,h,w;
    if(k===0){q="x + "+a*3+" = "+(x+a*3);h=[[x+a*6,"Undo + "+a*3+" by subtracting "+a*3+"."]];w=a*3+" was added to x, so subtract it<br>x = "+(x+a*3)+" − "+a*3+" = "+x}
    else if(k===1){q=a+"x = "+a*x;h=[[a*a*x,"Undo × "+a+" by dividing by "+a+"."],[a*x-a,"x is multiplied by "+a+", so divide, don't subtract."]];w=a+"x means "+a+" × x, so divide<br>x = "+a*x+" ÷ "+a+" = "+x}
    else{q="x ÷ "+a+" = "+x;h=[[r2(x/a),"Undo ÷ "+a+" by multiplying by "+a+"."]];return{t:"num",q:"Solve: <b>"+q+"</b>",a:a*x,hints:h,why:"x was divided by "+a+", so multiply<br>x = "+x+" × "+a+" = "+a*x}}
    return{t:"num",q:"Solve: <b>"+q+"</b>",a:x,hints:h,why:w};
  },
  function(){
    var x=ri(2,20),a=ri(2,9),b=ri(5,60),c=a*x+b;
    return{fig:{k:"balance",left:a+"x + "+b,right:String(c)},t:"num",q:"Solve: <b>"+a+"x + "+b+" = "+c+"</b>",a:x,
      hints:[[r2((c+b)/a),"Undo + "+b+" by subtracting "+b+", not adding."],[r2(c/a-b),"Undo in reverse order: take away "+b+" first, then divide by "+a+"."],[c-b,"Nearly. Now undo × "+a+": divide by "+a+"."]],
      why:"Undo + "+b+": "+c+" − "+b+" = "+(c-b)+"<br>Undo × "+a+": "+(c-b)+" ÷ "+a+" = "+x};
  },
  function(){
    var F=pick([20,30,50,100]),m=pick([10,15,20,25,40]),n=ri(3,12),T=F+m*n;
    return{t:"num",q:"A gym costs "+money(F)+" to join plus "+money(m)+" a month. You've paid "+money(T)+" in total. How many months is that?",a:n,post:" months",
      hints:[[r2(T/m),"Take the joining fee off first: "+T+" − "+F+"."],[r2((T+F)/m),"Subtract the joining fee, don't add it."],[T-F,"That's what went on monthly fees. Now divide by "+money(m)+" a month."]],
      why:"Write it: "+F+" + "+m+"x = "+T+"<br>Undo + "+F+": "+T+" − "+F+" = "+(T-F)+"<br>Undo × "+m+": "+(T-F)+" ÷ "+m+" = "+n+" months"};
  },
  function(){
    var A=ri(2,9),B=ri(2,20);
    return choice("Which function undoes <b>f</b>, so that g(f(x)) gives back x?","y => (y - "+B+") / "+A,
      [["y => y / "+A+" - "+B,"That undoes × "+A+" first. Undo the last step (+ "+B+") first."],["y => (y + "+B+") / "+A,"Undo + "+B+" by subtracting it."],["y => "+A+" * y - "+B,"Undo × "+A+" by dividing."]],
      "f does × "+A+", then + "+B+"<br>Undo in reverse order: subtract "+B+", then divide by "+A,
      "const f = x => "+A+" * x + "+B+";");
  }
]},

"alg-breakeven":{name:"Break-even",gens:[
  function(){
    var c=pick([5,8,10,12,20]),m=pick([10,15,20,25,30,40,50]),F=m*pick([20,40,50,60,80,100,120,150,200]),p=c+m,a=F/m;
    return{t:"num",q:"Fixed costs are "+money(F)+" a month. Each item sells for "+money(p)+" and costs "+money(c)+" to make. How many items to break even?",a:a,post:" items",
      hints:[[r2(F/p),"You used the price. Each sale only contributes "+money(p)+" − "+money(c)+" = "+money(m)+"."],[r2(F/c),"Divide by what each sale contributes: price − cost = "+money(m)+"."]],
      why:"Each sale contributes: "+p+" − "+c+" = "+money(m)+"<br>"+fmt(F)+" ÷ "+m+" = "+fmt(a)+" items"};
  },
  function(){
    var c=pick([5,10,15]),m=pick([10,20,25,50]),F=m*pick([40,60,100]),T=m*pick([20,40,50,80]),p=c+m,a=(F+T)/m;
    return{t:"num",q:"Fixed costs are "+money(F)+" a month. Items sell for "+money(p)+" and cost "+money(c)+" each. How many must you sell to make "+money(T)+" profit?",a:a,post:" items",
      hints:[[F/m,"That's just break-even. Each sale also has to cover the "+money(T)+" profit."],[T/m,"That covers the profit but not the fixed costs. Add them: "+F+" + "+T+"."],[r2((F+T)/p),"Divide by what each sale contributes: "+money(p)+" − "+money(c)+"."]],
      why:"Each sale contributes: "+p+" − "+c+" = "+money(m)+"<br>Sales must cover: "+fmt(F)+" + "+fmt(T)+" = "+money(F+T)+"<br>"+fmt(F+T)+" ÷ "+m+" = "+fmt(a)+" items"};
  },
  function(){
    var c=pick([2,4,5,8,10]),q=pick([100,200,250,400,500]),F=q*pick([2,3,4,5,6,10]),a=c+F/q;
    return{t:"num",q:"You expect to sell "+q+" items. Fixed costs are "+money(F)+" and each item costs "+money(c)+" to make. What price breaks even?",a:a,pre:"$",
      hints:[[F/q,"That covers the fixed costs. Each item also has to cover its own "+money(c)+"."],[r2((F+c)/q),"Spread only the fixed costs over the "+q+" items, then add "+money(c)+"."]],
      why:"Fixed costs per item: "+fmt(F)+" ÷ "+q+" = "+money(F/q)+"<br>Add the cost to make each: "+F/q+" + "+c+" = "+money(a)};
  }
]},

"alg-rearrange":{name:"Rearranging formulas",gens:[
  function(){
    var f=pick([
      ["revenue = price × units","units","units = revenue ÷ price",[["units = price ÷ revenue"],["units = revenue × price"],["units = revenue − price"]],"units is multiplied by price<br>Divide both sides by price"],
      ["I = P × r × t","r","r = I ÷ (P × t)",[["r = I × P × t"],["r = I ÷ P × t","That divides by P, then multiplies by t. Both P and t need dividing out."],["r = (P × t) ÷ I"]],"r is multiplied by P and t<br>Divide both sides by P × t"],
      ["P/E = price ÷ earnings","price","price = P/E × earnings",[["price = P/E ÷ earnings"],["price = earnings ÷ P/E"],["price = P/E − earnings"]],"price is divided by earnings<br>Multiply both sides by earnings"],
      ["profit = revenue − cost","cost","cost = revenue − profit",[["cost = revenue + profit"],["cost = profit − revenue"],["cost = revenue ÷ profit"]],"Add cost to both sides: profit + cost = revenue<br>Subtract profit from both sides: cost = revenue − profit"],
      ["FV = PV × (1 + r)<sup>n</sup>","PV","PV = FV ÷ (1 + r)<sup>n</sup>",[["PV = FV × (1 + r)<sup>n</sup>"],["PV = FV − (1 + r)<sup>n</sup>"],["PV = (1 + r)<sup>n</sup> ÷ FV"]],"PV is multiplied by (1 + r)<sup>n</sup><br>Divide both sides by (1 + r)<sup>n</sup>"],
      ["yield = dividend ÷ price","price","price = dividend ÷ yield",[["price = dividend × yield"],["price = yield ÷ dividend"],["price = dividend − yield"]],"Multiply both sides by price: yield × price = dividend<br>Divide both sides by yield: price = dividend ÷ yield"]
    ]);
    return choice("<span class='f'>"+f[0]+"</span><br><br>Solve for <b>"+f[1]+"</b>.",f[2],f[3],f[4]);
  },
  function(){
    var pe=pick([10,12,15,20,25,30]),e=pick([2,3,4,5,6]),price=pe*e;
    if(Math.random()<0.5)return{t:"num",q:"A stock's P/E ratio is "+pe+" and it earns "+money(e)+" a share. What's the share price? (P/E = price ÷ earnings)",a:price,pre:"$",
      hints:[[r2(pe/e),"price = P/E × earnings: multiply."],[r2(e/pe),"price = P/E × earnings: multiply."]],why:"Multiply both sides by earnings: price = P/E × earnings<br>"+pe+" × "+e+" = "+money(price)};
    return{t:"num",q:"A stock trades at "+money(price)+" with a P/E of "+pe+". What does it earn per share? (P/E = price ÷ earnings)",a:e,pre:"$",
      hints:[[price*pe,"earnings = price ÷ P/E: divide."],[r2(pe/price),"earnings = price ÷ P/E."]],why:"Rearrange: earnings = price ÷ P/E<br>"+price+" ÷ "+pe+" = "+money(e)};
  },
  function(){
    var P=pick([1000,2000,5000]),r=pick([2,3,4,5,6]),t=pick([2,3,4,5]),I=P*r*t/100;
    return{t:"num",q:"You earned "+money(I)+" simple interest on "+money(P)+" over "+t+" years. What yearly rate is that?",a:r,post:"%",
      hints:[[r2(I/P*100),"That's the rate over all "+t+" years. Divide by the years too."],[r4(I/(P*t)),"That's the decimal. Multiply by 100 for the percent."]],
      why:"r = I ÷ (P × t)<br>P × t = "+fmt(P)+" × "+t+" = "+fmt(P*t)+"<br>"+fmt(I)+" ÷ "+fmt(P*t)+" = "+r/100+" = "+r+"%"};
  },
  function(){
    var c=pick([[3,4,75],[2,4,50],[2,5,40],[3,6,50],[4,5,80],[1.5,3,50],[6,4,150],[2,2.5,80]]);
    return{t:"num",q:"A stock pays a "+money(c[0])+" yearly dividend. At what share price is its dividend yield "+c[1]+"%? (yield = dividend ÷ price)",a:c[2],pre:"$",
      hints:[[r2(c[0]*c[1]/100),"price = dividend ÷ yield: divide by "+c[1]/100+"."],[r2(c[0]/c[1]),"Turn the yield into a decimal first: "+c[1]+"% = "+c[1]/100+"."]],
      why:"Rearrange: price = dividend ÷ yield<br>Yield as a decimal: "+c[1]/100+"<br>"+c[0]+" ÷ "+c[1]/100+" = "+money(c[2])};
  }
]},

"alg-plans":{name:"Comparing plans",gens:[
  function(){
    var x=pick([10,20,25,40,50]),pa=pick([8,10,12,15]),d=pick([2,3,5]),pb=pa-d,fa=pick([0,20,50]),fb=fa+d*x;
    return{t:"num",q:"Gym A: "+money(fa)+" to join and "+money(pa)+" a visit. Gym B: "+money(fb)+" to join and "+money(pb)+" a visit. After how many visits do they cost the same?",a:x,post:" visits",
      hints:[[r2(fb/pa),"Set the costs equal: "+fa+" + "+pa+"x = "+fb+" + "+pb+"x. Collect the x terms on one side."],[r2((fb+fa)/d),"Subtract the joining fees: "+fb+" − "+fa+"."],[r2((fb-fa)/(pa+pb)),"Subtract the per-visit prices: "+pa+" − "+pb+" = "+d+"."]],
      why:"Set equal: "+fa+" + "+pa+"x = "+fb+" + "+pb+"x<br>Take "+pb+"x from both sides: "+fa+" + "+d+"x = "+fb+"<br>Take "+fa+" from both sides: "+d+"x = "+(fb-fa)+"<br>Divide by "+d+": x = "+x+" visits"};
  },
  function(){
    var x=pick([10,20,25,40]),pa=pick([8,10,12]),d=pick([2,4,5]),pb=pa-d,fa=pick([0,25,50]),fb=fa+d*x;
    var n=Math.random()<0.5?Math.round(x/2):x*2,ca=fa+pa*n,cb=fb+pb*n;
    return choice("Plan A: "+money(fa)+" up front and "+money(pa)+" per visit. Plan B: "+money(fb)+" up front and "+money(pb)+" per visit. If you'll make <b>"+n+" visits</b>, which is cheaper?",
      ca<cb?"Plan A":"Plan B",[[ca<cb?"Plan B":"Plan A","Work out both: A = "+fa+" + "+pa+" × "+n+" = "+money(ca)+", B = "+fb+" + "+pb+" × "+n+" = "+money(cb)+"."],["They cost the same","They only match at "+x+" visits."]],
      "A: "+fa+" + "+pa+" × "+n+" = "+money(ca)+"<br>B: "+fb+" + "+pb+" × "+n+" = "+money(cb)+"<br>They cost the same at "+x+" visits; "+(n<x?"below that the lower up-front fee wins.":"above that the lower per-visit price wins."));
  },
  function(){
    var x=ri(2,15),a=ri(3,9),c=ri(1,a-1),b=ri(2,40),d=a*x+b-c*x,cx=(c===1?"":c)+"x";
    return{t:"num",q:"Solve: <b>"+a+"x + "+b+" = "+cx+" + "+d+"</b>",a:x,
      hints:[[r2((d-b)/(a+c)),"Subtract "+cx+" from both sides: "+(a-c)+"x + "+b+" = "+d+"."],[r2((d+b)/(a-c)),"Subtract "+b+" from both sides, don't add it."]],
      why:"Take "+cx+" from both sides: "+(a-c===1?"":a-c)+"x + "+b+" = "+d+"<br>Take "+b+" from both sides: "+(a-c===1?"x = "+x:(a-c)+"x = "+(d-b)+"<br>Divide by "+(a-c)+": x = "+x)};
  }
]},

"log-count":{name:"What a log counts",gens:[
  function(){
    var k=ri(2,10),N=Math.pow(2,k);
    return{t:"num",q:"log<sub>2</sub> "+fmt(N)+" = ? <span class='muted'>(How many 2s multiply to make "+fmt(N)+"?)</span>",a:k,
      hints:[[N/2,"A log counts how many times you multiply by 2, not half of "+fmt(N)+"."],[k+1,"Count again: 2 multiplied by itself "+k+" times is "+fmt(N)+"."]],
      why:"Count the 2s that multiply to make "+fmt(N)+": "+k+"<br>2<sup>"+k+"</sup> = "+fmt(N)+", so the log is "+k};
  },
  function(){
    var k=ri(1,7),N=Math.pow(10,k);
    return{t:"num",q:"log<sub>10</sub> "+fmt(N)+" = ?",a:k,
      hints:[[k+1,"Count the zeros, not the digits."],[N/10,"A log counts how many 10s multiply to make it."]],
      why:fmt(N)+" has "+k+" zero"+(k>1?"s":"")+"<br>10<sup>"+k+"</sup> = "+fmt(N)+", so the log is "+k};
  },
  function(){
    var b=pick([3,5]),k=ri(2,b===3?5:4),N=Math.pow(b,k);
    return{t:"num",q:"log<sub>"+b+"</sub> "+fmt(N)+" = ? <span class='muted'>(How many "+b+"s multiply to make "+fmt(N)+"?)</span>",a:k,
      hints:[[r2(N/b),"The log is a count of "+b+"s, not "+fmt(N)+" ÷ "+b+"."]],
      why:"Multiply "+b+"s: "+Array.apply(null,Array(k)).map(function(_,i){return fmt(Math.pow(b,i+1))}).join(", ")+"<br>That's "+k+" of them, so the log is "+k};
  },
  function(){
    var P=pick([1000,2000,5000]),k=ri(2,6),m=Math.pow(2,k);
    return{t:"num",q:"Money grows from "+money(P)+" to "+money(P*m)+". How many times did it double?",a:k,post:" doublings",
      hints:[[m,"That's how many times bigger it got. Doublings count the 2s: "+m+" = 2<sup>"+k+"</sup>."],[m/2,"Count them: each doubling multiplies by 2. "+m+" = 2<sup>"+k+"</sup>."]],
      why:"How many times bigger: "+fmt(P*m)+" ÷ "+fmt(P)+" = "+m+"<br>"+m+" = 2<sup>"+k+"</sup>, so "+k+" doublings"};
  }
]},

"log-halve":{name:"Halving and binary search",gens:[
  function(){
    var k=pick([8,10,12,16,20]),N=Math.pow(2,k);
    return{t:"num",q:"A sorted list has "+fmt(N)+" items. Binary search halves it every guess. How many halvings to get down to 1 item?",a:k,post:" guesses",
      hints:[[N/2,"Count the halvings, not the items. "+fmt(N)+" = 2<sup>"+k+"</sup>."],[k+1,"Check: 2<sup>"+k+"</sup> = "+fmt(N)+"."]],
      why:"Each guess halves the list<br>"+fmt(N)+" = 2<sup>"+k+"</sup>, so "+k+" halvings reach 1"};
  },
  function(){
    var c=pick([[1000,10,3],[1000000,20,6],[1000000000,30,9],[1000000000000,40,12]]);
    return{t:"num",q:"About how many halvings does it take to get from "+fmt(c[0])+" down to 1? (2<sup>10</sup> = 1,024 ≈ 1,000)",a:c[1],post:" halvings",
      hints:[[c[2],"That counts factors of 10. Each factor of about 1,000 is 10 halvings."],[c[0]/2,"Count the halvings, not the items."]],
      why:fmt(c[0])+" is "+c[1]/10+" factor"+(c[1]>10?"s":"")+" of 1,000<br>Each 1,000 is about 10 halvings<br>"+c[1]/10+" × 10 = about "+c[1]};
  },
  function(){
    var d=ri(2,7),N=ri(Math.pow(10,d-1)+1,Math.pow(10,d)-1);
    return choice("log<sub>10</sub> "+fmt(N)+" is between which two whole numbers?",(d-1)+" and "+d,
      [[d+" and "+(d+1),fmt(N)+" has "+d+" digits, so it's between 10<sup>"+(d-1)+"</sup> and 10<sup>"+d+"</sup>."],[(d-2)+" and "+(d-1),"Too small: 10<sup>"+(d-1)+"</sup> = "+fmt(Math.pow(10,d-1))+", which is less than "+fmt(N)+"."],[(d*2)+" and "+(d*2+1),"log<sub>10</sub> is about the number of digits."]],
      fmt(N)+" is between "+fmt(Math.pow(10,d-1))+" (10<sup>"+(d-1)+"</sup>) and "+fmt(Math.pow(10,d))+" (10<sup>"+d+"</sup>)<br>So its log is between "+(d-1)+" and "+d);
  }
]},

"log-solve":{name:"Logs undo exponents",gens:[
  function(){
    var b=pick([2,3,5,10,10]),k,N;
    if(b===10&&Math.random()<0.4){k=-ri(1,3);N=Math.pow(10,k);return{t:"num",q:"Solve: <b>10<sup>x</sup> = "+N.toFixed(-k)+"</b>",a:k,
      hints:[[-k,"Check the sign: "+N.toFixed(-k)+" = 1/"+fmt(1/N)+" = 10<sup>"+k+"</sup>. Numbers below 1 have negative logs."]],why:N.toFixed(-k)+" = 1/"+fmt(Math.round(1/N))+"<br>"+fmt(Math.round(1/N))+" = 10<sup>"+(-k)+"</sup>, so 1/"+fmt(Math.round(1/N))+" = 10<sup>"+k+"</sup><br>x = "+k}}
    k=ri(2,{2:8,3:5,5:4,10:6}[b]);N=Math.pow(b,k);
    return{t:"num",q:"Solve: <b>"+b+"<sup>x</sup> = "+fmt(N)+"</b>",a:k,
      hints:[[r2(N/b),"x is the exponent: how many "+b+"s multiply to make "+fmt(N)+"."]],why:"How many "+b+"s multiply to make "+fmt(N)+"? "+k+"<br>x = log<sub>"+b+"</sub> "+fmt(N)+" = "+k};
  },
  function(){
    var p=ri(1,5),q=ri(1,5);
    return{t:"num",q:"log<sub>10</sub>("+fmt(Math.pow(10,p))+" × "+fmt(Math.pow(10,q))+") = ?",a:p+q,
      hints:[[p*q,"Logs turn multiplication into addition: "+p+" + "+q+"."]],why:"log<sub>10</sub> "+fmt(Math.pow(10,p))+" = "+p+" and log<sub>10</sub> "+fmt(Math.pow(10,q))+" = "+q+"<br>Multiplying inside becomes adding: "+p+" + "+q+" = "+(p+q)};
  },
  function(){
    var c=pick([
      ["log(a × b)","log a + log b",[["log a × log b","Multiplying inside the log becomes adding outside."],["log(a + b)"],["log a − log b"]]],
      ["log(a ÷ b)","log a − log b",[["log a ÷ log b","Dividing inside the log becomes subtracting outside."],["log(a − b)"],["log a + log b"]]],
      ["log(a<sup>n</sup>)","n × log a",[["(log a)<sup>n</sup>","The exponent comes down in front as a multiplier."],["log a + n"],["log(n × a)"]]],
      ["log 1","0",[["1","Any base to the power 0 is 1, so log 1 = 0."],["10"],["It has no value"]]]
    ]);
    return choice(c[0]+" equals:",c[1],c[2],"Logs turn × into +, ÷ into −, and powers into multipliers<br>And log 1 = 0, because anything to the power 0 is 1");
  },
  function(){
    var p=ri(2,4),n=ri(2,5);
    return{t:"num",q:"log<sub>10</sub>("+fmt(Math.pow(10,p))+"<sup>"+n+"</sup>) = ?",a:p*n,
      hints:[[p+n,"The exponent comes down as a multiplier: "+n+" × "+p+"."]],why:"The exponent comes down: "+n+" × log<sub>10</sub> "+fmt(Math.pow(10,p))+"<br>= "+n+" × "+p+" = "+p*n};
  }
]},

"log-time":{name:"Solving for time",gens:[
  function(){
    var R={3:0.0296,4:0.0392,5:0.0488,6:0.0583,7:0.0677,8:0.0770,10:0.0953,12:0.1133},M={2:0.6931,3:1.0986,4:1.3863,5:1.6094,10:2.3026};
    var r=pick([3,4,5,6,7,8,10,12]),m=pick([2,3,4,5,10]),P=pick([1000,2000,5000,10000]),a=r2(M[m]/R[r]);
    return{t:"num",q:money(P)+" grows at "+r+"% a year. How many years until it's "+money(P*m)+"?<br><span class='muted'>(ln "+m+" ≈ "+M[m]+", ln "+(1+r/100)+" ≈ "+R[r]+")</span>",a:a,post:" years",tol:0.15,
      hints:[[r2((m-1)*100/r),"That's simple interest. With compounding: ln "+m+" ÷ ln "+(1+r/100)+"."],[r4(R[r]/M[m]),"Flip it: ln(target ÷ start) goes on top."],[r2(M[m]*R[r]),"Divide the logs, don't multiply them."]],
      why:"Growth needed: "+fmt(P*m)+" ÷ "+fmt(P)+" = "+m+"<br>n = ln "+m+" ÷ ln "+(1+r/100)+"<br>"+M[m]+" ÷ "+R[r]+" ≈ "+fmt(a,1)+" years"};
  },
  function(){
    var c=pick([[18,0.1655],[20,0.1823],[24,0.2151]]),a=r2(0.6931/c[1]);
    return{t:"num",q:"Credit card debt grows at "+c[0]+"% a year if you don't pay it. How many years until it doubles?<br><span class='muted'>(ln 2 ≈ 0.6931, ln "+(1+c[0]/100)+" ≈ "+c[1]+")</span>",a:a,post:" years",tol:0.15,
      hints:[[r2(100/c[0]),"That's simple interest. Use the logs: 0.6931 ÷ "+c[1]+"."],[r4(c[1]/0.6931),"Flip it: ln 2 goes on top."]],
      why:"Doubling: growth needed is 2<br>n = ln 2 ÷ ln "+(1+c[0]/100)+" = 0.6931 ÷ "+c[1]+" ≈ "+fmt(a,1)+" years<br>(The Rule of 72 says "+fmt(72/c[0],1)+")"};
  },
  function(){
    return choice("Which code gives the years for <b>start</b> to grow to <b>target</b> at yearly rate <b>r</b> (as a decimal)?",
      "Math.log(target / start) / Math.log(1 + r)",
      [["Math.log(1 + r) / Math.log(target / start)","Flipped: the growth you need goes on top."],
       ["Math.log(target - start) / Math.log(1 + r)","Growth is about the ratio target ÷ start, not the difference."],
       ["(target / start) / Math.log(1 + r)","Take the log of the ratio too."]],
      "start × (1 + r)<sup>n</sup> = target<br>÷ start, then take logs: n × ln(1 + r) = ln(target ÷ start)<br>÷ ln(1 + r): n = ln(target ÷ start) ÷ ln(1 + r)");
  }
]},

"log-scale":{name:"Log scales",gens:[
  function(){
    var a=pick([2,5,10,20]),m=pick([2,3,5,10]),b=pick([40,50,100,200,300]),ans=b*m;
    return{t:"num",q:"On a log-scale chart, a move from "+money(a)+" to "+money(a*m)+" looks the same size as a move from "+money(b)+" to what?",a:ans,pre:"$",
      hints:[[b+a*m-a,"That's the same dollar move. A log scale shows ratios: multiply "+money(b)+" by "+m+"."]],
      why:money(a)+" → "+money(a*m)+" is ×"+m+"<br>Same size on a log scale means the same ratio<br>"+b+" × "+m+" = "+money(ans)};
  },
  function(){
    var a=pick([10,20,25,50]),m=pick([2,3,4]),b=pick([100,150,200,300]);
    return choice("On a log-scale chart, which move looks the same size as "+money(a)+" → "+money(a*m)+"?",
      money(b)+" → "+money(b*m),
      [[money(b)+" → "+money(b+a*m-a),"That's the same dollar move. On a log scale it looks much smaller."],
       [money(b)+" → "+money(b*(m+1)),"That's ×"+(m+1)+", not ×"+m+"."],
       [money(b)+" → "+money(b+a),"Compare ratios: "+money(a*m)+" ÷ "+money(a)+" = "+m+"."]],
      money(a)+" → "+money(a*m)+" is ×"+m+"<br>"+money(b)+" → "+money(b*m)+" is also ×"+m+"<br>On a log scale, equal ratios look equal");
  },
  function(){
    var g=pick([2,10]),n=ri(2,g===2?5:3),start=pick([1,5,10]),a=start*Math.pow(g,n);
    return{t:"num",q:"A log chart's gridlines each mean ×"+g+". A stock at "+money(start)+" climbs "+n+" gridlines. What's it worth now?",a:a,pre:"$",
      hints:[[start+g*n,"Each gridline multiplies by "+g+", it doesn't add."],[start*g*n,"Multiply by "+g+" once per gridline: "+start+" × "+g+"<sup>"+n+"</sup>."]],
      why:"Each gridline is ×"+g+"<br>"+n+" gridlines: "+start+" × "+g+"<sup>"+n+"</sup> = "+money(a)};
  }
]},
"sum-sigma":{name:"Σ notation",gens:[
  function(){
    var k=ri(1,5),n=ri(3,6),a=k*n*(n+1)/2,terms=[];for(var i=1;i<=n;i++)terms.push(k*i);
    return{t:"num",q:"Work out <span class='f'>Σ<sub>i=1</sub><sup>"+n+"</sup> "+(k===1?"":k)+"i</span>",a:a,
      hints:[[k*n,"That's only the last term. Σ adds every term from i = 1 to "+n+"."],[k*(n+1),"Add every term: "+terms.join(" + ")+"."]],
      why:"i goes 1 to "+n+"; work out "+(k===1?"":k)+"i for each: "+terms.join(", ")+"<br>Add them: "+terms.join(" + ")+" = "+a,code:"let total = 0;\nfor (let i = 1; i <= "+n+"; i++) total += "+(k===1?"":k+" * ")+"i;"};
  },
  function(){
    var c=pick([5,10,25,50,100,200]),n=pick([4,6,12,24,36]),a=c*n;
    return{t:"num",q:"<span class='f'>Σ<sub>i=1</sub><sup>"+n+"</sup> "+c+"</span>: adding "+money(c)+" once for each of "+n+" months. What's the total?",a:a,pre:"$",
      hints:[[c,"Σ adds the term once for every i: "+n+" times."],[c+n,"Add "+c+" a total of "+n+" times: "+c+" × "+n+"."]],why:"Every term is "+c+", and there are "+n+"<br>"+n+" × "+c+" = "+money(a)};
  },
  function(){
    var n=ri(3,5),t=[],a=0;for(var i=1;i<=n;i++){t.push(i*i);a+=i*i}
    return{t:"num",q:"Work out <span class='f'>Σ<sub>i=1</sub><sup>"+n+"</sup> i<sup>2</sup></span>",a:a,
      hints:[[n*n,"That's only the last term. Add every term: "+t.join(" + ")+"."],[n*(n+1)/2,"That's Σ i. Square each i first: "+t.join(" + ")+"."],[Math.pow(n*(n+1)/2,2),"Square each term, then add. Don't add, then square."]],
      why:"Square each i: "+t.join(", ")+"<br>Add them: "+t.join(" + ")+" = "+a};
  },
  function(){
    var n=ri(3,10),k=ri(2,5);
    return choice("Which Σ matches this loop?","Σ<sub>i=1</sub><sup>"+n+"</sup> "+k+"i",
      [["Σ<sub>i=0</sub><sup>"+n+"</sup> "+k+"i","Check where i starts: the loop starts at 1."],["Σ<sub>i=1</sub><sup>"+n+"</sup> (i + "+k+")","The loop multiplies i by "+k+", it doesn't add "+k+"."],["Σ<sub>i=1</sub><sup>"+(n-1)+"</sup> "+k+"i","Check the end: i <= "+n+" includes "+n+"."]],
      "The loop starts at i = 1 and stops at "+n+" (included), adding "+k+" × i<br>Start goes under Σ, end on top, the body after it",
      "let total = 0;\nfor (let i = 1; i <= "+n+"; i++) {\n  total += "+k+" * i;\n}");
  }
]},

"sum-arith":{name:"Arithmetic series",gens:[
  function(){
    var n=pick([10,20,50,100,200,1000]),a=n*(n+1)/2;
    return{t:"num",q:"What's 1 + 2 + 3 + … + "+fmt(n)+"?",a:a,
      hints:[[n*(n+1),"Close: pairing gives "+n/2+" pairs of "+(n+1)+", or n(n + 1) ÷ 2. Don't forget the ÷ 2."],[n*n/2,"Each pair adds to "+fmt(n+1)+", not "+fmt(n)+"."]],
      why:"First + last: 1 + "+fmt(n)+" = "+fmt(n+1)+"<br>"+fmt(n)+" terms: "+fmt(n)+" × "+fmt(n+1)+" ÷ 2 = "+fmt(a)};
  },
  function(){
    var f=pick([50,100,200]),d=pick([10,20,25,50]),n=pick([6,10,12,20]),last=f+d*(n-1),a=n*(f+last)/2;
    return{t:"num",q:"You save "+money(f)+" the first month and "+money(d)+" more each month after that, for "+n+" months. How much do you save in total?",a:a,pre:"$",
      hints:[[f*n,"That ignores the increases. The last month you save "+money(last)+"."],[r2(n*(f+f+d*n)/2),"Check the last month: it's "+money(f)+" + "+(n-1)+" × "+money(d)+" = "+money(last)+", since the first month has no increase."],[f+last,"That's one pair. There are "+n+" months, so "+n/2+" pairs."]],
      why:"Last month has "+(n-1)+" increases: "+f+" + "+(n-1)+" × "+d+" = "+money(last)+"<br>First + last: "+f+" + "+last+" = "+money(f+last)+"<br>"+n+" terms: "+n+" × "+fmt(f+last)+" ÷ 2 = "+money(a)};
  },
  function(){
    var s=pick([50000,60000,70000]),d=pick([1000,2000,2500,3000]),n=pick([5,10]),last=s+d*(n-1),a=n*(s+last)/2;
    return{t:"num",q:"Your salary starts at "+money(s)+" and goes up by "+money(d)+" each year. What's your total pay over "+n+" years?",a:a,pre:"$",
      hints:[[s*n,"That ignores the raises. The last year pays "+money(last)+"."],[r2(n*(s+s+d*n)/2),"Year 1 has no raise yet, so the last year is "+money(s)+" + "+(n-1)+" × "+money(d)+"."]],
      why:"Year "+n+" has "+(n-1)+" raises: "+fmt(s)+" + "+(n-1)+" × "+fmt(d)+" = "+money(last)+"<br>First + last: "+fmt(s)+" + "+fmt(last)+" = "+money(s+last)+"<br>"+n+" terms: "+n+" × "+fmt(s+last)+" ÷ 2 = "+money(a)};
  }
]},

"sum-geo":{name:"Geometric series",gens:[
  function(){
    var n=ri(4,11),last=Math.pow(2,n-1),a=Math.pow(2,n)-1;
    return{t:"num",q:"What's 1 + 2 + 4 + 8 + … + "+fmt(last)+"? (Each term doubles.)",a:a,
      hints:[[2*last,"Nearly: the sum is always one less than the next doubling, "+fmt(2*last)+" − 1."],[last,"That's just the last term. Add them all."]],
      why:"The next doubling after "+fmt(last)+" is "+fmt(2*last)+"<br>The sum is one less: "+fmt(2*last)+" − 1 = "+fmt(a)};
  },
  function(){
    var c=pick([[1,3,4],[2,3,4],[1,5,3],[5,2,5],[3,2,6],[10,3,3],[100,2,4]]),a=c[0]*(Math.pow(c[1],c[2])-1)/(c[1]-1),t=[];
    for(var i=0;i<c[2];i++)t.push(c[0]*Math.pow(c[1],i));
    return{t:"num",q:"Add up "+c[2]+" terms, starting at "+c[0]+" and multiplying by "+c[1]+" each time: "+t.join(" + ")+".",a:a,
      hints:[[c[0]*Math.pow(c[1],c[2]),"That's the next term, not the sum. Add the terms: "+t.join(" + ")+"."]],
      why:"Just add: "+t.join(" + ")+" = "+fmt(a)+"<br>Or the formula: "+c[0]+" × ("+c[1]+"<sup>"+c[2]+"</sup> − 1) ÷ ("+c[1]+" − 1) = "+fmt(a)};
  },
  function(){
    var c=pick([[1,"1/2",2,0.5],[1,"1/3",1.5,1/3],[10,"1/2",20,0.5],[100,"1/2",200,0.5],[1,"1/10",1.11,0.1]]),r=c[3];
    var t=[c[0],r2(c[0]*r),r4(c[0]*r*r)];
    return choice("Keep adding forever: "+t.join(" + ")+" + … (each term × "+c[1]+"). What does the total get close to?",fmt(c[2]),
      [["It grows forever","The terms shrink fast enough that the total levels off at "+c[0]+" ÷ (1 − "+c[1]+")."],[fmt(c[0]*2+c[0]),"Use first ÷ (1 − r): "+c[0]+" ÷ (1 − "+c[1]+")."],[fmt(c[0]),"Each new term still adds a bit. The total is first ÷ (1 − r)."]],
      "First term a = "+c[0]+", multiplier r = "+c[1]+"<br>Forever sum: a ÷ (1 − r) = "+c[0]+" ÷ (1 − "+c[1]+") ≈ "+fmt(c[2]));
  }
]},

"sum-annuity":{name:"Saving every year",gens:[
  function(){
    var c=pick([[5,10,12.578],[7,10,13.816],[6,20,36.786],[7,30,94.461],[8,25,73.106],[4,15,20.024],[10,20,57.275],[5,30,66.439],[6,10,13.181],[8,10,14.487]]);
    var P=pick([1000,2000,5000,6000,10000]),a=r2(P*c[2]);
    return{t:"num",q:"You invest "+money(P)+" at the end of every year for "+c[1]+" years, earning "+c[0]+"%. What's it worth at the end?<br><span class='muted'>(savings factor for "+c[0]+"% over "+c[1]+" years ≈ "+c[2]+")</span>",a:a,pre:"$",tol:P*0.002+1,
      hints:[[P*c[1],"That's just what you put in. Growth makes it worth more: "+fmt(P)+" × "+c[2]+"."],[r2(P*Math.pow(1+c[0]/100,c[1])),"That grows one deposit. Use the savings factor, which adds up all "+c[1]+" deposits."]],
      why:"FV = deposit × savings factor<br>"+fmt(P)+" × "+c[2]+" = "+money(a)};
  },
  function(){
    var c=pick([[7,10,13.816],[6,20,36.786],[7,30,94.461],[8,25,73.106],[10,20,57.275],[5,30,66.439]]);
    var P=pick([1000,5000,10000]),fv=Math.round(P*c[2]),a=fv-P*c[1];
    return{t:"num",q:"You put in "+money(P)+" a year for "+c[1]+" years and end with "+money(fv)+". How much of that is investment growth (not your deposits)?",a:a,pre:"$",tol:1,
      hints:[[P*c[1],"That's what you put in. Growth is what's left: "+fmt(fv)+" − "+fmt(P*c[1])+"."],[fv-P,"You made "+c[1]+" deposits, not one: "+c[1]+" × "+money(P)+"."]],
      why:"Your deposits: "+c[1]+" × "+fmt(P)+" = "+money(P*c[1])+"<br>Growth: "+fmt(fv)+" − "+fmt(P*c[1])+" = "+money(a)};
  },
  function(){
    return choice("Which loop gives the balance after depositing <b>d</b> at the end of each of <b>n</b> years at rate <b>r</b>?",
      "for (let y = 0; y < n; y++) b = b * (1 + r) + d;",
      [["for (let y = 0; y < n; y++) b = (b + d) * r;","× r gives just the interest. Use × (1 + r) to keep the balance too."],
       ["for (let y = 0; y < n; y++) b = d * (1 + r);","That throws away the old balance every year."],
       ["b = d * n * (1 + r);","That's one year of growth on everything. Each deposit grows for a different number of years."]],
      "Each year: grow the balance (× (1 + r)), then add the new deposit<br>The savings formula is this loop in closed form",
      "let b = 0;");
  }
]},

"sum-loan":{name:"Loan payments",gens:[
  function(){
    var c=pick([[6,5,19.33],[7,10,11.61],[5,25,5.85],[4,30,4.77],[8,4,24.41],[9,5,20.76],[3,5,17.97],[6,3,30.42],[5,15,7.91]]);
    var L=pick(c[1]>=15?[200000,300000,400000,500000]:[10000,20000,25000,30000,40000]),a=r2(L/1000*c[2]);
    return{t:"num",q:"A "+money(L)+" loan at "+c[0]+"% for "+c[1]+" years. The monthly payment is "+money(c[2])+" per $1,000 borrowed. What's the monthly payment?",a:a,pre:"$",tol:L/1000*0.01+0.5,
      hints:[[r2(L*c[2]),"The rate is per $1,000: "+fmt(L)+" ÷ 1,000 = "+fmt(L/1000)+" thousands."],[r2(L/(c[1]*12)),"That repays the loan with no interest. Use the rate per $1,000."]],
      why:money(L)+" is "+fmt(L/1000)+" thousands<br>"+fmt(L/1000)+" × "+c[2]+" = "+money(a)};
  },
  function(){
    var c=pick([[6,5,19.33],[7,10,11.61],[5,25,5.85],[4,30,4.77],[8,4,24.41],[9,5,20.76],[6,3,30.42]]);
    var L=pick(c[1]>=15?[200000,300000,400000]:[10000,20000,30000]),pay=r2(L/1000*c[2]),n=c[1]*12,a=r2(pay*n-L);
    return{t:"num",q:"You borrow "+money(L)+" and pay "+money(pay)+" a month for "+c[1]+" years. How much interest do you pay in total?",a:a,pre:"$",tol:L*0.001+1,
      hints:[[r2(pay*n),"That's everything you pay back. Interest is the part above the "+money(L)+" you borrowed."],[r2(pay*c[1]-L),"Payments are monthly: "+c[1]+" years is "+n+" payments."]],
      why:c[1]+" years = "+n+" payments<br>Total paid: "+pay+" × "+n+" = "+money(r2(pay*n))+"<br>Interest: "+fmt(r2(pay*n))+" − "+fmt(L)+" = "+money(a)};
  },
  function(){
    var c=pick([
      ["You stretch a loan from 3 years to 6 years at the same rate. What happens?","Lower monthly payment, more total interest",[["Lower monthly payment, less total interest","You owe the money for longer, so more interest builds up."],["Higher monthly payment, more total interest"],["Same total cost, just spread out","Interest keeps charging while you owe it, so a longer loan costs more."]]],
      ["You pay an extra $100 a month on a loan. What happens?","It's paid off sooner, with less total interest",[["Same payoff date, just a smaller last payment","Extra payments cut the balance, so it ends sooner."],["You pay more interest overall","A smaller balance means less interest each month."],["Nothing until the end of the loan","Every extra dollar cuts the balance now, which cuts next month's interest."]]],
      ["Early in a 25-year mortgage, where does most of each payment go?","Mostly interest",[["Mostly paying down the loan","The balance is biggest at the start, so interest takes most of the payment."],["Exactly half and half"],["All to the loan, none to interest","Interest is charged on the balance every month."]]]
    ]);
    return choice(c[0],c[1],c[2],"Each month's interest is the rate × what you still owe<br>Anything that cuts the balance faster cuts total interest");
  }
]},
"fn-read":{name:"Reading graphs",gens:[
  function(){
    var m=pick([50,100,150,200,250]),b=pick([0,500,1000,2000]),x=ri(2,12),a=m*x+b;
    return{t:"num",q:"Your savings follow <span class='f'>y = "+m+"x"+(b?" + "+fmt(b):"")+"</span>, where x is months and y is dollars. How much is saved after "+x+" months?",a:a,pre:"$",
      hints:[[m*x,"You left out the "+money(b)+" you started with."],[m+x+b,"mx means "+m+" × x."]],why:"Replace x with "+x+": "+m+" × "+x+(b?" + "+fmt(b):"")+"<br>"+(b?"= "+fmt(m*x)+" + "+fmt(b)+" ":"")+"= "+money(a)};
  },
  function(){
    var m=pick([100,200,250,500]),b=pick([500,1000,2000]),x=ri(3,20),y=m*x+b;
    return{t:"num",q:"Savings follow <span class='f'>y = "+m+"x + "+fmt(b)+"</span> (x in months). After how many months do they reach "+money(y)+"?",a:x,post:" months",
      hints:[[r2(y/m),"Take off the starting "+money(b)+" first."],[r2((y+b)/m),"Subtract the "+money(b)+", don't add it."]],why:"Set y = "+fmt(y)+": "+m+"x + "+fmt(b)+" = "+fmt(y)+"<br>Undo + "+fmt(b)+": "+fmt(y-b)+"<br>Undo × "+m+": "+fmt(y-b)+" ÷ "+m+" = "+x+" months"};
  },
  function(){
    var x=ri(3,24),y=pick([1200,2500,4000,8000]);
    return choice("A chart plots your balance (y, in dollars) against months (x). What does the point ("+x+", "+fmt(y)+") mean?",
      "After "+x+" months, the balance is "+money(y),
      [["After "+fmt(y)+" months, the balance is "+money(x),"x comes first: (x, y) = (months, dollars)."],["The balance grows "+money(y)+" a month","A point is one moment. Growth per month is the slope."],["You saved "+money(x*y)+" in total","A point is one value, not a product."]],
      "Points are (x, y): x = "+x+" months across, y = "+money(y)+" up<br>After "+x+" months, the balance is "+money(y));
  }
]},

"fn-slope":{name:"Slope is a rate",gens:[
  function(){
    var x1=ri(0,5),dx=ri(2,8),m=pick([50,100,150,200,300,-100,-200,-500]),y1=pick([1000,2000,5000,10000]),x2=x1+dx,y2=y1+m*dx;
    return{t:"num",q:"A line goes through ("+x1+", "+fmt(y1)+") and ("+x2+", "+fmt(y2)+"). What's its slope? (Use − if it goes down.)",a:m,
      hints:[[r2(dx/(m*dx)),"Flipped: slope is rise ÷ run = change in y ÷ change in x."],[m*dx,"That's the total rise. Divide by the run: "+dx+"."],[-m,"Check the sign: y went "+(m>0?"up":"down")+"."]],
      why:"Rise: "+fmt(y2)+" − "+fmt(y1)+" = "+(m<0?"−"+fmt(-m*dx):fmt(m*dx))+"<br>Run: "+x2+" − "+x1+" = "+dx+"<br>Slope: "+(m<0?"−"+fmt(-m*dx):fmt(m*dx))+" ÷ "+dx+" = "+(m<0?"−"+fmt(-m):fmt(m))};
  },
  function(){
    var c=pick([[30000,6,12000],[25000,5,10000],[40000,8,8000],[20000,4,8000]]),a=-(c[0]-c[2])/c[1];
    return{t:"num",q:"A car bought for "+money(c[0])+" is worth "+money(c[2])+" after "+c[1]+" years, losing value in a straight line. What's the slope, in dollars per year?",a:a,pre:"$",
      hints:[[-a,"It loses value, so the slope is negative."],[-(c[0]-c[2]),"That's the total drop. Divide by "+c[1]+" years."],[r2(c[2]/c[1]),"Use the change in value: "+fmt(c[2])+" − "+fmt(c[0])+"."]],
      why:"Rise: "+fmt(c[2])+" − "+fmt(c[0])+" = −"+fmt(c[0]-c[2])+"<br>Run: "+c[1]+" years<br>Slope: −"+fmt(c[0]-c[2])+" ÷ "+c[1]+" = −"+money(-a)+" a year"};
  },
  function(){
    var c=pick([["Your balance (dollars) against time (months)","dollars per month"],["Total cost (dollars) against GB of data used","dollars per GB"],["Distance (km) against fuel (litres)","km per litre"],["Salary (dollars) against years worked","dollars per year"]]);
    return choice("What units does the slope of this graph have? "+c[0]+".",c[1],
      [[c[1].split(" per ").reverse().join(" per "),"Slope is y ÷ x: the y-units per x-unit."],["No units: it's just a number","Slope is a rate, so it has y-units per x-unit."]],
      "Slope = change in y ÷ change in x<br>So its units are y-units per x-unit: "+c[1]);
  }
]},

"fn-line":{name:"y = mx + b",gens:[
  function(){
    var b=pick([10,15,20,30,50]),m=pick([2,3,5,10]),n=pick(["GB","hours","visits","rides"]);
    return choice("A plan costs "+money(b)+" a month plus "+money(m)+" per "+n.replace(/s$/,"")+". Which equation gives the monthly cost y for x "+n+"?",
      "y = "+m+"x + "+b,[["y = "+b+"x + "+m,"The per-"+n.replace(/s$/,"")+" price multiplies x. The fixed fee is the + part."],["y = "+(b+m)+"x","The "+money(b)+" is paid once a month, not per "+n.replace(/s$/,"")+"."],["y = "+m+"x − "+b,"The fee adds to the cost."]],
      "The rate is "+money(m)+" per "+n.replace(/s$/,"")+": m = "+m+"<br>The fixed fee is "+money(b)+": b = "+b+"<br>y = "+m+"x + "+b);
  },
  function(){
    var m=pick([2,3,4,5,-2,-3]),b=pick([5,10,20,-10,40]),x=ri(1,5),y1=m*x+b,x2=x+ri(2,4),y2=m*x2+b;
    return{t:"num",q:"A line goes through ("+x+", "+y1+") and ("+x2+", "+y2+"). Where does it cross the y-axis (the b in y = mx + b)?",a:b,
      hints:[[m,"That's the slope. Now work back to x = 0: b = y − m × x."],[y1+m*x,"b = y − m × x: subtract, don't add."]],
      why:"Slope: m = ("+y2+" − "+y1+") ÷ ("+x2+" − "+x+") = "+m+"<br>Work back from ("+x+", "+y1+"): b = "+y1+" − "+m+" × "+x+" = "+b};
  },
  function(){
    var b=pick([0,1000,5000]),m=pick([200,250,500]);
    return choice("Your savings follow y = "+m+"x"+(b?" + "+fmt(b):"")+". You start saving "+money(2*m)+" a month instead. What changes on the graph?",
      "The line gets twice as steep",[["The line moves up","Moving up is a change in b, the starting amount."],["The line gets less steep","Saving more per month is a bigger slope."],["Nothing changes","The slope is the monthly amount."]],
      "The monthly amount is m, the slope<br>Doubling it from "+m+" to "+2*m+" doubles the steepness<br>b, the start, stays the same");
  }
]},

"fn-growth":{name:"Linear vs exponential",gens:[
  function(){
    var lin=Math.random()<0.5,a0=pick([100,200,500,1000]),k=lin?pick([50,100,200]):pick([2,1.5,1.1]),s=[a0];
    for(var i=1;i<4;i++)s.push(r2(lin?s[i-1]+k:s[i-1]*k));
    var nx=r2(lin?s[3]+k:s[3]*k);
    return{t:"num",q:"What comes next? <b>"+s.map(function(v){return fmt(v)}).join(", ")+", …</b>",a:nx,tol:lin?0.01:0.5,
      hints:lin?[[r2(s[3]*(s[1]/s[0])),"Check: it goes up by the same amount each time, "+fmt(k)+"."]]:[[r2(s[3]+(s[3]-s[2])),"The jumps keep growing. Check the ratio: each term × "+k+"."]],
      why:lin?"Differences: +"+fmt(k)+" each time, so it's linear<br>"+fmt(s[3])+" + "+fmt(k)+" = "+fmt(nx):"Differences grow, so check ratios: "+fmt(s[1])+" ÷ "+fmt(s[0])+" = "+k+"<br>× "+k+" each time (exponential)<br>"+fmt(s[3])+" × "+k+" = "+fmt(nx)};
  },
  function(){
    var c=pick([
      ["Your balance grows by $500 every year.","Linear",["Exponential","Adding the same amount each year is linear."]],
      ["Your balance grows by 5% every year.","Exponential",["Linear","A fixed percent means multiplying, so the amount added keeps growing."]],
      ["A car loses $2,000 of value each year.","Linear",["Exponential","Losing the same dollar amount each year is linear."]],
      ["A car loses 15% of its value each year.","Exponential",["Linear","A fixed percent drop multiplies by 0.85 each year."]],
      ["Simple interest at 4% on $10,000.","Linear",["Exponential","Simple interest pays the same $400 every year."]],
      ["Unpaid credit card debt at 20% a year.","Exponential",["Linear","Interest is charged on the growing balance."]]
    ]);
    return choice(c[0]+" Is that linear or exponential?",c[1],[c[2]],"Fixed dollars each step → linear<br>Fixed percent each step → exponential");
  },
  function(){
    var c=pick([[1000,100,1.1,"10%"],[1000,50,1.05,"5%"],[2000,200,1.1,"10%"]]);
    return choice("Plan A adds "+money(c[1])+" a year to "+money(c[0])+". Plan B grows "+money(c[0])+" by "+c[3]+" a year. In year 1 they add the same. In the long run?",
      "Plan B ends up far ahead",[["Plan A stays ahead","B's yearly gain grows each year, A's doesn't."],["They stay equal","Only year 1 matches. After that B's gain is "+c[3]+" of a bigger balance."]],
      "Year 1: both add "+money(c[1])+"<br>After that, B adds "+c[3]+" of a bigger balance each year, while A still adds "+money(c[1])+"<br>Exponential growth always overtakes linear growth eventually");
  }
]},

"fn-charts":{name:"Reading financial charts",gens:[
  function(){
    var p=pick([50,80,100,120,200,250,400]),d=pick([10,20,25,30,40,50]),t=r2(p*(1-d/100));
    return{t:"num",q:"A stock peaked at "+money(p)+" and later fell to "+money(t)+". What's the drawdown (the % drop from the peak)?",a:d,post:"%",
      hints:[[r2((p-t)/t*100),"Divide by the peak, where it fell from: "+money(p)+"."],[r2(p-t),"That's the dollar drop. Divide by the peak."]],
      why:"Drop: "+fmt(p)+" − "+fmt(t)+" = "+money(r2(p-t))+"<br>Divide by the peak: "+fmt(r2(p-t))+" ÷ "+fmt(p)+" = "+r2(d/100)+"<br>Drawdown: "+d+"%"};
  },
  function(){
    var s=pick([10000,20000,50000]),y=pick([4,5,8,10]),g=pick([1000,2000,2500,5000]),e=s+g*y;
    return{t:"num",q:"A portfolio went from "+money(s)+" to "+money(e)+" over "+y+" years. What's the average change per year, in dollars?",a:g,pre:"$",
      hints:[[e-s,"That's the total change. Divide by "+y+" years."],[r2(e/y),"Use the change: "+fmt(e)+" − "+fmt(s)+"."]],why:"Total change: "+fmt(e)+" − "+fmt(s)+" = "+money(e-s)+"<br>Divide by the years: "+fmt(e-s)+" ÷ "+y+" = "+money(g)+" a year"};
  },
  function(){
    var c=pick([[100,200,10,"7.2%","1.072<sup>10</sup> ≈ 2.00"],[100,300,10,"11.6%","1.116<sup>10</sup> ≈ 2.99"],[100,400,20,"7.2%","1.072<sup>20</sup> ≈ 4.01"],[100,150,5,"8.4%","1.084<sup>5</sup> ≈ 1.50"]]);
    var simple=fmt((c[1]/c[0]-1)*100/c[2],1)+"%";
    return choice("An investment grew from "+money(c[0])+" to "+money(c[1])+" in "+c[2]+" years. What steady yearly growth would do that? ("+c[4]+")",c[3],
      [[simple,"That spreads the total gain evenly without compounding. Compounding needs a smaller yearly rate."],[fmt((c[1]/c[0]-1)*100,0)+"%","That's the total gain over all "+c[2]+" years."]],
      "Total growth: "+fmt(c[1])+" ÷ "+fmt(c[0])+" = × "+fmt(c[1]/c[0])+"<br>The factor given: "+c[4]+"<br>Growth rate (CAGR): "+c[3]+" a year");
  }
]},
"prob-basic":{name:"Probability basics",gens:[
  function(){
    var c=pick([["rolling a 6 on one die",1,6],["rolling an even number on one die",3,6],["rolling 5 or 6 on one die",2,6],["drawing a heart from a 52-card deck",13,52],["drawing an ace from a 52-card deck",4,52],["flipping heads on a coin",1,2]]),a=r2(c[1]/c[2]*100);
    return{fig:{k:"dots",n:c[2],hit:c[1],cols:c[2]>10?13:c[2],cap:c[1]+" good of "+c[2]},t:"num",q:"What's the probability of "+c[0]+", as a percent?",a:a,post:"%",tol:0.1,
      hints:[[c[1],"That's the number of good outcomes. Divide by all "+c[2]+" outcomes."],[r4(c[1]/c[2]),"That's the decimal. Multiply by 100 for the percent."]],
      why:"Good outcomes: "+c[1]+"<br>All outcomes: "+c[2]+"<br>"+c[1]+" ÷ "+c[2]+" = "+fmt(a,1)+"%"};
  },
  function(){
    var n=pick([40,50,80,200,250,500]),k=pick([2,4,5,10,20]),a=r2(k/n*100);
    return{t:"num",q:"Of "+n+" small-business loans, "+k+" defaulted. Based on that, what's the chance a loan like these defaults?",a:a,post:"%",tol:0.05,
      hints:[[r2((n-k)/n*100),"That's the chance it doesn't default."],[k,"Divide by the "+n+" loans."]],why:k+" bad of "+n+"<br>"+k+" ÷ "+n+" = "+r4(k/n)+" = "+fmt(a)+"%"};
  },
  function(){
    var p=pick([5,10,15,20,30,35,60,72,95]);
    return{fig:{k:"grid",n:p,cap:p+"% chance of rain"},t:"num",q:"The chance of rain tomorrow is "+p+"%. What's the chance it <b>doesn't</b> rain?",a:100-p,post:"%",
      hints:[[p,"That's the chance it does rain. The two add up to 100%."]],why:"Rain and no rain add up to 100%<br>100% − "+p+"% = "+(100-p)+"%"};
  }
]},

"prob-andor":{name:"And, or, at least one",gens:[
  function(){
    var n=ri(2,5),a=r2(100/Math.pow(2,n));
    return{t:"num",q:"You flip a coin "+n+" times. What's the chance of heads <b>every</b> time, as a percent?",a:a,post:"%",tol:0.05,
      hints:[[50*n,"Probabilities of separate events in a row multiply, they don't add."],[r2(50/n),"Multiply ½ by itself "+n+" times: (½)<sup>"+n+"</sup>."]],why:"Each flip: ½. All "+n+": multiply "+n+" halves<br>(½)<sup>"+n+"</sup> = 1/"+Math.pow(2,n)+" = "+fmt(a)+"%"};
  },
  function(){
    var p=pick([10,20,30,40,50]),q=pick([10,20,25,50]),a=r2(p*q/100);
    return{t:"num",q:"Two separate investments each might fail: one has a "+p+"% chance, the other "+q+"%. What's the chance <b>both</b> fail?",a:a,post:"%",tol:0.05,
      hints:[[p+q,"For both to happen, multiply: "+p/100+" × "+q/100+"."],[p*q,"Multiply as decimals: "+p/100+" × "+q/100+" = "+r4(p*q/10000)+", then × 100."]],
      why:"As decimals: "+p/100+" and "+q/100+"<br>Both: "+p/100+" × "+q/100+" = "+r4(p*q/10000)+" = "+fmt(a)+"%"};
  },
  function(){
    var c=pick([[10,2,0.81],[10,3,0.729],[20,2,0.64],[50,2,0.25],[50,3,0.125],[5,2,0.9025],[20,3,0.512]]),a=r2((1-c[2])*100);
    return{t:"num",q:"Each try has a "+c[0]+"% chance of success. In "+c[1]+" tries, what's the chance of <b>at least one</b> success? ("+(1-c[0]/100)+"<sup>"+c[1]+"</sup> = "+c[2]+")",a:a,post:"%",tol:0.05,
      hints:[[c[0]*c[1],"Adding overcounts the times you succeed more than once. Use 1 − P(no successes)."],[r2(c[2]*100),"That's the chance of no successes at all. Take it away from 100%."]],
      why:"Each try fails with chance "+(1-c[0]/100)+"<br>None succeed: "+(1-c[0]/100)+"<sup>"+c[1]+"</sup> = "+c[2]+"<br>At least one: 1 − "+c[2]+" = "+r4(1-c[2])+" = "+fmt(a)+"%"};
  }
]},

"prob-ev":{name:"Expected value",gens:[
  function(){
    var cost=pick([1,2,5,10]),p=pick([[1,10],[1,20],[1,50],[1,100]]),prize=pick([5,10,20,50,100,500]),ev=r2(prize*p[0]/p[1]-cost);
    return{fig:{k:"tree",root:"Pay "+money(cost),b:[["1 in "+p[1],"win "+money(prize)],["otherwise","win $0"]]},t:"num",q:"A game costs "+money(cost)+" to play. You have a 1 in "+p[1]+" chance of winning "+money(prize)+". What's the expected value of playing, per game? (Type − for a loss.)",a:ev,pre:"$",
      hints:[[r2(prize*p[0]/p[1]),"That's the expected winnings. Subtract the "+money(cost)+" it costs to play."],[prize-cost,"That's if you win. You only win 1 time in "+p[1]+"."]],
      why:"Expected winnings: "+prize+" ÷ "+p[1]+" = "+money(r2(prize/p[1]))+"<br>Subtract the cost: "+fmt(r2(prize/p[1]))+" − "+cost+" = "+money(ev)};
  },
  function(){
    var pu=pick([50,60,70,80]),up=pick([20,30,40,50]),dn=pick([10,20,30,40]),ev=r2(pu/100*up-(1-pu/100)*dn);
    return{fig:{k:"tree",root:"Trade",b:[[pu+"%","+"+up+"%"],[(100-pu)+"%","−"+dn+"%"]]},t:"num",q:"A trade has a "+pu+"% chance to gain "+up+"% and a "+(100-pu)+"% chance to lose "+dn+"%. What's the expected return? (Type − if negative.)",a:ev,post:"%",tol:0.05,
      hints:[[up-dn,"Weight each outcome by its chance: "+pu/100+" × "+up+" − "+r2(1-pu/100)+" × "+dn+"."],[r2(pu/100*up),"Include the losing case too: − "+r2(1-pu/100)+" × "+dn+"."]],
      why:"Gain case: "+pu/100+" × "+up+" = "+r2(pu/100*up)+"<br>Loss case: "+r2(1-pu/100)+" × (−"+dn+") = −"+r2((1-pu/100)*dn)+"<br>Add: "+fmt(ev)+"%"};
  },
  function(){
    var c=pick([[[50,10],[30,20],[20,50]],[[60,0],[30,10],[10,100]],[[25,4],[50,8],[25,12]],[[70,5],[20,-10],[10,40]]]);
    var ev=r2(c.reduce(function(s,x){return s+x[0]/100*x[1]},0));
    return{t:"num",q:"An investment returns "+c.map(function(x){return signed(x[1])+" with a "+x[0]+"% chance"}).join(", ")+". What's the expected return?",a:ev,post:"%",tol:0.05,
      hints:[[r2(c.reduce(function(s,x){return s+x[1]},0)/3),"That's a plain average. Weight each return by its chance."]],
      why:"Multiply each return by its chance: "+c.map(function(x){return x[0]/100+" × "+x[1]+" = "+r2(x[0]/100*x[1])}).join(", ")+"<br>Add them: "+fmt(ev)+"%"};
  },
  function(){
    return choice("A casino game's expected value is −$0.05 per $1 bet. What happens over 10,000 $1 bets?","You'll very likely be down about $500",
      [["Anything can happen, so you're as likely up as down","One bet is a coin toss, but over many bets the average gets close to the expected value."],["You'll be down exactly $500","Close to $500 is likely, but not exactly: there's still some luck."],["You'll break even in the long run","Expected value is the long-run average: −5¢ a bet."]],
      "EV is the long-run average per bet: −$0.05<br>Over 10,000 bets: 10,000 × −$0.05 ≈ −$500<br>Luck evens out over many bets, so close to that is very likely");
  }
]},

"prob-insure":{name:"Insurance and warranties",gens:[
  function(){
    var w=pick([50,80,100,150,200]),p=pick([5,10,15,20]),cost=pick([200,300,400,500,600]),e=cost*p/100;
    return{t:"num",q:"A "+money(w)+" extended warranty covers a repair that costs "+money(cost)+" and happens to "+p+"% of devices. What's the expected repair cost without the warranty?",a:e,pre:"$",
      hints:[[cost,"That's if it breaks. It only breaks "+p+"% of the time."],[w-e,"Just the expected repair: "+p/100+" × "+cost+"."]],
      why:"Expected repair: "+p/100+" × "+cost+" = "+money(e)+"<br>The warranty costs "+money(w)+(e<w?", more than you'd expect to pay":"")};
  },
  function(){
    var prem=pick([100,200,300,500]),cost=pick([2000,5000,10000,20000]),a=r2(prem/cost*100);
    return{t:"num",q:"Insurance costs "+money(prem)+" a year and pays "+money(cost)+" if something happens. Above what yearly chance does it pay off on average?",a:a,post:"%",tol:0.05,
      hints:[[r2(cost/prem),"Flipped: break-even chance = premium ÷ payout."],[r4(prem/cost),"That's the decimal. × 100 for the percent."]],
      why:"Break-even chance = premium ÷ payout<br>"+prem+" ÷ "+fmt(cost)+" = "+r4(prem/cost)+" = "+fmt(a)+"%"};
  },
  function(){
    return choice("Insurance on average pays out less than you pay in premiums. So when does buying it make sense?","When a loss would be too big to absorb",
      [["Never: it's always a losing bet","On average yes, but it swaps a loss that could ruin you for a small certain cost."],["Whenever it's offered","For small losses you can easily cover, the extra margin isn't worth it: self-insure."],["Only for things that are likely to break","Likely losses make insurance expensive. It's for rare but huge losses."]],
      "Insurance swaps a small certain cost for protection from a big loss<br>Insure what you can't afford to lose (home, health, liability)<br>Self-insure small things like phone warranties");
  }
]},

"prob-sim":{name:"Simulation",gens:[
  function(){
    var p=pick([0.1,0.2,0.25,0.3,0.4,0.5,0.75]);
    return{t:"num",q:"In code, <b>Math.random() &lt; "+p+"</b> is true about what percent of the time?",a:p*100,post:"%",
      hints:[[r2(100-p*100),"Math.random() gives a number from 0 to 1. Being below "+p+" happens "+p*100+"% of the time."],[p,"That's the decimal. × 100."]],
      why:"Math.random() lands anywhere from 0 to 1, all equally likely<br>Below "+p+" is "+p*100+"% of that range"};
  },
  function(){
    var n=pick([1000,10000,100000]),c=pick([["coin flips","heads",0.5],["die rolls","sixes",1/6],["die rolls","even numbers",0.5],["simulated loans with a 4% default rate","defaults",0.04]]),a=Math.round(n*c[2]);
    return{t:"num",q:"You simulate "+fmt(n)+" "+c[0]+". About how many "+c[1]+" do you expect?",a:a,tol:n*0.002+1,
      hints:[[n,"Only some of them: "+fmt(n)+" × "+r4(c[2])+"."]],why:"Runs × chance<br>"+fmt(n)+" × "+(c[2]===1/6?"1/6":fmt(c[2],4))+" ≈ "+fmt(a)};
  },
  function(){
    return choice("You run a simulation 10 times and then 10,000 times. Which is true?","The 10,000-run average is much closer to the true value",
      [["Both are equally reliable","Small samples swing a lot. Averages settle down as runs increase."],["The 10-run average is more accurate, since there's less noise","Fewer runs means more noise, not less."],["10,000 runs gives exactly the true value","Close, but there's still a little randomness."]],
      "Small samples swing a lot by luck<br>The law of large numbers: the more runs, the closer the average gets to the true value");
  }
]},
"stat-center":{name:"Mean and median",gens:[
  function(){
    var n=pick([4,5]),v=[],s=0;for(var i=0;i<n;i++){var x=ri(-10,25);v.push(x);s+=x}
    var a=r2(s/n);
    return{t:"num",q:"A fund's yearly returns were "+v.map(function(x){return signed(x)}).join(", ")+". What's the mean (average) return? (Type − if negative.)",a:a,post:"%",tol:0.05,
      hints:[[s,"That's the total. Divide by the "+n+" years."],[r2(s/(n-1)),"Divide by the number of years: "+n+"."]],why:"Add: "+v.join(" + ").replace(/\+ -/g,"− ")+" = "+s+"<br>Count: "+n+" years<br>Mean: "+s+" ÷ "+n+" = "+fmt(a)+"%"};
  },
  function(){
    var n=pick([5,7,6]),v=[];for(var i=0;i<n;i++)v.push(5*ri(4,30));
    var s=v.slice().sort(function(a,b){return a-b}),med=n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2;
    return{t:"num",q:"Monthly spending (in $): "+v.join(", ")+". What's the median?",a:med,pre:"$",
      hints:[[v[Math.floor(n/2)],"Sort the numbers first, then take the middle."],[r2(v.reduce(function(a,b){return a+b},0)/n),"That's the mean. The median is the middle value once sorted."]],
      why:"Sort: "+s.join(", ")+"<br>"+(n%2?n+" values, so the middle is the "+((n+1)/2)+(n===5?"rd":"th")+": "+med:"Even count: average the middle two, ("+s[n/2-1]+" + "+s[n/2]+") ÷ 2 = "+med)};
  },
  function(){
    var c=pick([["Household incomes in a town with a few billionaires","The median",["The mean","A few huge values drag the mean up. The median ignores how big the extremes are."]],
      ["House prices in a city with some mansions","The median",["The mean","A few mansions pull the mean far above a typical home."]],
      ["The total return of a portfolio over 10 years, per year","The mean",["The median","For totals that add up, the mean keeps every value's size."]]]);
    return choice(c[0]+": which better describes the typical value?",c[1],[c[2]],"A few extreme values drag the mean<br>The median is the middle value, so it ignores how big the extremes are");
  }
]},

"stat-spread":{name:"Standard deviation",gens:[
  function(){
    var v=[];for(var i=0;i<5;i++)v.push(ri(-20,30));
    var a=Math.max.apply(null,v)-Math.min.apply(null,v);
    return{t:"num",q:"Yearly returns: "+v.map(function(x){return signed(x)}).join(", ")+". What's the range (highest − lowest)?",a:a,post:" pts",
      hints:[[Math.max.apply(null,v)+Math.min.apply(null,v),"Subtract the lowest. Subtracting a negative adds."],[Math.max.apply(null,v),"That's just the highest. Subtract the lowest."]],
      why:"Highest: "+Math.max.apply(null,v)+". Lowest: "+Math.min.apply(null,v)+"<br>Range: "+Math.max.apply(null,v)+" − ("+Math.min.apply(null,v)+") = "+a+" points"};
  },
  function(){
    var c=pick([[[-3,3,-3,3],3],[[-4,-4,4,4],4],[[-5,5,-5,5],5],[[-1,7,-7,1],5],[[-2,-2,-2,-2,8],4],[[-3,-1,1,3,0],2],[[-6,-2,0,2,6],4],[[-10,10,-10,10],10]]);
    var m=pick([4,6,8,10]),v=c[0].map(function(d){return m+d}),sq=c[0].map(function(d){return d*d}),varc=sq.reduce(function(a,b){return a+b},0)/v.length;
    return{t:"num",q:"Returns: "+v.map(function(x){return signed(x)}).join(", ")+" (mean "+m+"%). What's the standard deviation? (Average the squared distances from the mean, then take the square root.)",a:c[1],post:" pts",
      hints:[[varc,"That's the variance. Take its square root."],[r2(c[0].reduce(function(a,b){return a+Math.abs(b)},0)/v.length),"That's the average distance. Square the distances first, average, then take the root."]],
      why:"Distances from "+m+": "+c[0].join(", ")+"<br>Squares: "+sq.join(", ")+". Average: "+varc+" (the variance)<br>√"+varc+" = "+c[1]+" points"};
  },
  function(){
    var m=pick([6,7,8]),a=pick([2,3,4]),b=pick([12,15,20]),A=[m-a,m+a,m-a,m+a],B=[m-b,m+b,m+b,m-b];
    return choice("Two funds, four years each. Fund A: "+A.map(signed).join(", ")+". Fund B: "+B.map(signed).join(", ")+". Which is riskier?","Fund B",
      [["Fund A","Both average "+m+"%, but B swings much further from it."],["Same risk: same average","The average is the same, but risk is about the spread."]],
      "Both average "+m+"%<br>A is always "+a+" points from the mean: SD "+a+"<br>B is always "+b+" points away: SD "+b+". More spread means more risk.");
  }
]},

"stat-normal":{name:"The bell curve",gens:[
  function(){
    var m=pick([5,6,7,8,10]),s=pick([5,10,12,15,20]),k=pick([1,2]);
    return choice("A fund's yearly returns average "+m+"% with a standard deviation of "+s+" points. In about "+(k===1?"68%":"95%")+" of years, the return is between:",
      signed(m-k*s)+" and "+signed(m+k*s),
      [[signed(m-s*(3-k))+" and "+signed(m+s*(3-k)),(k===1?"68% is within 1":"95% is within 2")+" standard deviations."],[signed(-k*s)+" and "+signed(k*s),"Center the range on the mean, "+m+"%."],[signed(m-k*s/2)+" and "+signed(m+k*s/2),"Go "+k+" full standard deviation"+(k>1?"s":"")+" each way."]],
      (k===1?"68% is within 1 SD":"95% is within 2 SD")+"<br>"+m+" − "+k*s+" = "+signed(m-k*s)+" and "+m+" + "+k*s+" = "+signed(m+k*s));
  },
  function(){
    var c=pick([[1,"below",16],[1,"above",16],[2,"below",2.5],[2,"above",2.5],[0,"below",50]]),m=pick([6,8,10]),s=pick([10,15,20]),x=c[1]==="below"?m-c[0]*s:m+c[0]*s;
    return{t:"num",q:"Returns follow a bell curve with mean "+m+"% and standard deviation "+s+" points. Roughly what percent of years come in "+c[1]+" "+signed(x)+"?",a:c[2],post:"%",tol:0.5,
      hints:[[c[0]===1?32:c[0]===2?5:50,"That counts both tails. Only one side is "+c[1]+"."],[c[0]===1?68:95,"That's the middle part. The question asks about one tail."]],
      why:c[0]===0?signed(x)+" is the mean<br>The curve is symmetric, so half the years are below it: 50%":signed(x)+" is "+c[0]+" SD "+c[1]+" the mean<br>Outside ±"+c[0]+" SD: 100 − "+(c[0]===1?68:95)+" = "+(c[0]===1?"32%":"5%")+", split between two tails<br>"+(c[1]==="below"?"Below":"Above")+": "+c[2]+"%"};
  },
  function(){
    var m=pick([7,8]),s=pick([15,18,20]);
    return choice("Stocks average "+m+"% a year with a standard deviation of "+s+". A year of "+signed(m-2*s)+" happens:","About 1 year in 40",
      [["Never: it's too far from the average","2 SD below happens about 2.5% of the time: rare, not impossible."],["About 1 year in 3","That's 1 SD below. 2 SD below is about 2.5%."],["About half the time","Half the years are below the mean, but very few are that far below."]],
      signed(m-2*s)+" is 2 SD below the mean: "+m+" − 2 × "+s+"<br>Outside ±2 SD is 5%, so below is 2.5%: about 1 year in 40<br>Real markets have even fatter tails than the bell curve");
  }
]},

"stat-corr":{name:"Correlation",gens:[
  function(){
    var c=pick([["Two big Canadian bank stocks","Strongly positive",[["Close to zero","Same industry, same economy: they tend to move together."],["Negative","They're hit by the same news, so they rise and fall together."]]],
      ["Umbrella sales and sunscreen sales","Negative",[["Strongly positive","Rainy days sell umbrellas; sunny days sell sunscreen."],["Close to zero","Weather pushes them in opposite directions."]]],
      ["A stock's price and the day of the month","Close to zero",[["Strongly positive","There's no reason the date would move the price."],["Negative","There's no link at all, so close to zero."]]],
      ["Oil prices and airline stocks","Negative",[["Strongly positive","Fuel is a big airline cost: oil up, airlines down."],["Close to zero","Fuel costs link them."]]],
      ["Oil prices and oil company stocks","Strongly positive",[["Negative","Higher oil prices mean more profit for producers."],["Close to zero","Their revenue depends on the oil price."]]]]);
    return choice(c[0]+": what's their correlation likely to be?",c[1],c[2],"Ask: when one goes up, what happens to the other?<br>Together: positive. Opposite: negative. No link: close to zero.");
  },
  function(){
    var c=pick([["+1","Every time one goes up, the other goes up by a matching amount"],["0","Knowing one tells you nothing about the other"],["−1","Every time one goes up, the other goes down by a matching amount"],["+0.5","They tend to move together, but not always"]]);
    var all=["+1","0","−1","+0.5"];
    return choice("Which correlation fits: “"+c[1]+"”?",c[0],all.filter(function(x){return x!==c[0]}).map(function(x){return[x]}),"+1: always together. 0: no relationship. −1: always opposite<br>In between is a tendency");
  },
  function(){
    var c=pick([["Cities with more ice cream sales have more drownings.","Hot weather drives both"],["Countries that drink more coffee win more Nobel prizes.","Wealth drives both"],["Funds that spend more on ads have more money invested.","Bigger funds can afford more ads"]]);
    return choice(c[0]+" What's the most likely explanation?",c[1],[["The first causes the second","Correlation alone doesn't show cause. Look for a third factor driving both."],["It's a coincidence: correlation means nothing","The link is real, but a third factor explains it."]],
      c[1]+"<br>Correlation isn't causation: a third factor often drives both");
  }
]},

"stat-div":{name:"Diversification",gens:[
  function(){
    var w=pick([20,25,40,50,60,75,80]),ra=pick([4,6,8,10,12]),rb=pick([2,3,4,5]),a=r2(w/100*ra+(1-w/100)*rb);
    return{fig:{k:"pie",parts:[["Stocks at "+ra+"%",w],["Bonds at "+rb+"%",100-w]],u:"%",center:"?"},t:"num",q:"You put "+w+"% in stocks returning "+ra+"% and the rest in bonds returning "+rb+"%. What's the portfolio's return?",a:a,post:"%",tol:0.01,
      hints:[[r2((ra+rb)/2),"That's a plain average. Weight each by how much you hold: "+w/100+" × "+ra+" + "+r2(1-w/100)+" × "+rb+"."],[ra+rb,"Weight each return by its share; don't add them."]],
      why:"Stocks: "+w/100+" × "+ra+" = "+r2(w/100*ra)+"<br>Bonds: "+r2(1-w/100)+" × "+rb+" = "+r2((1-w/100)*rb)+"<br>Add: "+fmt(a)+"%"};
  },
  function(){
    var s=pick([20,30,40]),n=pick([4,16,25,100]),a=r2(s/Math.sqrt(n));
    return{t:"num",q:"Each of "+n+" stocks has a standard deviation of "+s+"%, and they're unrelated (correlation 0). Split your money evenly. What's the portfolio's standard deviation? (It's "+s+" ÷ √"+n+".)",a:a,post:"%",tol:0.05,
      hints:[[s,"With no correlation, risks partly cancel: divide by √"+n+" = "+Math.sqrt(n)+"."],[r2(s/n),"Divide by the square root of "+n+", which is "+Math.sqrt(n)+"."]],why:"√"+n+" = "+Math.sqrt(n)+"<br>"+s+" ÷ "+Math.sqrt(n)+" = "+fmt(a)+"%"};
  },
  function(){
    return choice("You split money evenly between two stocks with correlation +1. How much does it lower your risk compared with holding one?","Not at all",
      [["By half","They move in lockstep, so nothing cancels."],["To zero","That needs correlation −1."],["By about 30%","That's roughly what correlation 0 gives. At +1 nothing cancels."]],
      "At +1 they always move together, so bad days are never offset<br>The lower the correlation, the bigger the benefit of diversifying");
  }
]},
"tvm-pv":{name:"Present value",gens:[
  function(){
    var c=pick([[5,10,1.629],[7,10,1.967],[8,9,1.999],[10,5,1.611],[6,12,2.012],[12,6,1.974]]),F=pick([10000,20000,50000,100000]),a=r2(F/c[2]);
    return{t:"num",q:"What's "+money(F)+" received in "+c[1]+" years worth today, at a "+c[0]+"% discount rate? (1."+(c[0]<10?"0":"")+c[0]+"<sup>"+c[1]+"</sup> ≈ "+c[2]+")",a:a,pre:"$",tol:F*0.001+1,
      hints:[[r2(F*c[2]),"That grows it forward. Today's value is smaller: divide by the factor."],[r2(F*(1-c[0]*c[1]/100)),"Discounting compounds too: divide by "+c[2]+"."]],why:"Going back "+c[1]+" years: divide by "+c[2]+"<br>"+fmt(F)+" ÷ "+c[2]+" = "+money(a)};
  },
  function(){
    var r=pick([3,5,8,10]),now=pick([1000,5000,10000]),later=now*(1+pick([2,4,6,9,12])/100),pv=r2(later/(1+r/100));
    var right=pv>now?"Next year's "+money(later):"Today's "+money(now);
    return choice("Which is worth more: "+money(now)+" today, or "+money(later)+" in one year? You could earn "+r+"% a year on money you have now.",right,
      [[pv>now?"Today's "+money(now):"Next year's "+money(later),"Compare in today's dollars: "+fmt(later)+" ÷ "+(1+r/100)+" = "+money(pv)+"."],["They're worth the same","Only if "+money(later)+" ÷ "+(1+r/100)+" equals "+money(now)+". It's "+money(pv)+"."]],
      "Bring "+money(later)+" back to today: "+fmt(later)+" ÷ "+(1+r/100)+" = "+money(pv)+"<br>Compare with "+money(now)+": "+(pv>now?"next year's amount is worth more":"today's amount is worth more"));
  },
  function(){
    return choice("You raise the discount rate you use. What happens to the present value of a payment 10 years away?","It goes down",
      [["It goes up","A higher rate means money today could grow more, so future money is worth less now."],["No change","The present value depends directly on the rate."]],"PV = FV ÷ (1 + r)<sup>n</sup><br>A bigger r makes the divisor bigger, so PV goes down<br>Money now could grow more, so future money is worth less today");
  }
]},

"tvm-stream":{name:"Valuing a stream of payments",gens:[
  function(){
    var D={5:[0.952,0.907,0.864],8:[0.926,0.857,0.794],10:[0.909,0.826,0.751]},r=pick([5,8,10]),n=pick([2,3]),C=[];for(var i=0;i<n;i++)C.push(1000*ri(1,5));
    var a=r2(C.reduce(function(s,c,i){return s+c*D[r][i]},0));
    return{fig:{k:"flows",v:[0].concat(C),l:["Now","Yr 1","Yr 2","Yr 3"].slice(0,n+1),u:"$",dp:0},t:"num",q:"At "+r+"%, the discount factors for years 1–"+n+" are "+D[r].slice(0,n).join(", ")+". What's the present value of receiving "+C.map(money).join(", then ")+" over the next "+n+" years?",a:a,pre:"$",tol:2,
      hints:[[C.reduce(function(s,c){return s+c},0),"That ignores the time value of money. Multiply each payment by its year's factor."],[r2(C.reduce(function(s,c){return s+c},0)*D[r][n-1]),"Each payment gets its own year's factor."]],
      why:C.map(function(c,i){return "Year "+(i+1)+": "+fmt(c)+" × "+D[r][i]+" = "+fmt(r2(c*D[r][i]))}).join("<br>")+"<br>Add: "+money(a)};
  },
  function(){
    var C=pick([1,2,3,4,5,10]),r=pick([4,5,8,10]),a=r2(C/(r/100));
    return{t:"num",q:"A preferred share pays "+money(C)+" a year forever. At a "+r+"% discount rate, what's it worth today? (Perpetuity: payment ÷ rate)",a:a,pre:"$",
      hints:[[r2(C*r/100),"Divide by the rate, don't multiply: "+C+" ÷ "+r/100+"."],[r2(C/r),"Use the rate as a decimal: "+r/100+"."]],why:"PV = payment ÷ rate<br>"+C+" ÷ "+r/100+" = "+money(a)};
  },
  function(){
    var c=pick([[5,10,7.722],[6,20,11.47],[8,10,6.71],[10,5,3.791],[4,25,15.622],[5,20,12.462],[7,15,9.108]]),P=pick([1000,5000,10000,50000]),a=r2(P*c[2]);
    return{t:"num",q:"You'll receive "+money(P)+" a year for "+c[1]+" years. At "+c[0]+"%, the annuity factor is "+c[2]+". What's the stream worth today?",a:a,pre:"$",tol:P*0.002+1,
      hints:[[P*c[1],"That's the total, ignoring time. Use the annuity factor: "+fmt(P)+" × "+c[2]+"."]],why:"PV = payment × annuity factor<br>"+fmt(P)+" × "+c[2]+" = "+money(a)};
  }
]},

"tvm-npv":{name:"Net present value",gens:[
  function(){
    var cost=pick([10000,20000,50000,100000]),pv=Math.round(cost*(0.8+Math.random()*0.5)/100)*100,a=pv-cost;
    return{t:"num",q:"A project costs "+money(cost)+" today. Its future cash flows are worth "+money(pv)+" in today's dollars. What's the NPV? (Type − if negative.)",a:a,pre:"$",
      hints:[[pv+cost,"NPV subtracts the cost: PV of inflows − cost."],[-a,"Check the sign: PV of inflows − cost."]],why:"NPV = PV of what you get − what you pay<br>"+fmt(pv)+" − "+fmt(cost)+" = "+money(a)+"<br>"+(a>0?"Positive: worth doing":a<0?"Negative: not worth doing":"Zero: exactly break-even")};
  },
  function(){
    var D={8:[0.926,0.857,0.794],10:[0.909,0.826,0.751]},r=pick([8,10]),cost=pick([5000,8000,10000]),inf=pick([3000,4000,4500]),pv=inf*(D[r][0]+D[r][1]+D[r][2]),a=r2(pv-cost);
    return{fig:{k:"flows",v:[-cost,inf,inf,inf],l:["Now","Yr 1","Yr 2","Yr 3"],u:"$",dp:0},t:"num",q:"Invest "+money(cost)+" now to get "+money(inf)+" a year for 3 years. At "+r+"%, the factors are "+D[r].join(", ")+". What's the NPV? (Type − if negative.)",a:a,pre:"$",tol:2,
      hints:[[3*inf-cost,"That ignores discounting. Multiply each "+money(inf)+" by its factor first."],[r2(pv),"That's the PV of the inflows. Subtract the "+money(cost)+" cost."]],
      why:"PV of inflows: "+fmt(inf)+" × ("+D[r].join(" + ")+") = "+money(r2(pv))+"<br>Subtract the cost: "+fmt(r2(pv))+" − "+fmt(cost)+" = "+money(a)};
  },
  function(){
    var c=pick([["Project A has NPV +$4,000; project B has NPV −$1,500. Which should you do?","Only A",[["Both: they both have cash coming in","B destroys $1,500 of value in today's dollars."],["Only B","A negative NPV loses value."]]],
      ["A project's NPV is +$2,000 at 6%. If the discount rate rises to 12%, the NPV most likely:","Falls",[["Rises","Higher rates shrink the value of future cash flows."],["Stays the same","Future cash flows are worth less at a higher rate."]]],
      ["A project's NPV is exactly $0. What does that mean?","It earns exactly the discount rate",[["It earns nothing","NPV 0 means it exactly matches the rate you discount at."],["It's a loss","It doesn't lose value; it just doesn't add any."]]]]);
    return choice(c[0],c[1],c[2],"NPV = PV of what you get − what you pay<br>Positive adds value; negative destroys it; zero earns exactly the discount rate");
  }
]},

"tvm-irr":{name:"Internal rate of return",gens:[
  function(){
    var cost=pick([1000,5000,10000,20000]),g=pick([5,8,10,12,15,20,25]),back=cost*(1+g/100);
    return{t:"num",q:"Invest "+money(cost)+" today and get "+money(back)+" back in one year. What's the IRR?",a:g,post:"%",
      hints:[[back-cost,"That's the dollar gain. Divide by the "+money(cost)+" invested."],[r2((back-cost)/back*100),"Divide by what you put in, not what you got back."]],why:"Gain: "+fmt(back)+" − "+fmt(cost)+" = "+money(back-cost)+"<br>Divide by what you put in: "+fmt(back-cost)+" ÷ "+fmt(cost)+" = "+g+"%"};
  },
  function(){
    var c=pick([[5,10,1.629],[8,9,1.999],[10,5,1.611],[12,6,1.974],[15,5,2.011],[7,10,1.967],[20,4,2.074]]),P=pick([1000,10000]),back=Math.round(P*c[2]),others=[5,7,8,10,12,15,20].filter(function(x){return x!==c[0]});
    return choice("Invest "+money(P)+", get "+money(back)+" back after "+c[1]+" years, nothing in between. Which is the IRR? (1."+(c[0]<10?"0":"")+c[0]+"<sup>"+c[1]+"</sup> ≈ "+c[2]+")",c[0]+"%",
      [[r2((back/P-1)*100/c[1])+"%","That spreads the gain evenly, without compounding. The IRR is the compound rate."],[pick(others)+"%"],[fmt((back/P-1)*100,0)+"%","That's the total gain, not the yearly rate."]],
      "Growth: "+fmt(back)+" ÷ "+fmt(P)+" ≈ × "+c[2]+"<br>The factor given: 1."+(c[0]<10?"0":"")+c[0]+"<sup>"+c[1]+"</sup> ≈ "+c[2]+"<br>IRR: "+c[0]+"% a year");
  },
  function(){
    var irr=pick([6,9,12,15,18]),hurdle=pick([8,10,12]);
    if(irr===hurdle)irr+=3;
    return choice("A project's IRR is "+irr+"%. Your money could otherwise earn "+hurdle+"%. Should you do it?",irr>hurdle?"Yes: it beats your alternative":"No: your alternative earns more",
      [[irr>hurdle?"No: your alternative earns more":"Yes: it beats your alternative","Compare the two rates: "+irr+"% vs "+hurdle+"%."],["Yes: any positive IRR is worth it","Not if your money could earn more elsewhere."]],
      "Compare: IRR "+irr+"% vs hurdle "+hurdle+"%<br>Do it only when the IRR is higher (the same as NPV > 0 at "+hurdle+"%)");
  }
]},

"tvm-mixed":{name:"Money decisions",gens:[
  function(){
    var debt=pick([4,6,8,12,20]),inv=pick([5,7,8]);
    if(debt===inv)debt+=2;
    return choice("You have $5,000 spare. You could pay down a loan charging "+debt+"% or invest at an expected "+inv+"%. Which is the better bet?",debt>inv?"Pay down the loan":"Invest, though it's closer than it looks",
      [[debt>inv?"Invest":"Pay down the loan","Compare the rates. Paying off debt earns its rate with no risk; investing earns an expected rate with risk."],["It makes no difference","The rates differ: "+debt+"% vs "+inv+"%."]],
      "Paying off the loan: a guaranteed "+debt+"%<br>Investing: an expected "+inv+"%, with risk<br>"+(debt>inv?"The guaranteed "+debt+"% wins":"Investing wins on average, but it isn't certain: a closer call than it looks"));
  },
  function(){
    var c=pick([[1000000,50000,20,5,12.462],[500000,40000,20,6,11.47],[2000000,100000,25,4,15.622],[300000,40000,10,5,7.722]]),pv=r2(c[1]*c[4]),right=pv>c[0]?"The yearly payments":"The lump sum";
    return choice("Lottery win: "+money(c[0])+" now, or "+money(c[1])+" a year for "+c[2]+" years. At "+c[3]+"%, the annuity factor is "+c[4]+". Which is worth more?",right,
      [[pv>c[0]?"The lump sum":"The yearly payments","Value the payments today: "+fmt(c[1])+" × "+c[4]+" = "+money(pv)+"."],["The payments: "+money(c[1]*c[2])+" is more","That adds future dollars as if they were today's."]],
      "Payments in today's dollars: "+fmt(c[1])+" × "+c[4]+" = "+money(pv)+"<br>Compare with the "+money(c[0])+" lump sum<br>"+right+" "+(pv>c[0]?"are":"is")+" worth more");
  },
  function(){
    var lease=pick([300,350,400,450]),months=36,f=pick([[0.5,32.871],[0.4,33.466]]),pv=r2(lease*f[1]);
    return{t:"num",q:"A 3-year car lease costs "+money(lease)+" a month. At "+f[0]+"% a month, the 36-payment annuity factor is "+f[1]+". What are the lease payments worth today?",a:pv,pre:"$",tol:2,
      hints:[[lease*months,"That ignores the time value of money: × "+f[1]+", not × 36."]],why:"PV = payment × annuity factor<br>"+fmt(lease)+" × "+f[1]+" = "+money(pv)+"<br>Compare that with buying, minus what the car's worth after 3 years"};
  }
]},
"tax-marginal":{name:"Marginal vs. average rate",gens:[
  function(){
    var inc=pick([30000,45000,60000,70000,80000,90000,120000,150000]),t=taxOn(inc);
    return{t:"num",q:"Using the example brackets (20% up to $50,000, 30% from $50,000 to $100,000, 40% above), how much tax is owed on "+money(inc)+"?",a:t,pre:"$",
      hints:[[r2(inc*topRate(inc)),"That charges the top rate on every dollar. Each rate only applies to its own slice."],[r2(inc*0.2),"Only the first $50,000 is at 20%."]],why:"Tax each slice at its own rate:<br>"+taxWhy(inc)};
  },
  function(){
    var inc=pick([60000,70000,80000,100000,120000,150000]),t=taxOn(inc),a=r2(t/inc*100);
    return{t:"num",q:"With the example brackets, tax on "+money(inc)+" is "+money(t)+". What's the <b>average</b> tax rate?",a:a,post:"%",tol:0.05,
      hints:[[topRate(inc)*100,"That's the marginal rate, on the last dollar. Average = total tax ÷ income."]],why:"Average = total tax ÷ income<br>"+fmt(t)+" ÷ "+fmt(inc)+" = "+fmt(t/inc,4)+"<br>× 100 = "+fmt(a)+"%"};
  },
  function(){
    var inc=pick([48000,49000,98000,99000]),raise=pick([2000,3000,4000]),extra=r2(taxOn(inc+raise)-taxOn(inc)),keep=r2(raise-extra);
    return{t:"num",q:"Example brackets again. A "+money(raise)+" raise takes your income from "+money(inc)+" to "+money(inc+raise)+", into a higher bracket. How much of the raise do you keep after tax?",a:keep,pre:"$",
      hints:[[r2(raise*(1-topRate(inc+raise))),"Part of the raise is still in the lower bracket. Only the part above the line pays the higher rate."]],
      why:"Tax before: "+money(taxOn(inc))+". Tax after: "+money(taxOn(inc+raise))+"<br>Extra tax: "+money(extra)+"<br>You keep "+fmt(raise)+" − "+fmt(extra)+" = "+money(keep)+"<br>A raise never lowers your take-home pay"};
  }
]},

"tax-deduct":{name:"Deductions and credits",gens:[
  function(){
    var d=pick([1000,2000,5000,10000]),m=pick([20,30,40,45]),a=d*m/100;
    return{t:"num",q:"Your marginal rate is "+m+"%. A "+money(d)+" deduction lowers your taxable income. How much tax does it save?",a:a,pre:"$",
      hints:[[d,"A deduction cuts income, not tax. It saves your marginal rate × the deduction."],[r2(d*(1-m/100)),"That's what the deduction still costs you. The saving is "+m+"% of it."]],why:"The deduction removes "+money(d)+" taxed at "+m+"%<br>"+m/100+" × "+fmt(d)+" = "+money(a)};
  },
  function(){
    var d=pick([1000,2000]),c=pick([300,400,500]),m=pick([20,30,40]),sd=d*m/100,right=sd>c?"The "+money(d)+" deduction":"The "+money(c)+" credit";
    if(sd===c)c+=100,right="The "+money(c)+" credit";
    return choice("Marginal rate "+m+"%. Which saves more tax: a "+money(d)+" deduction or a "+money(c)+" tax credit?",right,
      [[sd>c?"The "+money(c)+" credit":"The "+money(d)+" deduction","A deduction saves rate × amount = "+money(sd)+". A credit comes straight off tax: "+money(c)+"."],["They save the same","Compare "+money(sd)+" with "+money(c)+"."]],
      "Deduction: "+fmt(d)+" × "+m/100+" = "+money(sd)+"<br>Credit: "+money(c)+" off your tax<br>"+right+" saves more");
  },
  function(){
    return choice("Why is a deduction worth more to someone with a higher income?","It saves tax at their marginal rate, which is higher",
      [["Deductions are bigger for high earners","The deduction amount is the same; the rate it saves at differs."],["It isn't: a deduction saves everyone the same","A $1,000 deduction saves $200 at 20% but $400 at 40%."]],"A deduction saves amount × marginal rate<br>$1,000 saves $200 at 20%, but $400 at 40%<br>A credit saves the same dollars for everyone");
  }
]},

"tax-reg":{name:"RRSP vs. TFSA",gens:[
  function(){
    var c=pick([[1.967,"7%","10"],[3.207,"6%","20"],[7.612,"7%","30"]]),t1=pick([30,40]),P=pick([1000,5000,10000]),a=r2(P*(1-t1/100)*c[0]);
    return{t:"num",q:"You earn "+money(P)+" and pay "+t1+"% tax on it, then put what's left in a TFSA earning "+c[1]+" for "+c[2]+" years (growth factor "+c[0]+"). How much can you withdraw, tax-free?",a:a,pre:"$",tol:P*0.002+1,
      hints:[[r2(P*c[0]),"The TFSA takes after-tax money: invest "+fmt(P*(1-t1/100))+", not "+fmt(P)+"."],[r2(P*(1-t1/100)*c[0]*(1-t1/100)),"TFSA withdrawals aren't taxed."]],why:"Tax first: "+fmt(P)+" × "+(1-t1/100)+" = "+money(P*(1-t1/100))+"<br>Grow: "+fmt(P*(1-t1/100))+" × "+c[0]+" = "+money(a)+"<br>Withdraw tax-free: "+money(a)};
  },
  function(){
    var c=pick([[1.967,"7%","10"],[3.207,"6%","20"],[7.612,"7%","30"]]),t2=pick([20,30,40]),P=pick([1000,5000,10000]),a=r2(P*c[0]*(1-t2/100));
    return{t:"num",q:"You put "+money(P)+" of income straight into an RRSP (no tax now). It grows at "+c[1]+" for "+c[2]+" years (factor "+c[0]+"). You withdraw it all and pay "+t2+"% tax. What do you keep?",a:a,pre:"$",tol:P*0.002+1,
      hints:[[r2(P*c[0]),"RRSP withdrawals are taxed as income: take off "+t2+"%."]],why:"No tax now: invest all "+money(P)+"<br>Grow: "+fmt(P)+" × "+c[0]+" = "+money(r2(P*c[0]))+"<br>Tax on the way out: "+fmt(r2(P*c[0]))+" × "+(1-t2/100)+" = "+money(a)};
  },
  function(){
    var t1=pick([20,30,40,45]),t2=pick([20,30,40,45]),right=t1>t2?"The RRSP":t1<t2?"The TFSA":"They come out the same";
    var all=["The RRSP","The TFSA","They come out the same"];
    return choice("Your tax rate is "+t1+"% now and you expect "+t2+"% in retirement. Same investments either way. Which account leaves you with more?",right,
      all.filter(function(x){return x!==right}).map(function(x){return[x,"Compare the rates: the RRSP saves tax at today's "+t1+"% and pays it at "+t2+"% later. The TFSA pays at "+t1+"% now and nothing later."]}),
      "RRSP saves tax at "+t1+"% now, pays "+t2+"% later<br>TFSA pays "+t1+"% now, nothing later<br>Same rate: identical. Higher rate now: RRSP. Higher rate later: TFSA");
  }
]},

"tax-invest":{name:"Tax on investment income",gens:[
  function(){
    var g=pick([2000,5000,10000,20000]),m=pick([20,30,40,50]),a=g*0.5*m/100;
    return{t:"num",q:"You sell a stock for a "+money(g)+" capital gain in a regular (non-registered) account. Half of a capital gain is taxable, and your marginal rate is "+m+"%. How much tax do you owe?",a:a,pre:"$",
      hints:[[g*m/100,"Only half the gain is taxable: "+fmt(g)+" × 0.5 first."],[g*0.5,"That's the taxable part. Multiply by your "+m+"% rate."]],why:"Taxable part: "+fmt(g)+" × 0.5 = "+money(g*0.5)+"<br>Tax: "+fmt(g*0.5)+" × "+m/100+" = "+money(a)};
  },
  function(){
    var i=pick([500,1000,2000,4000]),m=pick([20,30,40]),a=r2(i*(1-m/100));
    return{t:"num",q:"A savings account in a regular account pays "+money(i)+" of interest this year. Interest is fully taxed at your "+m+"% marginal rate. What do you keep?",a:a,pre:"$",
      hints:[[r2(i*(1-m/200)),"Interest isn't like capital gains: all of it is taxed."],[i*m/100,"That's the tax. Keep the rest."]],why:"Tax: "+fmt(i)+" × "+m/100+" = "+money(r2(i*m/100))+"<br>Keep: "+fmt(i)+" − "+fmt(r2(i*m/100))+" = "+money(a)};
  },
  function(){
    var r=pick([4,5,6]),m=pick([30,40,50]),bond=r2(r*(1-m/100)),stock=r2(r*(1-m/200));
    return{t:"num",q:"In a regular account at a "+m+"% marginal rate, a "+r+"% return from interest leaves "+fmt(bond)+"% after tax. What does a "+r+"% return from capital gains leave? (Half of a gain is taxable.)",a:stock,post:"%",tol:0.01,
      hints:[[bond,"Capital gains are only half taxed: tax is "+r+" × 0.5 × "+m/100+"."],[r,"Capital gains are still taxed, just at half."]],why:"Only half the gain is taxed: tax = "+r+" × 0.5 × "+m/100+" = "+fmt(r2(r-stock))+" points<br>"+r+" − "+fmt(r2(r-stock))+" = "+fmt(stock)+"%"};
  }
]},

"tax-drag":{name:"Tax drag",gens:[
  function(){
    var r=pick([4,5,6,8]),t=pick([25,30,40,50]),a=r2(r*(1-t/100));
    return{t:"num",q:"Interest of "+r+"% a year in a regular account is taxed at "+t+"% each year. What's the after-tax return?",a:a,post:"%",tol:0.01,
      hints:[[r-t/10,"Take "+t+"% of the return, not "+t/10+" points: "+r+" × "+(1-t/100)+"."],[r2(r*t/100),"That's the tax. The after-tax return is what's left."]],why:"You keep 1 − "+t/100+" = "+(1-t/100)+" of the return<br>"+r+" × "+(1-t/100)+" = "+fmt(a)+"%"};
  },
  function(){
    var c=pick([[7,4.2,30,7.612,3.436],[6,3.6,30,5.743,2.889],[8,4.8,25,6.848,3.229],[5,3,30,4.322,2.427]]),P=10000,diff=Math.round(P*(c[3]-c[4]));
    return{t:"num",q:"$10,000 earns "+c[0]+"% a year for "+c[2]+" years. In a TFSA it grows ×"+c[3]+". In a regular account, taxed every year, it earns "+c[1]+"% and grows ×"+c[4]+". How much more does the TFSA end with?",a:diff,pre:"$",tol:20,
      hints:[[Math.round(P*(c[3]-1)),"That's the TFSA's growth. Subtract what the regular account ends with."],[Math.round(P*(c[0]-c[1])/100*c[2]),"The gap compounds: compare 10,000 × "+c[3]+" with 10,000 × "+c[4]+"."]],
      why:"TFSA: 10,000 × "+c[3]+" = "+money(P*c[3])+"<br>Regular: 10,000 × "+c[4]+" = "+money(P*c[4])+"<br>Difference: "+money(diff)};
  },
  function(){
    return choice("You have a bond fund (interest, fully taxed) and a stock fund (mostly capital gains). Only room for one in your TFSA. Which goes in it, all else equal?","The bond fund",
      [["The stock fund","Interest is taxed more heavily than capital gains, so sheltering it saves more."],["It doesn't matter","Different income is taxed differently, so it does."]],
      "Interest is fully taxed; capital gains only half<br>Sheltering the bond fund saves more<br>Shelter the most heavily taxed income first: asset location");
  }
]},
"bond-basics":{name:"How bonds work",gens:[
  function(){
    var F=pick([1000,5000,10000,25000]),c=pick([2,2.5,3,4,4.5,5,6]),a=r2(F*c/100);
    return{t:"num",q:"A "+money(F)+" bond has a "+c+"% coupon rate. How much interest does it pay per year?",a:a,pre:"$",
      hints:[[F*c,"Turn the rate into a decimal: "+c+"% = "+c/100+"."],[r2(a/2),"That's one half-year payment. The question asks for the year."]],why:"Coupon = face × coupon rate<br>"+fmt(F)+" × "+c/100+" = "+money(a)};
  },
  function(){
    var F=pick([1000,5000,10000]),c=pick([3,4,5,6]),a=r2(F*c/200);
    return{t:"num",q:"A "+money(F)+" bond with a "+c+"% coupon pays twice a year (common for Canadian bonds). How much is each payment?",a:a,pre:"$",
      hints:[[F*c/100,"That's the yearly total. Each payment is half."]],why:"Yearly coupon: "+fmt(F)+" × "+c/100+" = "+money(F*c/100)+"<br>Each payment: "+fmt(F*c/100)+" ÷ 2 = "+money(a)};
  },
  function(){
    var F=pick([1000,10000]),c=pick([3,4,5]),n=pick([5,10,20]),a=F+F*c/100*n;
    return{t:"num",q:"You buy a new "+money(F)+" bond with a "+c+"% yearly coupon and hold it "+n+" years to maturity. How much cash do you receive in total, coupons plus face value?",a:a,pre:"$",
      hints:[[F*c/100*n,"Add the "+money(F)+" face value you get back at maturity."],[F+F*c/100,"There are "+n+" coupons, one per year."]],why:"Coupon: "+fmt(F)+" × "+c/100+" = "+money(F*c/100)+" a year<br>"+n+" coupons: "+n+" × "+fmt(F*c/100)+" = "+money(F*c/100*n)+"<br>Plus the face value: "+fmt(F*c/100*n)+" + "+fmt(F)+" = "+money(a)};
  }
]},

"bond-price":{name:"Pricing a bond",gens:[
  function(){
    var c=pick([3,4,5,6]),y=pick([3,4,5,6,7]),n=pick([3,5,10]);
    if(c===y)y+=1;
    var A=r4((1-Math.pow(1+y/100,-n))/(y/100)),Af=Math.round(A*1000)/1000,D=Math.round(Math.pow(1+y/100,-n)*10000)/10000,a=r2(10*c*Af+1000*D);
    return{fig:{k:"flows",v:(function(){var v=[0];for(var i=1;i<=n;i++)v.push(10*c+(i===n?1000:0));return v})(),l:(function(){var l=["Now"];for(var i=1;i<=n;i++)l.push(i===n?"Yr "+n:n>5?"":"Yr "+i);return l})(),u:"$",dp:0},t:"num",q:"A $1,000 bond pays a "+c+"% coupon yearly for "+n+" years. Market yield is "+y+"%. Annuity factor "+Af+", discount factor "+D+". What's its price?",a:a,pre:"$",tol:1,
      hints:[[r2(10*c*Af),"That's the coupons only. Add the face value's present value: 1,000 × "+D+"."],[r2(1000*D),"That's the face value only. Add the coupons: "+(10*c)+" × "+Af+"."],[1000+10*c*n,"That ignores the time value of money."]],
      why:"Coupon: 1,000 × "+c/100+" = $"+(10*c)+"<br>Coupons: "+(10*c)+" × "+Af+" = "+money(r2(10*c*Af))+"<br>Face: 1,000 × "+D+" = "+money(r2(1000*D))+"<br>Price: "+fmt(r2(10*c*Af))+" + "+fmt(r2(1000*D))+" = "+money(a)};
  },
  function(){
    var c=pick([3,4,5,6]),y=pick([3,4,5,6]),right=c>y?"Above $1,000 (a premium)":c<y?"Below $1,000 (a discount)":"Exactly $1,000 (par)";
    var all=["Above $1,000 (a premium)","Below $1,000 (a discount)","Exactly $1,000 (par)"];
    return choice("A $1,000 bond pays a "+c+"% coupon. Similar bonds now yield "+y+"%. Where does it trade?",right,
      all.filter(function(x){return x!==right}).map(function(x){return[x,c>y?"It pays more than new bonds, so buyers pay extra for it.":c<y?"It pays less than new bonds, so it must sell cheaper.":"Its coupon matches the market, so it's worth face value."]}),
      "Compare the "+c+"% coupon with the "+y+"% market yield<br>Coupon above yield: premium. Below: discount. Equal: par<br>So: "+right);
  }
]},

"bond-inverse":{name:"Rates up, prices down",gens:[
  function(){
    var d=pick([2,4,5,7,8,12,15,18]),dy=pick([0.25,0.5,1,-0.5,-1,1.5]),a=r2(-d*dy);
    return{t:"num",q:"A bond's duration is "+d+". Interest rates "+(dy>0?"rise":"fall")+" by "+Math.abs(dy)+" percentage point"+(Math.abs(dy)===1?"":"s")+". About what percent does its price change? (Use − for a drop.)",a:a,post:"%",tol:0.01,
      hints:[[-a,"Prices move opposite to rates: rates "+(dy>0?"up, price down":"down, price up")+"."],[d,"Multiply by the size of the move: "+d+" × "+Math.abs(dy)+"."]],why:"% change ≈ −duration × change in yield<br>−"+d+" × ("+(dy>0?"+":"−")+Math.abs(dy)+") = "+signed(a)+"<br>Rates "+(dy>0?"up":"down")+", price "+(a<0?"down":"up")};
  },
  function(){
    var c=pick([["a 2-year bond","a 30-year bond","The 30-year bond"],["a 30-year bond","a 1-year bond","The 30-year bond"],["a 5-year bond","a 20-year bond","The 20-year bond"]]);
    return choice("Rates jump by 1 point. Which falls more in price: "+c[0]+" or "+c[1]+"?",c[2],[[c[2]==="The 30-year bond"?(c[0]==="a 30-year bond"?"The 1-year bond":"The 2-year bond"):"The 5-year bond","Longer bonds lock in the old rate for longer, so they lose more when rates rise."],["They fall the same","Longer maturity means higher duration, so a bigger drop."]],
      "Longer bonds are stuck with the old coupon for longer<br>So they have higher duration<br>"+c[2]+" falls more");
  },
  function(){
    return choice("You hold a bond and rates fall. What happens?","Its price rises",[["Its price falls","Your bond's coupon now beats new bonds, so it's worth more."],["Its coupon payments rise","A regular bond's coupon is fixed. The price changes instead."],["Nothing until it matures","The market price changes right away."]],
      "Your fixed coupon now beats new bonds<br>So buyers will pay more for it<br>Bond prices and yields move in opposite directions");
  }
]},

"bond-yield":{name:"Bond yields",gens:[
  function(){
    var c=pick([30,40,50,60]),p=pick([800,900,950,1000,1050,1200]),a=r2(c/p*100);
    return{t:"num",q:"A bond pays "+money(c)+" a year in coupons and costs "+money(p)+". What's its current yield?",a:a,post:"%",tol:0.01,
      hints:[[r2(c/10),"Divide by the price you pay ("+money(p)+"), not the $1,000 face value."],[r4(c/p),"That's the decimal. × 100."]],why:"Current yield = coupon ÷ price<br>"+c+" ÷ "+fmt(p)+" = "+fmt(c/p,4)+"<br>× 100 = "+fmt(a)+"%"};
  },
  function(){
    var c=pick([[5,10,1.629],[7,10,1.967],[4,15,1.801],[6,12,2.012],[3,20,1.806],[8,9,1.999]]),price=r2(1000/c[2]),others=[3,4,5,6,7,8].filter(function(x){return x!==c[0]});
    return choice("A zero-coupon bond pays $1,000 in "+c[1]+" years and costs "+money(price)+" today. What's its yield? (1."+(c[0]<10?"0":"")+c[0]+"<sup>"+c[1]+"</sup> ≈ "+c[2]+")",c[0]+"%",
      [[fmt((1000/price-1)*100/c[1],1)+"%","That spreads the gain evenly. The yield compounds."],[pick(others)+"%"],[fmt((1000/price-1)*100,0)+"%","That's the total gain, not the yearly yield."]],
      "Try "+c[0]+"%: "+fmt(price)+" × "+c[2]+" ≈ 1,000 ✓<br>So the yield is "+c[0]+"% a year");
  },
  function(){
    var below=Math.random()<0.5;
    return choice("You buy a 5% coupon bond for "+(below?"$900":"$1,100")+" and hold it to maturity (paid $1,000). Compared with 5%, its yield to maturity is:",below?"Higher than 5%":"Lower than 5%",
      [[below?"Lower than 5%":"Higher than 5%",below?"You also gain $100 at maturity on top of the coupons.":"You lose $100 at maturity, which eats into the coupons."],["Exactly 5%","Only if you pay exactly $1,000."]],
      "Coupons pay 5% of face<br>"+(below?"Plus a $100 gain":"Minus a $100 loss")+" when $1,000 comes back at maturity<br>So YTM is "+(below?"higher":"lower")+" than 5%");
  }
]},

"bond-credit":{name:"Credit risk and the yield curve",gens:[
  function(){
    var g=pick([3,3.25,3.5,4]),s=pick([0.75,1,1.5,2,3,4.5]),a=Math.round(s*100);
    return{t:"num",q:"A government bond yields "+g+"%; a corporate bond with the same maturity yields "+(g+s)+"%. What's the credit spread, in basis points? (1 basis point = 0.01%)",a:a,post:" bp",
      hints:[[s,"That's in percentage points. × 100 for basis points."],[Math.round((g+s)*100),"Subtract the government yield first."]],why:(g+s)+" − "+g+" = "+s+" points<br>"+s+" × 100 = "+a+" bp"};
  },
  function(){
    var y=pick([6,7,8,10]),p=pick([2,3,5]),rec=pick([40,50]),a=r2(((1-p/100)*(1+y/100)+p/100*rec/100-1)*100);
    return{t:"num",q:"A one-year bond promises "+y+"%. There's a "+p+"% chance it defaults, and if it does you get back "+rec+"% of your money. What's the expected return?",a:a,post:"%",tol:0.05,
      hints:[[y,"That ignores the chance of default. Weight both outcomes."],[r2(y-p),"Default doesn't just cost "+p+" points: you lose "+(100-rec)+"% of the money in that case."]],
      why:"Paid: "+(1-p/100)+" × "+(1+y/100)+" = "+fmt((1-p/100)*(1+y/100),4)+"<br>Default: "+p/100+" × "+rec/100+" = "+fmt(p/100*rec/100,4)+"<br>Return: "+fmt((1-p/100)*(1+y/100),4)+" + "+fmt(p/100*rec/100,4)+" − 1 = "+fmt(a)+"%"};
  },
  function(){
    var c=pick([["Short-term rates are lower than long-term rates.","Normal (upward sloping)"],["Short-term rates are higher than long-term rates.","Inverted"],["Rates are about the same for all maturities.","Flat"]]);
    var all=["Normal (upward sloping)","Inverted","Flat"];
    return choice(c[0]+" What's this yield curve called?",c[1],all.filter(function(x){return x!==c[1]}).map(function(x){return[x]}),
      "Short below long: normal. Short above long: inverted. About equal: flat<br>So this one is "+c[1].toLowerCase()+"<br>Inverted curves have often come before recessions");
  }
]},
"opt-basics":{name:"Calls and puts",gens:[
  function(){
    var c=pick([["buy","A call"],["sell","A put"]]);
    return choice("Which option gives you the right, but not the obligation, to "+c[0]+" a stock at a set price?",c[1],
      [[c[1]==="A call"?"A put":"A call",c[1]==="A call"?"A put is the right to sell.":"A call is the right to buy."],["A bond","A bond is a loan, not an option."],["A share","A share is the stock itself, not a right to trade it."]],
      "Call = right to buy<br>Put = right to sell<br>Think \"call it in\" and \"put it to someone\"");
  },
  function(){
    var p=pick([0.5,0.75,1.2,1.5,2,2.4,3.5,4,6.25]),n=pick([1,2,3,5,10]),a=r2(p*100*n);
    return{t:"num",q:"An option is quoted at "+money(p)+" per share. Each contract covers 100 shares. What do "+n+" contract"+(n>1?"s":"")+" cost?",a:a,pre:"$",
      hints:[[r2(p*n),"The quote is per share. Each contract is 100 shares."],[r2(p*100),n>1?"That's one contract. You're buying "+n+".":"Check your arithmetic."]],why:"One contract: "+money(p)+" × 100 = "+money(r2(p*100))+"<br>"+n+" contract"+(n>1?"s":"")+": "+fmt(r2(p*100))+" × "+n+" = "+money(a)};
  },
  function(){
    var s=pick([["buyer","You may choose to, but you don't have to"],["seller","Yes: if the buyer uses the option, the seller must go through with it"]]);
    return choice("A call option is used (exercised). Does the "+s[0]+" have to trade the stock?",s[1],
      [[s[0]==="buyer"?"Yes: once you buy an option you must buy the stock":"No: the seller can refuse",s[0]==="buyer"?"The buyer pays for a right, not a duty.":"The seller took the premium in exchange for that obligation."],["Only if the stock went down","Exercise depends on the buyer's choice, not on which way the stock moved."]],
      "The buyer pays the premium for a right: they choose<br>The seller collects it and takes on the obligation: they must");
  }
]},

"opt-payoff":{name:"Option payoffs",gens:[
  function(){
    var K=pick([40,50,60,80,100]),p=pick([1,2,3,4,5]),S=K+pick([-10,-5,-2,0,2,4,5,8,10,15]),pay=Math.max(S-K,0),a=pay-p;
    return{fig:{k:"payoff",type:"call",K:K,p:p,S:S,lo:K-20,hi:K+20},t:"num",q:"You bought a call with a "+money(K)+" strike for "+money(p)+" per share. At expiry the stock is "+money(S)+". What's your profit per share? (Type − for a loss.)",a:a,pre:"$",
      hints:[[pay,"Subtract the "+money(p)+" you paid for the option."],[S-K-p!==a?S-K-p:null,"Below the strike, a call is worth $0: you just don't use it. You can't lose more than the premium."],[K-S-p,"A call pays when the stock is above the strike: stock − strike."]].filter(function(h){return h[0]!=null}),
      why:"Payoff: max("+S+" − "+K+", 0) = "+money(pay)+"<br>Profit: "+pay+" − "+p+" = "+money(a)};
  },
  function(){
    var K=pick([40,50,60,80,100]),p=pick([1,2,3,4,5]),S=K+pick([-15,-10,-8,-5,-2,0,3,5,10]),pay=Math.max(K-S,0),a=pay-p;
    return{fig:{k:"payoff",type:"put",K:K,p:p,S:S,lo:K-20,hi:K+20},t:"num",q:"You bought a put with a "+money(K)+" strike for "+money(p)+" per share. At expiry the stock is "+money(S)+". What's your profit per share? (Type − for a loss.)",a:a,pre:"$",
      hints:[[pay,"Subtract the "+money(p)+" you paid for the option."],[K-S-p!==a?K-S-p:null,"Above the strike, a put is worth $0. You can't lose more than the premium."],[S-K-p,"A put pays when the stock is below the strike: strike − stock."]].filter(function(h){return h[0]!=null}),
      why:"Payoff: max("+K+" − "+S+", 0) = "+money(pay)+"<br>Profit: "+pay+" − "+p+" = "+money(a)};
  },
  function(){
    var call=Math.random()<0.5,K=pick([25,40,50,75,100,120]),p=pick([1.5,2,2.5,3,4,6]),a=call?K+p:K-p;
    return{t:"num",q:"A "+(call?"call":"put")+" has a "+money(K)+" strike and costs "+money(p)+". At what stock price at expiry do you break even?",a:a,pre:"$",
      hints:[[call?K-p:K+p,call?"A call needs the stock to rise above the strike by enough to cover the premium.":"A put needs the stock to fall below the strike by enough to cover the premium."],[K,"At the strike the option is worth $0, so you've lost the premium."]],
      why:call?"Call break-even = strike + premium<br>"+K+" + "+p+" = "+money(a):"Put break-even = strike − premium<br>"+K+" − "+p+" = "+money(a)};
  }
]},

"opt-leverage":{name:"Leverage",gens:[
  function(){
    var K=pick([50,100]),p=pick([2,4,5]),S=K+pick([2,5,10,15,20]),a=r2((S-K-p)/p*100);
    return{t:"num",q:"The stock is at "+money(K)+". You buy a call with a "+money(K)+" strike for "+money(p)+". At expiry the stock is "+money(S)+". What's your percent return on the option?",a:a,post:"%",tol:0.01,
      hints:[[r2((S-K)/K*100),"That's the stock's return. Compare your profit to the "+money(p)+" you paid."],[r2((S-K)/p*100),"Subtract the premium first: profit is "+(S-K)+" − "+p+"."]],
      why:"Payoff: "+S+" − "+K+" = $"+(S-K)+"<br>Profit: "+(S-K)+" − "+p+" = $"+(S-K-p)+"<br>Return: "+(S-K-p)+" ÷ "+p+" = "+fmt(a)+"%<br>The stock itself rose only "+fmt(r2((S-K)/K*100))+"%"};
  },
  function(){
    var K=pick([50,100]),p=pick([2,3,4]),S=K-pick([0,1,3,5]),m=r2((S-K)/K*100);
    return{t:"num",q:"You buy a call with a "+money(K)+" strike for "+money(p)+" when the stock is "+money(K)+". At expiry the stock is "+money(S)+" ("+(m===0?"unchanged":pct(m))+"). What's your percent return on the option?",a:-100,post:"%",
      hints:[[m,"That's the stock's return. The call expires worthless below or at the strike."],[-p,"Return is a percent of what you paid, and you lost all of it."]],
      why:"At "+money(S)+", the call pays max("+S+" − "+K+", 0) = $0<br>You lose the whole "+money(p)+": −100%<br>A small move in the stock wipes out the option"};
  },
  function(){
    var X=pick([500,1000,2000]),S=pick([20,25,50]),p=pick([1,2,2.5]),a=X/p;
    return{t:"num",q:"With "+money(X)+" you could buy "+(X/S)+" shares at "+money(S)+", or calls at "+money(p)+" per share. Options on how many shares does "+money(X)+" buy?",a:a,
      hints:[[X/S,"That's the number of actual shares. Divide by the option price."],[X/p/100,"That's the number of contracts. Each covers 100 shares."]],
      why:fmt(X)+" ÷ "+p+" = "+fmt(a)+" shares' worth of options<br>Versus "+fmt(X)+" ÷ "+S+" = "+fmt(X/S)+" actual shares<br>"+fmt(a/(X/S))+"× the exposure: that's the leverage"};
  }
]},

"opt-hedge":{name:"Hedging with options",gens:[
  function(){
    var S=pick([50,60,80,100]),K=S-pick([5,10]),p=pick([1,1.5,2,3]),a=S-K+p;
    return{fig:{k:"numline",lo:K-10,hi:S+5,ticks:[K-10,K,S],m:[[S,"you own"],[K,"put strike","fdot2"]],jumps:[[S,K,"drop"]]},t:"num",q:"You own a stock at "+money(S)+" and buy a put with a "+money(K)+" strike for "+money(p)+" as insurance. What's the most you can lose per share by expiry?",a:a,pre:"$",
      hints:[[S-K,"Add the "+money(p)+" you paid for the put."],[p,"The put only kicks in below "+money(K)+". You can still lose the drop down to it."],[S,"The put lets you sell at "+money(K)+", however far the stock falls."]],
      why:"Drop to the strike: "+S+" − "+K+" = $"+(S-K)+"<br>Plus the premium: "+(S-K)+" + "+p+" = "+money(a)};
  },
  function(){
    var S=pick([40,50,80,100]),K=S+pick([5,10]),p=pick([1,1.5,2,2.5]),a=K-S+p;
    return{t:"num",q:"You own a stock at "+money(S)+" and sell a call with a "+money(K)+" strike for "+money(p)+" (a covered call). What's the most you can make per share by expiry?",a:a,pre:"$",
      hints:[[K-S,"You also keep the "+money(p)+" premium."],[p,"You also keep the rise up to the strike: "+(K-S)+"."]],
      why:"Rise to the strike: "+K+" − "+S+" = $"+(K-S)+"<br>Plus the premium: "+(K-S)+" + "+p+" = "+money(a)+"<br>Above "+money(K)+" the buyer takes your shares"};
  },
  function(){
    var g=pick([["Limit how much you can lose on a stock you own","Buy a put"],["Earn extra income on a stock you own, giving up big gains","Sell a call"]]);
    return choice("Your goal: "+g[0].toLowerCase()+". Which fits?",g[1],
      [[g[1]==="Buy a put"?"Sell a call":"Buy a put",g[1]==="Buy a put"?"Selling a call earns income but doesn't protect against a fall.":"Buying a put costs money. It protects against a fall."],["Buy a call","A call bets on a rise. It adds risk rather than reducing it."]],
      "Protective put: pay a premium for a floor<br>Covered call: collect a premium, cap your upside<br>So: "+g[1].toLowerCase());
  }
]},

"opt-value":{name:"What an option is worth",gens:[
  function(){
    var K=pick([40,50,100]),S=K+pick([2,5,8]),tv=pick([1,1.5,2,3]),p=S-K+tv;
    return{t:"num",q:"A stock is at "+money(S)+". A call with a "+money(K)+" strike costs "+money(p)+". How much of that price is time value?",a:tv,pre:"$",
      hints:[[S-K,"That's the intrinsic value, what you'd get using it now. Time value is the rest."],[p,"Subtract the intrinsic value, "+(S-K)+"."]],
      why:"Intrinsic: "+S+" − "+K+" = $"+(S-K)+"<br>Time value: "+p+" − "+(S-K)+" = "+money(tv)};
  },
  function(){
    var c=pick([["more time until expiry","More time means more chances for a big move."],["a more volatile stock","Bigger swings mean a bigger chance of a big payoff, and losses are capped at the premium."]]);
    return choice("Everything else equal, does "+c[0]+" make a call option worth more or less?","More",[["Less",c[1]],["No difference",c[1]]],c[1]);
  },
  function(){
    var K=100,u=pick([110,115,120,130]),d=pick([80,90]),q=pick([0.5,0.4,0.25]),a=r2(q*(u-K));
    return{t:"num",q:"A stock at $100 will end at "+money(u)+" ("+Math.round(q*100)+"% chance) or "+money(d)+" (otherwise). What's the expected payoff per share of a call with a $100 strike?",a:a,pre:"$",
      hints:[[r2(q*(u-K)+(1-q)*(d-K)),"In the down case the call is worth $0, not "+(d-K)+": you just don't use it."],[u-K,"Weight it by the "+Math.round(q*100)+"% chance."]],
      why:"Up: the call pays "+u+" − 100 = $"+(u-K)+"<br>Down: the call pays $0<br>Expected: "+q+" × "+(u-K)+" + "+r2(1-q)+" × 0 = "+money(a)};
  }
]},
"fund-basics":{name:"How funds work",gens:[
  function(){
    var nav=pick([10,12.5,20,25,40]),u=pick([2,4,5,8]),A=nav*u;
    return{t:"num",q:"A fund holds "+money(A)+" million of investments and has "+u+" million units. What's one unit worth (its net asset value, NAV)?",a:nav,pre:"$",
      hints:[[r4(u/A),"Flip it: assets ÷ units."],[A,"That's the whole fund. Divide by the number of units."]],why:"NAV = total assets ÷ units<br>"+fmt(A)+"M ÷ "+u+"M = "+money(nav)+" per unit"};
  },
  function(){
    var p=pick([10,12.5,20,25,40,50]),X=pick([500,1000,2000,5000]),a=r2(X/p);
    return{t:"num",q:"You invest "+money(X)+" in a fund whose units are worth "+money(p)+". How many units do you get?",a:a,
      hints:[[X*p,"Divide the money by the price per unit."]],why:"Units = money ÷ price per unit<br>"+fmt(X)+" ÷ "+p+" = "+fmt(a)+" units"};
  },
  function(){
    var v=pick([[50,30,20],[60,25,15],[120,50,30],[80,80,40],[30,15,5]]),T=v[0]+v[1]+v[2],a=r2(v[0]/T*100);
    return{t:"num",q:"An index holds three companies weighted by market value: $"+v[0]+"B, $"+v[1]+"B and $"+v[2]+"B. What percent of an index fund's money goes to the biggest?",a:a,post:"%",tol:0.01,
      hints:[[r2(100/3),"Index funds usually weight by size, not equally."],[r4(v[0]/T),"That's the decimal. × 100."]],why:"Total: "+v[0]+" + "+v[1]+" + "+v[2]+" = $"+T+"B<br>Biggest: "+v[0]+" ÷ "+T+" = "+fmt(v[0]/T,4)+"<br>× 100 = "+fmt(a)+"%"};
  }
]},

"fund-mer":{name:"Fund fees",gens:[
  function(){
    var B=pick([10000,25000,50000,100000,250000]),m=pick([0.05,0.1,0.2,0.25,0.5,1,1.5,2,2.25]),a=r2(B*m/100);
    return{t:"num",q:"You have "+money(B)+" in a fund with a "+m+"% MER (yearly fee). About how much does it cost you this year?",a:a,pre:"$",
      hints:[[r2(B*m),"Turn the percent into a decimal: "+m+"% = "+r4(m/100)+"."],[r2(B*m/10),"Divide the percent by 100, not 10."]],why:m+"% = "+r4(m/100)+"<br>"+fmt(B)+" × "+r4(m/100)+" = "+money(a)};
  },
  function(){
    var g=pick([5,6,7,8,9]),m=pick([0.25,0.5,1,1.5,2,2.5]),a=r2(g-m);
    return{t:"num",q:"A fund's investments earn "+g+"% this year before fees. Its MER is "+m+"%. About what return do you get?",a:a,post:"%",tol:0.01,
      hints:[[r2(g*(1-m/100)),"The MER is "+m+"% of your whole balance, not "+m+"% of the return. Subtract it."],[r2(g+m),"Fees come off."]],why:"Your return ≈ return before fees − MER<br>"+g+" − "+m+" = "+fmt(a)+"%"};
  },
  function(){
    var g=pick([4,5,6,8]),m=pick([0.25,0.5,1,2]),a=r2(m/g*100);
    return{t:"num",q:"You expect a "+g+"% yearly return before fees. What share of that return does a "+m+"% MER take?",a:a,post:"%",tol:0.01,
      hints:[[m,"That's the fee as a share of your balance. Compare it to the "+g+"% return."],[r4(m/g),"That's the decimal. × 100."]],why:"Fee ÷ return: "+m+" ÷ "+g+" = "+fmt(m/g,4)+"<br>× 100 = "+fmt(a)+"% of your return, every year"};
  }
]},

"fund-drag":{name:"Fees compound",gens:[
  function(){
    var P=pick([10000,20000,50000]),g=pick([6,7]),m=pick([0.25,1,2]),n=pick([20,25,30]),F=Math.round(Math.pow(1+(g-m)/100,n)*1000)/1000,a=r2(P*F);
    return{t:"num",q:money(P)+" earns "+g+"% a year before a "+m+"% MER, for "+n+" years. (1 + "+r4((g-m)/100)+")<sup>"+n+"</sup> ≈ "+F+". What does it grow to?",a:a,pre:"$",tol:P/1000,
      hints:[[r2(P*(1+(g-m)/100*n)),"That's simple growth. Returns compound: use the factor."],[r2(P*F-P),"That's the gain. Include the "+money(P)+" you started with."]],why:"Return after the fee: "+g+" − "+m+" = "+fmt(g-m)+"%<br>"+fmt(P)+" × "+F+" = "+money(a)};
  },
  function(){
    var P=pick([10000,50000,100000]),c=pick([[6,2,30,5.743,3.243],[6,1,25,4.292,3.386],[7,2,30,7.612,4.322],[6,0.25,25,4.292,4.046]]),a=r2(P*(c[3]-c[4]));
    return{t:"num",q:money(P)+" for "+c[2]+" years. At "+c[0]+"% with no fees it grows "+c[3]+"×. With a "+c[1]+"% MER it grows "+c[4]+"×. How much do the fees cost you in the end?",a:a,pre:"$",tol:P/1000,
      hints:[[r2(P*c[4]),"That's what you end with. Subtract it from the no-fee amount."],[r2(P*c[1]/100*c[2]),"That's one year's fee on the starting amount, times "+c[2]+". The fees also lose all the growth they would have earned."]],
      why:"No fee: "+fmt(P)+" × "+c[3]+" = "+money(r2(P*c[3]))+"<br>With the fee: "+fmt(P)+" × "+c[4]+" = "+money(r2(P*c[4]))+"<br>Fees cost: "+fmt(r2(P*c[3]))+" − "+fmt(r2(P*c[4]))+" = "+money(a)};
  },
  function(){
    var c=pick([[6,2,30],[7,2,30],[6,1,30],[6,1,25],[5,1.5,30]]),lost=Math.round((1-Math.pow((1+(c[0]-c[1])/100)/(1+c[0]/100),c[2]))*100);
    return choice("Over "+c[2]+" years, roughly what share of your final balance does a "+c[1]+"% MER cost you, if the return before fees is "+c[0]+"%?",lost+"%",
      [[c[1]+"%","That's one year's fee. The cost builds every year."],[Math.round(c[1]/c[0]*100)===lost?(lost+15)+"%":Math.round(c[1]/c[0]*100)+"%","That's the share of one year's return. Over decades, the lost growth compounds."]],
      "No fee: "+r4(1+c[0]/100)+"<sup>"+c[2]+"</sup> ≈ "+fmt(Math.pow(1+c[0]/100,c[2]),2)+"×<br>With the fee: "+r4(1+(c[0]-c[1])/100)+"<sup>"+c[2]+"</sup> ≈ "+fmt(Math.pow(1+(c[0]-c[1])/100,c[2]),2)+"×<br>Kept: "+fmt(Math.pow(1+(c[0]-c[1])/100,c[2]),2)+" ÷ "+fmt(Math.pow(1+c[0]/100,c[2]),2)+" ≈ "+fmt(1-lost/100,2)+", so about "+lost+"% is lost");
  }
]},

"fund-bench":{name:"Benchmarks",gens:[
  function(){
    var f=pick([4.5,6,7.2,8,9.5,11]),i=pick([5,6.5,7,8.5,10]);if(f===i)f+=1;var a=r2(f-i);
    return{t:"num",q:"Your fund returned "+f+"% this year. Its benchmark index returned "+i+"%. By how much did it beat the index? (Type − if it trailed.)",a:a,post:"%",tol:0.01,
      hints:[[r2(i-f),"Fund minus index: a negative number means it trailed."],[r2((f-i)/i*100),"Compare in percentage points, not as a percent of the index."]],why:"Fund − benchmark, in points<br>"+f+" − "+i+" = "+signed(a)+" points"};
  },
  function(){
    var g=pick([6,7,8]),ma=pick([1.5,2,2.25]),mi=pick([0.05,0.1,0.25]),a=r2(ma-mi);
    return{t:"num",q:"The whole market returns "+g+"%. Active funds as a group own the market, so together they also earn "+g+"% before fees. Their average MER is "+ma+"%; an index fund charges "+mi+"%. By how much does the average active dollar trail the index fund?",a:a,post:"%",tol:0.01,
      hints:[[ma,"The index fund has a fee too: "+mi+"%."],[r2(g-ma),"That's the active return. Compare it to the index fund's "+r2(g-mi)+"%."]],why:"Index fund: "+g+" − "+mi+" = "+fmt(r2(g-mi))+"%<br>Average active: "+g+" − "+ma+" = "+fmt(r2(g-ma))+"%<br>Gap: "+fmt(a)+" points a year, just the fee difference"};
  },
  function(){
    var c=pick([["a fund of large Canadian companies","An index of large Canadian stocks"],["a fund of US stocks","An index of US stocks"],["a Canadian bond fund","An index of Canadian bonds"]]);
    return choice("What's the fair benchmark for "+c[0]+"?",c[1],[["A savings account rate","It takes far less risk. Compare like with like."],["Its own past returns","A benchmark shows what you could have earned elsewhere for the same kind of risk."],[c[1]==="An index of US stocks"?"An index of Canadian stocks":"An index of US stocks","Different market, different risk."]],
      "A benchmark shows what you could have earned with the same kind of investments<br>So: "+c[1].toLowerCase());
  }
]},

"fund-dca":{name:"Averaging and rebalancing",gens:[
  function(){
    var A=600,P=shuffle([10,12,15,20,24,25,30,40,50,60]).slice(0,3),u=0;P.forEach(function(p){u+=A/p});
    return{t:"num",q:"You invest $600 a month. The fund's price is "+P.map(money).join(", then ")+". How many units do you own after 3 months?",a:u,
      hints:[[r2(1800/((P[0]+P[1]+P[2])/3)),"Work out each month's units separately: the cheap month buys more."],[r2(A/P[0]),"That's one month. Add all three."]],why:P.map(function(p){return "600 ÷ "+p+" = "+fmt(A/p)}).join("<br>")+"<br>Total: "+fmt(u)+" units"};
  },
  function(){
    var c=pick([[10,15,12],[20,30,24],[12,24,16],[10,40,16],[15,30,20],[20,60,30]]);
    return{t:"num",q:"You invest the same dollar amount two months in a row, at "+money(c[0])+" and then "+money(c[1])+" a unit. What's your average cost per unit?",a:c[2],pre:"$",
      hints:[[(c[0]+c[1])/2,"That's the average price. You bought more units at "+money(c[0])+", so your cost is lower. Try $"+c[0]*c[1]+" a month."]],
      why:"Say $"+c[0]*c[1]+" a month<br>Units: "+c[0]*c[1]+" ÷ "+c[0]+" = "+c[1]+", "+c[0]*c[1]+" ÷ "+c[1]+" = "+c[0]+"<br>Total: "+(c[0]+c[1])+" units for $"+2*c[0]*c[1]+"<br>Average cost: "+2*c[0]*c[1]+" ÷ "+(c[0]+c[1])+" = "+money(c[2])+", below the "+money((c[0]+c[1])/2)+" average price"};
  },
  function(){
    var t=pick([60,70,80]),S=t*100+pick([5,8,10,12])*100,B=10000-S,a=S-t*100;
    return{fig:{k:"pie",parts:[["Stocks",S],["Bonds",B]],u:"$",dp:0,center:"Now",note:"Target: "+t+"% stocks"},t:"num",q:"Your target is "+t+"% stocks, "+(100-t)+"% bonds. You have "+money(S)+" in stocks and "+money(B)+" in bonds. How much should you move from stocks to bonds to rebalance?",a:a,pre:"$",
      hints:[[S-B,"Aim for "+t+"% of the $10,000 total in stocks."],[r2(S*t/100),"Take "+t+"% of the total, not of the stocks."]],why:"Total: "+fmt(S)+" + "+fmt(B)+" = $10,000<br>Target in stocks: "+t+"% of 10,000 = "+money(t*100)+"<br>Move "+fmt(S)+" − "+fmt(t*100)+" = "+money(a)};
  }
]},
"mort-basics":{name:"Mortgage basics",gens:[
  function(){
    var P=pick([400000,500000,600000,750000,800000]),d=pick([5,10,15,20,25]),a=P*d/100;
    return{t:"num",q:"A home costs "+money(P)+". You put "+d+"% down. How big is the down payment?",a:a,pre:"$",
      hints:[[P-a,"That's the loan. The down payment is the "+d+"% you pay yourself."],[P*d,d+"% = "+d/100+"."]],why:d+"% = "+d/100+"<br>"+fmt(P)+" × "+d/100+" = "+money(a)};
  },
  function(){
    var P=pick([400000,500000,650000,800000]),d=pick([10,20,25]),a=P*(1-d/100);
    return{t:"num",q:"A home costs "+money(P)+" and you put "+d+"% down. How much do you borrow?",a:a,pre:"$",
      hints:[[P*d/100,"That's the down payment. You borrow the rest."]],why:"Down payment: "+fmt(P)+" × "+d/100+" = "+money(P*d/100)+"<br>Borrow the rest: "+fmt(P)+" − "+fmt(P*d/100)+" = "+money(a)};
  },
  function(){
    var t=pick([3,5]),am=pick([25,30]);
    return choice("Your mortgage has a "+t+"-year term and a "+am+"-year amortization. What happens after "+t+" years?","You renew for a new term, at whatever rate is offered then",
      [["The mortgage is paid off","The amortization ("+am+" years) is how long payoff takes. The term is just how long this rate lasts."],["Your payment stays the same until year "+am,"The payment can change at each renewal if rates have moved."]],
      "Term: how long your rate and contract last ("+t+" years)<br>Amortization: how long until the loan is fully paid ("+am+" years)<br>So after "+t+" years you renew");
  }
]},

"mort-payment":{name:"Mortgage payments",gens:[
  function(){
    var c=pick([[3,25,474.21],[4,25,527.84],[5,25,584.59],[6,25,644.30],[7,25,706.78],[5,20,659.96],[5,30,536.82],[4,30,477.42]]),L=pick([200000,300000,400000,450000,600000]),a=r2(L/100000*c[2]);
    return{t:"num",q:"At "+c[0]+"% over "+c[1]+" years, the monthly payment is "+money(c[2])+" per $100,000 borrowed. What's the payment on "+money(L)+"?",a:a,pre:"$",tol:0.05,
      hints:[[r2(L/1000*c[2]),"Count the zeros: "+money(L)+" is "+L/100000+" × $100,000."],[c[2],"That's for $100,000. Scale it up."]],why:money(L)+" is "+L/100000+" × $100,000<br>"+L/100000+" × "+fmt(c[2])+" = "+money(a)};
  },
  function(){
    var c=pick([[100000,5,25,584.59],[100000,4,25,527.84],[100000,6,25,644.30],[100000,5,30,536.82],[100000,5,20,659.96]]),a=Math.round(c[3]*12*c[2]-c[0]);
    return{t:"num",q:"You borrow "+money(c[0])+" at "+c[1]+"% for "+c[2]+" years. The payment is "+money(c[3])+" a month. How much interest do you pay in total?",a:a,pre:"$",tol:2,
      hints:[[Math.round(c[3]*12*c[2]),"That's everything you pay. Subtract the "+money(c[0])+" you borrowed."],[Math.round(c[3]*c[2]-c[0]),"There are 12 payments a year: × "+(12*c[2])+"."]],
      why:"Payments: "+c[2]+" × 12 = "+(12*c[2])+"<br>Total paid: "+fmt(c[3])+" × "+(12*c[2])+" = "+money(r2(c[3]*12*c[2]))+"<br>Interest: "+fmt(r2(c[3]*12*c[2]))+" − "+fmt(c[0])+" = "+money(a)};
  },
  function(){
    return choice("You stretch a mortgage from 25 to 30 years. What happens?","Lower payments, more total interest",
      [["Lower payments and less interest","You owe the money longer, so more interest piles up."],["Higher payments, less interest","That's what a shorter amortization does."]],
      "A longer loan spreads the payments out, so each is lower<br>But you owe the money longer, so more interest piles up<br>At 5%, $100,000: 25 years costs $75,377 interest, 30 years $93,256");
  }
]},

"mort-amort":{name:"Where the payment goes",gens:[
  function(){
    var L=pick([200000,300000,400000,500000,600000]),r=pick([3,4,4.5,5,6]),a=r2(L*r/1200);
    return{t:"num",q:"You owe "+money(L)+" at "+r+"% a year. How much interest is charged in the first month?",a:a,pre:"$",
      hints:[[r2(L*r/100),"That's a full year. Divide by 12."]],why:"Monthly interest = balance × rate ÷ 12<br>"+fmt(L)+" × "+r/100+" = "+money(r2(L*r/100))+" a year<br>÷ 12 = "+money(a)};
  },
  function(){
    var c=pick([[400000,5,2338.36],[300000,4,1583.51],[500000,6,3221.51],[200000,5,1169.18]]),I=r2(c[0]*c[1]/1200),a=r2(c[2]-I);
    return{t:"num",q:"Your first payment is "+money(c[2])+". You owe "+money(c[0])+" at "+c[1]+"%, so "+money(I)+" of it is interest. How much pays down the loan?",a:a,pre:"$",tol:0.05,
      hints:[[I,"That's the interest part. The rest reduces what you owe."]],why:"Interest first: "+money(I)+"<br>The rest: "+fmt(c[2])+" − "+fmt(I)+" = "+money(a)+"<br>Early on, most of the payment is interest"};
  },
  function(){
    var c=pick([[400000,5,2338.36],[300000,4,1583.51],[200000,5,1169.18]]),I=r2(c[0]*c[1]/1200),a=r2(c[0]-(c[2]-I));
    return{t:"num",q:"You owe "+money(c[0])+" at "+c[1]+"% and pay "+money(c[2])+" a month. What do you owe after the first payment?",a:a,pre:"$",tol:0.05,
      hints:[[r2(c[0]-c[2]),"Part of the payment was interest ("+money(I)+"). Only the rest lowers the balance."]],why:"Interest: "+fmt(c[0])+" × "+c[1]/100+" ÷ 12 = "+money(I)+"<br>Pays down the loan: "+fmt(c[2])+" − "+fmt(I)+" = "+money(r2(c[2]-I))+"<br>New balance: "+fmt(c[0])+" − "+fmt(r2(c[2]-I))+" = "+money(a)};
  }
]},

"mort-renew":{name:"Renewals and rates",gens:[
  function(){
    var B=pick([200000,300000,350000,400000]),c=pick([[4,20,605.98],[5,20,659.96],[6,20,716.43],[7,20,775.30],[3,20,554.60]]),a=r2(B/100000*c[2]);
    return{t:"num",q:"At renewal you still owe "+money(B)+", with 20 years left. You renew at "+c[0]+"%: "+money(c[2])+" a month per $100,000. What's your new payment?",a:a,pre:"$",tol:0.05,
      hints:[[c[2],"That's per $100,000. You owe "+B/100000+" times that."]],why:money(B)+" is "+B/100000+" × $100,000<br>"+B/100000+" × "+fmt(c[2])+" = "+money(a)};
  },
  function(){
    var c=pick([[2338,2538],[2000,2400],[1500,1800],[2500,2350],[3000,3600]]),a=r2((c[1]-c[0])/c[0]*100);
    return{t:"num",q:"Your payment goes from "+money(c[0])+" to "+money(c[1])+" at renewal. What's the percent change? (Type − for a drop.)",a:a,post:"%",tol:0.05,
      hints:[[r2((c[1]-c[0])/c[1]*100),"Divide by the old payment, "+money(c[0])+" (Unit 1)."],[c[1]-c[0],"That's the dollar change. As a percent of the old payment?"]],why:"Change: "+fmt(c[1])+" − "+fmt(c[0])+" = "+(c[1]-c[0]<0?"−":"")+money(Math.abs(c[1]-c[0]))+"<br>÷ old: "+(c[1]-c[0]<0?"−":"")+fmt(Math.abs(c[1]-c[0]))+" ÷ "+fmt(c[0])+" = "+fmt((c[1]-c[0])/c[0],4)+"<br>"+signed(a)};
  },
  function(){
    var g=pick([["You want to know exactly what you'll pay for the next 5 years","Fixed rate"],["You can handle payments that rise and fall with the central bank's rate","Variable rate"]]);
    return choice(g[0]+". Which fits?",g[1],[[g[1]==="Fixed rate"?"Variable rate":"Fixed rate",g[1]==="Fixed rate"?"A variable rate moves with the market during the term.":"A fixed rate locks in, usually at a premium for certainty."]],
      "Fixed: the rate is set for the term, so payments are known<br>Variable: it moves with the lender's prime rate<br>So: "+g[1].toLowerCase());
  }
]},

"mort-prepay":{name:"Paying it off faster",gens:[
  function(){
    var c=pick([[301508,250098,200],[301508,273932,100],[75377,62524,50]]),a=c[0]-c[1];
    return{t:"num",q:"Paying "+money(c[2])+" extra a month cuts total interest from "+money(c[0])+" to "+money(c[1])+". How much do you save?",a:a,pre:"$",
      hints:[[c[1],"That's what you still pay. Subtract it from the original."]],why:"Saved = original interest − new interest<br>"+fmt(c[0])+" − "+fmt(c[1])+" = "+money(a)};
  },
  function(){
    var M=pick([1200,1500,2000,2338,2600,3000]),a=M;
    return{t:"num",q:"Your monthly payment is "+money(M)+". With accelerated biweekly payments you pay half that ("+money(M/2)+") every two weeks: 26 times a year. How much extra do you pay per year compared with monthly?",a:a,pre:"$",
      hints:[[0,"26 half-payments is 13 full payments, not 12."],[M/2,"26 × "+fmt(M/2)+" = "+fmt(13*M)+". Compare with 12 × "+fmt(M)+"."]],why:"Biweekly: 26 × "+fmt(M/2)+" = "+money(13*M)+"<br>Monthly: 12 × "+fmt(M)+" = "+money(12*M)+"<br>Extra: "+money(a)+" a year, one full payment"};
  },
  function(){
    var P=pick([300000,400000,500000]),x=pick([10,15,20]),a=P*x/100;
    return{t:"num",q:"Your mortgage lets you prepay up to "+x+"% of the original "+money(P)+" each year without a penalty. What's the most you can put down in a lump sum this year?",a:a,pre:"$",
      hints:[[P*x,x+"% = "+x/100+"."]],why:x+"% = "+x/100+"<br>"+fmt(P)+" × "+x/100+" = "+money(a)};
  }
]},
"ret-need":{name:"How much you need",gens:[
  function(){
    var I=pick([60000,80000,100000,120000]),p=pick([60,70,75,80]),a=I*p/100;
    return{t:"num",q:"You earn "+money(I)+" a year. A common rule of thumb says you'll need "+p+"% of that in retirement. How much a year is that?",a:a,pre:"$",
      hints:[[I-a,"That's the part you won't need. "+p+"% of "+money(I)+" is what you will."],[I*p,p+"% = "+p/100+"."]],why:p+"% = "+p/100+"<br>"+fmt(I)+" × "+p/100+" = "+money(a)};
  },
  function(){
    var S=pick([50000,60000,70000,80000]),G=pick([20000,25000,30000,35000]),a=S-G;
    return{t:"num",q:"You want to spend "+money(S)+" a year in retirement. CPP, OAS and pensions will pay "+money(G)+". How much a year must come from your savings?",a:a,pre:"$",
      hints:[[S+G,"Government income covers part of it. Subtract."],[G,"That's the guaranteed part. The gap is the rest."]],why:"Gap = spending − guaranteed income<br>"+fmt(S)+" − "+fmt(G)+" = "+money(a)};
  },
  function(){
    return choice("Why plan retirement spending in today's dollars and use a real (after-inflation) return?","So prices 30 years from now don't distort the numbers",
      [["Because inflation stops when you retire","Prices keep rising in retirement too."],["Because real returns are always higher","Real returns are lower: nominal minus inflation (Unit 2)."]],
      "Future prices are inflated and hard to picture<br>Today's dollars plus real returns keep every number in prices you know");
  }
]},

"ret-rule":{name:"The 4% rule",gens:[
  function(){
    var G=pick([20000,30000,35000,40000,50000]),a=G*25;
    return{t:"num",q:"You need "+money(G)+" a year from savings. Using the 4% rule, how big a nest egg do you need?",a:a,pre:"$",
      hints:[[G*4,"Divide by 4%, not multiply: "+fmt(G)+" ÷ 0.04."],[G/4*100,"Dividing by 0.04 is the same as × 25."]].filter(function(h){return h[0]!==a}),why:"Nest egg = gap ÷ 0.04 = gap × 25<br>"+fmt(G)+" × 25 = "+money(a)};
  },
  function(){
    var X=pick([500000,750000,800000,1000000,1200000]),w=pick([3,3.5,4,5]),a=X*w/100;
    return{t:"num",q:"You retire with "+money(X)+" and plan to withdraw "+w+"% in the first year. How much is that?",a:a,pre:"$",
      hints:[[X*w,w+"% = "+w/100+"."]],why:w+"% = "+w/100+"<br>"+fmt(X)+" × "+w/100+" = "+money(a)};
  },
  function(){
    return choice("What does the 4% rule actually say?","Withdraw 4% of your starting balance, then raise that dollar amount with inflation each year",
      [["Withdraw 4% of whatever your balance is each year","That's a different method: your income would swing with the market."],["Your money is guaranteed to last forever","It held up over about 30 years in most of past US market history. It's a guide, not a guarantee."]],
      "Year 1: 4% of the starting balance<br>After that: last year's dollars plus inflation<br>A guide from US history over 30 years, not a guarantee");
  }
]},

"ret-last":{name:"Will it last?",gens:[
  function(){
    var X=pick([400000,500000,600000,800000,1000000]),W=pick([20000,25000,40000,50000]),a=X/W;
    return{t:"num",q:"You have "+money(X)+" and spend "+money(W)+" a year. If it earns exactly inflation (0% real return), how many years does it last?",a:a,
      hints:[[r2(W/X),"Flip it: savings ÷ spending."]],why:"With 0% real return: years = savings ÷ spending<br>"+fmt(X)+" ÷ "+fmt(W)+" = "+fmt(a)+" years"};
  },
  function(){
    var X=pick([500000,800000,1000000]),r=pick([2,3,4]),W=pick([30000,40000,50000]),a=X*(1+r/100)-W;
    return{fig:{k:"chain",nodes:[money(X),"?","?"],ops:["+ "+r+"%","− "+money(W)]},t:"num",q:"You start the year with "+money(X)+". It earns "+r+"% and you withdraw "+money(W)+" at year end. What's left?",a:a,pre:"$",
      hints:[[X-W,"Add the "+r+"% growth first."],[X*(1+r/100),"Subtract the withdrawal."]],why:"Growth: "+fmt(X)+" × "+(1+r/100)+" = "+money(X*(1+r/100))+"<br>Withdraw: "+fmt(X*(1+r/100))+" − "+fmt(W)+" = "+money(a)};
  },
  function(){
    return choice("Two retirees get the same average return over 30 years. One has a crash in year 1, the other in year 25. Who's worse off?","The one with the early crash",
      [["The one with the late crash","By year 25 most of the withdrawing is done. An early crash hits the biggest balance, and you're selling low to live on."],["Neither: same average, same result","With withdrawals, the order of returns matters (sequence risk)."]],
      "An early crash hits your biggest balance<br>And you sell low to keep withdrawing<br>That's sequence-of-returns risk");
  }
]},

"ret-save":{name:"Saving for it",gens:[
  function(){
    var c=pick([[5,30,66.439],[5,25,47.727],[6,30,79.058],[4,30,56.085],[5,35,90.32]]),S=pick([5000,10000,12000,15000]),a=r2(S*c[2]);
    return{t:"num",q:"You save "+money(S)+" a year for "+c[1]+" years at "+c[0]+"%. Each $1 a year grows to $"+c[2]+". What's your nest egg?",a:a,pre:"$",tol:5,
      hints:[[S*c[1],"That's only what you put in. Growth adds the rest: use the factor."]],why:"Nest egg = yearly saving × factor<br>"+fmt(S)+" × "+c[2]+" = "+money(a)+"<br>You put in "+money(S*c[1])+"; growth did the rest"};
  },
  function(){
    var c=pick([[5,30,66.439],[6,30,79.058],[4,30,56.085],[5,25,47.727]]),T=pick([500000,750000,1000000]),a=r2(T/c[2]);
    return{t:"num",q:"You want "+money(T)+" in "+c[1]+" years at "+c[0]+"%. Each $1 a year grows to $"+c[2]+". How much must you save each year?",a:a,pre:"$",tol:2,
      hints:[[r2(T/c[1]),"That ignores growth. Divide by the factor."],[r2(T*c[2]),"Divide the target by the factor, don't multiply."]],why:"Yearly saving = target ÷ factor<br>"+fmt(T)+" ÷ "+c[2]+" = "+money(a)};
  },
  function(){
    var S=pick([5000,10000]);
    return choice("Saving "+money(S)+" a year at 5%: what does starting 10 years earlier (40 years instead of 30) do?","Roughly doubles the nest egg",
      [["Adds about a third","You add a third more contributions, but the early ones compound longest."],["Makes no difference","Ten more years of compounding is huge (Unit 2)."]],
      "At 5%, 30 years gives 66.4× a year's savings<br>40 years gives 120.8×<br>120.8 ÷ 66.4 ≈ 1.8: roughly double");
  }
]},

"ret-cpp":{name:"CPP and OAS timing",gens:[
  function(){
    var A=pick([800,1000,1200,1300]),age=pick([60,61,62,63,64]),mo=(65-age)*12,a=r2(A*(1-0.006*mo));
    return{t:"num",q:"Your CPP would be "+money(A)+" a month at 65. It's currently cut 0.6% for each month you start before 65. What do you get starting at "+age+"?",a:a,pre:"$",tol:0.05,
      hints:[[r2(A*(1-0.006*(65-age))),"Count months, not years: "+mo+" months early."],[r2(A*0.006*mo),"That's the cut. Subtract it from "+money(A)+"."]],why:(65-age)+" year"+(65-age>1?"s":"")+" early = "+mo+" months<br>"+mo+" × 0.6% = "+fmt(r2(0.6*mo))+"% less<br>"+fmt(A)+" × "+r4(1-0.006*mo)+" = "+money(a)};
  },
  function(){
    var A=pick([800,1000,1200,1300]),age=pick([66,67,68,69,70]),mo=(age-65)*12,a=r2(A*(1+0.007*mo));
    return{t:"num",q:"Your CPP would be "+money(A)+" a month at 65. It's currently raised 0.7% for each month you wait after 65. What do you get starting at "+age+"?",a:a,pre:"$",tol:0.05,
      hints:[[r2(A*(1+0.007*(age-65))),"Count months: "+mo+" months late."],[r2(A*0.007*mo),"That's the increase. Add it to "+money(A)+"."]],why:(age-65)+" year"+(age-65>1?"s":"")+" late = "+mo+" months<br>"+mo+" × 0.7% = "+fmt(r2(0.7*mo))+"% more<br>"+fmt(A)+" × "+r4(1+0.007*mo)+" = "+money(a)};
  },
  function(){
    var A=pick([1000,1200]),c=pick([[66,12],[67,24],[68,36],[70,60]]),gain=r2(A*0.007*c[1]),a=r2(A*c[1]/gain/12);
    return{t:"num",q:"CPP at 65 would be "+money(A)+" a month. Waiting until "+c[0]+" gives "+money(gain)+" more a month, but you miss "+c[1]+" payments. How many years after starting does waiting catch up?",a:a,post:" yrs",tol:0.1,
      hints:[[r2(A*c[1]/gain),"That's in months. ÷ 12."]],why:"Missed: "+c[1]+" × "+fmt(A)+" = "+money(A*c[1])+"<br>Catch-up: "+fmt(A*c[1])+" ÷ "+fmt(gain)+" = "+fmt(r2(A*c[1]/gain))+" months<br>÷ 12 = "+fmt(a)+" years, so around age "+Math.round(c[0]+a)+"<br>(Ignoring investment returns and inflation increases)"};
  }
]},
"fs-income":{name:"The income statement",gens:[
  function(){
    var R=pick([400,500,800,1000,1200,2000]),c=pick([40,50,55,60,65,70]),C=R*c/100,a=R-C;
    return{t:"num",q:"From this income statement, what's the gross profit, in $ millions?",a:a,pre:"$",post:"M",
      fig:{k:"table",title:"Income statement ($M)",rows:[["Revenue",R],["Cost of goods sold",-C,"sub neg"],["Gross profit","?","total"]]},
      hints:[[R+C,"Costs come off: revenue − cost of goods sold."],[C,"That's the cost. Gross profit is what's left."]],why:"Gross profit = revenue − cost of goods sold<br>"+fmt(R)+" − "+fmt(C)+" = $"+fmt(a)+"M"};
  },
  function(){
    var R=pick([500,800,1000,2000]),g=pick([30,40,50,60]),G=R*g/100;
    return{t:"num",q:"What's the gross margin?",a:g,post:"%",
      fig:{k:"table",title:"Income statement ($M)",rows:[["Revenue",R],["Cost of goods sold",-(R-G),"sub neg"],["Gross profit",G,"total"]]},
      hints:[[r2((R-G)/R*100),"That's the cost share. Margin is gross profit ÷ revenue."],[r2(G/(R-G)*100),"Divide by revenue, not by costs."]],why:"Gross margin = gross profit ÷ revenue<br>"+fmt(G)+" ÷ "+fmt(R)+" = "+g/100+"<br>× 100 = "+g+"%"};
  },
  function(){
    var R=pick([800,1000,1200]),G=R*pick([40,50])/100,X=pick([150,200,250]),I=pick([10,20,30]),pre=G-X-I,T=r2(pre*0.25),N=r2(pre-T);
    return{t:"num",q:"Tax is 25% of pre-tax income. What's the net income, in $ millions?",a:N,pre:"$",post:"M",tol:0.05,
      fig:{k:"table",title:"Income statement ($M)",rows:[["Revenue",R],["Gross profit",G,"total"],["Operating expenses",-X,"sub neg"],["Interest",-I,"sub neg"],["Pre-tax income","?","total"],["Tax (25%)","?","sub neg"],["Net income","?","total hl"]]},
      hints:[[r2(G-X-I),"That's pre-tax income. Take off the 25% tax."],[r2((G-X)*0.75),"Interest comes off before tax."],[r2(R*0.75),"Start from gross profit, not revenue, and subtract the expenses."]],
      why:"Pre-tax: "+fmt(G)+" − "+X+" − "+I+" = $"+fmt(pre)+"M<br>Tax: "+fmt(pre)+" × 0.25 = $"+fmt(T)+"M<br>Net income: "+fmt(pre)+" − "+fmt(T)+" = $"+fmt(N)+"M"};
  }
]},

"fs-balance":{name:"The balance sheet",gens:[
  function(){
    var A=pick([800,1000,1200,1500,2000]),L=A*pick([40,50,60,70])/100,a=A-L;
    return{t:"num",q:"What's the shareholders' equity, in $ millions?",a:a,pre:"$",post:"M",
      fig:{k:"table",title:"Balance sheet ($M)",rows:[["Total assets",A,"total"],["Total liabilities",L],["Shareholders' equity","?","total hl"]]},
      hints:[[A+L,"Equity is what's left after the debts: assets − liabilities."],[L,"That's what's owed. Equity is the rest."]],why:"Equity = assets − liabilities<br>"+fmt(A)+" − "+fmt(L)+" = $"+fmt(a)+"M"};
  },
  function(){
    var CL=pick([100,200,250,400]),cr=pick([0.8,1.2,1.5,1.6,2,2.5]),CA=CL*cr;
    return{t:"num",q:"What's the current ratio (current assets ÷ current liabilities)?",a:cr,tol:0.01,
      fig:{k:"table",title:"Balance sheet ($M)",rows:[["Current assets",CA],["Long-term assets",CA*2,"sub"],["Current liabilities",CL],["Long-term debt",CL*2,"sub"]]},
      hints:[[r2(CL/CA),"Flip it: current assets on top."],[r2(CA*3/(CL*3)),"Use only the current items."]].filter(function(h){return Math.abs(h[0]-cr)>0.005}),
      why:"Current ratio = current assets ÷ current liabilities<br>"+fmt(CA)+" ÷ "+fmt(CL)+" = "+fmt(cr)+"<br>"+(cr<1?"Less than 1: short-term bills exceed short-term assets":"It can cover its bills due within a year")};
  },
  function(){
    var E=pick([200,400,500,800]),de=pick([0.5,0.9,1.5,2,3]),D=E*de;
    return{t:"num",q:"What's the debt-to-equity ratio?",a:de,tol:0.01,
      fig:{k:"pie",parts:[["Debt",D,"fc2"],["Equity",E,"fc1"]],u:"$",dp:0,center:"Funding"},
      hints:[[r2(E/D),"Debt on top: debt ÷ equity."],[r2(D/(D+E)),"Divide by equity, not by the total."]],why:"Debt-to-equity = debt ÷ equity<br>"+fmt(D)+" ÷ "+fmt(E)+" = "+fmt(de)};
  }
]},

"fs-cash":{name:"Cash flow",gens:[
  function(){
    var O=pick([120,140,200,300,500]),C=pick([40,60,90,150]),a=O-C;
    return{t:"num",q:"What's the free cash flow, in $ millions?",a:a,pre:"$",post:"M",
      fig:{k:"wf",items:[["Operating",O],["Capex",-C]],total:"Free cash",u:"$",dp:0,ask:true},
      hints:[[O+C,"Capital spending (capex) uses cash: subtract it."]],why:"Free cash flow = operating cash flow − capex<br>"+fmt(O)+" − "+fmt(C)+" = $"+fmt(a)+"M"};
  },
  function(){
    var N=pick([80,100,105,150]),D=pick([20,40,60]),R=pick([10,15,25]),a=N+D-R;
    return{t:"num",q:"Net income is $"+N+"M. Depreciation (a non-cash cost) was $"+D+"M, and customers owe $"+R+"M more than last year. What's the operating cash flow, in $ millions?",a:a,pre:"$",post:"M",
      fig:{k:"wf",items:[["Net income",N],["Depreciation",D],["Owed to it",-R]],total:"Operating",u:"$",dp:0,ask:true},
      hints:[[N-D-R,"Depreciation was subtracted for profit but no cash left: add it back."],[N+D+R,"Sales that haven't been paid yet aren't cash: subtract the increase."]],why:"Add back depreciation: "+N+" + "+D+" = $"+(N+D)+"M<br>Subtract unpaid sales: "+(N+D)+" − "+R+" = $"+a+"M"};
  },
  function(){
    var c=pick([["Buying new equipment","Investing"],["Paying a dividend","Financing"],["Collecting cash from customers","Operating"],["Borrowing from a bank","Financing"],["Paying employees","Operating"],["Buying another company","Investing"]]);
    var all=["Operating","Investing","Financing"];
    return choice("Which section of the cash flow statement does this go in? <b>"+c[0]+"</b>",c[1],all.filter(function(x){return x!==c[1]}).map(function(x){return[x,x==="Operating"?"Operating is the day-to-day business: customers, suppliers, staff.":x==="Investing"?"Investing is buying or selling long-term assets.":"Financing is money to and from lenders and shareholders."]}),
      "Operating: running the business<br>Investing: long-term assets<br>Financing: lenders and shareholders<br>So: "+c[1].toLowerCase());
  }
]},

"fs-pe":{name:"EPS and P/E",gens:[
  function(){
    var N=pick([50,100,105,200,300]),S=pick([10,20,25,50,100]),a=r2(N/S);
    return{t:"num",q:"Net income is $"+N+"M and there are "+S+"M shares. What's the EPS (earnings per share)?",a:a,pre:"$",
      fig:{k:"chain",nodes:["$"+N+"M profit","per share ?"],ops:["÷ "+S+"M shares"]},
      hints:[[r2(S/N),"Profit on top: net income ÷ shares."]],why:"EPS = net income ÷ shares<br>"+N+" ÷ "+S+" = "+money(a)+" per share"};
  },
  function(){
    var e=pick([1,1.5,2,2.1,2.5,4,5]),pe=pick([8,10,12,15,20,25,30]),P=r2(e*pe);
    return{t:"num",q:"A stock trades at "+money(P)+" and earns "+money(e)+" a share. What's its P/E?",a:pe,tol:0.01,
      fig:{k:"bars",items:[["Price",P],["Yearly EPS",e,"fc2"]],u:"$"},
      hints:[[r2(e/P),"Price on top: price ÷ earnings."],[r2(e/P*100),"That's the earnings yield. P/E is price ÷ earnings."]],why:"P/E = price ÷ EPS<br>"+fmt(P)+" ÷ "+fmt(e)+" = "+pe+"<br>You pay $"+pe+" for each $1 of yearly profit"};
  },
  function(){
    var pe=pick([10,12.5,20,25,40,50]),a=r2(100/pe);
    return{t:"num",q:"A stock's P/E is "+pe+". What's its earnings yield (EPS ÷ price), as a percent?",a:a,post:"%",tol:0.01,
      fig:{k:"chain",nodes:["P/E "+pe,"earnings yield ?"],ops:["1 ÷ P/E"]},
      hints:[[pe,"Flip it: 1 ÷ "+pe+"."],[r4(1/pe),"That's the decimal. × 100."]],why:"Earnings yield = 1 ÷ P/E<br>1 ÷ "+pe+" = "+r4(1/pe)+"<br>× 100 = "+fmt(a)+"%"};
  }
]},

"fs-ratios":{name:"Comparing companies",gens:[
  function(){
    var E=pick([200,400,500,1000]),r=pick([5,8,10,12,15,20,25]),N=E*r/100;
    return{t:"num",q:"What's the return on equity (ROE)?",a:r,post:"%",
      fig:{k:"table",title:"Key figures ($M)",rows:[["Net income",N],["Total assets",E*2.5],["Shareholders' equity",E,"hl"]]},
      hints:[[r2(N/(E*2.5)*100),"That's return on assets. ROE divides by equity."],[r2(E/N),"Net income on top: net income ÷ equity."]],why:"ROE = net income ÷ equity<br>"+fmt(N)+" ÷ "+fmt(E)+" = "+r/100+"<br>× 100 = "+r+"%"};
  },
  function(){
    var P=pick([20,25,40,50,80,100]),d=pick([0.5,0.8,1,1.2,2,2.5,4]),a=r2(d/P*100);
    return{t:"num",q:"A "+money(P)+" stock pays "+money(d)+" a share in dividends each year. What's the dividend yield?",a:a,post:"%",tol:0.01,
      fig:{k:"bars",items:[["Share price",P],["Yearly dividend",d,"fc2"]],u:"$",lw:110},
      hints:[[r2(P/d),"Dividend on top: dividend ÷ price."],[r4(d/P),"That's the decimal. × 100."]],why:"Dividend yield = dividend ÷ price<br>"+fmt(d)+" ÷ "+fmt(P)+" = "+r4(d/P)+"<br>× 100 = "+fmt(a)+"%"};
  },
  function(){
    var e=pick([2,2.5,4,5]),p=pick([20,25,40,50,60,80]),d=r2(e*p/100);
    return{t:"num",q:"A company earns "+money(e)+" a share and pays "+money(d)+" in dividends. What's its payout ratio?",a:p,post:"%",tol:0.01,
      fig:{k:"split",parts:[["Paid out",d,"fc2"],["Kept to reinvest",r2(e-d),"fc1"]],u:"$",total:"EPS",nopct:true},
      hints:[[r2((e-d)/e*100),"That's the share kept. Payout is dividend ÷ EPS."],[r2(e/d*100),"Dividend on top: dividend ÷ EPS."]],why:"Payout = dividend ÷ EPS<br>"+fmt(d)+" ÷ "+fmt(e)+" = "+p/100+"<br>× 100 = "+p+"%"};
  }
]},
"exp-rules":{name:"Exponent rules",gens:[
  function(){
    var b=pick([2,3,10,1.1]),m=ri(2,5),n=ri(2,5),k=pick([0,1,2]),q,a,h,why;
    if(k===0){q=b+"<sup>"+m+"</sup> × "+b+"<sup>"+n+"</sup> = "+b+"<sup>?</sup>";a=m+n;h=[[m*n,"Multiplying adds exponents: "+m+" + "+n+"."]];why="Same base, multiplying: add the exponents<br>"+m+" + "+n+" = "+a}
    else if(k===1){q="("+b+"<sup>"+m+"</sup>)<sup>"+n+"</sup> = "+b+"<sup>?</sup>";a=m*n;h=[[m+n,"A power of a power multiplies exponents: "+m+" × "+n+"."]];why="A power of a power: multiply the exponents<br>"+m+" × "+n+" = "+a}
    else{var M=m+n;q=b+"<sup>"+M+"</sup> ÷ "+b+"<sup>"+n+"</sup> = "+b+"<sup>?</sup>";a=m;h=[[M+n,"Dividing subtracts exponents."],[r2(M/n),"Subtract the exponents, don't divide them."]];why="Same base, dividing: subtract the exponents<br>"+M+" − "+n+" = "+a}
    return{t:"num",q:q,a:a,hints:h.filter(function(x){return x[0]!==a}),why:why,
      fig:{k:"tiles",items:(function(){var o=[];for(var i=0;i<(k===1?m:k===2?m+n:m);i++)o.push(String(b));return o})(),ops:(function(){var o=[];for(var i=1;i<(k===1?m:k===2?m+n:m);i++)o.push("×");return o})(),cap:k===0?b+sup(m)+" is "+m+" "+b+"s multiplied together":k===1?"that's "+b+sup(m)+"; now repeat it "+n+" times":"divide away "+n+" of the "+(m+n)+" factors"}};
  },
  function(){
    var b=pick([2,4,5,10]),n=pick([1,2,3]),a=r4(1/Math.pow(b,n));
    return{t:"num",q:b+"<sup>−"+n+"</sup> = ? (as a decimal)",a:a,tol:0.0001,
      hints:[[-Math.pow(b,n),"A negative exponent means 1 ÷ "+b+"<sup>"+n+"</sup>, not a negative number."],[Math.pow(b,n),"Take 1 ÷ that."]],why:b+"<sup>−"+n+"</sup> = 1 ÷ "+b+"<sup>"+n+"</sup><br>1 ÷ "+Math.pow(b,n)+" = "+a,
      fig:{k:"chain",nodes:[b+"²",b+"¹",b+"⁰","1/"+b],ops:["÷ "+b,"÷ "+b,"÷ "+b],note:"Each step down the exponent, divide by "+b}};
  },
  function(){
    var c=pick([["1.05","−10","0.6139","1,000"],["1.07","−10","0.5083","5,000"],["1.06","−5","0.7473","2,000"],["1.08","−20","0.2145","10,000"]]),F=+c[3].replace(",",""),a=r2(F*+c[2]);
    return{t:"num",q:c[0]+"<sup>"+c[1]+"</sup> ≈ "+c[2]+". What's $"+c[3]+" received "+c[1].slice(1)+" years from now worth today at "+(+c[0]*100-100).toFixed(0)+"%?",a:a,pre:"$",tol:1,
      hints:[[r2(F/+c[2]),"The negative power already divides. Multiply by "+c[2]+"."]],why:"The negative power already divides: just multiply<br>"+fmt(F)+" × "+c[2]+" = "+money(a),
      fig:{k:"chain",nodes:["today: ?","$"+c[3]],ops:["× "+c[0]+sup(c[1].slice(1))],back:"× "+c[0]+sup(c[1])}};
  }
]},

"exp-roots":{name:"Roots and fractional exponents",gens:[
  function(){
    var c=pick([[4,2,2],[9,2,3],[16,2,4],[8,3,2],[27,3,3],[16,4,2],[100,2,10],[1000,3,10],[1.21,2,1.1],[1.44,2,1.2]]);
    return{t:"num",q:c[0]+"<sup>1/"+c[1]+"</sup> = ?",a:c[2],tol:0.001,
      hints:[[r2(c[0]/c[1]),"An exponent of 1/"+c[1]+" is a root, not a division: what number to the power "+c[1]+" gives "+c[0]+"?"]],why:"Which number to the power "+c[1]+" gives "+c[0]+"?<br>"+c[2]+"<sup>"+c[1]+"</sup> = "+c[0]+"<br>So "+c[0]+"<sup>1/"+c[1]+"</sup> = "+c[2],
      fig:{k:"chain",nodes:["?",String(c[0])],ops:["to the power "+c[1]],back:"to the power 1/"+c[1]}};
  },
  function(){
    var c=pick([[1.21,2,"1.1",10],[1.331,3,"1.1",10],[1.44,2,"1.2",20],[1.728,3,"1.2",20],[2,10,"1.0718",7.18],[1.4693,5,"1.08",8],[2.159,10,"1.08",8],[3.207,20,"1.06",6]]),a=c[3];
    return{t:"num",q:"An investment grew ×"+c[0]+" over "+c[1]+" years. ("+c[0]+")<sup>1/"+c[1]+"</sup> ≈ "+c[2]+". What's its average yearly return?",a:a,post:"%",tol:0.02,
      hints:[[r2((c[0]-1)/c[1]*100),"That spreads the gain evenly, ignoring compounding. Use the root: "+c[2]+" − 1."],[+c[2],"That's the growth factor. Subtract 1 and turn it into a percent."]],why:"Yearly factor: "+c[0]+"<sup>1/"+c[1]+"</sup> ≈ "+c[2]+"<br>"+c[2]+" − 1 = "+fmt(a)+"% a year",
      fig:{k:"chain",nodes:["$1","…","×"+c[0]],ops:["× g","× g … ("+c[1]+" yrs)"],note:"g × g × … × g = "+c[0]+", so g = "+c[0]+" to the power 1/"+c[1]}};
  },
  function(){
    var c=pick([[12.68,"1.0100","12%",1],[6.17,"1.0050","6%",0.5],[26.82,"1.0200","24%",2],[10.47,"1.0083","10%",0.83]]);
    return choice("An account pays an effective "+c[0]+"% a year. Which monthly growth factor matches? (Hint: the 12th root.)",c[1],
      [[(1+c[0]/100).toFixed(4),"That's the yearly factor. Take its 12th root."],[(1+c[0]/1200).toFixed(4),"Dividing the yearly rate by 12 slightly overstates the monthly rate, because months compound."]],
      "Yearly factor: 1 + "+c[0]/100+" = "+(1+c[0]/100).toFixed(4)+"<br>Monthly factor: its 12th root ≈ "+c[1]+"<br>About "+c[3]+"% a month");
  }
]},

"exp-ear":{name:"Compounding frequency",gens:[
  function(){
    var c=pick([[0.12,12,"1.12683",12.68],[0.06,12,"1.06168",6.17],[0.1,2,"1.1025",10.25],[0.08,4,"1.08243",8.24],[0.2,2,"1.21",21],[0.24,12,"1.26824",26.82],[0.18,12,"1.19562",19.56]]),
      nm={1:"yearly",2:"twice a year",4:"quarterly",12:"monthly"}[c[1]];
    return{t:"num",q:"A rate of "+c[0]*100+"% a year compounds "+nm+". (1 + "+c[0]+"/"+c[1]+")<sup>"+c[1]+"</sup> ≈ "+c[2]+". What's the effective annual rate?",a:c[3],post:"%",tol:0.02,
      hints:[[c[0]*100,"That's the stated rate. Compounding "+nm+" earns a bit more: use the factor."],[+c[2],"That's the factor. Subtract 1 and turn it into a percent."]],why:"Each period: "+c[0]*100+"% ÷ "+c[1]+" = "+fmt(c[0]*100/c[1],2)+"%<br>Over a year: "+c[2]+"<br>"+c[2]+" − 1 = "+fmt(c[3])+"% a year",
      fig:{k:"tiles",items:(function(){var o=[];for(var i=0;i<Math.min(c[1],12);i++)o.push("+"+fmt(c[0]*100/c[1],2)+"%");return c[1]>4?["+"+fmt(c[0]*100/c[1],2)+"%","…","× "+c[1]]:o})(),cap:c[1]+" periods of "+fmt(c[0]*100/c[1],2)+"%, each on a bigger balance"}};
  },
  function(){
    var r=pick([5,6,8,10,12]),n=pick([2,4,12]),a=r2(r/n);
    return{t:"num",q:"A "+r+"% yearly rate compounds "+({2:"twice a year",4:"quarterly",12:"monthly"})[n]+". What rate is charged each period?",a:a,post:"%",tol:0.01,
      hints:[[r*n,"Divide the yearly rate by the "+n+" periods."]],why:"Rate per period = yearly rate ÷ periods<br>"+r+"% ÷ "+n+" = "+fmt(a)+"% per period"};
  },
  function(){
    return choice("Card A charges 19.9% compounded daily. Card B charges 20% compounded yearly. Which costs more over a year?","Card A",
      [["Card B","Daily compounding turns 19.9% into about 22% a year."],["They cost the same","Compounding frequency changes the effective rate."]],
      "Compare effective rates, not stated ones<br>A: (1 + 0.199/365)<sup>365</sup> − 1 ≈ 22.0%<br>B: 20%<br>Card A costs more");
  }
]},

"exp-cont":{name:"Continuous growth and e",gens:[
  function(){
    var c=pick([[0.05,10,"1.6487"],[0.08,10,"2.2255"],[0.06,20,"3.3201"],[0.1,10,"2.7183"],[0.04,25,"2.7183"],[0.07,10,"2.0138"]]),P=pick([1000,5000,10000]),a=r2(P*+c[2]);
    return{t:"num",q:money(P)+" grows at "+c[0]*100+"% compounded continuously for "+c[1]+" years. e<sup>"+r2(c[0]*c[1])+"</sup> ≈ "+c[2]+". What's it worth?",a:a,pre:"$",tol:P/1000,
      hints:[[r2(P*(1+c[0]*c[1])),"That's simple interest. Continuous growth is P × e<sup>rt</sup>."],[+c[2],"Multiply by the "+money(P)+" you started with."]],why:"rt = "+c[0]+" × "+c[1]+" = "+r2(c[0]*c[1])+"<br>Factor: e<sup>"+r2(c[0]*c[1])+"</sup> ≈ "+c[2]+"<br>"+fmt(P)+" × "+c[2]+" = "+money(a),
      fig:{k:"chain",nodes:[money(P),"?"],ops:["× e"+sup(r2(c[0]*c[1]))]}};
  },
  function(){
    var n=pick([1,2,4,10,100]),v={1:2,2:2.25,4:2.4414,10:2.5937,100:2.7048}[n];
    return choice("$1 earns 100% a year, compounded "+n+" time"+(n>1?"s":"")+". (1 + 1/"+n+")<sup>"+n+"</sup> = ? (to 4 decimals)",String(v),
      [[String(r4(1+1)),"Compounding "+n+" times means "+n+" steps of 1/"+n+"."],["2.7183","That's e: the limit as compounding becomes continuous."],["3","It never reaches 3: it levels off at e ≈ 2.718."]].filter(function(w){return w[0]!==String(v)}),
      "(1 + 1/"+n+")<sup>"+n+"</sup> = "+r4(1+1/n)+"<sup>"+n+"</sup> = "+v+"<br>As n grows it climbs toward e ≈ 2.71828");
  },
  function(){
    var r=pick([5,6,8,10,12]),a={5:5.13,6:6.18,8:8.33,10:10.52,12:12.75}[r];
    return{t:"num",q:"A "+r+"% rate compounded continuously. e<sup>"+r/100+"</sup> ≈ "+r4(Math.exp(r/100))+". What's the effective annual rate?",a:a,post:"%",tol:0.02,
      hints:[[r,"Continuous compounding earns a little more than "+r+"%."],[r4(Math.exp(r/100)),"Subtract 1 and turn it into a percent."]],why:"One year's factor: e<sup>"+r/100+"</sup> ≈ "+r4(Math.exp(r/100))+"<br>"+r4(Math.exp(r/100))+" − 1 ≈ "+fmt(a)+"%"};
  }
]},

"exp-ln":{name:"ln undoes e",gens:[
  function(){
    var x=pick([0.05,0.1,0.5,1,2,3,-1]);
    return{t:"num",q:"ln(e<sup>"+x+"</sup>) = ?",a:x,tol:0.0001,hints:[[r4(Math.exp(x)),"ln undoes e: ln(e<sup>x</sup>) = x."]],why:"ln undoes e<sup>x</sup><br>So ln(e<sup>"+x+"</sup>) = "+x,
      fig:{k:"chain",nodes:[String(x),"e"+sup(x),"?"],ops:["e to the power","ln"]}};
  },
  function(){
    var r=pick([2,3,4,5,6,7,8,9,10,12]),a=r2(69.31/r);
    return{t:"num",q:"How many years to double at "+r+"% compounded continuously? (Years = ln 2 ÷ r, and ln 2 ≈ 0.6931.)",a:a,tol:0.05,
      hints:[[r2(72/r),"That's the Rule of 72 estimate. Use 69.31 ÷ "+r+" for continuous growth."],[r2(r/0.6931),"Divide 0.6931 by the rate, not the other way round."]],why:"Doubling time = 0.6931 ÷ r<br>0.6931 ÷ "+r/100+" = "+fmt(a)+" years",
      fig:{k:"line",s:[(function(){var o=[];for(var i=0;i<=20;i++)o.push(Math.exp(r/100*a*i/10));return o})()],x:["Now","2 × doubling time"],u:"×",dp:0,lo:0,marks:[[0,10,"×2"],[0,20,"×4"]]}};
  },
  function(){
    var c=pick([[10,-10],[20,-20],[50,-50],[25,-20],[30,10],[-20,25]]),l1=r4(Math.log(1+c[0]/100)),l2=r4(Math.log(1+c[1]/100)),a=r4(l1+l2);
    return{t:"num",q:"Log returns add up. Year 1 is "+signed(c[0])+" (log return "+l1+"), year 2 is "+signed(c[1])+" (log return "+l2+"). What's the total log return?",a:a,tol:0.0005,
      hints:[[r2(c[0]+c[1]),"Add the log returns, not the percents: "+l1+" + "+l2+"."]],why:"Log returns add<br>"+l1+" + ("+l2+") = "+a+(a===0?": zero, so you're back where you started.":a<0?": negative, so you lost money overall, even though the percents "+(c[0]+c[1]===0?"cancel":"look fine")+".":": positive, so you're ahead."),
      fig:{k:"numline",lo:-0.8,hi:0.8,ticks:[-0.8,-0.4,0,0.4,0.8],m:[[0,"start"]],jumps:[[0,l1,"year 1"],[l1,a,"year 2"]]}};
  }
]},
"val-perp":{name:"Value from dividends",gens:[
  function(){
    var D=pick([1,1.5,2,2.5,3,4,5]),r=pick([4,5,6,8,10]),a=r2(D/(r/100));
    return{t:"num",q:"A share pays "+money(D)+" a year forever, never growing. You want a "+r+"% return. What's it worth?",a:a,pre:"$",
      fig:{k:"flows",v:[0,D,D,D,D,D],l:["Now","Yr 1","Yr 2","Yr 3","…","forever"],u:"$"},
      hints:[[r2(D*r/100),"Divide by the rate, don't multiply: "+D+" ÷ "+r/100+"."],[r2(D/r),"Use the rate as a decimal: "+r/100+"."]],why:"Value = dividend ÷ required return<br>"+D+" ÷ "+r/100+" = "+money(a)};
  },
  function(){
    var D=pick([2,3,4]),r=pick([5,8,10]),P=r2(D/(r/100)),k=pick([[r+2,"higher"],[r-2,"lower"]]),a=r2(D/(k[0]/100));
    return{t:"num",q:"A "+money(D)+" forever-dividend is worth "+money(P)+" at "+r+"%. What's it worth if you demand "+k[0]+"% instead?",a:a,pre:"$",
      fig:{k:"chain",nodes:[money(D)+" a year","?"],ops:["÷ "+k[0]+"%"]},
      hints:[[P,"The price changes: "+D+" ÷ "+k[0]/100+"."],[r2(P*(1+(k[0]-r)/100)),"Recompute: "+D+" ÷ "+k[0]/100+"."]],why:"Recompute at the new rate<br>"+D+" ÷ "+k[0]/100+" = "+money(a)+"<br>A "+k[1]+" required return means a "+(k[1]==="higher"?"lower":"higher")+" price"};
  },
  function(){
    return choice("What ultimately gives a share its value?","The cash it will pay its owners in the future, in today's dollars",
      [["What the last buyer paid","That's the price, which can drift far from value."],["The company's revenue this year","Revenue isn't profit, and one year isn't the whole future."],["How many shares exist","Splitting a pizza into more slices doesn't make more pizza."]],
      "Value = present value of all future cash to owners<br>Price is just what someone pays today");
  }
]},

"val-gordon":{name:"Growing dividends",gens:[
  function(){
    var D=pick([1,2,2.5,3,4]),g=pick([2,3,4,5]),r=g+pick([3,4,5,6]),D1=r2(D*(1+g/100)),a=r2(D1/((r-g)/100));
    return{t:"num",q:"A share just paid "+money(D)+". Dividends grow "+g+"% a year, and you want "+r+"%. Next year's dividend is "+money(D1)+". What's it worth? (Price = next dividend ÷ (r − g))",a:a,pre:"$",tol:0.05,
      fig:{k:"flows",v:[0,D1,r2(D1*(1+g/100)),r2(D1*Math.pow(1+g/100,2)),r2(D1*Math.pow(1+g/100,3))],l:["Now","Yr 1","Yr 2","Yr 3","…"],u:"$"},
      hints:[[r2(D1/(r/100)),"Subtract the growth rate: divide by "+r+"% − "+g+"% = "+(r-g)+"%."],[r2(D/((r-g)/100)),"Use next year's dividend, "+money(D1)+", not the one just paid."],[r2(D1/((r+g)/100)),"It's r − g, not r + g."]],
      why:"Gap: "+r+"% − "+g+"% = "+(r-g)+"% = "+(r-g)/100+"<br>"+fmt(D1)+" ÷ "+(r-g)/100+" = "+money(a)};
  },
  function(){
    var D=pick([0.5,1,1.5,2]),g=pick([2,3,4,5,6]),a=r2(D*(1+g/100));
    return{t:"num",q:"A company just paid "+money(D)+" a share and grows its dividend "+g+"% a year. What will next year's dividend be?",a:a,pre:"$",tol:0.005,
      fig:{k:"chain",nodes:[money(D),"?"],ops:["+ "+g+"%"]},
      hints:[[r2(D*g/100),"That's only the increase. Add it to "+money(D)+"."]],why:"Grow it by "+g+"%: × "+(1+g/100)+"<br>"+D+" × "+(1+g/100)+" = "+money(a)};
  },
  function(){
    var c=pick([[2,8,4,52,7,69.33],[2,8,4,52,9,41.6],[1,10,6,26.5,9,35.33],[3,9,5,78.75,10,63]]);
    return{t:"num",q:"Next year's dividend is "+money(c[0]*(1+c[2]/100))+", growing "+c[2]+"%. At "+c[1]+"%, the share is worth "+money(c[3])+". What's it worth at "+c[4]+"%?",a:c[5],pre:"$",tol:0.05,
      fig:{k:"chain",nodes:[money(r2(c[0]*(1+c[2]/100))),"?"],ops:["÷ ("+c[4]+"% − "+c[2]+"%)"]},
      hints:[[c[3],"The gap r − g changed, so the price does too."]],why:"New gap: "+c[4]+"% − "+c[2]+"% = "+(c[4]-c[2])+"%<br>"+fmt(r2(c[0]*(1+c[2]/100)))+" ÷ "+(c[4]-c[2])/100+" = "+money(c[5])+"<br>Small changes in r − g swing the price a lot"};
  }
]},

"val-return":{name:"Required and implied return",gens:[
  function(){
    var rf=pick([2,3,3.5,4]),b=pick([0.5,0.8,1,1.2,1.5,2]),e=pick([4,5,6]),a=r2(rf+b*e);
    return{t:"num",q:"Safe bonds yield "+rf+"%. Stocks are expected to beat them by "+e+" points, and this stock's beta (how much it swings with the market) is "+b+". What return should you require? (r = safe rate + beta × premium)",a:a,post:"%",tol:0.01,
      fig:{k:"split",parts:[["Safe rate",rf,"fmuted"],["Risk premium ("+b+" × "+e+")",r2(b*e),"fc2"]],u:"%",nopct:true,total:"Required return"},
      hints:[[r2(rf+e),"Scale the premium by beta: "+b+" × "+e+"."],[r2(b*(rf+e)),"Only the premium is scaled by beta. Add the safe rate on its own."]],why:"Scale the premium: "+b+" × "+e+" = "+fmt(r2(b*e))+"<br>Add the safe rate: "+rf+" + "+fmt(r2(b*e))+" = "+fmt(a)+"%"};
  },
  function(){
    var P=pick([20,25,40,50,80,100]),y=pick([2,2.5,3,4,5]),g=pick([3,4,5,6]),D1=r2(P*y/100),a=r2(y+g);
    return{t:"num",q:"A stock costs "+money(P)+", will pay "+money(D1)+" next year, and dividends grow "+g+"% a year. What return does that imply? (r = dividend yield + growth)",a:a,post:"%",tol:0.01,
      fig:{k:"split",parts:[["Dividend yield",y,"fc1"],["Growth",g,"fc2"]],u:"%",nopct:true,total:"Implied return",note:"Yield = "+money(D1)+" ÷ "+money(P)},
      hints:[[y,"Add the growth: you earn the yield plus the dividend's growth."],[g,"Add the dividend yield: "+fmt(D1)+" ÷ "+fmt(P)+"."]].filter(function(h){return h[0]!==a}),why:"Dividend yield: "+fmt(D1)+" ÷ "+fmt(P)+" = "+fmt(y)+"%<br>Add growth: "+fmt(y)+" + "+g+" = "+fmt(a)+"%"};
  },
  function(){
    return choice("Two stocks pay the same dividends. One is much riskier. Which should cost less today?","The riskier one",
      [["The safer one","Investors demand a higher return for risk, so they pay less for the same cash."],["They cost the same","Same cash, more risk, higher required return, lower price."]],
      "More risk → investors demand a higher return<br>Same cash discounted at a higher rate → lower value today");
  }
]},

"val-dcf":{name:"Discounted cash flow",gens:[
  function(){
    var F=pick([50,100,120,200]),r=pick([8,9,10,12]),g=pick([2,3]),a=r2(F*(1+g/100)/((r-g)/100));
    return{t:"num",q:"From year 5 on, free cash flow ("+money(F)+"M in year 5) grows "+g+"% a year forever. At "+r+"%, what's the terminal value at year 5, in $ millions? (Next year's cash ÷ (r − g))",a:a,pre:"$",post:"M",tol:0.5,
      fig:{k:"chain",nodes:["$"+F+"M","$"+r2(F*(1+g/100))+"M","?"],ops:["× "+(1+g/100),"÷ "+(r-g)+"%"]},
      hints:[[r2(F/((r-g)/100)),"Use year 6's cash: "+F+" × "+(1+g/100)+"."],[r2(F*(1+g/100)/(r/100)),"Divide by r − g = "+(r-g)+"%."]],why:"Next year's cash: "+F+" × "+(1+g/100)+" = $"+fmt(r2(F*(1+g/100)))+"M<br>Gap: "+r+"% − "+g+"% = "+(r-g)+"%<br>"+fmt(r2(F*(1+g/100)))+" ÷ "+(r-g)/100+" = $"+fmt(a)+"M"};
  },
  function(){
    var E=pick([800,1000,1500,2000]),D=pick([100,200,300]),C=pick([50,100]),S=pick([20,25,40,50]),a=r2((E-D+C)/S);
    return{t:"num",q:"A DCF values the whole business (enterprise value) at $"+fmt(E)+"M. It has $"+D+"M of debt, $"+C+"M of cash and "+S+"M shares. What's one share worth?",a:a,pre:"$",tol:0.01,
      fig:{k:"wf",items:[["Business",E],["Debt",-D],["Cash",C]],total:"For owners",u:"$",dp:0,ask:true},
      hints:[[r2(E/S),"Lenders get paid first: subtract the debt, add the cash."],[r2((E+D-C)/S),"Debt is owed, so subtract it; cash belongs to owners, so add it."]],why:"For owners: "+fmt(E)+" − "+D+" + "+C+" = $"+fmt(E-D+C)+"M<br>Per share: "+fmt(E-D+C)+" ÷ "+S+" = "+money(a)};
  },
  function(){
    var T=pick([60,70,75,80,85]);
    return choice("In a DCF, the terminal value is "+T+"% of the total. What does that tell you?","Most of the value rests on guesses about the far future",
      [["The forecast is very precise","The far future is the hardest part to forecast."],["The company is overvalued","It says where the value comes from, not whether the price is right."]],
      "Most of the value comes after the forecast years<br>So small changes in long-run growth or the discount rate move it a lot<br>Test a range of assumptions");
  }
]},

"val-mult":{name:"Multiples and margin of safety",gens:[
  function(){
    var e=pick([1.5,2,2.1,3,4,5]),pe=pick([10,12,15,18,20,25]),a=r2(e*pe);
    return{t:"num",q:"Similar companies trade at a P/E of "+pe+". This one earns "+money(e)+" a share. What price does that suggest?",a:a,pre:"$",tol:0.01,
      fig:{k:"chain",nodes:[money(e)+" EPS","?"],ops:["× P/E "+pe]},
      hints:[[r2(pe/e),"Price = P/E × EPS: multiply."]],why:"Price ≈ peer P/E × EPS<br>"+pe+" × "+fmt(e)+" = "+money(a)};
  },
  function(){
    var V=pick([40,50,60,80,100]),m=pick([10,20,25,30,40]),P=r2(V*(1-m/100));
    return{t:"num",q:"You estimate a share is worth "+money(V)+". It trades at "+money(P)+". What's your margin of safety (discount ÷ your estimate)?",a:m,post:"%",tol:0.01,
      fig:{k:"bars",items:[["Your estimate",V],["Price",P,"fc2"]],u:"$",lw:100},
      hints:[[r2((V-P)/P*100),"Divide by your estimate, "+money(V)+", not by the price."],[r2(V-P),"That's the gap in dollars. As a percent of "+money(V)+"?"]],why:"Gap: "+fmt(V)+" − "+fmt(P)+" = "+money(r2(V-P))+"<br>÷ your estimate: "+fmt(r2(V-P))+" ÷ "+fmt(V)+" = "+m/100+" = "+m+"%"};
  },
  function(){
    return choice("Why do value investors want a margin of safety?","Because their estimate of value could be wrong",
      [["Because prices always rise eventually","They don't, and that's not the point."],["To pay less tax","A margin of safety is about estimation error, not tax."]],
      "Every valuation rests on guesses<br>Buying well below your estimate leaves room for being wrong");
  }
]},
"bayes-cond":{name:"Conditional probability",gens:[
  function(){
    var N,k,A,d,B;do{N=pick([200,400,500,1000]);k=pick([10,20,25,40]);A=N*k/100;d=pick([5,10,20,25]);B=A*d/100}while(B%1);var a=d;
    return{t:"num",q:"Of "+fmt(N)+" loans, "+fmt(A)+" went to new businesses, and "+fmt(B)+" of those defaulted. Given a loan went to a new business, what's the chance it defaulted?",a:a,post:"%",tol:0.01,
      fig:{k:"table",title:"Loans",rows:[["All loans",N],["To new businesses",A,"sub"],["… and defaulted",B,"sub hl"]],u:""},
      hints:[[r2(B/N*100),"Given means you only look at the "+fmt(A)+" new-business loans. Divide by "+fmt(A)+"."],[r2(A/N*100),"That's the share that went to new businesses."]],why:"Zoom in on the "+fmt(A)+" new-business loans<br>"+fmt(B)+" of them defaulted<br>"+fmt(B)+" ÷ "+fmt(A)+" = "+a+"%"};
  },
  function(){
    var c=pick([[30,12],[40,8],[25,10],[50,15],[20,6]]);
    return{t:"num",q:"In a group of 100 people, "+c[0]+" invest in stocks, and "+c[1]+" of those also own bonds. Pick one of the stock investors at random. What's the chance they own bonds?",a:r2(c[1]/c[0]*100),post:"%",tol:0.01,
      fig:{k:"grid",n:c[1],n2:c[0]-c[1],cap:c[0]+" stock investors: "+c[1]+" also own bonds"},
      hints:[[c[1],"That's out of all 100. Only count the "+c[0]+" stock investors."]],why:"Zoom in on the "+c[0]+" stock investors<br>"+c[1]+" of them own bonds<br>"+c[1]+" ÷ "+c[0]+" = "+fmt(r2(c[1]/c[0]*100))+"%"};
  },
  function(){
    return choice("Most lottery winners bought a ticket. Does that mean most ticket buyers win?","No: P(ticket | winner) is not P(winner | ticket)",
      [["Yes: the two are the same","Flipping the condition changes the answer completely."],["Only for big lotteries","It never holds: nearly everyone who wins bought a ticket, but almost nobody who buys one wins."]],
      "P(ticket | winner) is nearly 100%<br>P(winner | ticket) is tiny<br>Flipping the condition changes the answer completely");
  }
]},

"bayes-test":{name:"False positives",gens:[
  function(){
    var N=10000,b=pick([1,2,5,10]),s=pick([80,90,100]),f=pick([1,2,5,10]),sick=N*b/100,tp=sick*s/100,fp=(N-sick)*f/100,a=r2(tp/(tp+fp)*100);
    return{t:"num",q:"A fraud check flags "+s+"% of fraudulent transactions, and wrongly flags "+f+"% of honest ones. "+b+"% of transactions are fraud. A transaction is flagged. What's the chance it's really fraud?",a:a,post:"%",tol:0.05,
      fig:{k:"tree2",root:"10,000 transactions",b:[[fmt(sick)+" fraud",[[fmt(tp)+" flagged","","fbox hl"],[fmt(sick-tp)+" missed"]]],[fmt(N-sick)+" honest",[["? flagged","","fbox"],["the rest"]]]]},
      hints:[[s,"That's the chance of a flag given fraud. Flip it: flagged frauds ÷ all flags."],[r2(tp/N*100),"Divide by all flagged transactions, not all 10,000."],[r2(100-f),"That's the chance an honest one passes."]].filter(function(h){return Math.abs(h[0]-a)>0.05}),
      why:"Fraud: "+fmt(sick)+" × "+s/100+" = "+fmt(tp)+" flagged<br>Honest: "+fmt(N-sick)+" × "+f/100+" = "+fmt(fp)+" flagged<br>All flags: "+fmt(tp)+" + "+fmt(fp)+" = "+fmt(tp+fp)+"<br>"+fmt(tp)+" ÷ "+fmt(tp+fp)+" = "+fmt(a)+"%"};
  },
  function(){
    var N=pick([1000,10000]),b=pick([1,2,5]),f=pick([2,5,10]),sick=N*b/100,a=(N-sick)*f/100;
    return{t:"num",q:"Out of "+fmt(N)+" people, "+b+"% have a condition. A test wrongly flags "+f+"% of healthy people. How many healthy people test positive?",a:a,
      fig:{k:"tree2",root:fmt(N)+" people",b:[[fmt(sick)+" have it",[["…"]]],[fmt(N-sick)+" healthy",[["? positive","","fbox hl"],["the rest"]]]]},
      hints:[[N*f/100,"Only the "+fmt(N-sick)+" healthy people can be false positives."],[sick*f/100,"Use the healthy group, "+fmt(N-sick)+"."]],why:"Healthy: "+fmt(N)+" − "+fmt(sick)+" = "+fmt(N-sick)+"<br>Wrongly flagged: "+fmt(N-sick)+" × "+f/100+" = "+fmt(a)};
  },
  function(){
    return choice("A test is 99% accurate, but the thing it detects is very rare. A positive result most likely means:","Probably still a false alarm: the rare base rate swamps the accuracy",
      [["99% chance it's real","99% is the chance of a positive given it's real, not the other way round."],["Exactly 50%","It depends on how rare the condition is."]],
      "99% is P(positive | real), not P(real | positive)<br>When the base rate is tiny, the many healthy cases produce more false alarms than there are real cases");
  }
]},

"bayes-rule":{name:"Bayes' rule",gens:[
  function(){
    var c=pick([[20,80,30],[10,90,20],[30,60,20],[5,80,10],[50,70,30],[25,80,40]]),p=c[0]/100,e=c[1]/100,n=c[2]/100,a=r2(p*e/(p*e+(1-p)*n)*100);
    return{t:"num",q:c[0]+"% of startups succeed. "+c[1]+"% of successful ones had an experienced founder; "+c[2]+"% of failed ones did too. A startup has an experienced founder. What's its chance of success?",a:a,post:"%",tol:0.05,
      fig:{k:"tree",root:"Startup",b:[[c[0]+"% succeed",c[1]+"% experienced"],[(100-c[0])+"% fail",c[2]+"% experienced"]]},
      hints:[[c[1],"That's P(experienced | success). Flip it with Bayes."],[c[0],"That's the prior. The founder evidence should update it."],[r2(p*e*100),"That's P(success and experienced). Divide by everyone experienced: "+r2(p*e*100)+" + "+r2((1-p)*n*100)+"."]].filter(function(h){return Math.abs(h[0]-a)>0.05}),
      why:"Through success: "+p+" × "+e+" = "+r2(p*e)+"<br>Through failure: "+r2(1-p)+" × "+n+" = "+r2((1-p)*n)+"<br>"+r2(p*e)+" ÷ ("+r2(p*e)+" + "+r2((1-p)*n)+") = "+fmt(a)+"%"};
  },
  function(){
    var pe=pick([0.06,0.08,0.1,0.12,0.2]),ph=pick([0.02,0.03,0.04,0.05]),eh=pick([0.6,0.8,0.9]);if(ph*eh>pe)pe=r2(ph*eh*2);var a=r2(eh*ph/pe*100);
    return{t:"num",q:"P(E | H) = "+eh+", P(H) = "+ph+" and P(E) = "+pe+". What's P(H | E), as a percent? (Bayes: P(E | H) × P(H) ÷ P(E))",a:a,post:"%",tol:0.05,
      fig:{k:"chain",nodes:[String(eh),r4(eh*ph)+"","?"],ops:["× "+ph,"÷ "+pe]},
      hints:[[r2(eh*100),"That's P(E | H). Multiply by P(H), then divide by P(E)."],[r2(eh*pe/ph*100),"Multiply by P(H) and divide by P(E), not the other way round."]].filter(function(h){return Math.abs(h[0]-a)>0.05}),
      why:eh+" × "+ph+" = "+r4(eh*ph)+"<br>"+r4(eh*ph)+" ÷ "+pe+" = "+fmt(a)+"%"};
  },
  function(){
    var c=pick([["evidence is likely whether or not it's true","It barely changes"],["evidence is much more likely if it's true","It goes up a lot"]]);
    return choice("You see evidence where the "+c[0]+". What happens to your belief?",c[1],
      [[c[1]==="It barely changes"?"It goes up a lot":"It barely changes","What matters is how much more likely the evidence is if the idea is true than if it isn't."],["It always becomes certain","One piece of evidence rarely makes anything certain."]],
      "What matters is the likelihood ratio: how much more likely the evidence is if the idea is true<br>Ratio near 1: barely moves you. Large ratio: moves you a lot");
  }
]},

"bayes-odds":{name:"Odds and updating",gens:[
  function(){
    var c=pick([[20,"1:4",0.25],[25,"1:3",0.33],[50,"1:1",1],[10,"1:9",0.11],[75,"3:1",3],[80,"4:1",4]]);
    return choice("A "+c[0]+"% chance is what odds (for : against)?",c[1],[[c[1]==="1:4"?"1:5":"1:4","Odds compare for to against, not for to total."],[c[0]+":100","Odds compare the two sides: "+c[0]+" for, "+(100-c[0])+" against."],c[0]<50?["1:"+Math.round(100/c[0]),"That's 1 in "+Math.round(100/c[0])+" as a fraction of the total. Odds compare for to against."]:["1:"+Math.round(c[0]/(100-c[0])),"Put the bigger side first: "+c[0]+" for, "+(100-c[0])+" against."]],
      c[0]+" for, "+(100-c[0])+" against<br>"+c[0]+":"+(100-c[0])+" = "+c[1]);
  },
  function(){
    var k=pick([2,3,4,9]),m=pick([2,3,4,6]),a=r2(m/(m+k)*100);
    return{t:"num",q:"Your prior odds are 1:"+k+". New evidence is "+m+" times as likely if the idea is true. What's your updated probability? (Posterior odds = prior odds × "+m+")",a:a,post:"%",tol:0.05,
      fig:{k:"chain",nodes:["1:"+k,m+":"+k,"?"],ops:["× "+m,"to a %"]},
      hints:[[r2(m/k*100),"Odds of "+m+":"+k+" mean "+m+" out of "+(m+k)+", not "+m+" ÷ "+k+"."],[r2(100/(1+k)),"That's the prior. Multiply the odds by "+m+" first."]].filter(function(h){return Math.abs(h[0]-a)>0.05}),
      why:"New odds: 1:"+k+" × "+m+" = "+m+":"+k+"<br>Probability: "+m+" ÷ ("+m+" + "+k+") = "+m+" ÷ "+(m+k)+"<br>= "+fmt(a)+"%"};
  },
  function(){
    var m=pick([2,3]),n=pick([2,3]),a=Math.pow(m,n);
    return{t:"num",q:"You see "+n+" independent clues, each "+m+" times more likely if your idea is true. By what factor do your odds grow in total?",a:a,
      fig:{k:"chain",nodes:(function(){var o=["prior"];for(var i=0;i<n;i++)o.push(i===n-1?"?":"…");return o})(),ops:(function(){var o=[];for(var i=0;i<n;i++)o.push("× "+m);return o})()},
      hints:[[m*n,"Each clue multiplies the odds: "+m+(n===2?" × "+m:" × "+m+" × "+m)+"."]],why:"Each clue multiplies the odds by "+m+"<br>"+n+" clues: "+m+"<sup>"+n+"</sup> = "+a};
  }
]},

"bayes-money":{name:"Bayes with money",gens:[
  function(){
    var c=pick([[10,0.343,"70%",3],[20,0.343,"70%",3],[10,0.49,"70%",2],[5,0.512,"80%",3],[20,0.36,"60%",2]]),p=c[0]/100,luck=Math.pow(0.5,c[3]),a=r2(p*c[1]/(p*c[1]+(1-p)*luck)*100);
    return{t:"num",q:c[0]+"% of fund managers are skilled. A skilled one beats the market "+c[2]+" of years; the rest, 50% by luck. A manager beat it "+c[3]+" years running (chance "+c[1]+" if skilled, "+luck+" if lucky). What's the chance they're skilled?",a:a,post:"%",tol:0.1,
      fig:{k:"tree",root:"Manager",b:[[c[0]+"% skilled","streak: "+c[1]],[(100-c[0])+"% lucky","streak: "+luck]]},
      hints:[[r2(c[1]*100),"That's P(streak | skilled). Weigh in how rare skilled managers are."],[c[0],"That's the prior. The streak should raise it."]],
      why:"Skilled: "+p+" × "+c[1]+" = "+r4(p*c[1])+"<br>Lucky: "+r2(1-p)+" × "+luck+" = "+r4((1-p)*luck)+"<br>"+r4(p*c[1])+" ÷ ("+r4(p*c[1])+" + "+r4((1-p)*luck)+") = "+fmt(a)+"%<br>Better than "+c[0]+"%, but far from proof"};
  },
  function(){
    var b=pick([1,2,5]),s=pick([60,70,80]),f=pick([10,20,30]),N=1000,w=N*b/100,tp=w*s/100,fp=(N-w)*f/100,a=r2(tp/(tp+fp)*100);
    return{t:"num",q:"Of 1,000 startups, "+b+"% become big winners. Your screen picks "+s+"% of the winners, but also "+f+"% of the others. What share of the startups it picks become big winners?",a:a,post:"%",tol:0.05,
      fig:{k:"tree2",root:"1,000 startups",b:[[fmt(w)+" winners",[[fmt(tp)+" picked","","fbox hl"],["missed"]]],[fmt(N-w)+" others",[["? picked"],["passed over"]]]]},
      hints:[[s,"That's the chance a winner gets picked. Divide picked winners by everything picked."],[b,"The screen should raise the "+b+"% base rate a bit."]].filter(function(h){return Math.abs(h[0]-a)>0.05}),
      why:"Winners picked: "+fmt(w)+" × "+s/100+" = "+fmt(tp)+"<br>Others picked: "+fmt(N-w)+" × "+f/100+" = "+fmt(fp)+"<br>"+fmt(tp)+" ÷ ("+fmt(tp)+" + "+fmt(fp)+") = "+fmt(a)+"%"};
  },
  function(){
    return choice("A newsletter's last 5 stock tips all went up. What should you ask first?","How many tips and newsletters failed that you never heard about",
      [["How to subscribe","Survivors look skilled by chance. Check the base rate first."],["Which stock to buy next","Five hits is weak evidence if thousands of newsletters are making picks."]],
      "If many newsletters guess, some will have 5 hits by luck alone<br>You only hear about the survivors<br>Check the base rate first");
  }
]},

"mc-est":{name:"Estimating by simulation",gens:[
  function(){
    var N=pick([500,1000,2000,4000,5000]),p=pick([3,6,8,12,15,17,22,35,41]),k=Math.round(N*(p+pick([-0.4,-0.2,0.2,0.4]))/100),a=r2(k/N*100);
    return{t:"num",q:"You simulate a trading strategy "+fmt(N)+" times. It loses money in "+fmt(k)+" of the runs. Estimate the chance it loses money.",a:a,post:"%",tol:0.01,
      fig:{k:"bars",items:[["Lost money",k,"fbad"],["Made money",N-k]],u:""},
      hints:[[r2(k/N),"That's the decimal. Multiply by 100 for a percent."],[r2((N-k)/N*100),"That's the chance it makes money."]],why:"Estimate = losing runs ÷ all runs<br>"+fmt(k)+" ÷ "+fmt(N)+" = "+r4(k/N)+"<br>× 100 = "+fmt(a)+"%"};
  },
  function(){
    var N=pick([1000,2000,5000]),per=pick([-0.35,-0.24,-0.12,0.08,0.15,0.3]),T=r2(per*N),a=per;
    return{t:"num",q:"You simulate "+fmt(N)+" plays of a bet. The winnings add up to "+money(T)+" in total. What's the estimated average result per play?",a:a,pre:"$",tol:0.005,
      hints:[[T,"That's the total. Divide by the "+fmt(N)+" plays."],[-a,"Watch the sign: the total is "+(T<0?"a loss":"a gain")+"."]],why:"Average = total ÷ plays<br>"+money(T)+" ÷ "+fmt(N)+" = "+money(a)+" a play<br>That estimates the expected value (Unit 7)"};
  },
  function(){
    var c=pick([[12,25,3],[20,30,6],[15,40,6],[8,50,4],[25,20,5],[10,30,3]]);
    return{t:"num",q:"A simulation says a portfolio has a "+c[0]+"% chance of losing money in any one year. Over "+c[1]+" years, about how many losing years should you expect?",a:c[2],
      hints:[[c[0],"That's the chance per year. Multiply by "+c[1]+" years."]],why:"Expected count = chance × years<br>"+c[0]/100+" × "+c[1]+" = "+c[2]+" years<br>Losing years are normal"};
  },
  function(){
    return choice("Which question most needs a Monte Carlo simulation instead of a formula?","Will my savings last 30 years with random returns and yearly spending?",
      [["What's 5% interest on $1,000 for a year?","One multiplication answers that: $50."],["What's the chance a fair coin lands heads?","That's exactly 50%: no need to simulate."]],
      "The other two have quick exact answers<br>Simulation shines when many random steps pile up and the exact maths gets messy");
  }
]},

"mc-rand":{name:"Random numbers in code",gens:[
  function(){
    var p=pick([0.03,0.05,0.15,0.25,0.35,0.6,0.7,0.85]),a=r2(p*100);
    return{t:"num",q:"In a simulation, <b>Math.random() &lt; "+p+"</b> decides whether an event happens. What percent of runs will it happen in, on average?",a:a,post:"%",
      hints:[[r2(100-a),"Being <b>below</b> "+p+" covers "+a+"% of the range from 0 to 1."],[p,"That's the decimal. × 100."]],why:"Math.random() is spread evenly from 0 to 1<br>The slice below "+p+" is "+p+" wide<br>So it happens in "+a+"% of runs"};
  },
  function(){
    var c=pick([[-10,30],[-20,40],[-30,50],[0,20],[-15,25]]),r=pick([0.1,0.25,0.4,0.5,0.75,0.9]),a=r2(c[0]+(c[1]-c[0])*r);
    return{t:"num",q:"This line picks a random return from "+c[0]+"% to "+c[1]+"%: <b>ret = "+c[0]+" + "+(c[1]-c[0])+" * r</b>. What return do you get when r = "+r+"?",a:a,post:"%",
      fig:{k:"numline",lo:c[0],hi:c[1],m:[[c[0],"r = 0"],[c[1],"r = 1"]],u:"%"},
      hints:[[r2((c[1]-c[0])*r),"Start from "+c[0]+", then add "+(c[1]-c[0])+" × "+r+"."],[r2(c[0]*r+c[1]),"Multiply the width, "+(c[1]-c[0])+", by r, then add the start."]].filter(function(h){return Math.abs(h[0]-a)>0.01}),
      why:(c[1]-c[0])+" × "+r+" = "+fmt(r2((c[1]-c[0])*r))+"<br>"+c[0]+" + "+fmt(r2((c[1]-c[0])*r))+" = "+fmt(a)+"%"};
  },
  function(){
    var n=pick([4,6,10,12,20,100]),ask=pick(["most","count"]),a=n;
    return{t:"num",q:"<b>Math.floor(Math.random() * "+n+") + 1</b> picks a random whole number. "+(ask==="most"?"What's the largest number it can give?":"How many different numbers can it give?"),a:a,
      hints:[[n-1,"Math.random() * "+n+" goes up to just under "+n+". Floor gives up to "+(n-1)+", then + 1."],[n+1,"Math.random() never reaches 1, so the floor never reaches "+n+" before the + 1."]],
      why:"Math.random() * "+n+" runs from 0 to just under "+n+"<br>Floor gives 0 to "+(n-1)+"<br>+ 1 makes it 1 to "+n+": "+n+" numbers, largest "+n};
  },
  function(){
    var c=pick([[0.2,0.5],[0.1,0.4],[0.25,0.75],[0.6,0.9],[0.05,0.15]]),a=r2((c[1]-c[0])*100);
    return{t:"num",q:"What's the chance that Math.random() lands from "+c[0]+" up to "+c[1]+"?",a:a,post:"%",
      fig:{k:"numline",lo:0,hi:1,m:[[c[0],String(c[0]),"c2"],[c[1],String(c[1]),"c2"]]},
      hints:[[r2(c[1]*100),"Subtract the part below "+c[0]+"."]],why:"Chance = width of the slice<br>"+c[1]+" − "+c[0]+" = "+r2(c[1]-c[0])+"<br>= "+fmt(a)+"%"};
  },
  function(){
    return choice("Why run a simulation thousands of times instead of once?","One run is one random story; many runs show the whole spread of what can happen",
      [["Once is enough if the code is right","Even perfect code gives a different random result each run."],["To make the answer exactly right","More runs make it more precise, never exact."]],
      "Each run is one random story<br>The answer comes from the pattern across many: the average, and how far the good and bad cases go");
  }
]},

"mc-err":{name:"How accurate is a simulation?",gens:[
  function(){
    var c=pick([[0.5,100,5],[0.5,400,2.5],[0.5,2500,1],[0.2,400,2],[0.2,100,4],[0.1,900,1],[0.1,100,3],[0.4,600,2],[0.9,100,3],[0.3,2100,1]]),p=c[0],n=c[1],a=c[2];
    return{t:"num",q:"A simulation of "+fmt(n)+" runs estimates a "+r2(p*100)+"% chance. Its standard error is √(p × (1 − p) ÷ n). How many percentage points is that?",a:a,tol:0.02,
      hints:[[r2(a/100),"That's the decimal. × 100 for percentage points."],[r2(p*(1-p)/n*100),"Take the square root."],[r2(Math.sqrt(p/n)*100),"Use p × (1 − p) on top: "+p+" × "+r2(1-p)+"."]].filter(function(h){return Math.abs(h[0]-a)>0.02}),
      why:"p × (1 − p) = "+p+" × "+r2(1-p)+" = "+r4(p*(1-p))+"<br>÷ n: "+r4(p*(1-p))+" ÷ "+fmt(n)+"<br>Square root: "+r4(a/100)+" = "+fmt(a)+" points"};
  },
  function(){
    var est=pick([12,18,25,40,63]),se=pick([0.5,1,1.5,2]),lohi=pick(["top","bottom"]),a=r2(lohi==="top"?est+2*se:est-2*se);
    return{t:"num",q:"A simulation estimates a "+est+"% chance, with a standard error of "+se+" points. Give the "+lohi+" of the range it's about 95% sure the true chance is in.",a:a,post:"%",
      fig:{k:"numline",lo:est-5,hi:est+5,m:[[est,est+"%"]],u:"%"},
      hints:[[r2(lohi==="top"?est+se:est-se),"That's one standard error. About 95% needs two."]],why:"95% range: 2 standard errors each way<br>2 × "+se+" = "+fmt(2*se)+" points<br>"+est+" "+(lohi==="top"?"+":"−")+" "+fmt(2*se)+" = "+fmt(a)+"%"};
  },
  function(){
    var n=pick([500,1000,2000,2500]),k=pick([2,3,4,5,10]),a=n*k*k;
    return{t:"num",q:"Your "+fmt(n)+"-run simulation has some error. How many runs do you need to make that error "+k+" times smaller?",a:a,
      fig:{k:"chain",nodes:[fmt(n)+" runs","?"],ops:["error ÷ "+k]},
      hints:[[n*k,"Error shrinks with the <b>square root</b> of the runs. "+k+" times smaller needs "+k+"² = "+(k*k)+" times as many runs."]],why:"Error goes with 1 ÷ √n, so "+k+" times smaller needs "+k+"² = "+(k*k)+" times the runs<br>"+fmt(n)+" × "+(k*k)+" = "+fmt(a)+" runs"};
  },
  function(){
    return choice("You double the number of runs. What happens to the error?","It shrinks by about 30% (to 1 ÷ √2 ≈ 71% of what it was)",
      [["It halves","Halving the error takes 4 times the runs."],["Nothing changes","More runs always tighten the estimate, just slowly."]],
      "Error goes with 1 ÷ √n<br>Doubling n divides it by √2 ≈ 1.41<br>1 ÷ 1.41 ≈ 0.71: about 30% smaller");
  }
]},

"mc-inv":{name:"Simulating an investment",gens:[
  function(){
    var R=[20,-10,5,15,-20,10,-5,30,-15,25],a,r=shuffle(R).slice(0,3),f=1;r.forEach(function(x){f*=1+x/100});a=r2(10000*f);
    var add=r2(10000*(1+(r[0]+r[1]+r[2])/100));
    return{t:"num",q:"One simulated path for $10,000 draws these yearly returns: "+r.map(signed).join(", ")+". What's it worth after 3 years?",a:a,pre:"$",tol:0.5,
      fig:{k:"chain",nodes:["$10,000","…","…","?"],ops:r.map(signed)},
      hints:Math.abs(add-a)>0.5?[[add,"Returns compound: multiply by 1 + each return, one year at a time. Don't add them up."]]:[],
      why:(function(){var v=10000,o=[];r.forEach(function(x,i){var nv=r2(v*(1+x/100));o.push("Year "+(i+1)+": "+fmt(v)+" × "+r2(1+x/100)+" = "+money(nv));v=nv});return o.join("<br>")})()};
  },
  function(){
    var X=pick([10000,20000,50000]),r=pick([10,20,25,30,50]),a=r2(X*(1-r*r/10000));
    return{t:"num",q:"A path gains "+r+"% one year and loses "+r+"% the next. It started at "+money(X)+". What's it worth now?",a:a,pre:"$",
      fig:{k:"chain",nodes:[money(X),"…","?"],ops:["+"+r+"%","−"+r+"%"]},
      hints:[[X,"The "+r+"% loss is taken from a bigger amount than the gain was. You end down."]],why:"Up: "+fmt(X)+" × "+r2(1+r/100)+" = "+money(r2(X*(1+r/100)))+"<br>Down: "+fmt(r2(X*(1+r/100)))+" × "+r2(1-r/100)+" = "+money(a)+"<br>Ups and downs cost you: volatility drag"};
  },
  function(){
    var N=pick([500,1000,2000,5000,10000]),p=pick([5,10,25]),a=N*p/100;
    return{t:"num",q:"You sort "+fmt(N)+" simulated results from worst to best. Which position marks the "+p+"th percentile (the result only "+p+"% of paths do worse than)?",a:a,
      fig:{k:"numline",lo:0,hi:N,m:[[0,"worst"],[N,"best"]]},
      hints:[[N/2,"That's the median. You want "+p+"% of the way up."],[N-a,"Count up from the worst end."]],why:p+"% of "+fmt(N)+" = "+fmt(a)+"<br>Count "+fmt(a)+" up from the worst end<br>1 path in "+(100/p)+" does worse"};
  },
  function(){
    var v=shuffle(pick([[42,88,95,104,131,176,390],[61,75,99,112,140,168,512],[38,70,83,97,120,205,460],[55,90,96,118,150,190,335]])),s=v.slice().sort(function(a,b){return a-b}),a=s[3],mean=r2(v.reduce(function(x,y){return x+y},0)/7);
    return{t:"num",q:"Seven simulated 20-year results, in $1,000s. What's the median?",a:a,
      fig:{k:"tiles",items:v.map(String)},
      hints:[[mean,"That's the mean. The median is the middle one once sorted."],[v[3],"Sort them first, then take the 4th."]].filter(function(h){return Math.abs(h[0]-a)>0.01}),
      why:"Sorted: "+s.join(", ")+"<br>The middle (4th) one is "+a+"<br>One lucky path pulls the mean up to "+fmt(mean,1)+", so the median is the better 'typical' result"};
  },
  function(){
    return choice("Two portfolios average the same yearly return, but one swings up and down much more. In a simulation, the wilder one has:","A lower median result and a wider spread",
      [["The same median result","Volatility drag: a loss needs a bigger gain to recover, so the typical path ends lower."],["A higher median result","Some paths do better, but the typical one does worse."]],
      "Same average, more swings<br>A loss needs a bigger gain to recover, so the typical path ends lower<br>The best paths get better, the middle and worst get worse");
  }
]},

"mc-ret":{name:"Will the money last?",gens:[
  function(){
    var N=pick([500,1000,2000,10000]),f=pick([4,7,10,13,18,26]),k=N*f/100,a=100-f;
    return{t:"num",q:"You simulate "+fmt(N)+" retirements. In "+fmt(k)+" of them the money runs out before 30 years. What's the success rate?",a:a,post:"%",
      fig:{k:"bars",items:[["Lasted",N-k,"fgood"],["Ran out",k,"fbad"]],u:""},
      hints:[[f,"That's the failure rate. Success is the rest."]],why:"Lasted: "+fmt(N)+" − "+fmt(k)+" = "+fmt(N-k)+"<br>"+fmt(N-k)+" ÷ "+fmt(N)+" = "+a+"%"};
  },
  function(){
    var S=pick([100000,200000,500000]),r=pick([10,20,30]),w=S*pick([5,10])/100,R=r/100,bad=r2((S*(1-R)-w)*(1+R)-w),good=r2((S*(1+R)-w)*(1-R)-w),ask=pick(["bad","good"]),a=ask==="bad"?bad:good;
    return{t:"num",q:"You have "+money(S)+" and withdraw "+money(w)+" at the end of each year. The returns are "+(ask==="bad"?"−"+r+"% then +"+r+"%":"+"+r+"% then −"+r+"%")+". What's left after 2 years?",a:a,pre:"$",
      fig:{k:"chain",nodes:[money(S),"…","?"],ops:[(ask==="bad"?"−":"+")+r+"%, −"+fmt(w/1000)+"k",(ask==="bad"?"+":"−")+r+"%, −"+fmt(w/1000)+"k"]},
      hints:[[ask==="bad"?good:bad,"That's the other order. Apply the "+(ask==="bad"?"loss":"gain")+" first."],[r2(S*(1-R*R)-2*w),"Withdraw after each year's return, so the second year grows a smaller amount."]].filter(function(h){return Math.abs(h[0]-a)>0.01}),
      why:"Year 1: "+fmt(S)+" × "+r2(ask==="bad"?1-R:1+R)+" − "+fmt(w)+" = "+money(r2(S*(ask==="bad"?1-R:1+R)-w))+"<br>Year 2: "+fmt(r2(S*(ask==="bad"?1-R:1+R)-w))+" × "+r2(ask==="bad"?1+R:1-R)+" − "+fmt(w)+" = "+money(a)};
  },
  function(){
    var S=pick([100000,200000,500000]),r=pick([10,20,30]),w=S*pick([5,10])/100,a=r2(2*w*r/100);
    return{t:"num",q:"You have "+money(S)+" and withdraw "+money(w)+" at the end of each year. Over two years you get one +"+r+"% year and one −"+r+"% year. How much more is left if the good year comes first?",a:a,pre:"$",
      hints:[[0,"With withdrawals, the order matters. Work out both orders and subtract."]],
      why:"Good first: "+money(r2((S*(1+r/100)-w)*(1-r/100)-w))+" left<br>Bad first: "+money(r2((S*(1-r/100)-w)*(1+r/100)-w))+" left<br>Difference: "+money(a)+"<br>Losses early, while you withdraw, hurt most"};
  },
  function(){
    var c=pick([[1000000,40000],[800000,40000],[1200000,60000],[500000,25000],[750000,45000],[1000000,35000]]),a=r2(c[1]/c[0]*100);
    return{t:"num",q:"You retire with "+money(c[0])+" and plan to spend "+money(c[1])+" a year from it. What's your withdrawal rate?",a:a,post:"%",
      hints:[[r2(c[0]/c[1]),"Flip it: spending ÷ savings."]],why:"Withdrawal rate = spending ÷ savings<br>"+fmt(c[1])+" ÷ "+fmt(c[0])+" = "+r4(c[1]/c[0])+" = "+fmt(a)+"%<br>Simulations show success falling fast above about 4–5% (Unit 15)"};
  },
  function(){
    var c=pick([[90,"1 in 10"],[80,"1 in 5"],[95,"1 in 20"],[75,"1 in 4"]]);
    return choice("A retirement plan shows "+(c[0]===80?"an ":"a ")+c[0]+"% success rate. What does that mean?","In about "+c[1]+" simulated futures, the money ran out",
      [["You'll end with "+c[0]+"% of your savings","It counts futures where money lasted, not how much is left."],["Returns will be "+c[0]+"% of average","It's the share of simulated futures that never ran out."]],
      "Success rate = paths that lasted ÷ all paths<br>"+c[0]+"% lasted, so about "+c[1]+" ran out<br>It's only as good as the assumptions");
  }
]},

"bigo-count":{name:"Counting steps",gens:[
  function(){
    var N=pick([50,100,250,1000,600]),v=pick([0,1,2]),src,a;
    if(v===0){src="for (let i = 0; i < "+N+"; i++) {\n  total += prices[i];\n}";a=N}
    else if(v===1){src="for (let i = 1; i <= "+N+"; i++) {\n  total += prices[i - 1];\n}";a=N}
    else{src="for (let i = 0; i < "+N+"; i += 2) {\n  total += prices[i];\n}";a=N/2}
    return{t:"num",q:"How many times does <b>total += …</b> run?",src:src,a:a,
      hints:v===2?[[N,"i goes up by 2 each time, so it skips every other number."]]:[[N-1,"Count carefully: "+(v===0?"0 up to "+(N-1):"1 up to "+N)+" is "+N+" values."],[N+1,"Count carefully: "+(v===0?"0 up to "+(N-1):"1 up to "+N)+" is "+N+" values."]],
      why:v===2?"i goes up by 2: i = 0, 2, 4, … , "+(N-2)+"<br>That's every other value: "+N+" ÷ 2 = "+a+" times":"It runs once per value of i<br>"+(v===0?"i = 0, 1, … , "+(N-1):"i = 1, 2, … , "+N)+"<br>That's "+N+" values: "+N+" times"};
  },
  function(){
    var A=pick([5,10,20,50,100]),B=pick([4,10,30,100,1000]),a=A*B;
    return{t:"num",q:"How many times does <b>count++</b> run?",src:"for (let i = 0; i < "+A+"; i++) {\n  for (let j = 0; j < "+B+"; j++) {\n    count++;\n  }\n}",a:a,
      hints:[[A+B,"The inner loop runs all "+B+" times for <b>each</b> of the "+A+" outer passes: multiply."]],why:"Nested loops multiply<br>The inner "+fmt(B)+" runs happen for each of the "+A+" outer passes<br>"+A+" × "+fmt(B)+" = "+fmt(a)};
  },
  function(){
    var n=pick([5,6,8,10,12,20,100]),a=n*(n-1)/2;
    return{t:"num",q:"The inner loop only goes up to i. How many times does <b>count++</b> run?",src:"for (let i = 0; i < "+n+"; i++) {\n  for (let j = 0; j < i; j++) {\n    count++;\n  }\n}",a:a,
      fig:n<=12?{k:"tiles",items:(function(){var o=[];for(var i=0;i<Math.min(n,7);i++)o.push(String(i));if(n>7)o.push("…");return o})(),cap:"count++ runs 0, 1, 2, … times as i grows"}:null,
      hints:[[n*n,"j stops at i, so it's less than the full "+n+" × "+n+"."],[n*n/2,"Close: the sum is 0 + 1 + … + "+(n-1)+" = "+n+" × "+(n-1)+" ÷ 2."],[n*(n+1)/2,"i only goes up to "+(n-1)+", so add 0 + 1 + … + "+(n-1)+"."]],
      why:"Sum: 0 + 1 + 2 + … + "+(n-1)+"<br>n(n − 1) ÷ 2 = "+n+" × "+(n-1)+" ÷ 2 = "+fmt(a)+"<br>About half of n², still O(n²)"};
  },
  function(){
    var k=pick([4,5,6,8,10,12]),N=Math.pow(2,k);
    return{t:"num",q:"i doubles each time. How many times does the loop body run?",src:"for (let i = 1; i < "+N+"; i *= 2) {\n  steps++;\n}",a:k,
      fig:{k:"tiles",items:["1","2","4","8","…"],ops:["× 2","× 2","× 2","× 2"]},
      hints:[[N,"i doubles, so it reaches "+fmt(N)+" quickly. List the values: 1, 2, 4, 8, …"],[N/2,"i doubles each time; it doesn't count up by 1."],[k+1,"i must stay below "+fmt(N)+", so "+fmt(N)+" itself doesn't run."]],
      why:"i = 1, 2, 4, … , "+fmt(N/2)+" ("+fmt(N)+" itself isn't below "+fmt(N)+")<br>2"+sup(k)+" = "+fmt(N)+", so that's "+k+" values<br>log₂ "+fmt(N)+" = "+k};
  },
  function(){
    var A=pick([100,500,1000]),B=pick([100,200,1000]),a=A+B;
    return{t:"num",q:"Two loops, one after the other. How many times does <b>work()</b> run in total?",src:"for (let i = 0; i < "+A+"; i++) work();\nfor (let j = 0; j < "+B+"; j++) work();",a:a,
      hints:[[A*B,"These loops aren't nested. One runs, then the other: add."]],why:"Loops in a row add<br>"+fmt(A)+" + "+fmt(B)+" = "+fmt(a)+"<br>(Nested loops would multiply)"};
  }
]},

"bigo-rules":{name:"Big-O rules",gens:[
  function(){
    var L=[["3n² + 5n + 2","O(n²)"],["100n + 50","O(n)"],["n³ + 1,000n²","O(n³)"],["5 + 2 log n","O(log n)"],["2ⁿ + n⁵","O(2ⁿ)"],["n log n + 4n","O(n log n)"],["500","O(1)"],["n²/2 − n/2","O(n²)"],["7n + 3 log n","O(n)"]],c=pick(L),
      all=["O(1)","O(log n)","O(n)","O(n log n)","O(n²)","O(n³)","O(2ⁿ)"],w=shuffle(all.filter(function(x){return x!==c[1]})).slice(0,2);
    return choice("An algorithm takes "+c[0]+" steps. What's its Big-O?",c[1],w.map(function(x){return[x,"Keep only the term that grows fastest, and drop its constant."]}),
      "Keep the fastest-growing term of "+c[0]+"<br>Drop its constant multiplier<br>"+c[0]+" is "+c[1]);
  },
  function(){
    var S=[
      ["for (const id of ids) {\n  if (list.indexOf(id) >= 0) found++;\n}","O(n²)","indexOf scans the whole list, O(n), and it runs n times. A Set makes each lookup O(1)."],
      ["const seen = new Set(list);\nfor (const id of ids) {\n  if (seen.has(id)) found++;\n}","O(n)","Building the Set is O(n), and each has() is O(1) on average: n lookups, O(n) total."],
      ["for (const x of a) sum += x;\nfor (const x of a) max = Math.max(max, x);","O(n)","Two loops in a row: n + n = 2n, which is O(n)."],
      ["for (const x of a) {\n  for (const y of a) {\n    if (x + y === target) hits++;\n  }\n}","O(n²)","Every x is paired with every y: n × n."],
      ["a.sort((x, y) => x - y);\nfor (const x of a) print(x);","O(n log n)","Sorting is O(n log n); the loop after it adds only n."],
      ["return a[a.length - 1];","O(1)","Reading one array element takes the same time however long the array is."],
      ["let lo = 0, hi = a.length - 1;\nwhile (lo <= hi) {\n  const mid = (lo + hi) >> 1;\n  if (a[mid] === x) return mid;\n  if (a[mid] < x) lo = mid + 1; else hi = mid - 1;\n}","O(log n)","Binary search halves the range each pass."]
    ],c=pick(S),all=["O(1)","O(log n)","O(n)","O(n log n)","O(n²)"],w=shuffle(all.filter(function(x){return x!==c[1]})).slice(0,2);
    var s=choice("What's the Big-O of this code, for n items?",c[1],w.map(function(x){return[x,c[2]]}),c[2]);s.src=c[0];return s;
  },
  function(){
    var A=pick([2,3,4,5]),B=pick([5,10,20,50]),n=pick([100,1000,10000]),a=A*n*n+B*n,top=r2(A*n*n/a*100);
    return{t:"num",q:"An algorithm takes "+A+"n² + "+B+"n steps. How many steps is that for n = "+fmt(n)+"?",a:a,
      fig:{k:"chain",nodes:["n = "+fmt(n),"?"],ops:[A+"n² + "+B+"n"]},
      hints:[[A*n*n,"Don't forget the "+B+"n part: "+fmt(B*n)+"."],[A*n+B*n,"n² means n × n = "+fmt(n*n)+"."],[(A*n)*(A*n)+B*n,A+"n² is "+A+" × n², not ("+A+"n)²."]],
      why:"n² = "+fmt(n)+" × "+fmt(n)+" = "+fmt(n*n)+", so "+A+"n² = "+fmt(A*n*n)+"<br>"+B+"n = "+B+" × "+fmt(n)+" = "+fmt(B*n)+"<br>Total: "+fmt(A*n*n)+" + "+fmt(B*n)+" = "+fmt(a)+"<br>The n² part is "+fmt(top)+"% of it: that's why Big-O keeps only n²"};
  }
]},

"bigo-log":{name:"Halving: log n",gens:[
  function(){
    var k=pick([5,7,8,10,12,14,16,20]),N=Math.pow(2,k);
    return{t:"num",q:"Binary search halves the range each step. At most how many steps to find an item among "+fmt(N)+" sorted prices? (Keep halving until 1 is left.)",a:k,
      fig:{k:"chain",nodes:[fmt(N),fmt(N/2),fmt(N/4),"…","1"],ops:["÷ 2","÷ 2","…","÷ 2"]},
      hints:[[N,"That's checking them one by one. Each step halves what's left."],[N/2,"Halving once leaves "+fmt(N/2)+". Keep halving down to 1."]],why:fmt(N)+" → "+fmt(N/2)+" → "+fmt(N/4)+" → … → 1<br>2"+sup(k)+" = "+fmt(N)+", so "+k+" halvings<br>log₂ "+fmt(N)+" = "+k};
  },
  function(){
    var c=pick([[1000,10,"a thousand"],[1000000,20,"a million"],[1000000000,30,"a billion"],[1000000000000,40,"a trillion"]]);
    return{t:"num",q:"2¹⁰ = 1,024, about a thousand. About how many halvings does it take to get "+c[2]+" items down to 1?",a:c[1],tol:0.5,
      hints:[[c[1]/10,"Each factor of about 1,000 is 10 halvings. "+c[2]+" is 1,000 × … how many times?"],[c[1]*2,"Each 1,000× is 10 halvings, not 20."]].filter(function(h){return Math.abs(h[0]-c[1])>0.5}),
      why:"1,000 ≈ 2¹⁰: each factor of 1,000 is 10 halvings<br>"+c[2]+" = 1,000"+sup(c[1]/10)+"<br>"+(c[1]/10)+" × 10 = "+c[1]+" steps"};
  },
  function(){
    var k=pick([10,15,20,25,30]),m=pick([2,4,8]),add=Math.round(Math.log(m)/Math.LN2),a=k+add;
    return{t:"num",q:"A binary search over N items takes at most "+k+" steps. How many steps for "+m+" times as many items?",a:a,
      hints:[[k*m,"Doubling the items adds just <b>one</b> step, it doesn't double the steps."],[k+m,m+" times as many is "+add+" doubling"+(add>1?"s":"")+": add "+add+"."]].filter(function(h){return Math.abs(h[0]-a)>0.01}),
      why:m+" = 2"+sup(add)+": "+add+" doubling"+(add>1?"s":"")+"<br>Each doubling adds one step<br>"+k+" + "+add+" = "+a+" steps"};
  },
  function(){
    return choice("Binary search only works if the data is:","Sorted",
      [["Small","It shines on huge data: a billion items in about 30 steps."],["Made of numbers","It works on anything you can put in order, like names or dates."]],
      "It compares with the middle item<br>Only sorted data tells you which half to throw away");
  }
]},

"bigo-ladder":{name:"The growth ladder",gens:[
  function(){
    var k=pick([4,6,8,10,12]),n=Math.pow(2,k),c=pick([["O(log n)",k],["O(n log n)",n*k],["O(n²)",n*n],["O(n)",n]]),a=c[1];
    return{t:"num",q:"About how many steps does an "+c[0]+" algorithm take for n = "+fmt(n)+"? (Use log₂, and log₂ "+fmt(n)+" = "+k+".)",a:a,
      hints:[[n,"That's O(n). Use "+c[0]+"."],[n*n,"That's O(n²)."],[k,"That's O(log n)."],[n*k,"That's O(n log n)."]].filter(function(h){return h[0]!==a}),
      why:"n = "+fmt(n)+", log₂ n = "+k+"<br>"+(c[0]==="O(log n)"?"O(log n): "+k:c[0]==="O(n)"?"O(n): "+fmt(n):c[0]==="O(n²)"?"O(n²): "+fmt(n)+" × "+fmt(n)+" = "+fmt(a):"O(n log n): "+fmt(n)+" × "+k+" = "+fmt(a))+" steps"};
  },
  function(){
    var L=["O(1)","O(log n)","O(n)","O(n log n)","O(n²)","O(2ⁿ)"],idx=shuffle([0,1,2,3,4,5]).slice(0,3).sort(),slow=pick([true,false]),right=L[slow?idx[2]:idx[0]];
    return choice("For a very big n, which of these is "+(slow?"the slowest":"the fastest")+"?",right,idx.filter(function(i){return L[i]!==right}).map(function(i){return[L[i],"Ladder from fastest to slowest: O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ)."]}),
      "Ladder, fastest to slowest:<br>O(1) &lt; O(log n) &lt; O(n) &lt; O(n log n) &lt; O(n²) &lt; O(2ⁿ)<br>"+(slow?"The slowest is the one highest up: ":"The fastest is the one lowest down: ")+right);
  },
  function(){
    var c=pick([["O(n²)","100,000",1e10],["O(n²)","1,000,000",1e12],["O(n)","1,000,000,000",1e9],["O(n²)","10,000",1e8],["O(2ⁿ)","40",Math.pow(2,40)],["O(n³)","10,000",1e12],["O(n)","10,000,000",1e7]]),a=r2(c[2]/1e9);
    return{t:"num",q:"A computer does about 1 billion simple steps a second. How many seconds does an "+c[0]+" algorithm take for n = "+c[1]+"?",a:a,tol:Math.max(0.01,a*0.01),post:" s",
      hints:[[r2(c[2]),"That's the number of steps. Divide by 1 billion a second."]],why:"Steps: "+c[0]+" at n = "+c[1]+" ≈ "+(c[2]>=1e6?fmt(c[2]/1e9,3)+" billion":fmt(c[2]))+"<br>Seconds = steps ÷ 1 billion a second<br>= "+fmt(a)+" s"+(a>=3600?" (about "+fmt(a/3600,1)+" hours)":a>=60?" (about "+fmt(a/60,1)+" minutes)":"")};
  }
]},

"bigo-time":{name:"Predicting run time",gens:[
  function(){
    var c=pick([["O(n)",1],["O(n²)",2],["O(n³)",3]]),k=pick([2,3,10]),t=pick([2,3,5,0.5]),a=r2(t*Math.pow(k,c[1]));
    return{t:"num",q:"An "+c[0]+" job takes "+fmt(t)+" seconds on 10,000 rows. About how long on "+fmt(10000*k)+" rows?",a:a,post:" s",
      fig:{k:"chain",nodes:[fmt(t)+" s","?"],ops:["n × "+k]},
      hints:[[r2(t*k),"That's O(n). For "+c[0]+", the time grows by "+k+sup(c[1])+"."],[r2(t*k*k),"That's O(n²): × "+k+"²."],[r2(t*k*k*k),"That's O(n³): × "+k+"³."]].filter(function(h){return Math.abs(h[0]-a)>0.01}),
      why:k+" times the rows<br>"+c[0]+": "+k+(c[1]>1?sup(c[1])+" = "+Math.pow(k,c[1]):"")+" times the time<br>"+fmt(t)+" × "+Math.pow(k,c[1])+" = "+fmt(a)+" s"};
  },
  function(){
    var T=pick([1,2,5,10]),k=pick([1,3,5,10]),a=T*Math.pow(2,k);
    return{t:"num",q:"A brute-force search over every combination of stocks is O(2ⁿ). With 30 stocks it takes "+T+" s. How long with "+(30+k)+" stocks?",a:a,post:" s",
      hints:[[T*(30+k)/30,"It's not proportional: each extra stock <b>doubles</b> the time."],[T*2*k,"Each extra stock doubles the time again: × 2"+sup(k)+"."]].filter(function(h){return Math.abs(h[0]-a)>0.01}),
      why:k+" more stock"+(k>1?"s":"")+": each one doubles the time<br>× 2"+sup(k)+" = × "+fmt(Math.pow(2,k))+"<br>"+T+" × "+fmt(Math.pow(2,k))+" = "+fmt(a)+" s"+(a>=3600?", about "+fmt(a/3600,1)+" hours":"")};
  },
  function(){
    var n=pick([5,8,10,16,20]),a=Math.pow(2,n);
    return{t:"num",q:"Each of "+n+" stocks is either in or out of a portfolio. How many different portfolios are possible (counting the empty one)?",a:a,
      fig:{k:"tiles",items:["in/out","in/out","in/out","…"],ops:["×","×","×"]},
      hints:[[n*2,"Each stock doubles the count: multiply 2 by itself "+n+" times."],[n*n,"It's 2 to the power "+n+", not "+n+" squared."]],why:"Each stock: 2 choices (in or out)<br>2 × 2 × … ("+n+" times) = 2"+sup(n)+" = "+fmt(a)+"<br>Add one stock and it doubles: exponential growth"};
  },
  function(){
    return choice("Your O(n²) report crawls on 100,000 rows. What's usually the biggest win?","Change the algorithm, e.g. to O(n log n) with sorting or O(n) with a hash map",
      [["Buy a computer twice as fast","That halves the time once. Going from O(n²) to O(n) here is about 100,000 times faster."],["Rewrite it in a faster language","That helps by a constant factor. A better growth rate wins by far more as n grows."]],
      "A faster machine or language divides the time by a constant<br>A better growth rate saves more the bigger n gets<br>O(n²) → O(n) on 100,000 rows is about 100,000× fewer steps");
  }
]},

"rr-excess":{name:"Return and excess return",gens:[
  function(){
    var P0=pick([40,50,80,100,120,200]),ch=pick([-10,-5,5,8,10,15]),dy=pick([2,3,4]),P1=r2(P0*(1+ch/100)),D=r2(P0*dy/100),a=r2(ch+dy);
    return{t:"num",q:"You buy a share at "+money(P0)+", collect "+money(D)+" in dividends, and a year later it's worth "+money(P1)+". What's your total return?",a:a,post:"%",
      fig:{k:"wf",items:[["Bought",P0],["Price change",r2(P1-P0)],["Dividends",D]],u:"$",total:"End",ask:true},
      hints:[[ch,"That's only the price change. Add the "+money(D)+" dividend too."],[dy,"That's only the dividend. Add the price change."]],why:"(end − start + dividends) ÷ start<br>"+money(P1)+" − "+money(P0)+" + "+money(D)+" = "+(P1-P0+D<0?"−":"")+money(Math.abs(r2(P1-P0+D)))+"<br>"+(P1-P0+D<0?"−":"")+money(Math.abs(r2(P1-P0+D)))+" ÷ "+money(P0)+" = "+signed(a)};
  },
  function(){
    var R=pick([6,7,8,9,10,12,-4]),rf=pick([2,3,4,4.5]),a=r2(R-rf);
    return{t:"num",q:"A fund returned "+R+"% last year. Risk-free GICs paid "+rf+"%. What was the fund's <b>excess return</b>?",a:a,post:"%",
      hints:[[R,"Subtract what you'd have earned with no risk: "+rf+"%."],[r2(R+rf),"Subtract the risk-free rate, don't add it."]],why:"return − risk-free<br>"+(R<0?"−"+Math.abs(R):R)+"% − "+rf+"% = "+signed(a)+(a<0?"<br>You took risk and did worse than a GIC":"<br>That's the reward for taking risk")};
  },
  function(){
    var c=pick([[8,3],[7,4],[9,2.5],[6,4.5],[10,3.5]]),y=pick([10,20,30]),a=r2(10000*(Math.pow(1+c[0]/100,y)-Math.pow(1+c[1]/100,y)));
    return{t:"num",q:"Stocks are expected to earn "+c[0]+"% a year and GICs "+c[1]+"%. On $10,000 over "+y+" years, how much more does that premium add, if it shows up?",a:a,pre:"$",tol:Math.max(1,a*0.002),
      hints:[[r2(10000*(c[0]-c[1])/100*y),"That's simple interest. Both grow with compounding (Unit 2): work out each, then subtract."]],
      why:"Stocks: 10,000 × "+r2(1+c[0]/100)+sup(y)+" ≈ "+money(r2(10000*Math.pow(1+c[0]/100,y)))+"<br>GICs: 10,000 × "+r2(1+c[1]/100)+sup(y)+" ≈ "+money(r2(10000*Math.pow(1+c[1]/100,y)))+"<br>Difference ≈ "+money(a)+"<br>That's the payoff for bearing the risk: it's expected, not promised"};
  },
  function(){
    return choice("Why do stocks have a higher expected return than GICs?","Investors demand extra return for bearing the risk of losses",
      [["Stock companies are more generous","Prices adjust until the expected return pays for the risk."],["Stocks are guaranteed to beat GICs","Over short periods they often don't. The premium is an expectation."]],
      "Investors won't take risk for nothing<br>So prices settle where stocks are expected to earn more<br>That extra expected return is the <b>risk premium</b>. No risk, no premium");
  }
]},

"rr-sharpe":{name:"The Sharpe ratio",gens:[
  function(){
    var R=pick([6,7,8,9,10,12]),rf=pick([2,3,4]),s=pick([5,8,10,12,15,20]),a=r2((R-rf)/s);
    return{t:"num",q:"A fund's average return is "+R+"%, with "+s+"% volatility. The risk-free rate is "+rf+"%. What's its Sharpe ratio?",a:a,tol:0.01,
      fig:{k:"chain",nodes:[R+"% − "+rf+"%",(R-rf)+"%","?"],ops:["excess","÷ "+s+"%"]},
      hints:[[r2(R/s),"Subtract the risk-free "+rf+"% first."],[r2((R-rf)*s),"Divide by the volatility, don't multiply."],[r2(s/(R-rf)),"Excess return on top, volatility on the bottom."]].filter(function(h){return Math.abs(h[0]-a)>0.01}),
      why:"(return − risk-free) ÷ volatility<br>"+R+" − "+rf+" = "+(R-rf)+"<br>"+(R-rf)+" ÷ "+s+" = "+fmt(a)+": "+fmt(a)+" points of excess return per point of risk"};
  },
  function(){
    var rf=3,A=[pick([7,8,9]),pick([8,10])],B=[pick([10,11,12,13]),pick([16,18,20])],sa=r2((A[0]-rf)/A[1]),sb=r2((B[0]-rf)/B[1]);
    if(Math.abs(sa-sb)<0.05)B[1]=24,sb=r2((B[0]-rf)/B[1]);var best=sa>sb?"Fund A":"Fund B";
    return choice("Risk-free rate "+rf+"%. Fund A: "+A[0]+"% return, "+A[1]+"% volatility. Fund B: "+B[0]+"% return, "+B[1]+"% volatility. Which has the better risk-adjusted return?",best,
      [[best==="Fund A"?"Fund B":"Fund A","Work out the Sharpe ratios: A = "+fmt(sa)+", B = "+fmt(sb)+"."],["They're equal","Sharpe ratios: A = "+fmt(sa)+", B = "+fmt(sb)+"."]],
      "A: ("+A[0]+" − "+rf+") ÷ "+A[1]+" = "+fmt(sa)+"<br>B: ("+B[0]+" − "+rf+") ÷ "+B[1]+" = "+fmt(sb)+"<br>"+best+" has the higher Sharpe"+(best==="Fund A"?": B's higher return costs more than its share of risk":": its extra return more than pays for its extra risk"));
  },
  function(){
    var S=pick([0.3,0.4,0.5,0.6]),s=pick([10,15,20]),rf=pick([2,3,4]),a=r2(rf+S*s);
    return{t:"num",q:"You expect a Sharpe ratio of "+S+" from a fund with "+s+"% volatility. The risk-free rate is "+rf+"%. What return do you expect?",a:a,post:"%",
      fig:{k:"chain",nodes:[String(S),"?"],ops:["× "+s+"%, + "+rf+"%"]},
      hints:[[r2(S*s),"That's the excess return. Add back the risk-free "+rf+"%."]].filter(function(h){return Math.abs(h[0]-a)>0.01}),
      why:"return = risk-free + Sharpe × volatility<br>Excess: "+S+" × "+s+"% = "+fmt(r2(S*s))+"%<br>"+rf+"% + "+fmt(r2(S*s))+"% = "+fmt(a)+"%"};
  },
  function(){
    return choice("A fund has a Sharpe ratio below zero. What does that mean?","It returned less than the risk-free rate",
      [["It lost money","Not necessarily: it may have gained, just less than GICs."],["It had no volatility","Volatility is on the bottom of the ratio, and it's positive. A negative Sharpe comes from the top."]],
      "Sharpe = (return − risk-free) ÷ volatility<br>Volatility is positive, so a negative ratio means a negative top<br>Return − risk-free &lt; 0: you took risk and earned less than the safe option");
  }
]},

"rr-mix":{name:"Mixing and leverage",gens:[
  function(){
    var w=pick([20,40,50,60,70,80]),Rs=pick([7,8,9]),rf=pick([2,3,4]),a=r2(w/100*Rs+(1-w/100)*rf);
    return{t:"num",q:"You put "+w+"% in a stock fund expected to earn "+Rs+"% and the rest in GICs at "+rf+"%. What's the expected return of the mix?",a:a,post:"%",
      fig:{k:"split",parts:[["Stocks at "+Rs+"%",w,"fc1"],["GICs at "+rf+"%",100-w,"fmuted"]],u:"%"},
      hints:[[r2((Rs+rf)/2),"Weight each by how much you hold: "+w+"% and "+(100-w)+"%."],[r2(w/100*Rs),"Add the GIC part: "+(100-w)+"% × "+rf+"%."]].filter(function(h){return Math.abs(h[0]-a)>0.01}),
      why:"w × stocks + (1 − w) × GICs<br>"+r2(w/100)+" × "+Rs+" + "+r2(1-w/100)+" × "+rf+" = "+fmt(r2(w/100*Rs))+" + "+fmt(r2((1-w/100)*rf))+"<br>= "+fmt(a)+"%"};
  },
  function(){
    var w=pick([25,40,50,60,75]),s=pick([12,16,20]),a=r2(w/100*s);
    return{t:"num",q:"A stock fund has "+s+"% volatility. You hold "+w+"% in it and "+(100-w)+"% in risk-free GICs. What's the volatility of the mix?",a:a,post:"%",
      hints:[[s,"GICs don't move, so only the "+w+"% in stocks swings."],[r2(s*(1-w/100)),"Multiply by the share in stocks, "+w+"%."]],why:"GICs don't swing, so only the stock part counts<br>"+w+"% × "+s+"% = "+fmt(a)+"%<br>Cash scales risk down in a straight line"};
  },
  function(){
    var L=pick([1.5,2]),Rs=pick([7,8,9]),rf=pick([2,3]),s=pick([15,16,20]),ask=pick(["ret","vol"]),a=ask==="ret"?r2(rf+L*(Rs-rf)):r2(L*s);
    return{t:"num",q:"You borrow at "+rf+"% to hold "+(L*100)+"% of your money in a stock fund (expected "+Rs+"%, volatility "+s+"%). What's your expected "+(ask==="ret"?"return":"volatility")+"?",a:a,post:"%",
      fig:{k:"rr",pts:[["GICs",0,rf,"fmuted"],["Stocks",s,Rs],[(L*100)+"%",L*s,r2(rf+L*(Rs-rf)),"fdot2"]].map(function(p,i){return i===2?[p[0]+" (?)",p[1],p[2],p[3]]:p}),line:[[0,rf],[L*s,r2(rf+L*(Rs-rf))]],xmax:Math.ceil(L*s/10)*10+5,ymax:Math.ceil((rf+L*(Rs-rf))/2)*2+2},
      hints:ask==="ret"?[[r2(L*Rs),"You pay "+rf+"% on the borrowed part: "+rf+"% + "+L+" × ("+Rs+" − "+rf+")."],[Rs,"Leverage scales the excess return by "+L+"."]]:[[s,"Leverage scales the swings by "+L+" too."]],
      why:ask==="ret"?"return = risk-free + L × excess<br>Excess: "+Rs+" − "+rf+" = "+(Rs-rf)+"<br>"+rf+" + "+L+" × "+(Rs-rf)+" = "+fmt(a)+"%":"volatility = L × stock volatility<br>"+L+" × "+s+"% = "+fmt(a)+"%<br>Excess return and risk both scale by "+L+", so the Sharpe ratio stays the same"};
  },
  function(){
    var c=pick([[50,20,10],[50,16,12],[60,20,10],[40,15,20]]),w=c[0]/100,a=r2(Math.sqrt(Math.pow(w*c[1],2)+Math.pow((1-w)*c[2],2)));
    return{t:"num",q:"You hold "+c[0]+"% in fund X ("+c[1]+"% volatility) and "+(100-c[0])+"% in fund Y ("+c[2]+"% volatility). Their returns are uncorrelated. Volatility of the mix? (√((w₁σ₁)² + (w₂σ₂)²))",a:a,post:"%",tol:0.05,
      hints:[[r2(w*c[1]+(1-w)*c[2]),"That's the weighted average: right only if they move together perfectly. Uncorrelated risks partly cancel (Unit 8)."]].filter(function(h){return Math.abs(h[0]-a)>0.05}),
      why:"Parts: "+w+" × "+c[1]+" = "+fmt(r2(w*c[1]))+" and "+r2(1-w)+" × "+c[2]+" = "+fmt(r2((1-w)*c[2]))+"<br>Square and add: "+fmt(r2(Math.pow(w*c[1],2)))+" + "+fmt(r2(Math.pow((1-w)*c[2],2)))+" = "+fmt(r2(Math.pow(w*c[1],2)+Math.pow((1-w)*c[2],2)))+"<br>√"+fmt(r2(Math.pow(w*c[1],2)+Math.pow((1-w)*c[2],2)))+" = "+fmt(a)+"%<br>Less than the weighted average: that's diversification"};
  },
  function(){
    return choice("You move half your stocks into cash. What happens to your Sharpe ratio?","It stays the same: excess return and risk both halve",
      [["It doubles","Return falls along with risk."],["It halves","Risk halves too, so the ratio is unchanged."]],
      "Half in cash: excess return halves<br>Volatility halves too<br>The ratio doesn't change: cash or leverage only slides you along the same line");
  }
]},

"rr-dd":{name:"Drawdowns",gens:[
  function(){
    var L=pick([10,20,25,33.33,40,50,60,75]),a=r2(L/(100-L)*100);
    return{t:"num",q:"A portfolio falls "+fmt(L)+"%. What gain does it need to get back to where it was?",a:a,post:"%",tol:0.05,
      fig:{k:"chain",nodes:["$100","$"+fmt(r2(100-L)),"$100"],ops:["−"+fmt(L)+"%","+ ?"]},
      hints:[[L,"The gain is measured from the lower amount, $"+fmt(r2(100-L))+", so it must be bigger."]],why:"$100 → $"+fmt(r2(100-L))+"<br>It needs +$"+fmt(L)+" on $"+fmt(r2(100-L))+"<br>"+fmt(L)+" ÷ "+fmt(r2(100-L))+" = "+fmt(a)+"%"+(L>=50?"<br>Big losses are brutal to recover from":"")};
  },
  function(){
    var V=pick([[100,120,90,110,130,104],[50,60,45,40,55,70],[200,240,180,150,210,260],[80,100,95,70,90,110],[100,110,121,85,95,130]]),peak=V[0],md=0;
    V.forEach(function(v){peak=Math.max(peak,v);md=Math.max(md,(peak-v)/peak)});var a=r2(md*100),lo=Math.min.apply(null,V),hi=Math.max.apply(null,V);
    return{t:"num",q:"A fund's value at the end of each year, in dollars: "+V.join(", ")+". What was its <b>maximum drawdown</b>, the biggest % drop from a high point to a later low?",a:a,post:"%",tol:0.05,
      fig:{k:"line",s:[V],u:"$",dp:0,lo:0,hi:Math.ceil(hi/50)*50,x:["Year 0","Year "+(V.length-1)]},
      hints:[[r2((hi-lo)/hi*100),"The low must come <b>after</b> the high."],[r2((V[0]-lo)/V[0]*100),"Measure from the highest point before the low, not the start."]].filter(function(h){return Math.abs(h[0]-a)>0.05}),
      why:(function(){var pk=V[0],best=[V[0],V[0]];V.forEach(function(v){pk=Math.max(pk,v);if((pk-v)/pk>=(best[0]-best[1])/best[0]&&pk>v)best=[pk,v]});return"Track the highest value so far and the drop from it<br>Worst: $"+best[0]+" → $"+best[1]+"<br>"+(best[0]-best[1])+" ÷ "+best[0]+" = "+fmt(a)+"%"})()};
  },
  function(){
    var c=pick([[60,40],[100,80],[1000,700],[250,200]]),a=r2((c[0]-c[1])/c[0]*100);
    return choice("A fund fell from $"+c[0]+" to $"+c[1]+", then recovered to $"+c[0]+". Which number best tells a nervous investor what the ride felt like?","The "+fmt(a)+"% maximum drawdown",
      [["The 0% total return","True, but it hides the "+fmt(a)+"% fall along the way."],["The average yearly return","Averages smooth the bumps away."]],
      "Drawdown: ("+c[0]+" − "+c[1]+") ÷ "+c[0]+" = "+fmt(a)+"%<br>Volatility and averages miss how deep the hole got<br>Drawdown is the number people actually feel, and sell at");
  }
]},

"rr-use":{name:"Using the Sharpe ratio well",gens:[
  function(){
    var m=pick([2,3,4,5]),a=r2(m*Math.sqrt(12));
    return{t:"num",q:"A fund's monthly returns have a volatility of "+m+"%. Roughly what's its yearly volatility? (Volatility grows with √time: √12 ≈ 3.46.)",a:a,post:"%",tol:0.1,
      hints:[[m*12,"Volatility grows with the square root of time, not time: × √12."]],why:"yearly ≈ monthly × √12<br>"+m+"% × 3.46 = "+fmt(a)+"%<br>Not × 12: volatility grows with the square root of time"};
  },
  function(){
    var S=pick([0.1,0.15,0.2,0.25]),a=r2(S*Math.sqrt(12));
    return{t:"num",q:"A strategy's Sharpe ratio is "+S+" using monthly returns. What's its yearly Sharpe ratio? (√12 ≈ 3.46)",a:a,tol:0.02,
      hints:[[r2(S*12),"Excess return grows × 12 but volatility × √12: the ratio grows × 12 ÷ √12 = √12."]],why:"Return grows × 12, volatility × √12, so the ratio grows × √12<br>"+S+" × 3.46 ≈ "+fmt(a)+"<br>Always check which period a Sharpe ratio uses"};
  },
  function(){
    var y=pick([1,4,9,16,25]),a=r2(1/Math.sqrt(y));
    return{t:"num",q:"Rough rule: a Sharpe ratio measured over Y years has a standard error of about 1 ÷ √Y. What is it for a "+y+"-year track record?",a:a,tol:0.01,
      hints:[[r2(1/y),"Take the square root of "+y+" first."]],why:"√"+y+" = "+Math.sqrt(y)+"<br>1 ÷ "+Math.sqrt(y)+" = "+fmt(a)+(a>=0.3?"<br>A measured Sharpe of 0.5 could easily be luck":"<br>It takes many years to tell a good Sharpe from luck (Unit 20)")};
  },
  function(){
    return choice("A strategy earns a small steady profit every month for years, then loses 40% in one crash. Before the crash, its Sharpe ratio looked:","Excellent, because the risk hadn't shown up yet",
      [["Terrible","Smooth months mean low measured volatility, so the Sharpe looked great."],["Exactly right","Volatility only counts swings that already happened. Rare big losses hide."]],
      "Steady months mean tiny measured volatility, so the ratio looks huge<br>Selling insurance-like bets looks smooth until it doesn't<br>Check drawdowns and what could go wrong, not just the Sharpe");
  },
  function(){
    return choice("You can borrow at the risk-free rate. Fund A has a higher Sharpe ratio but lower return than fund B. Which do you prefer?","Fund A: levered to B's risk, it would earn more",
      [["Fund B: higher return wins","Leverage A to the same volatility as B and A comes out ahead."],["Neither: you can't compare them","The Sharpe ratio is exactly the tool for comparing them."]],
      "Higher Sharpe means more return for each unit of risk<br>Lever A up to B's volatility and it earns more than B<br>Leverage or cash then sets how much risk you take");
  }
]},

"debt-budget":{name:"Budget shares",gens:[
  function(){
    var T=pick([3000,3600,4000,4500,5000,6000]),c=pick([[50,"needs (rent, groceries, bills)"],[30,"wants"],[20,"savings and extra debt payments"]]),a=T*c[0]/100;
    return{t:"num",q:"The 50/30/20 guideline splits take-home pay: 50% needs, 30% wants, 20% savings and debt. You take home "+money(T)+" a month. How much goes to "+c[1]+"?",a:a,pre:"$",
      fig:{k:"split",parts:[["Needs",50,"fc1"],["Wants",30,"fc2"],["Savings and debt",20,"fgood"]],u:"%"},
      hints:[[T,"Take "+c[0]+"% of "+money(T)+"."]],why:c[1].split(" (")[0].charAt(0).toUpperCase()+c[1].split(" (")[0].slice(1)+" get "+c[0]+"%<br>"+r2(c[0]/100)+" × "+money(T)+" = "+money(a)+"<br>A starting point, not a rule: high rent can push needs past 50%"};
  },
  function(){
    var T=pick([3200,4000,4800,5000,6400]),p=pick([5,10,12.5,15,20,25]),S=T*p/100;
    return{t:"num",q:"You take home "+money(T)+" a month and save "+money(S)+" of it. What's your savings rate?",a:p,post:"%",
      hints:[[r2(T/S),"Flip it: saved ÷ take-home."],[r2(S/T),"That's the decimal. × 100."]],why:"saved ÷ take-home<br>"+money(S)+" ÷ "+money(T)+" = "+r4(p/100)+"<br>× 100 = "+fmt(p)+"%"};
  },
  function(){
    var c=pick([[5.5,"coffee"],[15,"lunch out"],[12,"streaming services"],[40,"takeout"]]),per=pick(["day","week"]),a=r2(c[0]*(per==="day"?365:52));
    return{t:"num",q:"You spend "+money(c[0])+" a "+per+" on "+c[1]+". How much is that a year?",a:a,pre:"$",
      hints:[[r2(c[0]*(per==="day"?30:4)),"That's about a month. Multiply by "+(per==="day"?"365 days":"52 weeks")+"."]],why:(per==="day"?"365 days":"52 weeks")+" in a year<br>"+money(c[0])+" × "+(per==="day"?365:52)+" = "+money(a)+"<br>Small regular costs add up; decide if they're worth it"};
  },
  function(){
    var T=pick([4000,5000,6000]),N=pick([2400,2800,3300]),W=pick([900,1200,1500]),a=T-N-W,p=r2(a/T*100);
    return{t:"num",q:"Take-home "+money(T)+" a month. Needs cost "+money(N)+" and wants "+money(W)+". What percent of take-home is left to save or pay down debt?",a:p,post:"%",
      fig:{k:"wf",items:[["Take-home",T],["Needs",-N],["Wants",-W]],u:"$",total:"Left",ask:true},
      hints:[[a,"That's the dollars. As a % of "+money(T)+"?"]],why:"Left: "+money(T)+" − "+money(N)+" − "+money(W)+" = "+money(a)+"<br>"+money(a)+" ÷ "+money(T)+" = "+fmt(p)+"%"};
  }
]},

"debt-buffer":{name:"Emergency and sinking funds",gens:[
  function(){
    var E=pick([2200,2500,3000,3500,4000]),m=pick([3,4,6]),a=E*m;
    return{t:"num",q:"Your essential expenses are "+money(E)+" a month. How big an emergency fund covers "+m+" months?",a:a,pre:"$",
      hints:[[E*12,"Cover "+m+" months, not a year."]],why:"Essentials × months<br>"+money(E)+" × "+m+" = "+money(a)};
  },
  function(){
    var G=pick([6000,9000,12000,15000]),S=pick([300,500,600,750,1000]),a=Math.ceil(G/S);
    return{t:"num",q:"You're building a "+money(G)+" emergency fund, saving "+money(S)+" a month. How many months until it's full? (Round up.)",a:a,
      hints:[[r2(G/S),"Round up to a whole month."]].filter(function(h){return Math.abs(h[0]-a)>0.01}),why:"goal ÷ monthly saving<br>"+money(G)+" ÷ "+money(S)+" = "+fmt(r2(G/S))+(G%S?"<br>Round up: "+a+" months":" months")};
  },
  function(){
    var c=pick([[1200,"car insurance, paid once a year"],[2400,"a holiday next summer"],[900,"holiday gifts in December"],[1800,"new tires and a service"],[3600,"property tax"]]),m=pick([12,6,9]),a=r2(c[0]/m);
    return{t:"num",q:"A <b>sinking fund</b> spreads a known big cost over the months before it. You need "+money(c[0])+" for "+c[1]+", due in "+m+" months. How much to set aside each month?",a:a,pre:"$",
      hints:[[r2(c[0]/12),"Spread it over the "+m+" months you have, not 12."]].filter(function(h){return Math.abs(h[0]-a)>0.01}),why:"cost ÷ months left<br>"+money(c[0])+" ÷ "+m+" = "+money(a)+" a month<br>A planned cost, not an emergency"};
  },
  function(){
    return choice("Your car needs a $1,500 repair and your emergency fund has $4,000. What's the best move?","Pay from the emergency fund, then rebuild it",
      [["Put it on a credit card at 20% and keep the fund","That's what the fund is for. Card interest makes the repair cost more."],["Skip the repair until you've saved separately","If you need the car, that's exactly the emergency the fund covers."]],
      "A surprise repair is exactly what the fund is for<br>Using it avoids 20% card interest<br>Then rebuild it, so the next surprise is covered too");
  }
]},

"debt-time":{name:"Paying off a debt",gens:[
  function(){
    var B=pick([1000,2500,4000,6000,8000,12000]),R=pick([6,9,12,18,21,24]),a=r2(B*R/1200);
    return{t:"num",q:"You owe "+money(B)+" at "+R+"% a year, charged monthly. How much interest is added this month?",a:a,pre:"$",
      hints:[[r2(B*R/100),"That's a full year. Divide the yearly rate by 12."]],why:"balance × yearly rate ÷ 12<br>"+money(B)+" × "+r2(R/100)+" = "+money(r2(B*R/100))+" a year<br>÷ 12 = "+money(a)};
  },
  function(){
    var B=pick([3000,5000,8000,10000]),R=pick([12,18,24]),r=R/1200,i=r2(B*r),P=pick([i-10,i,r2(i*0.8)]),a=0;
    return choice("You owe "+money(B)+" at "+R+"% a year ("+money(i)+" interest a month) and pay "+money(P)+" a month. When is it paid off?","Never: the payment doesn't beat the interest",
      [["In about "+Math.round(B/Math.max(P,1))+" months","That ignores interest. Each month "+money(i)+" is added and only "+money(P)+" is paid."],["In about 5 years","Check the first month: the balance "+(P<i?"grows":"doesn't shrink")+"."]],
      "Monthly interest: "+money(B)+" × "+R+"% ÷ 12 = "+money(i)+"<br>You pay "+money(P)+", which doesn't beat it<br>The balance never falls. Pay more than "+money(i));
  },
  function(){
    var c=pick([[5000,12,150],[8000,18,250],[3000,24,120],[10000,9,300],[2000,18,100],[6000,15,200]]),B=c[0],r=c[1]/1200,P=c[2],n=-Math.log(1-r*B/P)/Math.log(1+r),a=Math.ceil(n-1e-9);
    return{t:"num",q:"You owe "+money(B)+" at "+c[1]+"% a year and pay "+money(P)+" a month. How many months to pay it off? (Round up.) <span class='muted'>n = −ln(1 − rB ÷ P) ÷ ln(1 + r), with r = "+c[1]+"% ÷ 12 = "+r4(r)+"</span>",a:a,
      fig:{k:"chain",nodes:[money(B),"…","$0"],ops:["−"+money(P)+" a month, + interest","?"]},
      hints:[[Math.ceil(B/P),"That ignores interest. Use the formula: it takes longer."]].filter(function(h){return h[0]!==a}),
      why:"rB ÷ P = "+r4(r)+" × "+fmt(B)+" ÷ "+P+" = "+r4(r*B/P)+"<br>−ln(1 − "+r4(r*B/P)+") = −ln "+r4(1-r*B/P)+" = "+r4(-Math.log(1-r*B/P))+"<br>ln "+r4(1+r)+" = "+r4(Math.log(1+r))+"<br>n = "+r4(-Math.log(1-r*B/P))+" ÷ "+r4(Math.log(1+r))+" = "+fmt(n,2)+" → "+a+" months (about "+fmt(n/12,1)+" years)"};
  },
  function(){
    var c=pick([[5000,12,150],[8000,18,250],[3000,24,120],[10000,9,300],[6000,15,200]]),B=c[0],r=c[1]/1200,P=c[2],n=-Math.log(1-r*B/P)/Math.log(1+r),a=r2(n*P-B);
    return{t:"num",q:"Paying "+money(P)+" a month, a "+money(B)+" debt at "+c[1]+"% takes about "+fmt(n,1)+" months. About how much interest do you pay in total?",a:a,pre:"$",tol:Math.max(5,a*0.01),
      hints:[[r2(n*P),"That's everything you pay. Subtract the "+money(B)+" you borrowed."]],why:"Total paid: "+fmt(n,1)+" × "+money(P)+" ≈ "+money(r2(n*P))+"<br>Minus the "+money(B)+" borrowed ≈ "+money(a)};
  }
]},

"debt-order":{name:"Avalanche and snowball",gens:[
  function(){
    var D=shuffle([["Credit card",pick([3200,4500,6000]),pick([19.99,22.99])],["Car loan",pick([9000,14000]),pick([6.5,7.9])],["Line of credit",pick([900,1500,2000]),pick([9.5,11])],["Store card",pick([600,1100]),pick([24.99,29.99])]]).slice(0,3),
      way=pick(["avalanche","snowball"]),pickD=way==="avalanche"?D.slice().sort(function(a,b){return b[2]-a[2]})[0]:D.slice().sort(function(a,b){return a[1]-b[1]})[0],other=way==="avalanche"?D.slice().sort(function(a,b){return a[1]-b[1]})[0]:D.slice().sort(function(a,b){return b[2]-a[2]})[0];
    return choice("Debts: "+D.map(function(d){return d[0]+" "+money(d[1])+" at "+d[2]+"%"}).join("; ")+". Using the <b>"+way+"</b> method, which gets your extra money first?",pickD[0],
      D.filter(function(d){return d!==pickD}).map(function(d){return[d[0],d===other?"That's the "+(way==="avalanche"?"snowball":"avalanche")+" pick. "+(way==="avalanche"?"Avalanche: highest rate first.":"Snowball: smallest balance first."):(way==="avalanche"?"Avalanche: highest rate first.":"Snowball: smallest balance first.")]}),
      way==="avalanche"?"Avalanche: highest rate first<br>Highest rate here: "+pickD[0]+" at "+pickD[2]+"%<br>It saves the most interest":"Snowball: smallest balance first<br>Smallest here: "+pickD[0]+" at "+money(pickD[1])+"<br>Quick wins keep you going");
  },
  function(){
    var X=pick([100,200,300,500]),c=pick([[22,7],[24,6],[20,9],[19,5]]),a=r2(X*12*(c[0]-c[1])/100);
    return{t:"num",q:"You have "+money(X)+" a month extra, "+money(X*12)+" over a year. Roughly how much more interest does that save in a year if it goes to a "+c[0]+"% card instead of a "+c[1]+"% car loan?",a:a,pre:"$",tol:Math.max(1,a*0.02),
      hints:[[r2(X*12*c[0]/100),"Compare the two: the difference in rates, "+(c[0]-c[1])+" points."]],why:"A year's extra: "+money(X)+" × 12 = "+money(X*12)+"<br>Rate gap: "+c[0]+" − "+c[1]+" = "+(c[0]-c[1])+" points<br>"+money(X*12)+" × "+(c[0]-c[1])+"% ≈ "+money(a)+" a year. Rough, but it shows why the rate decides"};
  },
  function(){
    var m=[pick([40,60,90]),pick([120,150,250]),pick([300,350])],X=pick([100,200,300]),a=m[1]+m[0]+X;
    return{t:"num",q:"Minimum payments: debt A "+money(m[0])+", debt B "+money(m[1])+", debt C "+money(m[2])+". You also pay "+money(X)+" extra on A. Once A is paid off, how much a month goes to B?",a:a,pre:"$",
      fig:{k:"chain",nodes:["A paid off","B: ?"],ops:["roll over"]},
      hints:[[m[1]+X,"Add A's freed-up "+money(m[0])+" minimum too."],[m[1],"Roll A's minimum and the extra onto B."]],why:"A's minimum and the extra are freed: "+money(m[0])+" + "+money(X)+"<br>B gets its own "+money(m[1])+" plus those: "+money(m[1])+" + "+money(m[0])+" + "+money(X)+" = "+money(a)+"<br>Each payoff rolls into the next debt: the snowball grows"};
  }
]},

"debt-choice":{name:"Pay down or invest?",gens:[
  function(){
    var R=pick([4,5,6,7,8]),T=pick([20,30,40,45]),a=r2(R/(1-T/100));
    return{t:"num",q:"Paying off a "+R+"% loan is a guaranteed, tax-free "+R+"% return. In a taxable account taxed at "+T+"%, what pre-tax return would match it?",a:a,post:"%",tol:0.02,
      hints:[[r2(R*(1+T/100)),"Divide by (1 − tax), don't multiply by (1 + tax)."],[R,"Taxes take a cut of investment returns, so you'd need more than "+R+"%."]],why:"rate ÷ (1 − tax rate)<br>1 − "+r2(T/100)+" = "+r2(1-T/100)+"<br>"+R+"% ÷ "+r2(1-T/100)+" = "+fmt(a)+"%"};
  },
  function(){
    var B=pick([8000,10000,15000,20000]),r1=pick([19.99,22.99,24]),r2_=pick([8,9.5,11]),f=pick([0,2,3]),a=r2(B*(r1-r2_)/100-B*f/100);
    return{t:"num",q:"A consolidation loan at "+r2_+"% would replace "+money(B)+" of card debt at "+r1+"%. It charges a "+f+"% fee up front. Roughly how much does it save in the first year?",a:a,pre:"$",tol:Math.max(2,a*0.01),
      hints:[[r2(B*(r1-r2_)/100),"Subtract the "+f+"% fee: "+money(B*f/100)+"."]].filter(function(h){return Math.abs(h[0]-a)>2}),why:"Interest saved: "+money(B)+" × ("+r1+"% − "+r2_+"%) = "+money(r2(B*(r1-r2_)/100))+"<br>Fee: "+f+"% × "+money(B)+" = "+money(B*f/100)+"<br>Saved ≈ "+money(a)+". Only if you don't run the cards back up"};
  },
  function(){
    var c=pick([["a 22% credit card","Pay off the card","Paying the card is a guaranteed 22% return<br>No safe investment beats that"],["a 3% car loan, with no emergency fund","Build the emergency fund first","A 3% loan is cheap, so it can wait<br>Without a cushion, the next surprise goes on a card at 20%+"]]);
    return choice("You have $3,000 spare and "+c[0]+". What's usually smarter?",c[1],
      [[c[1]==="Pay off the card"?"Invest in stocks expecting 7%":"Pay off the car loan","Compare the guaranteed rate with a realistic after-tax return, and keep a cushion."],["Split it evenly across everything","A split is rarely best: the rates decide."]],c[2]);
  }
]},

"cc-interest":{name:"How card interest works",gens:[
  function(){
    var A=pick([19.99,20.99,22.99,24.99]),a=r4(A/365);
    return{t:"num",q:"A card charges "+A+"% a year, worked out daily. What's the daily rate, in percent? (4 decimals)",a:a,post:"%",tol:0.0002,
      hints:[[r4(A/12),"That's monthly. Cards charge daily: ÷ 365."]],why:"Daily rate = yearly rate ÷ 365<br>"+A+"% ÷ 365 = "+fmt(a,4)+"% a day"};
  },
  function(){
    var B=pick([800,1200,1500,2400,3000,5000]),A=pick([19.99,20.99,22.99]),d=pick([30,31]),a=r2(B*A/100/365*d);
    return{t:"num",q:"You carry an average daily balance of "+money(B)+" for a "+d+"-day statement at "+A+"%. About how much interest is charged?",a:a,pre:"$",tol:0.02,
      fig:{k:"chain",nodes:[money(B),"?"],ops:["× "+A+"% ÷ 365 × "+d]},
      hints:[[r2(B*A/100),"That's a full year. Use the daily rate × "+d+" days."],[r2(B*A/100/12),"Close: cards use the daily rate. "+A+"% ÷ 365 × "+d+"."]].filter(function(h){return Math.abs(h[0]-a)>0.02}),
      why:"balance × rate ÷ 365 × days<br>"+money(B)+" × "+r4(A/100)+" = "+money(r2(B*A/100))+" a year<br>÷ 365 × "+d+" = "+money(a)};
  },
  function(){
    var S=pick([600,900,1500,2000]),P=pick(["all of it","all but $50","the minimum"]);
    var right=P==="all of it"?"None":"Interest on the purchases, back to the day you made them";
    return choice("Your statement balance of "+money(S)+" is due. You pay "+P+" by the due date. How much interest do this month's purchases cost?",right,
      P==="all of it"?[["Interest from the day of each purchase","Paying the full statement balance by the due date keeps the grace period: no interest."],["A month of interest on "+money(S),"No interest at all when the full balance is paid on time."]]
      :[["None: you paid most of it","The grace period only applies when the <b>full</b> balance is paid. Leave any of it and interest runs from each purchase date."],["Interest only on what's left unpaid","Interest is charged on the purchases from the day you made them, not only on the leftover."]],
      "Full statement balance paid by the due date: purchases cost no interest<br>Leave any of it unpaid and you lose that grace period<br>"+(P==="all of it"?"You paid all of it, so: none":"You paid "+P+", so interest runs from each purchase date"));
  }
]},

"cc-min":{name:"The minimum payment trap",gens:[
  function(){
    var B=pick([1500,2500,3000,4000,6000]),p=pick([2,3]),a=Math.max(10,r2(B*p/100));
    return{t:"num",q:"Your card's minimum payment is "+p+"% of the balance or $10, whichever is more. Your balance is "+money(B)+". What's the minimum payment?",a:a,pre:"$",
      hints:[[10,"Take "+p+"% of "+money(B)+": it's more than $10."]],why:p+"% × "+money(B)+" = "+money(a)+"<br>That's more than $10, so the minimum is "+money(a)};
  },
  function(){
    var B=pick([1000,2000,3000,5000]),A=pick([19.99,22.99]),p=2,m=r2(B*p/100),i=r2(B*A/1200),a=r2(m-i);
    return{t:"num",q:"Balance "+money(B)+" at "+A+"%. The minimum is 2% of the balance: "+money(m)+". This month's interest is about "+money(i)+". How much of the minimum actually reduces the debt?",a:a,pre:"$",tol:0.02,
      fig:{k:"split",parts:[["Interest",i,"fbad"],["Debt paid down",a,"fgood"]],u:"$",nopct:true,total:"Minimum payment"},
      hints:[[m,"Interest comes off first: subtract "+money(i)+"."]],why:"Interest comes out first<br>"+money(m)+" − "+money(i)+" = "+money(a)+"<br>Barely a dent: that's the trap"};
  },
  function(){
    var c=pick([[3000,90,50,1414],[3000,150,25,679],[5000,150,50,2357],[2000,100,25,453],[4000,200,25,906]]);
    return{t:"num",q:"You owe "+money(c[0])+" at 19.99% and pay a fixed "+money(c[1])+" a month, which takes about "+c[2]+" months. About how much interest do you pay?",a:c[3],pre:"$",tol:Math.max(30,c[3]*0.03),
      hints:[[c[1]*c[2],"That's everything you pay. Subtract the "+money(c[0])+" borrowed."]],why:"Paid: about "+c[2]+" × "+money(c[1])+" = "+money(c[2]*c[1])+"<br>Minus the "+money(c[0])+" borrowed ≈ "+money(c[2]*c[1]-c[0])+"<br>Really about "+money(c[3])+", since the last payment is smaller"};
  },
  function(){
    return choice("Why does paying only the minimum take so long?","The minimum shrinks as the balance shrinks, so most of each payment keeps going to interest",
      [["Card companies add a penalty for minimum payments","No penalty: the maths alone does it."],["The interest rate rises over time","The rate stays the same; the payment falls."]],
      "The minimum is a % of the balance, so it falls as you pay<br>Most of each smaller payment still goes to interest<br>Fix a dollar amount and keep paying it");
  }
]},

"cc-fees":{name:"Cash advances and fees",gens:[
  function(){
    var X=pick([200,400,500,1000]),f=3.5,pf=pick([1,0]),A=22.99,d=pick([20,30,45]),fee=pf?Math.max(f,r2(X*0.01)):f,a=r2(fee+X*A/100/365*d);
    return{t:"num",q:"You take a "+money(X)+" cash advance. Fee: "+(pf?"1% or $3.50, whichever is more":"$3.50")+". Interest: "+A+"% a year, from the same day (no grace period). You repay it after "+d+" days. Total cost?",a:a,pre:"$",tol:0.05,
      hints:[[fee,"Add the interest for "+d+" days too."],[r2(X*A/100/365*d),"Add the "+money(fee)+" fee."]],why:"Fee: "+(pf?"1% × "+money(X)+" = "+money(r2(X*0.01))+(X*0.01<f?", below $3.50, so $3.50":""):"$3.50")+"<br>Interest: "+money(X)+" × "+r4(A/100)+" ÷ 365 × "+d+" = "+money(r2(X*A/100/365*d))+"<br>Total: "+money(fee)+" + "+money(r2(X*A/100/365*d))+" = "+money(a)};
  },
  function(){
    var X=pick([300,500,1200,2000]),f=pick([2.5,2.7,3]),a=r2(X*f/100);
    return{t:"num",q:"You spend "+money(X)+" in US dollars abroad on a card with a "+f+"% foreign transaction fee. How much is the fee, in dollars? (Ignore the exchange rate.)",a:a,pre:"$",
      hints:[[f,"That's the rate. Take "+f+"% of "+money(X)+"."]],why:f+"% × "+money(X)+" = "+money(a)+"<br>Some cards charge no foreign transaction fee"};
  },
  function(){
    var c=pick([[120,1.5,0.5],[139,2,1],[99,1.25,0.5],[150,2,0.5]]),a=r2(c[0]/((c[1]-c[2])/100));
    return{t:"num",q:"Card A has a $"+c[0]+" annual fee and "+c[1]+"% cash back. Card B is free with "+c[2]+"% back. How much must you spend a year for card A to break even?",a:a,pre:"$",tol:1,
      fig:{k:"chain",nodes:["$"+c[0]+" fee","?"],ops:["÷ "+r2(c[1]-c[2])+"% extra back"]},
      hints:[[r2(c[0]/(c[1]/100)),"Card B pays "+c[2]+"% too. Divide by the <b>difference</b>: "+r2(c[1]-c[2])+"%."]],why:"Extra rate: "+c[1]+"% − "+c[2]+"% = "+r2(c[1]-c[2])+"%<br>$"+c[0]+" ÷ "+r4((c[1]-c[2])/100)+" = "+money(a)+" a year<br>Spend less and the free card wins"};
  }
]},

"cc-rewards":{name:"Rewards vs. interest",gens:[
  function(){
    var S=pick([1500,2000,2500,3000]),r=pick([1,1.5,2]),a=r2(S*12*r/100);
    return{t:"num",q:"You put "+money(S)+" a month on a card paying "+r+"% cash back, and pay it in full. How much cash back a year?",a:a,pre:"$",
      hints:[[r2(S*r/100),"That's one month. × 12."]],why:"A year's spending: "+money(S)+" × 12 = "+money(S*12)+"<br>× "+r+"% = "+money(a)};
  },
  function(){
    var S=pick([1500,2000,3000]),r=pick([1,2]),B=pick([2000,3000,5000]),A=19.99,a=r2(S*12*r/100-B*A/100);
    return{t:"num",q:"You earn "+r+"% back on "+money(S)+" a month of spending, but carry a "+money(B)+" balance at "+A+"% all year. What's your net gain (negative if a loss) for the year?",a:a,pre:"$",tol:1,
      fig:{k:"wf",items:[["Cash back",r2(S*12*r/100)],["Interest",-r2(B*A/100)]],u:"$",total:"Net",ask:true},
      hints:[[r2(S*12*r/100),"Subtract the interest: "+money(r2(B*A/100))+"."]],why:"Cash back: "+money(S)+" × 12 × "+r+"% = "+money(r2(S*12*r/100))+"<br>Interest: "+money(B)+" × "+A+"% = "+money(r2(B*A/100))+"<br>Net: "+money(r2(S*12*r/100))+" − "+money(r2(B*A/100))+" = "+(a<0?"−":"")+money(Math.abs(a))+(a<0?"<br>Rewards only pay if you clear the balance every month":"<br>Still ahead, but clearing the balance would keep the whole "+money(r2(B*A/100))+" too")};
  },
  function(){
    var p=pick([1,1.5,2]),A=pick([19.99,20.99]);
    return choice("You can't pay the full balance this month. Is it worth buying more to earn "+p+"% back?","No: the "+A+"% interest is far more than the "+p+"% reward",
      [["Yes: free money is free money","It isn't free if it costs "+A+"% a year."],["Yes, if you buy enough","More spending means more interest, not less."]],
      "Each $100 more earns $"+p+" back<br>But carried at "+A+"% it costs about $"+Math.round(A)+" a year<br>Rewards are a small discount for people who pay in full");
  }
]},

"cc-transfer":{name:"Balance transfers and utilization",gens:[
  function(){
    var B=pick([3000,5000,8000]),f=pick([1,3]),pr=pick([0,0.99,1.99]),A=pick([19.99,22.99]),m=pick([6,10,12]),old=r2(B*A/100*m/12),nw=r2(B*f/100+B*pr/100*m/12),a=r2(old-nw);
    return{t:"num",q:"Move "+money(B)+" from a "+A+"% card to a "+pr+"% promo for "+m+" months, with a "+f+"% transfer fee. If the balance stays the same, roughly how much do you save over those "+m+" months?",a:a,pre:"$",tol:Math.max(2,a*0.01),
      fig:{k:"bars",items:[["Stay at "+A+"%",old,"fbad"],["Transfer",nw,"fgood"]],u:"$",lw:96,vw:84},
      hints:[[old,"That's what staying costs. Subtract the transfer's cost: fee + promo interest."],[r2(old-B*pr/100*m/12),"Include the "+f+"% fee: "+money(B*f/100)+"."]].filter(function(h){return Math.abs(h[0]-a)>2}),
      why:"Stay: "+money(B)+" × "+A+"% × "+m+" ÷ 12 = "+money(old)+"<br>Transfer: "+money(B*f/100)+" fee + "+money(r2(B*pr/100*m/12))+" interest = "+money(nw)+"<br>Saving ≈ "+money(old)+" − "+money(nw)+" = "+money(a)};
  },
  function(){
    var B=pick([3000,4500,6000,8000]),m=pick([6,8,10,12]),a=Math.ceil(B/m);
    return{t:"num",q:"A "+money(B)+" balance transfer is at 0% for "+m+" months. How much a month clears it before the promo ends? (Round up to the dollar.)",a:a,pre:"$",
      hints:[[B,"Spread it over "+m+" months."]],why:money(B)+" ÷ "+m+" = "+money(r2(B/m))+(B%m?"<br>Round up: "+money(a):"")+"<br>After the promo the rate usually jumps to 20% or more, so plan to finish in time"};
  },
  function(){
    var L=pick([2000,5000,8000,10000]),u=pick([10,25,30,50,80]),B=L*u/100;
    return{t:"num",q:"Your card limit is "+money(L)+" and your statement balance is "+money(B)+". What's your credit utilization?",a:u,post:"%",
      fig:{k:"split",parts:[["Used",B,"fc2"],["Available",L-B,"fmuted"]],u:"$",nopct:true},
      hints:[[r2(L/B*100),"Flip it: balance ÷ limit."]],why:"balance ÷ limit<br>"+money(B)+" ÷ "+money(L)+" = "+r2(u/100)+" = "+u+"%"+(u>30?"<br>Above about 30% can weigh on a credit score":"<br>Lower is generally better for a credit score")};
  }
]},

"rb-unrec":{name:"Unrecoverable costs",gens:[
  function(){
    var P=pick([400000,500000,600000,750000,900000]),t=pick([0.7,1]),m=1,c=3,a=r2(P*(t+m+c)/100);
    return{t:"num",q:"A "+money(P)+" home: property tax "+t+"%, maintenance "+m+"%, and a "+c+"% cost of capital (what your money could earn, plus mortgage interest). What are the yearly unrecoverable costs?",a:a,pre:"$",
      fig:{k:"split",parts:[["Property tax",t,"fc2"],["Maintenance",m,"fbad"],["Cost of capital",c,"fc1"]],u:"%",nopct:true,total:"Of the home's value"},
      hints:[[r2(P*c/100),"Add tax and maintenance too: "+r2(t+m+c)+"% in all."]],why:"Total: "+t+" + "+m+" + "+c+" = "+r2(t+m+c)+"%<br>"+r2(t+m+c)+"% × "+money(P)+" = "+money(a)+" a year<br>Money you don't get back, like rent"};
  },
  function(){
    var P=pick([480000,600000,720000,840000,960000]),a=r2(P*0.05/12);
    return{t:"num",q:"Using the 5% rule, renting a "+money(P)+" home is competitive if the rent is below what per month?",a:a,pre:"$",
      fig:{k:"chain",nodes:[money(P),"?"],ops:["× 5% ÷ 12"]},
      hints:[[r2(P*0.05),"That's per year. ÷ 12."]],why:"5% × "+money(P)+" = "+money(r2(P*0.05))+" a year<br>÷ 12 = "+money(a)+" a month"};
  },
  function(){
    var P=pick([500000,600000,800000]),R=pick([2000,2400,2800,3200,3600]),u=P*0.05/12,cheaper=R<u?"Renting":"Owning";
    return choice("A "+money(P)+" home rents for "+money(R)+" a month. By the 5% rule, which looks cheaper in unrecoverable costs?",cheaper,
      [[cheaper==="Renting"?"Owning":"Renting","5% of "+money(P)+" ÷ 12 = "+money(u)+". Compare with "+money(R)+"."],["They're exactly equal","5% rule: "+money(u)+" a month vs. "+money(R)+" rent."]],
      "Owning: 5% × "+money(P)+" ÷ 12 = "+money(r2(u))+" a month<br>Renting: "+money(R)+" a month<br>"+cheaper+" is lower. A rough first check, not the whole answer");
  },
  function(){
    return choice("Which part of a mortgage payment is <b>not</b> an unrecoverable cost?","The principal: it becomes your equity",
      [["The interest","Interest goes to the lender: it's gone, like rent."],["Property tax","Tax isn't part of the mortgage and you never get it back."]],
      "Principal reduces what you owe: it becomes equity, like forced saving<br>Interest, tax, maintenance and the return your down payment could have earned are the real costs of owning");
  }
]},

"rb-upfront":{name:"Upfront costs",gens:[
  function(){
    var P=pick([350000,450000,500000,650000,800000]),d=pick([5,10,20]),a=r2(P*d/100);
    return{t:"num",q:"You buy a "+money(P)+" home with "+d+"% down. How big is the down payment?",a:a,pre:"$",
      hints:[[r2(P*(100-d)/100),"That's the mortgage. The down payment is "+d+"%."]],why:d+"% × "+money(P)+" = "+money(a)+"<br>The other "+(100-d)+"% is the mortgage"};
  },
  function(){
    var c=pick([[5,4],[10,3.1],[15,2.8]]),P=pick([400000,500000,600000]),L=P*(1-c[0]/100),a=r2(L*c[1]/100);
    return{t:"num",q:"You put "+c[0]+"% down on a "+money(P)+" home, so you need mortgage default insurance. The premium is "+c[1]+"% of the mortgage. How much is it?",a:a,pre:"$",
      hints:[[r2(P*c[1]/100),"The premium is on the <b>mortgage</b>, "+money(L)+", not the price."]],why:"Mortgage: "+money(P)+" − "+c[0]+"% = "+money(L)+"<br>Premium: "+c[1]+"% × "+money(L)+" = "+money(a)+"<br>Usually added to the mortgage, so you pay interest on it too"};
  },
  function(){
    var P=pick([500000,600000,700000]),d=pick([10,20]),c=pick([1.5,2,3]),a=r2(P*(d+c)/100);
    return{t:"num",q:"A "+money(P)+" home: "+d+"% down, plus closing costs (land transfer tax, legal fees, inspection) of about "+c+"% of the price. How much cash do you need at closing?",a:a,pre:"$",
      fig:{k:"split",parts:[["Down payment",r2(P*d/100),"fc1"],["Closing costs",r2(P*c/100),"fbad"]],u:"$",nopct:true},
      hints:[[r2(P*d/100),"Add the closing costs: "+c+"% of "+money(P)+"."]],why:"Down payment: "+d+"% × "+money(P)+" = "+money(P*d/100)+"<br>Closing: "+c+"% × "+money(P)+" = "+money(r2(P*c/100))+"<br>Total: "+money(a)+". Closing costs are gone for good; the down payment becomes equity"};
  },
  function(){
    return choice("Which upfront cost do you get back as equity?","The down payment",
      [["Land transfer tax","That's a tax: gone for good."],["Legal fees","Fees are spent, not saved."]],
      "The down payment becomes equity: it goes up or down with the home<br>Taxes, fees and insurance premiums are spent for good");
  }
]},

"rb-opp":{name:"Opportunity cost",gens:[
  function(){
    var D=pick([60000,100000,120000,150000]),r=pick([4,5,6,7]),a=r2(D*r/100);
    return{t:"num",q:"Your "+money(D)+" down payment could have been invested at "+r+"% a year instead. What return do you give up in the first year?",a:a,pre:"$",
      hints:[[D,"Take "+r+"% of "+money(D)+"."]],why:r+"% × "+money(D)+" = "+money(a)+" in the first year<br>A real cost of owning, even though no bill shows it"};
  },
  function(){
    var D=pick([50000,80000,100000,150000]),r=pick([5,6,7]),N=pick([5,10,20]),a=r2(D*Math.pow(1+r/100,N));
    return{t:"num",q:"A renter invests the "+money(D)+" they'd have used as a down payment, earning "+r+"% a year. What's it worth after "+N+" years?",a:a,pre:"$",tol:Math.max(1,a*0.001),
      hints:[[r2(D*(1+r*N/100)),"Compound it (Unit 2): × "+r2(1+r/100)+sup(N)+"."]],why:"amount × (1 + r)ⁿ<br>"+r2(1+r/100)+sup(N)+" = "+r4(Math.pow(1+r/100,N))+"<br>"+money(D)+" × "+r4(Math.pow(1+r/100,N))+" ≈ "+money(a)};
  },
  function(){
    var c=pick([[3],[6]]),r=c[0]===3?pick([5,6,7]):pick([4,5]);
    return choice("Homes are expected to grow about "+c[0]+"% a year; stocks about "+r+"%. All else equal, which does that favour?",c[0]<r?"Renting and investing the difference":"Buying",
      [[c[0]<r?"Buying":"Renting and investing the difference","Compare where your money grows faster."],["It makes no difference","Growth rates are one of the biggest factors."]],
      "Homes "+c[0]+"% vs. stocks "+r+"%: "+(c[0]<r?"stocks grow faster":"homes grow faster")+"<br>Whichever grows faster, after costs, pulls ahead<br>But the gap is uncertain, and renters must actually invest");
  }
]},

"rb-lev":{name:"Leverage and equity",gens:[
  function(){
    var d=pick([5,10,20,25]),g=pick([-10,-5,5,10]),a=r2(g*100/d);
    return{t:"num",q:"You put "+d+"% down. The home's price changes "+signed(g)+". By what % does your equity change? (Ignore costs and mortgage paydown.)",a:a,post:"%",
      fig:{k:"chain",nodes:[d+"% equity","?"],ops:["price "+signed(g)]},
      hints:[[g,"Your equity is only "+d+"% of the price, so a price move is "+(100/d)+"× as big for you."]],why:"price change ÷ down payment share<br>"+signed(g)+" ÷ "+d+"% = "+signed(a)+"<br>Leverage cuts both ways"};
  },
  function(){
    var P=pick([500000,600000,800000]),L=r2(P*pick([0.6,0.7,0.8])),s=pick([4,5]),a=r2(P*(1-s/100)-L);
    return{t:"num",q:"You sell your "+money(P)+" home. Agent and legal fees are about "+s+"%, and you still owe "+money(L)+" on the mortgage. What do you walk away with?",a:a,pre:"$",
      fig:{k:"wf",items:[["Sale price",P],["Fees",-r2(P*s/100)],["Mortgage",-L]],u:"$",total:"You keep",ask:true},
      hints:[[r2(P-L),"Subtract the "+s+"% selling costs: "+money(r2(P*s/100))+"."]],why:"Fees: "+s+"% × "+money(P)+" = "+money(r2(P*s/100))+"<br>"+money(P)+" − "+money(r2(P*s/100))+" − "+money(L)+" = "+money(a)};
  },
  function(){
    var N=pick([2,3,5]);
    return choice("You buy, then have to sell after "+N+" years. Why does that often lose to renting?","Buying and selling costs (often 5–8% together) haven't been earned back yet",
      [["Mortgages can't be paid off early","You can sell any time; the costs are the problem."],["Homes always fall in the first years","Prices can go either way. The costs are certain."]],
      "Buying and selling costs are certain, often 5–8% of the price together<br>Price growth has to earn them back first<br>That usually takes several years");
  }
]},

"rb-compare":{name:"Comparing over time",gens:[
  function(){
    var M=pick([2400,2800,3200]),P=pick([600000,720000]),t=1,m=1,a=r2(M+P*(t+m)/100/12);
    return{t:"num",q:"Owning: a "+money(M)+" monthly mortgage payment, plus property tax "+t+"% and maintenance "+m+"% a year on a "+money(P)+" home. What's the monthly cost of owning, in cash?",a:a,pre:"$",
      hints:[[M,"Add tax and maintenance: 2% of "+money(P)+" ÷ 12."],[r2(M+P*0.02),"Tax and maintenance are yearly: ÷ 12."]],why:"Tax and maintenance: 2% × "+money(P)+" = "+money(P*0.02)+" a year<br>÷ 12 = "+money(r2(P*0.02/12))+" a month<br>"+money(M)+" + "+money(r2(P*0.02/12))+" = "+money(a)};
  },
  function(){
    var x=pick([300,500,800,1000]),r=pick([5,6,7]),N=pick([10,20]),i=r/1200,n=N*12,a=r2(x*(Math.pow(1+i,n)-1)/i);
    return{t:"num",q:"Renting costs "+money(x)+" a month less than owning. A renter invests that "+money(x)+" monthly at "+r+"% a year for "+N+" years. What's it worth? (FV = x × ((1 + i)ⁿ − 1) ÷ i, i = "+r+"% ÷ 12)",a:a,pre:"$",tol:Math.max(5,a*0.002),
      hints:[[x*n,"That's just the deposits. Growth adds a lot over "+N+" years."]],why:"i = "+r+"% ÷ 12 = "+(Math.round(i*1e6)/1e6)+"; n = "+n+"<br>(1 + i)ⁿ = "+r4(Math.pow(1+i,n))+"<br>"+money(x)+" × "+r4(Math.pow(1+i,n)-1)+" ÷ "+(Math.round(i*1e6)/1e6)+" ≈ "+money(a)+", from "+money(x*n)+" of deposits"};
  },
  function(){
    var P=pick([600000,750000,900000,1200000]),R=pick([2000,2500,3000]),a=r2(P/(R*12));
    return{t:"num",q:"A home costs "+money(P)+" and a similar one rents for "+money(R)+" a month. What's the price-to-rent ratio (price ÷ a year's rent)?",a:a,tol:0.05,
      hints:[[r2(P/R),"Use a year's rent: "+money(R*12)+"."]],why:"A year's rent: "+money(R)+" × 12 = "+money(R*12)+"<br>"+money(P)+" ÷ "+money(R*12)+" = "+fmt(a,1)+(a>20.5?"<br>High ratios (above about 20) tend to favour renting":a>=19.5?"<br>Around 20: a borderline case":"<br>Lower ratios tend to favour buying")};
  },
  function(){
    return choice("What makes renting win in a rent vs. buy comparison?","The renter actually invests the money saved, every month",
      [["Renting is always cheaper","Not always: it depends on prices, rents, rates and how long you stay."],["Rent never goes up","Rent usually rises with inflation; a fair comparison includes that."]],
      "Owning forces saving through principal payments<br>Renting only wins if the difference is invested, not spent");
  }
]},

"ins-pool":{name:"How insurers price risk",gens:[
  function(){
    var p=pick([0.5,1,2,4]),L=pick([20000,50000,100000,300000]),ld=pick([20,25,30,40]),pure=L*p/100,a=r2(pure*(1+ld/100));
    return{t:"num",q:"A loss of "+money(L)+" happens to "+p+"% of policyholders a year. The insurer adds "+ld+"% on top of the expected loss for costs and profit. What's the yearly premium?",a:a,pre:"$",
      fig:{k:"chain",nodes:[money(L),money(pure),"?"],ops:["× "+p+"%","+ "+ld+"%"]},
      hints:[[pure,"That's the expected loss. Add the "+ld+"% loading."],[r2(L*ld/100),"Start from the expected loss: "+p+"% of "+money(L)+"."]],why:"Expected loss: "+p+"% × "+money(L)+" = "+money(pure)+"<br>Add the loading: "+money(pure)+" × "+r2(1+ld/100)+" = "+money(a)};
  },
  function(){
    var N=pick([1000,5000,10000]),p=pick([1,2,0.5]),L=pick([10000,40000,250000]),a=N*p/100*L;
    return{t:"num",q:N.toLocaleString("en-US")+" homeowners each have a "+p+"% yearly chance of a "+money(L)+" loss. What's the insurer's expected total claims for the year?",a:a,pre:"$",
      hints:[[r2(L*p/100),"That's per home. × "+fmt(N)+" homes."]],why:"Expected claims: "+fmt(N)+" × "+p+"% = "+fmt(r2(N*p/100))+" homes<br>"+fmt(r2(N*p/100))+" × "+money(L)+" = "+money(a)+"<br>Across many homes the total is predictable, even though each home's loss isn't (Unit 20)"};
  },
  function(){
    var P=pick([2,5,10,40]),c=pick([55,60,65,70,80]),a=c;
    return{t:"num",q:"An insurer collects $"+P+" million in premiums and pays out $"+r2(P*c/100)+" million in claims. What's its loss ratio (claims ÷ premiums)?",a:a,post:"%",
      hints:[[100-c,"That's what it keeps. Claims ÷ premiums."]],why:"claims ÷ premiums<br>"+r2(P*c/100)+" ÷ "+P+" = "+r2(c/100)+" = "+c+"%<br>On average, buyers get back "+c+" cents per premium dollar"};
  },
  function(){
    return choice("Why can an insurer take on risks that would ruin one person?","It pools many similar, independent risks, so the total is predictable",
      [["It knows who will have a loss","It doesn't: it only knows roughly how many will."],["It never pays big claims","It pays them, funded by everyone's premiums."]],
      "One home burning is a catastrophe for its owner<br>A few out of 10,000 burning each year is predictable<br>Everyone's premiums cover those few claims");
  }
]},

"ins-ded":{name:"Deductibles",gens:[
  function(){
    var D=pick([500,1000,2500]),C=pick([3000,8000,15000,600]),a=Math.min(D,C);
    return{t:"num",q:"Your policy has a "+money(D)+" deductible. You have a "+money(C)+" covered claim. How much do you pay yourself?",a:a,pre:"$",
      fig:{k:"split",parts:C>D?[["You pay",D,"fc2"],["Insurer pays",C-D,"fc1"]]:[["Claim",C,"fc2"]],u:"$",nopct:true},
      hints:C>D?[[C-D,"That's what the insurer pays. You pay the deductible."]]:[[0,"The deductible comes first: below "+money(D)+", it's all yours."]],why:C>D?"You pay the first "+money(D)+" (the deductible)<br>The insurer pays the rest: "+money(C)+" − "+money(D)+" = "+money(C-D):"The claim, "+money(C)+", is under the "+money(D)+" deductible<br>So you pay all "+money(C)};
  },
  function(){
    var D=pick([200,500]),C=pick([2000,5000,10000]),co=pick([10,20]),mx=pick([1500,3000]),a=Math.min(mx,D+(C-D)*co/100);
    return{t:"num",q:"Travel or dental cover: "+money(D)+" deductible, then you pay "+co+"% of the rest, up to "+money(mx)+" out of pocket. A "+money(C)+" claim: what do you pay?",a:a,pre:"$",
      hints:[[D,"Add your "+co+"% share of the remaining "+money(C-D)+"."],[r2(C*co/100),"The deductible comes first, then "+co+"% of what's left."]].filter(function(h){return Math.abs(h[0]-a)>0.01}),
      why:"After the deductible: "+money(C)+" − "+money(D)+" = "+money(C-D)+"<br>Your share: "+co+"% × "+money(C-D)+" = "+money(r2((C-D)*co/100))+"<br>"+money(D)+" + "+money(r2((C-D)*co/100))+" = "+money(r2(D+(C-D)*co/100))+(D+(C-D)*co/100>mx?", above the cap, so "+money(mx):"")};
  },
  function(){
    var lo=pick([500,1000]),hi=pick([2500,5000]),sav=pick([150,200,300,400]),a=r2((hi-lo)/sav);
    return{t:"num",q:"Raising your deductible from "+money(lo)+" to "+money(hi)+" saves "+money(sav)+" a year in premiums. How many claim-free years pay for one claim's extra "+money(hi-lo)+"?",a:a,tol:0.05,
      hints:[[r2(sav/(hi-lo)),"Flip it: extra cost ÷ yearly saving."]],why:"Extra per claim: "+money(hi)+" − "+money(lo)+" = "+money(hi-lo)+"<br>"+money(hi-lo)+" ÷ "+money(sav)+" = "+fmt(a,1)+" years<br>If you claim less often than that, the higher deductible wins"};
  },
  function(){
    var p=pick([5,10,20]),lo=500,hi=2500,pl=pick([1400,1500]),ph=pl-pick([200,300,400]),el=r2(pl+p/100*lo),eh=r2(ph+p/100*hi),best=eh<el?"The "+money(hi)+" deductible":"The "+money(lo)+" deductible";
    return choice("Option A: "+money(lo)+" deductible, "+money(pl)+" a year. Option B: "+money(hi)+" deductible, "+money(ph)+" a year. You expect a claim "+p+"% of years. Which has the lower expected yearly cost?",best,
      [[best.indexOf(money(hi))>=0?"The "+money(lo)+" deductible":"The "+money(hi)+" deductible","Expected cost = premium + chance × deductible: A "+money(el)+", B "+money(eh)+"."],["They're the same","A: "+money(el)+"; B: "+money(eh)+"."]],
      "premium + chance × deductible<br>A: "+money(pl)+" + "+p+"% × "+money(lo)+" = "+money(el)+"<br>B: "+money(ph)+" + "+p+"% × "+money(hi)+" = "+money(eh));
  }
]},

"ins-life":{name:"Life insurance",gens:[
  function(){
    var I=pick([40000,50000,60000]),y=pick([10,15,20]),r=pick([3,4]),i=r/100,a=r2(I*(1-Math.pow(1+i,-y))/i);
    return{t:"num",q:"Your family would need "+money(I)+" a year for "+y+" years. With money earning "+r+"%, what lump sum covers that today? (PV = C × (1 − (1 + r)⁻ⁿ) ÷ r)",a:a,pre:"$",tol:Math.max(5,a*0.002),
      hints:[[I*y,"That ignores growth: the lump sum earns "+r+"% while it's paid out (Unit 9)."]],why:r2(1+i)+sup("−"+y)+" = "+r4(Math.pow(1+i,-y))+"<br>1 − "+r4(Math.pow(1+i,-y))+" = "+r4(1-Math.pow(1+i,-y))+"<br>"+money(I)+" × "+r4(1-Math.pow(1+i,-y))+" ÷ "+i+" ≈ "+money(a)};
  },
  function(){
    var D=pick([300000,450000,600000]),E=pick([0,50000,100000]),N=pick([400000,600000,800000]),S=pick([50000,100000,150000]),G=pick([0,100000]),a=D+E+N-S-G;
    return{t:"num",q:"Needs if you died: pay off the "+money(D)+" mortgage, "+money(E)+" for the kids' education, and "+money(N)+" to replace income. You have "+money(S)+" in savings"+(G?" and "+money(G)+" of group life cover at work":"")+". How much life insurance do you need?",a:a,pre:"$",
      fig:{k:"wf",items:[["Mortgage",D],["Education",E],["Income",N],["Savings",-S]].concat(G?[["Work cover",-G]]:[]),u:"$",total:"Needed",ask:true},
      hints:[[D+E+N,"Subtract what you already have: savings"+(G?" and work cover":"")+"."]],why:"Needs: "+money(D)+" + "+money(E)+" + "+money(N)+" = "+money(D+E+N)+"<br>Already have: "+(G?money(S)+" + "+money(G)+" = ":"")+money(S+G)+"<br>"+money(D+E+N)+" − "+money(S+G)+" = "+money(a)};
  },
  function(){
    var c=pick([["Two young kids and a mortgage","Yes: term insurance until the kids are independent and the mortgage is paid"],["Single, no dependants, no debts","Probably not: nobody depends on your income"]]);
    return choice(c[0]+". Do you need life insurance?",c[1],
      [[c[1].indexOf("Yes")===0?"Probably not: nobody depends on your income":"Yes: term insurance until the kids are independent and the mortgage is paid","Life insurance replaces income for people who depend on it."],["Yes: permanent insurance as an investment","Permanent policies cost far more; most people's need is temporary, which term covers."]],
      "Life insurance replaces income other people rely on<br>Insure it for as long as they rely on it");
  }
]},

"ins-dis":{name:"Disability insurance",gens:[
  function(){
    var G=pick([60000,72000,84000,96000]),b=pick([60,65,70]),a=r2(G*b/100/12);
    return{t:"num",q:"Your disability policy pays "+fmt(b)+"% of your "+money(G)+" gross salary. What's the monthly benefit?",a:a,pre:"$",tol:1,
      hints:[[r2(G*b/100),"That's yearly. ÷ 12."]],why:money(G)+" × "+fmt(b)+"% = "+money(r2(G*b/100))+" a year<br>÷ 12 = "+money(a)+" a month"};
  },
  function(){
    var w=pick([90,120]),E=pick([3000,3500,4000,4500]),a=E*w/30;
    return{t:"num",q:"Your disability coverage starts paying after a "+w+"-day waiting period. Your expenses are "+money(E)+" a month. How much savings covers the wait?",a:a,pre:"$",
      hints:[[E,"The wait is "+w/30+" months, not one."]],why:w+" ÷ 30 = "+w/30+" months<br>"+w/30+" × "+money(E)+" = "+money(a)+"<br>A longer wait means a cheaper premium, if your emergency fund covers it"};
  },
  function(){
    var B=pick([3000,3500,4000]),E=pick([4200,4500,5000]),a=E-B;
    return{t:"num",q:"Disabled for a year, your policy pays "+money(B)+" a month but your expenses are "+money(E)+". How much short are you each month?",a:a,pre:"$",
      hints:[[B,"Subtract the benefit from the expenses."]],why:"expenses − benefit<br>"+money(E)+" − "+money(B)+" = "+money(a)+" a month<br>Cut it or cover it from savings"};
  },
  function(){
    return choice("For most working adults, which is more likely before age 65?","A disability that stops you working for months or more",
      [["Dying","For working-age adults, a long disability is generally the more likely of the two."],["They're equally likely","Disability is generally more likely."]],
      "For working-age adults, a long disability is generally more likely than death<br>Your ability to earn is often your biggest asset<br>Many people insure their car and home but not their income");
  }
]},

"ins-skip":{name:"What to insure",gens:[
  function(){
    var L=[["Liability if someone is hurt at your home","Insure","A lawsuit could cost far more than you could ever pay."],["Your phone's screen ($200 repair)","Self-insure","A loss you can absorb: the premium is mostly the insurer's margin."],["Your home burning down","Insure","Ruinous and rare: exactly what insurance is for."],["A $60 extended warranty on a $150 kettle","Self-insure","Small, affordable loss with a big markup."],["Your income if you can't work","Insure","Losing years of income would be ruinous."],["Flight cancellation on a $300 trip","Self-insure","You could absorb losing $300."]],c=pick(L);
    return choice(c[0]+": insure it or self-insure (pay it yourself if it happens)?",c[1],[[c[1]==="Insure"?"Self-insure":"Insure",c[2]]],c[2]);
  },
  function(){
    var X=pick([200,300,400,500]),r=pick([4,5]),N=pick([10,20]),a=r2(X*(Math.pow(1+r/100,N)-1)/(r/100));
    return{t:"num",q:"You skip "+money(X)+" a year of small policies and warranties and invest it at "+r+"% instead. What's that worth after "+N+" years? (FV = x × ((1 + r)ⁿ − 1) ÷ r)",a:a,pre:"$",tol:Math.max(2,a*0.002),
      hints:[[X*N,"That's just the deposits. Add the growth (Unit 5)."]],why:r2(1+r/100)+sup(N)+" = "+r4(Math.pow(1+r/100,N))+"<br>"+money(X)+" × "+r4(Math.pow(1+r/100,N)-1)+" ÷ "+r2(r/100)+" ≈ "+money(a)+"<br>Minus the occasional small loss you pay yourself"};
  },
  function(){
    var P=pick([30,40,50]),c=r2(P*pick([0.3,0.4,0.5])),a=r2(c/P*100);
    return{t:"num",q:"Gadget insurance costs $"+P+" and pays back an average of $"+c+" per customer. What share of the premium comes back as claims?",a:a,post:"%",
      hints:[[r2(100-a),"That's the insurer's share. Claims ÷ premium."]],why:"claims ÷ premium<br>$"+c+" ÷ $"+P+" = "+fmt(a)+"%<br>The rest is the insurer's costs and profit"};
  }
]},

"fx-read":{name:"Reading exchange rates",gens:[
  function(){
    var R=pick([1.32,1.35,1.37,1.4,1.25]),U=pick([50,120,250,800,1500]),a=r2(U*R);
    return{t:"num",q:"1 US dollar = "+R+" Canadian dollars. How many Canadian dollars is US$"+fmt(U)+"?",a:a,pre:"$",
      fig:{k:"chain",nodes:["US$"+fmt(U),"C$?"],ops:["× "+R]},
      hints:[[r2(U/R),"US to Canadian: multiply by "+R+", since each US dollar is worth more."]],why:"US$ → C$: multiply by the rate<br>"+fmt(U)+" × "+R+" = C"+money(a)};
  },
  function(){
    var R=pick([1.32,1.35,1.37,1.4,1.25]),C=pick([100,500,1000,2500]),a=r2(C/R);
    return{t:"num",q:"1 US dollar = "+R+" Canadian dollars. How many US dollars do you get for C$"+fmt(C)+"? (Before fees.)",a:a,pre:"$",tol:0.01,
      fig:{k:"chain",nodes:["C$"+fmt(C),"US$?"],ops:["÷ "+R]},
      hints:[[r2(C*R),"Canadian to US: divide by "+R+". You get fewer US dollars."]],why:"C$ → US$: divide by the rate<br>"+fmt(C)+" ÷ "+R+" = US"+money(a)};
  },
  function(){
    var R=pick([1.25,1.35,1.4,1.45]),a=r4(1/R);
    return{t:"num",q:"1 US dollar = "+R+" Canadian dollars. How many US dollars is 1 Canadian dollar? (4 decimals)",a:a,tol:0.0002,
      hints:[[r4(R-1),"Flip it: 1 ÷ "+R+"."]],why:"Flip the rate: 1 ÷ "+R+"<br>= US$"+fmt(a,4)+" per C$<br>The same rate, quoted the other way round"};
  },
  function(){
    var c=pick([[1.30,1.40,"weaker"],[1.40,1.30,"stronger"]]);
    return choice("A year ago US$1 cost C$"+c[0].toFixed(2)+". Now it costs C$"+c[1].toFixed(2)+". What happened to the Canadian dollar?","It got "+c[2],
      [["It got "+(c[2]==="weaker"?"stronger":"weaker"),"Each US dollar now costs "+(c[2]==="weaker"?"more":"fewer")+" Canadian dollars."],["Nothing: only the US dollar moved","An exchange rate is a price of one currency in the other: both sides move together."]],
      "US$1 went from C$"+c[0].toFixed(2)+" to C$"+c[1].toFixed(2)+"<br>"+(c[2]==="weaker"?"More":"Fewer")+" C$ per US$ means a "+c[2]+" Canadian dollar<br>"+(c[2]==="weaker"?"US trips and US goods cost more":"US trips and US goods cost less"));
  }
]},

"fx-fees":{name:"Spreads and conversion fees",gens:[
  function(){
    var M=pick([1.35,1.37,1.4]),m=pick([2,2.5,3]),C=pick([1000,2000,5000]),R=r4(M*(1+m/100)),got=r2(C/R),mid=r2(C/M),a=r2(mid-got);
    return{t:"num",q:"The mid-market rate is US$1 = C$"+M+". Your bank sells US dollars at C$"+R+" (a "+m+"% markup). Converting C$"+fmt(C)+", how many fewer US dollars do you get than at mid-market?",a:a,pre:"$",tol:0.1,
      fig:{k:"bars",items:[["Mid-market",mid],["Your bank",got,"fbad"]],u:"$",lw:90},
      hints:[[r2(C*m/100),"That's in Canadian dollars. Compare US$ at each rate: "+fmt(C)+" ÷ "+M+" vs ÷ "+R+"."]],why:"At mid-market: "+fmt(C)+" ÷ "+M+" = US$"+fmt(mid)+"<br>At the bank: "+fmt(C)+" ÷ "+R+" = US$"+fmt(got)+"<br>"+fmt(mid)+" − "+fmt(got)+" = US$"+fmt(a)+", about "+m+"%"};
  },
  function(){
    var m=pick([2,2.5,3]),a=r2(100*(1-1/((1+m/100)*(1+m/100))));
    return{t:"num",q:"Your bank charges about "+m+"% each way. You convert C$1,000 to US dollars, then change your mind and convert it straight back. About what % do you lose? (1 − 1 ÷ (1 + m)²)",a:a,post:"%",tol:0.05,
      hints:[[m,"You pay the markup twice: once each way."]],why:"You pay the markup twice<br>"+r4(1+m/100)+"² = "+r4(Math.pow(1+m/100,2))+"<br>1 − 1 ÷ "+r4(Math.pow(1+m/100,2))+" ≈ "+fmt(a)+"%: about $"+fmt(a*10,0)+" of every $1,000"};
  },
  function(){
    var buy=pick([1.40,1.41,1.42]),sell=r2(buy-pick([0.06,0.08,0.1])),a=r2((buy-sell)/((buy+sell)/2)*100);
    return{t:"num",q:"A currency booth buys US$ at C$"+sell.toFixed(2)+" and sells them at C$"+buy.toFixed(2)+". What's the spread as a % of the midpoint?",a:a,post:"%",tol:0.05,
      hints:[[r2(buy-sell),"That's in dollars. Divide by the midpoint, "+r4((buy+sell)/2)+"."]],why:"Gap: "+buy.toFixed(2)+" − "+sell.toFixed(2)+" = "+r2(buy-sell)+"<br>Midpoint: ("+buy.toFixed(2)+" + "+sell.toFixed(2)+") ÷ 2 = "+r4((buy+sell)/2)+"<br>"+r2(buy-sell)+" ÷ "+r4((buy+sell)/2)+" = "+fmt(a)+"%: the booth's cut on a round trip"};
  },
  function(){
    return choice("A store abroad offers to charge your card in Canadian dollars instead of the local currency. What's usually cheaper?","Pay in the local currency and let your card convert",
      [["Pay in Canadian dollars: no surprises","That's 'dynamic currency conversion': the store picks the rate, usually with a big markup."],["They always cost the same","The store's rate usually includes a markup of several %."]],
      "Paying in C$ lets the store pick the rate, usually with a markup<br>Local currency lets your card's network rate apply<br>A card with no foreign transaction fee saves more (Unit 24)");
  }
]},

"fx-invest":{name:"Currency and your returns",gens:[
  function(){
    var r=pick([-5,4,8,10,12,20]),f=pick([-8,-5,-3,3,5,8]),a=r2(((1+r/100)*(1+f/100)-1)*100);
    return{t:"num",q:"A US stock fund returns "+signed(r)+" in US dollars. Over the year, the US dollar "+(f>0?"rises":"falls")+" "+Math.abs(f)+"% against the Canadian dollar. What's your return in Canadian dollars?",a:a,post:"%",tol:0.02,
      fig:{k:"chain",nodes:["1","…","?"],ops:["× "+r2(1+r/100),"× "+r2(1+f/100)]},
      hints:[[r+f,"Close, but the effects multiply: (1 + r)(1 + f) − 1."],[r,"Add the currency effect: the US dollars you own changed value too."]].filter(function(h){return Math.abs(h[0]-a)>0.02}),
      why:"(1 + stock) × (1 + currency) − 1<br>"+r2(1+r/100)+" × "+r2(1+f/100)+" = "+r4(1+a/100)+"<br>− 1 = "+signed(a)};
  },
  function(){
    var U=pick([10000,20000,50000]),R0=pick([1.3,1.35]),R1=pick([1.25,1.4,1.45]),a=r2(U*(R1-R0));
    return{t:"num",q:"You hold US$"+fmt(U)+" of US stocks. The stocks don't move, but US$1 goes from C$"+R0+" to C$"+R1+". How much did your holding change in Canadian dollars?",a:a,pre:"$",
      hints:[[0,"The stocks didn't move, but their value in C$ did."],[r2(U*R1),"That's the new value. Subtract the old: "+fmt(U)+" × "+R0+"."]],why:"Change in rate: "+R1+" − "+R0+" = "+(R1>R0?"":"−")+fmt(Math.abs(r2(R1-R0)))+"<br>"+fmt(U)+" × "+(R1>R0?"":"−")+fmt(Math.abs(r2(R1-R0)))+" = "+(a<0?"−":"+")+"C$"+fmt(Math.abs(a))};
  },
  function(){
    var c=pick([["rises","helps"],["falls","hurts"]]);
    return choice("You own unhedged US stocks. The US dollar "+c[0]+" against the Canadian dollar. How does that affect you?","It "+c[1]+" your return in Canadian dollars",
      [["It "+(c[1]==="helps"?"hurts":"helps")+" your return","Your US dollars are worth "+(c[0]==="rises"?"more":"less")+" Canadian dollars."],["No effect: the stocks didn't change","The stocks' price in US$ didn't change, but their value to you did."]],
      "Your US stocks are priced in US$<br>When the US$ "+c[0]+", each one is worth "+(c[0]==="rises"?"more":"fewer")+" C$<br>Foreign investments carry two risks: the assets and the currency");
  }
]},

"fx-why":{name:"Why exchange rates move",gens:[
  function(){
    var P=pick([5,6,7]),R=pick([1.25,1.35,1.4]),C=r2(P*R*pick([0.9,1,1.1])),imp=r2(C/P);
    return{t:"num",q:"A burger costs US$"+P.toFixed(2)+" in the US and C$"+C.toFixed(2)+" in Canada. What exchange rate (C$ per US$) would make them cost the same?",a:imp,tol:0.005,
      hints:[[r2(P/C),"C$ per US$: Canadian price ÷ US price."]],why:"Canadian price ÷ US price<br>"+C.toFixed(2)+" ÷ "+P.toFixed(2)+" = "+fmt(imp,4)+"<br>If the real rate is "+R+", the burger says the C$ is "+(imp<R?"undervalued":imp>R?"overvalued":"about right")+": purchasing power parity is only a rough, long-run guide"};
  },
  function(){
    var ic=pick([2,3,5]),iu=pick([2,3,4,6]),S=pick([1.35,1.4]),a=r4(S*(1+ic/100)/(1+iu/100));
    return{t:"num",q:"Spot: US$1 = C$"+S.toFixed(2)+". One-year interest rates: Canada "+ic+"%, US "+iu+"%. What's the one-year forward rate? (F = S × (1 + i<sub>CAD</sub>) ÷ (1 + i<sub>US</sub>); 4 decimals)",a:a,tol:0.0005,
      hints:[[r4(S*(1+iu/100)/(1+ic/100)),"Canada's rate goes on top, since the rate is C$ per US$."]],why:"F = S × (1 + i<sub>CAD</sub>) ÷ (1 + i<sub>US</sub>)<br>"+S+" × "+r2(1+ic/100)+" = "+r4(S*(1+ic/100))+"<br>÷ "+r2(1+iu/100)+" = "+fmt(a,4)+"<br>Higher-rate currencies trade at a forward discount: no free lunch from rate differences"};
  },
  function(){
    var ic=pick([2,5]),iu=ic===2?4:2,c=ic>iu?"weaken":"strengthen";
    return choice("Inflation is "+ic+"% a year in Canada and "+iu+"% in the US. Over the long run, the Canadian dollar tends to:",c,
      [[c==="weaken"?"strengthen":"weaken","Higher inflation erodes a currency's buying power faster."],["stay exactly the same","Over long periods, inflation gaps show up in exchange rates."]],
      "Canada "+ic+"% vs. US "+iu+"%: "+(ic>iu?"Canada":"the US")+" has higher inflation<br>The currency with higher inflation tends to lose value, roughly by the gap<br>Short-term moves are much noisier");
  }
]},

"fx-hedge":{name:"Hedging and converting cheaply",gens:[
  function(){
    var C=pick([10000,25000,50000]),m=pick([1.5,2,2.5]),k=pick([10,20]),a=r2(C*m/100-2*k);
    return{t:"num",q:"Converting C$"+fmt(C)+" to US$ at your bank costs about "+m+"%. Norbert's gambit (buy a dual-listed ETF in C$, sell it in US$) costs two $"+k+" trades instead, ignoring the small spread. Roughly how much does it save?",a:a,pre:"$",
      fig:{k:"bars",items:[["Bank, "+m+"%",r2(C*m/100),"fbad"],["Norbert's gambit",2*k,"fgood"]],u:"$",lw:110},
      hints:[[r2(C*m/100),"That's the bank's cost. Subtract the two trades: $"+2*k+"."]],why:"Bank: "+m+"% × "+fmt(C)+" = $"+fmt(r2(C*m/100))+"<br>Gambit: 2 × $"+k+" = $"+2*k+"<br>Saves about $"+fmt(a)+": worth it for large amounts"};
  },
  function(){
    var r=pick([6,8,10]),f=pick([-6,-4,4,6]),h=pick([0.2,0.3,0.5]),un=r2(((1+r/100)*(1+f/100)-1)*100),he=r2(r-h),ask=pick(["un","he"]),a=ask==="un"?un:he;
    return{t:"num",q:"US stocks return "+r+"% in US$; the US$ "+(f>0?"rises":"falls")+" "+Math.abs(f)+"% vs. the C$. A currency-hedged version costs about "+h+"% a year to hedge. What's the "+(ask==="un"?"unhedged":"hedged")+" return in C$?",a:a,post:"%",tol:0.02,
      hints:ask==="un"?[[he,"That's the hedged one. Unhedged includes the currency move."],[r,"Include the currency move: "+r2(1+r/100)+" × "+r2(1+f/100)+"."]]:[[un,"That's unhedged. Hedging removes the currency move, for a small cost."],[r,"Subtract the "+h+"% hedging cost."]],
      why:ask==="un"?"Unhedged keeps the currency move<br>"+r2(1+r/100)+" × "+r2(1+f/100)+" − 1 = "+signed(un)+"<br>(Hedged would be "+r+"% − "+h+"% = "+signed(he)+")":"Hedged removes the currency move, for a cost<br>"+r+"% − "+h+"% = "+signed(he)+"<br>(Unhedged would be "+r2(1+r/100)+" × "+r2(1+f/100)+" − 1 = "+signed(un)+")"};
  },
  function(){
    return choice("Why do many long-term Canadian investors leave foreign stocks unhedged?","Currency swings tend to even out over decades, and hedging has a cost",
      [["Hedging is illegal in Canada","It's legal and common; hedged ETFs are widely sold."],["Currency always moves in their favour","It goes both ways. Unhedged just accepts that risk to avoid the cost."]],
      "Hedging reduces short-term swings, but costs something every year<br>Over decades, currency swings tend to partly even out<br>So many accept the currency risk; some hedge part of it");
  }
]},

"gov-resp":{name:"RESP grants",gens:[
  function(){
    var C=pick([800,1200,1800,2000,2500,3000,4000]),a=Math.min(r2(C*0.2),500);
    var h=[[500,"The grant is 20% of what you put in, up to $500."]];
    if(C>2500)h=[[r2(C*0.2),"The 20% match stops at the first $2,500 a year."]];
    return{t:"num",q:"You put "+money(C)+" into your child's RESP this year. There's no unused grant room from earlier years. How much is the Canada Education Savings Grant (CESG)?",a:a,pre:"$",
      hints:h.filter(function(x){return Math.abs(x[0]-a)>0.01}),why:C>2500?"Only the first $2,500 a year is matched<br>20% × $2,500 = $500":"20% × "+money(C)+" = "+money(a)+"<br>That's "+(a<500?"under":"right at")+" the $500 cap"};
  },
  function(){
    var N=pick([4,6,10,12,15,18]),a=Math.min(500*N,7200);
    return{t:"num",q:"You put $2,500 a year into an RESP for "+N+" years. How much grant does your child get in total? (The lifetime maximum is $7,200.)",a:a,pre:"$",
      hints:N*500>7200?[[N*500,"Check the lifetime maximum: $7,200 per child."]]:[[2500*N,"That's what you put in. The grant is $500 a year."]],
      why:"$500 a year for "+N+" years<br>"+N+" × $500 = "+money(N*500)+(N*500>7200?"<br>Over the lifetime limit, so $7,200":"<br>Under the $7,200 lifetime limit")};
  },
  function(){
    var r=pick([4,5,6]),n=pick([10,14,17]),a=r2(500*Math.pow(1+r/100,n));
    return{t:"num",q:"A single $500 grant goes into an RESP when your child is born. It grows "+r+"% a year for "+n+" years. What is it worth then?",a:a,pre:"$",tol:1,
      fig:{k:"chain",nodes:["$500","?"],ops:["× "+r4(1+r/100)+"^"+n]},
      hints:[[r2(500*(1+r/100*n)),"That's simple interest. Compound it: 500 × "+r4(1+r/100)+"^"+n+"."]],why:r4(1+r/100)+sup(n)+" = "+r4(Math.pow(1+r/100,n))+"<br>500 × "+r4(Math.pow(1+r/100,n))+" ≈ "+money(a)+"<br>Early grants have the longest to grow"};
  },
  function(){
    var X=pick([1000,1500,2500]);
    return choice("Your child has no unused grant room. You put in "+money(2500+X)+" this year instead of $2,500. How much extra grant does the extra "+money(X)+" earn?","$0",
      [[money(X*0.2),"That would be 20% of it, but only the first $2,500 a year is matched."],["$500","The grant for this year is already $500 from the first $2,500."]],
      "The first $2,500 already earns the full $500<br>The match stops at $2,500 a year<br>The extra money still grows tax-sheltered, but earns no grant");
  }
]},

"gov-catch":{name:"RESP catch-up and withdrawals",gens:[
  function(){
    var U=pick([1000,1500,2000,3000,4000]),a=U/500;
    return{t:"num",q:"Your child has "+money(U)+" of unused grant room from earlier years. Each year you put in $5,000 and get the maximum $1,000 grant: $500 for this year plus $500 of catch-up. How many years to use up the unused room?",a:a,
      hints:[[U/1000,"Only $500 of each year's $1,000 is catch-up. The other $500 is this year's grant."]],why:"Each year uses $500 of old room<br>"+money(U)+" ÷ $500 = "+a+" years"};
  },
  function(){
    var U=pick([0,500,2000]),C=pick([2500,3500,5000,6000]),cap=500+Math.min(U,500),a=Math.min(r2(C*0.2),cap);
    var h=[];if(r2(C*0.2)>a)h.push([r2(C*0.2),"The grant tops out at "+money(cap)+" this year."]);if(a>500)h.push([500,"You have unused room, so you can catch up: up to $1,000 in a year."]);
    return{t:"num",q:"Your child has "+money(U)+" of unused grant room. You put "+money(C)+" into the RESP this year. How much is the grant? (Up to $1,000 a year when catching up.)",a:a,pre:"$",
      hints:h,why:"Cap: $500"+(U===0?", no unused room to catch up":" + "+money(Math.min(U,500))+" catch-up = "+money(cap))+"<br>20% × "+money(C)+" = "+money(r2(C*0.2))+"<br>Grant: "+money(a)+(r2(C*0.2)>cap?", the cap":"")};
  },
  function(){
    var P=pick([30000,36000,40000]),G=7200,E=pick([15000,20000,28000]),a=G+E;
    return{t:"num",q:"An RESP holds "+money(P)+" of contributions, "+money(G)+" of grants and "+money(E)+" of growth. Your child withdraws it all for school. How much is taxed as the student's income?",a:a,pre:"$",
      fig:{k:"split",parts:[["Contributions",P,"fc1"],["Grants",G,"fgood"],["Growth",E,"fc2"]],u:"$",total:"Total"},
      hints:[[P+G+E,"Contributions come back tax-free: you already paid tax on that money."],[E,"The grants are taxed too, once they come out."]],
      why:"Contributions come back tax-free<br>Grants + growth: "+money(G)+" + "+money(E)+" = "+money(a)+"<br>Students usually have little other income, so the tax is often small or zero"};
  },
  function(){
    return choice("Your child decides not to go to college or university. What happens to the RESP grants?","They go back to the government",
      [["You keep them, taxed as income","Grants must be repaid when they aren't used for school."],["They move into your RRSP","Only the growth can move to your RRSP (if you have room). Grants are repaid."]],
      "Grants are only for school, so they're repaid<br>Your contributions come back tax-free<br>Growth can go into your RRSP if you have room, or come out taxed with an extra 20%");
  }
]},

"gov-fhsa":{name:"FHSA",gens:[
  function(){
    var C=pick([3000,5000,8000]),t=pick([20,30,35,43]),a=r2(C*t/100);
    return{t:"num",q:"You put "+money(C)+" into your FHSA. Your marginal tax rate is "+t+"%. About how big is your tax refund?",a:a,pre:"$",
      hints:[[r2(C*(1-t/100)),"That's what's left. The refund is the tax you don't pay: "+money(C)+" × "+t+"%."]],why:"amount × tax rate<br>"+money(C)+" × "+t+"% = "+money(a)+"<br>The same as an RRSP deduction"};
  },
  function(){
    var X=pick([0,2000,3000,5000,6000]),a=8000+(8000-X);
    return{t:"num",q:"You opened an FHSA last year and put in "+money(X)+". What's the most you can put in this year? ($8,000 a year; up to $8,000 of unused room carries forward.)",a:a,pre:"$",
      hints:[[8000,"Add last year's unused room: $8,000 − "+money(X)+"."],[16000,"Only the unused part of last year's room carries forward."]].filter(function(h){return h[0]!==a}),
      why:"Unused last year: $8,000 − "+money(X)+" = "+money(8000-X)+"<br>This year: $8,000 + "+money(8000-X)+" = "+money(a)};
  },
  function(){
    var t=pick([20,30,40]),G=pick([1.2,1.3,1.4]),a=r2(8000*t/100*G);
    return{t:"num",q:"You have $8,000 saved for a home. Put it in a TFSA and it grows ×"+G+". Put it in an FHSA instead, invest your "+t+"% tax refund alongside it, and everything grows ×"+G+". How much more do you have for the down payment with the FHSA? (Both come out tax-free.)",a:a,pre:"$",
      hints:[[r2(8000*t/100),"That's the refund. It grows ×"+G+" too."]],why:"Refund: $8,000 × "+t+"% = "+money(8000*t/100)+"<br>Grown: "+money(8000*t/100)+" × "+G+" = "+money(a)+" more"};
  },
  function(){
    var L=pick([4000,5000,8000]),a=40000/L;
    return{t:"num",q:"You can afford "+money(L)+" a year in your FHSA. How many years to reach the $40,000 lifetime limit?",a:a,
      hints:[[5,"That's at the $8,000 maximum. Use "+money(L)+"."]].filter(function(h){return h[0]!==a}),why:"limit ÷ yearly amount<br>$40,000 ÷ "+money(L)+" = "+a+" years"};
  },
  function(){
    return choice("You never buy a home. What's the best thing to do with your FHSA money?","Move it into your RRSP, tax-free",
      [["Withdraw it: it's tax-free","Only a withdrawal for a qualifying first home is tax-free. Other withdrawals are taxed as income."],["Nothing: it's lost","The money stays yours. It can move to your RRSP."]],
      "A non-home withdrawal would be taxed as income<br>A transfer to your RRSP is tax-free and uses no RRSP room<br>So opening one costs you little even if you never buy");
  }
]},

"gov-rdsp":{name:"RDSP grants and bonds",gens:[
  function(){
    var C=pick([200,500,800,1000,1200,1500,2000]),a=3*Math.min(C,500)+2*Math.min(Math.max(C-500,0),1000);
    return{t:"num",q:"Lower-income tier: the RDSP grant is 300% on the first $500 a year and 200% on the next $1,000. You put in "+money(C)+". How much is the grant?",a:a,pre:"$",
      hints:[[3*C,"Only the first $500 gets 300%."],[2*C,"The first $500 gets 300%, not 200%."]].filter(function(h){return h[0]!==a}),
      why:C<=500?"All of it is in the first $500<br>300% × "+money(C)+" = "+money(a):"First $500 × 300% = $1,500<br>Next "+money(Math.min(C-500,1000))+" × 200% = "+money(a-1500)+"<br>Grant: $1,500 + "+money(a-1500)+" = "+money(a)+(C>1500?"<br>Above $1,500 put in there's no more grant":"")};
  },
  function(){
    var C=pick([300,600,1000,1500,2500]),a=Math.min(C,1000);
    return{t:"num",q:"Higher-income tier: the RDSP grant is 100% on the first $1,000 a year. You put in "+money(C)+". How much is the grant?",a:a,pre:"$",
      hints:[[C,"The match stops at $1,000."]].filter(function(h){return h[0]!==a}),why:C>1000?"Only the first $1,000 is matched<br>100% × $1,000 = $1,000":"100% × "+money(C)+" = "+money(a)+(C<1000?"<br>Under the $1,000 cap":"<br>Right at the $1,000 cap")};
  },
  function(){
    var C=pick([1000,1500]),g=C===1000?2500:3500,a=r2(g/C*100);
    return{t:"num",q:"Lower-income tier (300% on the first $500, 200% on the next $1,000). You put in "+money(C)+". What's the grant as a % of what you put in?",a:a,post:"%",tol:0.1,
      hints:[[300,"Only the first $500 gets 300%."]],why:"Grant: $1,500 + 200% × "+money(C-500)+" = "+money(g)+"<br>"+money(g)+" ÷ "+money(C)+" = "+fmt(a)+"%"};
  },
  function(){
    var S=pick([25,30,35,40]),y=50-S,a=Math.min(3500*y,70000);
    return{t:"num",q:"From age "+S+" you put $1,500 a year into an RDSP and get the full $3,500 grant every year. Grants are paid until the end of the year you turn 49, up to $70,000 in total. How much grant do you get in total?",a:a,pre:"$",
      hints:[[3500*y,"Check the $70,000 lifetime limit."],[3500*(49-S),"Count both ends: ages "+S+" to 49 is "+y+" years."]].filter(function(h){return h[0]!==a}),
      why:"Ages "+S+" to 49: 49 − "+S+" + 1 = "+y+" years<br>"+y+" × $3,500 = "+money(3500*y)+(3500*y>70000?"<br>Over the limit, so $70,000":"<br>Under the $70,000 limit")};
  },
  function(){
    return choice("You take money out of an RDSP a few years after receiving grants. What can happen?","You may have to repay grants and bonds from the last 10 years",
      [["Nothing: it's your money","Withdrawals can trigger repayment of recent grants and bonds."],["Everything is taxed at 50%","Grants, bonds and growth are taxed as the beneficiary's income, at their normal rate."]],
      "The 10-year holdback: withdraw within 10 years of getting grants or bonds<br>and you repay up to $3 of them for each $1 taken out<br>RDSPs work best left alone for a long time");
  }
]},

"gov-cmp":{name:"Choosing between plans",gens:[
  function(){
    var c=pick([
      ["A parent of a newborn wants to save for the child's school after high school.","RESP","20% grant on the first $2,500 a year."],
      ["A 27-year-old renter with a 40% tax rate plans to buy a first home in 5 years.","FHSA","A deduction now and a tax-free withdrawal for the home."],
      ["An adult who qualifies for the Disability Tax Credit, with low family income, wants long-term savings.","RDSP","Grants of up to 300%, plus bonds of up to $1,000 a year."]]);
    var all=["RESP","FHSA","RDSP","TFSA"];
    return choice(c[0]+" Which account should their next dollar go to first?",c[1],
      all.filter(function(x){return x!==c[1]}).map(function(x){return[x,x==="TFSA"?"A TFSA is flexible, but it has no grant or deduction.":"That one doesn't fit this person's goal."]}),
      c[1]+": "+c[2].replace(/\.$/,"")+"<br>A grant or deduction that fits the goal beats an account with neither");
  },
  function(){
    var c=pick([["RESP, putting in $2,500",1.2,"20% grant"],["lower-income RDSP, putting in $500",4,"300% grant"],["lower-income RDSP, putting in $1,500",r2(5000/1500),"$3,500 grant on $1,500"],["higher-income RDSP, putting in $1,000",2,"100% grant"]]);
    return{t:"num",q:"Right after the grant, how many dollars is each $1 you put in worth? ("+c[0]+".) 2 decimals.",a:c[1],tol:0.01,
      hints:[[r2(c[1]-1),"Include your own $1 too."]],why:"Your $1 plus the "+c[2]+"<br>Each $1 becomes $"+c[1].toFixed(2)+"<br>No investment reliably does that"};
  },
  function(){
    var two=pick([true,false]),a=two?200000:100000;
    return{t:"num",q:(two?"A couple who are both":"A person who is")+" first-time buyers "+(two?"have each":"has")+" maxed out an FHSA ($40,000) and has enough in an RRSP to use the Home Buyers' Plan ($60,000 each). How much can go toward the home from these accounts?",a:a,pre:"$",
      hints:two?[[100000,"That's one person. Each of them can use both accounts."]]:[[40000,"Add the RRSP Home Buyers' Plan too."]],why:"Each buyer: $40,000 FHSA + $60,000 Home Buyers' Plan = $100,000"+(two?"<br>Two buyers: 2 × $100,000 = $200,000":"")};
  },
  function(){
    return choice("Which home-buying withdrawal has to be paid back?","The RRSP Home Buyers' Plan",
      [["The FHSA","An FHSA withdrawal for a first home is tax-free and never repaid."],["Both","Only the Home Buyers' Plan money goes back, over 15 years."]],
      "Home Buyers' Plan withdrawals are repaid into your RRSP over 15 years<br>Miss a year and that year's amount is taxed<br>FHSA money for a first home is never repaid");
  }
]},

"beh-loss":{name:"Loss aversion and framing",gens:[
  function(){
    var W=pick([120,150,200,250]),L=pick([100,150]),a=r2((W-L)/2);
    return{t:"num",q:"A 50/50 bet: win "+money(W)+" or lose "+money(L)+". What's its expected value?",a:a,pre:"$",
      hints:[[W-L,"Each outcome has probability ½: ½ × "+W+" − ½ × "+L+"."]],why:"½ × "+W+" = "+fmt(W/2)+"<br>½ × "+L+" = "+fmt(L/2)+"<br>"+fmt(W/2)+" − "+fmt(L/2)+" = "+money(a)+(a>0?": good on average, yet many people turn it down":"")};
  },
  function(){
    var k=pick([2,2.5]),L=pick([50,100,200]),a=k*L;
    return{t:"num",q:"Losses feel about "+k+" times as bad as equal gains. On a 50/50 bet risking "+money(L)+", how big must the win be before the bet feels neutral?",a:a,pre:"$",
      hints:[[L,"That's a fair bet in dollars. It still feels bad: the loss counts "+k+" times."]],why:"win = loss × loss-aversion ratio<br>"+k+" × "+money(L)+" = "+money(a)+"<br>In dollars, any win above "+money(L)+" is already a good bet"};
  },
  function(){
    var p=pick([90,95,80]);
    return choice("Fund A: “a "+p+"% chance of no loss in any year.” Fund B: “a "+(100-p)+"% chance of losing money in any year.” Same fund, same history. Which is riskier?","They're the same",
      [["Fund B","It sounds worse because it names the loss. The odds are identical."],["Fund A","It's described more kindly, but the numbers match."]],
      (p===80?"An ":"A ")+p+"% chance of no loss is a "+(100-p)+"% chance of a loss<br>Same numbers, different words<br>This is framing: how a fact is put changes how it feels, not what it is");
  },
  function(){
    return choice("In a taxable account you need cash and must sell one stock: one up 40%, one down 30%. Ignoring their prospects, which sale usually costs less tax?","Selling the one that's down",
      [["Selling the one that's up","That locks in a taxable capital gain."],["They cost the same","A gain is taxed; a loss can offset other gains."]],
      "Selling the winner locks in a taxable gain<br>Selling the loser realizes a loss that can offset other gains<br>People tend to do the opposite (the disposition effect). Decide on each stock's future, not what you paid");
  }
]},

"beh-acct":{name:"Anchoring and mental accounting",gens:[
  function(){
    var P0=pick([50,80,100]),d=pick([20,25,40,50]),P1=r2(P0*(1-d/100)),a=r2((P0/P1-1)*100);
    return{t:"num",q:"You bought a stock at "+money(P0)+". It's now "+money(P1)+". What % gain does it need to get back to your purchase price?",a:a,post:"%",tol:0.05,
      hints:[[d,"A "+d+"% drop needs more than "+d+"% to recover: the gain is on a smaller base."]],why:"old ÷ new − 1<br>"+P0+" ÷ "+P1+" = "+r4(P0/P1)+"<br>− 1 = "+fmt(a)+"%. The market doesn't know what you paid: that price is only an anchor"};
  },
  function(){
    var S=pick([3000,5000,8000]),s=pick([2,3,4]),D=pick([2000,4000,6000]),c=pick([20,21,22]),x=Math.min(S,D),a=r2(x*(c-s)/100);
    return{t:"num",q:"You have "+money(S)+" in savings earning "+s+"% and "+money(D)+" on a credit card at "+c+"%. Moving savings to pay off as much of the card as you can saves about how much a year?",a:a,pre:"$",
      hints:[[r2(x*c/100),"You also give up the "+s+"% the savings earned."]],why:"You can move "+money(x)+(S<D?" (all your savings)":" (all of the card)")+"<br>Rate gap: "+c+" − "+s+" = "+(c-s)+" points<br>"+money(x)+" × "+(c-s)+"% = "+money(a)+". Money in different 'jars' is still the same money"};
  },
  function(){
    var P=pick([150,200,300]);
    return choice("You paid "+money(P)+" for a non-refundable course. Halfway through you realize it's useless to you. What should the "+money(P)+" change about whether you finish?","Nothing: it's spent either way",
      [["Finish it, or the money is wasted","The money is gone whether you finish or not. Only future time and value matter."],["Quit only if you can get a refund","No refund is possible, so it can't affect the choice."]],
      "The "+money(P)+" is gone whether you finish or not<br>Letting it decide is the sunk cost fallacy<br>Compare only what's still ahead: is the rest of the course worth your time?");
  },
  function(){
    var R=pick([1000,1500,2500]),c=pick([20,21]),a=r2(R*c/100);
    return{t:"num",q:"A "+money(R)+" tax refund feels like bonus money to spend. Putting it on a card balance at "+c+"% instead saves how much interest over a year?",a:a,pre:"$",
      hints:[[r2(R*c/1200),"That's one month. Use the full year."]],why:"A year of interest on "+money(R)+"<br>"+money(R)+" × "+c+"% = "+money(a)+"<br>A refund is your own money coming back, not a bonus"};
  }
]},

"beh-trade":{name:"Overconfidence and trading",gens:[
  function(){
    var N=pick([4,10,20]),c=pick([0.2,0.3,0.5]),d=r2(N*c);
    return{t:"num",q:"Each round-trip trade costs you about "+c+"% in spreads and commissions. You make "+N+" round trips a year with your whole portfolio. About what % a year do costs take?",a:d,post:"%",tol:0.01,
      hints:[[c,"That's one trade. You make "+N+"."]],why:"trades × cost each<br>"+N+" × "+c+"% = "+fmt(d)+"% a year, before any taxes on gains"};
  },
  function(){
    var k=pick([3,5,7,10]),a=r4(100*Math.pow(0.5,k));
    return{t:"num",q:"A manager has a 50% chance each year of beating the market by pure luck. What's the chance of beating it "+k+" years in a row by luck alone? (%)",a:a,post:"%",tol:Math.max(0.01,a*0.01),
      hints:[[50/k,"Multiply the chances: 0.5 × 0.5 × … "+k+" times."]],why:"Chances in a row multiply<br>0.5"+sup(k)+" = "+r4(Math.pow(0.5,k))+"<br>= "+fmt(a,3)+"%"};
  },
  function(){
    var N=pick([1000,2000,4000]),k=pick([4,5,6]),a=N*Math.pow(0.5,k);
    return{t:"num",q:N+" managers pick stocks at random. Each has a 50% chance a year of beating the market. About how many beat it "+k+" years in a row?",a:a,
      hints:[[N/2,"That's after one year. Halve it "+k+" times."]],why:"0.5"+sup(k)+" = "+r4(Math.pow(0.5,k))+"<br>"+fmt(N)+" × "+r4(Math.pow(0.5,k))+" = "+fmt(a)+"<br>Some long streaks are guaranteed by luck alone, and they get the headlines"};
  },
  function(){
    return choice("Most people rate themselves above-average drivers. What's the investing version of that bias?","Believing you can pick winners, then trading too much",
      [["Holding an index fund","That's the choice that needs no special skill."],["Keeping an emergency fund","That's planning for being wrong, the opposite of overconfidence."]],
      "Overconfidence: thinking your skill is above average<br>In investing it shows up as stock-picking and frequent trading<br>Studies find the most active traders tend to earn the least after costs");
  }
]},

"beh-chase":{name:"Chasing returns and panic selling",gens:[
  function(){
    var A=pick([1000,2000]),B=pick([5000,10000]),g=pick([20,30]),l=pick([20,25]),a=r2((A*(1+g/100)+B)*(1-l/100)-A-B),f=r2(((1+g/100)*(1-l/100)-1)*100);
    return{t:"num",q:"You put "+money(A)+" in a fund. It returns "+signed(g)+", so you add "+money(B)+" more. Next year it returns −"+l+"%. In dollars, how much have you gained or lost? (Type − for a loss.)",a:a,pre:"$",
      fig:{k:"bars",items:[["Year 1",g],["Year 2",-l]],u:"%",lw:60},
      hints:[[r2((A+B)*f/100),"That treats all your money as in for both years. The "+money(B)+" was only in for year 2."]],
      why:"After year 1: "+money(A)+" × "+r2(1+g/100)+" = "+money(A*(1+g/100))+"; add "+money(B)+" → "+money(A*(1+g/100)+B)+"<br>After year 2: × "+r2(1-l/100)+" = "+money(r2((A*(1+g/100)+B)*(1-l/100)))+"<br>You put in "+money(A+B)+", so "+(a<0?"−":"")+money(Math.abs(a))+"<br>The fund itself returned "+signed(f)+": adding after the good year is what hurt"};
  },
  function(){
    var P=10000,d=pick([30,35,40]),u=pick([40,50,60]),hold=r2(P*(1-d/100)*(1+u/100)),sold=r2(P*(1-d/100)*1.02),a=r2(hold-sold);
    return{t:"num",q:"A "+money(P)+" portfolio falls "+d+"%. Next year it rises "+u+"%. How much more does someone who held end with than someone who sold after the drop and earned 2% in cash?",a:a,pre:"$",
      fig:{k:"bars",items:[["Held",hold,"fc1"],["Sold",sold,"fbad"]],u:"$",lw:60},
      hints:[[r2(P*u/100),"The rebound applies to what's left after the fall: "+money(P*(1-d/100))+"."]],why:"After the fall: "+money(P)+" × "+r2(1-d/100)+" = "+money(P*(1-d/100))+"<br>Held: × "+r2(1+u/100)+" = "+money(hold)+"; sold: × 1.02 = "+money(sold)+"<br>"+money(hold)+" − "+money(sold)+" = "+money(a)};
  },
  function(){
    return choice("The stock market's biggest up days tend to come…","Close to its worst days, often in the same weeks",
      [["In calm, steady years","Big moves cluster in turbulent times, up and down."],["At random, far from crashes","They bunch up near the crashes."]],
      "Big moves, up and down, cluster in turbulent weeks<br>So the best days often come right after the worst<br>Selling in a panic and waiting for calm often means missing the rebound");
  },
  function(){
    var rf=pick([7,8]),gap=pick([1,1.5,2]),Y=pick([15,20]),a=Math.round(10000*(Math.pow(1+rf/100,Y)-Math.pow(1+(rf-gap)/100,Y)));
    return{t:"num",q:"A fund returns "+rf+"% a year over "+Y+" years. Its average investor, buying after good years and selling after bad ones, earns "+(rf-gap)+"%. On $10,000, how much less does that investor end with?",a:a,pre:"$",tol:2,
      hints:[[Math.round(10000*gap/100*Y),"The gap compounds: compare 10,000 × "+r2(1+rf/100)+"^"+Y+" with × "+r4(1+(rf-gap)/100)+"^"+Y+"."]],
      why:"Fund: 10,000 × "+r2(1+rf/100)+sup(Y)+" ≈ "+money(Math.round(10000*Math.pow(1+rf/100,Y)))+"<br>Investor: 10,000 × "+r4(1+(rf-gap)/100)+sup(Y)+" ≈ "+money(Math.round(10000*Math.pow(1+(rf-gap)/100,Y)))+"<br>Gap ≈ "+money(a)};
  }
]},

"beh-now":{name:"Present bias and automation",gens:[
  function(){
    var X=pick([105,110,120]),a=X-100;
    return{t:"num",q:"You'd rather have $100 today than "+money(X)+" in one month. What monthly return are you turning down? (%)",a:a,post:"%",
      hints:[[X,"Return = extra ÷ starting amount: ("+X+" − 100) ÷ 100."]],why:"(later − now) ÷ now<br>("+X+" − 100) ÷ 100 = "+a+"% in one month<br>About "+fmt(r2((Math.pow(X/100,12)-1)*100),0)+"% a year compounded: present bias makes 'now' look far better than it is"};
  },
  function(){
    var D=pick([5,7,10]),r=pick([5,6,7]),Y=pick([10,20,30]),yr=D*365,a=Math.round(yr*(Math.pow(1+r/100,Y)-1)/(r/100));
    return{t:"num",q:"A "+money(D)+"-a-day habit is "+money(yr)+" a year. If you invested that at "+r+"% a year for "+Y+" years instead (once a year, at year end), what would you have?",a:a,pre:"$",tol:Math.round(a*0.002),
      hints:[[yr*Y,"That's without growth. Use the future value of an annuity: "+yr+" × ((1 + r)^"+Y+" − 1) ÷ r."]],why:r2(1+r/100)+sup(Y)+" = "+r4(Math.pow(1+r/100,Y))+"<br>"+fmt(yr)+" × "+r4(Math.pow(1+r/100,Y)-1)+" ÷ "+(r/100)+" ≈ "+money(a)+"<br>Not a reason to give up every treat: a reason to choose them on purpose"};
  },
  function(){
    var S=pick([60000,80000]),s0=pick([3,4]),N=pick([3,5,8]),rate=Math.min(s0+N,10),a=S*rate/100;
    return{t:"num",q:"You save "+s0+"% of a "+money(S)+" salary and raise it by 1 point every year, up to 10%. How much a year are you saving after "+N+" years? (Same salary, for simplicity.)",a:a,pre:"$",
      hints:[[S*(s0+N)/100,"Remember the 10% cap."]].filter(function(h){return h[0]!==a}).concat([[S*s0/100,"That's year 0. Add "+N+" points."]]),
      why:"Rate: "+s0+"% + "+N+" = "+(s0+N)+"%"+(s0+N>10?", capped at 10%":"")+"<br>"+money(S)+" × "+rate+"% = "+money(a)};
  },
  function(){
    return choice("Workplace savings plans that enroll everyone automatically (you can opt out) compared with plans you must sign up for:","Many more people end up saving",
      [["About the same number save","Defaults have a big effect: most people stick with whatever is preset."],["Fewer people save, out of resentment","Studies consistently find participation rises a lot."]],
      "Most people keep whatever is preset<br>Automatic enrolment makes saving the default<br>Use the same inertia for you: automatic transfers on payday");
  }
]},

"wd-strat":{name:"Withdrawal strategies",gens:[
  function(){
    var B=pick([500000,800000,1000000,1200000]),i=pick([2,3,4]),W=B*0.04,a=r2(W*(1+i/100));
    return{t:"num",q:"Constant-dollar rule: you withdraw 4% of a "+money(B)+" starting balance in year one, then raise the amount with inflation. Inflation is "+i+"%. How much do you withdraw in year two?",a:a,pre:"$",
      fig:{k:"chain",nodes:[money(B),money(W),"?"],ops:["× 4%","+ "+i+"% inflation"]},
      hints:[[W,"That's year one. Raise it by "+i+"%."]],why:"Year one: 4% × "+money(B)+" = "+money(W)+"<br>Year two: "+money(W)+" × "+r2(1+i/100)+" = "+money(a)+"<br>The balance doesn't enter into it after year one"};
  },
  function(){
    var B=pick([600000,800000,1000000]),p=pick([4,5]),d=pick([10,20,25]),a=r2(B*p/100*d/100);
    return{t:"num",q:"Fixed-percentage rule: each year you withdraw "+p+"% of the current balance. It was "+money(B)+"; after a bad year it's down "+d+"%. How many dollars less do you withdraw this year?",a:a,pre:"$",
      hints:[[r2(B*d/100),"That's how much the balance fell. You withdraw only "+p+"% of the balance."]],why:"Before: "+p+"% × "+money(B)+" = "+money(B*p/100)+"<br>Now: "+p+"% × "+money(B*(1-d/100))+" = "+money(B*p/100*(1-d/100))+"<br>"+money(a)+" less: your income falls "+d+"% too"};
  },
  function(){
    var X=pick([900000,850000,800000,750000]),rate=r2(50000/X*100),cut=rate>6,a=cut?45000:50000;
    return{t:"num",q:"Guardrails: you started spending $50,000 a year from $1,000,000 (5%). Rule: if spending rises above 6% of the current balance, cut it by 10%. The balance is now "+money(X)+". How much do you spend this year?",a:a,pre:"$",
      hints:cut?[[50000,"Check the rate: 50,000 ÷ "+fmt(X)+" = "+fmt(rate)+"%. That's above 6%."]]:[[45000,"Check the rate: 50,000 ÷ "+fmt(X)+" = "+fmt(rate)+"%. That's still within 6%."]],
      why:"spending ÷ balance<br>50,000 ÷ "+fmt(X)+" = "+fmt(rate)+"%"+(cut?"<br>Above 6%, so cut 10%: 50,000 × 0.9 = $45,000":"<br>Within the 6% guardrail: keep $50,000")};
  },
  function(){
    return choice("Which withdrawal rule can never empty your savings completely (though the income can get small)?","Withdrawing a fixed % of the current balance",
      [["Withdrawing the same inflation-adjusted amount each year","A fixed dollar amount can drain the account after bad years."],["Withdrawing whatever you need each year","Needs don't shrink when the market does."]],
      "A percentage of what's left is always less than what's left<br>So the balance can shrink but never hit zero<br>The trade-off: your income swings with the market");
  }
]},

"wd-rrif":{name:"RRSP to RRIF",gens:[
  function(){
    var c=pick([[71,5.28],[72,5.40],[75,5.82],[80,6.82],[85,8.51],[90,11.92],[95,20]]),B=pick([200000,350000,500000]),a=r2(B*c[1]/100);
    return{t:"num",q:"At age "+c[0]+", the RRIF minimum withdrawal is "+c[1]+"% of the balance at the start of the year. Your RRIF holds "+money(B)+". What's the minimum you must withdraw this year?",a:a,pre:"$",
      hints:[[r2(B/c[1]),"Multiply by "+c[1]+"%, don't divide."]],why:"rate × balance<br>"+money(B)+" × "+c[1]+"% = "+money(a)+"<br>You can always take more"};
  },
  function(){
    var A=pick([60,65,67,70]),a=r2(100/(90-A));
    return{t:"num",q:"Before 71, the RRIF minimum is 1 ÷ (90 − age). What's the minimum, as a %, at age "+A+"?",a:a,post:"%",tol:0.01,
      hints:[[90-A,"That's the denominator. Take 1 ÷ "+(90-A)+", as a %."]],why:"1 ÷ (90 − "+A+") = 1 ÷ "+(90-A)+"<br>= "+fmt(a)+"%"};
  },
  function(){
    return choice("By the end of which year must you turn your RRSP into a RRIF (or an annuity, or cash it out)?","The year you turn 71",
      [["The year you turn 65","65 is a common retirement age, but the RRSP can stay open until 71."],["Never: it can stay an RRSP","The RRSP must end by the end of the year you turn 71."]],
      "The RRSP must end by the end of the year you turn 71<br>Most people convert to a RRIF<br>You can convert earlier, and withdraw from an RRSP any time");
  },
  function(){
    return choice("Your spouse is younger than you. How can you lower your RRIF minimum?","Base it on your spouse's age",
      [["Delay the RRIF to 75","The deadline is the end of the year you turn 71."],["Split the RRIF into two accounts","Each account would have the same minimum %."]],
      "The minimum % rises with age<br>Using a younger spouse's age gives a lower %<br>So more stays sheltered for longer");
  }
]},

"wd-order":{name:"Which account first",gens:[
  function(){
    var T=90000,I=pick([95000,100000,110000,120000]),a=r2((I-T)*0.15);
    return{t:"num",q:"OAS is reduced by 15% of your income above a threshold (about $90,000 in this example; it rises each year). Your income is "+money(I)+". How much OAS is clawed back?",a:a,pre:"$",
      hints:[[r2(I*0.15),"Only the income above $90,000 counts."]],why:"Above the threshold: "+money(I)+" − $90,000 = "+money(I-T)+"<br>Clawback: 15% × "+money(I-T)+" = "+money(a)};
  },
  function(){
    var W=pick([20000,30000,40000]),t1=pick([20,25]),t2=pick([30,35,40]),a=r2(W*(t2-t1)/100);
    return{t:"num",q:"Between retiring and starting CPP and OAS, your income is low. Withdrawing "+money(W)+" from your RRSP now is taxed at "+t1+"%. Left until later, on top of CPP, OAS and RRIF minimums, it would be taxed at "+t2+"%. How much tax does withdrawing now save?",a:a,pre:"$",
      hints:[[r2(W*t1/100),"That's the tax now. Compare with the tax later: "+t2+"%."]],why:"Tax now: "+money(W)+" × "+t1+"% = "+money(r2(W*t1/100))+"<br>Tax later: "+money(W)+" × "+t2+"% = "+money(r2(W*t2/100))+"<br>Saved: "+money(a)+". This is an RRSP meltdown: filling the low brackets early"};
  },
  function(){
    var A=pick([60000,80000,90000]),B=pick([10000,20000]),a=Math.min((A-B)/2,A/2);
    return{t:"num",q:"From 65, couples can split up to half of eligible pension income, including RRIF withdrawals. One spouse has "+money(A)+" of RRIF income; the other has "+money(B)+". How much should move to make their incomes equal?",a:a,pre:"$",
      hints:[[A/2,"That's the most you may move. To equalize, move half the difference."],[A-B,"Move half the difference, so both end up in the middle."]].filter(function(h){return h[0]!==a}),
      why:"Difference: "+money(A)+" − "+money(B)+" = "+money(A-B)+"<br>Move half: "+money(a)+"<br>Both report "+money((A+B)/2)+", so more income is taxed in low brackets"};
  },
  function(){
    return choice("Which withdrawals don't count as income, so they don't raise your tax or trigger the OAS clawback?","TFSA withdrawals",
      [["RRIF withdrawals","These are taxed as income."],["CPP payments","CPP is taxable income too."]],
      "TFSA withdrawals aren't income<br>So they don't raise your tax or trigger the clawback<br>That makes the TFSA a flexible top-up for big one-off costs");
  }
]},

"wd-seq":{name:"Sequence risk and buckets",gens:[
  function(){
    var r=pick([15,20,25]),W=pick([40000,50000,60000]),B=1000000,
      bad=((B-W)*(1-r/100)-W)*(1+r/100),good=((B-W)*(1+r/100)-W)*(1-r/100),a=Math.round(good-bad);
    return{t:"num",q:"You have $1,000,000 and withdraw "+money(W)+" at the start of each year. Order A: +"+r+"% then −"+r+"%. Order B: −"+r+"% then +"+r+"%. How much more do you have after two years with order A?",a:a,pre:"$",tol:1,
      fig:{k:"bars",items:[["Good years first",Math.round(good),"fc1"],["Bad years first",Math.round(bad),"fbad"]],u:"$",lw:118},
      hints:[[0,"With withdrawals, order matters: in order B you withdraw from a shrunken balance."]],why:"Withdraw first each year, then apply the return<br>A: ("+money(B-W)+" × "+r2(1+r/100)+" − "+money(W)+") × "+r2(1-r/100)+" = "+money(Math.round(good))+"<br>B: ("+money(B-W)+" × "+r2(1-r/100)+" − "+money(W)+") × "+r2(1+r/100)+" = "+money(Math.round(bad))+"<br>Difference: "+money(a)};
  },
  function(){
    var C=pick([60000,80000,100000]),S=pick([50000,60000]),G=pick([0,20000,30000]),need=S-G,a=r2(C/need);
    return{t:"num",q:"You spend "+money(S)+" a year. CPP, OAS and pensions cover "+money(G)+". You keep "+money(C)+" in cash and short-term bonds. How many years of withdrawals does that cover without selling stocks?",a:a,tol:0.01,
      hints:G?[[r2(C/S),"Only "+money(need)+" a year comes from savings."]]:[[C,"Divide by the yearly withdrawal."]],why:(G?"From savings: "+money(S)+" − "+money(G)+" = "+money(need)+" a year<br>":"All "+money(S)+" a year comes from savings<br>")+money(C)+" ÷ "+money(need)+" = "+fmt(a)+" years"};
  },
  function(){
    return choice("With no withdrawals or deposits, does the order of yearly returns change where you end up?","No: the growth factors multiply in any order",
      [["Yes: bad years first is always worse","Only once money flows in or out. 0.8 × 1.2 = 1.2 × 0.8."],["Yes: bad years first is better","The result is identical in either order."]],
      "Growth factors multiply, and 0.8 × 1.2 = 1.2 × 0.8<br>Order matters only when you add or withdraw money<br>In retirement you withdraw, so early losses do lasting damage");
  },
  function(){
    return choice("When is sequence risk greatest?","In the years just before and after you retire",
      [["In your 30s","Small balances and decades to recover: a crash then barely matters."],["Late in retirement","By then most withdrawals are done; a crash affects fewer years."]],
      "Your balance is biggest then<br>And you're starting to sell from it to live on<br>Many people hold more bonds and cash around then");
  }
]},

"wd-ann":{name:"Annuities",gens:[
  function(){
    var P=pick([100000,200000,300000]),p=pick([6,6.5,7]),a=r2(P*p/100);
    return{t:"num",q:"An insurer quotes a "+p+"% payout rate on a life annuity: each year you get "+p+"% of what you paid, for life. You pay "+money(P)+". What's the yearly income?",a:a,pre:"$",
      hints:[[r2(P*0.04),"That's 4%. Use the quoted "+p+"%."]],why:"payout rate × price<br>"+money(P)+" × "+p+"% = "+money(a)+" a year, as long as you live"};
  },
  function(){
    var p=pick([5,6,6.5,7,8]),a=r2(100/p);
    return{t:"num",q:"A life annuity pays "+p+"% of the price each year. After how many years have the payments added up to what you paid? (Ignore interest.)",a:a,tol:0.05,
      hints:[[p,"Divide 100% by "+p+"% a year."]],why:"Each year pays back "+p+"% of the price<br>100 ÷ "+p+" = "+fmt(a)+" years<br>Live longer and you come out ahead"};
  },
  function(){
    var P=pick([200000,400000]),p=pick([6,6.5,7]),a=r2(P*(p-4)/100);
    return{t:"num",q:"You have "+money(P)+". A life annuity pays "+p+"% a year; the 4% rule would give 4%. How much more yearly income does the annuity give at first?",a:a,pre:"$",
      hints:[[r2(P*p/100),"That's the annuity's total. Subtract 4% of "+money(P)+"."]],why:"Annuity: "+money(P)+" × "+p+"% = "+money(r2(P*p/100))+"<br>4% rule: "+money(P)+" × 4% = "+money(P*0.04)+"<br>"+money(a)+" more. The trade-off: the money is gone, and most annuities aren't raised for inflation"};
  },
  function(){
    return choice("How can a life annuity pay more than a safe withdrawal rate from your own savings?","Money from people who die early pays people who live long",
      [["Insurers take more investment risk","Annuity money is mostly in safe bonds."],["It's a government subsidy","It's pooling, like insurance (Unit 26)."]],
      "Mortality pooling: money from those who die early pays those who live long<br>It's insurance against living long<br>You don't need to plan to age 100 alone, so you can spend more");
  },
  function(){
    return choice("What's the main risk of a standard (non-indexed) life annuity?","Inflation shrinks what the fixed payment buys",
      [["It can run out before you die","A life annuity pays for life, however long."],["The payment drops after bad markets","The payment is fixed by contract."]],
      "The payment is fixed for life, but prices rise<br>At 3% inflation it buys about 26% less after 10 years<br>Indexed annuities exist but start lower");
  }
]},

"la-vec":{name:"Vectors",gens:[
  function(){
    var a=[pick([1,2,3,4]),pick([5,6,7]),pick([-2,0,3])],b=[pick([2,4,6]),pick([-3,1,2]),pick([4,5,8])],k=pick([0,1,2]),a2=a[k]+b[k],nm=["first","second","third"][k];
    return{t:"num",q:"What's the "+nm+" entry of <b>a + b</b>?",src:"const a = ["+a.join(", ")+"];\nconst b = ["+b.join(", ")+"];",a:a2,
      hints:[[a[k]*b[k],"Adding vectors adds entry by entry: "+a[k]+" + "+b[k]+"."]].filter(function(h){return h[0]!==a2}),why:"Add entry by entry, like zipping two arrays:<br>a + b = ["+a.map(function(x,i){return x+b[i]}).join(", ")+"]<br>The "+nm+" entry: "+a[k]+" + "+b[k]+" = "+a2};
  },
  function(){
    var v=[pick([10,20,25]),pick([5,8,12]),pick([3,4,15])],c=pick([2,3,10]),k=pick([0,1,2]),a=v[k]*c;
    return{t:"num",q:"You hold <b>v</b> shares of three stocks. You scale every holding by "+c+". How many shares of the "+["first","second","third"][k]+" stock do you hold now?",src:"const v = ["+v.join(", ")+"];\nconst scaled = v.map(x => x * "+c+");",a:a,
      hints:[[v[k]+c,"Scaling multiplies each entry by "+c+"."]],why:"Scaling multiplies every entry by "+c+":<br>"+c+" × v = ["+v.map(function(x){return x*c}).join(", ")+"]<br>The "+["first","second","third"][k]+" stock: "+v[k]+" × "+c+" = "+a};
  },
  function(){
    var c=pick([[3,4,5],[6,8,10],[5,12,13],[8,15,17],[9,12,15]]);
    return{t:"num",q:"What's the length of the vector <b>["+c[0]+", "+c[1]+"]</b>? (Its distance from the origin.)",a:c[2],
      fig:{k:"chain",nodes:[c[0]+"² + "+c[1]+"²",String(c[0]*c[0]+c[1]*c[1]),"?"],ops:["add","√"]},
      hints:[[c[0]+c[1],"Not the sum: use Pythagoras, √("+c[0]+"² + "+c[1]+"²)."]],why:"Square: "+c[0]+"² = "+(c[0]*c[0])+", "+c[1]+"² = "+(c[1]*c[1])+"<br>Add: "+(c[0]*c[0])+" + "+(c[1]*c[1])+" = "+(c[2]*c[2])+"<br>√"+(c[2]*c[2])+" = "+c[2]};
  },
  function(){
    return choice("Which of these additions makes sense?","[1, 2, 3] + [4, 5, 6]",
      [["[1, 2, 3] + [4, 5]","Vectors must have the same length to add entry by entry."],["[1, 2] + [3, 4, 5, 6]","The lengths don't match, so there's nothing to pair up."]],
      "Vectors add entry by entry<br>So each entry needs a partner: the same number of entries<br>Only [1, 2, 3] + [4, 5, 6] pairs up: [5, 7, 9]");
  }
]},

"la-dot":{name:"Dot products",gens:[
  function(){
    var a=[pick([1,2,3]),pick([-1,2,4]),pick([0,3,5])],b=[pick([2,4,5]),pick([1,3,-2]),pick([1,2,6])],d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    return{t:"num",q:"What's <b>a · b</b> (the dot product)?",src:"const a = ["+a.join(", ")+"];\nconst b = ["+b.join(", ")+"];",a:d,
      hints:[[a[0]+a[1]+a[2]+b[0]+b[1]+b[2],"Multiply matching entries, then add the products."]].filter(function(h){return h[0]!==d}),
      why:("Multiply pairs: "+a.map(function(x,i){return x+" × "+b[i]+" = "+x*b[i]}).join(", ")+"<br>Add: "+a.map(function(x,i){return x*b[i]}).join(" + ").replace(/\+ -/g,"− ")+" = "+d).replace(/× -([\d.]+)/g,"× (−$1)").replace(/-(\d)/g,"−$1")};
  },
  function(){
    var w=pick([[0.5,0.3,0.2],[0.6,0.3,0.1],[0.4,0.4,0.2]]),r=[pick([6,8,10]),pick([2,3,4]),pick([-5,0,12])],a=r2(w[0]*r[0]+w[1]*r[1]+w[2]*r[2]);
    return{t:"num",q:"A portfolio has weights <b>w</b> and the assets return <b>r</b> (in %). What's the portfolio's return? (w · r)",src:"const w = ["+w.join(", ")+"];  // weights\nconst r = ["+r.join(", ")+"];  // returns, %",a:a,post:"%",tol:0.01,
      hints:[[r2((r[0]+r[1]+r[2])/3),"That's a plain average. Weight each return: w · r."]],why:("Multiply pairs: "+w.map(function(x,i){return x+" × "+r[i]+" = "+fmt(r2(x*r[i]))}).join(", ")+"<br>Add: "+fmt(a)+"%").replace(/× -([\d.]+)/g,"× (−$1)").replace(/-(\d)/g,"−$1")};
  },
  function(){
    var q=[pick([2,3,5]),pick([1,4]),pick([10,12])],p=[pick([1.5,2.5,4]),pick([3,6]),pick([0.5,0.75])],a=r2(q[0]*p[0]+q[1]*p[1]+q[2]*p[2]);
    return{t:"num",q:"<b>qty</b> holds how many of each item you buy; <b>price</b> their prices. What's the total bill? (qty · price)",src:"const qty   = ["+q.join(", ")+"];\nconst price = ["+p.join(", ")+"];",a:a,pre:"$",
      hints:[[r2(q[0]+q[1]+q[2]),"Multiply each quantity by its price first."]],why:"Multiply pairs: "+q.map(function(x,i){return x+" × "+money(p[i])+" = "+money(r2(x*p[i]))}).join(", ")+"<br>Add: "+money(a)};
  },
  function(){
    var w1=pick([0.5,0.45,0.6]),w2=pick([0.2,0.25,0.3]),a=r2(1-w1-w2);
    return{t:"num",q:"Portfolio weights must add up to 1. Two are "+w1+" and "+w2+". What's the third?",a:a,tol:0.001,
      hints:[[r2(w1+w2),"That's the two together. The third is 1 minus that."]],why:"The weights must add up to 1<br>1 − "+w1+" − "+w2+" = "+a};
  }
]},

"la-mat":{name:"Matrices",gens:[
  function(){
    var M=[[pick([1,2,3]),pick([0,1,4])],[pick([2,5]),pick([-1,3])]],v=[pick([2,3,4]),pick([1,5])],k=pick([0,1]),a=M[k][0]*v[0]+M[k][1]*v[1];
    return{t:"num",q:"What's the "+["first","second"][k]+" entry of <b>M × v</b>?",src:"const M = [["+M[0].join(", ")+"],\n           ["+M[1].join(", ")+"]];\nconst v = ["+v.join(", ")+"];",a:a,
      hints:[[M[0][k]*v[0]+M[1][k]*v[1],"Use row "+(k+1)+" of M, not column "+(k+1)+"."],[M[k][0]*v[0],"Include both products in the row."]].filter(function(h){return h[0]!==a}),
      why:"Entry "+(k+1)+" comes from row "+(k+1)+": ["+M[k].join(", ")+"]<br>Row · v = "+M[k][0]+" × "+v[0]+" + "+M[k][1]+" × "+v[1]+"<br>= "+(M[k][0]*v[0])+" + "+(M[k][1]*v[1])+" = "+a};
  },
  function(){
    var S=[["boom",pick([20,25]),pick([2,3])],["normal",pick([7,8]),pick([3,4])],["crash",pick([-30,-25,-35]),pick([5,6,8])]],w=pick([[0.6,0.4],[0.8,0.2],[0.5,0.5]]),k=pick([0,1,2]),a=r2(S[k][1]*w[0]+S[k][2]*w[1]);
    return{t:"num",q:"Each row of <b>R</b> is a scenario's returns (%) for stocks and bonds. <b>w</b> is your mix. What's your return in the "+S[k][0]+" scenario? (That entry of R × w.)",
      src:"//          stocks bonds\nconst R = [["+S[0][1]+", "+S[0][2]+"],   // boom\n           ["+S[1][1]+", "+S[1][2]+"],    // normal\n           ["+S[2][1]+", "+S[2][2]+"]];  // crash\nconst w = ["+w.join(", ")+"];",a:a,post:"%",tol:0.01,
      hints:[[S[k][1],"That's stocks alone. Weight both: "+w[0]+" × "+S[k][1]+" + "+w[1]+" × "+S[k][2]+"."]],why:("The "+S[k][0]+" row · w:<br>"+w[0]+" × "+S[k][1]+" = "+fmt(r2(w[0]*S[k][1]))+"<br>"+w[1]+" × "+S[k][2]+" = "+fmt(r2(w[1]*S[k][2]))+"<br>Add: "+fmt(a)+"%").replace(/× -([\d.]+)/g,"× (−$1)").replace(/-(\d)/g,"−$1")};
  },
  function(){
    var m=pick([3,4,12,250]),n=pick([2,5,10]);
    return{t:"num",q:"A matrix has "+m+" rows and "+n+" columns. You multiply it by a vector with "+n+" entries. How many entries does the result have?",a:m,
      hints:[[n,"Each row gives one dot product: one entry per row."]],why:"Each row gives one dot product<br>"+m+" rows, so "+m+" entries<br>("+m+"×"+n+") × ("+n+") → ("+m+")"};
  },
  function(){
    return choice("Can you multiply a matrix with 3 rows and 2 columns by a vector with 3 entries?","No: the vector needs 2 entries, one per column",
      [["Yes: the rows match the vector","It's columns that must match: each row (2 numbers) is dotted with the vector."],["Yes, always","Shapes must line up: columns of M = length of v."]],
      "Each row has 2 numbers (one per column)<br>A row can only be dotted with a vector of the same length<br>So the vector needs 2 entries, not 3");
  }
]},

"la-sys":{name:"Solving two equations",gens:[
  function(){
    var T=pick([10000,20000,50000]),b=pick([2,3,4]),s=pick([8,9,10]),R=pick([5,6,7]),a=r2(T*(R-b)/(s-b));
    return{t:"num",q:"You have "+money(T)+" to split between bonds ("+b+"%) and stocks ("+s+"%). How much goes in stocks for an expected return of "+R+"% overall?",a:a,pre:"$",tol:1,
      fig:{k:"table",title:"x in stocks, y in bonds",rows:[["All the money","x + y = "+fmt(T)],["The return","" +(s/100).toFixed(2)+"x + "+(b/100).toFixed(2)+"y = "+fmt(T*R/100)]]},
      hints:[[r2(T*R/s),"Both equations must hold: x + y = "+fmt(T)+" too."]],why:"Substitute y = "+fmt(T)+" − x into the return equation<br>x = "+fmt(T)+" × ("+R+" − "+b+") ÷ ("+s+" − "+b+")<br>= "+fmt(T)+" × "+(R-b)+" ÷ "+(s-b)+" = "+money(a)};
  },
  function(){
    var x=pick([5,7,12,15]),y=pick([2,3,4]),S=x+y,D=x-y;
    return{t:"num",q:"x + y = "+S+" and x − y = "+D+". What's x?",a:x,
      hints:[[S,"Add the equations: the y's cancel, leaving 2x = "+(S+D)+"."]],why:"Add the equations: the y's cancel<br>2x = "+S+" + "+D+" = "+(S+D)+"<br>x = "+x+" (and y = "+S+" − "+x+" = "+y+")"};
  },
  function(){
    var pa=pick([20,30,40]),pb=pick([10,15,25]),X=3*pa+2*pb,Y=pa+pb;
    return{t:"num",q:"3 shares of A and 2 of B cost "+money(X)+". 1 share of A and 1 of B cost "+money(Y)+". What's one share of A?",a:pa,pre:"$",
      hints:[[pb,"That's B. A = "+fmt(X)+" − 2 × "+fmt(Y)+"."]],why:"Double the second: 2A + 2B = "+money(2*Y)+"<br>Subtract it from the first: A = "+fmt(X)+" − "+fmt(2*Y)+" = "+money(pa)+"<br>Then B = "+fmt(Y)+" − "+fmt(pa)+" = "+money(pb)};
  },
  function(){
    return choice("Two equations graph as two parallel lines. How many solutions does the system have?","None",
      [["One","One solution is where two lines cross. Parallel lines never cross."],["Infinitely many","That's when the two lines are the same line."]],
      "Each equation is a line; a solution is where they cross<br>Parallel lines never cross: no solution<br>(Crossing lines: one solution. The same line: infinitely many.)");
  }
]},

"la-cov":{name:"Diversification in matrix form",gens:[
  function(){
    var w=pick([0.5,0.6,0.7]),s1=pick([16,18,20]),s2=pick([5,6,8]),p=pick([-0.2,0,0.2,0.5]),a=r2(Math.sqrt(w*w*s1*s1+(1-w)*(1-w)*s2*s2+2*w*(1-w)*p*s1*s2));
    return{t:"num",q:"Stocks: volatility "+s1+"%. Bonds: "+s2+"%. Correlation "+p+". You hold "+Math.round(w*100)+"% stocks. What's the portfolio's volatility? (σ² = w₁²σ₁² + w₂²σ₂² + 2w₁w₂ρσ₁σ₂, then √)",a:a,post:"%",tol:0.05,
      hints:[[r2(w*s1+(1-w)*s2),"That's the weighted average, only right when ρ = 1."]],why:"w₁²σ₁² = "+w+"² × "+s1+"² = "+fmt(r2(w*w*s1*s1))+"<br>w₂²σ₂² = "+r2(1-w)+"² × "+s2+"² = "+fmt(r2((1-w)*(1-w)*s2*s2))+"<br>2w₁w₂ρσ₁σ₂ = 2 × "+w+" × "+r2(1-w)+" × "+(p<0?"(−"+(-p)+")":p)+" × "+s1+" × "+s2+" = "+fmt(r2(2*w*(1-w)*p*s1*s2)).replace("-","−")+"<br>√(sum) = "+fmt(a)+"%, less than the weighted average of "+fmt(r2(w*s1+(1-w)*s2))+"%"};
  },
  function(){
    var w=pick([0.4,0.6,0.8]),s1=pick([15,20]),s2=pick([5,10]),a=r2(w*s1+(1-w)*s2);
    return{t:"num",q:"Two assets with correlation exactly 1: volatilities "+s1+"% and "+s2+"%. "+Math.round(w*100)+"% in the first. What's the portfolio's volatility?",a:a,post:"%",tol:0.01,
      hints:[[r2((s1+s2)/2),"Weight by the holdings: "+w+" and "+r2(1-w)+"."]],why:"With ρ = 1 nothing cancels, so it's the weighted average<br>"+w+" × "+s1+" + "+r2(1-w)+" × "+s2+"<br>= "+fmt(r2(w*s1))+" + "+fmt(r2((1-w)*s2))+" = "+fmt(a)+"%"};
  },
  function(){
    var s=pick([10,16,20]),N=pick([2,4,9,16,25]),a=r2(s/Math.sqrt(N));
    return{t:"num",q:N+" assets, each with volatility "+s+"%, completely uncorrelated (ρ = 0). Equal weights. What's the portfolio's volatility?",a:a,post:"%",tol:0.02,
      hints:[[s,"Uncorrelated risks partly cancel: divide by √"+N+"."],[r2(s/N),"Divide by √"+N+", not "+N+"."]],why:"Uncorrelated, equal weights: divide by √N<br>√"+N+" = "+(N===2?"1.414":Math.sqrt(N))+"<br>"+s+" ÷ "+(N===2?"1.414":Math.sqrt(N))+(Math.abs(s/Math.sqrt(N)-a)<1e-9?" = ":" ≈ ")+fmt(a)+"%"};
  },
  function(){
    return choice("In a covariance matrix, what's on the diagonal (row i, column i)?","Each asset's variance (σ²)",
      [["Each asset's expected return","Returns go in a separate vector."],["The correlations, all equal to 1","Correlations of an asset with itself are 1, but the covariance matrix holds σ² there."]],
      "Diagonal: each asset's variance σ²<br>Off the diagonal: covariances ρσᵢσⱼ<br>Portfolio variance is wᵀΣw");
  }
]},

"cf-wacc":{name:"Cost of capital",gens:[
  function(){
    var E=pick([60,70,80]),D=100-E,rE=pick([9,10,12]),rD=pick([4,5,6]),t=pick([25,26.5]),a=r2(E/100*rE+D/100*rD*(1-t/100));
    return{t:"num",q:"A company is funded "+E+"% by equity and "+D+"% by debt (market values). Equity costs "+rE+"%, debt "+rD+"% before tax, and the tax rate is "+t+"%. What's the WACC?",a:a,post:"%",tol:0.02,
      fig:{k:"split",parts:[["Equity at "+rE+"%",E,"fc1"],["Debt at "+rD+"% × (1 − "+t/100+")",D,"fc2"]],u:"%",nopct:true},
      hints:[[r2(E/100*rE+D/100*rD),"Interest is tax-deductible: use "+rD+"% × (1 − "+t/100+") for debt."]],why:"Debt after tax: "+rD+"% × "+r4(1-t/100)+" = "+fmt(r4(rD*(1-t/100)))+"%<br>Equity part: "+E/100+" × "+rE+" = "+fmt(r2(E/100*rE))+"<br>Debt part: "+D/100+" × "+fmt(r4(rD*(1-t/100)))+" = "+fmt(r4(D/100*rD*(1-t/100)),4)+"<br>WACC ≈ "+fmt(a)+"%"};
  },
  function(){
    var rf=pick([3,3.5,4]),b=pick([0.8,1,1.2,1.5]),m=pick([5,5.5,6]),a=r2(rf+b*m);
    return{t:"num",q:"CAPM: cost of equity = risk-free rate + β × market risk premium. Risk-free "+rf+"%, β = "+b+", market risk premium "+m+"%. What's the cost of equity?",a:a,post:"%",tol:0.01,
      hints:[[r2((rf+m)*b),"Only the premium is scaled by β: "+rf+" + "+b+" × "+m+"."]],why:"β × premium: "+b+" × "+m+" = "+fmt(r2(b*m))+"<br>Add the risk-free rate: "+rf+" + "+fmt(r2(b*m))+" = "+fmt(a)+"%"};
  },
  function(){
    var rD=pick([5,6,7,8]),t=pick([25,30]),a=r2(rD*(1-t/100));
    return{t:"num",q:"A company borrows at "+rD+"%. Interest is tax-deductible and its tax rate is "+t+"%. What's its after-tax cost of debt?",a:a,post:"%",tol:0.01,
      hints:[[r2(rD*t/100),"That's the tax saved. The cost is what's left: "+rD+"% × (1 − "+t/100+")."]],why:"Tax saved on each dollar of interest: "+t+"%<br>Cost left: "+rD+"% × (1 − "+t/100+") = "+rD+" × "+r2(1-t/100)+" = "+fmt(a)+"%"};
  },
  function(){
    var N=pick([10,20,50]),P=pick([20,40,60]),D=pick([200,400,600]),E=N*P,a=r2(E/(E+D)*100);
    return{t:"num",q:"A company has "+N+" million shares at "+money(P)+" and "+money(D)+" million of debt. What % of its capital is equity? (Use market values.)",a:a,post:"%",tol:0.05,
      hints:[[r2(D/(E+D)*100),"That's the debt share. Equity is "+N+" × "+P+" = "+fmt(E)+" million."]],why:"Equity: "+N+"M × "+money(P)+" = $"+fmt(E)+"M<br>Total: "+fmt(E)+" + "+fmt(D)+" = $"+fmt(E+D)+"M<br>Equity share: "+fmt(E)+" ÷ "+fmt(E+D)+" = "+fmt(a)+"%"};
  },
  function(){
    return choice("A utility with a 7% WACC considers a risky venture into crypto mining. What discount rate should it use?","A higher rate that matches the venture's risk",
      [["Its 7% WACC","The WACC fits projects as risky as the company's average. This one is riskier."],["The risk-free rate","That would make almost any risky project look good."]],
      "The WACC fits projects as risky as the company's average<br>This venture is riskier, so it needs a higher rate<br>One company-wide rate makes risky projects look too good");
  }
]},

"cf-cash":{name:"Project cash flows",gens:[
  function(){
    var EBIT=pick([200,300,500]),t=pick([25,30]),Dp=pick([50,80,100]),Cx=pick([60,120,150]),W=pick([10,20,30]),a=r2(EBIT*(1-t/100)+Dp-Cx-W);
    return{t:"num",q:"A project's EBIT is "+money(EBIT)+"k; tax rate "+t+"%; depreciation "+money(Dp)+"k; capital spending "+money(Cx)+"k; working capital rises "+money(W)+"k. What's its free cash flow, in $k?",a:a,pre:"$",
      fig:{k:"table",title:"Free cash flow ($k)",rows:[["EBIT × (1 − tax)",r2(EBIT*(1-t/100))],["+ Depreciation",Dp,"sub"],["− Capital spending",-Cx,"sub neg"],["− Rise in working capital",-W,"sub neg"],["Free cash flow","?","total"]]},
      hints:[[r2(EBIT*(1-t/100)),"Add back depreciation (not cash), then subtract capex and the rise in working capital."]],why:"After-tax EBIT: "+EBIT+" × "+r2(1-t/100)+" = "+fmt(EBIT*(1-t/100))+"<br>Add back depreciation: + "+Dp+"<br>Subtract capex and working capital: − "+Cx+" − "+W+"<br>FCF = "+money(a)+"k"};
  },
  function(){
    var Dp=pick([20000,50000,100000]),t=pick([25,30]),a=Dp*t/100;
    return{t:"num",q:"A machine is depreciated "+money(Dp)+" a year. Depreciation isn't cash, but it cuts taxable income. At a "+t+"% tax rate, how much tax does it save each year?",a:a,pre:"$",
      hints:[[Dp*(1-t/100),"The saving is the tax on the depreciation: "+fmt(Dp)+" × "+t+"%."]],why:"Depreciation lowers taxable income by "+money(Dp)+"<br>Tax saved: "+money(Dp)+" × "+t+"% = "+money(a)};
  },
  function(){
    var C=pick([100000,250000,500000]),S=pick([0,10000,50000]),n=pick([5,10]),a=(C-S)/n;
    return{t:"num",q:"Equipment costs "+money(C)+", lasts "+n+" years and can be sold for "+money(S)+" at the end. Straight-line depreciation per year?",a:a,pre:"$",
      hints:S?[[C/n,"Subtract the "+money(S)+" salvage value first."]]:[[C,"Spread it over "+n+" years."]],why:"Amount to spread: "+money(C)+" − "+money(S)+" = "+money(C-S)+"<br>Per year: "+money(C-S)+" ÷ "+n+" = "+money(a)};
  },
  function(){
    var X=pick([50000,80000,120000]);
    return choice("You already paid "+money(X)+" for a market study about a new product. Deciding whether to launch, how should that "+money(X)+" count?","Ignore it: it's spent whatever you decide",
      [["Subtract it from the project's NPV","It's a sunk cost: it doesn't change with your decision."],["Add it to the first year's costs","It's already gone; only future, incremental cash flows count."]],
      "The study is already paid for, launch or not<br>Only cash flows that change with the decision count<br>Sunk costs never do");
  },
  function(){
    var X=pick([300000,500000,800000]);
    return choice("A project would use land the company already owns. The land could be sold for "+money(X)+". How should the project treat it?","Count the "+money(X)+" as a cost: it's given up",
      [["As free: the company already owns it","Using it means not selling it. That's an opportunity cost."],["At what the company paid for it years ago","The old price is sunk. What matters is what you give up today."]],
      "Using the land means not selling it<br>So the project gives up "+money(X)+"<br>That opportunity cost counts as a real cost");
  }
]},

"cf-rank":{name:"Choosing projects",gens:[
  function(){
    var C=pick([50000,120000,200000]),A=pick([20000,25000,40000]),a=r2(C/A);
    return{t:"num",q:"A project costs "+money(C)+" and returns "+money(A)+" a year. What's its payback period, in years?",a:a,tol:0.01,
      hints:[[r2(A/C),"Flip it: cost ÷ yearly cash."]],why:"Steady cash: cost ÷ yearly cash<br>"+money(C)+" ÷ "+money(A)+" = "+fmt(a)+" years"};
  },
  function(){
    var f=pick([[30,40,50],[20,50,60],[40,40,80]]),C=100,cum=0,y=0;while(cum+f[y]<C){cum+=f[y];y++}var a=r2(y+(C-cum)/f[y]);
    return{t:"num",q:"A project costs $100k. Cash flows: "+f.map(function(x,i){return "year "+(i+1)+" $"+x+"k"}).join(", ")+". What's the payback period, in years?",a:a,tol:0.01,
      fig:{k:"bars",items:f.map(function(x,i){return["Year "+(i+1),x]}),u:"",lw:60},
      hints:[[y+1,"Payback falls partway through year "+(y+1)+": "+y+" + "+(C-cum)+" ÷ "+f[y]+"."]],why:"After "+y+" years: $"+cum+"k<br>Still need "+C+" − "+cum+" = $"+(C-cum)+"k of year "+(y+1)+"'s $"+f[y]+"k<br>"+y+" + "+(C-cum)+" ÷ "+f[y]+" = "+fmt(a)+" years"};
  },
  function(){
    var C=pick([100,200,400]),pv=pick([1.1,1.25,0.9,1.4])*C,a=r2(pv/C);
    return{t:"num",q:"A project costs $"+C+"k. Its future cash flows are worth $"+fmt(pv)+"k in present value. What's its profitability index (PV ÷ cost)? 2 decimals.",a:a,tol:0.005,
      hints:[[r2(pv-C),"That's the NPV. The index is a ratio: "+fmt(pv)+" ÷ "+C+"."]],why:"PV ÷ cost: "+fmt(pv)+" ÷ "+C+" = "+fmt(a)+"<br>"+(a>1?"Above 1, so the NPV is positive":"Below 1, so the NPV is negative")};
  },
  function(){
    var C=pick([1000,2000]),A=pick([600,1200]),B=pick([700,1300]),r=pick([8,10]),a=r2(-C+A/(1+r/100)+B/Math.pow(1+r/100,2));
    return{t:"num",q:"A project costs "+money(C)+" now and pays "+money(A)+" in year 1 and "+money(B)+" in year 2. At a "+r+"% cost of capital, what's its NPV? (Type − if negative.)",a:a,pre:"$",tol:0.5,
      hints:[[A+B-C,"Discount each year: "+A+" ÷ "+r2(1+r/100)+" + "+B+" ÷ "+r2(1+r/100)+"²."]],why:("Year 1: "+fmt(A)+" ÷ "+r2(1+r/100)+" = "+fmt(r2(A/(1+r/100)))+"<br>Year 2: "+fmt(B)+" ÷ "+r4(Math.pow(1+r/100,2))+" = "+fmt(r2(B/Math.pow(1+r/100,2)))+"<br>NPV = −"+fmt(C)+" + "+fmt(r2(A/(1+r/100)))+" + "+fmt(r2(B/Math.pow(1+r/100,2)))+" = "+money(a)).replace("= -$","= −$")};
  },
  function(){
    return choice("You can do only one of two projects. A: IRR 20%, NPV $110k. B: IRR 15%, NPV $180k. Same cost of capital. Which adds more value?","B: the higher NPV",
      [["A: the higher IRR","IRR is a rate, not an amount. NPV says how many dollars of value each adds."],["Either: both beat the cost of capital","Both are good, but you can only pick one. Pick the bigger NPV."]],
      "Only one can go ahead, so pick the one that adds more value<br>NPV measures value in dollars: B adds $180k vs $110k<br>IRR is a rate and can favour smaller projects");
  }
]},

"cf-lev":{name:"Leverage and capital structure",gens:[
  function(){
    var roa=pick([8,10,12]),rD=pick([4,5,6]),de=pick([0.5,1,2]),a=r2(roa+(roa-rD)*de);
    return{t:"num",q:"Ignoring taxes: a company earns "+roa+"% on its assets, borrows at "+rD+"%, and has "+de+" of debt for every $1 of equity. What's its return on equity? (ROE = ROA + (ROA − r_D) × D/E)",a:a,post:"%",tol:0.01,
      hints:[[roa,"Debt magnifies the return: add the spread, "+roa+" − "+rD+", times D/E."]],why:"Spread: "+roa+" − "+rD+" = "+(roa-rD)+"<br>Magnified: "+(roa-rD)+" × "+de+" = "+fmt(r2((roa-rD)*de))+"<br>ROE = "+roa+" + "+fmt(r2((roa-rD)*de))+" = "+fmt(a)+"%"};
  },
  function(){
    var roa=pick([1,2,3]),rD=pick([5,6]),de=pick([1,2]),a=r2(roa+(roa-rD)*de);
    return{t:"num",q:"Bad year: assets earn only "+roa+"%. Debt costs "+rD+"% and D/E = "+de+". What's the return on equity? (Type − if negative.)",a:a,post:"%",tol:0.01,
      hints:[[roa,"When assets earn less than the debt costs, leverage hurts: ("+roa+" − "+rD+") × "+de+"."]],why:"Spread: "+roa+" − "+rD+" = −"+(rD-roa)+"<br>Magnified: −"+(rD-roa)+" × "+de+" = −"+(rD-roa)*de+"<br>ROE = "+roa+" − "+(rD-roa)*de+" = "+fmt(a).replace("-","−")+"%"};
  },
  function(){
    var D=pick([10,50,100]),rD=pick([5,6]),t=pick([25,30]),a=r2(D*rD/100*t/100);
    return{t:"num",q:"A company has $"+D+" million of debt at "+rD+"% and a "+t+"% tax rate. How much tax does the interest save each year, in $ millions?",a:a,pre:"$",tol:0.005,
      hints:[[r2(D*rD/100),"That's the interest. The saving is "+t+"% of it."]],why:"Interest: "+D+" × "+rD+"% = $"+fmt(r2(D*rD/100))+"M<br>Tax saved: "+fmt(r2(D*rD/100))+" × "+t+"% = $"+fmt(a)+"M"};
  },
  function(){
    var EBIT=pick([30,50,80]),I=pick([5,10,20]),a=r2(EBIT/I);
    return{t:"num",q:"EBIT is $"+EBIT+"M and interest is $"+I+"M. What's the interest coverage ratio (EBIT ÷ interest)?",a:a,tol:0.01,
      hints:[[r2(I/EBIT),"Flip it: EBIT on top."]],why:"EBIT ÷ interest<br>"+EBIT+" ÷ "+I+" = "+fmt(a)+"×"};
  },
  function(){
    return choice("With no taxes, bankruptcy costs or other frictions, how does swapping equity for debt change a company's total value?","It doesn't: it only splits the same cash flows differently",
      [["It raises it: debt is cheaper","Debt is cheaper, but it makes the equity riskier, so equity's cost rises to match."],["It lowers it: debt is risky","Without bankruptcy costs, risk is only moved around, not created."]],
      "Debt is cheaper, but it makes the equity riskier<br>Equity's cost rises by just enough to cancel out<br>That's Modigliani–Miller: total value is unchanged");
  }
]},

"cf-pay":{name:"Paying shareholders",gens:[
  function(){
    var D=pick([1,1.5,2.4,3]),P=pick([30,40,60,80]),a=r2(D/P*100);
    return{t:"num",q:"A stock pays "+money(D)+" a year in dividends and trades at "+money(P)+". What's the dividend yield?",a:a,post:"%",tol:0.01,
      hints:[[r2(P/D),"Dividend ÷ price, as a %."]],why:"Dividend ÷ price<br>"+D+" ÷ "+P+" = "+fmt(r4(D/P),4)+" = "+fmt(a)+"%"};
  },
  function(){
    var NI=pick([100,200,400]),Dv=pick([0.3,0.4,0.6])*NI,a=r2(Dv/NI*100);
    return{t:"num",q:"Net income is $"+NI+"M and dividends are $"+fmt(Dv)+"M. What's the payout ratio?",a:a,post:"%",tol:0.01,
      hints:[[r2(NI/Dv*100),"Dividends ÷ earnings."]],why:"Dividends ÷ earnings<br>"+fmt(Dv)+" ÷ "+NI+" = "+fmt(a)+"%"};
  },
  function(){
    var NI=pick([100,120,200]),N=pick([50,100]),B=pick([100,200]),P=pick([20,40]),n2=N-B/P,a=r2(NI/n2);
    return{t:"num",q:"Net income $"+NI+"M, "+N+"M shares. The company spends $"+B+"M buying back shares at "+money(P)+". Ignoring the interest the cash would have earned, what's the new EPS?",a:a,pre:"$",tol:0.005,
      hints:[[r2(NI/N),"That's EPS before. The buyback removes "+fmt(B/P)+"M shares."]],why:"Shares bought: "+B+" ÷ "+P+" = "+fmt(B/P)+"M<br>Shares left: "+N+" − "+fmt(B/P)+" = "+fmt(n2)+"M<br>EPS: "+NI+" ÷ "+fmt(n2)+" = "+money(a)+", up from "+money(r2(NI/N))};
  },
  function(){
    var P=pick([50,80]),D=pick([1,2]),a=P-D;
    return{t:"num",q:"A stock trades at "+money(P)+" just before paying a "+money(D)+" dividend. Ignoring taxes and other news, where should it open after the dividend?",a:a,pre:"$",
      hints:[[P,"The cash left the company, so each share is worth "+money(D)+" less."]],why:"The "+money(D)+" of cash leaves the company<br>Each share is worth "+money(D)+" less: "+money(P)+" − "+money(D)+" = "+money(a)};
  },
  function(){
    return choice("Ignoring taxes, a company returns $100M to shareholders by dividend or by buying back shares. Which leaves shareholders better off overall?","Neither: the same $100M leaves the company either way",
      [["The buyback: EPS goes up","EPS rises because there are fewer shares, but the company is worth $100M less."],["The dividend: it's real cash","A buyback is cash too, paid to those who sell."]],
      "Either way, $100M leaves the company<br>So the company is worth $100M less either way<br>Real differences come only from taxes, signals and flexibility");
  }
]},

"est-will":{name:"Wills and intestacy",gens:[
  function(){
    var E=pick([500000,800000,1100000,1400000]),n=pick([1,2,3]),f=n===1?1/2:1/3,a=Math.round(350000+(E-350000)*f);
    return{t:"num",q:"Ontario example, no will: a married spouse gets the first $350,000, then "+(n===1?"half":"a third")+" of the rest (with "+(n===1?"one child":n+" children")+"). The estate is "+money(E)+". How much does the spouse get?",a:a,pre:"$",tol:1,
      fig:{k:"split",parts:[["Spouse: first $350,000",350000,"fc1"],["The rest",E-350000,"fmuted"]],u:"$",total:"Estate"},
      hints:[[Math.round(E*f),"The spouse gets $350,000 first, then "+(n===1?"half":"a third")+" of what's left."],[350000,"Add the spouse's share of the remaining "+money(E-350000)+"."]],
      why:"The spouse gets the first $350,000<br>The rest: "+money(E)+" − $350,000 = "+money(E-350000)+"<br>Spouse's share of it: "+(n===1?"½":"⅓")+" × "+money(E-350000)+" = "+money(a-350000)+"<br>Total: $350,000 + "+money(a-350000)+" = "+money(a)};
  },
  function(){
    var E=pick([650000,950000,1250000]),n=pick([2,3,4]),a=Math.round((E-350000)*2/3/n);
    return{t:"num",q:"Same rules, "+n+" children: the spouse gets $350,000 plus a third of the rest; the children split the other two thirds equally. The estate is "+money(E)+". How much does each child get?",a:a,pre:"$",tol:1,
      hints:[[Math.round(E/n),"First take out the spouse's $350,000 and their third."],[Math.round((E-350000)*2/3),"That's all the children together. Split it "+n+" ways."]],
      why:"The rest after $350,000: "+money(E-350000)+"<br>The children share ⅔ of it: "+money(Math.round((E-350000)*2/3))+"<br>Each: "+money(Math.round((E-350000)*2/3))+" ÷ "+n+" = "+money(a)};
  },
  function(){
    return choice("In Ontario, someone dies with no will. Their common-law partner of 15 years: what do they inherit under the intestacy rules?","Nothing automatically: they'd have to go to court for support",
      [["The same as a married spouse","Ontario's intestacy rules only cover married spouses."],["Half the estate","There's no automatic share for a common-law partner."]],
      "Ontario's intestacy rules cover married spouses only<br>A common-law partner gets nothing automatically<br>A will is the fix (rules differ by province)");
  },
  function(){
    var c=pick([["Who carries out your will: gathering assets, paying debts and taxes, and handing out what's left?","Your executor (in Ontario, the estate trustee)",[["Your lawyer, automatically","A lawyer can help, but you name the executor."],["The government","Only if nobody suitable applies."]]],
      ["Your children are 4 and 7. Where do you name who should raise them if you die?","In your will",[["In a power of attorney","Those cover you while you're alive but unable to decide."],["Nowhere: the court always decides","A court makes the final call, but your choice in the will carries a lot of weight."]]]]);
    return choice(c[0],c[1],c[2],"A will does three jobs:<br>says who gets what<br>names an executor (estate trustee)<br>names a guardian for minor children");
  }
]},

"est-tax":{name:"Taxes at death",gens:[
  function(){
    var A=pick([50000,100000,200000]),V=A+pick([100000,200000,400000]),a=(V-A)/2;
    return{t:"num",q:"At death you're treated as selling everything (a deemed disposition). Your non-registered shares cost "+money(A)+" and are worth "+money(V)+". Half of a capital gain is taxable. What's the taxable capital gain?",a:a,pre:"$",
      hints:[[V/2,"The gain is value minus cost: "+fmt(V)+" − "+fmt(A)+"."],[V-A,"Only half of a capital gain is taxable."]],why:"Gain: "+money(V)+" − "+money(A)+" = "+money(V-A)+"<br>Half is taxable: "+money(a)};
  },
  function(){
    var G=pick([200000,300000,500000]),t=pick([45,50,53]),a=r2(G/2*t/100);
    return{t:"num",q:"A "+money(G)+" capital gain is triggered at death. Half is taxable, at a "+t+"% marginal rate. How much tax?",a:a,pre:"$",
      hints:[[r2(G*t/100),"Only half of the gain is taxed."]],why:"Half is taxable: "+money(G)+" × ½ = "+money(G/2)+"<br>Tax: "+money(G/2)+" × "+t+"% = "+money(a)};
  },
  function(){
    var B=pick([300000,500000,800000]),t=pick([40,45,48]),a=B*t/100;
    return{t:"num",q:"A RRIF of "+money(B)+" goes to adult children, not a spouse. The whole balance is income on the final tax return, taxed at an average of about "+t+"%. How much tax?",a:a,pre:"$",
      hints:[[B/2*t/100,"RRIF money isn't a capital gain: all of it is income."]],why:"All of a RRIF is income, not a capital gain<br>Tax: "+money(B)+" × "+t+"% = "+money(a)};
  },
  function(){
    return choice("Which account usually creates the biggest tax bill at death, if there's no spouse to roll it to?","The RRSP or RRIF: the whole balance counts as income",
      [["The TFSA","TFSA balances pass tax-free (only growth after death is taxable)."],["A non-registered account","Only the gains are taxed, and only half of them."]],
      "RRSP/RRIF: the whole balance is income on the final return<br>Capital gains: only half is taxable<br>TFSA: tax-free");
  },
  function(){
    return choice("You leave your RRSP to your spouse. What happens to the tax?","It rolls into their RRSP or RRIF and is taxed later, when they withdraw",
      [["It's all taxed on your final return","That's what happens without a spouse (or eligible dependent)."],["It's tax-free forever","It's deferred, not forgiven."]],
      "Left to a spouse, the RRSP rolls into their plan<br>No tax now: it's deferred, not forgiven<br>They pay it as they withdraw, or at their death");
  }
]},

"est-prob":{name:"Probate and beneficiaries",gens:[
  function(){
    var E=pick([300000,500000,850000,1200000]),a=r2((E-50000)*0.015);
    return{t:"num",q:"Ontario's estate administration tax (probate): nothing on the first $50,000, then 1.5% of the rest. An estate going through probate is worth "+money(E)+". How much tax?",a:a,pre:"$",
      hints:[[r2(E*0.015),"The first $50,000 is free."]],why:"The first $50,000 is free: "+money(E)+" − $50,000 = "+money(E-50000)+"<br>1.5% of that: "+money(E-50000)+" × 0.015 = "+money(a)};
  },
  function(){
    var R=pick([200000,400000,600000]),a=r2(R*0.015);
    return{t:"num",q:"Your "+money(R)+" RRSP names your daughter as beneficiary, so it goes straight to her instead of through your estate. At Ontario's 1.5% probate rate, how much probate does that avoid?",a:a,pre:"$",
      hints:[[r2(R*0.15),"1.5% is 0.015, not 0.15."]],why:"The RRSP skips the estate, so no probate on it<br>Probate avoided: "+money(R)+" × 0.015 = "+money(a)+"<br>(Income tax on the RRSP is still owed.)"};
  },
  function(){
    return choice("Which of these passes outside your estate, avoiding probate?","An RRSP with a named beneficiary",
      [["A non-registered account in your name alone","It goes through your estate under your will."],["Your car, left to a friend in your will","Anything distributed by the will goes through the estate."]],
      "A named beneficiary means the RRSP is paid straight to them<br>So it never enters the estate and skips probate<br>Anything handed out by the will goes through the estate");
  },
  function(){
    return choice("To avoid probate, a parent adds an adult child to their investment account as a joint owner. What's the main risk?","The child's creditors or a divorce could reach the money, and siblings may fight over it",
      [["None: it's the standard way to avoid probate","It can backfire: the child legally co-owns it."],["The account becomes taxable to the child","Tax stays with the parent in most cases. The legal risks are the issue."]],
      "A joint owner legally co-owns the account<br>Their creditors or ex-spouse may reach it, and siblings may dispute it<br>That can cost far more than 1.5% probate");
  }
]},

"est-home":{name:"Homes, cottages and the tax bill",gens:[
  function(){
    var A=pick([150000,200000,300000]),V=A+pick([300000,400000,600000]),t=pick([50,53]),a=r2((V-A)/2*t/100);
    return{t:"num",q:"A family cottage cost "+money(A)+" and is worth "+money(V)+" at death. It isn't your principal residence. Half the gain is taxable at "+t+"%. How much tax is owed?",a:a,pre:"$",
      hints:[[r2((V-A)*t/100),"Only half the gain is taxable."],[r2(V/2*t/100),"Tax the gain, not the whole value: "+fmt(V)+" − "+fmt(A)+"."]],why:"Gain: "+money(V)+" − "+money(A)+" = "+money(V-A)+"<br>Half is taxable: "+money((V-A)/2)+"<br>Tax: "+money((V-A)/2)+" × "+t+"% = "+money(a)};
  },
  function(){
    var A=pick([150000,200000]),R=pick([30000,50000,80000]),V=pick([550000,650000]),a=V-A-R;
    return{t:"num",q:"A cottage cost "+money(A)+". You later spent "+money(R)+" on a new wing (a capital improvement, which adds to its cost base). It's worth "+money(V)+". What's the capital gain?",a:a,pre:"$",
      hints:[[V-A,"Improvements add to the cost base: subtract the "+money(R)+" too."]],why:"Cost base: "+money(A)+" + "+money(R)+" = "+money(A+R)+"<br>Gain: "+money(V)+" − "+money(A+R)+" = "+money(a)};
  },
  function(){
    var G=pick([400000,600000,900000]);
    return choice("Your family home, designated as your principal residence for every year you owned it, has gained "+money(G)+". How much capital gains tax is owed at death?","$0",
      [[money(G*0.25),"That's what an ordinary half-taxable gain might cost. The principal residence exemption removes it."],[money(G*0.5),"The principal residence exemption covers the whole gain."]],
      "Designated for every year owned, so the whole gain is exempt<br>Tax owed: $0<br>(A family can designate one property per year.)");
  },
  function(){
    return choice("You own a home and a cottage. Only one can be your principal residence for a given year. Which should you usually designate?","Whichever has the bigger gain per year owned",
      [["Always the home you live in most","You can designate any property you ordinarily inhabit, including a cottage."],["Whichever is worth more","Value doesn't matter: the exemption shelters gains, so pick the bigger gain per year."]],
      "The exemption shelters gains, year by year<br>So use it on the property gaining the most each year<br>Divide each gain by the years owned and compare");
  }
]},

"est-share":{name:"Fair shares and gifts",gens:[
  function(){
    var T=pick([1200000,1500000,1800000]),n=3,C=pick([300000,400000]),a=Math.round(T/n-C);
    return{t:"num",q:"Your estate is worth "+money(T)+" in total, including a cottage worth "+money(C)+" that goes to one of your "+n+" children. To keep it equal, how much cash should that child get on top of the cottage?",a:a,pre:"$",tol:1,
      hints:[[Math.round(T/n),"That's each child's equal share. The cottage counts toward it."]],why:"Equal share: "+money(T)+" ÷ "+n+" = "+money(Math.round(T/n))+"<br>The cottage counts toward it: "+money(Math.round(T/n))+" − "+money(C)+" = "+money(a)+" in cash"};
  },
  function(){
    var A=pick([20000,50000]),V=A+pick([30000,60000,100000]),a=(V-A)/2;
    return{t:"num",q:"While alive, you give your adult son stock worth "+money(V)+" that you bought for "+money(A)+". Gifting it counts as selling it at today's value. What's your taxable capital gain?",a:a,pre:"$",
      hints:[[0,"There's no gift tax, but a gift of appreciated property triggers your capital gain."],[V-A,"Only half of a capital gain is taxable."]],why:"A gift counts as a sale at today's value<br>Gain: "+money(V)+" − "+money(A)+" = "+money(V-A)+"<br>Half is taxable: "+money(a)};
  },
  function(){
    return choice("Does Canada have a gift tax or an inheritance tax?","No, but gifting or dying with appreciated assets counts as selling them",
      [["Yes: 40% on gifts above $10,000","That resembles the US system, not Canada's."],["Only on gifts to non-family","Canada has no gift tax at all."]],
      "No gift tax and no inheritance tax in Canada<br>But gifting or dying with assets that grew counts as selling them<br>So the gain is taxed on your return");
  },
  function(){
    return choice("When should you review your will and beneficiary designations?","After big life changes: marriage, separation, a child, a move to another province",
      [["Only once, when you write it","Life changes can make an old will wrong, or partly invalid."],["Every year, by law","There's no legal requirement; review it when life changes."]],
      "Marriage, separation, children or a move can make an old will wrong<br>Review the will and beneficiary designations after each one<br>(An RRSP's designation usually beats the will for that account.)");
  }
]}

};

/* ---------- units and lessons ---------- */
var UNITS=[
{id:"pct",title:"Percentages",blurb:"The language of prices, returns and fees.",lessons:[

{id:"pct-1",title:"Percent means out of 100",skill:"pct-convert",steps:[
  {t:"read",html:"<p>Percents are everywhere in money: <b>13% sales tax</b>, a <b>5% raise</b>, a fund that <b>returned 7%</b>.</p><p><b>Per cent</b> means <b>per hundred</b>. 25% means 25 out of every 100.</p><p>Drag the slider. The grid has 100 squares; the coloured ones are the percent.</p>",widget:"grid"},
  {t:"read",html:"<p>The same amount can be written three ways:</p><p>• As a <b>percent</b>: 25%<br>• As a <b>fraction</b>: 25/100, which is 1/4<br>• As a <b>decimal</b>: 0.25 (twenty-five hundredths)</p><p>Calculators and spreadsheets use the decimal, so you'll switch between them a lot. Two rules do it:</p><p>• Decimal → percent: <b>multiply by 100</b><br>• Percent → decimal: <b>divide by 100</b></p>",
    fig:{k:"table",title:"One amount, three ways",rows:[["Percent","25%"],["Fraction","1/4"],["Decimal","0.25"]]}},
  {t:"read",html:"<p><b>Decimal → percent.</b> Multiplying by 100 moves the decimal point two places to the right.</p>"
    +we("Write 0.07 as a percent",["Multiply by 100: 0.07 × 100 = 7. (The point moves two places right: 0.07 → 7.)","Add the % sign: <b>7%</b>"])
    +we("Write 0.5 as a percent",["Multiply by 100: 0.5 × 100 = 50","Answer: <b>50%</b>. (Half of something is 50% of it.)"]),
    code:"const pct = 0.07 * 100; // 7"},
  {t:"choice",q:"Which percent is the same as the decimal <b>0.07</b>?",opts:["7%","70%","0.07%","0.7%"],a:0,
    fb:{1:"0.07 × 100 = 7, not 70. Move the point two places right.",2:"0.07 is the decimal. Multiply by 100 to get the percent.",3:"Move the point two places right, not one."},
    why:"0.07 × 100 = 7, so 7%"},
  {t:"read",html:"<p><b>Percent → decimal.</b> Dividing by 100 moves the decimal point two places to the left.</p>"
    +we("Write 45% as a decimal",["Drop the % sign: 45","Divide by 100: 45 ÷ 100 = <b>0.45</b>"])
    +we("Write 3% as a decimal",["Divide by 100: 3 ÷ 100 = <b>0.03</b>","Careful: not 0.3. The point moves two places: 3 → 0.3 → 0.03."]),
    code:"const dec = 3 / 100; // 0.03"},
  {t:"num",q:"Write <b>8%</b> as a decimal.",a:0.08,hints:[[0.8,"Move the point two places left: 8 → 0.8 → 0.08."],[800,"Percent to decimal: divide by 100, don't multiply."]],why:"8 ÷ 100 = 0.08"},
  {t:"read",html:"<p>Percents can be <b>bigger than 100</b>. 100% is the whole thing; 150% is one and a half times it. A house that doubled in price is worth 200% of what you paid.</p>"
    +we("Write 150% as a decimal",["Divide by 100: 150 ÷ 100 = <b>1.5</b>","So 150% of something means 1.5 times it"]),
    fig:{k:"bars",items:[["100%",100],["150%",150,"fc2"]],u:"%",dp:0}},
  {t:"num",q:"Write <b>250%</b> as a decimal.",a:2.5,hints:[[25,"Divide by 100: move the point two places left."],[0.25,"Too far: 250 ÷ 100 = 2.5."]],why:"250 ÷ 100 = 2.5: two and a half times."},
  {t:"read",html:"<p><b>Fraction → percent.</b> A fraction like 3/4 means 3 divided by 4. So: divide, then multiply by 100.</p>"
    +we("Write 1/4 as a percent",["Divide top by bottom: 1 ÷ 4 = 0.25","Multiply by 100: 0.25 × 100 = <b>25%</b>"]),
    fig:{k:"grid",n:25,cap:"1 of every 4 squares = 25 of every 100"}},
  {fig:{k:"grid",n:75,cap:"3 of every 4 squares"},t:"num",q:"Write <b>3/4</b> as a percent.",a:75,post:"%",hints:[[0.75,"That's the decimal. Multiply by 100 to get the percent."],[34,"3/4 means 3 divided by 4."]],why:"Divide: 3 ÷ 4 = 0.75<br>Multiply by 100: 0.75 × 100 = 75%"},
  {t:"gen",n:3}
]},

{id:"pct-2",title:"A percent of a number",skill:"pct-of",steps:[
  {t:"read",html:"<p>“What's 20% of 50?” comes up all the time: tips, tax, discounts, how much of your pay goes to rent.</p><p>In math, the word <b>of</b> means <b>multiply</b>. So the recipe is:</p><p>1. Turn the percent into a decimal (÷ 100).<br>2. Multiply.</p>"
    +we("What is 20% of 50?",["20% as a decimal: 20 ÷ 100 = 0.20","Multiply: 0.20 × 50 = <b>10</b>"]),
    fig:{k:"chain",nodes:["50","10"],ops:["× 0.20"]},code:"const part = 0.20 * 50; // 10"},
  {t:"num",q:"What is <b>30% of 70</b>?",a:21,hints:[[2100,"Turn 30% into a decimal first: 0.30. Then 0.30 × 70."],[49,"That's what's left after taking 30% away. The question asks for the 30% itself."]],why:"30% as a decimal: 0.30<br>Multiply: 0.30 × 70 = 21"},
  {t:"read",html:"<p>A shortcut for doing it in your head: <b>10%</b> of anything is easy. Just divide by 10 (move the point one place left). Then build other percents from it.</p>"
    +we("What is 15% of $80?",["10% of 80: move the point one place left: 8","5% is half of 10%: half of 8 is 4","15% = 10% + 5% = 8 + 4 = <b>$12</b>"]),
    fig:{k:"chain",nodes:["80","8","12"],ops:["÷ 10","+ half"],note:"10%, then add 5%"}},
  {t:"num",q:"What is <b>10% of 240</b>?",a:24,hints:[[2.4,"Move the point one place left, not two."]],why:"10% means divide by 10: 240 ÷ 10 = 24"},
  {t:"num",q:"A $60 meal. You leave a 15% tip. How much is the tip alone?",a:9,pre:"$",hints:[[69,"That's the meal plus the tip. The question asks for the tip alone."],[0.9,"10% of 60 is 6, not 0.6."]],why:"10% of $60 = $6<br>5% is half of that: $3<br>15% = $6 + $3 = $9"},
  {t:"read",html:"<p><b>Adding</b> a percent (like tax) or <b>taking one off</b> (like a sale) is two steps: find the percent, then add or subtract it.</p>"
    +we("$80 plus 13% tax",["Tax: 0.13 × 80 = $10.40","Total: 80 + 10.40 = <b>$90.40</b>","Shortcut: 80 × 1.13 = $90.40. (The 1 keeps the price, the 0.13 adds the tax.)"])
    +we("$80 with 25% off",["Discount: 0.25 × 80 = $20","Sale price: 80 − 20 = <b>$60</b>","Shortcut: you pay 75%, so 80 × 0.75 = $60"]),
    code:"const withTax = 80 * 1.13; // 90.4\nconst onSale  = 80 * 0.75; // 60"},
  {t:"num",q:"A $200 item plus 13% tax. What's the total you pay?",a:226,pre:"$",hints:[[26,"That's just the tax. Add it to the $200."]],why:"Tax: 0.13 × 200 = $26<br>Total: 200 + 26 = $226 (or 200 × 1.13)"},
  {t:"num",q:"A $120 coat is 25% off. What's the sale price?",a:90,pre:"$",hints:[[30,"That's the discount. Subtract it from $120."],[150,"A discount lowers the price: subtract the 25%."]],why:"Discount: 0.25 × 120 = $30<br>Sale price: 120 − 30 = $90 (or 120 × 0.75)"},
  {t:"read",html:"<p>One more trick: you can <b>swap</b> the numbers. x% of y is always the same as y% of x.</p>"
    +we("What is 8% of 50?",["Awkward as written, so swap: 8% of 50 = 50% of 8","50% means half: half of 8 = <b>4</b>"])},
  {t:"num",q:"What is <b>4% of 25</b>? Try the swap.",a:1,hints:[[100,"Swap it: 4% of 25 = 25% of 4. 25% is a quarter."]],why:"Swap: 4% of 25 = 25% of 4<br>25% is a quarter: 4 ÷ 4 = 1"},
  {t:"gen",n:4}
]},

{id:"pct-3",title:"Percent change",skill:"pct-change",steps:[
  {t:"read",html:"<p>A stock goes from $40 to $50. It's up $10, but is that a lot? It depends where it started: $10 on $40 is big, $10 on $1,000 is tiny.</p><p><b>Percent change</b> measures the change compared with the starting value:</p><p><span class='f'>percent change = (new − old) ÷ old</span></p><p>Always divide by where you <b>started</b>.</p>",
    code:"const change = (newPrice - oldPrice) / oldPrice;"},
  {t:"read",html:we("A stock goes from $40 to $50. Percent change?",["Change: new − old = 50 − 40 = 10","Divide by the start: 10 ÷ 40 = 0.25","As a percent: 0.25 × 100 = <b>+25%</b>"]),
    fig:{k:"numline",lo:30,hi:60,ticks:[30,40,50,60],m:[[40,"$40"],[50,"$50","fdot2"]],jumps:[[40,50,"+$10"]]}},
  {t:"num",q:"A stock goes from <b>$50</b> to <b>$60</b>. What's the percent change?",a:20,post:"%",
    hints:[[10,"That's the change in dollars. Divide it by the starting price, $50."],[16.67,"You divided by the new price. Divide by where it started: 10 ÷ 50."]],why:"Change: 60 − 50 = 10<br>Divide by the start: 10 ÷ 50 = 0.20<br>As a percent: +20%"},
  {t:"read",html:"<p>When something <b>falls</b>, the change is negative, so the percent change is negative too.</p>"
    +we("A stock falls from $50 to $40. Percent change?",["Change: 40 − 50 = −10","Divide by the start: −10 ÷ 50 = −0.20","<b>−20%</b>: a 20% drop"])
    +"<p>Notice: the same $10 move is <b>+25%</b> going up from $40 but only <b>−20%</b> going down from $50, because the starting point is different.</p>",
    fig:{k:"bars",items:[["$40 → $50",25,"fgood"],["$50 → $40",-20]],u:"%",dp:0}},
  {t:"num",q:"A price falls from <b>$80</b> to <b>$60</b>. What's the percent change? (Use − for a drop.)",a:-25,post:"%",
    hints:[[25,"It fell, so the answer is negative."],[-33.33,"You divided by the new price. Divide by where it started, $80."],[-20,"That's the dollar change. Divide it by $80."]],why:"Change: 60 − 80 = −20<br>Divide by the start: −20 ÷ 80 = −0.25<br>As a percent: −25%"},
  {t:"choice",q:"Rent goes from $1,500 to $1,620. By what percent did it rise?",opts:["8%","7.4%","12%","120%"],a:0,
    fb:{1:"That's 120 ÷ 1,620: you divided by the new rent.",2:"Check the division: 120 ÷ 1,500 = 0.08.",3:"$120 is the dollar increase. Divide it by $1,500."},why:"Change: 1,620 − 1,500 = 120<br>Divide by the start: 120 ÷ 1,500 = 0.08 = 8%"},
  {t:"read",html:"<p>Going <b>backwards</b> is a classic trap: you know the new price and the percent, and want the old price.</p>"
    +we("After a 25% rise, a price is $150. What was it before?",["The new price is the old price × 1.25, so old × 1.25 = 150","Undo the × by dividing: old = 150 ÷ 1.25 = <b>$120</b>","Check: 25% of 120 is 30, and 120 + 30 = 150 ✓"])
    +"<p>The wrong way: 150 − 25% of 150 = $112.50. The 25% was of the <i>old</i> price, not the new one.</p>",
    fig:{k:"chain",nodes:["old","$150"],ops:["× 1.25"],back:"÷ 1.25 to go back"},code:"const oldPrice = 150 / 1.25; // 120"},
  {t:"num",q:"After a 10% raise, a salary is <b>$55,000</b>. What was it before the raise?",a:50000,pre:"$",hints:[[49500,"Taking 10% off $55,000 doesn't undo it: the 10% was of the old salary. Divide by 1.10."]],why:"New = old × 1.10<br>So old = 55,000 ÷ 1.10 = $50,000<br>Check: 10% of 50,000 is 5,000, and 50,000 + 5,000 = 55,000 ✓"},
  {t:"gen",n:4}
]},

{id:"pct-4",title:"Ups and downs don't cancel",skill:"pct-chain",steps:[
  {t:"read",html:"<p>A neat way to handle percent changes is a <b>multiplier</b>: the number you multiply by.</p><p><span class='f'>multiplier = 1 + the change as a decimal</span></p><p>A rise of 10% is × 1.10 (keep all of it, plus 10%). A drop of 10% is × 0.90 (keep 90%).</p>",
    fig:{k:"table",title:"Change → multiplier",rows:[["+50%","× 1.5"],["+10%","× 1.1"],["−10%","× 0.9"],["−50%","× 0.5"]]},code:"const up10 = 1 + 0.10;   // 1.1\nconst down10 = 1 - 0.10; // 0.9"},
  {t:"num",q:"What's the multiplier for a <b>20% drop</b>?",a:0.8,hints:[[0.2,"That's the size of the drop. You keep 1 − 0.20."],[1.2,"That's a 20% rise. For a drop, subtract: 1 − 0.20."]],why:"1 − 0.20 = 0.8: after a 20% drop you keep 80%."},
  {t:"choice",q:"A stock drops <b>50%</b>, then rises <b>50%</b>. Where does it end up?",opts:["Back where it started","Down 25%","Up 25%","Down 50%"],a:1,
    fb:{0:"Try it with $100: −50% gives $50. Then +50% of $50 is $25, so you end at $75.",2:"Try it with $100: −50% gives $50, then +50% gives $75.",3:"The rise does help: $50 + 50% = $75."},
    why:"$100 → $50 → $75. The 50% gain was on a smaller amount."},
  {t:"read",html:"<p>Changes one after another <b>multiply</b>. They don't add.</p>"
    +we("−50% then +50%, starting at $100",["After −50%: 100 × 0.5 = $50","After +50%: 50 × 1.5 = $75","In one step: 0.5 × 1.5 = 0.75, so you keep 75%: <b>down 25%</b>"]),
    fig:{k:"chain",nodes:["$100","$50","$75"],ops:["× 0.5","× 1.5"]},code:"let p = 100;\np *= 0.5; // -50% → 50\np *= 1.5; // +50% → 75"},
  {fig:{k:"chain",nodes:["$100","?","?"],ops:["+10%","−10%"]},t:"num",q:"A price rises <b>10%</b>, then falls <b>10%</b>. What's the overall percent change? (Use − for a drop.)",a:-1,post:"%",hints:[[0,"Try $100: +10% gives $110. Then −10% of $110 is $11, not $10."]],why:"Multipliers: 1.1 and 0.9<br>Multiply: 1.1 × 0.9 = 0.99<br>You keep 99%: a 1% drop"},
  {t:"choice",q:"An investment grows <b>20%</b> one year and <b>30%</b> the next. What's the total growth?",opts:["56%","50%","60%","25%"],a:0,
    fb:{1:"Percents in a row don't add. Multiply the multipliers: 1.2 × 1.3."},why:"Multiply: 1.2 × 1.3 = 1.56<br>1.56 means +56%"},
  {t:"read",html:"<p>This is why losses hurt so much: after a fall, you need a <b>bigger</b> percent gain to get back, because the gain is on a smaller amount.</p>"
    +we("After a 20% loss, what gain gets you back to even?",["Start with $100. After −20% you have $80","To get from $80 back to $100 you need +$20","As a percent of where you are now: 20 ÷ 80 = <b>25%</b>"])+"<p>Drag to see other losses:</p>",widget:"recover"},
  {t:"num",q:"An investment loses <b>40%</b>. What percent gain gets it back to where it started?",a:66.67,post:"%",tol:0.1,hints:[[40,"The gain is on a smaller amount, $60, so it has to be bigger than 40%."]],why:"$100 → $60<br>Back to $100 needs +$40<br>40 ÷ 60 ≈ 0.667 = 66.7%"},
  {t:"gen",n:3}
]},

{id:"pct-5",title:"Percentage points and fees",skill:"pct-points",steps:[
  {t:"read",html:"<p>When a <b>rate</b> changes (an interest rate, a tax rate), there are two ways to describe it.</p><p>Say a rate goes from 2% to 3%:</p><p>• In <b>percentage points</b>: just subtract. 3 − 2 = <b>1 point</b>.<br>• As a <b>percent change</b>: divide by where it started. 1 ÷ 2 = <b>50%</b> higher.</p><p>Both are true. Headlines and sales pitches pick whichever sounds better.</p>",
    fig:{k:"bars",items:[["Before",2],["After",3,"fc2"]],u:"%",dp:1,note:"+1 percentage point, but 50% higher"}},
  {t:"read",html:we("A mortgage rate goes from 4% to 5%",["In points: 5 − 4 = <b>1 percentage point</b>","As a percent change: 1 ÷ 4 = 0.25 = <b>25% higher</b>","So “up 1 point” and “up 25%” describe the same change. On a mortgage, 25% more interest is a lot."])},
  {t:"choice",q:"A rate goes from 5% to 6%. Which description is right?",opts:["Up 1 point, which is 20% higher","Up 1%, which is 1 point","Up 20 points","Up 6%"],a:0,
    fb:{1:"“Up 1%” would mean 5% × 1.01 = 5.05%. The rate went up 1 point, which is 20% higher.",2:"Points are a plain subtraction: 6 − 5 = 1.",3:"6% is the new rate, not the change."},
    why:"Points: 6 − 5 = 1<br>Percent change: 1 ÷ 5 = 20%"},
  {t:"num",q:"A savings rate goes from 1.5% to 4.5%. How many <b>percentage points</b> is that?",a:3,post:" pts",hints:[[200,"That's the percent change. Points are a plain subtraction."]],why:"4.5 − 1.5 = 3 points"},
  {t:"num",q:"Same change: 1.5% → 4.5%. What's the <b>percent change</b> in the rate?",a:200,post:"%",
    hints:[[3,"That's points. For percent change, divide by the starting rate: 3 ÷ 1.5."],[300,"The new rate is 300% <i>of</i> the old one. The <i>increase</i> is 200%."]],why:"Change: 3 points<br>Divide by the start: 3 ÷ 1.5 = 2<br>2 = +200%: the rate tripled"},
  {t:"read",html:"<p>Fees are another place where this matters. Funds charge a yearly fee as a percent of your money. If a fund earns 7% and charges 2%, you keep 5%.</p><p>A 2% fee sounds small, but compare it with what the fund <i>earns</i>:</p>"
    +we("A fund earns 7% and charges 2%. What share of the return does the fee take?",["Fee ÷ return: 2 ÷ 7 ≈ 0.29","≈ <b>29%</b> of your return goes to the fee, every year"]),
    fig:{k:"split",parts:[["You keep",5,"fc1"],["Fee",2,"fc2"]],u:"%",dp:0,total:"Fund earns",nopct:true}},
  {t:"num",q:"A fund earns 8% a year. The fee is 2%. What percent of the return do the fees take?",a:25,post:"%",hints:[[2,"That's the fee rate. Compare it with the return: 2 ÷ 8."],[6,"That's what you keep."]],why:"Fee ÷ return: 2 ÷ 8 = 0.25<br>25% of the return goes to fees"},
  {t:"gen",n:3}
]}

]},

{id:"grow",title:"Compound growth",blurb:"How money (and debt) snowballs.",lessons:[

{id:"grow-1",title:"Growth factors",skill:"grow-factor",steps:[
  {t:"read",html:"<p>Money changes by percents all the time: savings earn <b>4%</b>, rent goes up <b>3%</b>, a stock drops <b>10%</b>.</p><p>In Unit 1 you added a percent in two steps: find the percent, then add it. This lesson does it in <b>one multiply</b>, using a number called the <b>growth factor</b>. Everything else in this unit is built on it.</p>"},
  {fig:{k:"split",parts:[["What you had",100,"fc1"],["Growth",5,"fc2"]],u:"%",dp:0,total:"After: 105% = × 1.05",nopct:true},t:"read",html:"<p>After a <b>5% rise</b> you still have the 100% you started with, plus 5% more. That's 105%, which as a decimal is <b>1.05</b>.</p><p>So “add 5%” is the same as “multiply by 1.05”. That 1.05 is the <b>growth factor</b>.</p>"
    +we("Growth factor for a 5% rise",["Write 5% as a decimal: 5 ÷ 100 = 0.05","Add the 1 (the 100% you keep): 1 + 0.05 = <b>1.05</b>"]),
    code:"balance *= 1.05; // +5%"},
  {t:"choice",q:"What's the growth factor for a <b>rise of 8%</b>?",opts:["1.08","0.08","8","1.8"],a:0,
    fb:{1:"0.08 is the rate on its own. Add the 1 you keep: 1 + 0.08.",2:"8% is 0.08 as a decimal.",3:"8% is 0.08, so 1 + 0.08 = 1.08. 1.8 would be +80%."},why:"8% as a decimal: 0.08<br>Add the 1 you keep: 1 + 0.08 = 1.08"},
  {fig:{k:"split",parts:[["What's left",88,"fc1"],["Lost",12,"fc3"]],u:"%",dp:0,total:"After: 88% = × 0.88",nopct:true},t:"read",html:"<p>A <b>drop</b> works the same way, but you take the percent away from the 1.</p>"
    +we("Growth factor for a 12% drop",["Write 12% as a decimal: 0.12","Take it from the 1: 1 − 0.12 = <b>0.88</b>","You keep 88% of what you had"])
    +"<p>A factor <b>above 1</b> means growth. <b>Below 1</b> means shrinking.</p>",
    code:"balance *= 0.88; // -12%"},
  {t:"num",q:"What's the growth factor for a <b>6% drop</b>?",a:0.94,hints:[[1.06,"That's for a 6% rise. A drop is 1 − 0.06."],[0.06,"That's the size of the drop. You keep 1 − 0.06."],[0.4,"6% is 0.06, not 0.6."]],why:"6% as a decimal: 0.06<br>A drop, so take it from 1: 1 − 0.06 = 0.94"},
  {t:"read",html:"<p>You'll often see a factor and need the percent. Run the steps backwards: <b>subtract 1</b>, then <b>multiply by 100</b>.</p>"
    +we("What change does a factor of 1.035 mean?",["Subtract 1: 1.035 − 1 = 0.035","Multiply by 100: 0.035 × 100 = 3.5","Answer: a <b>3.5% rise</b>"])
    +we("What change does a factor of 0.9 mean?",["Subtract 1: 0.9 − 1 = −0.1","Multiply by 100: −10","Answer: a <b>10% drop</b> (negative means a drop)"])},
  {t:"num",q:"A growth factor of <b>1.045</b> means what percent change?",a:4.5,post:"%",hints:[[45,"Check the decimal: 0.045 is 4.5%."],[0.045,"That's the decimal. Multiply by 100 for the percent."],[104.5,"Subtract 1 first (the part you keep)."]],why:"Subtract 1: 1.045 − 1 = 0.045<br>Multiply by 100: 4.5%"},
  {t:"read",html:"<p>Now use it. To get the new amount, <b>multiply the old amount by the factor</b>.</p>"
    +we("$2,000 in savings grows 4% this year. What's the new balance?",["Growth factor: 1 + 0.04 = 1.04","New balance: 2,000 × 1.04 = <b>$2,080</b>","Check: 4% of 2,000 is $80, and 2,000 + 80 = $2,080 ✓"]),
    code:"let balance = 2000;\nbalance *= 1.04; // 2080"},
  {t:"num",q:"$5,000 grows <b>6%</b> this year. What's the new balance?",a:5300,pre:"$",hints:[[300,"That's the growth alone. The new balance includes the $5,000 you started with."],[5600,"6% is 0.06: the factor is 1.06."]],why:"Growth factor: 1.06<br>New balance: 5,000 × 1.06 = $5,300"},
  {t:"gen",n:3}
]},

{id:"grow-2",title:"Interest on interest",skill:"grow-simple",steps:[
  {t:"read",html:"<p>When you leave money in a savings account, the bank pays you <b>interest</b>: a percent of your balance, usually once a year in these lessons.</p><p>There are two ways it can be paid:</p><p>• <b>Simple interest</b>: the percent is always taken of the amount you <b>first put in</b>.<br>• <b>Compound interest</b>: the percent is taken of the balance <b>now</b>, which includes interest you've already earned.</p><p>Almost all real savings, investments and debts compound.</p>"},
  {t:"choice",q:"Guess first (no maths needed): $1,000 earns 10% a year, compounded, for 20 years. About how much do you end with?",opts:["$6,700","$3,000","$2,000","$20,000"],a:0,
    fb:{1:"That's simple interest: $100 a year for 20 years. Compounding also earns interest on the interest.",2:"That's just 10% × 10 years. It's more than that.",3:"Too high: that would need about 16% a year."},
    why:"1,000 × 1.1²⁰ ≈ $6,727<br>That's more than double the $3,000 simple interest gives. The rest of this lesson shows why."},
  {t:"read",html:"<p><b>Simple interest</b> pays the same dollar amount every year, because it's always a percent of the starting amount.</p>"
    +we("$1,000 earns 10% simple interest. What's the balance after 3 years?",["Interest each year: 10% of 1,000 = $100","3 years of interest: 3 × 100 = $300","Balance: 1,000 + 300 = <b>$1,300</b>"])},
  {t:"num",q:"$2,000 earns <b>5% simple interest</b>. What's the balance after <b>4 years</b>?",a:2400,pre:"$",hints:[[400,"That's the interest alone. Add the $2,000 you started with."],[2100,"That's one year. Each of the 4 years pays $100."]],why:"Interest each year: 5% of 2,000 = $100<br>4 years: 4 × 100 = $400<br>Balance: 2,000 + 400 = $2,400"},
  {fig:{k:"line",s:[[1000,1100,1210,1331,1464.1,1610.51,1771.56,1948.72,2143.59,2357.95,2593.74],[1000,1100,1200,1300,1400,1500,1600,1700,1800,1900,2000]],names:["Compound","Simple"],x:["Now","Year 10"],u:"$",dp:0,lo:1000,marks:[[0,10,"$2,594"],[1,10,"$2,000"]]},t:"read",html:"<p><b>Compound interest</b> multiplies the balance by the growth factor once a year. Each year's interest is a bit bigger, because it's paid on last year's interest too.</p>"
    +we("$1,000 earns 10% compounded. What's the balance after 3 years?",["Growth factor: 1.10","Year 1: 1,000 × 1.10 = $1,100","Year 2: 1,100 × 1.10 = $1,210 (interest $110: $10 of it is interest on interest)","Year 3: 1,210 × 1.10 = <b>$1,331</b>"]),
    code:"let b = 1000;\nfor (let year = 1; year <= 3; year++) {\n  b *= 1.10;\n}\n// b = 1331"},
  {fig:{k:"chain",nodes:["$2,000","$2,200","?"],ops:["× 1.10","× 1.10"]},t:"num",q:"$2,000 earns 10% <b>compounded</b>. What's the balance after <b>2 years</b>?",a:2420,pre:"$",hints:[[2400,"That's simple interest. Year 2 earns 10% of $2,200, not of $2,000."],[220,"That's year 2's interest alone. Add it to $2,200."]],why:"Year 1: 2,000 × 1.10 = $2,200<br>Year 2: 2,200 × 1.10 = $2,420"},
  {t:"read",html:"<p>Play with the rate and the years. The shaded gap between the lines is interest earned on interest. It's small at first and huge later.</p>",widget:"compound"},
  {t:"choice",q:"Simple interest grows by the same ___ each year. Compound interest grows by the same ___.",opts:["dollar amount; percent","percent; dollar amount","percent; percent","dollar amount; dollar amount"],a:0,
    why:"Simple: the same $100 every year, so a straight line.<br>Compound: the same 10% of a growing balance, so a curve that keeps getting steeper."},
  {t:"gen",n:3}
]},

{id:"grow-3",title:"The compound growth formula",skill:"grow-fv",steps:[
  {t:"read",html:"<p>Multiplying year by year works, but 30 years is a lot of steps. A short way to write “multiply by 1.10, three times” is <b>1.10<sup>3</sup></b>.</p><p>The small raised number is an <b>exponent</b>. It says how many times to multiply the number by itself.</p>"
    +we("What does 1.10<sup>3</sup> mean?",["Multiply 1.10 by itself 3 times: 1.10 × 1.10 × 1.10","= 1.331","So 3 years at 10% multiplies your money by 1.331"]),
    code:"Math.pow(1.10, 3); // 1.331"},
  {t:"read",html:"<p>That gives the formula for compound growth:</p><p><span class='f'>FV = P × (1 + r)<sup>n</sup></span></p><p>• <b>P</b>: what you start with (the principal)<br>• <b>r</b>: the yearly rate as a decimal<br>• <b>n</b>: the number of years<br>• <b>FV</b>: what it grows to (the future value)</p>"
    +we("$1,000 at 10% for 3 years",["P = 1,000, r = 0.10, n = 3","Growth factor: (1 + 0.10)<sup>3</sup> = 1.10<sup>3</sup> = 1.331","FV = 1,000 × 1.331 = <b>$1,331</b>. Same as going year by year."]),
    code:"const fv = p * Math.pow(1 + r, n);"},
  {t:"choice",q:"Which works out <b>$2,000</b> invested at <b>6%</b> a year for <b>15 years</b>?",opts:["2,000 × 1.06<sup>15</sup>","2,000 × 0.06<sup>15</sup>","2,000 × 1.06 × 15","2,000 × (1 + 0.06 × 15)"],a:0,
    fb:{1:"0.06 is the rate on its own. The factor is 1 + 0.06.",2:"That multiplies by 15 instead of compounding 15 times.",3:"That's simple interest: no interest on interest."},
    why:"P = 2,000, r = 0.06, n = 15<br>FV = 2,000 × (1 + 0.06)<sup>15</sup> = 2,000 × 1.06<sup>15</sup>"},
  {t:"read",html:"<p>You don't need to work out powers in your head. Questions here give you the factor, and you do one multiply.</p>"
    +we("1.07<sup>10</sup> ≈ 1.967. What does $3,000 grow to in 10 years at 7%?",["The factor is given: 1.07<sup>10</sup> ≈ 1.967","FV = 3,000 × 1.967 = <b>$5,901</b>","At 7%, money nearly doubles in 10 years"])},
  {t:"num",q:"1.05<sup>20</sup> ≈ 2.653. What does <b>$4,000</b> grow to in 20 years at 5%?",a:10612,pre:"$",tol:10,hints:[[8000,"That's simple interest. Use the factor: 4,000 × 2.653."],[1507.73,"That divides by the factor. Growing forward multiplies."]],why:"The factor is given: 2.653<br>FV = 4,000 × 2.653 = $10,612"},
  {fig:{k:"chain",nodes:["PV","FV"],ops:["× (1 + r)ⁿ"],back:"÷ (1 + r)ⁿ"},t:"read",html:"<p>Now run it <b>backwards</b>: you know what you want later, and ask what you need today. That's called <b>present value</b> (PV). Going forward multiplies, so going back <b>divides</b>:</p><p><span class='f'>PV = FV ÷ (1 + r)<sup>n</sup></span></p>"
    +we("1.06<sup>12</sup> ≈ 2.012. How much do you need today to have $20,000 in 12 years at 6%?",["Going back in time, so divide by the factor","PV = 20,000 ÷ 2.012 ≈ <b>$9,940</b>","Check: 9,940 × 2.012 ≈ 20,000 ✓"]),
    code:"const pv = fv / Math.pow(1 + r, n);"},
  {t:"num",q:"1.07<sup>10</sup> ≈ 1.967. How much do you need today to have <b>$10,000</b> in 10 years at 7%?",a:5083.88,pre:"$",tol:10,hints:[[19670,"That grows $10,000 forward. Divide to go back in time."]],why:"Going back in time, so divide<br>PV = 10,000 ÷ 1.967 ≈ $5,084"},
  {t:"gen",n:3}
]},

{id:"grow-4",title:"The Rule of 72",skill:"grow-72",steps:[
  {t:"read",html:"<p>A question that comes up a lot: <b>how long until my money doubles?</b></p><p>The exact answer needs logarithms (a later unit). But there's a shortcut that's close enough for everyday rates:</p><p><span class='f'>years to double ≈ 72 ÷ rate</span></p><p>Use the rate as a plain number: for 8%, use 8, not 0.08.</p>"},
  {fig:{k:"line",s:[[1,1.08,1.17,1.26,1.36,1.47,1.59,1.71,1.85,2,2.16,2.33,2.52,2.72,2.94,3.17,3.43,3.7,4]],x:["Now","18 yrs"],u:"×",dp:1,marks:[[0,9,"×2 at 9 yrs"],[0,18,"×4 at 18"]]},t:"read",html:we("At 8% a year, about how long until money doubles?",["72 ÷ 8 = 9","About <b>9 years</b>","Check: 1.08<sup>9</sup> ≈ 1.999, so it really is about double ✓"]),code:"const years = 72 / ratePct; // estimate"},
  {t:"read",html:"<p>Drag the rate. The shortcut stays close to the exact answer for everyday rates.</p>",widget:"doubling"},
  {t:"num",q:"At <b>6%</b> a year, about how many years until money doubles?",a:12,post:" years",hints:[[16.67,"Use 72, not 100."],[0.08,"Flip it: 72 ÷ 6."]],why:"Rule of 72: 72 ÷ rate<br>72 ÷ 6 = 12 years"},
  {t:"read",html:"<p>It works the other way too. If you know the years, divide 72 by the years to get the rate.</p>"
    +we("You want to double your money in 6 years. What yearly return do you need?",["Swap the roles: rate ≈ 72 ÷ years","72 ÷ 6 = <b>12%</b> a year"])},
  {t:"num",q:"You want to double your money in <b>8 years</b>. About what yearly return do you need?",a:9,post:"%",hints:[[12.5,"Use 72, not 100: 72 ÷ 8."]],why:"Rate ≈ 72 ÷ years<br>72 ÷ 8 = 9%"},
  {fig:{k:"chain",nodes:["$5,000","$10,000","$20,000","$40,000"],ops:["6 yrs","6 yrs","6 yrs"]},t:"read",html:"<p>Over a long time, money doubles again and again. Count the doublings, then multiply by 2 that many times.</p>"
    +we("About what does $5,000 grow to in 18 years at 12%?",["Doubling time: 72 ÷ 12 = 6 years","18 years ÷ 6 = 3 doublings","3 doublings: × 2 × 2 × 2 = × 8 (not × 3)","5,000 × 8 = <b>$40,000</b>"])},
  {t:"num",q:"About how much does <b>$10,000</b> grow to in <b>24 years</b> at 9%?",a:80000,pre:"$",
    hints:[[30000,"Three doublings is × 2 × 2 × 2 = × 8, not × 3."],[20000,"9% doubles every 8 years. 24 years is three doublings."]],why:"Doubling time: 72 ÷ 9 = 8 years<br>24 ÷ 8 = 3 doublings: × 8<br>10,000 × 8 = $80,000"},
  {t:"read",html:"<p>It works against you too. Anything that grows at a percent doubles the same way, including <b>debt</b> and <b>prices</b>.</p>"
    +we("Credit card debt at 24% that you don't pay. How long until it doubles?",["72 ÷ 24 = 3","About <b>3 years</b>"])},
  {t:"num",q:"A store card charges <b>18%</b> a year. If you pay nothing, about how many years until the debt doubles?",a:4,post:" years",hints:[[5.56,"Use 72, not 100: 72 ÷ 18."]],why:"72 ÷ 18 = 4 years"},
  {t:"gen",n:3}
]},

{id:"grow-5",title:"Inflation and real returns",skill:"grow-real",steps:[
  {t:"read",html:"<p><b>Inflation</b> means prices rise over time. At 3% inflation, groceries that cost $100 this year cost $103 next year.</p><p>So the same $100 bill buys a bit less each year. Drag the sliders to see how fast that adds up.</p>",widget:"inflation"},
  {fig:{k:"split",parts:[["Real return",1,"fc1"],["Inflation",3,"fc2"]],u:"%",dp:0,total:"Savings rate: 4%",nopct:true},t:"read",html:"<p>What matters is how much more you can <b>buy</b>, not how many dollars you have. That's your <b>real return</b>:</p><p><span class='f'>real return ≈ return − inflation</span></p>"
    +we("Savings pay 4% and inflation is 3%. Real return?",["Your money grows 4%","Prices grow 3%","Real return ≈ 4 − 3 = <b>about 1%</b>: you can buy 1% more than last year"]),
    code:"// the exact version:\nconst real = (1 + nominal) / (1 + inflation) - 1;\n// (1.04 / 1.03) - 1 ≈ 0.0097"},
  {t:"num",q:"An investment returns <b>7%</b> and inflation is <b>2.5%</b>. Roughly what's the real return?",a:4.5,post:"%",hints:[[9.5,"Inflation takes away from your return, so subtract it."]],why:"Real ≈ return − inflation<br>7 − 2.5 = 4.5%"},
  {t:"read",html:"<p>The real return can be <b>negative</b>. Your balance goes up, but prices go up faster, so you can buy less.</p>"
    +we("An account pays 1% and inflation is 3%. Real return?",["1 − 3 = <b>−2%</b>","Your dollars grew, but they buy about 2% less than a year ago"])},
  {t:"num",q:"A savings account pays <b>2%</b> and inflation is <b>5%</b>. Real return? (Type − for a negative.)",a:-3,post:"%",hints:[[3,"Your money grows slower than prices, so the real return is negative."],[7,"Subtract inflation: 2 − 5."]],why:"Real ≈ return − inflation<br>2 − 5 = −3%: you're losing buying power"},
  {t:"read",html:"<p>To see what a future amount is worth in <b>today's dollars</b>, undo the price rise: divide by the inflation growth factor. It's the same as present value from lesson 3.</p>"
    +we("Prices rise 2% a year for 10 years (1.02<sup>10</sup> ≈ 1.219). What is $1,000 then worth in today's dollars?",["Prices end up 1.219 times higher","Undo it by dividing: 1,000 ÷ 1.219 ≈ <b>$820</b>","So $1,000 then buys what $820 buys now"])},
  {t:"num",q:"Prices rise 4% a year for 10 years (1.04<sup>10</sup> ≈ 1.48). What is <b>$1,000</b> then worth in today's dollars?",a:675.68,pre:"$",tol:1.5,hints:[[1480,"That's how much prices grew. Your money buys less, so divide."],[600,"Close, but inflation compounds. Divide by the factor: 1,000 ÷ 1.48."]],why:"Prices end up 1.48 times higher<br>1,000 ÷ 1.48 ≈ $675.68"},
  {t:"choice",q:"Prices rise 3% a year. Using the Rule of 72, about how long until they double?",opts:["24 years","33 years","3 years","72 years"],a:0,fb:{1:"Use 72, not 100.",2:"Divide: 72 ÷ 3.",3:"Divide 72 by the rate: 72 ÷ 3."},why:"72 ÷ 3 = 24 years<br>After that, cash buys half what it does today"},
  {t:"gen",n:3}
]}

]},
{id:"alg",title:"Algebra: undoing a function",blurb:"Solve for the number you don't know: break-even, rates, prices.",lessons:[

{id:"alg-1",title:"Formulas are functions",skill:"alg-eval",steps:[
  {t:"read",html:"<p>Algebra is maths with <b>letters</b> standing in for numbers. In money problems it comes up two ways:</p><p>• You have a <b>formula</b> and plug numbers in (this lesson).<br>• You know the answer and need a missing number, by running the formula <b>backwards</b> (the rest of the unit).</p><p>As a programmer you already know the idea: a letter is just a variable name.</p>"},
  {fig:{k:"chain",nodes:["500, 320","180"],ops:["revenue − costs"],note:"Numbers go in, a number comes out"},t:"read",html:"<p>A formula is a <b>function</b>: numbers go in, a number comes out.</p><p><span class='f'>profit = revenue − costs</span></p>"
    +we("Revenue is $500 and costs are $320. What's the profit?",["Replace each name with its number: profit = 500 − 320","Work it out: <b>$180</b>"]),
    code:"function profit(revenue, costs) {\n  return revenue - costs;\n}\nprofit(500, 320); // 180"},
  {t:"read",html:"<p>When a formula has several operations, the <b>order</b> matters. It's the same order as in code:</p><p>1. Brackets first<br>2. Then × and ÷<br>3. Then + and −</p>"
    +we("3 + 4 × 5",["No brackets, so do × first: 4 × 5 = 20","Then +: 3 + 20 = <b>23</b> (not 35)"])
    +we("(3 + 4) × 5",["Brackets first: 3 + 4 = 7","Then ×: 7 × 5 = <b>35</b>"]),
    code:"3 + 4 * 5;   // 23\n(3 + 4) * 5; // 35"},
  {t:"num",q:"What's <b>10 − 2 × 3</b>?",a:4,hints:[[24,"Multiply first: 2 × 3 = 6, then 10 − 6."]],why:"× first: 2 × 3 = 6<br>Then −: 10 − 6 = 4"},
  {t:"read",html:"<p>Here's a real business formula. A <b>fixed cost</b> (like rent) is paid no matter how much you sell. A <b>unit cost</b> is paid for each thing you make.</p><p><span class='f'>profit = price × units − (fixed + unit cost × units)</span></p>"
    +we("A bakery sells 100 loaves at $4. Fixed costs are $150 and each loaf costs $1 to make.",["Revenue: 4 × 100 = $400","Costs (the brackets): 150 + 1 × 100 = 150 + 100 = $250","Profit: 400 − 250 = <b>$150</b>"])},
  {t:"num",q:"A lemonade stand sells 150 cups at $2. Fixed costs are $60, and each cup costs $0.50 to make.<br><br>profit = 2 × 150 − (60 + 0.5 × 150)<br><br>What's the profit?",a:165,pre:"$",
    hints:[[240,"You left out the cost of each cup: 0.5 × 150 = 75."],[225,"You left out the $60 fixed costs."],[315,"The minus applies to everything in the brackets: subtract 60 + 75 = 135."]],why:"Revenue: 2 × 150 = $300<br>Costs: 60 + 0.5 × 150 = 60 + 75 = $135<br>Profit: 300 − 135 = $165"},
  {fig:{k:"chain",nodes:["5","11"],ops:["f(x) = 2x + 1"]},t:"read",html:"<p>Maths writes functions like this: <span class='f'>f(x) = 2x + 1</span></p><p>• <b>f</b> is the function's name, <b>x</b> is its input.<br>• <b>2x</b> means 2 × x. (Maths leaves out the × sign next to a letter.)<br>• <b>f(5)</b> means “run f with x = 5”.</p>"
    +we("f(x) = 2x + 1. What is f(5)?",["Replace x with 5: 2 × 5 + 1","× first: 10 + 1 = <b>11</b>"]),
    code:"const f = x => 2 * x + 1;\nf(5); // 11"},
  {t:"choice",q:"What does <b>f(5)</b> return?",code:"function f(x) {\n  return 3 * x + 4;\n}",opts:["19","27","35","12"],a:0,
    fb:{1:"That's 3 × (5 + 4). Multiplication happens first: 3 × 5 = 15.",2:"That's 3 + 4 = 7, then × 5. Multiplication happens first.",3:"That adds 3 + 5 + 4. The * multiplies."},why:"Replace x with 5: 3 × 5 + 4<br>× first: 15 + 4 = 19"},
  {t:"read",html:"<p>One more formula you'll use: <b>simple interest</b> (from Unit 2), the interest on money that doesn't compound.</p><p><span class='f'>I = P × r × t</span></p><p>I is the interest, P the amount (principal), r the yearly rate as a decimal, t the years.</p>"
    +we("P = $1,000, r = 4%, t = 3 years. How much interest?",["Rate as a decimal: 4% = 0.04","Multiply: 1,000 × 0.04 × 3 = <b>$120</b>"])},
  {t:"num",q:"I = P × r × t. P = $3,000, r = 5%, t = 2 years. How much interest?",a:300,pre:"$",hints:[[30000,"Turn 5% into a decimal first: 0.05."],[150,"That's one year. Multiply by the 2 years."],[3300,"That's the balance. The question asks for the interest alone."]],why:"Rate as a decimal: 0.05<br>3,000 × 0.05 × 2 = $300"},
  {t:"gen",n:3}
]},

{id:"alg-2",title:"Undoing a function",skill:"alg-solve",steps:[
  {t:"read",html:"<p>Often you know the <b>answer</b> and want the <b>input</b>. “My phone bill was $45. How much data did I use?”</p><p>That's called <b>solving an equation</b>. An equation says two things are equal, like <b>x + 30 = 100</b>. x is the unknown number. Solving means finding it.</p><p>The trick: run the function <b>backwards</b>.</p>"},
  {t:"read",html:"<p>Every operation has an <b>opposite</b> that undoes it:</p><p>• + undoes −, and − undoes +<br>• × undoes ÷, and ÷ undoes ×</p><p>To get x alone, do the opposite of what was done to it.</p>"
    +we("x + 30 = 100",["30 was added to x","Undo it by subtracting 30: x = 100 − 30 = <b>70</b>","Check: 70 + 30 = 100 ✓"])
    +we("6x = 42",["6x means 6 × x","Undo × 6 by dividing: x = 42 ÷ 6 = <b>7</b>","Check: 6 × 7 = 42 ✓"])
    +we("x ÷ 4 = 9",["x was divided by 4","Undo it by multiplying: x = 9 × 4 = <b>36</b>"])},
  {t:"num",q:"Solve: <b>x + 45 = 120</b>",a:75,hints:[[165,"Undo + 45 by subtracting 45."]],why:"45 was added to x, so subtract it<br>x = 120 − 45 = 75"},
  {t:"num",q:"Solve: <b>4x = 96</b>",a:24,hints:[[384,"4x means 4 × x. Undo × 4 by dividing."],[92,"x is multiplied by 4, so divide, don't subtract."]],why:"4x means 4 × x, so divide<br>x = 96 ÷ 4 = 24"},
  {fig:{k:"chain",nodes:["x","3x","3x + 20"],ops:["× 3","+ 20"],back:"undo: − 20, then ÷ 3"},t:"read",html:"<p>With <b>two steps</b>, undo them in <b>reverse order</b>. It's like getting dressed: socks go on before shoes, but shoes come off first.</p>"
    +we("3x + 20 = 110",["Going forward, x was × 3, then + 20","Undo the last step first: 110 − 20 = 90","Then undo × 3: 90 ÷ 3 = <b>30</b>","Check: 3 × 30 + 20 = 110 ✓"]),
    code:"const f = x => 3 * x + 20;        // forward\nconst undo = y => (y - 20) / 3;   // backward: last step first\nundo(110); // 30"},
  {fig:{k:"balance",left:"5x + 15",right:"90"},t:"num",q:"Solve: <b>5x + 15 = 90</b>",a:15,hints:[[21,"Undo + 15 by subtracting 15, not adding."],[3,"Undo in reverse order: take away 15 first, then divide by 5."],[75,"Nearly. Now undo × 5: divide by 5."]],why:"Undo + 15: 90 − 15 = 75<br>Undo × 5: 75 ÷ 5 = 15"},
  {t:"read",html:"<p>Word problems work the same way. First write the equation, using x for the number you don't know. Then undo.</p>"
    +we("A taxi charges $4 plus $2 per km. Your fare was $24. How far did you go?",["Write it: 4 + 2x = 24, where x is the km","Undo + 4: 24 − 4 = 20 (the part paid per km)","Undo × 2: 20 ÷ 2 = <b>10 km</b>"])},
  {fig:{k:"balance",left:"20 + 5x",right:"45"},t:"num",q:"A phone plan costs $20 a month plus $5 per GB of data. Your bill was $45. How many GB did you use?",a:5,post:" GB",
    hints:[[9,"Take off the fixed $20 first, then divide by $5."],[13,"Subtract the $20, don't add it."],[25,"That's the data part of the bill. Divide by $5 per GB."]],why:"Write it: 20 + 5x = 45<br>Undo + 20: 45 − 20 = 25<br>Undo × 5: 25 ÷ 5 = 5 GB"},
  {t:"choice",q:"Which function undoes <b>f</b>?",code:"const f = x => 4 * x + 7;",opts:["y => (y - 7) / 4","y => y / 4 - 7","y => (y + 7) / 4","y => 4 * y - 7"],a:0,
    fb:{1:"That undoes × 4 first. Undo the last step (+ 7) first.",2:"Undo + 7 by subtracting 7.",3:"Undo × 4 by dividing by 4."},why:"f does × 4, then + 7<br>Undo in reverse: subtract 7, then divide by 4<br>Check: f(2) = 15, and (15 − 7) ÷ 4 = 2 ✓"},
  {t:"gen",n:4}
]},

{id:"alg-3",title:"Break-even",skill:"alg-breakeven",steps:[
  {t:"read",html:"<p>A business has two kinds of cost:</p><p>• <b>Fixed costs</b>: paid no matter what, like rent and software.<br>• <b>Unit costs</b>: paid for each thing it makes.</p><p>Each sale's price, minus its unit cost, is left over to pay the fixed costs. That leftover is called the sale's <b>contribution</b>.</p>"
    +we("A T-shirt sells for $25 and costs $10 to make. What does each sale contribute?",["Each sale brings in $25","$10 of it pays for making the shirt","25 − 10 = <b>$15</b> left to pay the fixed costs"])},
  {t:"num",q:"A mug sells for <b>$18</b> and costs <b>$6</b> to make. How much does each sale contribute toward fixed costs?",a:12,pre:"$",hints:[[24,"Subtract the cost to make it, don't add."],[18,"Some of the $18 pays for making the mug: 18 − 6."]],why:"18 − 6 = $12 a sale"},
  {t:"read",html:"<p>You <b>break even</b> when the contributions add up to the fixed costs. After that, every sale is profit.</p><p><span class='f'>units to break even = fixed ÷ (price − unit cost)</span></p>"
    +we("Fixed costs are $3,000 a month. Shirts sell for $25 and cost $10. How many to break even?",["Each sale contributes 25 − 10 = $15","Sales needed: 3,000 ÷ 15 = <b>200 shirts</b>","Check: revenue 200 × 25 = $5,000; costs 3,000 + 200 × 10 = $5,000 ✓"]),
    code:"const breakEven = fixed / (price - unitCost);\n// 3000 / (25 - 10) = 200"},
  {t:"read",html:"<p>Here's that shirt shop as a chart. Drag the sliders. Where the lines cross, you stop losing money.</p>",widget:"breakeven"},
  {t:"num",q:"A shop's fixed costs are <b>$2,400</b> a month. Hats sell for <b>$30</b> and cost <b>$14</b> to make. How many hats to break even?",a:150,post:" hats",
    hints:[[80,"You used the price. Each sale only contributes $30 − $14 = $16."],[171.43,"Divide by what each sale contributes: $30 − $14 = $16."]],why:"Each sale contributes: 30 − 14 = $16<br>2,400 ÷ 16 = 150 hats"},
  {t:"read",html:"<p>To reach a <b>profit target</b>, sales have to cover the fixed costs <b>and</b> the profit. Add them, then divide.</p>"
    +we("The shirt shop ($3,000 fixed, $15 per sale) wants $600 profit. How many shirts?",["Sales must cover: 3,000 + 600 = $3,600","3,600 ÷ 15 = <b>240 shirts</b>"])},
  {t:"num",q:"The hat shop ($2,400 fixed, $16 per sale) wants <b>$1,600 profit</b> a month. How many hats?",a:250,post:" hats",
    hints:[[100,"That covers the profit but not the fixed costs. Add them: 2,400 + 1,600."],[150,"That's just break-even. Sales also need to cover the $1,600."]],why:"Sales must cover: 2,400 + 1,600 = $4,000<br>4,000 ÷ 16 = 250 hats"},
  {t:"read",html:"<p>You can also ask: if I expect to sell a certain number, what <b>price</b> breaks even? Spread the fixed costs over the items, then add each item's own cost.</p>"
    +we("You expect to sell 200 items. Fixed costs are $1,000 and each costs $3 to make. What price breaks even?",["Fixed costs per item: 1,000 ÷ 200 = $5","Add the cost to make each: 5 + 3 = <b>$8</b>"])},
  {t:"num",q:"You expect to sell <b>300</b> items. Fixed costs are <b>$1,500</b> and each costs <b>$6</b> to make. What price breaks even?",a:11,pre:"$",hints:[[5,"That covers the fixed costs. Each item also has to cover its own $6."],[5.02,"Spread only the fixed costs over the 300 items, then add $6."]],why:"Fixed costs per item: 1,500 ÷ 300 = $5<br>Add the cost to make each: 5 + 6 = $11"},
  {t:"choice",q:"The shop's rent goes up. What happens to its break-even point?",opts:["It rises: it needs more sales","It falls: it needs fewer sales","It stays the same"],a:0,
    fb:{1:"Rent is a fixed cost. Bigger fixed costs take more sales to cover.",2:"Rent is a fixed cost, and the fixed costs are on top of the fraction."},why:"Rent is a fixed cost, the top of fixed ÷ contribution<br>Each sale still contributes the same, so it takes more sales"},
  {t:"gen",n:3}
]},

{id:"alg-4",title:"Rearranging formulas",skill:"alg-rearrange",steps:[
  {t:"read",html:"<p>A formula links several numbers. Sometimes the one you want isn't the one on its own.</p><p><b>Rearranging</b> means getting the letter you want alone on one side. The rule: whatever you do to one side, do to the other, so they stay equal (like a balance).</p>"
    +we("revenue = price × units. Solve for units.",["units is multiplied by price","Undo it: divide both sides by price","<b>units = revenue ÷ price</b>"]),
    code:"// one relationship, three functions\nconst revenue = (price, units) => price * units;\nconst units   = (revenue, price) => revenue / price;\nconst price   = (revenue, units) => revenue / units;"},
  {t:"num",q:"A stall took in <b>$1,200</b> selling scarves at <b>$15</b> each. How many scarves did it sell?",a:80,post:" scarves",hints:[[18000,"units = revenue ÷ price: divide."]],why:"units = revenue ÷ price<br>1,200 ÷ 15 = 80"},
  {t:"read",html:"<p>Investors use the <b>P/E ratio</b>: a share's price divided by the company's yearly earnings (profit) per share. A P/E of 20 means you pay $20 for each $1 of yearly profit.</p><p><span class='f'>P/E = price ÷ earnings</span></p>"
    +we("A stock costs $50 and its P/E is 10. What does it earn per share?",["earnings is the unknown, and price is divided by it","Multiply both sides by earnings: P/E × earnings = price","Divide both sides by P/E: earnings = price ÷ P/E","50 ÷ 10 = <b>$5</b> a share"])},
  {t:"num",q:"A stock's P/E is <b>20</b> and it earns <b>$3</b> a share. What's the share price?",a:60,pre:"$",hints:[[6.67,"Price is divided by earnings in the formula, so undo it by multiplying."],[0.15,"Price is divided by earnings in the formula, so undo it by multiplying."]],why:"P/E = price ÷ earnings<br>Multiply both sides by earnings: price = P/E × earnings<br>20 × 3 = $60"},
  {t:"read",html:"<p><b>Dividend yield</b> is the yearly dividend (cash paid to shareholders) as a percent of the share price.</p><p><span class='f'>yield = dividend ÷ price</span></p>"
    +we("A stock pays $2 a year. At what price is its yield 4%?",["Solve for price: multiply both sides by price, then divide both by yield","price = dividend ÷ yield","Yield as a decimal: 0.04","2 ÷ 0.04 = <b>$50</b>"])},
  {t:"num",q:"A stock pays <b>$1.50</b> a year. At what price is its dividend yield <b>3%</b>?",a:50,pre:"$",hints:[[0.05,"Turn the yield into a decimal first: 3% = 0.03."],[0.045,"price = dividend ÷ yield: divide by 0.03."]],why:"price = dividend ÷ yield<br>1.50 ÷ 0.03 = $50"},
  {fig:{k:"balance",left:"I",right:"P × r × t",op:"÷ (P × t) on both sides"},t:"read",html:"<p>Simple interest again: <span class='f'>I = P × r × t</span>. To find the rate, divide both sides by P × t:</p><p><span class='f'>r = I ÷ (P × t)</span></p>"
    +we("You earned $100 interest on $1,000 over 2 years. What yearly rate?",["P × t = 1,000 × 2 = 2,000","r = 100 ÷ 2,000 = 0.05","As a percent: <b>5%</b>"]),
    code:"const rate = interest / (principal * years);"},
  {t:"num",q:"You earned <b>$360</b> simple interest on <b>$3,000</b> over <b>3 years</b>. What yearly rate is that?",a:4,post:"%",
    hints:[[12,"That's the rate over all 3 years. Divide by the years too."],[0.04,"That's the decimal. Multiply by 100 for the percent."]],why:"P × t = 3,000 × 3 = 9,000<br>r = 360 ÷ 9,000 = 0.04<br>As a percent: 4%"},
  {t:"gen",n:4}
]},

{id:"alg-5",title:"When two plans cost the same",skill:"alg-plans",steps:[
  {t:"read",html:"<p>Gym A: <b>$50</b> to join, <b>$10</b> a visit. Gym B: <b>$200</b> to join, <b>$5</b> a visit.</p><p>Which is cheaper depends on how often you go. Drag the slider.</p>",widget:"plans"},
  {fig:{k:"balance",left:"50 + 10x",right:"200 + 5x"},t:"read",html:"<p>To find where they cost the same, write each cost with x = visits and set them <b>equal</b>. Then get the x's onto one side.</p>"
    +we("50 + 10x = 200 + 5x",["Take 5x from both sides: 50 + 5x = 200","Take 50 from both sides: 5x = 150","Divide by 5: x = <b>30 visits</b>","Below 30, A's low joining fee wins. Above 30, B's cheap visits win."]),
    code:"// where two lines cross\nconst visits = (feeB - feeA) / (perVisitA - perVisitB);\n// (200 - 50) / (10 - 5) = 30"},
  {t:"choice",q:"You'll go to the gym <b>50 times</b> this year. Which gym is cheaper?",opts:["Gym B","Gym A","They cost the same"],a:0,
    fb:{1:"Work out both: A = 50 + 10 × 50 = $550, B = 200 + 5 × 50 = $450.",2:"They only match at 30 visits."},why:"A: 50 + 10 × 50 = $550<br>B: 200 + 5 × 50 = $450<br>Past 30 visits, the cheaper visits win"},
  {t:"num",q:"Solve: <b>3x + 10 = x + 40</b>",a:15,hints:[[12.5,"Subtract x from both sides: 2x + 10 = 40."],[25,"Subtract 10 from both sides, don't add it."],[7.5,"Subtract x from both sides, giving 2x, not 4x."]],why:"Take x from both sides: 2x + 10 = 40<br>Take 10 from both sides: 2x = 30<br>Divide by 2: x = 15"},
  {t:"num",q:"Broker A charges nothing a year but $10 a trade. Broker B charges $120 a year and $4 a trade. At how many trades a year do they cost the same?",a:20,post:" trades",
    hints:[[12,"Compare what you save per trade: $10 − $4 = $6."],[8.57,"Subtract the per-trade fees: $10 − $4 = $6."]],why:"Set equal: 10x = 120 + 4x<br>Take 4x from both sides: 6x = 120<br>Divide by 6: x = 20 trades"},
  {t:"gen",n:3}
]}

]},
{id:"log",title:"Logarithms",blurb:"How many doublings? How many years? Logs count multiplications.",lessons:[

{id:"log-1",title:"Logs count multiplications",skill:"log-count",steps:[
  {t:"read",html:"<p>In Unit 2 you asked: “if money grows 7% a year, what does it become?” Often you want the reverse: <b>how many years</b> until it doubles? <b>How many times</b> did it double?</p><p>Those are questions about <b>how many times you multiplied</b>. A <b>logarithm</b> (log for short) is the tool that counts them.</p><p>Quick reminder: an exponent says how many times to multiply. 2<sup>3</sup> = 2 × 2 × 2 = 8.</p>"},
  {fig:{k:"tiles",items:["2","4","8"],grow:true,vals:[2,4,8],cap:"2 × 2 × 2 = 8: three 2s, so log₂ 8 = 3"},t:"read",html:"<p>A log asks: <b>how many times do I multiply by this number to get there?</b> The number you multiply by is the <b>base</b>, written small: log<sub>2</sub> means base 2.</p>"
    +we("What is log<sub>2</sub> 8?",["Base 2, so keep multiplying by 2: 2 → 4 → 8","That's 2 × 2 × 2: three 2s","So log<sub>2</sub> 8 = <b>3</b>. (It's the exponent in 2<sup>3</sup> = 8.)"]),
    code:"function log2(n) {\n  let count = 0;\n  while (n > 1) { n /= 2; count++; }\n  return count;\n}\nlog2(8); // 3"},
  {t:"num",q:"log<sub>2</sub> 32 = ?",a:5,hints:[[16,"Count the 2s: 2 × 2 × 2 × 2 × 2 = 32."],[6,"Count again: 2, 4, 8, 16, 32."]],why:"Keep multiplying by 2: 2, 4, 8, 16, 32<br>That's five 2s, so log<sub>2</sub> 32 = 5"},
  {t:"read",html:"<p><b>Base 10</b> counts tens, so it just counts zeros.</p>"
    +we("What is log<sub>10</sub> 1,000?",["1,000 = 10 × 10 × 10","Three 10s, so log<sub>10</sub> 1,000 = <b>3</b>","Shortcut: count the zeros"])},
  {t:"num",q:"log<sub>10</sub> 1,000,000 = ?",a:6,hints:[[7,"Count the zeros, not the digits."]],why:"1,000,000 has six zeros<br>10<sup>6</sup> = 1,000,000, so the log is 6"},
  {t:"read",html:"<p>Any number can be the base. The question is always the same: how many of them multiply to make it?</p>"
    +we("What is log<sub>3</sub> 81?",["Multiply 3s until you reach 81: 3, 9, 27, 81","That's four 3s","log<sub>3</sub> 81 = <b>4</b>"])},
  {t:"num",q:"log<sub>5</sub> 125 = ?",a:3,hints:[[25,"The log is a count of 5s, not 125 ÷ 5."]],why:"Multiply 5s: 5, 25, 125<br>That's three 5s, so log<sub>5</sub> 125 = 3"},
  {fig:{k:"chain",nodes:["$500","$1,000","$2,000","$4,000"],ops:["× 2","× 2","× 2"]},t:"read",html:"<p>For money, <b>base 2 counts doublings</b>.</p>"
    +we("An investment grew from $500 to $4,000. How many times did it double?",["How many times bigger: 4,000 ÷ 500 = 8","8 = 2 × 2 × 2: three 2s","log<sub>2</sub> 8 = <b>3 doublings</b>"])},
  {t:"num",q:"An investment grew from $1,000 to $16,000. How many times did it double?",a:4,post:" doublings",
    hints:[[16,"That's how many times bigger it got. Doublings count the 2s: 16 = 2 × 2 × 2 × 2."],[8,"Count them: $1k → $2k → $4k → $8k → $16k."]],why:"How many times bigger: 16,000 ÷ 1,000 = 16<br>16 = 2 × 2 × 2 × 2: four doublings"},
  {t:"gen",n:3}
]},

{id:"log-2",title:"Halving: why binary search is fast",skill:"log-halve",steps:[
  {t:"read",html:"<p>Logs count <b>halvings</b> too. Halving back down takes as many steps as doubling up.</p>"
    +we("How many halvings get from 16 down to 1?",["16 → 8 → 4 → 2 → 1","That's <b>4 halvings</b>","Same as log<sub>2</sub> 16 = 4"])},
  {fig:{k:"tiles",items:["1,024","512","256","…","1"],grow:true,vals:[1024,512,256,60,4],cap:"Halve each guess: 10 halvings"},t:"read",html:"<p>That's why <b>binary search</b> is fast. It checks the middle of a sorted list and throws away the half that can't hold the answer, every guess.</p>"
    +we("How many guesses for a sorted list of 1,024 items?",["Each guess halves what's left","1,024 = 2<sup>10</sup>, so 10 halvings reach 1 item","<b>10 guesses</b>. Checking one by one could take 1,024."]),
    code:"function search(arr, x) {\n  let lo = 0, hi = arr.length - 1;\n  while (lo <= hi) {           // runs ~log2(n) times\n    const mid = (lo + hi) >> 1;\n    if (arr[mid] === x) return mid;\n    arr[mid] < x ? lo = mid + 1 : hi = mid - 1;\n  }\n  return -1;\n}"},
  {t:"num",q:"A sorted list has <b>256</b> items. How many halvings get it down to 1?",a:8,post:" halvings",hints:[[128,"Count the halvings, not the items: 256 → 128 → 64 → …"],[9,"Count again: 2<sup>8</sup> = 256."]],why:"256 → 128 → 64 → 32 → 16 → 8 → 4 → 2 → 1<br>That's 8 halvings: 2<sup>8</sup> = 256"},
  {t:"read",html:"<p>For big numbers, use one anchor: <b>2<sup>10</sup> = 1,024 ≈ 1,000</b>. Every ×1,000 is about 10 more halvings.</p>"
    +we("About how many halvings get from 1,000,000 down to 1?",["1,000,000 = 1,000 × 1,000","Each 1,000 is about 10 halvings","10 + 10 = <b>about 20</b>"])},
  {t:"read",html:"<p>Drag the list size. Logs grow very slowly.</p>",widget:"halving"},
  {t:"num",q:"About how many guesses does binary search need for a sorted list of <b>1,000,000,000</b> (a billion) items?",a:30,post:" guesses",
    hints:[[9,"That counts factors of 10. Each factor of 1,000 is about 10 halvings."],[500000000,"Count the halvings, not the items."],[20,"That's for a million. A billion is 1,000 × 1,000 × 1,000."]],why:"A billion = 1,000 × 1,000 × 1,000<br>Each 1,000 is about 10 halvings<br>10 + 10 + 10 = about 30"},
  {t:"choice",q:"A sorted list grows from 1,000 to 1,000,000 items, 1,000 times bigger. How does binary search's number of steps change?",
    opts:["About 10 more steps","About 1,000 times as many","About 999,000 more","No change"],a:0,
    fb:{1:"That's how one-by-one search grows. Binary search grows with the log.",2:"Binary search grows with the log: ×1,000 adds about 10 halvings.",3:"It does change, just slowly: ×1,000 adds about 10 halvings."},
    why:"1,000 items: about 10 steps<br>1,000,000 items: about 20 steps<br>That's why sorted data and indexes matter"},
  {t:"read",html:"<p>log<sub>10</sub> also tells you roughly how big a number is: it's just under the number of digits.</p>"
    +we("log<sub>10</sub> 4,500 is between which two whole numbers?",["4,500 is between 1,000 and 10,000","log<sub>10</sub> 1,000 = 3 and log<sub>10</sub> 10,000 = 4","So it's between <b>3 and 4</b>. (4,500 has 4 digits.)"])},
  {t:"choice",q:"log<sub>10</sub> 72,000 is between which two whole numbers?",opts:["4 and 5","5 and 6","3 and 4","7 and 8"],a:0,
    fb:{1:"72,000 is less than 100,000 = 10<sup>5</sup>.",2:"72,000 is more than 10,000 = 10<sup>4</sup>.",3:"The log is about the number of digits, not the first digit."},why:"72,000 is between 10,000 (10<sup>4</sup>) and 100,000 (10<sup>5</sup>)<br>So its log is between 4 and 5"},
  {t:"gen",n:3}
]},

{id:"log-3",title:"Logs undo exponents",skill:"log-solve",steps:[
  {t:"read",html:"<p>In Unit 3, every operation had an opposite: − undoes +, ÷ undoes ×. <b>Logs undo exponents.</b></p><p>When the unknown is the <b>exponent</b>, like 2<sup>x</sup> = 32, a log gets it out.</p>"
    +we("Solve 2<sup>x</sup> = 32",["x is the exponent: how many 2s multiply to make 32?","2, 4, 8, 16, 32: five 2s","x = log<sub>2</sub> 32 = <b>5</b>"]),
    code:"Math.log2(32);    // 5\nMath.log10(1000); // 3\nMath.log(x);      // natural log, base e ≈ 2.718"},
  {t:"num",q:"Solve: <b>3<sup>x</sup> = 81</b>",a:4,hints:[[27,"x is the exponent: how many 3s multiply to make 81?"]],why:"How many 3s make 81? 3, 9, 27, 81<br>Four 3s, so x = 4"},
  {t:"read",html:"<p>Exponents can be <b>negative</b>. A negative exponent means divide instead of multiply: 10<sup>−1</sup> = 1/10 = 0.1, and 10<sup>−2</sup> = 1/100 = 0.01.</p>"
    +we("Solve 10<sup>x</sup> = 0.001",["0.001 = 1/1,000","1,000 = 10<sup>3</sup>, so 1/1,000 = 10<sup>−3</sup>","x = <b>−3</b>. Numbers below 1 have negative logs."])},
  {t:"num",q:"Solve: <b>10<sup>x</sup> = 0.01</b> (type − for a negative)",a:-2,hints:[[2,"0.01 = 1/100 = 10<sup>−2</sup>. Numbers below 1 have negative logs."]],why:"0.01 = 1/100<br>100 = 10<sup>2</sup>, so 1/100 = 10<sup>−2</sup><br>x = −2"},
  {fig:{k:"numline",lo:0,hi:6,ticks:[0,1,2,3,4,5,6],jumps:[[0,2,"+2 (× 100)"],[2,5,"+3 (× 1,000)"]],m:[[5,"log = 5"]]},t:"read",html:"<p>The superpower of logs: they turn <b>multiplying into adding</b>.</p><p><span class='f'>log(a × b) = log a + log b</span></p>"
    +we("log<sub>10</sub>(100 × 1,000)",["log<sub>10</sub> 100 = 2 and log<sub>10</sub> 1,000 = 3","Add them: 2 + 3 = <b>5</b>","Check: 100 × 1,000 = 100,000, five zeros ✓"])
    +"<p>Dividing becomes subtracting: log(a ÷ b) = log a − log b. And log 1 = 0, since anything to the power 0 is 1.</p>"},
  {t:"num",q:"log<sub>10</sub>(100 × 10,000) = ?",a:6,hints:[[8,"Add the logs, don't multiply them: 2 + 4."]],why:"log<sub>10</sub> 100 = 2 and log<sub>10</sub> 10,000 = 4<br>Add them: 2 + 4 = 6"},
  {t:"read",html:"<p>Logs also bring an exponent <b>down in front</b> as a multiplier:</p><p><span class='f'>log(a<sup>n</sup>) = n × log a</span></p>"
    +we("log<sub>10</sub>(100<sup>3</sup>)",["The exponent 3 comes down in front: 3 × log<sub>10</sub> 100","= 3 × 2 = <b>6</b>","Check: 100<sup>3</sup> = 1,000,000, six zeros ✓"])
    +"<p>This is the step that lets you solve for years in the next lesson.</p>"},
  {t:"num",q:"log<sub>10</sub>(1,000<sup>4</sup>) = ?",a:12,hints:[[7,"The exponent comes down as a multiplier: 4 × 3, not 4 + 3."],[81,"Multiply the exponent by the log: 4 × 3."]],why:"Exponent comes down: 4 × log<sub>10</sub> 1,000<br>= 4 × 3 = 12"},
  {t:"choice",q:"log(a<sup>n</sup>) equals:",opts:["n × log a","(log a)<sup>n</sup>","log a + n","log(n × a)"],a:0,
    fb:{1:"The exponent comes down in front as a multiplier.",2:"The exponent multiplies, it doesn't add."},why:"The exponent comes down in front as a multiplier<br>Example: log<sub>10</sub>(100<sup>3</sup>) = 3 × 2 = 6"},
  {t:"gen",n:4}
]},

{id:"log-4",title:"How long until…?",skill:"log-time",steps:[
  {t:"read",html:"<p>The Rule of 72 (Unit 2) <b>estimates</b> doubling time. Logs give the exact answer, for any target, not just doubling.</p><p>The compound growth formula is <span class='f'>start × (1 + r)<sup>n</sup> = target</span>. When the unknown is <b>n</b>, the years, it's stuck in the exponent. That's a job for logs.</p>"},
  {fig:{k:"chain",nodes:["start","target"],ops:["× (1 + r)ⁿ"],back:"n = ln(target ÷ start) ÷ ln(1 + r)"},t:"read",html:"<p>Solve it with the steps from the last two units:</p>"
    +we("Solve start × (1 + r)<sup>n</sup> = target for n",["Divide both sides by start: (1 + r)<sup>n</sup> = target ÷ start","Take the log of both sides. The exponent comes down: n × ln(1 + r) = ln(target ÷ start)","Divide by ln(1 + r): <b>n = ln(target ÷ start) ÷ ln(1 + r)</b>"]),
    code:"const years = Math.log(target / start) / Math.log(1 + r);"},
  {t:"read",html:"<p><b>ln</b> is the <b>natural log</b>, the one calculators and <code>Math.log</code> use (its base is a number called e ≈ 2.718). Any base works as long as top and bottom use the same one. The questions give you the ln values, so it's one division.</p>"
    +we("$1,000 at 10% a year. How long until it's $3,000? (ln 3 ≈ 1.0986, ln 1.10 ≈ 0.0953)",["Growth needed: 3,000 ÷ 1,000 = 3","n = ln 3 ÷ ln 1.10","1.0986 ÷ 0.0953 ≈ <b>11.5 years</b>"])},
  {t:"num",q:"$1,000 grows at 7% a year. How many years until it's $2,000?<br><span class='muted'>(ln 2 ≈ 0.6931, ln 1.07 ≈ 0.0677)</span>",a:10.24,post:" years",tol:0.15,
    hints:[[14.29,"That's simple interest. Use the logs: 0.6931 ÷ 0.0677."],[0.1,"Flip it: ln 2 goes on top."]],why:"Growth needed: 2,000 ÷ 1,000 = 2<br>n = ln 2 ÷ ln 1.07 = 0.6931 ÷ 0.0677 ≈ 10.2 years<br>The Rule of 72 said 72 ÷ 7 ≈ 10.3: close"},
  {t:"num",q:"$5,000 grows at 5% a year. How many years until it's $15,000?<br><span class='muted'>(ln 3 ≈ 1.0986, ln 1.05 ≈ 0.0488)</span>",a:22.51,post:" years",tol:0.15,
    hints:[[40,"That's simple interest. Use the logs: ln 3 ÷ ln 1.05."],[0.04,"Flip it: ln 3 goes on top."],[14.2,"$15,000 is 3 times $5,000, so use ln 3, not ln 2."]],why:"Growth needed: 15,000 ÷ 5,000 = 3<br>n = ln 3 ÷ ln 1.05 = 1.0986 ÷ 0.0488 ≈ 22.5 years"},
  {t:"choice",q:"Debt at 20% a year: how long until it doubles? (ln 2 ≈ 0.6931, ln 1.2 ≈ 0.1823)",opts:["About 3.8 years","About 5 years","About 7.2 years","About 0.26 years"],a:0,
    fb:{1:"That's simple interest. Compounding is faster: 0.6931 ÷ 0.1823.",2:"Use the logs given: 0.6931 ÷ 0.1823.",3:"Flipped: ln 2 goes on top."},why:"n = ln 2 ÷ ln 1.2 = 0.6931 ÷ 0.1823 ≈ 3.8 years<br>Unpaid card debt snowballs fast"},
  {t:"gen",n:3}
]},

{id:"log-5",title:"Log scales",skill:"log-scale",steps:[
  {t:"read",html:"<p>Normal charts can mislead you about growth.</p>"
    +we("Compare a stock going $10 → $20 with one going $100 → $200",["The first gains $10. The second gains $100.","But both doubled: each is ×2, a 100% gain","On a normal chart, the second move looks 10 times bigger"])},
  {t:"read",html:"<p>A <b>log scale</b> spaces the gridlines by <b>multiplying</b> ($1, $10, $100, …) instead of adding. Then equal percent moves look the same size, and steady compound growth becomes a straight line. Switch between the two.</p>",widget:"logscale"},
  {t:"read",html:"<p>That's why long-term stock charts use log scales. On a normal chart the early decades look flat and every recent wiggle looks like a crash.</p>"
    +we("On a log chart, which move looks the same size as $5 → $15?",["$5 → $15 is ×3","The same size means the same ratio: any ×3 move","For example, $100 → <b>$300</b>"])},
  {t:"choice",q:"On a log-scale chart, which move looks the same size as $20 → $40?",opts:["$150 → $300","$150 → $170","$40 → $60","$300 → $400"],a:0,
    fb:{1:"That's the same dollar move. On a log scale it looks much smaller.",2:"Compare ratios: $60 ÷ $40 = 1.5, but $40 ÷ $20 = 2.",3:"That's ×1.33. $20 → $40 is ×2."},why:"$20 → $40 is ×2<br>$150 → $300 is also ×2, so it looks the same size"},
  {t:"read",html:"<p>Reading a log chart: each gridline step is the <b>same multiply</b>.</p>"
    +we("Gridlines at $1, $10, $100, $1,000. A stock at $2 climbs one gridline. Worth?",["Each gridline is ×10","2 × 10 = <b>$20</b>"])},
  {t:"num",q:"A log chart has gridlines at $1, $10, $100, $1,000. A stock at $5 climbs <b>2</b> gridlines. What's it worth now?",a:500,pre:"$",
    hints:[[25,"Each gridline multiplies by 10: 5 × 10 × 10."],[7,"Each gridline multiplies by 10, it doesn't add."],[100,"5 × 10 × 10."]],why:"Each gridline is ×10<br>Two gridlines: 5 × 10 × 10 = $500"},
  {t:"gen",n:3}
]}

]},
{id:"sum",title:"Sums and series",blurb:"Adding up deposits, payments and growth: Σ is a for loop.",lessons:[

{id:"sum-1",title:"Σ is a for loop",skill:"sum-sigma",steps:[
  {t:"read",html:"<p>Lots of money questions are “add up a stream”: 12 monthly deposits, 25 years of mortgage payments, a lifetime of dividends.</p><p>Maths has a short way to write “add them all up”: the symbol <b>Σ</b> (a capital Greek S, called sigma). As a programmer, read it as a <b>for loop</b> that adds to a total.</p><p>This unit builds up to the two big ones: how a savings plan grows, and how loan payments are worked out.</p>"},
  {fig:{k:"tiles",items:["2","4","6","8"],ops:["+","+","+"],cap:"i = 1, 2, 3, 4 → 2 + 4 + 6 + 8 = 20"},t:"read",html:"<p>A Σ has three parts:</p><p>• <b>Below</b>: where the counter starts (i = 1)<br>• <b>Above</b>: where it stops, included (4)<br>• <b>After</b>: what to add each time (the loop body)</p>"
    +we("Σ<sub>i=1</sub><sup>4</sup> 2i",["i goes 1, 2, 3, 4","Work out 2i for each: 2, 4, 6, 8","Add them: 2 + 4 + 6 + 8 = <b>20</b>"]),
    code:"let total = 0;\nfor (let i = 1; i <= 4; i++) {\n  total += 2 * i;\n}\n// total = 20"},
  {t:"num",q:"Work out <span class='f'>Σ<sub>i=1</sub><sup>5</sup> i</span>",a:15,hints:[[5,"That's only the last term. Add every term: 1 + 2 + 3 + 4 + 5."]],why:"i goes 1 to 5, and each term is just i<br>1 + 2 + 3 + 4 + 5 = 15"},
  {t:"read",html:"<p>If the body doesn't use i, every term is the same. That's a steady deposit.</p>"
    +we("Σ<sub>i=1</sub><sup>6</sup> 50",["Every term is 50, and there are 6 of them","6 × 50 = <b>300</b>","Like saving $50 in each of 6 months"])},
  {t:"num",q:"Work out <span class='f'>Σ<sub>i=1</sub><sup>12</sup> 300</span>: $300 saved in each of 12 months.",a:3600,pre:"$",hints:[[300,"Σ adds the term once for every i: 12 times."],[312,"Add 300 twelve times: 300 × 12."]],why:"Every term is 300, and there are 12<br>12 × 300 = $3,600"},
  {t:"read",html:"<p>The body can be anything. Work out each term first, then add.</p>"
    +we("Σ<sub>i=1</sub><sup>3</sup> i<sup>2</sup>",["Square each i: 1, 4, 9","Add them: 1 + 4 + 9 = <b>14</b>","Square first, then add. Adding first gives (1 + 2 + 3)<sup>2</sup> = 36, which is different."])},
  {t:"num",q:"Work out <span class='f'>Σ<sub>i=1</sub><sup>4</sup> i<sup>2</sup></span>",a:30,hints:[[16,"That's only the last term. Add every term: 1 + 4 + 9 + 16."],[10,"That's Σ i. Square each i first."],[100,"Square each term, then add. Don't add, then square."]],why:"Square each i: 1, 4, 9, 16<br>Add them: 1 + 4 + 9 + 16 = 30"},
  {t:"choice",q:"Which Σ matches this loop?",code:"let total = 0;\nfor (let i = 1; i <= 3; i++) {\n  total += i * i;\n}",
    opts:["Σ<sub>i=1</sub><sup>3</sup> i<sup>2</sup>","Σ<sub>i=0</sub><sup>3</sup> 2i","(Σ<sub>i=1</sub><sup>3</sup> i)<sup>2</sup>","Σ<sub>i=1</sub><sup>3</sup> 2i"],a:0,
    fb:{1:"i * i is i squared, not 2i. And the loop starts at 1.",2:"That adds first, then squares: 36. The loop squares each i, then adds: 14.",3:"i * i is i squared, not 2 × i."},why:"Starts at i = 1, stops at 3, adds i × i each time<br>So Σ<sub>i=1</sub><sup>3</sup> i<sup>2</sup> = 1 + 4 + 9 = 14"},
  {t:"gen",n:3}
]},

{id:"sum-2",title:"Adding a steady pattern",skill:"sum-arith",steps:[
  {t:"read",html:"<p>Adding 1 + 2 + 3 + … + 100 one at a time is slow. There's a trick: <b>pair the ends</b>.</p>"
    +we("1 + 2 + 3 + … + 100",["Pair the ends: 1 + 100 = 101, 2 + 99 = 101, 3 + 98 = 101, …","100 numbers make 50 pairs","50 × 101 = <b>5,050</b>"])
    +"<p>In general: <span class='f'>sum = number of terms × (first + last) ÷ 2</span></p>",
    code:"// O(n) loop\nlet s = 0; for (let i = 1; i <= n; i++) s += i;\n// O(1) formula, same answer\nconst s2 = n * (n + 1) / 2;"},
  {t:"num",q:"What's 1 + 2 + 3 + … + 50?",a:1275,hints:[[2550,"Don't forget the ÷ 2: 50 × 51 ÷ 2."],[1250,"Each pair adds to 1 + 50 = 51, not 50."]],why:"First + last: 1 + 50 = 51<br>50 terms: 50 × 51 ÷ 2 = 1,275"},
  {fig:{k:"tiles",items:["$100","$110","$120","…","$200","$210"],grow:true,vals:[100,110,120,150,200,210],cap:"Up $10 each month"},t:"read",html:"<p>The trick works for any list that goes up by the <b>same amount</b> each time (an <b>arithmetic series</b>), like a savings deposit you raise every month.</p><p>First you need the <b>last term</b>. Careful: the first month has no increase yet.</p>"
    +we("You save $100 in month 1 and $10 more each month after. What do you save in month 12?",["Month 1: $100, no increase yet","Month 12 has 11 increases: 100 + 11 × 10","= <b>$210</b>"])},
  {t:"num",q:"You save $200 the first month and $20 more each month after that, for 10 months. What's the last month's deposit?",a:380,pre:"$",
    hints:[[400,"Month 1 has no increase yet, so month 10 has 9 increases: 200 + 9 × 20."],[220,"That's month 2. Month 10 has 9 increases."]],why:"Month 10 has 9 increases<br>200 + 9 × 20 = $380"},
  {t:"read",html:"<p>Then pair the ends to get the total.</p>"
    +we("Total saved over those 12 months ($100 up to $210)",["First + last: 100 + 210 = $310","12 terms: 12 × 310 ÷ 2 = <b>$1,860</b>"])},
  {t:"num",q:"And the total over the 10 months ($200 up to $380)?",a:2900,pre:"$",hints:[[2000,"That ignores the increases."],[580,"That's one pair. There are 10 terms."],[5800,"Don't forget the ÷ 2."]],why:"First + last: 200 + 380 = $580<br>10 terms: 10 × 580 ÷ 2 = $2,900"},
  {t:"read",html:"<p>A salary with a fixed raise each year works the same way.</p>"
    +we("Salary starts at $50,000 and rises $2,000 a year. Total pay over 5 years?",["Year 5 has 4 raises: 50,000 + 4 × 2,000 = $58,000","First + last: 50,000 + 58,000 = $108,000","5 terms: 5 × 108,000 ÷ 2 = <b>$270,000</b>"])},
  {t:"gen",n:3}
]},

{id:"sum-3",title:"Geometric series",skill:"sum-geo",steps:[
  {fig:{k:"tiles",items:["1","2","4","8","16"],grow:true,vals:[1,2,4,8,16],cap:"Each term × 2"},t:"read",html:"<p>Now each term is the last one <b>multiplied</b> by the same number. That's a <b>geometric series</b>, and it's the one that matters for money, because compound growth multiplies.</p>"
    +we("1 + 2 + 4 + 8 + 16",["Add them: 31","The next term would be 32, and 31 = 32 − 1","Sums of doublings are always one less than the next doubling"]),
    code:"let s = 0, term = 1;\nfor (let i = 0; i < 5; i++) { s += term; term *= 2; }\n// s = 31 = 2**5 - 1"},
  {t:"num",q:"What's 1 + 2 + 4 + … + 512? (Each term doubles.)",a:1023,hints:[[1024,"Nearly: one less than the next doubling."],[512,"That's the last term. Add them all."]],why:"The next doubling after 512 is 1,024<br>The sum is one less: 1,024 − 1 = 1,023"},
  {t:"read",html:"<p>For any multiplier there's a formula. With first term <b>a</b>, multiplier <b>r</b> and <b>n</b> terms:</p><p><span class='f'>sum = a × (r<sup>n</sup> − 1) ÷ (r − 1)</span></p>"
    +we("3 + 6 + 12 + 24",["First term a = 3, multiplier r = 2, n = 4 terms","3 × (2<sup>4</sup> − 1) ÷ (2 − 1) = 3 × 15 ÷ 1 = <b>45</b>","Check: 3 + 6 + 12 + 24 = 45 ✓"])},
  {t:"num",q:"What's 2 + 6 + 18 + 54? (Each term × 3.)",a:80,hints:[[162,"That's the next term. Add these four."]],why:"Just add: 2 + 6 + 18 + 54 = 80<br>Or the formula: 2 × (3<sup>4</sup> − 1) ÷ (3 − 1) = 2 × 80 ÷ 2 = 80"},
  {fig:{k:"split",parts:[["1",1],["½",0.5],["¼",0.25],["⅛",0.125],["…",0.125,"fmuted"]],u:"",dp:3,title:"1 + ½ + ¼ + … fills up to 2",nopct:true},t:"read",html:"<p>If the multiplier is <b>less than 1</b>, the terms shrink. The total levels off, even if you add forever:</p><p><span class='f'>forever sum = a ÷ (1 − r)</span></p>"
    +we("1 + ½ + ¼ + ⅛ + … forever",["First term a = 1, multiplier r = ½","Forever sum: 1 ÷ (1 − ½) = 1 ÷ ½ = <b>2</b>"])},
  {t:"num",q:"Keep adding forever: <b>9 + 3 + 1 + ⅓ + …</b> (each term × ⅓). What does the total get close to?",a:13.5,tol:0.01,hints:[[13,"Those are the first three terms. The rest add a little more: 9 ÷ (1 − ⅓)."],[27,"Use 1 − ⅓ = ⅔, not ⅓: 9 ÷ ⅔."]],why:"a = 9, r = ⅓<br>Forever sum: 9 ÷ (1 − ⅓) = 9 ÷ ⅔ = 13.5"},
  {t:"read",html:"<p>This is the idea behind valuing a stock as all its future dividends. A dollar next year is worth less than a dollar today, so each future dividend counts for less: a shrinking series.</p>"
    +we("A stock pays $4 a year forever. Value it at 8% a year.",["Each $4 is worth less today: 4 ÷ 1.08, then 4 ÷ 1.08², …","That's a forever sum, and it works out to dividend ÷ rate","4 ÷ 0.08 = <b>$50</b>"])},
  {t:"choice",q:"A stock pays $6 a year forever. Valued at 10% a year, what's it worth? (dividend ÷ rate)",
    opts:["$60","$6","Infinite","$0.60"],a:0,fb:{1:"That's one year's dividend. Divide by the rate: 6 ÷ 0.1.",2:"The terms shrink fast enough that the sum levels off.",3:"Dividing by 0.1 is the same as × 10."},why:"dividend ÷ rate = 6 ÷ 0.10 = $60<br>This is the simplest stock valuation model (a perpetuity)"},
  {t:"gen",n:3}
]},

{id:"sum-4",title:"Saving every year",skill:"sum-annuity",steps:[
  {fig:{k:"bars",items:[["Deposit 1",1144.9],["Deposit 2",1070],["Deposit 3",1000]],u:"$",dp:0,note:"Deposit 1 grows 2 years, deposit 2 one year, deposit 3 not at all"},t:"read",html:"<p>A <b>savings plan</b> puts in the same amount every year. Each deposit compounds for a different number of years, so you can't just multiply once.</p>"
    +we("$1,000 at the end of each year for 3 years, at 7%",["Deposit 1 grows 2 years: 1,000 × 1.07<sup>2</sup> = $1,144.90","Deposit 2 grows 1 year: 1,000 × 1.07 = $1,070","Deposit 3 just went in: $1,000","Total: <b>$3,214.90</b>"]),
    code:"let b = 0;\nfor (let y = 0; y < 3; y++) {\n  b = b * 1.07 + 1000; // grow, then deposit\n}\n// b ≈ 3214.90"},
  {t:"read",html:"<p>Those deposits form a geometric series (each one × 1.07). Summing it gives the <b>savings formula</b>:</p><p><span class='f'>FV = deposit × ((1 + r)<sup>n</sup> − 1) ÷ r</span></p><p>The part after the deposit is the <b>savings factor</b>. The questions give it to you, so it's one multiply.</p>"
    +we("$500 a year for 10 years at 5% (savings factor ≈ 12.578)",["The factor adds up all 10 deposits with their growth","500 × 12.578 = <b>$6,289</b>","You put in 10 × 500 = $5,000, so $1,289 is growth"])},
  {t:"num",q:"You invest $1,000 at the end of every year for 10 years at 7%. The savings factor is about 13.816. What do you end with?",a:13816,pre:"$",tol:5,
    hints:[[10000,"That's what you put in. Multiply by the savings factor instead."],[1967,"That grows a single deposit. The factor adds up all ten."]],why:"FV = deposit × savings factor<br>1,000 × 13.816 = $13,816"},
  {t:"read",html:"<p>Drag the sliders. The longer you go, the more of the total is <b>growth</b> rather than your own deposits.</p>",widget:"savings"},
  {t:"num",q:"You put in <b>$2,000</b> a year for 30 years at 7% and end with <b>$188,922</b>. How much of that is growth (not your deposits)?",a:128922,pre:"$",tol:5,
    hints:[[60000,"That's your deposits. Growth is the rest."],[186922,"You made 30 deposits of $2,000, not one."]],why:"Your deposits: 30 × 2,000 = $60,000<br>Growth: 188,922 − 60,000 = $128,922<br>Over two-thirds of the total is growth"},
  {t:"gen",n:3}
]},

{id:"sum-5",title:"Loan payments",skill:"sum-loan",steps:[
  {fig:{k:"split",parts:[["Interest on what you owe",100,"fc2"],["Pays down the balance",250,"fc1"]],u:"$",total:"Monthly payment",note:"$10,000 at 1% a month, $350 payment"},t:"read",html:"<p>A loan is a savings plan in reverse. Each month, interest is charged on what you still owe. Your payment covers that interest, and the rest pays down the balance.</p>"
    +we("You owe $10,000 at 12% a year (1% a month) and pay $350 a month",["This month's interest: 1% of 10,000 = $100","The rest pays down the loan: 350 − 100 = $250","Next month you owe $9,750, so the interest is a little less"]),
    code:"let owed = 10000, r = 0.12 / 12;\nwhile (owed > 0) {\n  const interest = owed * r;\n  owed = owed + interest - 350;\n}"},
  {t:"num",q:"You owe <b>$20,000</b> at 0.5% a month and pay <b>$400</b> this month. How much of the payment pays down the balance?",a:300,pre:"$",hints:[[100,"That's the interest. The rest of the $400 pays down the loan."],[399.5,"0.5% of 20,000 is $100, not $0.50."]],why:"Interest: 0.5% of 20,000 = $100<br>Pays down the balance: 400 − 100 = $300"},
  {t:"read",html:"<p>The payment that brings the balance to exactly 0 comes from summing a geometric series (the details are like the savings formula). Lenders publish the answer as a payment <b>per $1,000 borrowed</b>, so you just scale it.</p>"
    +we("A $15,000 loan costs $19.33 a month per $1,000",["$15,000 is 15 thousands","15 × 19.33 = <b>$289.95</b> a month"])},
  {t:"read",html:"<p>Try a loan. Watch the interest when you stretch it out.</p>",widget:"loan"},
  {t:"num",q:"A <b>$30,000</b> car loan at 6% for 5 years costs $19.33 a month per $1,000. What's the monthly payment?",a:579.9,pre:"$",tol:0.5,
    hints:[[579900,"The rate is per $1,000: $30,000 is 30 thousands."],[500,"That's $30,000 ÷ 60 with no interest."]],why:"$30,000 is 30 thousands<br>30 × 19.33 = $579.90"},
  {t:"read",html:"<p>Total interest is everything you pay, minus what you borrowed.</p>"
    +we("The $15,000 loan: $289.95 a month for 5 years",["5 years = 60 payments","Total paid: 289.95 × 60 = $17,397","Interest: 17,397 − 15,000 = <b>$2,397</b>"])},
  {t:"num",q:"The $30,000 loan at $579.90 a month for 5 years. How much interest do you pay in total?",a:4794,pre:"$",tol:2,
    hints:[[34794,"That's everything you pay. Take off the $30,000 you borrowed."],[-27100.5,"Payments are monthly: 60 of them."]],why:"60 payments: 579.90 × 60 = $34,794<br>Interest: 34,794 − 30,000 = $4,794"},
  {t:"choice",q:"You stretch the same loan to 8 years. What happens?",opts:["Lower payment, more total interest","Lower payment, less total interest","Higher payment, more total interest"],a:0,
    fb:{1:"You owe the money for longer, so more interest builds up.",2:"Spreading the loan over more months lowers each payment."},why:"Payment drops to about $394 a month<br>But interest rises to about $7,850 instead of $4,794<br>You owe the money longer, so interest charges for longer"},
  {t:"gen",n:3}
]}

]},
{id:"fn",title:"Functions and graphs",blurb:"Slopes are rates. Lines add, curves multiply.",lessons:[

{id:"fn-1",title:"Reading a graph",skill:"fn-read",steps:[
  {t:"read",html:"<p>Money comes with charts: your balance over time, a stock's price, a loan shrinking.</p><p>A chart is a picture of a <b>function</b> (Unit 3): an input goes in, an output comes out.</p><p>• The <b>horizontal axis</b> (x) is the input, usually time.<br>• The <b>vertical axis</b> (y) is the output, usually dollars.</p>"},
  {fig:{k:"line",s:[[1000,1200,1400,1600,1800,2000,2200,2400,2600,2800,3000,3200,3400]],x:["Month 0","Month 12"],u:"$",dp:0,marks:[[0,6,"(6, 2,200)"]]},t:"read",html:"<p>Every point on the line is written <b>(x, y)</b>: first across, then up.</p>"
    +we("On a balance chart, what does the point (6, 2,200) mean?",["Points are (x, y), so x = 6 and y = 2,200","x is months across, y is dollars up","After 6 months, the balance is <b>$2,200</b>"])},
  {t:"choice",q:"A chart plots your balance (y, dollars) against months (x). What does the point (9, 2,800) mean?",
    opts:["After 9 months, the balance is $2,800","After 2,800 months, the balance is $9","The balance grows $2,800 a month"],a:0,
    fb:{1:"x comes first: (months, dollars).",2:"A point is one moment in time. Growth per month is the slope (next lesson)."},why:"(x, y) = (9 months, $2,800)<br>After 9 months, the balance is $2,800"},
  {t:"read",html:"<p>If you know the line's formula, you don't need to read the chart: plug in x.</p>"
    +we("Savings follow y = 200x + 1,000 (x in months). Balance after 6 months?",["Replace x with 6: 200 × 6 + 1,000","× first: 1,200 + 1,000 = <b>$2,200</b>","That's the point (6, 2,200) on the chart"]),
    code:"const savings = month => 200 * month + 1000;\nsavings(6); // 2200 → the point (6, 2200)"},
  {t:"num",q:"Savings follow <span class='f'>y = 200x + 1,000</span> (x in months). How much is saved after 12 months?",a:3400,pre:"$",
    hints:[[2400,"You left out the $1,000 you started with."],[1212,"200x means 200 × x."]],why:"Replace x with 12: 200 × 12 + 1,000<br>= 2,400 + 1,000 = $3,400"},
  {t:"read",html:"<p>Going the other way, from a y-value back to x, is solving an equation (Unit 3).</p>"
    +we("Same savings. When do they reach $3,000?",["Set y = 3,000: 200x + 1,000 = 3,000","Undo + 1,000: 3,000 − 1,000 = 2,000","Undo × 200: 2,000 ÷ 200 = <b>10 months</b>"])},
  {t:"num",q:"Same savings. After how many months do they reach <b>$5,000</b>?",a:20,post:" months",hints:[[25,"Take off the starting $1,000 first."],[30,"Subtract the $1,000, don't add it."]],
    why:"Set y = 5,000: 200x + 1,000 = 5,000<br>Undo + 1,000: 4,000<br>Undo × 200: 4,000 ÷ 200 = 20 months"},
  {t:"gen",n:3}
]},

{id:"fn-2",title:"Slope is a rate",skill:"fn-slope",steps:[
  {fig:{k:"line",s:[[500,800,1100,1400,1700,2000,2300,2600,2900]],x:["Month 0","Month 8"],u:"$",dp:0,marks:[[0,2,"(2, 1,100)"],[0,6,"(6, 2,300)"]],note:"rise 1,200 ÷ run 4 = $300 a month"},t:"read",html:"<p>The <b>slope</b> says how steep a line is: how much y changes for each 1 step of x. On a money chart it's a <b>rate</b>, like dollars per month.</p><p><span class='f'>slope = rise ÷ run = (y₂ − y₁) ÷ (x₂ − x₁)</span></p>"
    +we("A balance was $1,100 in month 2 and $2,300 in month 6. Slope?",["Rise (change in y): 2,300 − 1,100 = 1,200","Run (change in x): 6 − 2 = 4","Slope: 1,200 ÷ 4 = <b>$300 a month</b>"]),
    code:"const slope = (y2 - y1) / (x2 - x1);"},
  {t:"read",html:"<p>Drag the sliders. The little triangle shows the rise for a run of 1.</p>",widget:"slope"},
  {t:"num",q:"Your balance was $1,500 in month 2 and $3,100 in month 6. What's the slope, in dollars per month?",a:400,pre:"$",
    hints:[[1600,"That's the total rise. Divide by the run: 6 − 2 = 4 months."],[266.67,"The run is 6 − 2 = 4 months, not 6."],[0.0025,"Flipped: rise goes on top."]],why:"Rise: 3,100 − 1,500 = 1,600<br>Run: 6 − 2 = 4<br>Slope: 1,600 ÷ 4 = $400 a month"},
  {t:"read",html:"<p>If the line goes <b>down</b>, the rise is negative, so the slope is negative.</p>"
    +we("A laptop worth $1,200 is worth $600 after 3 years, dropping in a straight line. Slope?",["Rise: 600 − 1,200 = −600 (it fell)","Run: 3 years","Slope: −600 ÷ 3 = <b>−$200 a year</b>"])},
  {fig:{k:"line",s:[[30000,27000,24000,21000,18000]],x:["Year 0","Year 4"],u:"$",dp:0,marks:[[0,0,"$30,000"],[0,4,"$18,000"]]},t:"num",q:"A $30,000 car is worth $18,000 after 4 years, dropping in a straight line. What's the slope, in dollars per year? (Type − if it goes down.)",a:-3000,pre:"$",
    hints:[[3000,"It's losing value, so the slope is negative."],[-12000,"That's the total drop. Divide by 4 years."]],why:"Rise: 18,000 − 30,000 = −12,000<br>Run: 4 years<br>Slope: −12,000 ÷ 4 = −$3,000 a year"},
  {t:"read",html:"<p>A slope's <b>units</b> are y-units <b>per</b> x-unit, because it's y-change ÷ x-change. That tells you what the rate means.</p>"
    +we("A chart of distance (km) against time (hours). What units is the slope?",["Slope = change in km ÷ change in hours","Units: <b>km per hour</b>, a speed"])},
  {t:"choice",q:"A chart plots total phone cost (dollars) against data used (GB). What units does the slope have?",opts:["dollars per GB","GB per dollar","No units: it's just a number"],a:0,
    fb:{1:"Slope is y ÷ x: dollars (y) per GB (x).",2:"Slope is a rate, so it has y-units per x-unit."},why:"Slope = change in dollars ÷ change in GB<br>So it's dollars per GB: the price of each extra GB"},
  {t:"gen",n:3}
]},

{id:"fn-3",title:"Lines: y = mx + b",skill:"fn-line",steps:[
  {fig:{k:"line",s:[[20,25,30,35,40,45,50,55,60]],x:["0 GB","8 GB"],u:"$",dp:0,marks:[[0,0,"b = $20"],[0,4,"slope: +$5 per GB"]]},t:"read",html:"<p>Every straight line can be written <span class='f'>y = mx + b</span></p><p>• <b>m</b> is the slope: the rate.<br>• <b>b</b> is where the line starts, the value at x = 0: a starting amount or fixed fee.</p>"
    +we("A phone plan costs $20 a month plus $5 per GB. Write its line.",["The rate is $5 per GB, so m = 5","The fixed fee, paid even at 0 GB, is b = 20","<b>y = 5x + 20</b>"]),
    code:"const cost = gb => 5 * gb + 20; // m = 5, b = 20"},
  {t:"choice",q:"A gym costs $40 a month plus $3 per class. Which equation gives the monthly cost y for x classes?",opts:["y = 3x + 40","y = 40x + 3","y = 43x","y = 3x − 40"],a:0,
    fb:{1:"The per-class price multiplies x. The fixed fee is b.",2:"The $40 is paid once a month, not per class.",3:"The fee adds to the cost."},why:"The rate is $3 per class: m = 3<br>The fixed fee is $40: b = 40<br>y = 3x + 40"},
  {t:"read",html:"<p>Given two points, you can find the whole line: slope first, then work back to x = 0 for b.</p>"
    +we("A line goes through (1, 7) and (4, 16). What's b?",["Slope: m = (16 − 7) ÷ (4 − 1) = 9 ÷ 3 = 3","Work back from (1, 7): b = y − m × x = 7 − 3 × 1 = <b>4</b>","Check with the other point: 3 × 4 + 4 = 16 ✓"])},
  {t:"num",q:"A line goes through (2, 16) and (5, 25). Where does it cross the y-axis (what's b)?",a:10,
    hints:[[3,"That's the slope m. Now work back to x = 0: b = 16 − 3 × 2."],[22,"b = y − m × x: subtract, don't add."]],why:"Slope: m = (25 − 16) ÷ (5 − 2) = 9 ÷ 3 = 3<br>Work back from (2, 16): b = 16 − 3 × 2 = 10"},
  {fig:{k:"line",s:[[0,300,600,900,1200,1500,1800],[0,600,1200,1800,2400,3000,3600]],names:["$300 a month","$600 a month"],x:["Month 0","Month 6"],u:"$",dp:0},t:"read",html:"<p>Each letter changes the line in one way:</p><p>• Change <b>m</b> (the rate): the line gets <b>steeper or flatter</b>. Saving $600 a month instead of $300 doubles the steepness.<br>• Change <b>b</b> (the start): the whole line <b>slides up or down</b>, same steepness.</p>"},
  {t:"choice",q:"You start with $2,000 already saved instead of $0, still saving $300 a month. What changes on the graph?",
    opts:["The line moves up, same steepness","The line gets steeper","The line gets less steep"],a:0,
    fb:{1:"Steepness is the monthly rate, which didn't change.",2:"Steepness is the monthly rate, which didn't change."},why:"Starting with $2,000 changes b, the start<br>The rate m is still $300 a month, so the steepness stays"},
  {t:"gen",n:3}
]},

{id:"fn-4",title:"Linear vs exponential",skill:"fn-growth",steps:[
  {fig:{k:"line",s:[[100,150,200,250,300,350,400,450],[100,150,225,337.5,506.25,759.38,1139.06,1708.59]],names:["Linear: + 50","Exponential: × 1.5"],x:["Step 0","Step 7"],dp:0},t:"read",html:"<p>Two kinds of growth matter for money:</p><p>• <b>Linear</b>: add the same amount each step. A straight line.<br>• <b>Exponential</b>: multiply by the same factor each step. A curve that keeps getting steeper.</p>"
    +we("Linear: 100, 150, 200, … What's next?",["Each step adds 50","200 + 50 = <b>250</b>"])
    +we("Exponential: 100, 150, 225, … What's next?",["Each step × 1.5 (150 ÷ 100 = 1.5 and 225 ÷ 150 = 1.5)","225 × 1.5 = <b>337.5</b>"]),
    code:"let lin = 100, exp = 100;\nfor (let i = 0; i < 3; i++) {\n  lin += 50;   // add\n  exp *= 1.5;  // multiply\n}"},
  {t:"read",html:"<p>To tell which kind a list is: check the <b>differences</b> first. If they're not the same, check the <b>ratios</b> (each term ÷ the one before).</p>"
    +we("What comes next? 50, 60, 72, 86.4",["Differences: +10, +12, +14.4. Not the same, so not linear.","Ratios: 60 ÷ 50 = 1.2 and 72 ÷ 60 = 1.2. It's × 1.2 each time.","86.4 × 1.2 = <b>103.68</b>"])},
  {t:"num",q:"What comes next? <b>200, 240, 288, 345.6, …</b>",a:414.72,tol:0.5,hints:[[403.2,"The jumps keep growing: check the ratio. Each term × 1.2."],[385.6,"It's not +40 each time: 240 → 288 is +48. Each term × 1.2."]],why:"Differences: +40, +48, +57.6, not the same<br>Ratios: 240 ÷ 200 = 1.2, so × 1.2 each time<br>345.6 × 1.2 = 414.72"},
  {t:"read",html:"<p>In money, the rule is simple:</p><p>• A fixed <b>dollar</b> amount each year → <b>linear</b><br>• A fixed <b>percent</b> each year → <b>exponential</b></p>"
    +we("A car loses 15% of its value each year. Linear or exponential?",["A percent, so it's × 0.85 each year","The dollar loss shrinks as the value shrinks","<b>Exponential</b>"])},
  {t:"choice",q:"Your rent goes up 3% every year. Is that linear or exponential?",opts:["Exponential","Linear"],a:0,fb:{1:"A fixed percent means multiplying by 1.03, so each year's increase is bigger in dollars."},why:"A fixed percent means × 1.03 each year<br>Fixed percent = exponential. Fixed dollars = linear."},
  {t:"read",html:"<p>Linear can start ahead, but exponential always wins eventually, because its yearly gain keeps growing. Drag to find the year it pulls ahead.</p>",widget:"race"},
  {t:"gen",n:3}
]},

{id:"fn-5",title:"Reading financial charts",skill:"fn-charts",steps:[
  {t:"read",html:"<p>Three numbers to read off any price chart:</p><p>• <b>Drawdown</b>: how far it has fallen from its highest point so far.<br>• <b>Average change</b>: dollars gained per year.<br>• <b>Growth rate</b>: the steady yearly percent that gets from start to end.</p><p>One screen for each.</p>"},
  {t:"read",html:"<p><b>Drawdown</b> is the % drop from the peak. Always divide by the peak, the price it fell from.</p>"
    +we("A stock peaked at $90 and fell to $72. Drawdown?",["Drop: 90 − 72 = $18","Divide by the peak: 18 ÷ 90 = 0.20","Drawdown: <b>20%</b>"])
    +"<p>Drag through the months to see the drawdown change.</p>",widget:"drawdown"},
  {fig:{k:"line",s:[[150,200,250,220,175]],u:"$",dp:0,x:["Start","Now"],marks:[[0,2,"peak $250"],[0,4,"$175"]]},t:"num",q:"A fund peaked at $250 and fell to $175. What's the drawdown?",a:30,post:"%",hints:[[42.86,"Divide by the peak, where it fell from: $250."],[75,"That's the dollar drop. Divide by $250."]],why:"Drop: 250 − 175 = $75<br>Divide by the peak: 75 ÷ 250 = 0.30<br>Drawdown: 30%"},
  {t:"read",html:"<p><b>Average change</b> is the slope from lesson 2: total change ÷ time.</p>"
    +we("A portfolio went from $10,000 to $16,000 over 3 years. Average change per year?",["Total change: 16,000 − 10,000 = $6,000","Divide by the years: 6,000 ÷ 3 = <b>$2,000 a year</b>"])},
  {t:"num",q:"A portfolio went from <b>$20,000</b> to <b>$35,000</b> over <b>5 years</b>. What's the average change per year, in dollars?",a:3000,pre:"$",hints:[[15000,"That's the total change. Divide by 5 years."],[7000,"Use the change: 35,000 − 20,000."]],why:"Total change: 35,000 − 20,000 = $15,000<br>Divide by the years: 15,000 ÷ 5 = $3,000 a year"},
  {t:"read",html:"<p>The <b>growth rate</b> (called CAGR, compound annual growth rate) is the steady yearly % that compounds from start to end. It's <b>less</b> than the total gain ÷ years, because compounding does part of the work.</p>"
    +we("$200 grew to $300 in 5 years. Steady yearly growth? (1.084<sup>5</sup> ≈ 1.50)",["Total growth: 300 ÷ 200 = × 1.5","Find the yearly factor that makes × 1.5 in 5 years: 1.084, since 1.084<sup>5</sup> ≈ 1.50","Growth rate: <b>8.4% a year</b>. Not 50% ÷ 5 = 10%."]),
    code:"const cagr = Math.pow(end / start, 1 / years) - 1;"},
  {t:"choice",q:"A stock went from $100 to $200 in 10 years (1.072<sup>10</sup> ≈ 2). What steady yearly growth is that?",opts:["7.2%","10%","100%","20%"],a:0,
    fb:{1:"That spreads the 100% gain over 10 years without compounding. Compounding needs less.",2:"That's the total gain over all 10 years.",3:"Check the factor given: 1.072 means 7.2%."},why:"Total growth: × 2<br>1.072<sup>10</sup> ≈ 2, so the yearly factor is 1.072<br>Growth rate: 7.2% a year (the Rule of 72 again: 72 ÷ 10)"},
  {t:"gen",n:3}
]}

]},
{id:"prob",title:"Probability and expected value",blurb:"Odds, bets, insurance, and simulating it in code.",lessons:[

{id:"prob-1",title:"Probability is a fraction",skill:"prob-basic",steps:[
  {t:"read",html:"<p>Money decisions are full of uncertainty. Will this loan be repaid? Will the stock go up? Will my phone break?</p><p><b>Probability</b> puts a number on “how likely”. Later in this unit you'll combine it with dollar amounts to decide whether a bet, a warranty or an insurance policy is worth it.</p>"},
  {fig:{k:"dots",n:6,hit:1,cols:6,cap:"1 good outcome of 6"},t:"read",html:"<p>When every outcome is equally likely:</p><p><span class='f'>probability = good outcomes ÷ all outcomes</span></p><p>It's always between 0 (never) and 1 (certain). As a percent, 0% to 100%.</p>"
    +we("What's the chance of rolling a 6 on one die?",["Good outcomes: one (the 6)","All outcomes: 6 sides","1 ÷ 6 ≈ 0.167 = <b>16.7%</b>"]),
    code:"const p = good / total; // 1 / 6 ≈ 0.167"},
  {fig:{k:"dots",n:6,hit:2,cols:6,cap:"A 1 or a 2"},t:"num",q:"What's the chance of rolling a 1 or a 2 on one die, as a percent?",a:33.33,post:"%",tol:0.1,hints:[[2,"That's the number of good outcomes. Divide by all 6."],[0.33,"That's the decimal. × 100."]],why:"Good outcomes: 2 (a 1 or a 2)<br>All outcomes: 6<br>2 ÷ 6 ≈ 0.333 = 33.3%"},
  {fig:{k:"grid",n:3,cap:"3 of 100 defaulted"},t:"read",html:"<p>In finance you can't count equally likely outcomes. Instead you <b>estimate from history</b>: what fraction of similar cases went that way?</p>"
    +we("3 of 100 similar loans defaulted (weren't paid back). Chance this one defaults?",["Treat the history as the outcomes: 3 bad of 100","3 ÷ 100 = <b>3%</b>"])},
  {t:"num",q:"Of <b>400</b> similar small loans, <b>8</b> defaulted. What's the estimated chance a loan like these defaults?",a:2,post:"%",tol:0.01,hints:[[98,"That's the chance it doesn't default."],[8,"Divide by the 400 loans."],[0.02,"That's the decimal. × 100."]],why:"8 bad of 400<br>8 ÷ 400 = 0.02 = 2%"},
  {t:"read",html:"<p>Something either happens or it doesn't, so the two chances add up to 100%. The chance it <b>doesn't</b> happen is:</p><p><span class='f'>1 − p</span> (or 100% − p)</p>"
    +we("The chance of rain is 30%. Chance it stays dry?",["Rain and no rain add up to 100%","100% − 30% = <b>70%</b>"])},
  {t:"num",q:"Historically, 6 out of 200 bonds like this one defaulted. What's the estimated chance this one <b>doesn't</b> default?",a:97,post:"%",
    hints:[[3,"That's the chance it does default. Take it away from 100%."],[194,"As a percent: 194 ÷ 200 × 100."]],why:"Chance it defaults: 6 ÷ 200 = 3%<br>Chance it doesn't: 100% − 3% = 97%"},
  {t:"gen",n:3}
]},

{id:"prob-2",title:"And, or, at least one",skill:"prob-andor",steps:[
  {fig:{k:"tree",root:"Two flips",b:[["¼","Heads, heads","fbox hl"],["¼","Heads, tails"],["¼","Tails, heads"],["¼","Tails, tails"]]},t:"read",html:"<p>Two events are <b>independent</b> when one doesn't affect the other, like two coin flips. The chance that <b>both</b> happen is the chances multiplied:</p><p><span class='f'>P(A and B) = P(A) × P(B)</span></p>"
    +we("Two coin flips. Chance both are heads?",["Each flip: ½ chance of heads","Both: ½ × ½ = ¼ = <b>25%</b>","Check the tree: 1 of the 4 equal branches"]),code:"const both = pA * pB;"},
  {t:"num",q:"Two independent startups each have a 30% chance of success. What's the chance <b>both</b> succeed?",a:9,post:"%",tol:0.05,
    hints:[[60,"For both, multiply: 0.3 × 0.3."],[900,"Multiply as decimals: 0.3 × 0.3 = 0.09."]],why:"As decimals: 0.3 and 0.3<br>Both: 0.3 × 0.3 = 0.09 = 9%"},
  {t:"read",html:"<p>It works for any number of events: keep multiplying. Notice how fast “all of them” gets unlikely.</p>"
    +we("Three coin flips. Chance all three are heads?",["½ × ½ × ½ = 1/8","1 ÷ 8 = <b>12.5%</b>"])},
  {fig:{k:"split",parts:[["At least one succeeds",51,"fc1"],["Neither (0.7 × 0.7)",49,"fmuted"]],u:"%",dp:0},t:"read",html:"<p><b>At least one</b> is easiest backwards. The only way to miss is for <b>none</b> to happen, so take that away from 1:</p><p><span class='f'>P(at least one) = 1 − P(none)</span></p>"
    +we("Two startups, each 30% likely to succeed. Chance at least one does?",["Each fails with chance 1 − 0.3 = 0.7","Neither succeeds: 0.7 × 0.7 = 0.49","At least one: 1 − 0.49 = 0.51 = <b>51%</b>"]),
    code:"const none = Math.pow(1 - p, n);\nconst atLeastOne = 1 - none;"},
  {t:"num",q:"You make 3 independent bets, each with a 50% chance to win. What's the chance you win <b>at least one</b>?",a:87.5,post:"%",tol:0.05,
    hints:[[150,"Adding overcounts. Use 1 − P(lose all three)."],[12.5,"That's the chance of losing all three. Take it from 100%."]],why:"Each bet loses with chance 0.5<br>Lose all three: 0.5 × 0.5 × 0.5 = 0.125<br>At least one win: 1 − 0.125 = 0.875 = 87.5%"},
  {t:"choice",q:"A stock has a 10% chance of a crash each year. Over 10 years, is a crash certain? (0.9<sup>10</sup> ≈ 0.35)",opts:["No: about 65% chance of at least one","Yes: 10 × 10% = 100%","No: still 10%"],a:0,
    fb:{1:"Adding chances overcounts. Use 1 − 0.9<sup>10</sup> ≈ 1 − 0.35.",2:"Each year adds another chance. 1 − 0.9<sup>10</sup> ≈ 65%."},why:"No crash in a year: 0.9<br>No crash in 10 years: 0.9<sup>10</sup> ≈ 0.35<br>At least one crash: 1 − 0.35 = 65%"},
  {t:"gen",n:3}
]},

{id:"prob-3",title:"Expected value",skill:"prob-ev",steps:[
  {t:"read",html:"<p><b>Expected value</b> (EV) is the <b>long-run average</b> result of a bet or decision. Multiply each outcome by its chance, then add them up:</p><p><span class='f'>EV = Σ probability × value</span></p>"
    +we("Pay $1 to flip a coin. Heads wins $3, tails wins nothing.",["Expected winnings: 0.5 × $3 + 0.5 × $0 = $1.50","Subtract the cost: 1.50 − 1 = <b>+$0.50</b> a play","One play wins $2 or loses $1. EV is the average over many plays."]),
    code:"const ev = outcomes.reduce((s, o) => s + o.p * o.value, 0);"},
  {t:"read",html:"<p>That coin bet is set up below. The line plays it 200 times: one play is luck, but the average heads toward the EV. Try other chances and payouts.</p>",widget:"ev"},
  {t:"read",html:"<p>A big prize with a tiny chance often has a <b>negative</b> EV once you subtract the cost.</p>"
    +we("A $5 raffle ticket has a 1 in 1,000 chance of winning $2,000.",["Expected winnings: 2,000 × 1/1,000 = 2,000 ÷ 1,000 = $2","Subtract the ticket: 2 − 5 = <b>−$3</b> per ticket"])},
  {fig:{k:"tree",root:"$2 ticket",b:[["1 in 1,000,000","win $1,000,000"],["everything else","win $0"]]},t:"num",q:"A $2 lottery ticket has a 1 in 1,000,000 chance of winning $1,000,000 (and nothing else). What's the EV per ticket? (Type − for a loss.)",a:-1,pre:"$",
    hints:[[1,"That's the expected winnings. Subtract the $2 ticket."],[999998,"That's if you win. You win once in a million."]],why:"Expected winnings: 1,000,000 ÷ 1,000,000 = $1<br>Subtract the ticket: 1 − 2 = −$1<br>On average you lose half of what you spend"},
  {t:"read",html:"<p>EV works with percent returns too, and with any number of outcomes: multiply each by its chance, then add.</p>"
    +we("A trade has a 50% chance of +30% and a 50% chance of −10%. Expected return?",["Gain case: 0.5 × 30 = 15","Loss case: 0.5 × (−10) = −5","Add: 15 − 5 = <b>+10%</b>"])},
  {fig:{k:"tree",root:"Trade",b:[["60%","+25%"],["40%","−20%"]]},t:"num",q:"A trade has a 60% chance to gain 25% and a 40% chance to lose 20%. What's the expected return?",a:7,post:"%",tol:0.05,
    hints:[[5,"Weight each outcome by its chance: 0.6 × 25 − 0.4 × 20."],[15,"Include the losing case: − 0.4 × 20."]],why:"Gain case: 0.6 × 25 = 15<br>Loss case: 0.4 × (−20) = −8<br>Add: 15 − 8 = +7%"},
  {t:"gen",n:3}
]},

{id:"prob-4",title:"Insurance and warranties",skill:"prob-insure",steps:[
  {t:"read",html:"<p>Insurance and warranties are bets <b>you expect to lose</b>. The seller prices them above the expected payout, which covers their costs and profit. Expected value shows by how much.</p>"
    +we("A $150 phone warranty covers a $400 repair that 15% of phones need.",["Expected repair cost without it: 0.15 × $400 = $60","You'd pay $150 to avoid an expected $60","On average, the warranty costs you $90 more"])},
  {fig:{k:"tree",root:"No warranty",b:[["10%","repair: $600"],["90%","$0"]]},t:"num",q:"A $120 laptop warranty covers a $600 repair that 10% of laptops need. What's the expected repair cost without it?",a:60,pre:"$",hints:[[600,"That's if it breaks, which is only 10% of the time."],[60.5,"0.1 × 600."]],why:"0.1 × 600 = $60<br>That's half the price of the warranty"},
  {t:"read",html:"<p>Flip it around: at what chance would the policy be a fair price? That's the <b>break-even chance</b>, where the expected payout equals the price:</p><p><span class='f'>break-even chance = premium ÷ payout</span></p><p>(The <b>premium</b> is what you pay for the insurance.)</p>"
    +we("Phone insurance costs $100 a year and pays $1,000 if the phone is lost.",["Break-even chance: 100 ÷ 1,000 = 0.10 = <b>10%</b>","If fewer than 1 in 10 people lose their phone a year, it's overpriced on average"])},
  {fig:{k:"tree",root:"$80 policy",b:[["chance p","paid $2,000"],["1 − p","paid $0"]]},t:"num",q:"Travel insurance costs $80 and pays $2,000 if you have to cancel. Above what chance of cancelling does it pay off on average?",a:4,post:"%",hints:[[25,"Flipped: premium ÷ payout = 80 ÷ 2,000."],[0.04,"That's the decimal. × 100."]],why:"Break-even chance = premium ÷ payout<br>80 ÷ 2,000 = 0.04 = 4%"},
  {t:"choice",q:"So is insurance a bad deal?",opts:["For losses you could absorb, usually yes. For ruinous ones, it's worth it.","Always: negative EV means never buy it","Never: it's always worth the peace of mind"],a:0,
    fb:{1:"A small certain cost can be worth it to avoid a loss that would ruin you, like a house fire.",2:"For small losses you can cover yourself, you're paying extra for nothing."},why:"A house fire or a lawsuit could ruin you, so a small certain cost is worth it<br>A broken phone you can cover yourself, so skip the warranty<br>Insure the big, rare losses. Self-insure the small ones."},
  {t:"gen",n:3}
]},

{id:"prob-5",title:"Simulate it",skill:"prob-sim",steps:[
  {t:"read",html:"<p>When the maths gets hard, programmers <b>simulate</b>: run the random process thousands of times in code and look at the results. This is called a <b>Monte Carlo</b> simulation, and it's how banks test portfolios and retirement plans.</p>",
    code:"let heads = 0;\nfor (let i = 0; i < 10000; i++) {\n  if (Math.random() < 0.5) heads++;\n}\nheads / 10000; // ≈ 0.5"},
  {t:"read",html:"<p>Flip some coins. With few flips the share of heads jumps around. With many, it settles near 50%. That's the <b>law of large numbers</b>: averages settle down as you repeat.</p>",widget:"sim"},
  {t:"read",html:"<p>The building block is <code>Math.random()</code>. It gives a number from 0 to 1, with every value equally likely. So to make something happen with chance p, check if it's below p.</p>"
    +we("How often is Math.random() &lt; 0.3 true?",["Math.random() lands anywhere from 0 to 1","Below 0.3 is 30% of that range","So about <b>30%</b> of the time"])},
  {t:"num",q:"In code, <b>Math.random() &lt; 0.04</b> is true about what percent of the time?",a:4,post:"%",hints:[[96,"Being below 0.04 is the small part of the range: 4%."],[0.04,"That's the decimal. × 100."]],why:"Below 0.04 is 4% of the range from 0 to 1<br>So it's true about 4% of the time: a neat way to simulate a 4% default rate"},
  {t:"read",html:"<p>Before running a simulation, know roughly what to expect: number of runs × chance.</p>"
    +we("Simulate 1,000 die rolls. About how many 6s?",["Chance of a 6: 1/6","1,000 × 1/6 ≈ <b>167</b>"])},
  {t:"num",q:"You simulate <b>10,000</b> loans with a <b>2%</b> default rate. About how many defaults do you expect?",a:200,tol:1,hints:[[10000,"Only some of them default: 10,000 × 0.02."],[20000,"2% is 0.02, not 2."]],why:"Runs × chance<br>10,000 × 0.02 = 200"},
  {fig:{k:"tree",root:"One year",b:[["60%","+20%"],["40%","−10%"]]},t:"choice",q:"Which simulates one year of a portfolio that gains 20% with 60% chance and loses 10% otherwise?",
    code:"let v = 1000;",opts:["v *= Math.random() < 0.6 ? 1.2 : 0.9;","v *= Math.random() < 0.6 ? 0.9 : 1.2;","v += Math.random() < 0.6 ? 0.2 : -0.1;","v *= 0.6 * 1.2 + 0.4 * 0.9;"],a:0,
    fb:{1:"Swapped: the 60% branch should be the gain.",2:"That adds 0.2 dollars. Multiply by 1.2 for +20%.",3:"That's the expected factor every year, with no randomness: it's not a simulation."},why:"Math.random() &lt; 0.6 is true 60% of the time: then × 1.2 (+20%)<br>Otherwise × 0.9 (−10%)<br>Run it 10,000 times to see the spread of outcomes"},
  {t:"gen",n:3}
]}

]},
{id:"stat",title:"Statistics for risk",blurb:"Averages, volatility, correlation, and why diversifying works.",lessons:[

{id:"stat-1",title:"Mean and median",skill:"stat-center",steps:[
  {t:"read",html:"<p><b>Statistics</b> sums up a pile of numbers, like ten years of a fund's returns, in a few useful figures.</p><p>This unit covers four ideas investors use all the time:</p><p>• the <b>typical</b> value (this lesson)<br>• how <b>spread out</b> the values are, which is how risk is measured<br>• how two things <b>move together</b><br>• why spreading money over many investments <b>lowers risk</b></p>"},
  {t:"read",html:"<p>The <b>mean</b> is the everyday “average”: add everything up, then divide by how many there are.</p>"
    +we("A fund returned +5%, +10% and −3% over three years. Mean return?",["Add: 5 + 10 − 3 = 12","Count: 3 years","Mean: 12 ÷ 3 = <b>4%</b>"]),
    code:"const mean = xs.reduce((a, b) => a + b, 0) / xs.length;"},
  {t:"num",q:"A fund returned +12%, −4%, +8%, +20% over four years. What's the mean yearly return?",a:9,post:"%",hints:[[36,"That's the total. Divide by 4."],[11,"Check the −4: it subtracts."]],why:"Add: 12 − 4 + 8 + 20 = 36<br>Count: 4 years<br>Mean: 36 ÷ 4 = 9%"},
  {t:"read",html:"<p>The <b>median</b> is the <b>middle</b> value once the numbers are sorted. With an even count, there are two middle values: average them.</p>"
    +we("Median of 7, 2, 9, 4, 5",["Sort: 2, 4, 5, 7, 9","5 values, so the middle is the 3rd: <b>5</b>"])
    +we("Median of 30, 10, 40, 20",["Sort: 10, 20, 30, 40","Even count: average the middle two, (20 + 30) ÷ 2 = <b>25</b>"]),
    code:"const s = [...xs].sort((a, b) => a - b);\nconst median = s.length % 2 ? s[(s.length - 1) >> 1]\n  : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;"},
  {fig:{k:"bars",items:[["Home 1",450],["Home 2",520],["Home 3",480],["Home 4",2900],["Home 5",510]],u:"k",dp:0},t:"num",q:"Home prices on a street (in $1,000s): 450, 520, 480, 2,900, 510. What's the median, in $1,000s?",a:510,hints:[[480,"Sort first: 450, 480, 510, 520, 2,900. The middle is the 3rd."],[972,"That's the mean, dragged up by the mansion."]],why:"Sort: 450, 480, 510, 520, 2,900<br>5 values, so the middle is the 3rd: 510"},
  {fig:{k:"bars",items:[["40k",40],["45k",45],["50k",50,"fc2"],["55k",55],["2,000k",2000]],u:"k",dp:0,note:"Median: 50k. Mean: 438k, dragged up by one value"},t:"read",html:"<p>Why have both? One huge value drags the <b>mean</b>, but the <b>median</b> ignores how big the extremes are.</p><p class='ex'>Salaries: 40k, 45k, 50k, 55k, 2,000k<br>Mean: 2,190k ÷ 5 = 438k · Median: 50k</p><p>For “what's typical” when there are outliers (incomes, house prices), use the median.</p>"},
  {t:"choice",q:"A town has a few billionaires. Which better describes a typical household's income?",opts:["The median","The mean"],a:0,fb:{1:"A few huge incomes drag the mean far above what most households earn."},why:"The billionaires pull the mean up<br>The median is the middle household, so it ignores them"},
  {t:"read",html:"<p>One catch for investment returns: the plain mean <b>overstates</b> growth. +50% then −50% has a mean of 0%, but $100 → $150 → $75 is a loss. Returns multiply, they don't add (Unit 2).</p>"},
  {t:"gen",n:3}
]},

{id:"stat-2",title:"Volatility: standard deviation",skill:"stat-spread",steps:[
  {t:"read",html:"<p>Two funds can both average 7% a year: one steady, one wild. The average doesn't show the difference. You need a measure of <b>spread</b>.</p><p>The simplest is the <b>range</b>: highest minus lowest. It's measured in <b>points</b> (percentage points), since it's a gap between two percents.</p>"
    +we("Returns: +12%, −8%, +5%. Range?",["Highest: 12. Lowest: −8","Range: 12 − (−8) = 12 + 8 = <b>20 points</b>"])},
  {t:"read",html:"<p>The range only looks at two values. The <b>standard deviation</b> (SD) uses all of them: it's roughly the typical distance from the mean. In finance, the SD of returns is called <b>volatility</b>, and it's the usual measure of risk.</p><p>Four steps:</p><p>1. Find the mean.<br>2. Find each value's distance from it.<br>3. Square the distances and average them. That's the <b>variance</b>.<br>4. Take the square root. That's the <b>SD</b>.</p>",
    code:"const m = mean(xs);\nconst variance = xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length;\nconst sd = Math.sqrt(variance);"},
  {t:"read",html:we("Returns: +4%, +10%, +4%, +10%. The mean is 7%. SD?",["Distances from 7: −3, +3, −3, +3","Squares: 9, 9, 9, 9. Average: 9 (the variance)","√9 = <b>3 points</b>"])
    +we("Returns: +2%, +6%, +8%, +10%, +14%. The mean is 8%. SD?",["Distances from 8: −6, −2, 0, +2, +6","Squares: 36, 4, 0, 4, 36. Average: 80 ÷ 5 = 16","√16 = <b>4 points</b>"])},
  {t:"num",q:"Returns: +2%, +12%, +2%, +12%. The mean is 7%. What's the standard deviation?",a:5,post:" pts",
    hints:[[25,"That's the variance. Take the square root."],[10,"That's the range. Each value is 5 away from the mean."]],why:"Distances from 7: −5, +5, −5, +5<br>Squares: 25 each. Average: 25<br>√25 = 5 points"},
  {fig:{k:"line",s:[[6,8,6,8],[-10,24,24,-10]],names:["Fund A","Fund B"],x:["Year 1","Year 4"],u:"%",dp:0,lo:-15,hi:30},t:"choice",q:"Fund A returned 6%, 8%, 6%, 8%. Fund B returned −10%, 24%, 24%, −10%. Which is riskier?",opts:["Fund B","Fund A","Same risk: both average 7%"],a:0,
    fb:{1:"A barely moves. B swings 17 points either side.",2:"Same average, very different spread. Risk is the spread."},why:"Both average 7%<br>A is always 1 point from the mean: SD 1<br>B is always 17 points away: SD 17"},
  {t:"gen",n:3}
]},

{id:"stat-3",title:"The bell curve",skill:"stat-normal",steps:[
  {t:"read",html:"<p>Many things, roughly including yearly stock returns, follow a <b>bell curve</b> (also called a normal distribution): most results land near the mean, and fewer the further out you go.</p><p>The <b>68–95–99.7 rule</b> says how many land within a given number of SDs of the mean:</p><p>• about <b>68%</b> within 1 SD<br>• about <b>95%</b> within 2 SD<br>• about <b>99.7%</b> within 3 SD</p>",widget:"bell"},
  {t:"read",html:we("Stocks average 8% a year with an SD of 15 points. Where do about 68% of years land?",["68% is within 1 SD: 8 − 15 and 8 + 15","<b>−7% to +23%</b>, about 2 years in 3","95% is within 2 SD: 8 ± 30, so −22% to +38%"])},
  {t:"choice",q:"A bond fund averages <b>6%</b> a year with an SD of <b>10</b> points. In about 2 of every 3 years (68%), the return is between:",opts:["−4% and +16%","−14% and +26%","−10% and +10%","+1% and +11%"],a:0,
    fb:{1:"That's ±2 SD: about 95% of years.",2:"Center the range on the mean, 6%.",3:"Go a full 10 points each way."},why:"68% is within 1 SD<br>6 − 10 = −4 and 6 + 10 = +16"},
  {fig:{k:"bell",mean:8,sd:15,u:"%",dp:0,from:-4,to:-1,cap:"Below −7%"},t:"read",html:"<p>The <b>tails</b> are what's left outside. The curve is symmetric, so they split evenly.</p>"
    +we("Same stocks (8%, SD 15). What share of years come in below −7%?",["−7% is 1 SD below the mean","Outside ±1 SD: 100 − 68 = 32%, split between the two tails","Below: 32 ÷ 2 = <b>16%</b>, about 1 year in 6"])},
  {t:"num",q:"The bond fund (6%, SD 10). Roughly what percent of years come in <b>above +26%</b>?",a:2.5,post:"%",tol:0.3,hints:[[5,"That counts both tails. Only the top one is above +26%."],[95,"That's the middle. The question asks about the top tail."],[16,"+26% is 2 SDs above, not 1: 6 + 2 × 10."]],why:"+26% is 2 SD above the mean: 6 + 2 × 10<br>Outside ±2 SD: 100 − 95 = 5%<br>Above: 5 ÷ 2 = 2.5%"},
  {t:"read",html:"<p>A warning: real markets have <b>fat tails</b>. Crashes happen more often than the bell curve says. Use it as a rough guide, not a guarantee.</p>"},
  {t:"gen",n:3}
]},

{id:"stat-4",title:"Correlation",skill:"stat-corr",steps:[
  {t:"read",html:"<p><b>Correlation</b> measures how two things move together, on a scale from −1 to +1:</p><p>• <b>+1</b>: always move together<br>• <b>0</b>: unrelated, knowing one tells you nothing about the other<br>• <b>−1</b>: always move opposite</p><p>In between is a tendency. Drag it and watch the dots.</p>",widget:"scatter"},
  {t:"read",html:"<p>To guess a correlation, ask: when one goes up, what does that do to the other?</p>"
    +we("Oil prices and oil company stocks",["Higher oil prices mean more profit for oil producers","So they tend to rise together","Correlation: <b>positive</b>"])},
  {t:"choice",q:"Oil prices and airline stocks: what's their correlation likely to be?",opts:["Negative","Strongly positive","Close to zero"],a:0,fb:{1:"Fuel is a big airline cost: oil up, airlines down.",2:"Fuel costs link them."},why:"Fuel is a big airline cost<br>Oil up means airline costs up, so their stocks tend to fall<br>They move opposite: negative"},
  {t:"choice",q:"Which correlation fits: “Knowing one tells you nothing about the other”?",opts:["0","+1","−1","+0.5"],a:0,fb:{1:"+1 means they always move together.",2:"−1 means they always move opposite.",3:"+0.5 means a tendency to move together."},why:"0 means no relationship"},
  {t:"read",html:"<p><b>Correlation isn't causation.</b> Ice cream sales and drownings rise together, but ice cream doesn't cause drowning. Hot weather drives both. Look for a third factor before deciding one thing causes another.</p>"},
  {t:"choice",q:"Funds that spend more on advertising have more money invested in them. What's the most likely explanation?",opts:["Bigger funds can afford more ads","Ads cause people to invest","It's a coincidence: correlation means nothing"],a:0,
    fb:{1:"Maybe partly, but correlation alone doesn't show cause. Look for a third factor.",2:"The link is real, but a third factor (size) explains it."},why:"Big funds have more money to spend on ads<br>So fund size drives both, not the ads alone"},
  {t:"gen",n:3}
]},

{id:"stat-5",title:"Diversification",skill:"stat-div",steps:[
  {fig:{k:"pie",parts:[["Stocks at 8%",60],["Bonds at 3%",40]],u:"%",center:"6%"},t:"read",html:"<p><b>Diversifying</b> means spreading your money over several investments. A portfolio's <b>return</b> is the <b>weighted average</b> of its parts: each return times the share of money in it.</p>"
    +we("60% in stocks returning 8%, 40% in bonds returning 3%",["Stocks: 0.6 × 8 = 4.8","Bonds: 0.4 × 3 = 1.2","Add: 4.8 + 1.2 = <b>6%</b>"])},
  {fig:{k:"pie",parts:[["Stocks at 9%",70],["Bonds at 4%",30]],u:"%",center:"?"},t:"num",q:"You hold 70% stocks returning 9% and 30% bonds returning 4%. What's the portfolio return?",a:7.5,post:"%",tol:0.01,hints:[[6.5,"That's a plain average. Weight them: 0.7 × 9 + 0.3 × 4."],[13,"Weight the returns; don't add them."]],why:"Stocks: 0.7 × 9 = 6.3<br>Bonds: 0.3 × 4 = 1.2<br>Add: 6.3 + 1.2 = 7.5%"},
  {t:"read",html:"<p>Here's the magic: the portfolio's <b>risk</b> is usually <b>less</b> than the weighted average of the parts' risks, as long as they don't move in lockstep. One's bad days are partly cancelled by the other's good days.</p><p>Drag the mix and the correlation. Lower correlation, lower risk, same return.</p>",widget:"mix",
    code:"const ret = w * rA + (1 - w) * rB;\nconst risk = Math.sqrt((w*sA)**2 + ((1-w)*sB)**2\n  + 2 * w * (1-w) * sA * sB * corr);"},
  {t:"read",html:"<p>With many <b>unrelated</b> investments (correlation 0) split evenly, there's a shortcut:</p><p><span class='f'>portfolio SD = one investment's SD ÷ √(number of them)</span></p>"
    +we("4 unrelated stocks, each with SD 20%, split evenly",["√4 = 2","20 ÷ 2 = <b>10%</b>","Half the risk, same average return"])},
  {t:"num",q:"25 unrelated stocks, each with SD 30%, equally weighted. What's the portfolio's SD?",a:6,post:"%",hints:[[30,"Unrelated risks partly cancel: divide by √25 = 5."],[1.2,"Divide by the square root of 25, which is 5."]],why:"√25 = 5<br>30 ÷ 5 = 6%<br>That's why index funds hold hundreds of stocks"},
  {t:"choice",q:"You split money evenly between two stocks with correlation <b>+1</b>. How much does that lower your risk compared with holding one?",opts:["Not at all","By half","To zero"],a:0,
    fb:{1:"They move in lockstep, so nothing cancels.",2:"That would need correlation −1."},why:"At +1 they always move together<br>So one's bad days are never offset by the other's good days<br>Diversifying only helps when correlation is below +1"},
  {t:"gen",n:3}
]}

]},
{id:"tvm",title:"Time value of money",blurb:"The capstone: what future money is worth today, NPV and IRR.",lessons:[

{id:"tvm-1",title:"A dollar today vs. tomorrow",skill:"tvm-pv",steps:[
  {t:"read",html:"<p>This unit ties together compounding (Unit 2), logs (Unit 4) and series (Unit 5) to answer one question that sits behind most money decisions:</p><p><b>How do you compare money that arrives at different times?</b></p><p>Lump sum or payments? Is this investment worth its price? By the end you'll use the two tools businesses use to decide: <b>NPV</b> and <b>IRR</b>.</p>"},
  {fig:{k:"chain",nodes:["PV today","FV later"],ops:["× (1 + r)ⁿ"],back:"÷ (1 + r)ⁿ: discounting"},t:"read",html:"<p>A dollar today is worth more than a dollar next year, because today's dollar can be invested and grow.</p><p>The <b>discount rate</b> r is what your money could earn instead. To bring a future amount back to today, divide by the growth factor. That's called <b>discounting</b>:</p><p><span class='f'>PV = FV ÷ (1 + r)<sup>n</sup></span></p>"
    +we("What's $1,100 next year worth today, at 10%?",["Going back 1 year: divide by 1.10","1,100 ÷ 1.10 = <b>$1,000</b>","Check: $1,000 invested at 10% grows to $1,100 ✓"]),
    code:"const pv = fv / Math.pow(1 + r, n);"},
  {t:"read",html:"<p>To compare two amounts, bring them to the <b>same time</b>, usually today.</p>"
    +we("$500 today, or $520 in a year? You could earn 6%.",["Bring $520 back to today: 520 ÷ 1.06 ≈ $490.57","Compare: $500 beats $490.57","Take the <b>$500 today</b>. (Or grow it: 500 × 1.06 = $530 next year, more than $520.)"])},
  {t:"choice",q:"Which is worth more: $1,000 today, or $1,040 in a year? You could earn 5% on money you have now.",opts:["$1,000 today","$1,040 next year","They're worth the same"],a:0,
    fb:{1:"Invest $1,000 at 5% and you'd have $1,050 next year, more than $1,040.",2:"$1,040 ÷ 1.05 = $990.48 in today's dollars, less than $1,000."},why:"Bring $1,040 back to today: 1,040 ÷ 1.05 = $990.48<br>$1,000 today is worth more"},
  {t:"read",html:"<p>Drag the sliders: the further away the money, and the higher the rate, the less it's worth today.</p>",widget:"discount"},
  {t:"read",html:"<p>For several years, divide by the compound factor. The questions give it to you.</p>"
    +we("What's $10,000 in 5 years worth today, at 10%? (1.10<sup>5</sup> ≈ 1.611)",["Going back 5 years: divide by 1.611","10,000 ÷ 1.611 ≈ <b>$6,207</b>"])},
  {fig:{k:"chain",nodes:["today: ?","$50,000"],ops:["12 yrs at 6%"],back:"÷ 2.012"},t:"num",q:"What's $50,000 in 12 years worth today, at 6%? (1.06<sup>12</sup> ≈ 2.012)",a:24850.89,pre:"$",tol:30,hints:[[100600,"That grows it forward. Divide by the factor."],[14000,"Discounting compounds: divide by 2.012."]],why:"Going back 12 years: divide by 2.012<br>50,000 ÷ 2.012 ≈ $24,851"},
  {t:"gen",n:3}
]},

{id:"tvm-2",title:"Valuing a stream of payments",skill:"tvm-stream",steps:[
  {t:"read",html:"<p>Many investments pay several times: rent, dividends, a pension. To value the whole stream, discount <b>each</b> payment back to today, then add them up (Unit 5's Σ):</p><p><span class='f'>PV = Σ C<sub>t</sub> ÷ (1 + r)<sup>t</sup></span></p><p>A <b>discount factor</b> is what $1 in a given year is worth today: 1 ÷ (1 + r)<sup>t</sup>.</p>"
    +we("Discount factors at 10%",["Year 1: 1 ÷ 1.1 = 0.909","Year 2: 1 ÷ 1.1<sup>2</sup> = 0.826","Year 3: 1 ÷ 1.1<sup>3</sup> = 0.751"]),
    code:"const pv = flows.reduce((s, c, t) => s + c / Math.pow(1 + r, t + 1), 0);"},
  {fig:{k:"flows",v:[0,2000,3000],l:["Now","Yr 1","Yr 2"],u:"$",dp:0},t:"read",html:"<p>Multiply each payment by its year's factor, then add.</p>"
    +we("$2,000 in year 1 and $3,000 in year 2, at 10%",["Year 1: 2,000 × 0.909 = $1,818","Year 2: 3,000 × 0.826 = $2,478","Add: 1,818 + 2,478 = <b>$4,296</b>"])},
  {fig:{k:"flows",v:[0,1000,1000,1000],l:["Now","Yr 1","Yr 2","Yr 3"],u:"$",dp:0},t:"num",q:"At 10% (factors 0.909, 0.826, 0.751), what's receiving $1,000 at the end of each of the next 3 years worth today?",a:2486,pre:"$",tol:2,hints:[[3000,"That ignores timing. Multiply each $1,000 by its factor."],[2253,"Each year gets its own factor: 0.909 + 0.826 + 0.751."]],why:"Year 1: 1,000 × 0.909 = 909<br>Year 2: 1,000 × 0.826 = 826<br>Year 3: 1,000 × 0.751 = 751<br>Add: $2,486"},
  {t:"read",html:"<p>When the payment is the <b>same every year</b> (an <b>annuity</b>), add the factors once. That total is the <b>annuity factor</b>, and the questions give it to you. Then it's one multiply.</p>"
    +we("$5,000 a year for 20 years, at 5% (annuity factor 12.462)",["5,000 × 12.462 = <b>$62,310</b> today","The payments add to $100,000, but the later ones are worth much less today"])},
  {t:"num",q:"You'll receive <b>$2,000</b> a year for 10 years. At 8%, the annuity factor is 6.71. What's the stream worth today?",a:13420,pre:"$",tol:2,hints:[[20000,"That's the total, ignoring time. Use the annuity factor: 2,000 × 6.71."],[298.06,"Multiply by the factor, don't divide."]],why:"PV = payment × annuity factor<br>2,000 × 6.71 = $13,420"},
  {t:"read",html:"<p>If the same payment lasts <b>forever</b> (a <b>perpetuity</b>), Unit 5's forever sum gives a neat shortcut:</p><p><span class='f'>PV = payment ÷ r</span></p>"
    +we("$2 a year forever, at 5%",["PV = payment ÷ rate","2 ÷ 0.05 = <b>$40</b>"])},
  {fig:{k:"flows",v:[3,3,3,3,3,3],l:["Yr 1","Yr 2","Yr 3","Yr 4","…","forever"],u:"$",dp:0},t:"num",q:"A preferred share pays $3 a year forever. At 6%, what's it worth today?",a:50,pre:"$",hints:[[0.18,"Divide by the rate: 3 ÷ 0.06."],[0.5,"Use the rate as a decimal: 0.06."]],why:"PV = payment ÷ rate<br>3 ÷ 0.06 = $50"},
  {t:"gen",n:3}
]},

{id:"tvm-3",title:"Net present value",skill:"tvm-npv",steps:[
  {t:"read",html:"<p>Now the decision tool. <b>NPV</b> (net present value) is what a project or investment is worth in today's dollars, after paying for it:</p><p><span class='f'>NPV = PV of what you get − what you pay</span></p><p>• NPV &gt; 0: it adds value. Do it.<br>• NPV &lt; 0: your money does better elsewhere. Skip it.</p>"
    +we("Pay $1,000 now to get $1,200 in 2 years. At 10% (year-2 factor 0.826)?",["PV of what you get: 1,200 × 0.826 = $991.20","Subtract what you pay: 991.20 − 1,000 = <b>−$8.80</b>","Negative, so skip it: just barely, your money does better at 10% elsewhere"]),
    code:"const npv = -cost + flows.reduce((s, c, t) => s + c / (1 + r) ** (t + 1), 0);\nconst doIt = npv > 0;"},
  {fig:{k:"flows",v:[-5000,2000,2000,2000],l:["Now","Yr 1","Yr 2","Yr 3"],u:"$",dp:0},t:"num",q:"Invest $5,000 now for $2,000 a year for 3 years. At 10% (factors 0.909, 0.826, 0.751), what's the NPV? (Type − if negative.)",a:-28,pre:"$",tol:2,
    hints:[[1000,"That ignores discounting. Multiply each $2,000 by its factor."],[4972,"That's the PV of the inflows. Subtract the $5,000 cost."]],why:"PV of inflows: 2,000 × (0.909 + 0.826 + 0.751) = 2,000 × 2.486 = $4,972<br>Subtract the cost: 4,972 − 5,000 = −$28<br>Just barely not worth it at 10%"},
  {t:"read",html:"<p>The discount rate matters a lot. A <b>lower</b> rate makes future cash worth <b>more</b> today, so NPV rises.</p><p>This project costs $10,000 now and pays $3,000 a year for 5 years. Drag the rate and watch NPV cross zero at about 15%. Remember that number for the next lesson.</p>",widget:"npv"},
  {t:"choice",q:"The $5,000 project above, at a 5% discount rate instead of 10%. What happens to the NPV?",opts:["It rises, and turns positive","It falls further","No change"],a:0,
    fb:{1:"A lower rate makes future cash flows worth more.",2:"NPV depends on the rate."},why:"A lower rate makes each future $2,000 worth more today<br>At 5% the inflows are worth about $5,446<br>NPV ≈ 5,446 − 5,000 = +$446"},
  {t:"read",html:"<p>What about NPV = 0 exactly? Then the project earns <b>exactly</b> the discount rate: it neither adds nor destroys value. That's the idea behind the next lesson.</p>"},
  {t:"gen",n:3}
]},

{id:"tvm-4",title:"Internal rate of return",skill:"tvm-irr",steps:[
  {t:"read",html:"<p>The <b>IRR</b> (internal rate of return) is the discount rate that makes NPV exactly 0. Put simply: it's the project's own yearly return.</p><p>For one year it's just the percent gain.</p>"
    +we("Invest $5,000, get $5,600 back in a year. IRR?",["Gain: 5,600 − 5,000 = $600","Divide by what you put in: 600 ÷ 5,000 = 0.12","IRR: <b>12%</b>"])},
  {fig:{k:"flows",v:[-8000,8800],l:["Now","Yr 1"],u:"$",dp:0},t:"num",q:"Invest $8,000, get $8,800 back in one year. What's the IRR?",a:10,post:"%",hints:[[800,"That's the dollar gain. Divide by $8,000."],[9.09,"Divide by what you put in: $8,000."]],why:"Gain: 8,800 − 8,000 = $800<br>800 ÷ 8,000 = 0.10 = 10%"},
  {t:"read",html:"<p>Over several years, the IRR is the <b>compound</b> yearly rate (like CAGR in Unit 6), not the total gain spread evenly.</p>"
    +we("Invest $1,000, get $1,611 after 5 years. IRR? (1.10<sup>5</sup> ≈ 1.611)",["Growth: 1,611 ÷ 1,000 = × 1.611","The factor given: 1.10<sup>5</sup> ≈ 1.611","IRR: <b>10%</b> a year. Not 61% ÷ 5 = 12.2%."])
    +"<p>For messy cash flows there's no formula. Software searches for the rate where NPV = 0, with a binary search like Unit 4's.</p>",
    code:"// search for the rate where npv(r) === 0\nlet lo = 0, hi = 1;\nfor (let i = 0; i < 50; i++) {\n  const mid = (lo + hi) / 2;\n  npv(mid) > 0 ? lo = mid : hi = mid;\n}\n// lo ≈ IRR"},
  {t:"choice",q:"Invest $10,000, get $20,110 back in 5 years. Which is the IRR? (1.15<sup>5</sup> ≈ 2.011)",opts:["15%","20%","101%","10%"],a:0,
    fb:{1:"That spreads the 101% gain evenly over 5 years. The IRR compounds.",2:"That's the total gain over 5 years, not the yearly rate.",3:"Check the factor given: 1.15<sup>5</sup> ≈ 2.011."},why:"Growth: 20,110 ÷ 10,000 = × 2.011<br>1.15<sup>5</sup> ≈ 2.011, so the IRR is 15% a year"},
  {t:"read",html:"<p>The rule: do it if the IRR beats your <b>hurdle rate</b>, what your money could earn elsewhere. That's the same decision as NPV &gt; 0 at that rate.</p>"
    +we("A project's IRR is 14%. Your money could earn 8% elsewhere.",["Compare: 14% vs 8%","The project beats the alternative: <b>do it</b>"])},
  {t:"choice",q:"A project's IRR is 9%. You could otherwise pay off a loan charging 11%. Do the project?",opts:["No: paying off the loan earns more","Yes: 9% is a good return","Yes: any positive IRR is worth it"],a:0,
    fb:{1:"Compare with your alternative: a guaranteed 11%.",2:"Not if your money could earn more elsewhere."},why:"Paying off the loan is a risk-free 11% return<br>The project's 9% doesn't clear that hurdle"},
  {t:"gen",n:3}
]},

{id:"tvm-5",title:"Putting it all together",skill:"tvm-mixed",steps:[
  {t:"read",html:"<p>The big idea: <b>compare money at different times by converting it to today's dollars</b>, at the rate your money could otherwise earn. Then weigh the risk.</p><p>Pay off debt or invest? Lump sum or payments? Lease or buy? All the same question.</p>"},
  {t:"read",html:"<p><b>Lump sum or payments?</b> Value the payments today with the annuity factor, then compare.</p>"
    +we("$200,000 now, or $30,000 a year for 10 years? At 5%, the annuity factor is 7.722.",["Payments in today's dollars: 30,000 × 7.722 = $231,660","Compare: $231,660 vs $200,000","Here the <b>payments</b> are worth more"])},
  {t:"choice",q:"Lottery win: $1,000,000 now, or $50,000 a year for 20 years. At 5%, the 20-year annuity factor is 12.462. Which is worth more?",opts:["The lump sum","The yearly payments","They're equal: both are $1,000,000"],a:0,
    fb:{1:"Value the payments today: 50,000 × 12.462 = $623,100.",2:"The payments add to $1,000,000 only if you ignore when they arrive."},why:"Payments in today's dollars: 50,000 × 12.462 = $623,100<br>Compare: $623,100 vs $1,000,000<br>Take the lump sum (and invest it)"},
  {t:"read",html:"<p><b>Pay off debt or invest?</b> Paying off a loan earns its interest rate, <b>guaranteed</b>. Investing earns an <b>expected</b> rate, with risk.</p>"
    +we("A loan at 6%, or investing at an expected 8%?",["Paying the loan: a sure 6%","Investing: 8% on average, but it could be less","A close call: investing wins on average, but it isn't certain"])},
  {t:"choice",q:"You have $5,000 spare. Credit card debt charges 20%; stocks are expected to return 7%. Which is the better bet?",opts:["Pay off the card","Invest in stocks","Split it evenly"],a:0,
    fb:{1:"Paying off 20% debt is a guaranteed 20% return. Stocks only expect 7%, with risk.",2:"Every dollar on the card costs 20%. Pay that first."},why:"Paying off the card: a guaranteed 20%<br>Stocks: an uncertain 7%<br>A guaranteed 20% wins easily"},
  {t:"read",html:"<p><b>Monthly payments</b> work the same way, with a monthly rate and a monthly annuity factor.</p>"
    +we("A car lease costs $500 a month for 36 months. At 0.5% a month, the factor is 32.871.",["500 × 32.871 = <b>$16,436</b> in today's dollars","Not 500 × 36 = $18,000: later payments are worth less today"])},
  {t:"read",html:"<p>That's the core of the course: percentages, compounding, algebra, logs, series, graphs, probability, statistics and time value. The units after this one apply them to real money: taxes, mortgages, investing and more. Keep your review streak going: spaced review is what makes it stick.</p>"},
  {t:"gen",n:3}
]}

]},
{id:"tax",title:"Taxes and registered accounts",blurb:"Brackets, deductions, RRSP vs. TFSA, and tax drag (Canadian accounts).",lessons:[

{id:"tax-1",title:"Marginal vs. average tax rate",skill:"tax-marginal",steps:[
  {t:"read",html:"<p>Taxes are the biggest expense most people never calculate. This unit uses percentages (Unit 1) and compounding (Unit 2) to answer questions like:</p><p><b>Does a raise ever cost me money? Is a deduction or a credit worth more? RRSP or TFSA?</b></p><p>The numbers here are simple <b>example</b> rates, not real ones, so you can focus on how the rules work.</p>"},
  {fig:{k:"bars",items:[["First $50k",20],["$50k–$100k",30,"fc2"],["Above $100k",40,"fbad"]],u:"%",dp:0,lw:100,note:"Example brackets. Each rate taxes only its own slice."},t:"read",html:"<p>Income tax uses <b>brackets</b>. Your income is cut into <b>slices</b>, and each slice is taxed at its own rate.</p><p>The example brackets for this whole unit:</p><p class='ex'>20% on the first $50,000<br>30% on the slice from $50,000 to $100,000<br>40% on anything above $100,000</p><p>(Real brackets change every year, and Canada has federal and provincial ones.)</p>",
    code:"const brackets = [[50000, 0.2], [100000, 0.3], [Infinity, 0.4]];\nlet tax = 0, lo = 0;\nfor (const [hi, rate] of brackets) {\n  if (income > lo) tax += (Math.min(income, hi) - lo) * rate;\n  lo = hi;\n}"},
  {t:"read",html:"<p>To find the tax: cut the income into slices, tax each slice, add them up.</p>"
    +we("How much tax on $60,000?",["Slice 1: the first $50,000 at 20% → 50,000 × 0.2 = $10,000","Slice 2: the remaining $10,000 at 30% → 10,000 × 0.3 = $3,000","Nothing is above $100,000, so there's no 40% slice","Total: 10,000 + 3,000 = <b>$13,000</b>"])},
  {fig:{k:"chain",nodes:["$90,000","first $50,000","next $40,000"],ops:["split","the rest"]},t:"num",q:"With the example brackets, how much tax is owed on $90,000?",a:22000,pre:"$",hints:[[27000,"That charges 30% on all of it. The first $50,000 is only at 20%."],[18000,"Only the first $50,000 is at 20%. The next $40,000 is at 30%."],[12000,"That's just the second slice. Add the first slice's tax too."]],why:"First $50,000 at 20%: 50,000 × 0.2 = $10,000<br>Next $40,000 at 30%: 40,000 × 0.3 = $12,000<br>Total: 10,000 + 12,000 = $22,000"},
  {t:"read",html:"<p>Two different \"tax rates\" describe the same person:</p><p><b>Marginal rate</b>: the rate on your <b>next</b> dollar, i.e. your top bracket.<br><b>Average rate</b>: total tax ÷ total income. It's always lower, because the lower slices pay less.</p>"
    +we("Marginal and average rate on $60,000 (tax $13,000)",["Marginal: $60,000 is in the 30% bracket, so the next dollar pays <b>30%</b>","Average: 13,000 ÷ 60,000 = 0.2167 → <b>21.7%</b>"])},
  {t:"num",q:"Tax on $90,000 is $22,000. What's the <b>average</b> tax rate?",a:24.44,post:"%",tol:0.05,hints:[[30,"That's the marginal rate, on the last dollar. Average = 22,000 ÷ 90,000."],[0.24,"Turn the decimal into a percent: × 100."]],why:"Average = total tax ÷ income<br>22,000 ÷ 90,000 = 0.2444<br>× 100 = 24.44%"},
  {t:"read",html:"<p>Drag the income. Watch the marginal rate jump at each bracket line, while the average rate rises smoothly underneath it.</p>",widget:"brackets"},
  {t:"choice",q:"A raise pushes you into a higher bracket. What happens to your take-home pay?",opts:["It still goes up: only the new dollars pay the higher rate","It can go down, because all your income is now taxed more","It stays the same"],a:0,
    fb:{1:"A common myth. Brackets tax slices, so the rest of your income is taxed exactly as before.",2:"You keep part of every extra dollar."},why:"Only the dollars above the bracket line pay the higher rate<br>Everything below is taxed exactly as before<br>So a raise never lowers your take-home pay"},
  {t:"gen",n:3}
]},

{id:"tax-2",title:"Deductions vs. credits",skill:"tax-deduct",steps:[
  {t:"read",html:"<p>Two things can lower your tax bill, and they work differently:</p><p>A <b>deduction</b> lowers your <b>taxable income</b>. The tax you save is the deduction × your marginal rate, because it removes dollars from your top slice.</p><p>Examples: RRSP contributions, union dues, child care costs.</p>"
    +we("Marginal rate 30%. How much does a $2,000 deduction save?",["The deduction removes $2,000 from your top slice","That slice was taxed at 30%","Saving: 2,000 × 0.3 = <b>$600</b>"]),code:"const deductionSaves = deduction * marginalRate;"},
  {t:"num",q:"Your marginal rate is 40%. A $3,000 deduction saves how much tax?",a:1200,pre:"$",hints:[[3000,"A deduction cuts income, not tax. It saves 40% of 3,000."],[1800,"That's what the deduction still costs you. The saving is 40%."]],why:"The deduction removes $3,000 taxed at 40%<br>0.4 × 3,000 = $1,200"},
  {fig:{k:"bars",items:[["$2,000 deduction",600],["$500 credit",500,"fc2"]],u:"$",dp:0,lw:116,note:"Tax saved at a 30% marginal rate"},t:"read",html:"<p>A <b>credit</b> comes straight off your <b>tax bill</b>, dollar for dollar. It saves the same amount whatever your income.</p>"
    +we("Marginal rate 30%. A $2,000 deduction or a $500 credit?",["Deduction: 2,000 × 0.3 = $600 saved","Credit: $500 off the tax = $500 saved","<b>The deduction</b> saves more here. At a 20% rate it would save only $400, and the credit would win."]),code:"const creditSaves = credit;"},
  {t:"choice",q:"Marginal rate 20%. Which saves more: a $2,000 deduction or a $500 credit?",opts:["The $500 credit","The $2,000 deduction","They save the same"],a:0,
    fb:{1:"The deduction saves 20% × 2,000 = $400. The credit saves $500.",2:"Work out each: $400 vs $500."},why:"Deduction: 2,000 × 0.2 = $400<br>Credit: $500<br>The credit saves more"},
  {t:"gen",n:3}
]},

{id:"tax-3",title:"RRSP vs. TFSA",skill:"tax-reg",steps:[
  {t:"read",html:"<p>Canada has two main accounts where investments grow with <b>no yearly tax</b>. They differ in <b>when</b> you pay tax:</p><p><b>RRSP</b>: contributions are a <b>deduction</b> now. Withdrawals are <b>taxed</b> as income later. Room is 18% of last year's earned income, up to a yearly maximum.</p><p><b>TFSA</b>: no deduction going in. Growth and withdrawals are <b>tax-free</b>. Room builds every year from age 18, and what you withdraw comes back as room the next year.</p>"},
  {t:"read",html:"<p><b>TFSA</b>: pay tax first, invest what's left, never pay tax again.</p>"
    +we("$2,000 of income, 25% tax now, into a TFSA that doubles (×2). What do you withdraw?",["Pay tax first: 2,000 × 0.75 = $1,500 left","Invest it: 1,500 × 2 = $3,000","Withdrawals are tax-free: you keep <b>$3,000</b>"])},
  {fig:{k:"chain",nodes:["$5,000","after tax","?"],ops:["− 30% tax","× 3.207"]},t:"num",q:"$5,000 of income, 30% tax now, invested in a TFSA that grows ×3.207 over 20 years. What can you withdraw tax-free?",a:11224.5,pre:"$",tol:5,hints:[[16035,"The TFSA takes after-tax money: tax comes off the $5,000 first."],[3500,"That's what goes in. Now let it grow ×3.207."]],why:"Tax first: 5,000 × 0.7 = $3,500<br>Grow: 3,500 × 3.207 = $11,224.50<br>Withdraw tax-free: $11,224.50"},
  {t:"read",html:"<p><b>RRSP</b>: invest the whole amount now (the deduction cancels the tax), and pay tax when you take it out.</p>"
    +we("$2,000 into an RRSP, grows ×2, 25% tax on withdrawal. What do you keep?",["No tax now: invest all $2,000","Grow: 2,000 × 2 = $4,000","Tax on the way out: 4,000 × 0.75 = <b>$3,000</b>","Same as the TFSA, because the tax rate was 25% both times"])},
  {fig:{k:"chain",nodes:["$5,000","grown","?"],ops:["× 3.207","− 20% tax"]},t:"num",q:"Same $5,000 into an RRSP instead (no tax now), grows ×3.207, and you pay 20% tax on withdrawal in retirement. What do you keep?",a:12828,pre:"$",tol:5,hints:[[16035,"RRSP withdrawals are taxed: take off 20%."],[11224.5,"That's the TFSA result. Here the tax is 20%, at the end."]],why:"No tax now: invest all $5,000<br>Grow: 5,000 × 3.207 = $16,035<br>Tax on the way out: 16,035 × 0.8 = $12,828<br>More than the TFSA, because the rate dropped from 30% to 20%"},
  {t:"read",html:"<p>Why do they match when the rate is the same? Both are just three multiplications, in a different order:</p><p class='ex'>TFSA: income × (1 − t<sub>now</sub>) × growth<br>RRSP: income × growth × (1 − t<sub>later</sub>)</p><p>Order doesn't matter in multiplication, so <b>only the two tax rates decide</b>: lower rate later → RRSP wins; higher rate later → TFSA wins.</p>",
    code:"const tfsa = income * (1 - tNow) * growth;\nconst rrsp = income * growth * (1 - tLater);\n// tNow === tLater → tfsa === rrsp"},
  {t:"read",html:"<p>There's also the <b>FHSA</b>, for a first home: deductible going in like an RRSP, and tax-free coming out like a TFSA when used for a qualifying home purchase.</p>"},
  {t:"gen",n:3}
]},

{id:"tax-4",title:"Taxes on investment income",skill:"tax-invest",steps:[
  {t:"read",html:"<p>Outside a registered account (a <b>regular</b> or non-registered account), different kinds of investment income are taxed differently:</p><p><b>Interest</b>: fully taxed at your marginal rate, every year.<br><b>Capital gains</b> (selling for more than you paid): currently only <b>half</b> of the gain is taxable (the inclusion rate), and only when you sell.<br><b>Canadian dividends</b>: get a dividend tax credit, so they're taxed less than interest.</p><p>Rules like the inclusion rate can change, so check current ones before acting.</p>"},
  {t:"read",html:"<p>For a capital gain: halve it, then apply your marginal rate.</p>"
    +we("A $4,000 capital gain at a 30% marginal rate. How much tax?",["Taxable part: 4,000 × 0.5 = $2,000","Tax: 2,000 × 0.3 = <b>$600</b>","So the gain is effectively taxed at 15%, half your rate"])},
  {fig:{k:"chain",nodes:["$10,000 gain","taxable part","?"],ops:["× ½","× 40%"]},t:"num",q:"You sell for a $10,000 capital gain. Half is taxable, and your marginal rate is 40%. How much tax?",a:2000,pre:"$",hints:[[4000,"Only half the gain is taxable: 10,000 × 0.5 first."],[5000,"That's the taxable part. Multiply by 40%."]],why:"Taxable part: 10,000 × 0.5 = $5,000<br>Tax: 5,000 × 0.4 = $2,000"},
  {t:"read",html:"<p>Interest has no discount: the whole amount is taxed. What you keep is (1 − rate) of it.</p>"
    +we("$500 of interest at a 30% marginal rate. What do you keep?",["Tax: 500 × 0.3 = $150","Keep: 500 − 150 = <b>$350</b>","Shortcut: 500 × 0.7 = $350"])},
  {t:"num",q:"$1,000 of interest at a 40% marginal rate. What do you keep?",a:600,pre:"$",hints:[[800,"Interest isn't like capital gains: all of it is taxed."],[400,"That's the tax. Keep the rest."]],why:"Tax: 1,000 × 0.4 = $400<br>Keep: 1,000 − 400 = $600"},
  {t:"gen",n:3}
]},

{id:"tax-5",title:"Tax drag",skill:"tax-drag",steps:[
  {t:"read",html:"<p>In a regular account, tax taken from your returns <b>every year</b> shrinks the rate you compound at. That's <b>tax drag</b>.</p><p>The after-tax return is the return × (1 − tax rate).</p>"
    +we("7% interest, taxed at 40% each year. What's the after-tax return?",["You keep 1 − 0.4 = 0.6 of each year's return","7 × 0.6 = <b>4.2%</b>","Not 7 − 4 = 3%: the tax is 40% <i>of</i> the return, not 40 points"]),code:"const afterTax = r * (1 - taxRate);"},
  {t:"num",q:"A 5% return is taxed at 30% every year. What's the after-tax return?",a:3.5,post:"%",tol:0.01,hints:[[2,"Take 30% of the return, not 3 points: 5 × 0.7."],[1.5,"That's the tax. What's left is 5 − 1.5."]],why:"You keep 1 − 0.3 = 0.7 of the return<br>5 × 0.7 = 3.5%"},
  {t:"read",html:"<p>Over decades the gap compounds, because the lower rate is applied again and again (Unit 2). Drag the sliders to see a sheltered account pull away from a taxed one.</p>",widget:"drag",code:"const taxable = Math.pow(1 + afterTax, years);\nconst sheltered = Math.pow(1 + r, years);"},
  {t:"read",html:"<p>If you can't shelter everything, put the <b>most heavily taxed</b> income inside the TFSA or RRSP. This is called <b>asset location</b>.</p>"
    +we("A GIC (interest) or a stock fund (mostly gains): which goes in the TFSA? Rate 40%, both return 6%.",["GIC outside: 6 × 0.6 = 3.6% after tax, a loss of 2.4 points","Stock fund outside: half taxed, 6 − 6 × 0.5 × 0.4 = 4.8%, a loss of 1.2 points","Sheltering the GIC saves more: <b>put the GIC in the TFSA</b>"])},
  {t:"choice",q:"You can shelter only one fund in your TFSA: a bond fund (interest) or a stock fund (mostly capital gains). Which, all else equal?",opts:["The bond fund","The stock fund","It doesn't matter"],a:0,
    fb:{1:"Interest is taxed more heavily than capital gains, so sheltering it saves more.",2:"Different income is taxed differently."},why:"Interest is fully taxed; capital gains only half<br>Sheltering the bond fund saves more tax<br>Shelter the most heavily taxed income first: asset location"},
  {t:"read",html:"<p>Rules of thumb (not personal advice): use registered room first; pick RRSP vs. TFSA by comparing your tax rate now with what you expect later; keep the most heavily taxed income sheltered. For your own situation, check the CRA's current rules or ask a fee-only planner.</p>"},
  {t:"gen",n:3}
]}

]},

{id:"bond",title:"Bonds and yields",blurb:"Coupons, prices, yields, and why bond prices fall when rates rise.",lessons:[

{id:"bond-1",title:"How a bond works",skill:"bond-basics",steps:[
  {t:"read",html:"<p>Bonds are the other half of most portfolios, next to stocks. Most balanced funds and pension plans hold them, and GICs work in a similar way.</p><p>This unit uses present value (Unit 9) to answer:</p><p><b>What is a bond worth? Why do bond prices fall when the news says \"rates are up\"? Is a high yield a good deal?</b></p>"},
  {fig:{k:"flows",v:[-2000,80,80,2080],l:["Buy","Yr 1","Yr 2","Yr 3"],u:"$",dp:0},t:"read",html:"<p>A <b>bond</b> is a loan you make to a government or company. Three numbers describe it:</p><p><b>Face value</b>: what you get back at the end (often $1,000).<br><b>Maturity</b>: when that happens.<br><b>Coupon rate</b>: the yearly interest, as a % of face value.</p>"
    +we("A $2,000 bond, 4% coupon, 3 years. What does it pay?",["Coupon: 2,000 × 0.04 = $80 a year","Years 1 and 2: $80 each","Year 3: the last $80 plus the $2,000 back = $2,080","Total cash: 3 × 80 + 2,000 = <b>$2,240</b>"]),
    code:"const coupon = face * couponRate; // 2000 * 0.04 = 80\nconst flows = [80, 80, 2080];"},
  {t:"num",q:"A $5,000 bond has a 3% coupon. How much interest does it pay per year?",a:150,pre:"$",hints:[[15000,"Turn the rate into a decimal: 3% = 0.03."],[75,"That's a half-year payment. The question asks for the year."]],why:"Coupon = face × coupon rate<br>5,000 × 0.03 = $150"},
  {t:"read",html:"<p>Canadian bonds usually pay the coupon <b>twice a year</b>: each payment is half the yearly amount.</p>"
    +we("A $2,000 bond with a 4% coupon, paid twice a year",["Yearly coupon: 2,000 × 0.04 = $80","Each payment: 80 ÷ 2 = <b>$40</b>, every six months"])},
  {t:"num",q:"How much is each payment on a $1,000 bond with a 5% coupon, paid twice a year?",a:25,pre:"$",hints:[[50,"That's the yearly total. Each payment is half."]],why:"Yearly coupon: 1,000 × 0.05 = $50<br>Each payment: 50 ÷ 2 = $25"},
  {t:"gen",n:3}
]},

{id:"bond-2",title:"Pricing a bond",skill:"bond-price",steps:[
  {t:"read",html:"<p>A bond's price is the <b>present value</b> of everything it pays: Unit 9 again. Discount each payment back to today and add them up.</p><p>The discount rate is the <b>market yield</b>: what new, similar bonds pay right now.</p>"
    +we("A $1,000 bond, 6% coupon, 2 years left. Market yield is 5%. Price?",["Payments: $60 in year 1, $1,060 in year 2","Year 1: 60 ÷ 1.05 = $57.14","Year 2: 1,060 ÷ 1.05<sup>2</sup> = 1,060 ÷ 1.1025 = $961.45","Price: 57.14 + 961.45 = <b>$1,018.59</b>"])},
  {t:"read",html:"<p>For longer bonds, use two shortcuts (the questions give them to you):</p><p><b>Annuity factor</b>: what $1 a year for every year is worth today. Multiply the coupon by it.<br><b>Discount factor</b>: what $1 at the end is worth today. Multiply the face value by it.</p><p><span class='f'>price = coupon × annuity factor + face × discount factor</span></p>"
    +we("$1,000 bond, 3% coupon, 4 years, market yield 5% (annuity factor 3.546, discount factor 0.8227)",["Coupons: 30 × 3.546 = $106.38","Face: 1,000 × 0.8227 = $822.70","Price: 106.38 + 822.70 = <b>$929.08</b>"]),
    code:"const price = coupon * (1 - (1 + y) ** -n) / y + face * (1 + y) ** -n;"},
  {fig:{k:"flows",v:[0,50,50,50,50,1050],l:["Now","Yr 1","Yr 2","Yr 3","Yr 4","Yr 5"],u:"$",dp:0,note:"What's this stream worth today at 4%?"},t:"num",q:"A 5-year $1,000 bond pays a 5% coupon. Market yield is 4%: annuity factor 4.452, discount factor 0.8219. What's its price?",a:1044.5,pre:"$",tol:1,
    hints:[[222.6,"That's the coupons only. Add 1,000 × 0.8219."],[821.9,"That's the face value only. Add 50 × 4.452."],[1250,"That ignores the time value of money."]],why:"Coupon: 1,000 × 0.05 = $50<br>Coupons: 50 × 4.452 = $222.60<br>Face: 1,000 × 0.8219 = $821.90<br>Price: 222.60 + 821.90 = $1,044.50"},
  {t:"read",html:"<p>Notice the two examples: the $1,018.59 and $1,044.50 bonds trade above $1,000, and the $929.08 one below. Compare each coupon with the market yield:</p><p><b>Coupon above market yield → premium</b> (above $1,000): it pays more than new bonds, so buyers pay extra.<br><b>Coupon below → discount</b> (below $1,000).<br><b>Equal → par</b> ($1,000).</p>"},
  {t:"read",html:"<p>Drag the yield and watch the price cross $1,000 exactly where the yield equals the coupon.</p>",widget:"bondprice"},
  {t:"gen",n:3}
]},

{id:"bond-3",title:"Rates up, prices down",skill:"bond-inverse",steps:[
  {t:"read",html:"<p>A bond's coupon is fixed. When market rates change, its <b>price</b> moves instead.</p>"
    +we("You own a $1,000 bond paying 4%. Rates rise and new bonds pay 5%. Can you sell yours for $1,000?",["A buyer could pay $1,000 for a new bond and get $50 a year","Yours pays only $40 a year","So nobody pays $1,000 for it: the price <b>falls</b> until it's as good a deal as a new bond"]),
    code:"// rates up → price down\n// rates down → price up"},
  {t:"read",html:"<p><b>Bond prices and yields move in opposite directions.</b> Longer bonds move more: they're stuck with the old coupon for longer.</p><p>Drag the yield and compare the 2-, 10- and 30-year bonds.</p>",widget:"rates"},
  {t:"read",html:"<p><b>Duration</b> measures how sensitive a bond is to rates. A handy approximation:</p><p><span class='f'>% price change ≈ −duration × change in yield</span></p><p>The minus sign is the \"opposite directions\" rule.</p>"
    +we("Duration 8, rates up 1 point",["−8 × (+1) = −8","Price falls about <b>8%</b>"])
    +we("Duration 4, rates down 0.25 points",["−4 × (−0.25) = +1","Price rises about <b>1%</b>"]),code:"const pctChange = -duration * dYield;"},
  {t:"num",q:"A bond fund has a duration of 6. Rates fall by 0.5 points. About what percent does it gain?",a:3,post:"%",tol:0.01,hints:[[-3,"Rates fell, so prices rise."],[6,"Multiply by the size of the move: 6 × 0.5."]],why:"% change ≈ −duration × change in yield<br>−6 × (−0.5) = +3<br>The fund gains about 3%"},
  {t:"choice",q:"You'll need your money in 2 years and want to avoid losing value if rates rise. Which fits better?",opts:["A 2-year bond held to maturity","A 30-year bond","They carry the same rate risk"],a:0,
    fb:{1:"A 30-year bond can drop a lot in price if rates rise before you sell.",2:"Longer bonds have much higher duration."},why:"Hold a bond to maturity and you get the face value back, whatever rates do in between<br>A 30-year bond would have to be sold early, at whatever its price is then"},
  {t:"gen",n:3}
]},

{id:"bond-4",title:"Yields",skill:"bond-yield",steps:[
  {t:"read",html:"<p>The <b>current yield</b> is the simplest measure: what the coupons pay you, as a % of the price you pay.</p><p><span class='f'>current yield = yearly coupon ÷ price</span></p>"
    +we("A bond pays $50 a year and costs $1,250. Current yield?",["50 ÷ 1,250 = 0.04","× 100 = <b>4%</b>","Divide by the price you pay, not the face value"]),code:"const currentYield = coupon / price;"},
  {t:"num",q:"A bond pays $40 a year and costs $800. What's its current yield?",a:5,post:"%",hints:[[4,"Divide by the price you pay, $800, not the face value."],[0.05,"That's the decimal. × 100."]],why:"40 ÷ 800 = 0.05<br>× 100 = 5%"},
  {t:"read",html:"<p>Current yield ignores the gain or loss at maturity. <b>Yield to maturity</b> (YTM) counts it: it's the bond's IRR (Unit 9), the one rate that makes the PV of all its payments equal the price. That's the number quoted as a bond's \"yield\".</p><p>A <b>zero-coupon</b> bond pays nothing until the end, so its YTM is just the growth rate from price to face value.</p>"
    +we("A zero-coupon bond pays $1,000 in 5 years and costs $783.53. Yield? (1.05<sup>5</sup> ≈ 1.2763)",["Try 5%: 783.53 × 1.2763 ≈ 1,000 ✓","So the YTM is <b>5% a year</b>","Not the total gain ÷ 5: 216.47 ÷ 783.53 ÷ 5 = 5.5%, which ignores compounding"]),
    code:"// YTM: search for the rate where bondPrice(rate) === price"},
  {fig:{k:"flows",v:[-508.35,0,0,0,0,0,0,0,0,0,1000],l:["Now","","","","","5","","","","","Yr 10"],u:"$",dp:0},t:"choice",q:"A zero-coupon bond pays $1,000 in 10 years and costs $508.35. What's its yield? (1.07<sup>10</sup> ≈ 1.967)",opts:["7%","9.7%","96.7%","5%"],a:0,
    fb:{1:"That spreads the gain evenly. The yield compounds.",2:"That's the total gain over 10 years.",3:"508.35 × 1.05<sup>10</sup> is only about 828."},why:"Try 7%: 508.35 × 1.967 ≈ 1,000 ✓<br>So the yield is 7% a year"},
  {t:"read",html:"<p>For a coupon bond bought away from $1,000, YTM adds the gain or loss at the end:</p>"
    +we("A 4% coupon bond bought for $950, held to maturity",["Coupons pay 4% of face","Plus a $50 gain when $1,000 comes back","So YTM is <b>above 4%</b>. Bought for $1,050, you'd lose $50 and YTM would be below 4%."])},
  {t:"gen",n:3}
]},

{id:"bond-5",title:"Credit risk and the yield curve",skill:"bond-credit",steps:[
  {fig:{k:"bars",items:[["Government",3.5],["Corporate",5,"fc2"]],u:"%",dp:1,lw:100},t:"read",html:"<p>Riskier borrowers pay more. The extra yield over a government bond of the same maturity is the <b>credit spread</b>, quoted in <b>basis points</b> (1 bp = 0.01%, so 1 point = 100 bp).</p>"
    +we("Government 3.5%, corporate 5%. Spread?",["5 − 3.5 = 1.5 points","1.5 × 100 = <b>150 bp</b>"])},
  {t:"num",q:"A government bond yields 2.75%; a corporate bond with the same maturity yields 4.5%. What's the credit spread, in basis points?",a:175,post:" bp",hints:[[1.75,"That's in percentage points. × 100 for basis points."],[450,"Subtract the government yield first."]],why:"4.5 − 2.75 = 1.75 points<br>1.75 × 100 = 175 bp"},
  {fig:{k:"tree",root:"$100 in",b:[["95%","paid: $110"],["5%","default: $50 back","fbox"]]},t:"read",html:"<p>A high yield isn't a free lunch: it's partly payment for the chance of <b>default</b>. Use Unit 7's expected value: weight each outcome by its chance.</p>"
    +we("A one-year bond promises 10%. 5% chance of default, in which case you get back 50%. Expected return?",["Paid (95%): $1 becomes 1.10 → 0.95 × 1.10 = 1.045","Default (5%): $1 becomes 0.50 → 0.05 × 0.50 = 0.025","Expected: 1.045 + 0.025 = 1.07","Return: 1.07 − 1 = <b>7%</b>, well below the promised 10%"]),
    code:"const expected = (1 - pDefault) * (1 + y) + pDefault * recovery - 1;"},
  {fig:{k:"tree",root:"$100 in",b:[["97%","paid: $108"],["3%","default: $40 back","fbox"]]},t:"num",q:"A one-year bond promises 8%. There's a 3% chance of default, in which case you get back 40%. What's the expected return?",a:5.96,post:"%",tol:0.05,
    hints:[[8,"Weight in the chance of default."],[5,"Default costs more than 3 points: you'd lose 60% of your money."]],why:"Paid: 0.97 × 1.08 = 1.0476<br>Default: 0.03 × 0.40 = 0.012<br>Expected: 1.0476 + 0.012 = 1.0596<br>Return: 1.0596 − 1 = 5.96%, about 2 points below the promised 8%"},
  {fig:{k:"line",s:[[3,3.4,3.7,3.9,4],[4.5,4.2,3.9,3.7,3.6]],names:["Normal","Inverted"],x:["Short term","30 yrs"],u:"%",dp:1,lo:2.5,hi:5},t:"read",html:"<p>The <b>yield curve</b> plots yields against maturity:</p><p><b>Normal</b>: slopes <b>up</b>. Lenders want more for tying money up longer.<br><b>Inverted</b>: short rates above long rates. This has often come before recessions.<br><b>Flat</b>: about the same for all maturities.</p>"},
  {t:"gen",n:3}
]}

]},

{id:"opt",title:"Options basics",blurb:"Calls, puts, payoffs, leverage and hedging: what options do and how they can lose everything.",lessons:[

{id:"opt-1",title:"Calls and puts",skill:"opt-basics",steps:[
  {t:"read",html:"<p>Options show up in finance news, trading apps and some funds' strategies. They can be used as <b>insurance</b> or as a very risky <b>bet</b>, and it pays to know which is which.</p><p>This unit uses expected value (Unit 7) and percent change (Unit 1) to answer:</p><p><b>What does an option pay? Why can a small stock move double your money or wipe it out? When is an option worth its price?</b></p>"},
  {t:"read",html:"<p>An <b>option</b> is a contract that gives you the <b>right, but not the obligation</b>, to trade a stock at a set price (the <b>strike</b>) until a set date (<b>expiry</b>).</p><p><b>Call</b>: the right to <b>buy</b> at the strike. You want the stock to go <b>up</b>.<br><b>Put</b>: the right to <b>sell</b> at the strike. You want it to go <b>down</b>.</p>"
    +we("Why is each one worth having? Strike $50.",["Call, stock rises to $60: you can buy at $50 something worth $60","Put, stock falls to $40: you can sell at $50 something worth only $40","Wrong way? Just don't use it: it's a right, not a duty"]),
    code:"const option = { type: 'call', strike: 50, expiry: '2027-06-18', premium: 2.00 };"},
  {t:"choice",q:"You think a stock will fall. Which option would you buy?",opts:["A put","A call"],a:0,fb:{1:"A call pays when the stock rises."},why:"A put lets you sell at the strike<br>The further the stock falls, the more that's worth"},
  {t:"read",html:"<p>Every option has two sides:</p><p>The <b>buyer</b> pays the price, called the <b>premium</b>, and gets the right. They choose whether to use (<b>exercise</b>) it.<br>The <b>seller</b> keeps the premium whatever happens, and takes on the <b>obligation</b>: if the buyer exercises, the seller must trade.</p>"},
  {t:"read",html:"<p>Options are quoted <b>per share</b>, but one contract covers <b>100 shares</b>.</p>"
    +we("A put is quoted at $2.50. What do 3 contracts cost?",["One contract: 2.50 × 100 = $250","Three: 250 × 3 = <b>$750</b>"])},
  {fig:{k:"chain",nodes:["$1.80 a share","?"],ops:["× 100 shares"]},t:"num",q:"A call is quoted at $1.80. What does one contract cost?",a:180,pre:"$",hints:[[1.8,"That's per share. A contract is 100 shares."],[18,"× 100, not × 10."]],why:"A contract covers 100 shares<br>1.80 × 100 = $180"},
  {t:"gen",n:3}
]},

{id:"opt-2",title:"Payoff at expiry",skill:"opt-payoff",steps:[
  {t:"read",html:"<p>At expiry, an option is worth only what you'd get by using it:</p><p><span class='f'>call payoff = max(stock − strike, 0)</span></p><p>The <b>max(…, 0)</b> is the whole point: if using it would lose money, you don't, so it's worth $0. Your <b>profit</b> is the payoff minus the premium you paid.</p>"
    +we("You paid $2 for a call with a $40 strike",["Stock ends at $47: payoff max(47 − 40, 0) = $7. Profit: 7 − 2 = <b>$5</b>","Stock ends at $35: payoff max(35 − 40, 0) = $0. Profit: 0 − 2 = <b>−$2</b>","The most you can lose is the premium"]),
    code:"const callPayoff = (S, K) => Math.max(S - K, 0);\nconst profit = payoff - premium;"},
  {fig:{k:"payoff",type:"call","K":50,p:3,"S":58,lo:35,hi:70},t:"num",q:"You paid $3 for a call with a $50 strike. At expiry the stock is $58. What's your profit per share?",a:5,pre:"$",hints:[[8,"That's the payoff. Subtract the $3 premium."],[-3,"The stock is above the strike, so the call pays."]],why:"Payoff: max(58 − 50, 0) = $8<br>Profit: 8 − 3 = $5"},
  {t:"read",html:"<p>A put is the mirror image: it pays when the stock is <b>below</b> the strike.</p><p><span class='f'>put payoff = max(strike − stock, 0)</span></p>"
    +we("You paid $3 for a put with a $60 strike",["Stock ends at $52: payoff max(60 − 52, 0) = $8. Profit: 8 − 3 = <b>$5</b>","Stock ends at $65: payoff $0. Profit: <b>−$3</b>"]),code:"const putPayoff = (S, K) => Math.max(K - S, 0);"},
  {fig:{k:"payoff",type:"put","K":80,p:4,"S":70,lo:60,hi:100},t:"num",q:"You paid $4 for a put with an $80 strike. At expiry the stock is $70. What's your profit per share?",a:6,pre:"$",hints:[[10,"That's the payoff. Subtract the $4 premium."],[-14,"A put pays when the stock is below the strike: strike − stock."]],why:"Payoff: max(80 − 70, 0) = $10<br>Profit: 10 − 4 = $6"},
  {t:"read",html:"<p>The <b>break-even</b> is the stock price where the payoff exactly covers the premium:</p><p><span class='f'>call: strike + premium</span><br><span class='f'>put: strike − premium</span></p>"
    +we("A $40-strike call that cost $2, and a $60-strike put that cost $3",["Call: the stock must rise past 40 by $2 → <b>$42</b>","Put: the stock must fall below 60 by $3 → <b>$57</b>"])},
  {fig:{k:"payoff",type:"call","K":50,p:3,lo:35,hi:70},t:"num",q:"A call with a $50 strike costs $3. What stock price at expiry breaks even?",a:53,pre:"$",hints:[[47,"That's for a put. A call needs the stock to rise."],[50,"At $50 the call is worth $0, so you've lost $3."]],why:"Call break-even = strike + premium<br>50 + 3 = $53"},
  {t:"read",html:"<p>Drag the stock price. The line is your profit at expiry: flat at −premium on the losing side, rising $1 for every $1 on the winning side. The small dot where it crosses zero is the break-even. Then try Put.</p>",widget:"payoff"},
  {t:"gen",n:3}
]},

{id:"opt-3",title:"Leverage: big wins, total losses",skill:"opt-leverage",steps:[
  {t:"read",html:"<p>An option costs much less than the stock, so the same money controls far more shares. That multiplies gains <b>and</b> losses. This is called <b>leverage</b>.</p>"
    +we("Stock $100. A $100-strike call costs $4. What does $1,000 control?",["Shares: 1,000 ÷ 100 = 10 shares","Calls: 1,000 ÷ 4 = calls on 250 shares","25 times as many shares"])},
  {t:"choice",q:"Same example: stock $100 → $110. Which $1,000 does better?",opts:["The calls","The shares","About the same"],a:0,fb:{1:"The shares make 10%. The calls control 25× as many shares.",2:"The calls control 250 shares, the shares only 10."},why:"Shares: 10 × $110 = $1,100<br>Calls: each pays 110 − 100 = $10, × 250 = $2,500<br>The calls do far better"},
  {t:"read",html:"<p>The <b>percent return</b> on an option is its profit ÷ what you paid for it (Unit 1).</p>"
    +we("Stock $50. A $50-strike call costs $2. The stock ends at $54.",["Payoff: 54 − 50 = $4","Profit: 4 − 2 = $2","Return: 2 ÷ 2 = <b>100%</b>","The stock itself rose only 4 ÷ 50 = 8%"])},
  {t:"num",q:"Back to the first example: the stock goes from $100 to $110, and you paid $4 for the $100-strike call. What's your percent return on the option?",a:150,post:"%",hints:[[10,"That's the stock's return."],[250,"Subtract the premium: profit is 10 − 4 = 6."]],why:"Payoff: 110 − 100 = $10<br>Profit: 10 − 4 = $6<br>Return: 6 ÷ 4 = 1.5 = 150%, while the stock made 10%"},
  {t:"choice",q:"Instead, the stock ends exactly where it started, $100. What happened to the $1,000 in calls?",opts:["It's all gone: −100%","It's unchanged","It lost 4%"],a:0,fb:{1:"The call only pays above $100. At $100 it expires worthless.",2:"$4 is the premium per share, and that was 100% of what you paid."},why:"At $100, each call pays max(100 − 100, 0) = $0<br>Calls: $0, a −100% return<br>Shares: still $1,000<br>Options need the stock to move enough, soon enough"},
  {t:"read",html:"<p>Drag the stock's move by expiry and compare. Watch what happens to the calls at 0% and below.</p>",widget:"leverage"},
  {t:"gen",n:3}
]},

{id:"opt-4",title:"Options as insurance",skill:"opt-hedge",steps:[
  {fig:{k:"numline",lo:40,hi:55,ticks:[40,45,50,55],m:[[50,"bought $50"],[45,"floor $45","fdot2"]],jumps:[[50,45,"−$5"]],note:"Worst case: the $5 drop + $1.50 premium"},t:"read",html:"<p>Options can also <b>cut</b> risk.</p><p><b>Protective put</b>: own the stock and buy a put. If the stock crashes, you can still sell at the strike. It's insurance (Unit 7): you pay a premium for a floor.</p>"
    +we("Own at $50, buy a $45 put for $1.50. Worst case?",["However far the stock falls, you can sell at $45","Loss on the stock: at most 50 − 45 = $5","Plus the premium: 5 + 1.50 = <b>$6.50</b> a share","Like insurance: a deductible ($5) plus a premium ($1.50)"]),
    code:"const maxLoss = buyPrice - putStrike + putPremium;"},
  {t:"num",q:"You own a stock at $80 and buy a $70 put for $2. What's the most you can lose per share by expiry?",a:12,pre:"$",hints:[[10,"Add the $2 premium you paid."],[2,"The put only protects below $70. You can still lose the first $10."],[80,"The put guarantees you can sell at $70."]],why:"Drop to the strike: 80 − 70 = $10<br>Plus the premium: 10 + 2 = $12"},
  {t:"read",html:"<p><b>Covered call</b>: own the stock and <b>sell</b> a call. You collect the premium now, but if the stock soars past the strike, the buyer takes your shares at the strike. Income in exchange for capped upside.</p>"
    +we("Own at $50, sell a $55 call for $1. Best case?",["Above $55 your shares are bought from you at $55","Gain on the stock: at most 55 − 50 = $5","Plus the premium you kept: 5 + 1 = <b>$6</b> a share","If the stock jumps to $80, you still get only $6"]),code:"const maxGain = callStrike - buyPrice + callPremium;"},
  {fig:{k:"numline",lo:35,hi:65,ticks:[35,45,55,65],m:[[40,"bought $40"],[45,"strike $45","fdot2"],[60,"stock $60"]]},t:"choice",q:"You bought a stock at $40 and sold a $45 covered call for $1.50. The stock jumps to $60. What's your profit per share?",opts:["$6.50","$20","$21.50","$1.50"],a:0,fb:{1:"Your shares get called away at $45, so you miss the rise above it.",2:"You don't get the rise past $45.",3:"You also get the rise from $40 to $45."},why:"Your shares are bought from you at $45<br>Gain: 45 − 40 = $5, plus the $1.50 premium = $6.50<br>The other $15 of the jump goes to the call's buyer"},
  {t:"gen",n:3}
]},

{id:"opt-5",title:"What an option is worth",skill:"opt-value",steps:[
  {fig:{k:"split",parts:[["Intrinsic value",5,"fc1"],["Time value",2,"fc2"]],u:"$",dp:0,total:"Premium",nopct:true},t:"read",html:"<p>Before expiry, an option's price has two parts:</p><p><b>Intrinsic value</b>: what you'd get using it right now.<br><b>Time value</b>: the rest, paying for the chance it gets better before expiry.</p>"
    +we("Stock $55. A $50-strike call costs $7. Split the price.",["Intrinsic: 55 − 50 = $5","Time value: 7 − 5 = <b>$2</b>"]),
    code:"const intrinsic = Math.max(S - K, 0);\nconst timeValue = premium - intrinsic;"},
  {t:"num",q:"A stock is at $105. A $100-strike call costs $8. What's its time value?",a:3,pre:"$",hints:[[5,"That's intrinsic value: 105 − 100."],[8,"Subtract the intrinsic value."]],why:"Intrinsic: 105 − 100 = $5<br>Time value: 8 − 5 = $3"},
  {t:"read",html:"<p>Time value shrinks to zero by expiry. Two things make it bigger:</p><p><b>More time</b>: more chances for a big move.<br><b>A more volatile stock</b>: bigger swings, so a bigger chance of a big payoff, while the loss is capped at the premium.</p>"},
  {fig:{k:"tree",root:"Stock $100",b:[["50%","$120: call pays $20"],["50%","$90: call pays $0"]]},t:"read",html:"<p>A fair price is the <b>expected payoff</b> (Unit 7, ignoring interest). Options are a zero-sum bet between buyer and seller: what one gains the other loses, before fees.</p>"
    +we("Stock $100: 50% chance of $120, 50% chance of $90. Fair price of a $100 call?",["Up: the call pays 120 − 100 = $20","Down: the call pays $0 (you don't use it)","Expected: 0.5 × 20 + 0.5 × 0 = <b>$10</b>"])+"<p>Real option pricing (Black–Scholes) builds on the same idea with many possible prices.</p>"},
  {t:"choice",q:"A stock at $100 will end at $130 (40% chance) or $85 (60%). Someone sells you a $100-strike call for $14. Good deal?",opts:["No: you expect to lose $2","Yes: you could make $30","It's fair"],a:0,fb:{1:"That's the best case, which happens only 40% of the time.",2:"Work out the expected payoff and compare it with $14."},why:"Up: pays 130 − 100 = $30. Down: pays $0<br>Expected: 0.4 × 30 + 0.6 × 0 = $12<br>12 − 14 = −$2: you expect to lose $2 a share"},
  {t:"gen",n:3}
]}

]},

{id:"fund",title:"Index funds and fees",blurb:"What funds are, what fees really cost over decades, benchmarks, and steady investing.",lessons:[

{id:"fund-1",title:"What a fund is",skill:"fund-basics",steps:[
  {t:"read",html:"<p>Most people invest through <b>funds</b>: mutual funds, ETFs, the funds inside a workplace pension or a robo-advisor. Choosing well is mostly about a few numbers.</p><p>This unit uses percentages (Unit 1) and compounding (Unit 2) to answer:</p><p><b>What do I actually own? What does a 2% fee really cost over 30 years? Should I pay for a fund manager?</b></p>"},
  {fig:{k:"pie",parts:[["Big Co",50],["Mid Co",30],["Small Co",20]],u:"%",center:"Index"},t:"read",html:"<p>A <b>fund</b> pools many people's money and buys lots of investments. You own <b>units</b> of the fund, like slices of the whole pot.</p><p>The value of one unit is the <b>NAV</b> (net asset value):</p><p><span class='f'>NAV = total assets ÷ units</span></p>"
    +we("A fund holds $30 million and has 2 million units. You invest $600.",["NAV: 30M ÷ 2M = $15 a unit","Your units: 600 ÷ 15 = <b>40 units</b>"]),
    code:"const nav = totalAssets / unitsOutstanding;\nconst units = invest / nav;"},
  {t:"num",q:"You invest $2,000 in a fund at $25 a unit. How many units do you get?",a:80,hints:[[50000,"Divide the money by the unit price."]],why:"Units = money ÷ price per unit<br>2,000 ÷ 25 = 80 units"},
  {t:"read",html:"<p>An <b>index fund</b> doesn't pick: it buys everything in an index (say, a couple of hundred of the biggest Canadian companies), usually <b>weighted by size</b>. Each company gets its share of the index's total value.</p>"
    +we("An index of three companies worth $60B, $20B and $20B. How is $500 split?",["Total: 60 + 20 + 20 = $100B","Weights: 60 ÷ 100 = 60%, then 20% and 20%","$500 → <b>$300, $100 and $100</b>"]),
    code:"const weight = c => c.marketValue / total;"},
  {fig:{k:"pie",parts:[["Company A",300],["Company B",100]],u:"B",center:"$400B"},t:"choice",q:"An index has two companies worth $300B and $100B. In a size-weighted index fund, how is $1,000 split?",opts:["$750 and $250","$500 and $500","$300 and $100"],a:0,fb:{1:"That's equal weighting. Index funds usually weight by size.",2:"That's only $400. Split $1,000 in a 3:1 ratio."},why:"Total: 300 + 100 = $400B<br>Weights: 300 ÷ 400 = 75%, 100 ÷ 400 = 25%<br>$1,000 → $750 and $250"},
  {t:"gen",n:3}
]},

{id:"fund-2",title:"The MER",skill:"fund-mer",steps:[
  {fig:{k:"split",parts:[["Your balance",98,"fc1"],["MER each year",2,"fc2"]],u:"%",dp:0,nopct:true},t:"read",html:"<p>Funds charge a yearly fee called the <b>MER</b> (management expense ratio), a % of <b>your whole balance</b>. It's taken out quietly: you never see a bill, just a lower return.</p><p>Many Canadian mutual funds charge around <b>2%</b>. Broad index ETFs are often under <b>0.25%</b>. Check each fund's facts sheet.</p>"
    +we("$20,000 in a fund with a 1.5% MER. Yearly cost?",["1.5% = 0.015","20,000 × 0.015 = <b>$300</b> a year","The same money in a 0.1% fund: 20,000 × 0.001 = $20"]),
    code:"const yearlyFee = balance * mer;"},
  {t:"num",q:"You have $50,000 in a fund with a 2% MER. About what does it cost you this year?",a:1000,pre:"$",hints:[[100000,"Turn the percent into a decimal: 2% = 0.02."],[100,"Check the decimal: 50,000 × 0.02."]],why:"2% = 0.02<br>50,000 × 0.02 = $1,000<br>The same money in a 0.2% fund: $100"},
  {t:"read",html:"<p>Because the MER is a % of your balance, it comes straight off your <b>return</b>:</p><p><span class='f'>your return ≈ return before fees − MER</span></p><p>That can be a big bite out of what you earn.</p>"
    +we("The investments earn 5% before fees. MER is 1%.",["Your return: 5 − 1 = 4%","Share of the return the fee takes: 1 ÷ 5 = 0.2 = <b>20%</b>"]),
    code:"const netReturn = grossReturn - mer;\nconst shareTaken = mer / grossReturn;"},
  {t:"num",q:"You expect a 6% return before fees. What share of it does a 2% MER take?",a:33.33,post:"%",tol:0.05,hints:[[2,"Compare the fee to the return, not to your balance."],[0.33,"That's the decimal. × 100."]],why:"Fee ÷ return: 2 ÷ 6 = 0.3333<br>× 100 = 33.33%: a third of your return, every year"},
  {t:"gen",n:3}
]},

{id:"fund-3",title:"Fees compound too",skill:"fund-drag",steps:[
  {t:"read",html:"<p>A fee doesn't just cost you the fee. The money it takes would also have grown, every year after.</p>"
    +we("$10,000 earning 6%, with and without a 2% fee (so 4%)",["Year 1: $10,600 vs $10,400. Gap: $200","Year 2: 10,600 × 1.06 = $11,236 vs 10,400 × 1.04 = $10,816. Gap: $420","The gap more than doubled: last year's $200 would also have grown"])},
  {t:"choice",q:"Guess: $10,000 at 6% for 30 years. Roughly what share of the final balance does a 2% MER cost?",opts:["About 44%","About 2%","About 6%"],a:0,fb:{1:"That's one year's fee.",2:"Much more: the lost growth compounds for 30 years."},why:"No fee: 1.06<sup>30</sup> ≈ 5.74×<br>With the fee: 1.04<sup>30</sup> ≈ 3.24×<br>3.24 ÷ 5.74 ≈ 0.56 of the no-fee balance<br>1 − 0.56 = 0.44: about 44% is gone"},
  {t:"read",html:"<p>To compare, use the growth factor of each: start × (1 + return)<sup>years</sup>, where the return is <b>after</b> the fee.</p>"
    +we("$10,000 for 20 years at 5% before fees: no fee vs a 1% MER (1.05<sup>20</sup> ≈ 2.653, 1.04<sup>20</sup> ≈ 2.191)",["No fee: 10,000 × 2.653 = $26,530","1% MER, so 4%: 10,000 × 2.191 = $21,910","Fees cost: 26,530 − 21,910 = <b>$4,620</b>, about 17% of the no-fee balance"]),
    code:"const lost = 1 - ((1 + r - fee) / (1 + r)) ** years;"},
  {fig:{k:"bars",items:[["0.25% MER",40460],["2% MER",26660,"fc2"]],u:"$",dp:0},t:"num",q:"$10,000 for 25 years at 6% before fees. With a 0.25% MER it grows 4.046×; with 2% it grows 2.666×. How much more do you end with in the low-fee fund?",a:13800,pre:"$",tol:5,hints:[[1380,"Check the zeros: 10,000 × 1.38."],[40460,"That's the low-fee balance. Subtract the high-fee one."]],why:"Low fee: 10,000 × 4.046 = $40,460<br>High fee: 10,000 × 2.666 = $26,660<br>Difference: 40,460 − 26,660 = $13,800"},
  {t:"read",html:"<p>Drag the fee and the years. The gap between the lines is money you'd have had.</p>",widget:"fees"},
  {t:"gen",n:3}
]},

{id:"fund-4",title:"Beating the benchmark",skill:"fund-bench",steps:[
  {t:"read",html:"<p>An <b>active</b> fund picks investments, trying to beat a <b>benchmark</b>: an index of the <b>same kind</b> of investments (a Canadian stock fund vs a Canadian stock index, not vs a savings account). A <b>passive</b> (index) fund just holds the index.</p><p>Compare returns in <b>percentage points</b>: fund − benchmark.</p>"
    +we("A fund returned 8.5%. Its benchmark returned 9.2%.",["8.5 − 9.2 = <b>−0.7 points</b>","It trailed the index by 0.7 points"]),
    code:"const excess = fundReturn - benchmarkReturn; // in percentage points"},
  {t:"read",html:"<p>Simple arithmetic: active funds together own the market, so <b>before fees</b> their average dollar earns the market return. <b>After fees</b>, the average active dollar must trail a cheap index fund by the fee difference.</p>"
    +we("Market 8%. Active funds charge 1.5%, an index fund 0.2%.",["Average active dollar: 8 − 1.5 = 6.5%","Index fund: 8 − 0.2 = 7.8%","Gap: 7.8 − 6.5 = <b>1.3 points</b>: just the fee difference, 1.5 − 0.2"])},
  {fig:{k:"bars",items:[["Market",7,"fmuted"],["Index fund",6.9],["Avg. active",5,"fc2"]],u:"%",dp:1},t:"num",q:"The market returns 7%. The average active fund charges 2%; an index fund charges 0.1%. By how much does the average active dollar trail?",a:1.9,post:"%",tol:0.01,hints:[[2,"The index fund has a small fee too."],[5,"That's the active return. Compare it to the index fund's 6.9%."]],why:"Index fund: 7 − 0.1 = 6.9%<br>Average active: 7 − 2 = 5%<br>Gap: 6.9 − 5 = 1.9 points a year"},
  {t:"read",html:"<p>Some active funds do beat their index, but it's hard to tell skill from luck ahead of time. Long-running studies, like S&amp;P's SPIVA reports, find that most active funds trail their index over 10 to 15 years.</p>"},
  {t:"choice",q:"A fund beat its index three years in a row. What does that tell you?",opts:["Not much: short streaks often come from luck","It will keep beating it","It's a safe investment"],a:0,fb:{1:"With thousands of funds, many have lucky streaks by chance (Unit 7).",2:"Beating an index says nothing about risk."},why:"Even a coin-flip fund beats its index 3 years running 1 time in 8<br>With thousands of funds, hundreds do it by chance<br>Past returns don't guarantee future ones"},
  {t:"gen",n:3}
]},

{id:"fund-5",title:"Averaging and rebalancing",skill:"fund-dca",steps:[
  {t:"read",html:"<p>Investing the same amount every month is called <b>dollar-cost averaging</b>. When prices are low, your money buys more units.</p>"
    +we("$300 a month at $20, $15, $10, then $15",["Units: 300 ÷ 20 = 15, 300 ÷ 15 = 20, 300 ÷ 10 = 30, 300 ÷ 15 = 20","Total: 85 units for $1,200","Average cost: 1,200 ÷ 85 = <b>$14.12</b>, below the $15 average price"])+"<p>Drag the dip.</p>",widget:"dca",
    code:"const units = prices.reduce((u, p) => u + monthly / p, 0);\nconst avgCost = monthly * prices.length / units;"},
  {t:"num",q:"You invest $600 at $20 a unit, then $600 at $30. What's your average cost per unit?",a:24,pre:"$",hints:[[25,"That's the average price. You bought more units at $20."]],why:"Units: 600 ÷ 20 = 30, 600 ÷ 30 = 20<br>Total: 50 units for $1,200<br>Average cost: 1,200 ÷ 50 = $24"},
  {t:"read",html:"<p>Over time, whatever grows fastest becomes a bigger slice, and your risk drifts. <b>Rebalancing</b> moves money back to your target mix, which means selling some of what rose and buying what lagged.</p>"
    +we("Target 50% stocks. You have $6,500 in stocks and $3,500 in bonds.",["Total: 6,500 + 3,500 = $10,000","Target in stocks: 50% of 10,000 = $5,000","Move 6,500 − 5,000 = <b>$1,500</b> from stocks to bonds"]),
    code:"const move = stocks - target * (stocks + bonds);"},
  {fig:{k:"pie",parts:[["Stocks",7000],["Bonds",3000]],u:"$",dp:0,center:"Now",note:"Target: 60% stocks, 40% bonds"},t:"num",q:"Your target is 60% stocks. You have $7,000 in stocks and $3,000 in bonds. How much should you move to bonds?",a:1000,pre:"$",hints:[[4000,"Aim for 60% of the $10,000 total in stocks."],[2800,"Take 60% of the total, not of the stocks."]],why:"Total: 7,000 + 3,000 = $10,000<br>Target in stocks: 60% of 10,000 = $6,000<br>Move 7,000 − 6,000 = $1,000"},
  {t:"gen",n:3}
]}

]},

{id:"mort",title:"Mortgages",blurb:"Down payments, monthly payments, where each payment goes, renewals, and paying it off faster.",lessons:[

{id:"mort-1",title:"How a mortgage works",skill:"mort-basics",steps:[
  {t:"read",html:"<p>For most people a mortgage is the biggest loan they'll ever take, and small differences in rate or timing add up to tens of thousands of dollars.</p><p>This unit uses the loan formula (Unit 5) and percent change (Unit 1) to answer:</p><p><b>What will my payment be? Why does so little of it pay down the loan at first? What happens at renewal? Is paying extra worth it?</b></p>"},
  {fig:{k:"split",parts:[["Down payment",100000,"fc2"],["Mortgage",400000,"fc1"]],u:"$",dp:0,total:"Home price"},t:"read",html:"<p>A <b>mortgage</b> is a loan to buy a home, with the home as security.</p><p><b>Down payment</b>: the part you pay up front, as a % of the price.<br><b>Principal</b>: what you borrow, the rest of the price.</p>"
    +we("A $500,000 home with 20% down",["Down payment: 500,000 × 0.2 = $100,000","Borrow the rest: 500,000 − 100,000 = <b>$400,000</b>","Shortcut: 500,000 × 0.8 = $400,000"]),
    code:"const down = price * downPct;\nconst principal = price - down;"},
  {t:"num",q:"A $650,000 home with 10% down. How much do you borrow?",a:585000,pre:"$",hints:[[65000,"That's the down payment. You borrow the rest."]],why:"Down payment: 650,000 × 0.1 = $65,000<br>Borrow: 650,000 − 65,000 = $585,000"},
  {t:"read",html:"<p>Two different lengths of time, easy to mix up:</p><p><b>Amortization</b>: how long until the loan is fully paid (often 25 years).<br><b>Term</b>: how long your rate and contract last (often 5 years). Then you <b>renew</b> at whatever rate is offered.</p>"
    +we("A 5-year term on a 25-year amortization",["Years 1–5: your first rate","After 5 years: you still owe most of the loan, and renew for a new term at the new rate","That repeats until year 25, when it's paid off"])},
  {t:"read",html:"<p>In Canada, putting <b>less than 20%</b> down currently means you need <b>mortgage default insurance</b>. Its premium is usually added to the loan. The rules change, so check the current ones (CMHC has a summary).</p><p>These lessons use a simple monthly rate. Canadian fixed-rate mortgages compound twice a year, so real payments differ by a little.</p>"},
  {t:"gen",n:3}
]},

{id:"mort-2",title:"The monthly payment",skill:"mort-payment",steps:[
  {t:"read",html:"<p>A mortgage payment is the loan formula from Unit 5: the steady payment whose present value equals what you borrowed.</p><p><span class='f'>payment = P × i ÷ (1 − (1 + i)<sup>−n</sup>)</span></p><p>i is the monthly rate (yearly ÷ 12) and n is the number of months.</p>"
    +we("$100,000 at 4% over 25 years",["i = 0.04 ÷ 12 = 0.003333","n = 25 × 12 = 300 months","Payment: 100,000 × 0.003333 ÷ (1 − 1.003333<sup>−300</sup>) = <b>$527.84</b>"]),
    code:"const i = rate / 12, n = years * 12;\nconst payment = P * i / (1 - (1 + i) ** -n);"},
  {t:"read",html:"<p>You rarely need the formula itself. The payment is proportional to the loan, so lenders quote a payment <b>per $100,000</b> and you scale it.</p>"
    +we("$250,000 at 4% over 25 years ($527.84 per $100,000)",["250,000 is 2.5 × $100,000","2.5 × 527.84 = <b>$1,319.60</b> a month"])},
  {t:"read",html:"<p>Total interest is everything you pay minus what you borrowed:</p><p><span class='f'>interest = payment × number of payments − loan</span></p>"
    +we("$250,000 at $1,319.60 a month for 25 years",["Payments: 25 × 12 = 300","Total paid: 1,319.60 × 300 = $395,880","Interest: 395,880 − 250,000 = <b>$145,880</b>"])},
  {t:"num",q:"A $400,000 loan at 5% over 25 years costs $2,338.36 a month. How much interest is that in total?",a:301508,pre:"$",tol:2,hints:[[701508,"That's everything you pay. Subtract the $400,000 borrowed."]],why:"Total paid: 2,338.36 × 300 = $701,508<br>Interest: 701,508 − 400,000 = $301,508<br>About three-quarters of what you borrowed, on top of it"},
  {t:"choice",q:"Rates go from 5% to 6% on that $400,000, 25-year loan. Roughly how much does the payment change?",opts:["Up about $240 a month","Up about $4,000 a month","Up about $20 a month"],a:0,fb:{1:"That's 1% of the whole loan. Spread over 300 months, it's far less.",2:"Too small: 1% of $400,000 is $4,000 a year in interest alone, over $300 a month at first."},why:"At 6%: $2,577.21 a month. At 5%: $2,338.36<br>Difference: about $239 a month<br>Over 300 payments: about $72,000 more"},
  {t:"read",html:"<p>A longer amortization lowers the payment, but you owe the money longer, so more interest piles up.</p>"
    +we("$100,000 at 6%: 25 years or 30?",["25 years: $644.30 a month. Interest: 644.30 × 300 − 100,000 = $93,290","30 years: $599.55 a month. Interest: 599.55 × 360 − 100,000 = $115,838","$44.75 less a month costs <b>$22,548</b> more interest"])},
  {t:"gen",n:3}
]},

{id:"mort-3",title:"Where the payment goes",skill:"mort-amort",steps:[
  {fig:{k:"split",parts:[["Interest",900,"fc2"],["Principal",259.74,"fc1"]],u:"$",total:"First payment"},t:"read",html:"<p>Each month, interest is charged on what you still owe. Your payment covers that interest <b>first</b>; only the rest pays down the loan.</p><p><span class='f'>monthly interest = balance × yearly rate ÷ 12</span></p>"
    +we("Owe $180,000 at 6%, paying $1,159.74 a month",["Interest this month: 180,000 × 0.06 ÷ 12 = $900","Pays down the loan: 1,159.74 − 900 = $259.74","New balance: 180,000 − 259.74 = <b>$179,740.26</b>"]),
    code:"const interest = balance * rate / 12;\nconst principalPaid = payment - interest;\nbalance -= principalPaid;"},
  {t:"num",q:"You owe $300,000 at 4%. How much interest is charged in the first month?",a:1000,pre:"$",hints:[[12000,"That's a full year. Divide by 12."],[1200,"Check the decimal: 4% = 0.04."]],why:"Monthly interest = balance × rate ÷ 12<br>300,000 × 0.04 = $12,000 a year<br>÷ 12 = $1,000"},
  {t:"num",q:"Your payment on that loan is $1,583.51. How much of the first payment pays down the loan?",a:583.51,pre:"$",tol:0.05,hints:[[1000,"That's the interest part. The rest reduces what you owe."]],why:"Interest first: $1,000<br>The rest: 1,583.51 − 1,000 = $583.51<br>Early on, most of the payment is interest"},
  {t:"read",html:"<p>As the balance shrinks, so does the interest, and more of each payment goes to principal. Each bar is one year: interest in orange, principal in blue.</p>",widget:"amort"},
  {t:"gen",n:3}
]},

{id:"mort-4",title:"Renewals and rate changes",skill:"mort-renew",steps:[
  {fig:{k:"bars",items:[["Before renewal",1584],["Renew at 5%",1725,"fc2"],["Renew at 3%",1449,"fgood"]],u:"$",dp:0,lw:110},t:"read",html:"<p>At the end of each term you renew at the rate on offer then. The payment is worked out again for what you <b>still owe</b> and the <b>years left</b>.</p>"
    +we("$300,000 at 4% over 25 years: $1,583.51 a month. After 5 years you still owe $261,314.",["Renew at 5% for the 20 years left: $1,724.56 a month (+$141)","Renew at 3% instead: $1,449.24 a month (−$134)"]),
    code:"const newPayment = payment(balanceAtRenewal, newRate, yearsLeft);"},
  {t:"read",html:"<p>To see how big the jump feels, use percent change (Unit 1): change ÷ <b>old</b> payment.</p>"
    +we("$1,583.51 → $1,724.56",["Change: 1,724.56 − 1,583.51 = $141.05","÷ old: 141.05 ÷ 1,583.51 = 0.0891","<b>+8.9%</b>"])},
  {t:"num",q:"Your payment goes from $2,338 to $2,538 at renewal. What's the percent change?",a:8.55,post:"%",tol:0.05,hints:[[7.88,"Divide by the old payment, $2,338."],[200,"That's the dollar change. As a percent of the old payment?"]],why:"Change: 2,538 − 2,338 = $200<br>÷ old: 200 ÷ 2,338 = 0.0855<br>+8.55%"},
  {t:"read",html:"<p><b>Fixed rate</b>: set for the whole term, so you know your payment.<br><b>Variable rate</b>: moves with the lender's prime rate during the term. Sometimes cheaper, but less certain.</p><p>Lenders also check you could afford a higher rate (the <b>stress test</b>) before approving you.</p>"},
  {t:"gen",n:3}
]},

{id:"mort-5",title:"Paying it off faster",skill:"mort-prepay",steps:[
  {t:"read",html:"<p>Any extra payment goes straight to principal, so it stops interest building on that money for the rest of the loan.</p>"
    +we("Owe $100,000 at 6%. You pay $1,000 extra once.",["The balance drops to $99,000","Interest saved this year: 1,000 × 0.06 = $60","And again every year after, until the loan would have been paid off: a guaranteed 6% return"])},
  {t:"num",q:"On a $400,000, 5%, 25-year mortgage, $200 extra a month cuts total interest from $301,508 to $250,098. How much do you save?",a:51410,pre:"$",hints:[[250098,"That's what you still pay. Subtract it from the original."]],why:"301,508 − 250,098 = $51,410<br>And you're done about 3.5 years sooner"},
  {t:"read",html:"<p>Drag the extra monthly amount on that same mortgage and watch the payoff date move.</p>",widget:"prepay"},
  {t:"read",html:"<p><b>Accelerated biweekly</b>: half your monthly payment every two weeks. A year has 26 two-week periods, so you make 26 half-payments = 13 monthly payments: one extra payment sneaks in.</p>"
    +we("Monthly payment $1,800",["Monthly: 12 × 1,800 = $21,600 a year","Accelerated biweekly: 26 × 900 = $23,400 a year","Extra: <b>$1,800</b> a year, one full payment"])},
  {t:"read",html:"<p>Most mortgages also allow lump-sum <b>prepayments</b> up to a limit each year without a penalty, usually a % of the original loan. Check yours.</p>"
    +we("Limit 20% of an original $250,000",["250,000 × 0.2 = <b>$50,000</b> a year, penalty-free"])},
  {t:"choice",q:"Your mortgage is at 5%. You have $10,000 spare. Prepaying is like earning what return on it, risk-free?",opts:["5%, before tax","0%: it's just spending","25%"],a:0,fb:{1:"Each dollar prepaid saves 5% interest a year for as long as it would have been owed.",2:"It saves the mortgage rate, not more."},why:"Each prepaid dollar saves 5% interest a year<br>That's guaranteed, and the saving isn't taxed<br>Compare it with what the money could earn elsewhere after tax (Unit 10)"},
  {t:"gen",n:3}
]}

]},

{id:"ret",title:"Retirement planning",blurb:"How much is enough, the 4% rule, making money last, saving for it, and CPP/OAS timing.",lessons:[

{id:"ret-1",title:"How much do you need?",skill:"ret-need",steps:[
  {t:"read",html:"<p>Retirement is the biggest money goal most people have, and the one where starting early matters most.</p><p>This unit pulls together compounding (Unit 2), series (Unit 5) and fees (Unit 13) to answer:</p><p><b>How much do I need? How much can I spend each year? How much must I save? When should I start CPP?</b></p>"},
  {t:"read",html:"<p>Start with what you'll <b>spend</b> each year, in today's dollars. A common rule of thumb is 60–80% of your pre-retirement income: no more saving for retirement, often no mortgage, no work costs.</p>"
    +we("You earn $90,000. Plan for 70%.",["70% = 0.7","90,000 × 0.7 = <b>$63,000</b> a year"])},
  {fig:{k:"split",parts:[["CPP and OAS",25000,"fc2"],["From savings",35000,"fc1"]],u:"$",dp:0,total:"Yearly spending"},t:"read",html:"<p>Then subtract <b>guaranteed income</b>: CPP, OAS, any workplace pension. Your savings fill the <b>gap</b>.</p>"
    +we("Spend $60,000 a year. CPP and OAS pay $25,000.",["Gap: 60,000 − 25,000 = <b>$35,000</b> a year from savings"]),
    code:"const gap = spending - (cpp + oas + pension);"},
  {t:"num",q:"You want to spend $70,000 a year. A pension, CPP and OAS will pay $40,000. How much a year must come from savings?",a:30000,pre:"$",hints:[[110000,"Guaranteed income covers part of it. Subtract."],[40000,"That's the guaranteed part. The gap is the rest."]],why:"Gap = spending − guaranteed income<br>70,000 − 40,000 = $30,000"},
  {t:"read",html:"<p>Use <b>today's dollars</b> and <b>real returns</b> (after inflation, Unit 2) throughout. Then $35,000 means what $35,000 buys today, whenever you spend it.</p>"
    +we("Why not plan in future dollars?",["At 2% inflation, $35,000 of spending in 30 years costs 35,000 × 1.02<sup>30</sup> ≈ $63,400","That number is hard to picture, and every other figure would need inflating too","In today's dollars it's just $35,000, with returns measured after inflation"])},
  {t:"gen",n:3}
]},

{id:"ret-2",title:"The 4% rule",skill:"ret-rule",steps:[
  {fig:{k:"chain",nodes:["$36,000 a year","$900,000"],ops:["× 25"]},t:"read",html:"<p>Studies of US market history found that withdrawing <b>4% of your starting balance</b> in year one, then raising that dollar amount with inflation, lasted 30 years in nearly every period tested.</p><p>Flip it around to find the nest egg you need:</p><p><span class='f'>nest egg ≈ yearly gap ÷ 0.04 = gap × 25</span></p>"
    +we("A $36,000 gap",["36,000 ÷ 0.04 = $900,000","Same as 36,000 × 25 = <b>$900,000</b>","Check: 4% of 900,000 = 36,000 ✓"]),
    code:"const nestEgg = gap / 0.04;  // = gap * 25"},
  {t:"num",q:"You need $40,000 a year from savings. By the 4% rule, what nest egg is that?",a:1000000,pre:"$",hints:[[160000,"Divide by 0.04, don't multiply by 4."]],why:"Nest egg = gap ÷ 0.04 = gap × 25<br>40,000 × 25 = $1,000,000"},
  {t:"read",html:"<p>Going the other way: the first year you take 4% of the balance. After that you <b>don't</b> recalculate 4%; you take last year's dollar amount plus inflation.</p>"
    +we("Retire with $600,000. Inflation is 2%.",["Year 1: 600,000 × 0.04 = $24,000","Year 2: 24,000 × 1.02 = $24,480, whatever the balance did"])},
  {t:"read",html:"<p>It's a <b>guide, not a guarantee</b>: it's based on one country's past, over 30 years. Retiring early (40+ years), high fees (Unit 13), or a bad first few years may call for 3–3.5%. Being flexible, spending a bit less after bad years, helps a lot.</p>"},
  {t:"gen",n:3}
]},

{id:"ret-3",title:"Will the money last?",skill:"ret-last",steps:[
  {t:"read",html:"<p>Each year your savings grow, then you withdraw. If the withdrawal is bigger than the growth, the balance shrinks, and faster each year.</p>"
    +we("$500,000 earns 3% after inflation; you withdraw $30,000 at year end",["Growth: 500,000 × 1.03 = $515,000","Withdraw: 515,000 − 30,000 = <b>$485,000</b>","The growth ($15,000) covered only half the withdrawal"]),
    code:"balance = balance * (1 + r) - spend;"},
  {fig:{k:"chain",nodes:["$1,000,000","after growth","?"],ops:["+ 2%","− $40,000"]},t:"num",q:"$1,000,000 earns 2% after inflation; you withdraw $40,000 at year end. What's left after year one?",a:980000,pre:"$",hints:[[960000,"Add the 2% growth ($20,000) first."],[1020000,"Now subtract the $40,000 withdrawal."]],why:"Growth: 1,000,000 × 1.02 = $1,020,000<br>Withdraw: 1,020,000 − 40,000 = $980,000"},
  {t:"read",html:"<p>A quick worst-ish case: if the money only keeps up with inflation (0% real return), it lasts savings ÷ spending years.</p>"
    +we("$600,000, spending $30,000 a year, 0% real return",["600,000 ÷ 30,000 = <b>20 years</b>"])+"<p>Drag the spending and the real return to see how long $1,000,000 lasts.</p>",widget:"nestegg",
    code:"while (balance > 0) { balance = balance * (1 + r) - spend; years++; }"},
  {t:"read",html:"<p><b>Sequence risk</b>: the order of returns matters once you're withdrawing. A crash in your first years forces you to sell low to live, from your biggest balance.</p>"
    +we("A 30% crash: in year 1 or year 25?",["Year 1, balance $1,000,000: you lose $300,000, and keep withdrawing from what's left","Year 25, balance $200,000: you lose $60,000","Same crash, five times the damage early on"])+"<p>Many retirees keep 1–2 years of spending in cash or bonds to avoid selling stocks in a crash.</p>"},
  {t:"gen",n:3}
]},

{id:"ret-4",title:"Getting there",skill:"ret-save",steps:[
  {fig:{k:"split",parts:[["You put in",200000,"fc1"],["Growth",130660,"fc2"]],u:"$",dp:0,total:"Nest egg"},t:"read",html:"<p>Saving the same amount each year is a geometric series (Unit 5). The questions give you the factor: what <b>$1 a year</b> grows to.</p><p><span class='f'>nest egg = yearly saving × factor</span></p>"
    +we("Save $10,000 a year for 20 years at 5% (each $1 a year grows to $33.066)",["10,000 × 33.066 = <b>$330,660</b>","You put in 20 × 10,000 = $200,000","Growth did the other $130,660"]),
    code:"const factor = ((1 + r) ** n - 1) / r;\nconst nestEgg = yearlySaving * factor;"},
  {t:"read",html:"<p>To find what to save, run it backwards: divide the target by the factor.</p><p><span class='f'>yearly saving = target ÷ factor</span></p>"
    +we("$500,000 in 25 years at 4% (each $1 a year grows to $41.646)",["500,000 ÷ 41.646 ≈ <b>$12,006</b> a year","About $1,000 a month"]),code:"const yearlySaving = target / factor;"},
  {t:"num",q:"You want $1,000,000 in 30 years at 5%. Each $1 a year grows to $66.44. How much a year must you save?",a:15051.17,pre:"$",tol:2,hints:[[33333.33,"That ignores growth. Divide by the factor, 66.44."],[66440000,"Divide by the factor, don't multiply."]],why:"Yearly saving = target ÷ factor<br>1,000,000 ÷ 66.44 ≈ $15,051 a year"},
  {t:"choice",q:"Which helps the most: saving 10% more a year, or starting 10 years earlier?",opts:["Starting 10 years earlier","Saving 10% more","They're about the same"],a:0,fb:{1:"10% more gives 10% more. 10 more years of compounding nearly doubles it.",2:"Compounding makes early years far more powerful."},why:"Saving 10% more: 1.1× the nest egg<br>At 5%, 40 years gives 120.8× a year's savings vs 66.4× for 30<br>120.8 ÷ 66.4 ≈ 1.8×: starting earlier wins"},
  {t:"gen",n:3}
]},

{id:"ret-5",title:"CPP, OAS and timing",skill:"ret-cpp",steps:[
  {t:"read",html:"<p><b>CPP</b> can start any time from 60 to 70. Under current rules, each <b>month</b> before 65 cuts it by <b>0.6%</b>, and each month after 65 raises it by <b>0.7%</b>, for life, rising with inflation.</p><p><b>OAS</b> starts at 65 and can be delayed to 70 for 0.6% more per month. It's reduced at higher incomes.</p><p>Rules and amounts change: check Canada.ca for current details and your own estimate.</p>",
    code:"const cpp = at65 * (startAge < 65 ? 1 - 0.006 * monthsEarly : 1 + 0.007 * monthsLate);"},
  {t:"read",html:"<p>Count <b>months</b>, multiply by the rate, then apply the % change (Unit 1).</p>"
    +we("CPP at 65 would be $900 a month. Start at 62, or at 68?",["62: 3 years early = 36 months × 0.6% = 21.6% less → 900 × 0.784 = <b>$705.60</b>","68: 3 years late = 36 months × 0.7% = 25.2% more → 900 × 1.252 = <b>$1,126.80</b>"])},
  {t:"num",q:"CPP at 65 would be $1,000 a month. What would it be starting at 70?",a:1420,pre:"$",hints:[[1035,"Count months, not years: 60 months × 0.7%."],[420,"That's the increase. Add it to $1,000."]],why:"5 years late = 60 months<br>60 × 0.7% = 42% more<br>1,000 × 1.42 = $1,420"},
  {t:"read",html:"<p>Waiting means missing payments now for bigger ones later. The <b>catch-up</b> point is when the extra has made up for what you missed:</p><p><span class='f'>months to catch up = payments missed ÷ extra per month</span></p>"
    +we("$900 at 65, or wait to 67 for 16.8% more",["Extra: 900 × 0.168 = $151.20 a month","Missed: 24 months × 900 = $21,600","Catch-up: 21,600 ÷ 151.20 ≈ 143 months ≈ 11.9 years after 67, so around <b>age 79</b>"])},
  {t:"read",html:"<p>Drag the start age. Compare the total collected by each age.</p>",widget:"cpp"},
  {t:"choice",q:"Waiting from 65 to 70 catches up around age 82. Who tends to benefit most from waiting?",opts:["Someone healthy who expects to live long and can afford to wait","Someone in poor health","Someone who needs the money now"],a:0,fb:{1:"If you may not reach the catch-up age, starting earlier often pays more in total.",2:"Waiting only helps if you can cover the gap without it."},why:"Waiting only pays off if you live past the catch-up age<br>And you need other money to live on meanwhile<br>Delaying is like buying more inflation-protected lifetime income"},
  {t:"gen",n:3}
]}

]},

{id:"fs",title:"Reading financial statements",blurb:"Income statement, balance sheet and cash flow, then EPS, P/E and the ratios investors compare.",lessons:[

{id:"fs-1",title:"The income statement",skill:"fs-income",steps:[
  {t:"read",html:"<p>Every public company reports its results in three statements. Anyone owning a stock, or a fund full of them, is really owning a share of those numbers.</p><p>This unit is mostly division and percentages (Unit 1), used to answer:</p><p><b>Is this company profitable? Can it pay its bills? Is its profit real cash? Is the stock cheap or expensive?</b></p>"},
  {t:"read",html:"<p>The <b>income statement</b> shows a company's profit over a period (a quarter or a year). It runs top to bottom, taking costs away from sales:</p>",
    fig:{k:"wf",items:[["Revenue",1000],["Cost of goods",-600],["Expenses",-250],["Interest",-10],["Tax",-35]],total:"Net income",u:"$",dp:0,note:"An example coffee chain, $ millions"},
    code:"const gross = revenue - cogs;\nconst operating = gross - expenses;\nconst net = (operating - interest) * (1 - taxRate);"},
  {t:"read",html:"<p>The same numbers as a statement. Each <b>profit</b> line is what's left after one more kind of cost:</p><p><b>Gross profit</b> = revenue − cost of the goods sold<br><b>Operating income</b> = gross profit − running costs (rent, wages, ads)<br><b>Net income</b> = what's left after interest and tax: \"the bottom line\"</p>",
    fig:{k:"table",title:"Income statement ($M)",rows:[["Revenue",1000],["Cost of goods sold",-600,"sub neg"],["Gross profit",400,"total"],["Operating expenses",-250,"sub neg"],["Operating income",150,"total"],["Interest",-10,"sub neg"],["Tax",-35,"sub neg"],["Net income",105,"total hl"]]}},
  {t:"read",html:"<p>A <b>margin</b> is a profit line ÷ revenue: how much of each sales dollar is left at that line. Margins let you compare companies of any size.</p>"
    +we("A bakery chain: revenue $200M, cost of goods $130M, net income $16M",["Gross profit: 200 − 130 = $70M","Gross margin: 70 ÷ 200 = 0.35 = <b>35%</b>","Net margin: 16 ÷ 200 = 0.08 = <b>8%</b>: 8 cents of profit per sales dollar"]),
    code:"const margin = profitLine / revenue;"},
  {t:"num",q:"Back to the coffee chain. What's its <b>gross margin</b> (gross profit ÷ revenue)?",a:40,post:"%",fig:{k:"split",parts:[["Gross profit",400,"fc1"],["Cost of goods sold",600,"fc2"]],u:"$",dp:0,total:"Revenue",nopct:true},hints:[[60,"That's the cost share. Use gross profit: 400."],[0.4,"That's the decimal. × 100."]],why:"Gross margin = gross profit ÷ revenue<br>400 ÷ 1,000 = 0.4<br>× 100 = 40%"},
  {t:"num",q:"Same company: net income $105M on revenue of $1,000M. What's the <b>net margin</b>?",a:10.5,post:"%",tol:0.01,hints:[[40,"That's the gross margin. Use net income."],[15,"That's the operating margin. Use the bottom line: net income."]],why:"Net margin = net income ÷ revenue<br>105 ÷ 1,000 = 0.105<br>× 100 = 10.5%: about 10 cents of profit per dollar of sales"},
  {t:"read",html:"<p>Working down to net income: subtract costs to get <b>pre-tax income</b>, then take off the tax.</p>"
    +we("Gross profit $300M, operating expenses $180M, interest $20M, tax 25%",["Pre-tax: 300 − 180 − 20 = $100M","Tax: 100 × 0.25 = $25M","Net income: 100 − 25 = <b>$75M</b> (or 100 × 0.75)"])},
  {t:"read",html:"<p>Drag the sliders: how much of each dollar of sales ends up as profit?</p>",widget:"income"},
  {t:"gen",n:3}
]},

{id:"fs-2",title:"The balance sheet",skill:"fs-balance",steps:[
  {t:"read",html:"<p>The <b>balance sheet</b> is a snapshot on one day: what the company owns and how it was paid for.</p><p><span class='f'>assets = liabilities + equity</span></p><p><b>Liabilities</b>: what it owes. <b>Equity</b>: what belongs to the shareholders, whatever is left after the debts.</p>"
    +we("Assets $900M, liabilities $600M",["Equity = assets − liabilities","900 − 600 = <b>$300M</b>"]),
    fig:{k:"split",parts:[["Liabilities (owed)",700,"fc2"],["Equity (shareholders')",500,"fc1"]],u:"$",dp:0,total:"Assets (owned)",note:"The coffee chain, $ millions"},
    code:"assert(assets === liabilities + equity); // it always balances"},
  {t:"read",html:"<p><b>Current</b> means due or usable within a year. The <b>current ratio</b> asks: can it pay the bills due this year?</p><p><span class='f'>current ratio = current assets ÷ current liabilities</span></p>"
    +we("Current assets $300M, current liabilities $200M",["300 ÷ 200 = <b>1.5</b>","$1.50 of short-term assets for every $1 of bills due this year","Below 1 would mean more due than it has on hand"])},
  {fig:{k:"table",title:"Balance sheet ($M)",rows:[["Assets","","head"],["Cash",100,"sub"],["Owed by customers",150,"sub"],["Inventory",150,"sub"],["Current assets",400,"total"],["Buildings and equipment",800,"sub"],["Total assets",1200,"total hl"],["Liabilities and equity","","head"],["Current liabilities",250,"sub"],["Long-term debt",450,"sub"],["Shareholders' equity",500,"sub"],["Total",1200,"total hl"]]},t:"num",q:"The coffee chain's balance sheet: current assets $400M, current liabilities $250M. What's the current ratio?",a:1.6,tol:0.01,hints:[[0.63,"Flip it: current assets ÷ current liabilities."],[150,"Divide, don't subtract."]],why:"Current ratio = current assets ÷ current liabilities<br>400 ÷ 250 = 1.6<br>$1.60 of short-term assets per $1 of short-term bills"},
  {t:"read",html:"<p><b>Debt-to-equity</b> compares borrowed money with the owners' money. More debt means bigger swings in profit, and more risk (like leverage in Unit 12).</p><p><span class='f'>debt-to-equity = debt ÷ equity</span></p>"
    +we("Debt $300M, equity $600M",["300 ÷ 600 = <b>0.5</b>","50 cents borrowed for every $1 the owners put in"])},
  {t:"num",q:"The coffee chain's long-term debt is $450M and equity $500M. What's the debt-to-equity ratio?",a:0.9,tol:0.01,fig:{k:"pie",parts:[["Debt",450,"fc2"],["Equity",500,"fc1"]],u:"$",dp:0,center:"Funding"},hints:[[1.11,"Debt on top: 450 ÷ 500."],[0.47,"Divide by equity, not by the total."]],why:"Debt-to-equity = debt ÷ equity<br>450 ÷ 500 = 0.9"},
  {t:"gen",n:3}
]},

{id:"fs-3",title:"Cash isn't profit",skill:"fs-cash",steps:[
  {t:"read",html:"<p>Profit isn't cash. Two common gaps:</p><p>A sale on <b>credit</b> counts as revenue before any money arrives.<br><b>Depreciation</b> spreads a machine's cost over years as an expense, though the cash left on the day it was bought.</p><p>So to get <b>operating cash flow</b>, start from net income, add back depreciation, and subtract any rise in what customers owe.</p>"
    +we("Net income $50M, depreciation $30M, customers owe $10M more than last year",["Add back depreciation: 50 + 30 = $80M (no cash left this year)","Subtract unpaid sales: 80 − 10 = <b>$70M</b> operating cash"]),
    fig:{k:"wf",items:[["Net income",50],["Depreciation",30],["Owed to it",-10]],total:"Operating cash",u:"$",dp:0}},
  {t:"read",html:"<p>The <b>cash flow statement</b> tracks real money in three sections:</p><p><b>Operating</b>: running the business: customers, suppliers, staff.<br><b>Investing</b>: buying or selling long-term assets like equipment or other companies.<br><b>Financing</b>: money to and from lenders and shareholders: loans, dividends.</p>"},
  {t:"read",html:"<p><b>Free cash flow</b> is the cash left after keeping the business going: operating cash flow minus capital spending (<b>capex</b>). It's what can pay dividends, cut debt or buy back shares.</p>"
    +we("Operating cash flow $80M, capex $50M",["80 − 50 = <b>$30M</b> free cash flow"]),
    code:"const freeCashFlow = operatingCashFlow - capex;"},
  {t:"num",q:"Operating cash flow is $140M and capex is $90M. What's the free cash flow, in $ millions?",a:50,pre:"$",post:"M",fig:{k:"wf",items:[["Operating",140],["Capex",-90]],total:"Free cash",u:"$",dp:0,ask:true},hints:[[230,"Capex uses cash: subtract it."]],why:"Free cash flow = operating cash flow − capex<br>140 − 90 = $50M"},
  {t:"choice",q:"A company reports rising profits, but its operating cash flow keeps falling. What's a likely reason?",opts:["Customers are slow to pay, so sales haven't turned into cash","It's paying less tax","Its share price fell"],a:0,fb:{1:"Paying less tax would increase cash.",2:"The share price doesn't appear in the company's cash flow."},why:"Profit can be booked before customers pay<br>If unpaid bills keep growing, cash falls while profit rises<br>A warning sign worth checking"},
  {t:"gen",n:3}
]},

{id:"fs-4",title:"EPS and P/E",skill:"fs-pe",steps:[
  {t:"read",html:"<p><b>Earnings per share</b> (EPS) splits net income across the shares: what each share earned.</p><p><span class='f'>EPS = net income ÷ shares</span></p>"
    +we("The coffee chain: net income $105M, 50M shares",["105 ÷ 50 = <b>$2.10</b> a share"]),
    code:"const eps = netIncome / shares;"},
  {fig:{k:"chain",nodes:["$105M","$2.10","P/E 20"],ops:["÷ 50M shares","$42 ÷ $2.10"]},t:"read",html:"<p>The <b>P/E ratio</b> = price ÷ EPS: how many dollars you pay for each $1 of yearly profit.</p>"
    +we("The coffee chain's shares trade at $42",["P/E = 42 ÷ 2.10 = <b>20</b>","You pay $20 for each $1 of yearly profit"]),
    code:"const pe = price / eps;"},
  {t:"num",q:"A stock trades at $60 and earns $4 a share. What's its P/E?",a:15,tol:0.01,hints:[[0.07,"Price on top: 60 ÷ 4."]],why:"P/E = price ÷ EPS<br>60 ÷ 4 = 15"},
  {t:"read",html:"<p>Flip P/E and you get the <b>earnings yield</b>: profit per dollar of price. That lets you compare a stock's profits with a bond's yield (Unit 11).</p>"
    +we("P/E 20",["1 ÷ 20 = 0.05 = <b>5%</b>","$5 of yearly profit per $100 of share price"])+"<p>A high P/E isn't automatically bad: buyers expect profits to grow. But if growth disappoints, a high-P/E stock can fall hard.</p>",
    fig:{k:"bars",items:[["P/E 10",10],["P/E 20",5,"fc2"],["P/E 40",2.5,"fbad"]],u:"%",dp:1,note:"Earnings yield: profit per $100 of share price"},code:"const earningsYield = 1 / pe;"},
  {t:"choice",q:"Stock A has a P/E of 10; stock B has a P/E of 40. What does that tell you?",opts:["Buyers pay more for each $1 of B's profit, likely expecting faster growth","B is four times the size of A","A is definitely the better buy"],a:0,fb:{1:"P/E is per dollar of profit; it says nothing about size.",2:"A may be cheap for a reason, like shrinking profits."},why:"A: $10 per $1 of profit. B: $40 per $1<br>Buyers pay more for B's profit, usually expecting growth<br>P/E reflects expectations, not a verdict"},
  {t:"gen",n:3}
]},

{id:"fs-5",title:"Comparing companies",skill:"fs-ratios",steps:[
  {t:"read",html:"<p><b>Return on equity</b> (ROE) = net income ÷ shareholders' equity: how much profit the owners' money earns each year.</p>"
    +we("The coffee chain: net income $105M, equity $500M",["105 ÷ 500 = 0.21 = <b>21%</b>"])+"<p>Watch the debt: borrowing shrinks equity and can push ROE up while adding risk. Compare within an industry.</p>",
    fig:{k:"bars",items:[["Coffee chain",21],["Utility",9,"fc2"],["Bank",12,"fgood"]],u:"%",dp:0,note:"Example ROEs. Compare within an industry."},code:"const roe = netIncome / equity;"},
  {t:"read",html:"<p><b>Dividend yield</b> = yearly dividend ÷ share price: the cash return on what you pay for the share.</p>"
    +we("A $50 stock pays $1.50 a year",["1.50 ÷ 50 = 0.03 = <b>3%</b>"]),code:"const dividendYield = dividend / price;"},
  {t:"read",html:"<p><b>Payout ratio</b> = dividend ÷ EPS: the share of profit paid out. The rest is reinvested in the business.</p>"
    +we("EPS $3.00, dividend $1.20",["1.20 ÷ 3.00 = 0.4 = <b>40%</b> paid out","The other 60% ($1.80) is reinvested"]),
    fig:{k:"split",parts:[["Paid as dividends",1.2,"fc2"],["Reinvested",1.8,"fc1"]],u:"$",total:"EPS"},code:"const payout = dividend / eps;"},
  {t:"num",q:"The coffee chain pays $0.60 a share; its EPS is $2.10. What's the payout ratio?",a:28.57,post:"%",tol:0.05,hints:[[71.43,"That's the share it keeps. Payout = dividend ÷ EPS."],[350,"Dividend on top: 0.60 ÷ 2.10."]],why:"Payout = dividend ÷ EPS<br>0.60 ÷ 2.10 = 0.2857<br>× 100 ≈ 28.6%"},
  {t:"choice",q:"A company's payout ratio is 120%. What does that mean?",opts:["It pays more in dividends than it earns, which can't last","It's very profitable","Its dividend is guaranteed to grow"],a:0,fb:{1:"Payout says nothing about how big the profit is.",2:"Paying out more than you earn usually means the dividend is at risk."},why:"120% means $1.20 of dividends for every $1 earned<br>The extra comes from savings or borrowing<br>A cut is likely unless profits rise"},
  {t:"gen",n:3}
]}

]},

{id:"exp",title:"Exponents and e",blurb:"Exponent rules, roots and averages, compounding frequency, where e comes from, and ln.",lessons:[

{id:"exp-1",title:"Exponent rules",skill:"exp-rules",steps:[
  {t:"read",html:"<p>Every compounding formula you've used is an exponent: 1.05<sup>10</sup> is ten years of 5% growth. This unit fills in the tools behind those formulas:</p><p><b>How do you combine growth over different periods? What's the true average yearly return? Why does monthly interest beat yearly? What is e, and why does it show up in finance?</b></p>"},
  {t:"read",html:"<p>An exponent counts multiplications: 2<sup>3</sup> = 2 × 2 × 2. Three rules follow from that:</p><p><span class='f'>a<sup>m</sup> × a<sup>n</sup> = a<sup>m+n</sup></span> (more factors: add)<br><span class='f'>a<sup>m</sup> ÷ a<sup>n</sup> = a<sup>m−n</sup></span> (cancel some: subtract)<br><span class='f'>(a<sup>m</sup>)<sup>n</sup> = a<sup>mn</sup></span> (repeat the group: multiply)</p>",
    fig:{k:"tiles",items:["2","2","2","2","2"],ops:["×","×","×","×"],cap:"2³ × 2² = (2 × 2 × 2) × (2 × 2) = 2⁵"},code:"Math.pow(2, 3) * Math.pow(2, 2) === Math.pow(2, 5); // true\n2 ** 3 ** 2 // careful: that's 2 ** 9 in JS"},
  {t:"read",html:"<p>In money terms, each rule is common sense about years of growth at 10%:</p>"
    +we("Three rules, read as years",["1.1<sup>2</sup> × 1.1<sup>3</sup> = 1.1<sup>5</sup>: 2 years then 3 more is 5 years","1.1<sup>5</sup> ÷ 1.1<sup>2</sup> = 1.1<sup>3</sup>: 5 years minus the first 2 leaves 3","(1.1<sup>2</sup>)<sup>3</sup> = 1.1<sup>6</sup>: three 2-year blocks is 6 years"])},
  {t:"num",q:"1.05<sup>3</sup> × 1.05<sup>7</sup> = 1.05<sup>?</sup>",a:10,hints:[[21,"Multiplying adds exponents, not multiplies them."]],why:"Same base, multiplying: add the exponents<br>3 + 7 = 10<br>3 years of growth then 7 more is 10 years"},
  {fig:{k:"chain",nodes:["2²","2¹","2⁰","2⁻¹"],ops:["÷ 2","÷ 2","÷ 2"],note:"4 → 2 → 1 → ½"},t:"read",html:"<p>Count down and the pattern continues past zero. Each step down divides by the base:</p><p><span class='f'>a<sup>0</sup> = 1</span> and <span class='f'>a<sup>−n</sup> = 1 ÷ a<sup>n</sup></span></p>"
    +we("2<sup>−3</sup>, and $2,000 in 5 years at 4% (1.04<sup>−5</sup> ≈ 0.8219)",["2<sup>−3</sup> = 1 ÷ 2<sup>3</sup> = 1 ÷ 8 = <b>0.125</b>","Discounting (Unit 9) is a negative exponent: 2,000 × 1.04<sup>−5</sup> = 2,000 × 0.8219 = <b>$1,643.80</b> today"])},
  {t:"num",q:"10<sup>−2</sup> = ? (as a decimal)",a:0.01,tol:0.0001,hints:[[-100,"Negative exponents give fractions, not negative numbers."],[100,"Take 1 ÷ 10²."]],why:"10<sup>−2</sup> = 1 ÷ 10<sup>2</sup><br>1 ÷ 100 = 0.01"},
  {t:"gen",n:3}
]},

{id:"exp-2",title:"Roots: averaging growth",skill:"exp-roots",steps:[
  {fig:{k:"chain",nodes:["3","9"],ops:["to the power 2"],back:"to the power ½"},t:"read",html:"<p>A fractional exponent is a root: <span class='f'>a<sup>1/n</sup> = the number that, multiplied n times, gives a</span></p>"
    +we("9<sup>1/2</sup> and 8<sup>1/3</sup>",["9<sup>1/2</sup>: what times itself is 9? 3 × 3 = 9, so <b>3</b>","8<sup>1/3</sup>: what times itself 3 times is 8? 2 × 2 × 2 = 8, so <b>2</b>","Not 9 ÷ 2 or 8 ÷ 3: a root undoes a power"]),
    code:"Math.pow(9, 1/2) // 3\nMath.sqrt(9)     // same thing"},
  {t:"read",html:"<p>That's how to find an average <b>yearly</b> return (the CAGR). If money grew ×G over n years, the steady yearly factor is G<sup>1/n</sup>.</p>"
    +we("A fund grew ×1.5 over 5 years (1.5<sup>1/5</sup> ≈ 1.0845)",["Yearly factor: 1.5<sup>1/5</sup> ≈ 1.0845","Subtract 1: <b>8.45% a year</b>","Not 50% ÷ 5 = 10%: that ignores compounding"]),
    fig:{k:"line",s:[[1,1.0845,1.1761,1.2755,1.3832,1.5]],x:["Year 0","Year 5"],u:"×",dp:2,lo:1,hi:1.6,marks:[[0,5,"×1.5"]]},code:"const cagr = Math.pow(end / start, 1 / years) - 1;"},
  {t:"num",q:"A fund grew ×1.331 over 3 years. 1.331<sup>1/3</sup> = 1.1. What's its average yearly return?",a:10,post:"%",tol:0.01,hints:[[11.03,"That divides the 33.1% gain by 3, ignoring compounding. Use the root."],[1.1,"That's the growth factor. Subtract 1."]],why:"Yearly factor: 1.331<sup>1/3</sup> = 1.1<br>1.1 − 1 = 0.1 = 10% a year<br>Check: 1.1 × 1.1 × 1.1 = 1.331 ✓"},
  {t:"read",html:"<p>The same trick splits a year into months: the monthly factor is the yearly factor to the power 1/12.</p>"
    +we("An account pays an effective 9.38% a year (1.0938<sup>1/12</sup> ≈ 1.0075)",["Monthly factor: 1.0938<sup>1/12</sup> ≈ 1.0075","So <b>0.75% a month</b>","Not 9.38 ÷ 12 = 0.78%: months compound"])},
  {t:"gen",n:3}
]},

{id:"exp-3",title:"Compounding more often",skill:"exp-ear",steps:[
  {fig:{k:"bars",items:[["Yearly",10],["Quarterly",10.38,"fc2"],["Monthly",10.47,"fc2"],["Daily",10.52,"fbad"]],u:"%",dp:2,note:"The same 10% stated rate"},t:"read",html:"<p>Rates are quoted per year, but interest is often added monthly or daily. Each period charges the yearly rate ÷ n, on a growing balance. The <b>effective annual rate</b> is what you really earn or pay over a year:</p><p><span class='f'>effective rate = (1 + r/n)<sup>n</sup> − 1</span></p>"
    +we("10% a year compounded quarterly",["Each quarter: 10% ÷ 4 = 2.5%","Over a year: 1.025<sup>4</sup> ≈ 1.1038","Effective rate: 1.1038 − 1 = <b>10.38%</b>"]),
    code:"const ear = (1 + rate / n) ** n - 1;"},
  {t:"num",q:"20% a year compounded twice a year. (1.10)<sup>2</sup> = 1.21. What's the effective annual rate?",a:21,post:"%",hints:[[20,"Two half-year steps of 10% earn interest on interest."],[1.21,"Subtract 1 and turn it into a percent."]],why:"Each half-year: 20% ÷ 2 = 10%<br>Over a year: 1.1<sup>2</sup> = 1.21<br>1.21 − 1 = 21%"},
  {t:"read",html:"<p>Drag the frequency. The effective rate rises, but by less each time: it levels off.</p>",widget:"compfreq"},
  {t:"read",html:"<p>To compare two loans or cards, compare <b>effective</b> rates, not stated ones. Daily compounding can make a lower stated rate cost more.</p>"},
  {t:"read",html:"<p>This is also why Canadian mortgages differ a little from Unit 14. By law, fixed-rate mortgages compound <b>twice a year</b>, so the monthly rate is (1 + r/2)<sup>1/6</sup> − 1, a root from the last lesson.</p><p class='ex'>$400,000 at 5%, 25 years: $2,326.42 a month (vs $2,338.36 compounding monthly)</p>",code:"const monthly = (1 + 0.05 / 2) ** (1 / 6) - 1; // ≈ 0.4124%"},
  {t:"gen",n:3}
]},

{id:"exp-4",title:"Where e comes from",skill:"exp-cont",steps:[
  {t:"choice",q:"Guess first: $1 earns 100% a year. If interest were added every second, roughly what would you have after a year?",opts:["About $2.72","About $2","Infinitely much"],a:0,fb:{1:"That's compounding once. More often earns more.",2:"It grows, but levels off fast."},why:"Once a year: (1 + 1)<sup>1</sup> = 2<br>Twice: 1.5<sup>2</sup> = 2.25. Monthly: ≈ 2.613<br>As n grows, (1 + 1/n)<sup>n</sup> levels off at e ≈ 2.71828"},
  {fig:{k:"line",s:[[2,2.25,2.37,2.44,2.49,2.52,2.55,2.57,2.58,2.59,2.6,2.72]],x:["n = 1","n → ∞"],dp:2,lo:1.8,hi:2.8,marks:[[0,0,"2"],[0,11,"e ≈ 2.718"]],note:"(1 + 1/n)ⁿ as n grows"},t:"read",html:"<p>That limit is <b>e ≈ 2.71828</b>. Compounding all the time, <b>continuously</b>, at rate r for t years gives:</p><p><span class='f'>FV = P × e<sup>rt</sup></span></p>"
    +we("$3,000 at 6% compounded continuously for 5 years (e<sup>0.3</sup> ≈ 1.3499)",["rt = 0.06 × 5 = 0.3","Factor: e<sup>0.3</sup> ≈ 1.3499","FV: 3,000 × 1.3499 = <b>$4,049.70</b>"]),
    code:"Math.E                  // 2.718281828459045\nconst fv = p * Math.exp(r * t);"},
  {t:"num",q:"$5,000 at 8% compounded continuously for 10 years. e<sup>0.8</sup> ≈ 2.2255. What's it worth?",a:11127.5,pre:"$",tol:5,hints:[[9000,"That's simple interest. Use P × e<sup>rt</sup>."],[10794.62,"That's yearly compounding (1.08<sup>10</sup>). Continuous earns a bit more."]],why:"rt = 0.08 × 10 = 0.8<br>Factor: e<sup>0.8</sup> ≈ 2.2255<br>5,000 × 2.2255 = $11,127.50"},
  {t:"read",html:"<p>Continuous compounding has an effective rate too: e<sup>r</sup> − 1.</p>"
    +we("9% compounded continuously (e<sup>0.09</sup> ≈ 1.0942)",["One year's factor: e<sup>0.09</sup> ≈ 1.0942","Effective rate: 1.0942 − 1 = <b>9.42%</b>, a little more than 9%"])},
  {t:"read",html:"<p>Why programmers and scientists love e: e<sup>x</sup> is the function whose growth rate equals its own size. Anything that grows in proportion to itself, like money, populations or viral sign-ups, is naturally written with e.</p>"},
  {t:"gen",n:3}
]},

{id:"exp-5",title:"ln undoes e",skill:"exp-ln",steps:[
  {fig:{k:"chain",nodes:["x","eˣ","x"],ops:["e to the power","ln"]},t:"read",html:"<p>The natural log, ln (Unit 4), has base e, so it undoes e<sup>x</sup>:</p><p><span class='f'>ln(e<sup>x</sup>) = x</span></p><p class='ex'>ln(e<sup>2.5</sup>) = 2.5</p>",code:"Math.log(Math.exp(3)) // 3"},
  {t:"read",html:"<p>That solves for time. To double at a continuous rate r: e<sup>rt</sup> = 2. Take ln of both sides: rt = ln 2 ≈ 0.6931, so</p><p><span class='f'>doubling time = 0.6931 ÷ r</span></p><p>That's the <b>Rule of 69</b>, the exact version of the Rule of 72 for continuous growth.</p>"
    +we("4% compounded continuously",["0.6931 ÷ 0.04 ≈ <b>17.3 years</b>","The Rule of 72 says 72 ÷ 4 = 18: close"]),code:"const doublingYears = Math.LN2 / r;"},
  {t:"num",q:"At 7% compounded continuously, how many years to double? (ln 2 ≈ 0.6931)",a:9.9,tol:0.02,hints:[[10.29,"That's the Rule of 72. Use 0.6931 ÷ 0.07."],[0.1,"Divide 0.6931 by the rate, not the other way round."]],why:"Doubling time = 0.6931 ÷ r<br>0.6931 ÷ 0.07 ≈ 9.9 years"},
  {fig:{k:"numline",lo:-0.4,hi:0.4,ticks:[-0.4,-0.2,0,0.2,0.4],m:[[0,"start"],[-0.09,"end","fdot2"]],jumps:[[0,0.26,"+30%"],[0.26,-0.09,"−30%"]]},t:"read",html:"<p><b>Log returns</b>: ln(1 + return). Unlike percents, they <b>add</b> across years, which is why quants use them.</p>"
    +we("+30% then −30% (ln 1.3 ≈ 0.2624, ln 0.7 ≈ −0.3567)",["Add the log returns: 0.2624 + (−0.3567) = −0.0943","Negative, so you lost money, even though the percents seem to cancel","Back to a percent: e<sup>−0.0943</sup> ≈ 0.91 → <b>down 9%</b> (1.3 × 0.7 = 0.91 ✓)"]),
    code:"const total = returns.map(r => Math.log(1 + r)).reduce((a, b) => a + b, 0);\nconst growth = Math.exp(total) - 1;"},
  {t:"gen",n:3}
]}

]},

{id:"val",title:"Valuing a stock",blurb:"A share is worth the cash it will pay you: dividend models, required returns, DCF, multiples and a margin of safety.",lessons:[

{id:"val-1",title:"What a share is worth",skill:"val-perp",steps:[
  {t:"read",html:"<p>This unit puts the earlier ones together to answer the question behind every stock purchase:</p><p><b>Is this share cheap or expensive?</b></p><p>You'll use present value (Unit 9), series (Unit 5), required returns, statements (Unit 16) and some humility about being wrong.</p>"},
  {fig:{k:"flows",v:[0,3,3,3,3,3],l:["Now","Yr 1","Yr 2","Yr 3","…","forever"],u:"$"},t:"read",html:"<p>A share's <b>value</b> is the present value of all the cash it will pay its owners. Its <b>price</b> is just what someone pays today. Investing is betting the two differ.</p><p>Simplest case: a dividend that never changes, forever. That's a perpetuity (Unit 9):</p><p><span class='f'>value = dividend ÷ required return</span></p>"
    +we("$3 a year forever, and you want 6%",["3 ÷ 0.06 = <b>$50</b>","Check: 6% of $50 is $3 a year ✓"]),
    code:"const value = dividend / requiredReturn;"},
  {t:"num",q:"A preferred share pays $4 a year forever. You want 8%. What's it worth?",a:50,pre:"$",hints:[[0.32,"Divide by the rate, don't multiply: 4 ÷ 0.08."],[0.5,"Use 8% as 0.08."]],why:"Value = dividend ÷ required return<br>4 ÷ 0.08 = $50"},
  {t:"choice",q:"Same share, but you now demand 10%. Its value:",opts:["Falls to $40","Rises to $62.50","Stays $50"],a:0,fb:{1:"A higher required return means paying less for the same cash.",2:"The rate you discount at changes the value."},why:"4 ÷ 0.10 = $40<br>Higher required return, lower price, just like bonds (Unit 11)"},
  {t:"gen",n:3}
]},

{id:"val-2",title:"Growing dividends",skill:"val-gordon",steps:[
  {fig:{k:"flows",v:[0,1.55,1.59,1.64,1.69,1.74],l:["Now","Yr 1","Yr 2","Yr 3","Yr 4","Yr 5"],u:"$"},t:"read",html:"<p>Most companies raise dividends over time. If a dividend grows at a steady g forever, the geometric series (Unit 5) sums to the <b>dividend growth model</b>:</p><p><span class='f'>value = next year's dividend ÷ (r − g)</span></p><p>It only works when r is bigger than g.</p>"
    +we("Just paid $1.50, growing 3% a year, you want 9%",["Next year's dividend: 1.50 × 1.03 = $1.545","Gap: r − g = 9% − 3% = 6% = 0.06","Value: 1.545 ÷ 0.06 = <b>$25.75</b>"]),
    code:"const value = d0 * (1 + g) / (r - g); // needs r > g"},
  {t:"num",q:"Next year's dividend is $2.08 and grows 4% a year after that. You want 9%. What's the share worth?",a:41.6,pre:"$",tol:0.01,hints:[[23.11,"Subtract growth: divide by 0.09 − 0.04."],[16,"It's r − g, not r + g."]],why:"Gap: 9% − 4% = 5% = 0.05<br>2.08 ÷ 0.05 = $41.60"},
  {t:"read",html:"<p>The whole price hangs on the small gap <b>r − g</b>.</p>"
    +we("The same $2.08 dividend growing 4%, but you want 8% instead of 9%",["Gap: 8% − 4% = 4%","2.08 ÷ 0.04 = <b>$52</b>","One point off r moved the value 25%"])+"<p>Drag the sliders and watch what happens as growth gets close to your required return.</p>",widget:"gordon"},
  {t:"gen",n:3}
]},

{id:"val-3",title:"What return to demand",skill:"val-return",steps:[
  {fig:{k:"split",parts:[["Safe rate",3,"fmuted"],["Risk premium (1.2 × 5)",6,"fc2"]],u:"%",nopct:true,total:"Required return"},t:"read",html:"<p>Your required return r is what you could earn elsewhere for the same risk. More risk → higher r → you pay less for the same cash. A common model (CAPM):</p><p><span class='f'>r = safe rate + beta × equity premium</span></p><p><b>Beta</b> measures how much a stock swings with the market: 1 moves with it, 1.5 swings 50% more. The <b>equity premium</b> is how much stocks are expected to beat safe bonds.</p>"
    +we("Safe bonds 3%, equity premium 5%, beta 1.2",["Scale the premium by beta: 1.2 × 5 = 6","Add the safe rate: 3 + 6 = <b>9%</b>"]),
    code:"const r = riskFree + beta * equityPremium;"},
  {t:"num",q:"Safe bonds pay 4%. The equity premium is 5%. A steady utility has a beta of 0.6. What return should you require?",a:7,post:"%",hints:[[9,"Scale the premium by beta: 0.6 × 5."],[5.4,"Add the 4% safe rate."]],why:"Scale the premium: 0.6 × 5 = 3<br>Add the safe rate: 4 + 3 = 7%"},
  {fig:{k:"split",parts:[["Dividend yield",4,"fc1"],["Growth",5,"fc2"]],u:"%",nopct:true,total:"Implied return"},t:"read",html:"<p>Run the growth model backwards and the price tells you what return the market expects:</p><p><span class='f'>implied return = dividend yield + growth</span></p>"
    +we("Price $50, next dividend $2, dividends grow 5%",["Dividend yield: 2 ÷ 50 = 4%","Add growth: 4 + 5 = <b>9%</b> a year","If you need more than 9% for this risk, the price is too high for you"]),
    code:"const impliedR = nextDividend / price + g;"},
  {t:"gen",n:3}
]},

{id:"val-4",title:"Discounted cash flow",skill:"val-dcf",steps:[
  {fig:{k:"flows",v:[0,100,110,121,1780],l:["Now","Yr 1","Yr 2","Yr 3","after"],u:"$",dp:0,note:"Free cash flow, $M. 'after': the terminal value at year 3"},t:"read",html:"<p>Many companies pay small or no dividends. A <b>DCF</b> values the whole business from its <b>free cash flow</b> (Unit 16):</p><p>1. Forecast a few years of free cash flow and discount each one.<br>2. Add a <b>terminal value</b> for everything after, using the growth model.<br>3. Subtract debt, add cash, divide by shares.</p>",
    code:"const tv = fcf[n - 1] * (1 + g) / (r - g);\nconst ev = fcf.reduce((s, c, t) => s + c / (1 + r) ** (t + 1), 0) + tv / (1 + r) ** n;"},
  {t:"read",html:"<p>The <b>terminal value</b> is the growth model applied to cash flow: next year's cash ÷ (r − g), valued at the end of the forecast.</p>"
    +we("Year 3 cash $121M, then 3% growth forever, at 10%",["Year 4 cash: 121 × 1.03 = $124.63M","Gap: 10% − 3% = 7%","Terminal value: 124.63 ÷ 0.07 = <b>$1,780.43M</b>, at year 3"])},
  {t:"read",html:"<p>Now discount everything to today at 10% (factors 0.909, 0.826, 0.751), then adjust for debt and cash. Lenders are paid first, so subtract debt; cash belongs to the owners, so add it.</p>",
    fig:{k:"table",title:"DCF ($M)",rows:[["PV of years 1–3",272.63],["Terminal value: 121 × 1.03 ÷ 0.07",1780.43,"sub"],["PV of terminal value (× 0.751)",1337.1],["Enterprise value",1609.73,"total"],["− Debt",-300,"sub neg"],["+ Cash",100,"sub"],["Value for owners",1409.73,"total hl"]],u:"$",dp:2}},
  {t:"num",q:"That's $1,409.73M for owners, and there are 50M shares. What's one share worth?",a:28.19,pre:"$",tol:0.01,hints:[[32.19,"Use the value for owners, after debt and cash, not the enterprise value."]],why:"Value per share = value for owners ÷ shares<br>1,409.73 ÷ 50 ≈ $28.19"},
  {fig:{k:"split",parts:[["Years 1–3",272.63,"fc1"],["Terminal value",1337.1,"fc2"]],u:"$",dp:0,total:"Enterprise value"},t:"read",html:"<p>Notice where the value came from: the terminal value is <b>83%</b> of it (1,337.10 ÷ 1,609.73). A DCF mostly rests on what you assume about the long run, so always try a range of growth and discount rates.</p>"},
  {t:"gen",n:3}
]},

{id:"val-5",title:"Multiples and a margin of safety",skill:"val-mult",steps:[
  {fig:{k:"chain",nodes:["$3.20 EPS","$48"],ops:["× P/E 15"]},t:"read",html:"<p>The quick way: value a company like its peers using a <b>multiple</b> (Unit 16).</p><p><span class='f'>price ≈ peer P/E × EPS</span></p>"
    +we("EPS $3.20; similar companies trade at a P/E of 15",["15 × 3.20 = <b>$48</b> a share"])+"<p>It's fast, but if the whole sector is overpriced, so is your estimate.</p>",
    code:"const estimate = peerPE * eps;"},
  {fig:{k:"bars",items:[["Your estimate",50],["Price",35,"fc2"]],u:"$",lw:100},t:"read",html:"<p>Every method rests on guesses. Value investors buy only when the price is well below their estimate, a <b>margin of safety</b>:</p><p><span class='f'>margin = (value − price) ÷ value</span></p>"
    +we("You estimate $50; the price is $35",["Gap: 50 − 35 = $15","÷ your estimate: 15 ÷ 50 = 0.3 = <b>30%</b>","You could be 30% too optimistic and still not overpay"]),
    code:"const margin = (value - price) / value;"},
  {t:"num",q:"You estimate a share at $80. It trades at $60. What's your margin of safety?",a:25,post:"%",hints:[[33.33,"Divide by your estimate ($80), not the price."],[20,"That's the dollar gap. As a percent of $80?"]],why:"Gap: 80 − 60 = $20<br>÷ your estimate: 20 ÷ 80 = 0.25 = 25%"},
  {t:"read",html:"<p>That's how the units fit together: <b>percentages</b> and <b>compounding</b> to grow cash, <b>series</b> to sum it, <b>present value</b> to bring it back, <b>statements</b> to find it, and <b>probability</b> to remember you might be wrong.</p>"},
  {t:"gen",n:3}
]}

]},

{id:"bayes",title:"Bayes and updating beliefs",blurb:"Conditional probability, false positives, Bayes' rule, odds, and telling skill from luck.",lessons:[

{id:"bayes-1",title:"Conditional probability",skill:"bayes-cond",steps:[
  {t:"read",html:"<p>Probability (Unit 7) told you how likely things are. This unit is about <b>changing your mind</b> when new information arrives, and not being fooled by it.</p><p><b>A fraud alert fires: how worried should you be? A fund beat the market three years running: skill or luck? How much should one piece of news move you?</b></p>"},
  {t:"read",html:"<p><b>P(A | B)</b> reads \"the chance of A <b>given</b> B\": out of the cases where B happened, how often did A?</p><p><span class='f'>P(A | B) = P(A and B) ÷ P(B)</span></p><p>In counts: zoom in on the B group, then count A inside it.</p>"
    +we("Of 200 people, 50 rent. 15 of the renters have a car loan. P(car loan | rents)?",["Zoom in on the renters: 50","Count car loans inside that group: 15","15 ÷ 50 = 0.3 = <b>30%</b>","Not 15 ÷ 200: \"given\" means you ignore everyone who doesn't rent"]),
    code:"const pAgivenB = countBoth / countB;"},
  {fig:{k:"grid",n:8,n2:32,cap:"40 own stocks (coloured): 8 of them also own bonds"},t:"num",q:"In this group of 100, 40 own stocks and 8 of those also own bonds. Given someone owns stocks, what's the chance they also own bonds?",a:20,post:"%",hints:[[8,"That's out of all 100. Only count the 40 stock owners."],[40,"That's the share who own stocks."]],why:"Zoom in on the 40 stock owners<br>8 of them own bonds<br>8 ÷ 40 = 0.2 = 20%"},
  {t:"choice",q:"Almost all NBA players are tall. Does that mean most tall people play in the NBA?",opts:["No: P(tall | NBA) isn't P(NBA | tall)","Yes","Only very tall people"],a:0,fb:{1:"Flipping the condition changes the question completely.",2:"Even among very tall people, almost none play in the NBA."},why:"P(tall | NBA) is nearly 100%<br>P(NBA | tall) is tiny: millions of tall people, a few hundred players<br>The two directions can be wildly different"},
  {t:"gen",n:3}
]},

{id:"bayes-2",title:"False positives",skill:"bayes-test",steps:[
  {t:"choice",q:"Guess first: 10% of transactions are fraud. A check flags 90% of fraud, and wrongly flags 10% of honest ones. A transaction is flagged. Chance it's fraud?",opts:["About 50%","About 90%","About 10%"],a:0,fb:{1:"90% is the chance of a flag given fraud. Here we know the flag and want the fraud.",2:"The flag is evidence. It should raise the 10%."},why:"Count it out on the next screen."},
  {fig:{k:"grid",n:9,n2:9,cap:"Blue: flagged fraud (9). Orange: flagged honest (9)"},t:"read",html:"<p>Think in <b>counts</b>, not percents. Pick a round number of cases and split them.</p>"
    +we("100 transactions: 10% fraud, 90% caught, 10% of honest ones wrongly flagged",["Fraud: 10. Flagged: 10 × 0.9 = 9","Honest: 90. Wrongly flagged: 90 × 0.1 = 9","All flags: 9 + 9 = 18","Real ones among the flags: 9 ÷ 18 = <b>50%</b>"])},
  {t:"read",html:"<p>Now make fraud rarer, as it really is. 1,000 transactions, 1% fraud, the check catches 90% and falsely flags 5%:</p>",
    fig:{k:"tree2",root:"1,000",b:[["10 fraud",[["9 flagged","","fbox hl"],["1 missed"]]],["990 honest",[["≈50 flagged","","fbox"],["940 pass"]]]],note:"9 real out of about 59 flags: only about 15%"},
    code:"const pFraudGivenFlag = truePos / (truePos + falsePos); // 9 / 59"},
  {fig:{k:"tree2",root:"1,000",b:[["40 fraud",[["? flagged","","fbox hl"],["missed"]]],["960 honest",[["? flagged","","fbox"],["pass"]]]]},t:"num",q:"1,000 transactions, 4% fraud. The check catches 75% of fraud and wrongly flags 5% of honest ones. A transaction is flagged. What's the chance it's fraud?",a:38.46,post:"%",tol:0.05,hints:[[75,"That's the chance of a flag given fraud. Flip it: real flags ÷ all flags."],[3,"Divide by the flagged transactions, not all 1,000."]],why:"Fraud: 40 × 0.75 = 30 flagged<br>Honest: 960 × 0.05 = 48 flagged<br>All flags: 30 + 48 = 78<br>30 ÷ 78 ≈ 38.5%"},
  {t:"read",html:"<p>The lesson: when something is rare, even a good test throws mostly false alarms. Always ask the <b>base rate</b> first. Drag the sliders:</p>",widget:"bayes"},
  {t:"gen",n:3}
]},

{id:"bayes-3",title:"Bayes' rule",skill:"bayes-rule",steps:[
  {t:"read",html:"<p>The counting trick, as a formula. H is the idea (hypothesis), E the evidence:</p><p><span class='f'>P(H | E) = P(E | H) × P(H) ÷ P(E)</span></p><p>P(H) is your <b>prior</b>, what you believed before. P(H | E) is the <b>posterior</b>, after the evidence. P(E) counts every way E can happen: through H and through not-H.</p>",
    code:"const pE = pEgivenH * pH + pEgivenNotH * (1 - pH);\nconst posterior = pEgivenH * pH / pE;"},
  {fig:{k:"tree",root:"Loan",b:[["10% default","60% missed a payment"],["90% repay","20% missed a payment"]]},t:"read",html:"<p>Work it as two branches: the evidence through H, and through not-H.</p>"
    +we("10% of loans default. 60% of defaulters missed a payment early; 20% of the others did too. A borrower missed a payment. Chance of default?",["Through default: 0.1 × 0.6 = 0.06","Through repaying: 0.9 × 0.2 = 0.18","All who missed: 0.06 + 0.18 = 0.24","P(default | missed) = 0.06 ÷ 0.24 = <b>25%</b>, up from 10%"])},
  {fig:{k:"tree",root:"Startup",b:[["20% succeed","80% experienced founder"],["80% fail","30% experienced founder"]]},t:"num",q:"20% of startups succeed. 80% of the successful ones had an experienced founder; 30% of the failed ones did too. A startup has an experienced founder. What's its chance of success?",a:40,post:"%",tol:0.05,hints:[[80,"That's P(experienced | success). Flip it."],[16,"That's P(success and experienced). Divide by all experienced: 0.16 + 0.24."]],why:"Through success: 0.2 × 0.8 = 0.16<br>Through failure: 0.8 × 0.3 = 0.24<br>0.16 ÷ (0.16 + 0.24) = 0.16 ÷ 0.40 = 40%<br>Up from 20%, but still less likely than not"},
  {t:"read",html:"<p>If you're given P(E) directly, just plug in.</p>"
    +we("P(E | H) = 0.8, P(H) = 0.04, P(E) = 0.16",["0.8 × 0.04 = 0.032","0.032 ÷ 0.16 = 0.2 = <b>20%</b>"])+"<p>Notice what drives the update: evidence moves you a lot only when it's much more likely if H is true than if it's false.</p>"},
  {t:"gen",n:3}
]},

{id:"bayes-4",title:"Updating with odds",skill:"bayes-odds",steps:[
  {t:"read",html:"<p>Bayes is simplest with <b>odds</b>: chances for : chances against.</p>"
    +we("A 40% chance as odds",["40 for, 60 against","40:60 = <b>2:3</b>","Back again: 2 ÷ (2 + 3) = 40% ✓"])},
  {fig:{k:"chain",nodes:["1:5","3:5","37.5%"],ops:["× 3","3 ÷ 8"]},t:"read",html:"<p><span class='f'>new odds = old odds × likelihood ratio</span></p><p>The <b>likelihood ratio</b> is how many times more likely the evidence is if the idea is true than if it's false.</p>"
    +we("Prior odds 1:5. Evidence is 3 times likelier if true.",["Multiply the \"for\" side: 1:5 × 3 = 3:5","Back to a probability: 3 ÷ (3 + 5) = 3 ÷ 8 = <b>37.5%</b>"]),
    code:"const postOdds = priorOdds * likelihoodRatio;\nconst p = postOdds / (1 + postOdds);"},
  {t:"num",q:"Prior odds 1:9 (10%). Evidence is 4 times likelier if true. What's the updated probability?",a:30.77,post:"%",tol:0.05,hints:[[44.44,"Odds of 4:9 mean 4 out of 13."],[40,"Multiply the odds, not the probability."]],why:"New odds: 1:9 × 4 = 4:9<br>Probability: 4 ÷ (4 + 9) = 4 ÷ 13<br>≈ 30.8%"},
  {fig:{k:"line",s:[[10,25,50,75,90,96]],x:["Prior","5 clues"],u:"%",dp:0,lo:0,hi:100,marks:[[0,0,"10%"],[0,5,"96%"]],note:"Each clue is 3× likelier if true"},t:"read",html:"<p>Each new independent clue multiplies the odds again, and yesterday's posterior becomes today's prior. That's how to change your mind steadily: not too much on one data point, not too little on many.</p>"
    +we("Two independent clues, each 5 times likelier if true",["First clue: odds × 5","Second clue: × 5 again","Total: 5 × 5 = <b>25 times</b> the prior odds"])},
  {t:"gen",n:3}
]},

{id:"bayes-5",title:"Skill or luck?",skill:"bayes-money",steps:[
  {fig:{k:"tree",root:"Manager",b:[["10% skilled","3 wins: 0.343"],["90% lucky","3 wins: 0.125"]]},t:"read",html:"<p>A fund manager beat the market 3 years running. Skill?</p><p>Say 10% of managers are skilled and beat it 70% of years; the rest are coin flips at 50%. First, how likely is the streak in each case?</p><p>Skilled: 0.7 × 0.7 × 0.7 = 0.343<br>Lucky: 0.5 × 0.5 × 0.5 = 0.125</p><p>Then weigh each by how common it is, exactly like the startup question.</p>"},
  {t:"num",q:"What's the chance that manager is skilled? (0.1 × 0.343 = 0.0343; 0.9 × 0.125 = 0.1125)",a:23.37,post:"%",tol:0.1,hints:[[34.3,"That's P(3 wins | skilled). Divide 0.0343 by all ways to get 3 wins."],[30.49,"Divide by the total: 0.0343 + 0.1125."]],why:"All streaks: 0.0343 + 0.1125 = 0.1468<br>Skilled share: 0.0343 ÷ 0.1468 ≈ 23%<br>Better than 10%, but more likely luck than skill (Unit 13)"},
  {t:"read",html:"<p>Where Bayes shows up with money:</p><p>• <b>Track records</b>: thousands of managers and newsletters guessing means some lucky streaks are guaranteed. You hear about the winners, not the failures (<b>survivorship bias</b>).<br>• <b>Credit and fraud</b>: rare events mean most alerts are false.<br>• <b>Screens and tips</b>: a filter that catches most winners still picks mostly losers if winners are rare.<br>• <b>News</b>: one data point should nudge a belief, not flip it.</p><p>Always ask: what's the base rate, and how much likelier is this evidence if I'm right?</p>"},
  {t:"gen",n:3}
]}

]},

{id:"mc",title:"Monte Carlo simulation",blurb:"Answer hard probability questions by playing them out thousands of times: accuracy, investment paths, and whether retirement money lasts.",lessons:[

{id:"mc-1",title:"Estimate by simulating",skill:"mc-est",steps:[
  {t:"read",html:"<p>Some money questions are too tangled for a formula: 30 years of random returns, with spending taken out every year. As a programmer you have a shortcut: <b>play it out thousands of times in code and count</b>.</p><p>This unit answers: <b>How do you build a simulation? How much can you trust it? Will a retirement plan last?</b></p>"},
  {fig:{k:"hist",items:[["2",28],["3",55],["4",84],["5",110],["6",139],["7",171],["8",137],["9",113],["10",82],["11",54],["12",27]],hl:5,vals:false,cap:"1,000 simulated rolls: 171 sevens"},t:"read",html:"<p>A <b>Monte Carlo simulation</b> answers a probability question by playing it out many times and counting (you met it in Unit 7).</p>"
    +we("Chance two dice add to 7? Roll them 1,000 times in code.",["Count the sevens: 171","Estimate: 171 ÷ 1,000 = 0.171 = <b>17.1%</b>"]),
    code:"let sevens = 0;\nfor (let i = 0; i < 1000; i++) {\n  const a = Math.floor(Math.random() * 6) + 1;\n  const b = Math.floor(Math.random() * 6) + 1;\n  if (a + b === 7) sevens++;\n}\nsevens / 1000; // ≈ 0.17"},
  {t:"num",q:"Check it exactly: of the 36 equally likely pairs of dice, 6 add to 7. What's the exact chance?",a:16.67,post:"%",tol:0.01,hints:[[6,"6 out of 36: divide."],[17.1,"That's the simulation's estimate. The exact answer is 6 ÷ 36."]],why:"6 ÷ 36 = 0.1667 = 16.67%<br>The simulation's 17.1% was close, not exact"},
  {t:"read",html:"<p>Roll more and watch the estimate settle toward 16.7%:</p>",widget:"mcdice"},
  {t:"read",html:"<p>Averages work the same way: add up every run's result and divide by the number of runs. That estimates the <b>expected value</b> (Unit 7).</p>"
    +we("2,000 simulated plays of a bet lose $300 in total",["−300 ÷ 2,000 = <b>−$0.15</b> a play","On average you lose 15 cents each time"])},
  {t:"choice",q:"If dice have an exact answer, why simulate money questions?",opts:["Real money problems stack up many random steps, and the exact maths gets messy fast","A simulation is always more accurate than maths","Computers can't do the exact maths"],a:0,fb:{1:"A simulation is only ever an estimate. It's useful when the exact answer is hard to get.",2:"They can, when there's a formula. Often there isn't a practical one."},why:"30 years of random returns plus yearly spending has millions of possible paths<br>No neat formula covers them<br>Sampling a few thousand of them is easy"},
  {t:"gen",n:3}
]},

{id:"mc-2",title:"Random numbers in code",skill:"mc-rand",steps:[
  {fig:{k:"split",nopct:true,parts:[["r < 0.3: event happens",30,"fc1"],["r ≥ 0.3: it doesn't",70,"fmuted"]],u:"%"},t:"read",html:"<p><b>Math.random()</b> returns a number r from 0 up to (not including) 1, every value equally likely. Three recipes turn it into anything:</p><p>• An event with chance p: <span class='f'>r &lt; p</span><br>• A whole number 1 to n: <span class='f'>floor(r × n) + 1</span><br>• A value from lo to hi: <span class='f'>lo + (hi − lo) × r</span></p>",
    code:"const r = Math.random();\nconst defaults = r < 0.03;               // 3% chance\nconst die = Math.floor(r * 6) + 1;       // 1 to 6\nconst ret = -10 + 40 * r;                // -10% to +30%"},
  {t:"read",html:"<p>Try all three recipes on one draw.</p>"
    +we("r = 0.42",["Event with chance 0.3: is 0.42 &lt; 0.3? No, it doesn't happen","Die: 0.42 × 6 = 2.52 → floor 2 → + 1 = <b>3</b>","Return from −10% to +30%: −10 + 40 × 0.42 = <b>6.8%</b>"])},
  {t:"num",q:"Math.random() returns 0.99. What does <b>Math.floor(0.99 * 6) + 1</b> give?",a:6,hints:[[5.94,"Math.floor rounds down to a whole number first."],[5,"Don't forget the + 1."]],why:"0.99 × 6 = 5.94<br>Floor: 5<br>+ 1 = 6. Values near 1 give the top face"},
  {t:"num",q:"A return from −20% to +40%: <b>ret = −20 + 60 * r</b>. What is it when r = 0.5?",a:10,post:"%",hints:[[30,"Start from −20, then add 60 × 0.5."],[40,"That's the top of the range, when r = 1."]],why:"60 × 0.5 = 30<br>−20 + 30 = 10%: halfway between −20% and +40%"},
  {t:"read",html:"<p>Because r is spread evenly, the chance it lands in a slice is just the slice's <b>width</b>.</p>"
    +we("Chance r lands from 0.3 up to 0.7",["Width: 0.7 − 0.3 = 0.4","<b>40%</b> of runs"])},
  {fig:{k:"bell",mean:7,sd:15,from:-1,to:1,u:"%",dp:0,cap:"About 2 in 3 years"},t:"read",html:"<p>Real returns aren't evenly spread from lo to hi: small moves are common, big ones rare. Simulations usually draw from a <b>bell curve</b> (Unit 8): <span class='f'>return = average + volatility × z</span>, where z is a random standard-normal number.</p>",code:"// z: random standard-normal number\nconst ret = 0.07 + 0.15 * z;"},
  {t:"gen",n:3}
]},

{id:"mc-3",title:"How many runs?",skill:"mc-err",steps:[
  {t:"read",html:"<p>Run the same simulation twice and you get slightly different answers. The typical wobble is the <b>standard error</b>:</p><p><span class='f'>SE = √(p × (1 − p) ÷ n)</span></p><p>p is the estimated chance and n the number of runs.</p>"
    +we("1,600 runs estimate a 20% chance",["p × (1 − p) = 0.2 × 0.8 = 0.16","÷ n: 0.16 ÷ 1,600 = 0.0001","√0.0001 = 0.01 = <b>1 percentage point</b>"]),
    code:"const se = Math.sqrt(p * (1 - p) / n);"},
  {t:"read",html:"<p>About 95% of the time the true answer is within <b>2 standard errors</b> of the estimate.</p>"
    +we("Estimate 30%, standard error 2 points",["2 × 2 = 4 points","Range: 30 − 4 = <b>26%</b> to 30 + 4 = <b>34%</b>"]),
    code:"const low = p - 2 * se;\nconst high = p + 2 * se;"},
  {t:"num",q:"The dice simulation estimated 17.1% sevens, with a standard error of 1.2 points. What's the top of the range it's about 95% sure of?",a:19.5,post:"%",tol:0.05,hints:[[18.3,"That's one standard error up. About 95% takes two."]],why:"2 × 1.2 = 2.4 points<br>17.1 + 2.4 = 19.5%<br>The exact 16.67% is inside the range 14.7% to 19.5%"},
  {fig:{k:"bars",items:[["100 runs",5],["400 runs",2.5],["1,600 runs",1.25],["6,400 runs",0.63]],u:" pts",note:"Typical error (p = 0.5). Each step is 4 times the runs."},t:"read",html:"<p>The catch: error shrinks with the <b>square root</b> of the runs. Four times the runs only halves it.</p>"
    +we("800 runs. How many to make the error 3 times smaller?",["Error goes with 1 ÷ √n, so you need 3² = 9 times the runs","800 × 9 = <b>7,200 runs</b>"])},
  {t:"choice",q:"To make the error 10 times smaller, you need:",opts:["100 times as many runs","10 times as many runs","20 times as many runs"],a:0,fb:{1:"That only shrinks it by √10 ≈ 3.2 times.",2:"Square it: 10² = 100."},why:"Error goes with 1 ÷ √n<br>10 times smaller needs 10² = 100 times the runs<br>Luckily runs are cheap: 10,000 or more is normal"},
  {t:"gen",n:3}
]},

{id:"mc-4",title:"Simulating an investment",skill:"mc-inv",steps:[
  {t:"read",html:"<p>To simulate $10,000 in stocks: each year draw a random return, multiply, repeat. That's one <b>path</b>. Here are 14 paths, averaging 7% a year with 15% volatility:</p>",
    fig:{k:"paths",s:[[10000,10300,11800,12300,12500,11700,12100,15000,17000,20800,23000],[10000,11300,12400,10200,12200,14000,16000,13000,10500,9900,9900],[10000,11200,11900,13600,13300,14800,16700,16200,21500,24900,31100],[10000,9800,9400,9500,10100,11700,13000,13000,12100,12000,15000],[10000,9500,10500,11900,10100,10900,13700,10600,10800,11400,10800],[10000,11400,12100,10300,12300,14400,17500,22500,25300,27500,24100],[10000,11600,11400,11400,10000,9300,9200,11600,8900,7600,8400],[10000,12900,14900,11700,8100,9100,8700,7900,9600,11800,12900],[10000,11100,12600,16400,19100,22000,25300,21100,26700,32300,37200],[10000,7700,7500,9000,7200,7500,9200,8000,10500,12100,12700],[10000,11200,13100,14200,17600,17100,17300,21200,22700,21300,25800],[10000,12900,12900,11200,11700,12300,12600,16100,14800,18600,16400],[10000,9500,11100,13700,16500,18500,20200,22000,25500,26600,29600],[10000,11600,12400,14700,16900,23200,26000,26100,26500,28300,34200]],lo:0,hi:40000,u:"$",ref:[10000],x:["Now","10 years"],cap:"Same average return, very different endings"},
    code:"let v = 10000;\nfor (let year = 0; year < 10; year++) {\n  const z = randomNormal(); // bell curve\n  v *= 1 + 0.07 + 0.15 * z;\n}"},
  {t:"read",html:"<p>Following one path by hand: multiply by 1 + each year's return, in order.</p>"
    +we("$10,000 draws +12%, −8%, then +5%",["Year 1: 10,000 × 1.12 = $11,200","Year 2: 11,200 × 0.92 = $10,304","Year 3: 10,304 × 1.05 = <b>$10,819.20</b>","Not 10,000 × (1 + 0.09): returns compound, they don't add"])},
  {t:"num",q:"One path draws +20%, −10%, then +5%. What's $10,000 worth after those 3 years?",a:11340,pre:"$",hints:[[11500,"Returns compound: 10,000 × 1.2 × 0.9 × 1.05. Don't add them."]],why:"Year 1: 10,000 × 1.2 = $12,000<br>Year 2: 12,000 × 0.9 = $10,800<br>Year 3: 10,800 × 1.05 = $11,340"},
  {t:"read",html:"<p>With thousands of paths, don't report one number. Sort the results and read <b>percentiles</b>:</p><p>• <b>Median</b> (50th): the middle, the typical path.<br>• <b>10th percentile</b>: only 1 path in 10 does worse. A sober 'bad case'.</p><p>The <b>mean</b> gets pulled up by a few lucky paths, so the median is the better guide.</p>"
    +we("Five results: $30k, $85k, $60k, $250k, $70k",["Sort: 30, 60, 70, 85, 250","Median: the middle one, <b>$70k</b>","Mean: 495 ÷ 5 = $99k, pulled up by the one lucky $250k"])
    +we("2,000 sorted results. Where's the 20th percentile?",["20% of 2,000 = 400","Read the <b>400th</b> result from the worst end"])},
  {t:"read",html:"<p>Drag the sliders and run it again. The bold line is the median path.</p>",widget:"mcfan"},
  {t:"choice",q:"A path gains 50% one year and loses 50% the next. Where does it end?",opts:["Down 25%","Back where it started","Up 25%"],a:0,fb:{1:"The 50% loss comes off a bigger amount: 1.5 × 0.5 = 0.75.",2:"The average return is 0%, but the path ends lower."},why:"1.5 × 0.5 = 0.75: down 25%<br>This volatility drag is why the median path ends below what the average return suggests<br>Try raising the volatility in the simulator"},
  {t:"gen",n:3}
]},

{id:"mc-5",title:"Will the money last?",skill:"mc-ret",steps:[
  {t:"read",html:"<p>The classic use: retirement. Start with $1,000,000, spend a fixed amount each year (in today's dollars, so use <b>real</b> returns), draw random returns for 30 years, and run it 500 or 10,000 times.</p><p>The <b>success rate</b> is the share of paths that never ran out. The <b>withdrawal rate</b> is yearly spending ÷ starting savings (Unit 15).</p>"
    +we("$900,000 saved, spending $36,000 a year",["Withdrawal rate: 36,000 ÷ 900,000 = 0.04 = <b>4%</b>","500 simulated futures, 40 ran out: success = 460 ÷ 500 = <b>92%</b>"])},
  {t:"read",html:"<p>Try spending more, or lowering the return:</p>",widget:"mcret"},
  {fig:{k:"bars",items:[["Bad year first",52000,"fbad"],["Good year first",60000,"fgood"]],u:"$",lw:110},t:"read",html:"<p>Why do some paths fail even with a good average? <b>Sequence of returns risk</b>: when you're withdrawing, the <b>order</b> of the returns matters.</p>"
    +we("$100,000, withdraw $20,000 at the end of each year, one −20% year and one +20% year",["Bad first: 100,000 × 0.8 − 20,000 = 60,000 → × 1.2 − 20,000 = <b>$52,000</b>","Good first: 100,000 × 1.2 − 20,000 = 100,000 → × 0.8 − 20,000 = <b>$60,000</b>","Same returns, $8,000 apart"]),
    code:"let bad = 100000;\nbad = bad * 0.8 - 20000;   // 60000\nbad = bad * 1.2 - 20000;   // 52000"},
  {t:"num",q:"Without any withdrawals, what's $100,000 worth after −20% and then +20%?",a:96000,pre:"$",hints:[[100000,"−20% then +20% doesn't cancel: 0.8 × 1.2 = 0.96."]],why:"100,000 × 0.8 = 80,000<br>80,000 × 1.2 = $96,000, and the same in either order<br>Only withdrawals make the order matter: early losses force you to sell more at low prices"},
  {t:"choice",q:"A plan shows a 90% success rate. What does that mean?",opts:["In about 1 in 10 simulated futures, the money ran out","You'll end with 90% of your savings","You're guaranteed to be fine"],a:0,fb:{1:"It counts futures where the money lasted, not how much is left.",2:"1 in 10 simulated futures failed. And the model itself can be wrong."},why:"Success rate = paths that lasted ÷ all paths<br>90% lasted, so about 1 in 10 ran out<br>Real people also adapt: spending a little less after a bad year raises the success rate a lot"},
  {t:"read",html:"<p>Using simulations well:</p><p>• Look at the <b>spread</b>, not one number: the median and the bad 1 in 10.<br>• Run enough paths that the error is small (lesson 3).<br>• Question the inputs. Returns that are too high, or volatility that's too low, give false comfort: <b>garbage in, garbage out</b>.<br>• Real markets have more extreme years than a bell curve predicts.</p>"},
  {t:"gen",n:3}
]}

]},

{id:"bigo",title:"Big-O and growth rates",blurb:"Count the steps your code takes, read Big-O, and predict how run time grows with the data.",lessons:[

{id:"bigo-1",title:"Counting steps",skill:"bigo-count",steps:[
  {t:"read",html:"<p>Code that's instant on 100 rows can crawl on a million. This unit uses series (Unit 5), logs (Unit 4) and exponential growth (Unit 2) to answer:</p><p><b>How many steps does this code take? Which version scales better? If the data grows 10×, how much slower does it get?</b></p>"},
  {t:"read",html:"<p>Seconds depend on the machine, so programmers count <b>steps</b>: how many times the work runs as the input size <b>n</b> grows.</p><p>One loop over n prices runs its body <b>n</b> times. Count the values i takes.</p>"
    +we("How many times does each loop body run?",["i from 0 while i &lt; 200, step 1: i = 0, 1, …, 199 → <b>200</b> times","i from 0 while i &lt; 200, i += 2: i = 0, 2, …, 198 → <b>100</b> times (every other one)"]),
    src:"for (let i = 0; i < n; i++) {\n  total += prices[i];\n}"},
  {t:"read",html:"<p>Put a loop inside a loop and the inner body runs fully for <b>each</b> outer pass: <b>multiply</b>. With n = 5 that's 5 × 5 = 25. Loops one <b>after</b> another just <b>add</b>.</p>"
    +we("Outer loop 3 times, inner loop 4 times; then a separate loop of 10",["Nested: 3 × 4 = 12 runs","Then the separate loop: + 10","Total: 12 + 10 = <b>22</b>"]),
    src:"for (let i = 0; i < n; i++) {\n  for (let j = 0; j < n; j++) {\n    compare(i, j);\n  }\n}",fig:{k:"grid",total:25,cols:5,n:25,cap:"5 × 5 = 25 runs of compare"}},
  {t:"num",q:"Same nested loops with n = 8. How many times does compare run?",a:64,hints:[[16,"Nested loops multiply: 8 × 8."],[8,"The inner loop runs 8 times for each of the 8 outer passes."]],why:"Nested loops multiply<br>8 × 8 = 64"},
  {t:"read",html:"<p>Comparing every <b>pair</b> once (j only goes up to i) is about half that: 0 + 1 + 2 + … + (n − 1) = <span class='f'>n(n − 1) ÷ 2</span> (Unit 5).</p>"
    +we("n = 7",["0 + 1 + 2 + 3 + 4 + 5 + 6 = 21","Formula: 7 × 6 ÷ 2 = <b>21</b> ✓"]),
    src:"for (let i = 0; i < n; i++) {\n  for (let j = 0; j < i; j++) {\n    compare(i, j);\n  }\n}",fig:{k:"grid",total:25,cols:5,on:[5,10,11,15,16,17,20,21,22,23],cap:"n = 5: 10 of the 25 cells, below the diagonal"}},
  {t:"num",q:"With n = 10, how many pairs does that loop compare?",a:45,hints:[[100,"j only goes up to i, so it's about half of 10 × 10."],[50,"Close: 10 × 9 ÷ 2."],[55,"i only reaches 9: 0 + 1 + … + 9."]],why:"n(n − 1) ÷ 2<br>10 × 9 ÷ 2 = 45"},
  {fig:{k:"tiles",items:["1","2","4","8","…"],ops:["× 2","× 2","× 2","× 2"]},t:"read",html:"<p>A loop where i <b>doubles</b> each time runs very few times: count the doublings.</p>"
    +we("for (i = 1; i &lt; 128; i *= 2)",["i = 1, 2, 4, 8, 16, 32, 64","128 itself is not below 128, so it stops","<b>7</b> times, because 2<sup>7</sup> = 128"])},
  {t:"gen",n:3}
]},

{id:"bigo-2",title:"Big-O: keep the biggest term",skill:"bigo-rules",steps:[
  {fig:{k:"bars",items:[["4n²",4000000],["10n",10000],["7",7]],u:""},t:"read",html:"<p><b>Big-O</b> describes the <b>shape</b> of the growth, not the exact count. Two rules:</p><p>1. Keep only the fastest-growing term.<br>2. Drop constant multipliers.</p>"
    +we("4n² + 10n + 7 steps",["Fastest-growing term: 4n²","Drop the constant 4: <b>O(n²)</b>","Why: at n = 1,000, 4n² is 4,000,000 while 10n is just 10,000"])},
  {t:"choice",q:"An algorithm takes 2n + 100 steps. What's its Big-O?",opts:["O(n)","O(1)","O(n²)"],a:0,fb:{1:"The 2n part keeps growing with n, so it isn't constant.",2:"There's no n × n term."},why:"Fastest-growing term: 2n<br>Drop the 100 and the multiplier 2: O(n)<br>Double n and the time roughly doubles"},
  {t:"read",html:"<p>To get an exact count, plug in n and do the arithmetic.</p>"
    +we("2n² + 30n steps at n = 100",["n² = 100 × 100 = 10,000, so 2n² = 20,000","30n = 3,000","Total: 20,000 + 3,000 = <b>23,000</b>, and the n² part is 87% of it"])},
  {t:"read",html:"<p>Combining pieces:</p><p>• Steps one <b>after</b> another <b>add</b>: O(n) + O(n²) = O(n²).<br>• Steps <b>inside</b> a loop <b>multiply</b>: n passes × O(log n) each = O(n log n).</p><p>Watch for hidden loops. <code>indexOf</code>, <code>includes</code> and <code>find</code> on an array scan it: they're O(n) each. A <code>Set</code> or <code>Map</code> lookup is O(1).</p>"},
  {t:"choice",q:"What's the Big-O of this, for n ids and a list of n items?",src:"for (const id of ids) {\n  if (list.includes(id)) found++;\n}",opts:["O(n²)","O(n)","O(log n)"],a:0,fb:{1:"includes scans the list each time: that's a hidden loop inside the loop.",2:"includes doesn't halve anything; it checks items one by one."},why:"The loop runs n times<br>Each includes scans up to n items<br>n × n = O(n²). Building a <code>new Set(list)</code> first makes each lookup O(1), so the whole thing is O(n)"},
  {t:"gen",n:3}
]},

{id:"bigo-3",title:"Halving: log n",skill:"bigo-log",steps:[
  {fig:{k:"chain",nodes:["1,024","512","256","…","1"],ops:["÷ 2","÷ 2","…","÷ 2"]},t:"read",html:"<p><b>Binary search</b> finds a value in <b>sorted</b> data by checking the middle and throwing away the half it can't be in.</p><p>Each step halves what's left, so the number of steps is how many times you can halve n: <b>log₂ n</b> (Unit 4).</p>"
    +we("At most how many steps for 64 sorted items?",["64 → 32 → 16 → 8 → 4 → 2 → 1","That's 6 halvings, because 2<sup>6</sup> = 64","<b>6</b> steps, not 64"]),
    src:"let lo = 0, hi = a.length - 1;\nwhile (lo <= hi) {\n  const mid = (lo + hi) >> 1;\n  if (a[mid] === x) return mid;\n  if (a[mid] < x) lo = mid + 1;\n  else hi = mid - 1;\n}"},
  {t:"num",q:"At most how many steps to search 1,024 sorted prices? (2¹⁰ = 1,024)",a:10,hints:[[1024,"That's checking each one. Binary search halves each step."],[512,"That's after one halving. Count halvings down to 1."]],why:"1,024 → 512 → … → 1<br>2<sup>10</sup> = 1,024, so 10 halvings<br>log₂ 1,024 = 10"},
  {fig:{k:"bars",items:[["1,000",10],["1 million",20],["1 billion",30]],u:" steps",lw:80},t:"read",html:"<p>That's why O(log n) is so good: <b>doubling</b> the data adds just <b>one</b> step.</p><p>Since 2¹⁰ ≈ 1,000: a thousand items take about 10 steps, a million about 20, a billion about 30.</p>"
    +we("A search takes 12 steps. How many for 16 times as many items?",["16 = 2<sup>4</sup>: that's 4 doublings","Each doubling adds 1 step","12 + 4 = <b>16</b> steps"])},
  {t:"num",q:"A search over 1 million items takes 20 steps at most. How many for 4 million?",a:22,hints:[[80,"4× the data is 2 doublings, and each adds one step."],[24,"4 = 2², so it's 2 doublings, not 4."]],why:"4 = 2<sup>2</sup>: 2 doublings<br>Each adds one step<br>20 + 2 = 22 steps"},
  {t:"gen",n:3}
]},

{id:"bigo-4",title:"The growth ladder",skill:"bigo-ladder",steps:[
  {fig:{k:"table",title:"Steps when n = 1,000",rows:[["O(1)",1],["O(log n)",10],["O(n)",1000],["O(n log n)",10000],["O(n²)",1000000],["O(2ⁿ)","a 302-digit number","neg"]],u:""},t:"read",html:"<p>The common growth rates, fastest code first:</p><p><span class='f'>O(1) &lt; O(log n) &lt; O(n) &lt; O(n log n) &lt; O(n²) &lt; O(2ⁿ)</span></p><p>• O(1): read one array item.<br>• O(n log n): a good sort.<br>• O(2ⁿ): try every combination.</p>"},
  {t:"read",html:"<p>To compare, plug n into each one.</p>"
    +we("n = 32 (log₂ 32 = 5)",["O(log n): 5 steps","O(n): 32","O(n log n): 32 × 5 = 160","O(n²): 32 × 32 = <b>1,024</b>"])},
  {t:"read",html:"<p>Turn steps into time: a computer does roughly <b>1 billion</b> simple steps a second, so seconds = steps ÷ 1,000,000,000.</p>"
    +we("O(n²) on n = 30,000",["Steps: 30,000 × 30,000 = 900,000,000","÷ 1 billion a second = <b>0.9 s</b>"])},
  {t:"num",q:"About how many seconds does an O(n²) algorithm take on 100,000 items, at 1 billion steps a second?",a:10,post:" s",hints:[[0.0001,"That's O(n). Square n first: 100,000² = 10 billion."],[100000,"That's the n. O(n²) is 10,000,000,000 steps."]],why:"Steps: 100,000 × 100,000 = 10,000,000,000<br>÷ 1,000,000,000 a second = 10 s<br>O(n log n) would take about 0.002 s"},
  {t:"read",html:"<p>Slide n up and see how long each takes:</p>",widget:"bigo"},
  {t:"choice",q:"For a large n, which is fastest?",opts:["O(n log n)","O(n²)","O(2ⁿ)"],a:0,fb:{1:"n² grows faster than n log n, so it's slower.",2:"2ⁿ is the slowest of all here."},why:"Ladder: O(n log n) &lt; O(n²) &lt; O(2ⁿ)<br>Lower on the ladder means fewer steps as n grows"},
  {t:"gen",n:3}
]},

{id:"bigo-5",title:"Predicting run time",skill:"bigo-time",steps:[
  {fig:{k:"bars",items:[["O(log n)",1.33],["O(n)",10],["O(n²)",100]],u:"×",lw:80,note:"How much longer it takes when the data grows 10× (n from 1,000 to 10,000)"},t:"read",html:"<p>Big-O tells you what happens when the data grows. If n gets <b>k</b> times bigger:</p><p>• O(n): k times the time.<br>• O(n²): k² times.<br>• O(log n): barely changes.<br>• O(2ⁿ): each extra item <b>doubles</b> it.</p>"
    +we("An O(n²) job takes 4 s on 1,000 rows. How long on 5,000?",["5 times the rows","O(n²): 5² = 25 times the time","4 × 25 = <b>100 s</b>"])},
  {t:"num",q:"An O(n²) report takes 3 seconds for 10,000 rows. About how long for 100,000 rows?",a:300,post:" s",hints:[[30,"That's O(n). 10× the rows → 10² = 100× the time."],[3,"It grows with n²."]],why:"10 times the rows<br>O(n²): 10² = 100 times the time<br>3 × 100 = 300 s, 5 minutes. That's how code that was fine in testing crawls in production"},
  {fig:{k:"bars",items:[["10 stocks",1024],["20 stocks",1048576],["30 stocks",1073741824]],u:"",lw:70,vw:100},t:"read",html:"<p>Exponential growth is what compounding is (Unit 2): each step multiplies. Money growing that way is great; an algorithm growing that way is a disaster.</p><p>Trying every portfolio of n stocks (each in or out) means <b>2ⁿ</b> portfolios.</p>"
    +we("How many portfolios from 6 stocks?",["Each stock is in or out: 2 choices","2 × 2 × 2 × 2 × 2 × 2 = 2<sup>6</sup> = <b>64</b> portfolios"])+we("Checking every portfolio of 30 stocks takes 4 s. How long for 32?",["2 more stocks: × 2<sup>2</sup> = × 4","4 × 4 = <b>16 s</b>"])},
  {t:"num",q:"How many portfolios for 40 stocks, roughly? Each 10 stocks multiplies by about 1,000. (Answer in trillions.)",a:1.1,post:" trillion",tol:0.15,hints:[[1100,"30 stocks is already about a billion. 10 more multiply that by about 1,000: a trillion."],[40,"It's 2⁴⁰: 2 multiplied by itself 40 times."]],why:"30 stocks: about 1 billion<br>10 more: × about 1,000 → about 1 trillion<br>Exactly 2<sup>40</sup> = 1,099,511,627,776 ≈ 1.1 trillion<br>At a billion a second that's 18 minutes; 50 stocks would take 13 days. So optimisers use smarter maths instead of checking everything"},
  {t:"read",html:"<p>The lesson for real code: when something is too slow, a better <b>growth rate</b> (O(n²) → O(n log n) by sorting, or → O(n) with a Set or Map) usually beats a faster computer or language, and the gap widens as n grows.</p>"},
  {t:"gen",n:3}
]}

]},

{id:"rr",title:"Risk, return and the Sharpe ratio",blurb:"Excess return, the Sharpe ratio, mixing with cash and leverage, drawdowns, and the traps in risk-adjusted numbers.",lessons:[

{id:"rr-1",title:"Return and excess return",skill:"rr-excess",steps:[
  {t:"read",html:"<p>A fund that made 12% sounds better than one that made 7%. But what if the first one could have lost you half your money? This unit puts return and risk together, using percentages (Unit 1), compounding (Unit 2), volatility (Unit 8) and square roots of time (Unit 20) to answer:</p><p><b>Did that return beat a safe GIC? Which fund pays more for the risk it takes? What do cash and borrowing do to risk? How deep can the losses get?</b></p>"},
  {t:"read",html:"<p><b>Total return</b> counts the price change <b>and</b> the income:</p><p><span class='f'>(end − start + dividends) ÷ start</span></p>"
    +we("Buy at $25, collect $1 in dividends, sell a year later at $27.25",["Price change: 27.25 − 25 = $2.25","Add the dividend: 2.25 + 1 = $3.25","Divide by what you paid: 3.25 ÷ 25 = <b>13%</b>"]),code:"const total =\n  (end - start + dividends) / start;"},
  {t:"num",q:"You buy a share at $50, collect $2 in dividends, and sell it a year later for $53. What's your total return?",a:10,post:"%",hints:[[6,"That's only the price change. Add the $2 dividend."],[4,"That's only the dividend. Add the $3 price gain."]],why:"(end − start + dividends) ÷ start<br>53 − 50 + 2 = $5<br>5 ÷ 50 = 10%"},
  {t:"read",html:"<p>But 8% isn't impressive if a GIC paid 7%. What matters is the <b>excess return</b>: what you earned above the <b>risk-free rate</b>, the return you could get with no risk at all.</p><p><span class='f'>excess = return − risk-free</span></p>"
    +we("A fund returned 13%; GICs paid 3.5%",["13% − 3.5% = <b>9.5%</b> excess","If it had returned only 2%: 2% − 3.5% = <b>−1.5%</b>. You took risk and did worse than a GIC"]),
    fig:{k:"split",parts:[["Risk-free rate",3,"fmuted"],["Excess return",5,"fc1"]],u:"%",nopct:true,total:"Fund's return"},code:"const excess = total - riskFree;"},
  {t:"num",q:"A share's total return was 10%. That year, GICs paid 3%. What was the excess return?",a:7,post:"%",hints:[[10,"Subtract the risk-free 3%."],[13,"Subtract the risk-free rate, don't add it."]],why:"return − risk-free<br>10% − 3% = 7%: the reward for taking the risk"},
  {t:"read",html:"<p>Over many years that extra return compounds. Work out each amount separately (Unit 2), then subtract.</p>"
    +we("$5,000 for 15 years: stocks expected at 6%, GICs at 2%",["Stocks: 5,000 × 1.06<sup>15</sup> ≈ $11,983","GICs: 5,000 × 1.02<sup>15</sup> ≈ $6,729","Difference ≈ <b>$5,253</b>, not 5,000 × 4% × 15 = $3,000"])},
  {t:"choice",q:"Why do stocks have a higher expected return than GICs?",opts:["Investors demand extra return for bearing the risk of losses","Stocks are guaranteed to beat GICs","Companies are more generous than banks"],a:0,fb:{1:"Over months or even years, stocks often lose to GICs. The premium is an expectation.",2:"Prices adjust until the expected return pays for the risk."},why:"Investors won't take risk for nothing<br>So prices settle where stocks are expected to earn more<br>That extra expected return is the <b>risk premium</b>: no risk, no premium"},
  {t:"gen",n:3}
]},

{id:"rr-2",title:"The Sharpe ratio",skill:"rr-sharpe",steps:[
  {t:"read",html:"<p>Fund B earned more than fund A, but it also swung twice as much. Which is better? The <b>Sharpe ratio</b> measures excess return per unit of risk (volatility):</p><p><span class='f'>Sharpe = (return − risk-free) ÷ volatility</span></p>",
    fig:{k:"rr",pts:[["GICs",0,3,"fmuted"],["A",10,8],["B",20,12,"fdot2"]],xmax:25,ymax:14},code:"const sharpe =\n  (ret - riskFree) / volatility;"},
  {t:"read",html:"<p>Two steps: subtract the risk-free rate, then divide by the volatility.</p>"
    +we("9% return, 14% volatility, risk-free 2%",["Excess: 9 − 2 = 7","Divide by volatility: 7 ÷ 14 = <b>0.5</b>","0.5 points of excess return per point of risk"])},
  {t:"num",q:"Fund B: 12% return, 20% volatility, risk-free 3%. What's its Sharpe ratio?",a:0.45,tol:0.01,hints:[[0.6,"Subtract the risk-free 3% first."],[0.5,"Check: (12 − 3) ÷ 20."]],why:"(return − risk-free) ÷ volatility<br>12 − 3 = 9<br>9 ÷ 20 = 0.45<br>Fund A (8% return, 10% volatility) gets (8 − 3) ÷ 10 = 0.5, a bit more reward per unit of risk"},
  {t:"read",html:"<p>Rough guide for yearly Sharpe ratios:</p><p>• Below 0: worse than a GIC.<br>• Around 0.3 to 0.5: about what a broad stock index has delivered over long periods.<br>• Above 1 for many years: rare. Be curious, and a bit suspicious.</p><p>To compare two funds, work out both ratios.</p>"
    +we("Risk-free 2%. X: 6% return, 5% volatility. Y: 12% return, 16% volatility",["X: (6 − 2) ÷ 5 = 0.8","Y: (12 − 2) ÷ 16 = 0.625","<b>X</b> pays more per unit of risk, though Y returns more"])},
  {t:"choice",q:"Risk-free 3%. Fund C: 7% return, 8% volatility. Fund D: 11% return, 20% volatility. Better risk-adjusted?",opts:["Fund C","Fund D","They're equal"],a:0,fb:{1:"D's Sharpe is (11 − 3) ÷ 20 = 0.4. C's is (7 − 3) ÷ 8 = 0.5.",2:"C is 0.5 and D is 0.4."},why:"C: (7 − 3) ÷ 8 = 0.5<br>D: (11 − 3) ÷ 20 = 0.4<br>D pays more, but not enough for its extra risk"},
  {t:"read",html:"<p>Run the formula backwards to get the return you should expect: <span class='f'>return = risk-free + Sharpe × volatility</span></p>"
    +we("Sharpe 0.4, volatility 12.5%, risk-free 2.5%",["Excess: 0.4 × 12.5% = 5%","Add the risk-free rate: 2.5% + 5% = <b>7.5%</b>"])},
  {t:"gen",n:3}
]},

{id:"rr-3",title:"Mixing with cash and leverage",skill:"rr-mix",steps:[
  {t:"read",html:"<p>Mix a stock fund with GICs and you get a weighted average return. GICs don't swing, so only the stock part adds volatility:</p><p><span class='f'>return = w × stocks + (1 − w) × GICs</span><br><span class='f'>volatility = w × stock volatility</span></p>"
    +we("30% in a fund expected at 9% (18% volatility), 70% in GICs at 2.5%",["Return: 0.3 × 9 + 0.7 × 2.5 = 2.7 + 1.75 = <b>4.45%</b>","Volatility: 0.3 × 18% = <b>5.4%</b>"])},
  {t:"num",q:"50% in a stock fund expected to earn 8%, 50% in GICs at 3%. Expected return of the mix?",a:5.5,post:"%",hints:[[8,"Only half is in stocks."],[4,"Add the GIC half: 0.5 × 3%."]],why:"w × stocks + (1 − w) × GICs<br>0.5 × 8 + 0.5 × 3 = 4 + 1.5 = 5.5%<br>The volatility halves too: 16% → 8%"},
  {t:"read",html:"<p>Every mix sits on a straight line from GICs through the fund. Past 100% (borrowing to invest) the line keeps going.</p><p>The <b>slope</b> of that line is the Sharpe ratio, so cash and leverage don't change it. They only pick your spot on the line. Slide it:</p>",widget:"rrmix"},
  {t:"read",html:"<p>With leverage, you pay the borrowing rate on the extra, so scale the <b>excess</b> return:</p><p><span class='f'>return = risk-free + L × (stocks − risk-free)</span><br><span class='f'>volatility = L × stock volatility</span></p>"
    +we("Borrow at 2.5% to hold 150% in a fund expected at 7% with 14% volatility",["Excess: 7 − 2.5 = 4.5","Return: 2.5 + 1.5 × 4.5 = <b>9.25%</b>","Volatility: 1.5 × 14% = <b>21%</b>"])},
  {t:"choice",q:"You borrow to hold 200% in a stock fund. What happens to the Sharpe ratio?",opts:["It stays the same","It doubles","It halves"],a:0,fb:{1:"Excess return doubles, but so does volatility.",2:"Both the top and bottom double, so the ratio doesn't move."},why:"Excess return doubles<br>Volatility doubles too<br>2 ÷ 2 = 1: same Sharpe, much wilder ride. In a bad year you lose twice as much"},
  {t:"read",html:"<p>Mixing two <b>risky</b> funds is different. If they don't move together, their swings partly cancel (Unit 8):</p><p><span class='f'>σ = √((w₁σ₁)² + (w₂σ₂)²)</span>  when uncorrelated</p>"
    +we("50/50 of two uncorrelated funds, each with 20% volatility",["Each part: 0.5 × 20 = 10","√(10² + 10²) = √200 ≈ <b>14.1%</b>, not 20%","Same return, less risk: a higher Sharpe ratio. That's why diversifying is the closest thing to a free lunch"]),
    code:"// two uncorrelated funds\nconst vol = Math.sqrt(\n  (w1 * s1) ** 2 + (w2 * s2) ** 2\n);"},
  {t:"gen",n:3}
]},

{id:"rr-4",title:"Drawdowns and recovery",skill:"rr-dd",steps:[
  {t:"read",html:"<p>Volatility treats ups and downs the same. Investors don't. The <b>drawdown</b> (Unit 6) is the % drop from a high point, and losses are harder to undo than they look:</p><p><span class='f'>gain needed = loss ÷ (1 − loss)</span></p>",
    fig:{k:"bars",items:[["Lose 15%",17.65],["Lose 30%",42.86],["Lose 55%",122.22],["Lose 80%",400,"fbad"]],u:"%",lw:80,note:"Gain needed to get back to even"}},
  {t:"read",html:"<p>The gain is measured from the <b>lower</b> amount, so it has to be bigger than the loss.</p>"
    +we("A portfolio falls 30%",["$100 → $70","To get back, it needs +$30 on $70","30 ÷ 70 = <b>42.86%</b>"])},
  {t:"num",q:"A portfolio falls 40%. What gain does it need to get back to even?",a:66.67,post:"%",tol:0.05,hints:[[40,"The gain starts from the lower amount, 60, so it has to be bigger."]],why:"$100 → $60<br>It needs +$40 on $60<br>40 ÷ 60 = 66.67%"},
  {t:"read",html:"<p>The <b>maximum drawdown</b> is the worst drop from a high point to a <b>later</b> low over the whole history. Track the highest value so far and the % drop from it.</p>"
    +we("Values: $100, $90, $115, $92, $120",["$100 → $90: 10 ÷ 100 = 10%","New high $115 → $92: 23 ÷ 115 = 20%","Worst: <b>20%</b>"]),
    code:"let peak = values[0], maxDD = 0;\nfor (const v of values) {\n  peak = Math.max(peak, v);\n  const dd = (peak - v) / peak;\n  maxDD = Math.max(maxDD, dd);\n}"},
  {t:"num",q:"A fund's yearly values were $100, $120, $90, $110, $130, $104. What's the maximum drawdown?",fig:{k:"line",s:[[100,120,90,110,130,104]],u:"$",dp:0,lo:0,hi:150,x:["Year 0","Year 5"],marks:[[0,1,"$120"],[0,2,"$90"],[0,4,"$130"],[0,5,"$104"]]},a:25,post:"%",hints:[[30.77,"The low must come <b>after</b> the high: $130 came after the $90."],[20,"That's the drop from $130 to $104. Check $120 → $90 too."],[10,"Measure from the high before the low, $120, not the start."]],why:"$120 → $90: 30 ÷ 120 = 25%<br>$130 → $104: 26 ÷ 130 = 20%<br>The worst is 25%"},
  {t:"gen",n:3}
]},

{id:"rr-5",title:"Using the Sharpe ratio well",skill:"rr-use",steps:[
  {t:"read",html:"<p>Check the <b>period</b>. Returns add up over time, but volatility grows with the <b>square root</b> of time (like simulation error in Unit 20):</p><p><span class='f'>yearly volatility ≈ monthly × √12</span><br><span class='f'>yearly Sharpe ≈ monthly × √12</span></p><p>√12 ≈ 3.46.</p>"
    +we("Monthly volatility 2.5%, monthly Sharpe 0.3",["Yearly volatility: 2.5% × 3.46 ≈ <b>8.66%</b>, not 2.5 × 12 = 30%","Yearly Sharpe: 0.3 × 3.46 ≈ <b>1.04</b>","Why the Sharpe also uses √12: return grows × 12, volatility × √12, and 12 ÷ √12 = √12"]),code:"const yearlyVol = monthlyVol * Math.sqrt(12);\nconst yearlySharpe = monthlySharpe * Math.sqrt(12);"},
  {t:"num",q:"Monthly returns have 4% volatility. Roughly what's the yearly volatility?",a:13.86,post:"%",tol:0.1,hints:[[48,"Volatility grows with √12, not 12."]],why:"yearly ≈ monthly × √12<br>4% × 3.46 ≈ 13.9%"},
  {t:"read",html:"<p>Three traps:</p><p>• <b>Short records</b>: a Sharpe ratio over Y years has a standard error of about 1 ÷ √Y. Over 3 years that's ±0.58, enough to make luck look like skill.<br>• <b>Hidden risk</b>: strategies that collect small gains and risk rare crashes look smooth, so their Sharpe looks great until the crash.<br>• <b>Fat tails</b>: real markets have more extreme days than volatility suggests (Unit 8).</p>"
    +we("Standard error of a 36-year Sharpe ratio",["√36 = 6","1 ÷ 6 ≈ <b>0.17</b>","Even 36 years leaves a ±0.17 blur"])},
  {t:"choice",q:"A strategy earns a steady 1% every month for three years, then loses 40% in a crash. Before the crash, its Sharpe ratio looked:",opts:["Excellent","Terrible","About average"],a:0,fb:{1:"Smooth months mean tiny measured volatility, so the ratio looked superb.",2:"With almost no swings, the ratio looked far above average."},why:"Steady months mean tiny measured volatility<br>A small number on the bottom makes the ratio huge<br>Volatility only sees swings that already happened. Ask what could go wrong, and check drawdowns, not just the Sharpe"},
  {t:"read",html:"<p>If you can borrow at the risk-free rate, the fund with the higher Sharpe wins: lever it up to the other fund's risk and it earns more.</p>"
    +we("Risk-free 3%. A: 9% return, 10% volatility (Sharpe 0.6). B: 11% return, 20% volatility (Sharpe 0.4)",["Lever A 2× to reach B's 20% volatility","Return: 3 + 2 × (9 − 3) = <b>15%</b>","15% beats B's 11% at the same risk"])},
  {t:"gen",n:3}
]}

]},

{id:"debt",title:"Budgeting and debt payoff",blurb:"Budget shares, emergency funds, how long a debt takes to clear, avalanche vs. snowball, and paying down vs. investing.",lessons:[

{id:"debt-1",title:"Where the money goes",skill:"debt-budget",steps:[
  {t:"read",html:"<p>Investing math only helps once money is left over each month. This unit uses percentages (Unit 1), monthly interest (Unit 2) and logs (Unit 4) on your own budget and debts to answer:</p><p><b>How much should go where? How big a cushion do I need? How long until this debt is gone, and what will it cost? Which debt first? Pay it down or invest?</b></p>"},
  {t:"read",html:"<p>A budget is just percentages of your <b>take-home pay</b> (after tax). A common starting split is <b>50/30/20</b>:</p><p>• 50% <b>needs</b>: rent, groceries, bills, minimum payments.<br>• 30% <b>wants</b>.<br>• 20% <b>savings</b> and extra debt payments.</p>"
    +we("Take-home $3,800 a month",["Needs: 50% × 3,800 = $1,900","Wants: 30% × 3,800 = $1,140","Savings and debt: 20% × 3,800 = <b>$760</b>"]),
    fig:{k:"split",parts:[["Needs",50,"fc1"],["Wants",30,"fc2"],["Savings and debt",20,"fgood"]],u:"%"}},
  {t:"num",q:"You take home $4,500 a month. Under 50/30/20, how much goes to savings and extra debt payments?",a:900,pre:"$",hints:[[2250,"That's the 50% for needs. Savings is 20%."],[1350,"That's the 30% for wants."]],why:"Savings and debt get 20%<br>0.2 × $4,500 = $900"},
  {t:"read",html:"<p>The number that matters most is your <b>savings rate</b>: <span class='f'>saved ÷ take-home</span>. It decides how fast you clear debt and build wealth.</p>"
    +we("Take-home $4,500; you save $360 a month",["360 ÷ 4,500 = 0.08","× 100 = <b>8%</b>"]),code:"const savingsRate = saved / takeHome;"},
  {t:"num",q:"Take-home $5,000. You save $750 a month. What's your savings rate?",a:15,post:"%",hints:[[6.67,"Flip it: $750 ÷ $5,000."],[0.15,"× 100 for a percent."]],why:"saved ÷ take-home<br>750 ÷ 5,000 = 0.15<br>× 100 = 15%"},
  {t:"read",html:"<p>Small regular spending adds up. Multiply by <b>365</b> for a daily cost or <b>52</b> for a weekly one. That's fine if you value it, but worth knowing.</p>"
    +we("$6 a day, and $8 a week",["$6 × 365 = <b>$2,190</b> a year","$8 × 52 = <b>$416</b> a year"])
    +we("Take-home $4,500. Needs $2,600, wants $1,100. What % is left?",["Left: 4,500 − 2,600 − 1,100 = $800","800 ÷ 4,500 = <b>17.78%</b>"]),code:"const yearly = perDay * 365;"},
  {t:"gen",n:3}
]},

{id:"debt-2",title:"Emergency and sinking funds",skill:"debt-buffer",steps:[
  {t:"read",html:"<p>An <b>emergency fund</b> stops surprises (a job loss, a repair) from going on a credit card. A common target: <b>3 to 6 months</b> of essential expenses, kept somewhere safe and easy to reach, like a high-interest savings account.</p>"
    +we("Essentials cost $2,700 a month",["3 months: 2,700 × 3 = <b>$8,100</b>","6 months: 2,700 × 6 = <b>$16,200</b>","Saving $450 a month, the 3-month fund takes 8,100 ÷ 450 = <b>18 months</b>"]),
    fig:{k:"bars",items:[["3 months",8100],["6 months",16200]],u:"$",lw:80,note:"With $2,700 a month of essential expenses"}},
  {t:"read",html:"<p>When the division isn't whole, <b>round up</b>: the fund isn't full until the last month.</p>"
    +we("$10,000 fund, saving $700 a month",["10,000 ÷ 700 = 14.29","14 months leaves it short, so <b>15 months</b>"])},
  {t:"num",q:"Essentials cost $2,800 a month. You're saving $400 a month toward a 3-month fund. How many months to build it?",a:21,hints:[[7,"First the target: $2,800 × 3 = $8,400. Then ÷ $400."],[8400,"That's the target. How many months at $400?"]],why:"Target: $2,800 × 3 = $8,400<br>Months: 8,400 ÷ 400 = 21"},
  {t:"read",html:"<p>A <b>sinking fund</b> is for costs you <b>know</b> are coming: insurance, gifts, car tires. Divide the cost by the months left and set that aside each month, so it's never a surprise.</p>"
    +we("$1,500 trip in 10 months",["1,500 ÷ 10 = <b>$150</b> a month"])},
  {t:"choice",q:"Which belongs in a sinking fund rather than the emergency fund?",opts:["Car insurance due every March","A sudden job loss","An unexpected furnace repair"],a:0,fb:{1:"That's what the emergency fund is for.",2:"Unexpected: that's the emergency fund's job."},why:"Insurance is known and scheduled: save for it monthly<br>The emergency fund is for the unexpected"},
  {t:"gen",n:3}
]},

{id:"debt-3",title:"How long to pay off a debt",skill:"debt-time",steps:[
  {t:"read",html:"<p>Each month, interest is added first: <span class='f'>balance × yearly rate ÷ 12</span>. Your payment covers that, and only the rest reduces the debt.</p>"
    +we("$7,000 at 15%, paying $150 a month",["Interest: 7,000 × 0.15 ÷ 12 = $87.50","Your $150 covers that first","Only 150 − 87.50 = <b>$62.50</b> reduces the balance"]),code:"let balance = 7000, months = 0;\nwhile (balance > 0) {\n  balance += balance * 0.15 / 12;\n  balance -= 150;\n  months++;\n}"},
  {t:"read",html:"<p>If the payment <b>doesn't beat</b> the monthly interest, the balance never falls.</p>"
    +we("$6,000 at 20%, paying $100 a month",["Interest: 6,000 × 0.20 ÷ 12 = $100","The payment only covers interest","The balance stays at $6,000 <b>forever</b>"])},
  {t:"choice",q:"You owe $10,000 at 24% and pay $200 a month. What happens?",opts:["It's never paid off: interest is $200 a month","It's paid off in 50 months","It's paid off in about 5 years"],a:0,fb:{1:"That ignores interest: 2% of $10,000 is added every month.",2:"Check month one: $200 interest, $200 paid. The balance doesn't move."},why:"Monthly interest: $10,000 × 24% ÷ 12 = $200<br>The payment only covers interest<br>Any payment must beat the monthly interest to make progress"},
  {t:"read",html:"<p>The payoff time has a formula, using logs (Unit 4), with r the <b>monthly</b> rate:</p><p><span class='f'>n = −ln(1 − rB ÷ P) ÷ ln(1 + r)</span></p>"
    +we("$4,000 at 15%, paying $200 a month",["r = 15% ÷ 12 = 0.0125","rB ÷ P = 0.0125 × 4,000 ÷ 200 = 0.25","−ln(1 − 0.25) = −ln 0.75 = 0.2877","ln 1.0125 = 0.01242","n = 0.2877 ÷ 0.01242 = 23.2 → <b>24 months</b>"])},
  {t:"read",html:"<p>Total interest is everything you pay minus what you borrowed: <span class='f'>n × P − B</span>.</p>"
    +we("That $4,000 debt took 23.2 months at $200",["Paid: 23.2 × 200 ≈ $4,632","Minus the $4,000 borrowed: about <b>$632</b> of interest"])},
  {t:"read",html:"<p>Slide the payment and watch the months and the interest fall fast:</p>",widget:"debtpay"},
  {t:"num",q:"$5,000 at 18%, paying $150 a month takes about 47 months and costs about $1,983 in interest. Paying $250 takes about 24 months. About how much interest then? (24 × $250 − $5,000)",a:1000,pre:"$",tol:15,hints:[[6000,"That's everything you pay. Subtract the $5,000 borrowed."]],why:"Paid: 24 × $250 = $6,000<br>Minus the $5,000 borrowed ≈ $1,000 (more precisely $989)<br>$100 more a month halves the interest"},
  {t:"gen",n:3}
]},

{id:"debt-4",title:"Avalanche vs. snowball",skill:"debt-order",steps:[
  {t:"read",html:"<p>Several debts? Pay every minimum, then send all the extra money to <b>one</b> debt. When it's gone, roll its payment into the next. Two ways to choose the order:</p><p>• <b>Avalanche</b>: highest interest rate first. Saves the most money.<br>• <b>Snowball</b>: smallest balance first. Quick wins keep you motivated.</p>"
    +we("Card $3,000 at 21%; store card $700 at 18%; car loan $8,000 at 6%",["Avalanche: highest rate → <b>card, 21%</b>","Snowball: smallest balance → <b>store card, $700</b>","Both leave the car loan, the cheapest debt, for last"])},
  {t:"choice",q:"Debts: card $4,000 at 22%; car loan $12,000 at 7%; line of credit $1,500 at 11%. With the avalanche method, which debt gets the extra money first?",fig:{k:"table",title:"Your debts",rows:[["Card, 22%","$4,000"],["Car loan, 7%","$12,000"],["Line of credit, 11%","$1,500"]]},opts:["Card, 22%","Line of credit, $1,500","Car loan, $12,000"],a:0,fb:{1:"That's the snowball pick: the smallest balance.",2:"It's the lowest rate, so it goes last."},why:"Avalanche: highest rate first<br>22% beats 11% and 7%<br>Every extra dollar on the card saves 22% a year"},
  {t:"read",html:"<p>Roughly how much does the rate matter? Over a year, <span class='f'>extra × 12 × (rate gap)</span>.</p>"
    +we("$150 a month extra to a 21% card instead of a 6% car loan",["A year's extra: 150 × 12 = $1,800","Rate gap: 21 − 6 = 15 points","1,800 × 15% ≈ <b>$270</b> a year saved"])},
  {t:"read",html:"<p>When a debt is paid off, its minimum <b>and</b> the extra roll onto the next one.</p>"
    +we("Minimums: A $50, B $200. You pay $150 extra on A",["A is paid off: its $50 + $150 extra are freed","B now gets 200 + 50 + 150 = <b>$400</b> a month"])},
  {t:"read",html:"<p>How much does the order cost? Try it:</p>",widget:"aval"},
  {t:"choice",q:"The snowball costs a bit more interest than the avalanche. When might it still be the better choice?",opts:["If you'd give up without quick wins","Never","When all the rates are the same, the snowball saves more"],a:0,fb:{1:"A plan you stick with beats a better plan you abandon.",2:"With equal rates, the two cost about the same."},why:"The avalanche wins on paper<br>Many people stay on track better with the snowball's early wins<br>Either is far better than paying only minimums"},
  {t:"gen",n:3}
]},

{id:"debt-5",title:"Pay down or invest?",skill:"debt-choice",steps:[
  {t:"read",html:"<p>Paying off a debt at R% is a <b>guaranteed, tax-free</b> R% return. Investing earns an <b>expected</b> return that's uncertain and often taxed.</p><p>• Above about 7–8% (cards, most consumer loans): pay it down first.<br>• Below about 3–4%: investing may make sense, especially in a TFSA or RRSP.<br>• In between: a judgment call. Splitting is fine.</p>",
    fig:{k:"bars",items:[["Credit card",21.99,"fbad"],["Car loan",7],["Mortgage",4.5],["Expected stocks",7,"fmuted"]],u:"%",lw:96,note:"Interest rates you pay vs. a rough stock return"}},
  {t:"read",html:"<p>To compare fairly, turn the debt's rate into the <b>pre-tax</b> return an investment would need (Unit 10):</p><p><span class='f'>needed = rate ÷ (1 − tax rate)</span></p>"
    +we("A 5% loan, 25% tax rate",["1 − 0.25 = 0.75","5% ÷ 0.75 = <b>6.67%</b>","Check: 6.67% taxed at 25% leaves 5%"])},
  {t:"num",q:"Paying off a 6% loan is a tax-free 6%. At a 30% tax rate, what pre-tax return would an investment need to match it?",a:8.57,post:"%",tol:0.02,hints:[[7.8,"Divide by (1 − 0.30), don't multiply by 1.30."],[6,"Tax takes 30% of the investment's return, so it needs more."]],why:"rate ÷ (1 − tax rate)<br>1 − 0.30 = 0.7<br>6% ÷ 0.7 = 8.57%"},
  {t:"read",html:"<p>A <b>consolidation loan</b> swaps high-rate debt for one lower-rate loan. In the first year it saves roughly <span class='f'>balance × (old rate − new rate) − fees</span>.</p><p>It only works if you don't run the cards back up. Close the gap that caused the debt (lessons 1 and 2) first.</p>"
    +we("$12,000 of card debt at 20% moved to a 10% loan with a 1% fee",["Interest saved: 12,000 × (20% − 10%) = $1,200","Fee: 1% × 12,000 = $120","Saved ≈ 1,200 − 120 = <b>$1,080</b>"])},
  {t:"choice",q:"You get a $3,000 bonus. You have a $2,500 card balance at 21% and a 4% mortgage. Which is usually best?",opts:["Pay off the card, then put the rest toward savings","Prepay the mortgage","Invest it all and keep the card balance"],a:0,fb:{1:"The card costs 21%, more than five times the mortgage.",2:"Few investments reliably beat a guaranteed 21%."},why:"Paying the card is a guaranteed 21% return<br>The mortgage is only 4%, and few investments reliably beat 21%<br>Kill the 21% debt first"},
  {t:"gen",n:3}
]}

]},

{id:"cc",title:"Credit cards",blurb:"How card interest works, the minimum-payment trap, fees, rewards, balance transfers and utilization.",lessons:[

{id:"cc-1",title:"How card interest works",skill:"cc-interest",steps:[
  {t:"read",html:"<p>A credit card is either a free 3-week loan or one of the most expensive debts you can have. Which one depends on a few rules. This unit uses daily rates, percentages and the payoff maths from Unit 23 to answer:</p><p><b>What does a balance really cost? Why does the minimum payment take forever? Are cash advances, fees and rewards worth it? When does a balance transfer help?</b></p>"},
  {t:"read",html:"<p>Card rates are quoted yearly (often around 20%) but charged <b>daily</b>. The daily rate is the yearly rate ÷ 365:</p>"
    +we("A card at 21.99% a year",["21.99% ÷ 365 = <b>0.0602%</b> a day"]),
    fig:{k:"chain",nodes:["19.99% a year","0.0548% a day"],ops:["÷ 365"]}},
  {t:"read",html:"<p>Then interest for the statement is:</p><p><span class='f'>average daily balance × rate ÷ 365 × days</span></p>"
    +we("$2,000 for 30 days at 19.99%",["Daily: 0.1999 ÷ 365 = 0.000548","× 2,000 = $1.095 a day","× 30 days ≈ <b>$32.86</b>"]),code:"const daily = 0.1999 / 365;\nconst interest =\n  avgDailyBalance * daily * days;"},
  {t:"num",q:"Average daily balance $1,500 for a 31-day statement at 19.99%. About how much interest?",a:25.47,pre:"$",tol:0.05,hints:[[299.85,"That's a full year. Use ÷ 365 × 31."],[24.99,"Close: cards use the daily rate, × 31 days."]],why:"balance × rate ÷ 365 × days<br>1,500 × 0.1999 = $299.85 a year<br>÷ 365 × 31 ≈ $25.47"},
  {t:"read",html:"<p>The best feature of a card: the <b>grace period</b>. Pay the <b>full statement balance</b> by the due date and new purchases cost <b>no interest at all</b>.</p><p>Pay anything less and you lose it: interest is charged on those purchases <b>from the day you made them</b>, and new purchases start costing interest right away too.</p>"},
  {t:"choice",q:"Your statement says $1,000, due on the 20th. You pay $950 on time. What happens?",opts:["You pay interest on the purchases from the day each was made","You pay interest only on the $50 left","No interest: you paid almost all of it"],a:0,fb:{1:"Partly paying loses the grace period, so the purchases themselves are charged interest from their dates.",2:"The grace period needs the full balance paid."},why:"The grace period needs the <b>full</b> statement balance paid<br>Miss it and the purchases are charged from their own dates<br>Missing by $50 costs far more than $50 × 20%"},
  {t:"gen",n:3}
]},

{id:"cc-2",title:"The minimum payment trap",skill:"cc-min",steps:[
  {t:"read",html:"<p>Minimum payments are usually a small % of the balance (say 3%), with a floor such as $10.</p>"
    +we("Minimum is 3% or $10, whichever is more",["Balance $4,800: 3% × 4,800 = <b>$144</b>","Balance $250: 3% × 250 = $7.50, below the floor, so <b>$10</b>"])},
  {t:"read",html:"<p>Interest comes out of the payment first. Only the rest reduces the debt.</p>"
    +we("$2,500 at 19.99%, minimum 2%",["Minimum: 2% × 2,500 = $50","Interest: 2,500 × 0.1999 ÷ 12 = $41.65","Debt paid down: 50 − 41.65 = <b>$8.35</b>"])},
  {t:"num",q:"Balance $2,000 at 19.99%. A 2% minimum is $40. This month's interest is about $33.32. How much of the $40 reduces the debt?",a:6.68,pre:"$",tol:0.02,hints:[[40,"Interest comes out first: subtract $33.32."]],why:"Interest comes out first<br>$40 − $33.32 = $6.68<br>Over 80% of the payment is interest"},
  {t:"read",html:"<p>As the balance shrinks, so does the minimum, so you never really get ahead. A <b>fixed</b> payment keeps the same amount going in while the interest shrinks.</p>"
    +we("$3,500 at 19.99%",["Minimum 3% only: about <b>18 years</b> and <b>$3,968</b> of interest","Fixed $100 a month: about <b>4½ years</b> and <b>$1,795</b>","Fixed $175 a month: about <b>2 years</b> and <b>$793</b>"]),
    fig:{k:"bars",items:[["Minimum only",3968,"fbad"],["Fixed $100",1795],["Fixed $175",793,"fgood"]],u:"$",lw:96,note:"Interest on $3,500 at 19.99%"}},
  {t:"read",html:"<p>To estimate the interest on a fixed payment: <span class='f'>months × payment − balance</span>. It's a slight overestimate, because the last payment is smaller.</p>"
    +we("$3,500 at $175 a month takes about 25 months",["Paid: 25 × 175 = $4,375","Minus the $3,500 borrowed ≈ <b>$875</b> (really $793)"])},
  {t:"read",html:"<p>Compare the minimum with a fixed payment:</p>",widget:"minpay"},
  {t:"choice",q:"What's the simplest way out of the minimum trap?",opts:["Pick a fixed dollar payment and keep paying it as the balance falls","Pay the minimum, but twice a year","Wait for the minimum to grow"],a:0,fb:{1:"Two minimums a year is far less than one fixed payment a month.",2:"The minimum shrinks as you pay; it won't grow unless you spend more."},why:"A fixed payment stays the same as the interest shrinks<br>So more of it hits the debt every month<br>And stop adding new purchases to the card"},
  {t:"gen",n:3}
]},

{id:"cc-3",title:"Cash advances and fees",skill:"cc-fees",steps:[
  {t:"read",html:"<p>Not all card charges are purchases:</p><p>• <b>Cash advances</b> (ATM cash, some transfers): a fee, a higher rate, and interest from day one, with <b>no grace period</b>.<br>• <b>Foreign transaction fees</b>: often about 2.5% on purchases in other currencies.<br>• <b>Annual fees</b>: only worth it if the perks pay you back more.</p>",
    fig:{k:"bars",items:[["Purchase",0,"fgood"],["Cash advance",6.33,"fbad"]],u:"$",lw:100,note:"Cost of $300 for 15 days. A purchase paid in full: nothing. A cash advance: $3.50 fee + 22.99% from day one."}},
  {t:"read",html:"<p>Cash advance cost = <span class='f'>fee + amount × rate ÷ 365 × days</span>.</p>"
    +we("$800 advance, fee 1% or $3.50 (whichever is more), 22.99%, repaid after 25 days",["Fee: 1% × 800 = $8, more than $3.50, so $8","Interest: 800 × 0.2299 ÷ 365 × 25 = $12.60","Total: 8 + 12.60 = <b>$20.60</b>"])},
  {t:"num",q:"A $500 cash advance costs a $3.50 fee plus 22.99% a year from day one. You repay it after 30 days. Total cost?",a:12.95,pre:"$",tol:0.05,hints:[[3.5,"Add 30 days of interest: 500 × 0.2299 ÷ 365 × 30."],[9.45,"Add the $3.50 fee."]],why:"Interest: 500 × 0.2299 ÷ 365 × 30 = $9.45<br>Plus the fee: 9.45 + 3.50 ≈ $12.95<br>For a one-month loan of $500, that's about 31% a year"},
  {t:"read",html:"<p>A foreign transaction fee is just a percentage of what you spend.</p>"
    +we("$750 spent abroad with a 2.5% fee",["2.5% × 750 = <b>$18.75</b>"])},
  {t:"read",html:"<p>An annual fee pays off only if you spend enough. If a fee card earns extra cash back over a free card:</p><p><span class='f'>break-even spend = annual fee ÷ extra rate</span></p>"
    +we("$90 fee, 2% back vs. a free 0.5% card",["Extra rate: 2% − 0.5% = 1.5%","90 ÷ 0.015 = <b>$6,000</b> a year","Spend less and the free card wins"])},
  {t:"gen",n:3}
]},

{id:"cc-4",title:"Rewards vs. interest",skill:"cc-rewards",steps:[
  {t:"read",html:"<p>Rewards look generous. Yearly cash back = <span class='f'>monthly spend × 12 × rate</span>.</p>"
    +we("1.25% back on $1,800 a month",["A year's spending: 1,800 × 12 = $21,600","× 1.25% = <b>$270</b> a year"])},
  {t:"read",html:"<p>But rewards are tiny next to card interest. A balance carried all year costs <span class='f'>balance × rate</span>.</p>"
    +we("Same $270 of cash back, but you carry $2,500 at 20.99% all year",["Interest: 2,500 × 0.2099 = $524.75","Net: 270 − 524.75 = <b>−$254.75</b>, a loss"]),
    fig:{k:"wf",items:[["Cash back",270],["Interest",-524.75]],u:"$",total:"Net"}},
  {t:"num",q:"You earn 1% back on $1,500 a month and carry a $2,000 balance at 19.99% all year. Net result for the year? (Negative if a loss.)",a:-219.8,pre:"$",tol:1,hints:[[180,"That's only the cash back. Subtract $399.80 of interest."],[219.8,"It's a loss: type − first."]],why:"Cash back: 1,500 × 12 × 1% = $180<br>Interest: 2,000 × 0.1999 = $399.80<br>180 − 399.80 = −$219.80: the rewards don't come close"},
  {t:"choice",q:"Who gains most from a rewards card?",opts:["Someone who pays the full balance every month","Someone who pays the minimum","Someone who uses cash advances"],a:0,fb:{1:"Interest swamps the rewards.",2:"Cash advances earn no rewards and cost the most."},why:"Rewards are funded partly by interest and fees from people who carry balances<br>Pay in full and you get the rewards with none of the interest"},
  {t:"gen",n:3}
]},

{id:"cc-5",title:"Balance transfers and utilization",skill:"cc-transfer",steps:[
  {t:"read",html:"<p>A <b>balance transfer</b> moves card debt to a low promo rate (sometimes 0%) for a set time, usually for a fee of 1–3%.</p><p>Two catches: the rate jumps back up when the promo ends, and it only helps if you stop adding to the card.</p>"
    +we("$4,000 at 22.99% for 8 months, or transfer to 1.49% with a 3% fee",["Stay: 4,000 × 0.2299 × 8 ÷ 12 ≈ $613","Transfer: fee 3% × 4,000 = $120, plus 4,000 × 0.0149 × 8 ÷ 12 = $40, total ≈ $160","Saving ≈ 613 − 160 = <b>$453</b>"]),
    fig:{k:"bars",items:[["Stay at 22.99%",613,"fbad"],["Transfer",160,"fgood"]],u:"$",lw:96}},
  {t:"read",html:"<p>To clear it before the promo ends, divide by the months, and round <b>up</b>.</p>"
    +we("$4,200 at 0% for 9 months",["4,200 ÷ 9 = 466.67","Round up: <b>$467</b> a month"])},
  {t:"num",q:"A $6,000 transfer at 0% for 12 months. How much a month pays it off before the promo ends?",a:500,pre:"$",hints:[[6000,"Spread it over the 12 months."]],why:"balance ÷ months<br>$6,000 ÷ 12 = $500 a month<br>Set it up as an automatic payment"},
  {t:"read",html:"<p><b>Credit utilization</b> is <span class='f'>balance ÷ limit</span>. Lenders and credit scores look at it: keeping it low (a common guideline is under 30%) helps your score.</p>"
    +we("$1,050 balance on a $3,500 limit",["1,050 ÷ 3,500 = 0.3","= <b>30%</b>"]),
    fig:{k:"split",parts:[["Used",1050,"fc2"],["Available",2450,"fmuted"]],u:"$"}},
  {t:"choice",q:"You pay your card in full every month. Should you close your oldest card that has no annual fee?",opts:["Usually not: it lowers your total limit and can raise your utilization","Yes: fewer cards always means a better score","It makes no difference"],a:0,fb:{1:"Closing it shrinks your available credit, so the same spending is a bigger % of your limit.",2:"Your total limit, and so your utilization, changes."},why:"Closing it shrinks your total limit<br>The same balance becomes a bigger % of it<br>Keep free cards you don't misuse; close cards with fees you don't earn back"},
  {t:"gen",n:3}
]}

]},

{id:"rb",title:"Rent vs. buy",blurb:"The costs you never get back, cash up front, the opportunity cost of a down payment, leverage, and comparing renting with buying over time.",lessons:[

{id:"rb-1",title:"The costs you never get back",skill:"rb-unrec",steps:[
  {t:"read",html:"<p>\"Rent is throwing money away\" is half true: owning throws some away too. A home is the biggest purchase most people make, so this unit brings together percentages (Unit 1), compounding (Unit 2), annuities (Unit 5) and leverage (Unit 12) to answer:</p><p><b>What does owning really cost each year? How much cash do I need up front? What does my down payment give up? How does leverage help and hurt? Which wins over the years I'd stay?</b></p>"},
  {t:"read",html:"<p>Rent is gone every month. But owning has costs you never get back too:</p><p>• <b>Property tax</b>: about 1% of the home's value a year.<br>• <b>Maintenance</b>: about 1% a year (roofs, furnaces, appliances).<br>• <b>Cost of capital</b>: mortgage interest plus what your down payment could have earned. Roughly 3%.</p><p>That's the <b>5% rule</b>: owning costs about 5% of the price a year in money you don't get back.</p>",
    fig:{k:"split",parts:[["Property tax",1,"fc2"],["Maintenance",1,"fbad"],["Cost of capital",3,"fc1"]],u:"%",nopct:true,total:"A year, of the home's value"}},
  {t:"read",html:"<p>Add up the percentages, then take that share of the price.</p>"
    +we("$850,000 home: tax 0.8%, maintenance 1%, cost of capital 3%",["Total: 0.8 + 1 + 3 = 4.8%","4.8% × 850,000 = <b>$40,800</b> a year"])
    +we("5% rule on a $550,000 home",["5% × 550,000 = $27,500 a year","÷ 12 = <b>$2,291.67</b> a month","If a similar home rents for $2,100, renting is cheaper in costs you don't get back"])},
  {t:"num",q:"By the 5% rule, what does owning a $700,000 home cost a month in unrecoverable costs?",a:2916.67,pre:"$",tol:1,hints:[[35000,"That's per year. ÷ 12."],[3500,"5% of $700,000 is $35,000 a year, so ÷ 12."]],why:"5% × $700,000 = $35,000 a year<br>÷ 12 ≈ $2,917 a month<br>If a similar home rents for less, renting is competitive"},
  {t:"choice",q:"Which part of a mortgage payment is <b>not</b> a cost you lose?",opts:["The principal","The interest","Neither: it's all lost"],a:0,fb:{1:"Interest goes to the lender for good, like rent.",2:"Principal reduces what you owe: it becomes your equity."},why:"Principal reduces what you owe: it becomes your equity, like forced saving<br>Interest is gone, like rent<br>So compare rent with the unrecoverable costs, not the whole mortgage payment"},
  {t:"gen",n:3}
]},

{id:"rb-2",title:"Cash up front",skill:"rb-upfront",steps:[
  {t:"read",html:"<p>Buying needs a lot of cash on day one:</p><p>• <b>Down payment</b>: in Canada at least 5% on the first $500,000 and 10% on the rest (higher minimums on very expensive homes). The down payment becomes your <b>equity</b>.<br>• <b>Closing costs</b>: land transfer tax, legal fees, inspection: often 1.5% to 4%. These are gone for good.</p>"
    +we("$550,000 home, 20% down, closing costs 2.5%",["Down payment: 20% × 550,000 = $110,000","Closing: 2.5% × 550,000 = $13,750","Cash needed: 110,000 + 13,750 = <b>$123,750</b>"]),
    fig:{k:"split",parts:[["Down payment (20%)",110000,"fc1"],["Closing costs (2.5%)",13750,"fbad"]],u:"$",nopct:true,total:"Cash needed, $550,000 home"}},
  {t:"read",html:"<p>Under 20% down, you also pay for <b>mortgage default insurance</b>: a premium that's a % of the <b>mortgage</b> (the price minus the down payment), not of the price.</p><p class='muted'>Rules and premiums change: check CMHC and your province for current numbers.</p>"
    +we("$450,000 home, 5% down, premium 4%",["Down payment: 5% × 450,000 = $22,500","Mortgage: 450,000 − 22,500 = $427,500","Premium: 4% × 427,500 = <b>$17,100</b>, usually added to the mortgage"])},
  {t:"num",q:"A $500,000 home with 10% down. The insurance premium is 3.1% of the mortgage. How much is it?",a:13950,pre:"$",hints:[[15500,"The premium is on the mortgage, $450,000, not the price."],[1550,"3.1% of $450,000: 450,000 × 0.031."]],why:"Mortgage: $500,000 − 10% = $450,000<br>Premium: 3.1% × $450,000 = $13,950<br>Usually added to the mortgage, so you pay interest on it too"},
  {t:"gen",n:3}
]},

{id:"rb-3",title:"The down payment's hidden cost",skill:"rb-opp",steps:[
  {t:"read",html:"<p>Money in your home can't be invested elsewhere. That lost return is the <b>opportunity cost</b>: a real cost, even though no bill arrives. The home's price growth is your return on that money instead.</p>"
    +we("$90,000 down; it could have earned 5.5%",["5.5% × 90,000 = <b>$4,950</b> given up in the first year"]),
    fig:{k:"bars",items:[["Home at 3%",96733,"fc2"],["Invested at 6%",264856]],u:"$",lw:100,vw:90,note:"Growth on $120,000 over 20 years, before costs"}},
  {t:"read",html:"<p>Over many years, compound it (Unit 2): <span class='f'>amount × (1 + r)ⁿ</span>.</p>"
    +we("$80,000 invested at 5% for 8 years",["1.05<sup>8</sup> = 1.4775","80,000 × 1.4775 ≈ <b>$118,196</b>"])},
  {t:"num",q:"A renter invests $100,000 at 6% a year instead of putting it down on a home. What's it worth after 10 years?",a:179084.77,pre:"$",tol:50,hints:[[160000,"Compound it: × 1.06¹⁰."]],why:"amount × (1 + r)ⁿ<br>1.06<sup>10</sup> = 1.7908<br>$100,000 × 1.7908 ≈ $179,085"},
  {t:"read",html:"<p>Careful: that comparison isn't the whole story. The home grows on its <b>full price</b>, not just your down payment. That's leverage, next lesson.</p>"},
  {t:"gen",n:3}
]},

{id:"rb-4",title:"Leverage and equity",skill:"rb-lev",steps:[
  {t:"read",html:"<p>With a small down payment, you control a whole home with a fraction of its price. Price moves hit your equity many times over:</p><p><span class='f'>equity change ≈ price change ÷ down payment share</span></p>"
    +we("15% down, and the price rises 3%",["3% ÷ 15% = 0.2","Your equity rises <b>20%</b>. If the price falls 3%, it falls 20%"]),
    fig:{k:"bars",items:[["Price +3%",20,"fgood"],["Price −3%",-20,"fbad"]],u:"%",lw:90,note:"Change in your equity with 15% down"}},
  {t:"num",q:"You put 10% down. The price rises 4%. By what % does your equity grow? (Ignore costs.)",a:40,post:"%",hints:[[4,"Your equity is only 10% of the price: a 4% move is 10× as big for you."]],why:"price change ÷ down payment share<br>4% ÷ 10% = 40%<br>Leverage is why homes have made many owners rich, and why falling prices hurt so much"},
  {t:"read",html:"<p>Selling costs eat into it: agent and legal fees often run around 5%. Add buying costs and you may need several years of growth just to break even.</p><p><span class='f'>you keep = price − selling fees − mortgage left</span></p>"
    +we("Sell a $650,000 home: 5% fees, $420,000 left on the mortgage",["Fees: 5% × 650,000 = $32,500","650,000 − 32,500 − 420,000 = <b>$197,500</b>"]),
    fig:{k:"wf",items:[["Sale price",650000],["Fees, 5%",-32500],["Mortgage left",-420000]],u:"$",total:"You keep"}},
  {t:"gen",n:3}
]},

{id:"rb-5",title:"Comparing over time",skill:"rb-compare",steps:[
  {t:"read",html:"<p>A fair comparison runs both lives side by side:</p><p>• <b>Buyer</b>: pays the mortgage, tax and upkeep; owns the home's equity.<br>• <b>Renter</b>: invests the down payment and closing costs, plus each month's difference if renting is cheaper.</p>"
    +we("Owning: $2,600 mortgage payment, plus 2% a year tax and upkeep on a $540,000 home",["2% × 540,000 = $10,800 a year","÷ 12 = $900 a month","Cash cost: 2,600 + 900 = <b>$3,500</b> a month"])},
  {t:"read",html:"<p>If renting is cheaper, the renter invests the difference every month. That's a series of deposits (Unit 5):</p><p><span class='f'>FV = x × ((1 + i)ⁿ − 1) ÷ i</span>, with i the monthly rate</p>"
    +we("$400 a month at 6% for 10 years",["i = 6% ÷ 12 = 0.005; n = 120","1.005<sup>120</sup> = 1.8194","400 × 0.8194 ÷ 0.005 ≈ <b>$65,552</b>, from $48,000 of deposits"])},
  {t:"read",html:"<p>Then compare net worth after the years you'd stay. Try it:</p>",widget:"rentbuy"},
  {t:"read",html:"<p>What tips it:</p><p>• <b>How long you stay</b>: buying and selling costs need time to recover.<br>• <b>Price-to-rent ratio</b>: price ÷ a year's rent. High ratios (above about 20) favour renting.<br>• <b>Growth rates</b>: home prices vs. investments.<br>• <b>Discipline</b>: the renter has to actually invest the difference.</p><p>And some things aren't money: stability and control vs. flexibility.</p>"
    +we("$650,000 home; a similar one rents for $2,700",["A year's rent: 2,700 × 12 = $32,400","650,000 ÷ 32,400 ≈ <b>20.1</b>"])},
  {t:"num",q:"A $720,000 condo; a similar one rents for $2,400 a month. What's the price-to-rent ratio?",a:25,tol:0.05,hints:[[300,"Use a year's rent: $28,800."]],why:"A year's rent: $2,400 × 12 = $28,800<br>$720,000 ÷ $28,800 = 25<br>On the high side, so renting deserves a serious look"},
  {t:"gen",n:3}
]}

]},

{id:"ins",title:"Insurance",blurb:"How insurers price risk, deductibles, how much life insurance, disability cover, and what's worth insuring.",lessons:[

{id:"ins-1",title:"How insurers price risk",skill:"ins-pool",steps:[
  {t:"read",html:"<p>Insurance is a bet you expect to lose on average, and that's fine when the loss it covers would ruin you. This unit uses expected value (Unit 7), the law of large numbers (Unit 20) and present value (Unit 9) to answer:</p><p><b>How is a premium set? Which deductible should I pick? How much life insurance do I need? Can I cover a disability's waiting period? What should I insure, and what should I skip?</b></p>"},
  {t:"read",html:"<p>An insurer can't know <b>who</b> will have a loss, but across thousands of similar customers it knows roughly <b>how many</b>.</p><p><span class='f'>premium = expected loss × (1 + loading)</span></p><p>The <b>expected loss</b> is chance × loss. The <b>loading</b> covers staff, sales commissions, reinsurance and profit.</p>"
    +we("A 3% chance of a $40,000 loss, with a 15% loading",["Expected loss: 3% × 40,000 = $1,200","Add the loading: 1,200 × 1.15 = <b>$1,380</b> a year"]),
    fig:{k:"chain",nodes:["$40,000","$1,200","$1,380"],ops:["× 3%","+ 15%"]},code:"const premium =\n  chance * loss * (1 + loading);"},
  {t:"num",q:"A 2% chance of a $30,000 loss, with a 25% loading. What's the premium?",a:750,pre:"$",hints:[[600,"That's the expected loss. Add the 25% loading."],[7500,"Start from the expected loss: 2% of $30,000 = $600."]],why:"Expected loss: 2% × $30,000 = $600<br>Add the loading: 600 × 1.25 = $750"},
  {t:"read",html:"<p>For the whole pool, multiply by the number of customers: <span class='f'>customers × chance × loss</span>. One home's loss is a surprise; the pool's total is predictable.</p>"
    +we("2,000 homes, each with a 0.8% chance of a $60,000 loss",["Expected claims: 2,000 × 0.008 = 16 homes","16 × 60,000 = <b>$960,000</b> for the year"])},
  {t:"read",html:"<p>The <b>loss ratio</b> (claims ÷ premiums) tells you what comes back to customers on average. Big pooled risks like home insurance often pay back most of each premium dollar. Small add-ons like gadget cover and extended warranties often pay back far less.</p>"
    +we("$6 million of premiums, $4.5 million of claims",["4.5 ÷ 6 = 0.75 = <b>75%</b>","Customers get back 75 cents of each premium dollar on average"]),
    fig:{k:"bars",items:[["Home insurance",65],["Gadget cover",30,"fbad"]],u:"%",lw:110,note:"Illustrative: share of premiums paid back as claims"}},
  {t:"gen",n:3}
]},

{id:"ins-2",title:"Deductibles",skill:"ins-ded",steps:[
  {t:"read",html:"<p>The <b>deductible</b> is the part of each claim you pay yourself. A higher deductible means a lower premium, because you're taking the small losses back.</p>"
    +we("$1,000 deductible",["A $6,000 claim: you pay <b>$1,000</b>, the insurer pays $5,000","A $400 claim: it's under the deductible, so you pay all <b>$400</b>"]),
    fig:{k:"split",parts:[["You pay",1000,"fc2"],["Insurer pays",5000,"fc1"]],u:"$",nopct:true,total:"A $6,000 claim"}},
  {t:"read",html:"<p>Some cover (travel, dental) adds <b>coinsurance</b>: after the deductible you pay a % of the rest, up to an out-of-pocket maximum.</p>"
    +we("$250 deductible, then 15% of the rest, max $2,000. A $4,000 claim",["After the deductible: 4,000 − 250 = $3,750","Your share: 15% × 3,750 = $562.50","Total: 250 + 562.50 = <b>$812.50</b>, under the $2,000 cap"])},
  {t:"read",html:"<p>Which deductible should you choose? Compare the <b>expected</b> yearly cost:</p><p><span class='f'>premium + chance of a claim × deductible</span></p>"
    +we("A: $500 deductible, $1,450 a year. B: $2,500 deductible, $1,100 a year. A claim in 10% of years",["A: 1,450 + 0.1 × 500 = $1,500","B: 1,100 + 0.1 × 2,500 = $1,350","<b>B</b> is cheaper on average"])},
  {t:"read",html:"<p>Slide the chance of a claim and watch where they cross:</p>",widget:"deduct"},
  {t:"read",html:"<p>Another way to see it: how many claim-free years does the premium saving take to pay for one claim's extra deductible?</p>"
    +we("$1,000 → $3,000 deductible saves $300 a year",["Extra per claim: 3,000 − 1,000 = $2,000","2,000 ÷ 300 = <b>6.7 years</b>"])},
  {t:"num",q:"Raising your deductible from $500 to $2,500 saves $350 a year. How many claim-free years pay for one claim's extra $2,000?",a:5.71,tol:0.05,hints:[[0.18,"Flip it: $2,000 ÷ $350."]],why:"extra deductible ÷ yearly saving<br>$2,000 ÷ $350 ≈ 5.7 years<br>Most people claim less often than that, so with an emergency fund to cover it, the higher deductible usually wins"},
  {t:"gen",n:3}
]},

{id:"ins-3",title:"Life insurance: how much?",skill:"ins-life",steps:[
  {t:"read",html:"<p>Life insurance replaces your income for the people who depend on it. A simple <b>needs</b> estimate:</p><p><span class='f'>debts + future costs + income to replace − what you already have</span></p>"
    +we("Mortgage $350,000, education $60,000, income $500,000. Savings $80,000 and $50,000 of work cover",["Needs: 350,000 + 60,000 + 500,000 = $910,000","Already have: 80,000 + 50,000 = $130,000","Insurance needed: 910,000 − 130,000 = <b>$780,000</b>"]),
    fig:{k:"wf",items:[["Mortgage",350000],["Education",60000],["Income",500000],["Already have",-130000]],u:"$",total:"Needed"}},
  {t:"read",html:"<p>Income to replace is a lump sum that pays out yearly while it earns interest: the present value of an annuity (Unit 9).</p><p><span class='f'>PV = C × (1 − (1 + r)⁻ⁿ) ÷ r</span></p>"
    +we("$35,000 a year for 12 years, money earning 4%",["1.04<sup>−12</sup> = 0.6246","1 − 0.6246 = 0.3754","35,000 × 0.3754 ÷ 0.04 ≈ <b>$328,478</b>, not 35,000 × 12 = $420,000"])},
  {t:"num",q:"Your family would need $40,000 a year for 15 years. Money earns 3%. What lump sum covers that? (PV = C × (1 − 1.03⁻¹⁵) ÷ 0.03)",a:477517.4,pre:"$",tol:500,hints:[[600000,"That ignores the interest the lump sum earns while it's paid out."]],why:"1.03<sup>−15</sup> = 0.6419<br>1 − 0.6419 = 0.3581<br>$40,000 × 0.3581 ÷ 0.03 ≈ $477,517"},
  {t:"read",html:"<p>Two main kinds:</p><p>• <b>Term</b>: covers a set period (say 20 years) for a low premium. Pays only if you die in that time.<br>• <b>Permanent</b> (whole or universal life): covers your whole life and builds cash value, but costs many times more.</p><p>Most families' need is temporary: until the mortgage is paid and the kids are independent. That's what term is for.</p>"},
  {t:"choice",q:"Who most needs life insurance?",opts:["A parent whose income supports young kids","A single person with no dependants","A retiree whose pension covers their partner"],a:0,fb:{1:"Nobody relies on their income.",2:"The pension already replaces the income."},why:"Life insurance replaces income other people rely on<br>Young kids rely on the parent's income for years<br>Insure it for as long as they rely on it"},
  {t:"gen",n:3}
]},

{id:"ins-4",title:"Disability insurance",skill:"ins-dis",steps:[
  {t:"read",html:"<p>Your ability to earn may be your biggest asset: $70,000 a year for 30 years is over $2 million. For working-age adults, a long disability is generally more likely than death, yet it's often the risk people insure least.</p><p>Policies typically pay about <b>60–70%</b> of your income.</p>"
    +we("65% of a $78,000 salary",["78,000 × 0.65 = $50,700 a year","÷ 12 = <b>$4,225</b> a month"]),
    fig:{k:"chain",nodes:["$78,000 salary","$4,225 a month"],ops:["× 65% ÷ 12"]}},
  {t:"read",html:"<p>Benefits start after a <b>waiting period</b> (often 90 or 120 days). Your emergency fund bridges the wait: count it in months of 30 days.</p>"
    +we("180-day wait, $3,800 a month of expenses",["180 ÷ 30 = 6 months","6 × 3,800 = <b>$22,800</b> of savings"])},
  {t:"num",q:"A 120-day waiting period and $4,000 a month of expenses. How much savings covers the wait?",a:16000,pre:"$",hints:[[4000,"120 days is 4 months."]],why:"120 ÷ 30 = 4 months<br>4 × $4,000 = $16,000<br>A longer wait lowers the premium, if your savings can cover it"},
  {t:"read",html:"<p>Once benefits start, they usually don't cover everything. The gap is <span class='f'>expenses − benefit</span> each month.</p>"
    +we("Benefit $2,800 a month, expenses $3,900",["3,900 − 2,800 = <b>$1,100</b> a month to cut or cover from savings"])},
  {t:"read",html:"<p>Tax matters (Unit 10): in Canada, if <b>you</b> pay the premiums with after-tax money, the benefits are generally tax-free. If your <b>employer</b> pays them, as in many group plans, the benefits are usually taxable. A 60% taxable benefit can leave well under 60% of your take-home pay.</p>"},
  {t:"gen",n:3}
]},

{id:"ins-5",title:"What to insure, what to skip",skill:"ins-skip",steps:[
  {t:"read",html:"<p>The rule from Unit 7, made practical:</p><p>• <b>Insure</b> losses that would be ruinous: your home, liability lawsuits, your income, your family's needs if you die.<br>• <b>Self-insure</b> losses you can absorb: gadget repairs, small warranties, minor damage. Your emergency fund is your insurance.</p>",
    fig:{k:"table",title:"Insure or self-insure?",rows:[["Your home","Insure"],["Liability lawsuits","Insure"],["Your income","Insure"],["Gadgets and small repairs","Self-insure","sub"],["Extended warranties","Self-insure","sub"]]}},
  {t:"read",html:"<p>Small policies often pay back a small share of what they cost: <span class='f'>average claims ÷ premium</span>.</p>"
    +we("A $60 warranty pays back $18 per customer on average",["18 ÷ 60 = <b>30%</b>","The other 70% is the seller's costs and profit"])},
  {t:"read",html:"<p>Over a lifetime, skipping small policies adds up. Invest what you'd have paid each year (Unit 5):</p><p><span class='f'>FV = x × ((1 + r)ⁿ − 1) ÷ r</span></p>"
    +we("$250 a year at 5% for 15 years",["1.05<sup>15</sup> = 2.0789","250 × 1.0789 ÷ 0.05 ≈ <b>$5,395</b>, minus the occasional small loss you pay yourself"])},
  {t:"choice",q:"You rent an apartment. Which tenant insurance coverage matters most?",opts:["Liability, if someone is hurt or you damage the building","Coverage for your $300 bike","Coverage for lost keys"],a:0,fb:{1:"A $300 loss is one you could absorb.",2:"Small and affordable: self-insure it."},why:"A liability claim could be hundreds of thousands of dollars: ruinous<br>A bike or keys you could replace yourself<br>Liability is the risk tenant insurance really protects against"},
  {t:"gen",n:3}
]}

]},

{id:"fx",title:"Currency and exchange rates",blurb:"Reading rates, conversion costs, how currency moves change your returns, why rates move, and hedging.",lessons:[

{id:"fx-1",title:"Reading an exchange rate",skill:"fx-read",steps:[
  {t:"read",html:"<p>Every US stock, cross-border purchase and trip runs through an exchange rate, and a few % lost on each one adds up. This unit uses multiplying and dividing by a rate, percentage change (Unit 1) and compounding returns (Unit 2) to answer:</p><p><b>How do I convert correctly? What does my bank's rate really cost? How do currency moves change my investment returns? Why do rates move? Should I hedge?</b></p>"},
  {t:"read",html:"<p>An exchange rate is the price of one currency in another. <b>US$1 = C$1.37</b> means one US dollar costs 1.37 Canadian dollars (an example rate).</p><p>• US$ → C$: <b>multiply</b> by the rate.<br>• C$ → US$: <b>divide</b> by the rate.<br>• The same rate the other way: C$1 = US$(1 ÷ rate).</p>",
    fig:{k:"chain",nodes:["US$100","C$137"],ops:["× 1.37"],back:"÷ 1.37"},code:"const cad = usd * rate;\nconst usd2 = cad / rate;"},
  {t:"read",html:"<p>Check which way you're going: the US dollar is worth more, so you get <b>more</b> C$ and <b>fewer</b> US$.</p>"
    +we("US$1 = C$1.33",["US$65 → C$: 65 × 1.33 = <b>C$86.45</b>","C$900 → US$: 900 ÷ 1.33 = <b>US$676.69</b>","C$1 = 1 ÷ 1.33 = <b>US$0.7519</b>"])},
  {t:"num",q:"At US$1 = C$1.37, how much is a US$80 hotel night in Canadian dollars?",a:109.6,pre:"$",hints:[[58.39,"US$ to C$: multiply, don't divide."]],why:"US$ → C$: multiply<br>80 × 1.37 = C$109.60"},
  {t:"num",q:"At US$1 = C$1.37, how many US dollars is C$500? (Before fees.)",a:364.96,pre:"$",tol:0.01,hints:[[685,"C$ to US$: divide by 1.37."]],why:"C$ → US$: divide<br>500 ÷ 1.37 ≈ US$364.96"},
  {t:"read",html:"<p>When the number goes <b>up</b> (more C$ per US$), the Canadian dollar has <b>weakened</b>: US trips, US goods and US stocks cost more. When it goes down, the C$ has strengthened.</p>"
    +we("US$1 went from C$1.33 to C$1.38",["Each US dollar now costs more Canadian dollars","So the C$ got <b>weaker</b>: a US$100 purchase went from C$133 to C$138"])},
  {t:"gen",n:3}
]},

{id:"fx-2",title:"Spreads and conversion fees",skill:"fx-fees",steps:[
  {t:"read",html:"<p>The <b>mid-market rate</b> is the one you see in the news. Nobody sells to you at it. Banks and booths quote a <b>buy</b> rate and a <b>sell</b> rate, and keep the gap: the <b>spread</b>.</p><p>Banks often add about 2–3% to the mid-market rate; airport booths can add much more.</p>",
    fig:{k:"numline",lo:1.32,hi:1.42,m:[[1.335,"they buy: 1.335"],[1.37,"mid: 1.37"],[1.405,"they sell: 1.405"]],dp:3}},
  {t:"read",html:"<p>To see what the markup costs, convert at both rates and compare.</p>"
    +we("Mid-market 1.33; your bank sells US$ at 1.36. Converting C$3,000",["At mid-market: 3,000 ÷ 1.33 = US$2,255.64","At the bank: 3,000 ÷ 1.36 = US$2,205.88","You get <b>US$49.76</b> less, about 2.2%"])},
  {t:"num",q:"Mid-market: US$1 = C$1.37. Your bank sells at C$1.41. How many US dollars does C$2,000 get you?",a:1418.44,pre:"$",tol:0.02,hints:[[1459.85,"That's at mid-market. Use the bank's 1.41."]],why:"Use the bank's rate: 2,000 ÷ 1.41 ≈ US$1,418.44<br>At mid-market: 2,000 ÷ 1.37 = US$1,459.85<br>About US$41 less"},
  {t:"read",html:"<p>Converting there and back costs you <b>twice</b>: <span class='f'>loss = 1 − 1 ÷ (1 + m)²</span>.</p><p>A booth's spread is <span class='f'>(sell − buy) ÷ midpoint</span>.</p>"
    +we("1.5% markup each way",["1.015² = 1.0302","1 − 1 ÷ 1.0302 = <b>2.94%</b> lost on a round trip"])
    +we("A booth buys US$ at 1.30 and sells at 1.39",["Gap: 1.39 − 1.30 = 0.09","Midpoint: (1.39 + 1.30) ÷ 2 = 1.345","0.09 ÷ 1.345 = <b>6.69%</b>"])},
  {t:"choice",q:"Paying abroad by card, the terminal offers to charge you in Canadian dollars. Usually best?",opts:["Choose the local currency","Choose Canadian dollars","It doesn't matter"],a:0,fb:{1:"That lets the store set the rate, usually with a hefty markup.",2:"The store's conversion rate is usually worse."},why:"Paying in C$ lets the store pick the rate, usually with a markup<br>Choose local currency, and use a card with no foreign transaction fee (Unit 24)"},
  {t:"gen",n:3}
]},

{id:"fx-3",title:"Currency and your returns",skill:"fx-invest",steps:[
  {t:"read",html:"<p>Own US stocks and you own US dollars too. Your return in Canadian dollars combines both, and the two <b>multiply</b>:</p><p><span class='f'>C$ return = (1 + stock return) × (1 + currency move) − 1</span></p>"
    +we("Stocks +9% in US$; the US$ falls 4% vs. the C$",["1.09 × 0.96 = 1.0464","− 1 = <b>+4.64%</b>, not 9 − 4 = 5%"]),
    fig:{k:"chain",nodes:["1","1.09","1.0464"],ops:["stocks +9%","US$ −4%"]},code:"const cadReturn =\n  (1 + assetReturn) * (1 + fxMove) - 1;"},
  {t:"num",q:"A US fund returns 6% in US$, and the US dollar rises 4% against the C$. Your return in C$?",a:10.24,post:"%",tol:0.02,hints:[[10,"Close: the effects multiply: 1.06 × 1.04 − 1."],[6,"Include the currency gain too."]],why:"(1 + stock) × (1 + currency) − 1<br>1.06 × 1.04 = 1.1024<br>− 1 = 10.24%"},
  {t:"read",html:"<p>Even if the stocks don't move, the C$ value of your US dollars does: <span class='f'>US$ held × (new rate − old rate)</span>.</p>"
    +we("US$15,000 of stocks; US$1 goes from C$1.32 to C$1.38",["Change in rate: 1.38 − 1.32 = 0.06","15,000 × 0.06 = <b>+C$900</b>"])},
  {t:"read",html:"<p>Try a few combinations. Notice a good stock year can be wiped out by currency, and the other way round:</p>",widget:"fxret"},
  {t:"gen",n:3}
]},

{id:"fx-4",title:"Why exchange rates move",skill:"fx-why",steps:[
  {t:"read",html:"<p>Two big long-run forces:</p><p>• <b>Inflation</b>: if prices rise faster in Canada, each C$ buys less, and the C$ tends to weaken. This is <b>purchasing power parity</b>: the same basket should cost about the same everywhere.<br>• <b>Interest rates</b>: higher rates attract money, but forward rates adjust so you can't lock in the difference for free.</p><p>Short-term, rates swing with commodity prices (oil matters for the C$), news and sentiment: nobody forecasts them well.</p>"},
  {t:"read",html:"<p>A burger index is a fun rough check of purchasing power parity: the rate that makes the burger cost the same is <span class='f'>Canadian price ÷ US price</span>.</p>"
    +we("A burger is US$5.50 in the US and C$7.70 in Canada",["7.70 ÷ 5.50 = <b>1.40</b> C$ per US$","If the real rate were 1.33, the burger would say the C$ is overvalued: it buys more abroad than at home"])},
  {t:"num",q:"A burger is US$6.00 in the US and C$7.80 in Canada. What exchange rate would make them cost the same (C$ per US$)?",a:1.3,tol:0.005,hints:[[0.77,"C$ per US$: Canadian price ÷ US price."]],why:"Canadian price ÷ US price<br>7.80 ÷ 6.00 = 1.30<br>If the actual rate is 1.37, the burger says the C$ is a little undervalued"},
  {t:"read",html:"<p>The <b>forward rate</b> (a rate locked in today for a future date) reflects the interest rate gap. Canada's rate goes on top because the rate is C$ per US$:</p><p><span class='f'>F = S × (1 + i<sub>CAD</sub>) ÷ (1 + i<sub>US</sub>)</span></p>"
    +we("Spot 1.38, Canada 4%, US 3.5%",["1.38 × 1.04 = 1.4352","÷ 1.035 = <b>1.3867</b>","Canada's higher rate makes the C$ cheaper in the future: no free lunch"]),code:"const forward =\n  spot * (1 + rateCad) / (1 + rateUs);"},
  {t:"gen",n:3}
]},

{id:"fx-5",title:"Hedging and converting cheaply",skill:"fx-hedge",steps:[
  {t:"read",html:"<p><b>Currency-hedged</b> funds use forward contracts to cancel the currency move. You get roughly the stock return in local terms, minus a small hedging cost.</p><p>Hedging makes short-term results smoother. Over decades, currency swings tend to partly even out, so many long-term investors leave much of their foreign stock unhedged.</p>"
    +we("Stocks +9% in US$, US$ −4%, hedging costs 0.3%",["Unhedged: 1.09 × 0.96 − 1 = <b>+4.64%</b>","Hedged: 9% − 0.3% = <b>+8.7%</b>","If the US$ had risen instead, unhedged would have won"]),
    fig:{k:"bars",items:[["Unhedged",4.6],["Hedged",8.7,"fc2"]],u:"%",dp:1,lw:84,note:"Stocks +9% in US$, US$ −4%, hedging cost 0.3%"}},
  {t:"read",html:"<p>Converting large amounts? In Canada, <b>Norbert's gambit</b> avoids most of the bank's markup: buy an ETF that trades in both currencies in C$, have your broker journal it to the US$ side, and sell it for US$. You pay two trading commissions and a small spread instead of about 2%.</p>"
    +we("Converting C$15,000: the bank charges 2%; the gambit costs two $10 trades",["Bank: 2% × 15,000 = $300","Gambit: 2 × 10 = $20","Saves about <b>$280</b>"]),
    fig:{k:"bars",items:[["Bank at 2%",300,"fbad"],["Norbert's gambit",20,"fgood"]],u:"$",lw:110,note:"Converting C$15,000, with two $10 trades"}},
  {t:"num",q:"Converting C$30,000 at the bank costs about 2%. Norbert's gambit costs two $10 trades. Roughly how much does it save?",a:580,pre:"$",hints:[[600,"Subtract the two trades: $20."]],why:"Bank: 2% × 30,000 = $600<br>Gambit: 2 × $10 = $20<br>$600 − $20 = $580"},
  {t:"gen",n:3}
]}

]},

{id:"gov",title:"RESP, FHSA and RDSP",blurb:"Canadian accounts where the government adds money: education grants, a first-home account, and disability savings.",lessons:[

{id:"gov-1",title:"RESP: the 20% grant",skill:"gov-resp",steps:[
  {t:"read",html:"<p>Some accounts come with free money: the government adds a grant or a tax deduction on top of what you save. A guaranteed 20% to 300% beats any investment. This unit uses percentages and caps (Unit 1), compounding (Unit 2) and tax rates (Unit 10) to answer:</p><p><b>How big is the grant on what I put in? How do I catch up if I start late? What's taxed when the money comes out? How much does a first-home account save? Which account should get the next dollar?</b></p>"},
  {t:"read",html:"<p>A <b>Registered Education Savings Plan</b> saves for a child's school after high school: university, college, trades. Growth is tax-sheltered, and the government adds the <b>Canada Education Savings Grant</b> (CESG):</p><p><span class='f'>grant = 20% of what you put in, on the first $2,500 a year</span></p><p>That's up to <b>$500 a year</b> and <b>$7,200</b> per child in total. Lower-income families can get more: an extra grant on the first $500, and the Canada Learning Bond (up to $2,000, with nothing put in).</p>",
    fig:{k:"bars",items:[["You put in",2500],["Grant",500,"fgood"]],u:"$",lw:84,note:"An instant 20%, before any investment growth"},code:"const grant = Math.min(\n  0.2 * contribution, 500);"},
  {t:"read",html:"<p>Take 20%, but never more than $500 in a year.</p>"
    +we("Two different years",["Put in $1,500: 20% × 1,500 = <b>$300</b>","Put in $3,200: 20% × 3,200 = $640, but the cap is <b>$500</b>. Only the first $2,500 is matched"])},
  {t:"num",q:"You put $1,800 into an RESP this year. How much is the grant?",a:360,pre:"$",hints:[[500,"$500 is the maximum. 20% of $1,800 is less."]],why:"20% × $1,800 = $360<br>That's under the $500 cap"},
  {t:"num",q:"You put $4,000 into an RESP this year. How much is the grant? (No unused room from earlier years.)",a:500,pre:"$",hints:[[800,"Only the first $2,500 a year is matched."]],why:"Only the first $2,500 is matched<br>20% × $2,500 = $500<br>The other $1,500 earns no grant"},
  {t:"read",html:"<p>Over the years, add up the grants, but stop at the <b>$7,200</b> lifetime cap. Each grant then compounds until school.</p>"
    +we("$2,500 a year",["For 8 years: 8 × $500 = <b>$4,000</b>","For 16 years: 16 × $500 = $8,000, capped at <b>$7,200</b>"])
    +we("A $500 grant growing 7% a year for 12 years",["1.07<sup>12</sup> = 2.2522","500 × 2.2522 ≈ <b>$1,126</b>"])},
  {t:"read",html:"<p>$7,200 ÷ $500 = 14.4, so $2,500 a year from birth collects the full grant by about age 15. Grants stop at the end of the year the child turns 17 (and there are extra conditions at 16 and 17). Contributions can total up to $50,000 per child.</p><p>Slide to see where the money at age 18 comes from:</p>",widget:"respgrow"},
  {t:"gen",n:3}
]},

{id:"gov-2",title:"RESP: catching up and taking money out",skill:"gov-catch",steps:[
  {t:"read",html:"<p>Grant room builds up from birth, <b>$500 a year</b>, even if you haven't opened an RESP. Started late? You can catch up, but only <b>$500 of extra grant a year</b>: the grant tops out at $1,000 a year, on $5,000 put in.</p>",
    fig:{k:"bars",items:[["Put in $2,500",500,"fc1"],["Put in $5,000",1000,"fgood"],["Put in $7,000",1000,"fmuted"]],u:"$",lw:104,note:"Grant in one year, with unused room from earlier years"},code:"const cap = 500\n  + Math.min(unusedRoom, 500);\nconst grant = Math.min(\n  0.2 * contribution, cap);"},
  {t:"read",html:"<p>The cap this year is $500 plus up to $500 of catch-up. And only $500 of each year's grant uses up old room.</p>"
    +we("$1,500 of unused room; you put in $4,000 this year",["Cap: 500 + 500 = $1,000","20% × 4,000 = <b>$800</b>, under the cap"])
    +we("$2,500 of unused room, putting in $5,000 a year",["Each year uses $500 of old room","2,500 ÷ 500 = <b>5 years</b> to catch up"])},
  {t:"num",q:"Your child has $2,000 of unused grant room. If you put in $5,000 a year, how many years until it's all used? (Each year: $500 for that year plus $500 catch-up.)",a:4,hints:[[2,"Only $500 of each year's $1,000 is catch-up."]],why:"Each year uses $500 of old room<br>$2,000 ÷ $500 = 4 years"},
  {t:"read",html:"<p>When the student withdraws for school:</p><p>• <b>Contributions</b> come back <b>tax-free</b>: you already paid tax on that money.<br>• <b>Grants and growth</b> come out as Educational Assistance Payments, taxed as the <b>student's</b> income. Students usually earn little, so the tax is often small or zero.</p>"
    +we("$32,000 of contributions, $7,200 of grants, $18,000 of growth",["Contributions: tax-free","Taxed: 7,200 + 18,000 = <b>$25,200</b>"]),
    fig:{k:"split",parts:[["Contributions",32000,"fc1"],["Grants",7200,"fgood"],["Growth",18000,"fc2"]],u:"$",total:"Total"}},
  {t:"num",q:"An RESP holds $36,000 of contributions, $7,200 of grants and $20,000 of growth. How much is taxed as the student's income?",a:27200,pre:"$",hints:[[63200,"Contributions come back tax-free."],[20000,"The grants are taxed too, once they come out."]],why:"Contributions come back tax-free<br>Grants + growth: $7,200 + $20,000 = $27,200"},
  {t:"read",html:"<p>If the child doesn't go to school after high school, you get your contributions back tax-free and the grants go back to the government. The growth can move into your RRSP if you have room (up to $50,000), or come out taxed with an extra 20%. A plan can stay open for many years, and a family plan can switch to a sibling.</p>"},
  {t:"gen",n:3}
]},

{id:"gov-3",title:"FHSA: deduct now, tax-free later",skill:"gov-fhsa",steps:[
  {t:"read",html:"<p>The <b>First Home Savings Account</b> is for first-time buyers: you haven't lived in a home you (or your spouse) owned this year or in the previous four years.</p><p>• Put in up to <b>$8,000 a year</b>, <b>$40,000</b> in total.<br>• Contributions are <b>deducted</b> from your income, like an RRSP.<br>• Withdrawals for a qualifying first home are <b>tax-free</b>, like a TFSA.</p><p>It gets both tax breaks, which no other account does.</p>"},
  {t:"read",html:"<p>The deduction's refund is <span class='f'>amount × marginal tax rate</span> (Unit 10).</p>"
    +we("$6,000 in, marginal tax rate 26%",["6,000 × 0.26 = <b>$1,560</b> refund"]),
    fig:{k:"chain",nodes:["$6,000 in","refund $1,560","tax-free out"],ops:["26% tax rate","for the home"]}},
  {t:"num",q:"You put $8,000 into an FHSA. Your marginal tax rate is 35%. About how big is your tax refund?",a:2800,pre:"$",hints:[[5200,"That's what's left. The refund is 35% of $8,000."]],why:"amount × tax rate<br>$8,000 × 35% = $2,800"},
  {t:"read",html:"<p>Compared with a TFSA, the extra money is the refund, invested and growing alongside.</p>"
    +we("$8,000 in, 25% tax rate, everything grows ×1.5",["Refund: 8,000 × 25% = $2,000","Grown: 2,000 × 1.5 = <b>$3,000</b> more than the TFSA"])},
  {t:"read",html:"<p>Room only starts building once you <b>open</b> the account. Unused room carries forward, but only up to $8,000, so the most in one year is $16,000. Open one early, even with $0 in it.</p><p>An FHSA can stay open for up to 15 years (or until age 71). If you never buy, it can move into your RRSP tax-free, without using any RRSP room.</p>"
    +we("Opened last year, put in $1,500",["Unused: 8,000 − 1,500 = $6,500","This year: 8,000 + 6,500 = <b>$14,500</b>"])
    +we("$6,000 a year toward the $40,000 limit",["40,000 ÷ 6,000 = 6.67","So <b>7 years</b>, with a smaller last year"]),code:"const room = 8000\n  + Math.min(unusedRoom, 8000);"},
  {t:"num",q:"You opened an FHSA last year and put in $3,000. What's the most you can put in this year?",a:13000,pre:"$",hints:[[8000,"Add last year's unused $5,000."],[16000,"Only the unused part of last year's room carries forward."]],why:"Unused: $8,000 − $3,000 = $5,000<br>This year: $8,000 + $5,000 = $13,000"},
  {t:"gen",n:3}
]},

{id:"gov-4",title:"RDSP: grants up to 300%",skill:"gov-rdsp",steps:[
  {t:"read",html:"<p>The <b>Registered Disability Savings Plan</b> is for people who qualify for the Disability Tax Credit. It can be opened before age 60. The government adds a <b>grant</b> based on family income:</p><p>• <b>Lower income</b> (family income up to about $115,000; the limit rises yearly): 300% on the first $500 a year, then 200% on the next $1,000. That's <b>$3,500</b> for $1,500 put in.<br>• <b>Higher income</b>: 100% on the first $1,000 a year.</p><p>Lower-income beneficiaries can also get a <b>bond</b> of up to $1,000 a year, with nothing put in. Lifetime limits: $70,000 of grants, $20,000 of bonds. Both are paid until the end of the year you turn 49.</p>",
    code:"function grant(c, lowerIncome) {\n  if (!lowerIncome)\n    return Math.min(c, 1000);\n  const next = Math.max(c - 500, 0);\n  return 3 * Math.min(c, 500)\n    + 2 * Math.min(next, 1000);\n}"},
  {t:"read",html:"<p>Work the tiers in order: the first $500, then the next $1,000.</p>"
    +we("Lower-income tier, $700 put in",["First $500 × 300% = $1,500","Next $200 × 200% = $400","Grant: 1,500 + 400 = <b>$1,900</b>, or 1,900 ÷ 700 = 271% of what you put in"])
    +we("Higher-income tier, $750 put in",["100% × 750 = <b>$750</b>, under the $1,000 cap"]),
    fig:{k:"bars",items:[["You put in",700],["Grant",1900,"fgood"]],u:"$",lw:84,note:"Lower-income tier, $700 put in"}},
  {t:"num",q:"Lower-income tier. You put in $1,000. How much is the grant?",a:2500,pre:"$",hints:[[3000,"Only the first $500 gets 300%. The next $500 gets 200%."],[2000,"The first $500 gets 300%."]],why:"First $500 × 300% = $1,500<br>Next $500 × 200% = $1,000<br>Grant: $1,500 + $1,000 = $2,500"},
  {t:"read",html:"<p>Compare the two tiers:</p>",widget:"rdspmatch"},
  {t:"read",html:"<p>Over a lifetime, count the years up to 49, then apply the $70,000 cap.</p>"
    +we("Full $3,500 grant every year from age 32",["Ages 32 to 49: 49 − 32 + 1 = 18 years","18 × 3,500 = <b>$63,000</b>, under $70,000"])},
  {t:"read",html:"<p>Two rules to know:</p><p>• <b>10-year holdback</b>: take money out within 10 years of getting grants or bonds and you repay up to $3 of them for each $1 withdrawn. RDSPs work best left alone for a long time.<br>• Contributions come out tax-free. Grants, bonds and growth are taxed as the beneficiary's income, usually at a low rate. RDSP payments don't reduce federal benefits, and most provinces exempt them too.</p>"},
  {t:"gen",n:3}
]},

{id:"gov-5",title:"Which plan first?",skill:"gov-cmp",steps:[
  {t:"read",html:"<p>A government match is an instant, guaranteed return: no investment comes close. Once high-interest debt is gone (Unit 23), these usually come first when they fit your situation:</p><p>• <b>RDSP</b> if you qualify: up to 300%.<br>• <b>RESP</b> for a child: 20%.<br>• <b>FHSA</b> if you might buy a first home: deduction now, tax-free out.<br>Then RRSP and TFSA (Unit 10).</p>"},
  {t:"read",html:"<p>To compare, ask what each $1 is worth right after the grant: <span class='f'>(your $1 + grant) ÷ 1</span>.</p>"
    +we("Lower-income RDSP, $1,000 put in",["Grant: $2,500","(1,000 + 2,500) ÷ 1,000 = <b>$3.50</b> for each $1"]),
    fig:{k:"bars",items:[["Lower-income RDSP, $1,000 in",350,"fgood"],["No match",100,"fmuted"]],u:"$",lw:130,note:"What $100 put in is worth right after the grant"}},
  {t:"num",q:"Right after the grant, what is $1 put into an RESP worth?",a:1.2,pre:"$",tol:0.005,hints:[[0.2,"Include your own $1."]],why:"Your $1 plus the 20% grant<br>$1 + $0.20 = $1.20"},
  {t:"read",html:"<p>For a first home, each buyer can use <b>both</b>: up to $40,000 from an FHSA and $60,000 from an RRSP through the <b>Home Buyers' Plan</b>. The difference: Home Buyers' Plan money has to be paid back into the RRSP over 15 years. FHSA money never does.</p>"
    +we("One buyer with $25,000 in an FHSA and plenty in an RRSP",["FHSA: $25,000, never repaid","Home Buyers' Plan: $60,000, repaid over 15 years","Total: <b>$85,000</b>"]),
    fig:{k:"split",parts:[["FHSA (never repaid)",40000,"fgood"],["RRSP Home Buyers' Plan (repaid)",60000,"fc1"]],u:"$",total:"Per buyer, at most"}},
  {t:"num",q:"A couple are both first-time buyers with full FHSAs and enough in their RRSPs. How much can they use toward the home from these accounts?",a:200000,pre:"$",hints:[[100000,"That's one person. Each of them can use both."]],why:"Each: $40,000 FHSA + $60,000 Home Buyers' Plan = $100,000<br>Two buyers: 2 × $100,000 = $200,000"},
  {t:"gen",n:3}
]}

]},

{id:"beh",title:"Behavioural finance",blurb:"Why smart people make money mistakes: loss aversion, mental accounting, overconfidence, chasing returns and present bias.",lessons:[

{id:"beh-1",title:"Loss aversion and framing",skill:"beh-loss",steps:[
  {t:"read",html:"<p>Knowing the maths isn't enough: the biggest money mistakes come from how our brains react to gains, losses, streaks and \"now\". This unit puts numbers on those mistakes, using expected value (Unit 7), percentage change (Unit 1), probability (Unit 6) and compounding (Unit 2) to answer:</p><p><b>Is this bet good even if it feels bad? What does mental accounting cost me? How much does trading cost? What does chasing returns lose? What is impatience worth?</b></p>"},
  {t:"read",html:"<p>Losing $100 hurts more than winning $100 feels good. Experiments put the ratio at about <b>2 to 1</b>. This is <b>loss aversion</b>.</p><p>It makes people turn down bets that are good on average, check their portfolio and panic, and hold losing stocks to avoid 'making the loss real'.</p>",
    fig:{k:"bars",items:[["Win $100",100,"fgood"],["Lose $100",-200,"fbad"]],u:"",lw:84,zero:0.5,note:"How strongly each feels, roughly"},code:"const feels = (x) => x >= 0 ? x : 2 * x;"},
  {t:"read",html:"<p>Check a bet with expected value (Unit 7): <span class='f'>chance × win − chance × loss</span>.</p>"
    +we("A 50/50 bet: win $180 or lose $120",["½ × 180 = 90","½ × 120 = 60","90 − 60 = <b>+$30</b>: good on average"])},
  {t:"num",q:"A 50/50 bet: win $150 or lose $100. What's its expected value?",a:25,pre:"$",hints:[[50,"Each outcome has probability ½: ½ × 150 − ½ × 100."]],why:"½ × 150 = 75<br>½ × 100 = 50<br>75 − 50 = $25: good on average, yet most people refuse it"},
  {t:"read",html:"<p>To <i>feel</i> neutral, the win has to beat the loss times how much stronger losses feel: <span class='f'>win = loss × loss-aversion ratio</span>.</p>"
    +we("Losses feel 2× as bad; you risk $80",["Win needed to feel neutral: 2 × 80 = <b>$160</b>","In dollars, any win above $80 is already a good bet"])},
  {t:"read",html:"<p>Slide the win and how strongly losses are felt. The bet stays good in dollars long before it starts to <i>feel</i> good:</p>",widget:"lossav"},
  {t:"read",html:"<p><b>Framing</b>: the same fact feels different depending on how it's put. “90% chance of no loss” sounds safer than “10% chance of a loss”. Turn every description back into numbers before deciding.</p><p>Loss aversion also drives the <b>disposition effect</b>: selling winners to feel good and holding losers to avoid admitting a loss. In a taxable account that's usually backwards: selling a winner triggers tax, while selling a loser can offset other gains.</p>"},
  {t:"gen",n:3}
]},

{id:"beh-2",title:"Anchoring and mental accounting",skill:"beh-acct",steps:[
  {t:"read",html:"<p><b>Anchoring</b>: a number you've seen pulls your judgment toward it. Your purchase price is the classic anchor: “I'll sell once it's back to what I paid.” The market doesn't know or care what you paid. Ask instead: would I buy it today at this price?</p><p>Getting back to that price takes a bigger gain than the drop (Unit 1): <span class='f'>gain needed = old ÷ new − 1</span>.</p>"
    +we("Bought at $70, now $49 (down 30%)",["70 ÷ 49 = 1.4286","− 1 = <b>42.86%</b> needed, not 30%"]),
    fig:{k:"chain",nodes:["$70","$49","$70"],ops:["−30%","+42.9% needed"]}},
  {t:"num",q:"You bought at $100. It's now $60. What % gain gets it back to $100?",a:66.67,post:"%",tol:0.05,hints:[[40,"The gain is on $60, not $100: 40 ÷ 60."]],why:"old ÷ new − 1<br>100 ÷ 60 = 1.6667<br>− 1 = 66.67%"},
  {t:"read",html:"<p><b>Mental accounting</b>: treating money differently depending on which 'jar' it's in. A refund is 'fun money'; the emergency fund is untouchable even while a card charges 21%. But a dollar is a dollar.</p><p>Moving money from a low-rate jar to a high-rate debt saves <span class='f'>amount × (debt rate − savings rate)</span> a year.</p>"
    +we("$6,000 saved at 2.5%; $2,500 on a card at 19%",["You can move $2,500 (all of the card)","Rate gap: 19 − 2.5 = 16.5 points","2,500 × 16.5% = <b>$412.50</b> a year"])
    +we("A $1,800 tax refund put on a 19% card",["1,800 × 19% = <b>$342</b> of interest saved over a year","A refund is your own money coming back, not a bonus"]),
    fig:{k:"bars",items:[["Savings earn",2.5,"fc1"],["Card costs",19,"fbad"]],u:"%",lw:96,note:"Same person, same money, two jars"}},
  {t:"num",q:"You have $5,000 in savings at 3% and $4,000 on a card at 21%. Paying the card off from savings saves about how much a year?",a:720,pre:"$",hints:[[840,"You also give up 3% on the $4,000 you moved."]],why:"You can move $4,000 (all of the card)<br>Rate gap: 21 − 3 = 18 points<br>$4,000 × 18% = $720. Keep enough cash for emergencies, but the card is the expensive jar"},
  {t:"read",html:"<p>A related trap is the <b>sunk cost</b>: money already spent and gone. It shouldn't affect what you do next. Compare only what's still ahead.</p>"},
  {t:"gen",n:3}
]},

{id:"beh-3",title:"Overconfidence and trading",skill:"beh-trade",steps:[
  {t:"read",html:"<p>Most people rate themselves as above-average drivers. Investors do the same: they believe they can pick winners and time the market. The result is <b>too much trading</b>, and every trade costs spreads, commissions and often taxes.</p><p>Studies of brokerage accounts find the most active traders tend to earn the least.</p>"
    +we("6 round trips a year, each costing 0.25%",["6 × 0.25% = <b>1.5%</b> a year, before taxes"]),code:"const yearlyCost =\n  tradesPerYear * costPerTrade;"},
  {t:"num",q:"Each round trip costs about 0.3%. You turn over your whole portfolio 10 times a year. About what % a year goes to costs?",a:3,post:"%",tol:0.01,hints:[[0.3,"That's one round trip. You make 10."]],why:"trades × cost each<br>10 × 0.3% = 3% a year: close to half a typical stock market return"},
  {t:"read",html:"<p>A long winning streak looks like skill, but luck alone makes some. Chances in a row multiply (Unit 6): <span class='f'>0.5 × 0.5 × … = 0.5ⁿ</span>.</p>"
    +we("Beating the market 4 years in a row by luck",["0.5<sup>4</sup> = 0.0625 = <b>6.25%</b>"])
    +we("1,500 coin-flippers: how many get 3 heads in a row?",["1,500 × 0.5<sup>3</sup> = 1,500 × 0.125","≈ <b>188</b>, by luck alone"]),
    fig:{k:"hist",items:[["1",750],["2",375],["3",188],["4",94],["5",47],["6",23]],hl:2,cap:"Of 1,500 coin-flippers: how many win N years in a row"}},
  {t:"num",q:"2,000 fund managers each have a 50% chance a year of beating the market by luck. About how many beat it 4 years in a row?",a:125,hints:[[1000,"That's one year. Halve it 4 times."]],why:"0.5<sup>4</sup> = 0.0625<br>2,000 × 0.0625 = 125<br>Funds with streaks like that get advertised, whether or not it was skill"},
  {t:"gen",n:3}
]},

{id:"beh-4",title:"Chasing returns and panic selling",skill:"beh-chase",steps:[
  {t:"read",html:"<p>Money pours into funds after great years and flees after bad ones. So the average investor buys high and sells low, and earns <b>less than the funds they own</b>. Researchers measure this as the gap between a fund's return and its investors' dollar-weighted return.</p><p>Follow the dollars year by year: money added later only gets the later returns.</p>"
    +we("Put in $2,000; +25%; add $8,000; then −15%",["After year 1: 2,000 × 1.25 = $2,500","Add $8,000: $10,500","After year 2: 10,500 × 0.85 = $8,925","You put in $10,000, so <b>−$1,075</b>, while the fund itself gained 1.25 × 0.85 − 1 = +6.25%"]),
    fig:{k:"bars",items:[["Year 1 (you had $2,000)",25,"fgood"],["Year 2 (you had $10,500)",-15,"fbad"]],u:"%",lw:150,note:"You added $8,000 after the good year"}},
  {t:"num",q:"You put $1,000 in a fund. It grew 20%, so you added $10,000. Then it fell 20%. You put in $11,000. What do you have now?",a:8960,pre:"$",hints:[[10560,"That treats all $11,000 as in for both years. Year 2 applied to $11,200."]],why:"After year 1: $1,000 × 1.2 = $1,200<br>Add $10,000: $11,200<br>× 0.8 = $8,960. You lost $2,040, while the fund itself was down only 4%"},
  {t:"read",html:"<p>Panic selling is the same mistake in reverse. The biggest up days tend to come right around the worst days, so selling in a crash and waiting for calm usually means missing the rebound.</p>"
    +we("$20,000 falls 25%, then rises 45%. One person holds; one sells and earns 2% in cash",["After the fall: 20,000 × 0.75 = $15,000","Held: 15,000 × 1.45 = $21,750","Sold: 15,000 × 1.02 = $15,300","Holding ends <b>$6,450</b> ahead"])},
  {t:"read",html:"<p>Slide how long the seller waits:</p>",widget:"panic"},
  {t:"read",html:"<p>Over decades, a small yearly gap compounds into a big one.</p>"
    +we("A fund returns 6% a year for 25 years; its average investor earns 4.5%. On $10,000",["Fund: 10,000 × 1.06<sup>25</sup> ≈ $42,919","Investor: 10,000 × 1.045<sup>25</sup> ≈ $30,054","Gap ≈ <b>$12,864</b>"])},
  {t:"gen",n:3}
]},

{id:"beh-5",title:"Present bias and automation",skill:"beh-now",steps:[
  {t:"read",html:"<p><b>Present bias</b>: we value 'now' far more than 'soon'. Turning down a slightly bigger amount later means turning down a return: <span class='f'>(later − now) ÷ now</span>.</p>"
    +we("$100 today or $103 in a month",["(103 − 100) ÷ 100 = <b>3%</b> a month","Compounded: 1.03<sup>12</sup> = 1.426, about <b>43%</b> a year"]),code:"onPayday(() =>\n  transfer(pay * 0.10, 'savings'));"},
  {t:"num",q:"$100 today or $110 in a month. Choosing $100 means turning down what monthly return? (%)",a:10,post:"%",hints:[[110,"Return = extra ÷ start: 10 ÷ 100."]],why:"(later − now) ÷ now<br>(110 − 100) ÷ 100 = 10% a month<br>About 214% a year compounded"},
  {t:"read",html:"<p>Small daily habits, invested instead, grow like any yearly deposit (Unit 5): <span class='f'>FV = x × ((1 + r)ⁿ − 1) ÷ r</span>.</p>"
    +we("$12 a day for 15 years at 6%",["A year: 12 × 365 = $4,380","1.06<sup>15</sup> = 2.3966","4,380 × 1.3966 ÷ 0.06 ≈ <b>$101,949</b>","Not a reason to give up every treat: a reason to choose them on purpose"])},
  {t:"read",html:"<p>The fix isn't willpower. It's design: make the good choice the default.</p><p>• <b>Automatic transfers</b> to savings on payday.<br>• <b>Raise your savings rate with each raise</b>, so you never feel a cut.<br>• <b>Pre-commit</b>: decide the rules in calm times, like how you'll rebalance after a crash.</p><p>Defaults are powerful. Workplace plans that enroll people automatically (with an easy opt-out) end up with far more people saving than plans you must sign up for.</p>"
    +we("Save 4% of $65,000 and add 1 point a year, for 2 years",["Rate: 4% + 2 = 6%","65,000 × 6% = <b>$3,900</b> a year"]),
    fig:{k:"chain",nodes:["3%","4%","5%","… 10%"],ops:["+1 point","+1 point","+1 a year"],note:"Savings rate, raised a little each year"}},
  {t:"num",q:"You save 3% of a $70,000 salary and raise it 1 point a year, up to 10%. How much a year are you saving after 4 years?",a:4900,pre:"$",hints:[[2100,"That's at 3%. After 4 years it's 7%."]],why:"Rate: 3% + 4 = 7%<br>$70,000 × 7% = $4,900"},
  {t:"gen",n:3}
]}

]},

{id:"wd",title:"Retirement withdrawals",blurb:"Turning savings into income: withdrawal rules, RRIF minimums, which account to draw first, sequence risk and annuities (Canadian rules).",lessons:[

{id:"wd-1",title:"Three ways to withdraw",skill:"wd-strat",steps:[
  {t:"read",html:"<p>Saving for retirement is half the job. Spending it well is the other half: take too much and it runs out, too little and you live smaller than you could. This unit uses percentages (Unit 1), tax brackets (Unit 10), sequence risk (Unit 15) and insurance pooling (Unit 26) to answer:</p><p><b>How much can I take each year? What must I take from a RRIF? Which account should I draw first? How much do early crashes hurt? Is an annuity worth it?</b></p>"},
  {t:"read",html:"<p>Unit 15 found how much you need. Now: how do you take it out? Three common rules:</p><p>• <b>Constant dollar</b> (the 4% rule): take 4% of the starting balance, then raise that amount with inflation each year. Steady income, but it ignores the market.<br>• <b>Fixed percentage</b>: take, say, 4% of whatever the balance is each year. It can't run out, but your income swings.<br>• <b>Guardrails</b>: start like constant dollar, but cut spending about 10% if it climbs too high a share of the balance, and raise it after strong years.</p>",
    fig:{k:"table",title:"Three withdrawal rules",rows:[["Constant dollar","Steady; can run out"],["Fixed %","Can't run out; income swings"],["Guardrails","Small planned cuts; higher start"]]}},
  {t:"read",html:"<p>Constant dollar: year one is <span class='f'>4% × starting balance</span>; after that, raise last year's amount by inflation.</p>"
    +we("$750,000 at the start, 2.5% inflation",["Year one: 4% × 750,000 = $30,000","Year two: 30,000 × 1.025 = <b>$30,750</b>, whatever the market did"])},
  {t:"num",q:"Constant dollar: 4% of $1,000,000 in year one, raised with 3% inflation. How much in year two?",a:41200,pre:"$",hints:[[40000,"That's year one. Add 3%."]],why:"Year one: 4% × $1,000,000 = $40,000<br>Year two: $40,000 × 1.03 = $41,200, whatever the market did"},
  {t:"read",html:"<p>Fixed percentage: <span class='f'>rate × current balance</span>, so your income moves with the balance.</p>"
    +we("5% of the balance; it falls 15% from $700,000",["Before: 5% × 700,000 = $35,000","New balance: 700,000 × 0.85 = $595,000","Now: 5% × 595,000 = $29,750, which is <b>$5,250</b> less"])},
  {t:"num",q:"Fixed percentage: 4% of the current balance. The balance fell from $1,000,000 to $800,000. How much do you withdraw now?",a:32000,pre:"$",hints:[[40000,"Use the current balance: $800,000."]],why:"Use the current balance<br>4% × $800,000 = $32,000<br>20% less income, the same as the drop"},
  {t:"read",html:"<p>Guardrails are a middle path. Small, planned cuts in bad times let you start at a higher rate than 4% with a similar chance of success. Check <span class='f'>spending ÷ current balance</span> against the guardrail.</p>"
    +we("Spending $48,000, started from $960,000 (5%). Cut 10% if it goes above 6%. Balance now $760,000",["48,000 ÷ 760,000 = 6.32%","Above 6%, so cut 10%: 48,000 × 0.9 = <b>$43,200</b>"]),
    code:"const rate = spend / balance;\nif (rate > 1.2 * startRate)\n  spend *= 0.9;\nelse if (rate < 0.8 * startRate)\n  spend *= 1.1;"},
  {t:"gen",n:3}
]},

{id:"wd-2",title:"RRSP to RRIF",skill:"wd-rrif",steps:[
  {t:"read",html:"<p>An RRSP must end by the end of the year you turn <b>71</b>. Most people convert it to a <b>Registered Retirement Income Fund</b> (RRIF). It stays invested and tax-sheltered, but you must withdraw a <b>minimum</b> each year, taxed as income.</p><p>• Before 71 the minimum is 1 ÷ (90 − age).<br>• From 71 a table applies: 5.28% at 71, rising to 20% at 95 and over.</p><p>You can always take more. With a younger spouse, you can base the minimum on their age.</p>",
    code:"const minRate = age < 71\n  ? 1 / (90 - age)\n  : RRIF_TABLE[Math.min(age, 95)];"},
  {t:"read",html:"<p>The minimum is <span class='f'>rate × balance at the start of the year</span>.</p>"
    +we("Age 68 (before 71)",["1 ÷ (90 − 68) = 1 ÷ 22 = <b>4.55%</b>"])
    +we("Age 75: the table says 5.82%. Balance $300,000",["300,000 × 5.82% = <b>$17,460</b>"])},
  {t:"num",q:"At 80 the minimum is 6.82%. Your RRIF holds $400,000 at the start of the year. What must you withdraw?",a:27280,pre:"$",hints:[[58651.03,"Multiply by 6.82%, don't divide."]],why:"rate × balance<br>$400,000 × 6.82% = $27,280"},
  {t:"read",html:"<p>Slide the age to see the minimum climb:</p>",widget:"rrif"},
  {t:"gen",n:3}
]},

{id:"wd-3",title:"Which account first?",skill:"wd-order",steps:[
  {t:"read",html:"<p>The order you draw from accounts changes your lifetime tax. Two ideas:</p><p>• <b>Smooth your taxable income.</b> Tax brackets are progressive (Unit 10), so $40,000 a year for 20 years is taxed less than $20,000 for 10 years then $60,000 for 10.<br>• <b>The early years are cheap.</b> Between retiring and starting CPP, OAS and RRIF minimums, your income may be low. Withdrawing some RRSP money then, an <b>RRSP meltdown</b>, fills low brackets that would otherwise go unused.</p>"
    +we("$25,000 of RRSP money: 22% now, or 35% later",["Tax now: 25,000 × 22% = $5,500","Tax later: 25,000 × 35% = $8,750","Saved: 25,000 × (35% − 22%) = <b>$3,250</b>"]),
    fig:{k:"bars",items:[["Withdraw at 22% now",5500,"fgood"],["Withdraw at 35% later",8750,"fbad"]],u:"$",lw:132,note:"Tax on $25,000 of RRSP money"}},
  {t:"num",q:"Withdrawing $30,000 of RRSP money early is taxed at 20% ($6,000). Left until later, it would be taxed at 35% ($10,500). How much tax does withdrawing early save?",a:4500,pre:"$",hints:[[6000,"That's the tax now. Subtract it from the tax later."]],why:"Tax later − tax now<br>$10,500 − $6,000 = $4,500"},
  {t:"read",html:"<p>Watch the <b>OAS clawback</b>: above a threshold (about $90,000 of income; it rises yearly), OAS shrinks by 15% of the excess. Large RRIF withdrawals late in life can trigger it.</p>"
    +we("Income $97,000, threshold $90,000",["Above the threshold: 97,000 − 90,000 = $7,000","Clawback: 15% × 7,000 = <b>$1,050</b>"]),
    code:"const clawback = 0.15\n  * Math.max(0, income - threshold);"},
  {t:"num",q:"Your income is $104,000. The OAS threshold is $90,000. How much OAS is clawed back?",a:2100,pre:"$",hints:[[15600,"Only the part above $90,000 counts."]],why:"Above the threshold: $104,000 − $90,000 = $14,000<br>Clawback: 15% × $14,000 = $2,100"},
  {t:"read",html:"<p>From 65, couples can <b>split</b> up to half of RRIF income to even out their tax. To equalize, move half the difference.</p>"
    +we("RRIF income $70,000 and $14,000",["Difference: 70,000 − 14,000 = $56,000","Move half: <b>$28,000</b>; both report $42,000"])
    +"<p><b>TFSA</b> withdrawals aren't income at all, so they're handy for big one-off costs, and a good account to leave to heirs.</p>"},
  {t:"gen",n:3}
]},

{id:"wd-4",title:"Sequence risk up close",skill:"wd-seq",steps:[
  {t:"read",html:"<p>With no withdrawals, the order of returns doesn't matter: 0.8 × 1.2 = 1.2 × 0.8. Withdraw every year and it does, because a crash early forces you to sell more of your shrunken balance.</p><p>Work it year by year: <b>withdraw first</b>, then apply the return.</p>"
    +we("$900,000, $40,000 at the start of each year. ±15% in either order",["Bad first: (860,000 × 0.85 − 40,000) × 1.15 = <b>$794,650</b>","Good first: (860,000 × 1.15 − 40,000) × 0.85 = <b>$806,650</b>","Same returns, $12,000 apart"])},
  {t:"num",q:"$1,000,000, $50,000 withdrawn at the start of each year. Year one −20%, year two +20%. What's left after two years?",a:852000,pre:"$",hints:[[912000,"Withdraw $50,000 at the start of both years."],[960000,"Withdraw before each year's return."]],why:"Year one: ($1,000,000 − $50,000) × 0.8 = $760,000<br>Year two: ($760,000 − $50,000) × 1.2 = $852,000<br>Good year first would leave $872,000"},
  {t:"read",html:"<p>Same ten returns, in opposite orders, then 5% a year after that. Slide the withdrawal:</p>",widget:"seqrisk"},
  {t:"read",html:"<p>A <b>bucket</b> plan softens this: keep 1–3 years of withdrawals in cash and short-term bonds, so a crash doesn't force you to sell stocks low. Refill the bucket after good years. Count the years it covers with <span class='f'>cash ÷ (spending − guaranteed income)</span>.</p>"
    +we("$90,000 in cash; you spend $55,000; CPP and OAS cover $25,000",["From savings: 55,000 − 25,000 = $30,000 a year","90,000 ÷ 30,000 = <b>3 years</b>"]),
    fig:{k:"split",parts:[["Cash: years 1–2",80000,"fgood"],["Bonds: years 3–7",200000,"fc2"],["Stocks: the rest",720000,"fc1"]],u:"$",total:"Portfolio"}},
  {t:"gen",n:3}
]},

{id:"wd-5",title:"Annuities: buying a pension",skill:"wd-ann",steps:[
  {t:"read",html:"<p>A <b>life annuity</b> turns a lump sum into income for life, like a workplace pension. You give an insurer a lump sum; it pays you a fixed amount every year until you die.</p><p>The payout is usually more than the 4% rule gives. That's <b>mortality pooling</b>: money from people who die early pays those who live long. It's insurance against living to 100 (Unit 26).</p>"
    +we("$150,000 at a 6.25% payout rate",["Income: 150,000 × 6.25% = <b>$9,375</b> a year for life","vs. the 4% rule: 150,000 × 4% = $6,000, so $3,375 more","Payments add up to the price after 150,000 ÷ 9,375 = <b>16 years</b>"]),
    fig:{k:"bars",items:[["Life annuity at 6.25%",9375,"fgood"],["4% rule",6000,"fc1"]],u:"$",lw:132,note:"Yearly income from $150,000 (example rate; quotes vary)"}},
  {t:"num",q:"An annuity pays 6.5% a year on $200,000. After how many years have the payments added up to $200,000? (Ignore interest.)",a:15.38,tol:0.05,hints:[[6.5,"Divide: 200,000 ÷ 13,000."]],why:"Yearly: 6.5% × $200,000 = $13,000<br>200,000 ÷ 13,000 ≈ 15.4 years<br>About age 80 if bought at 65"},
  {t:"read",html:"<p>Trade-offs:</p><p>• The money is gone: nothing for heirs (unless you buy a guarantee period), and no access for emergencies.<br>• Most payments are <b>fixed</b>, so inflation erodes them.<br>• Rates depend on age and interest rates when you buy.</p>"
    +we("A fixed payment after 8 years of 3% inflation",["Prices: 1.03<sup>8</sup> = 1.267","Buying power: 1 ÷ 1.267 = 0.789","About <b>21% less</b>"])
    +"<p>A common approach: cover essential spending with CPP, OAS and maybe an annuity, and invest the rest for flexibility.</p>"},
  {t:"gen",n:3}
]}

]},

{id:"la",title:"Linear algebra lite",blurb:"Vectors, dot products, matrices, solving two equations, and diversification as a matrix: the maths behind portfolios and arrays.",lessons:[

{id:"la-1",title:"Vectors are arrays",skill:"la-vec",steps:[
  {t:"read",html:"<p>“Linear algebra” sounds scary. It's really <b>arithmetic on whole lists at once</b>, which is what every spreadsheet, recommendation feed and risk model does all day.</p><p>You already know the cast as a programmer: arrays (<b>vectors</b>), arrays of arrays (<b>matrices</b>), and a loop that multiplies and adds (the <b>dot product</b>). This unit gives each one a picture.</p><p><b>How do arrays add and stretch? What does a dot product measure? How does one matrix price every scenario at once? How do you solve two equations? Why does mixing assets cut risk?</b></p>"},
  {t:"read",html:"<p>A <b>vector</b> is an ordered list of numbers: an array. Your holdings, a portfolio's weights and this week's returns are all vectors.</p><p>Two moves:</p><p>• <b>Add</b> two vectors entry by entry. They need the same length.<br>• <b>Scale</b> a vector by a number: multiply every entry.</p>"+we("Adding and scaling",["[4, 0, 2] + [1, 5, 3] = [4+1, 0+5, 2+3] = <b>[5, 5, 5]</b>","3 × [2, −1, 4] = [3×2, 3×(−1), 3×4] = <b>[6, −3, 12]</b>"]),
    code:"const add = (a, b) =>\n  a.map((x, i) => x + b[i]);\nconst scale = (k, a) =>\n  a.map(x => k * x);"},
  {t:"read",html:"<p>A vector with two entries is an <b>arrow</b>: [2, 1] means 2 across, 1 up.</p><p>• <b>a + b</b>: put b's tail on a's tip. The sum runs from the start to where you end up.<br>• <b>k × a</b>: stretch a by k. A negative k flips it round.</p><p>Watch, then drag b around:</p>",widget:"vecplay"},
  {t:"num",q:"Last week you held <b>a</b> shares of three stocks; this week you bought <b>b</b> more. How many shares of the third stock do you have now?",src:"const a = [10, 4, 25];\nconst b = [5, 0, 15];",a:40,hints:[[375,"Add, don't multiply: 25 + 15."]],why:"Add entry by entry:<br>a + b = [10+5, 4+0, 25+15] = [15, 4, 40]<br>Third entry: 40"},
  {t:"read",html:"<p>How long is an arrow? Its two entries are the short sides of a right triangle, so its length is the long side. That's Pythagoras: square each entry, add, take the square root.</p><p>Watch the tiles land:</p>",widget:"pythag"},
  {t:"read",html:"<p>The length of v is written <b>‖v‖</b>.</p>"+we("‖[7, 24]‖",["Square each entry: 7² = 49, 24² = 576","Add: 49 + 576 = 625","Square root: √625 = <b>25</b>"])+"<p>It works in any number of dimensions: ‖[1, 2, 2]‖ = √(1 + 4 + 4) = 3.</p>",
    code:"const length = Math.hypot(...v);"},
  {t:"num",q:"What's the length of [6, 8]?",a:10,hints:[[14,"Not the sum: √(6² + 8²)."]],why:"Square: 6² = 36, 8² = 64<br>Add: 36 + 64 = 100<br>√100 = 10"},
  {t:"gen",n:3}
]},

{id:"la-2",title:"The dot product",skill:"la-dot",steps:[
  {t:"read",html:"<p>The <b>dot product</b> of two vectors: multiply matching entries, then add up the results.</p><p><span class='f'>a · b = a₁b₁ + a₂b₂ + … + aₙbₙ</span></p><p>You've done one at every checkout: quantities · prices = the bill. Watch the till:</p>",widget:"dotzip"},
  {t:"read",html:"<p>Same move, different costume:</p><p>• Portfolio return = <b>weights · returns</b><br>• A weighted average is a dot product whose weights add up to 1.</p>"+we("70% stocks returning 9%, 30% bonds returning 4%",["w · r = 0.7 × 9 + 0.3 × 4","= 6.3 + 1.2 = <b>7.5%</b>"])+we("[1, −2, 3] · [4, 2, −1]",["Multiply pairs: 1×4 = 4, −2×2 = −4, 3×(−1) = −3","Add: 4 − 4 − 3 = <b>−3</b>"]),
    code:"const dot = (a, b) =>\n  a.reduce((s, x, i) =>\n    s + x * b[i], 0);"},
  {t:"num",q:"60% stocks returning 10%, 40% bonds returning 3%. What's the portfolio's return?",src:"const w = [0.6, 0.4];\nconst r = [10, 3];",a:7.2,post:"%",tol:0.01,hints:[[6.5,"That's a plain average. Weight it: 0.6 × 10 + 0.4 × 3."]],why:"Multiply pairs: 0.6 × 10 = 6, 0.4 × 3 = 1.2<br>Add: 6 + 1.2 = 7.2%"},
  {t:"num",q:"What's a · b?",src:"const a = [2, -1, 4];\nconst b = [3, 5, 1];",a:5,hints:[[14,"Multiply matching entries first: 2×3, −1×5, 4×1."]],why:"Multiply pairs: 2×3 = 6, −1×5 = −5, 4×1 = 4<br>Add: 6 − 5 + 4 = 5"},
  {t:"read",html:"<p>The dot product has a picture too. It measures how much two arrows <b>point the same way</b>: a's length times the <b>shadow</b> b casts on a.</p><p>• Same direction: positive<br>• At right angles: exactly 0<br>• Opposite: negative</p><p>Spin b and watch the shadow. (Hold that thought: correlation in Lesson 5 is this same idea, for two lists of returns.)</p>",widget:"dotangle"},
  {t:"choice",q:"Two arrows meet at a <b>right angle</b>. What's their dot product?",opts:["0","1","Negative","It depends on their lengths"],a:0,
    fb:{1:"At a right angle, b casts no shadow on a, so the product is 0, not 1.",2:"Negative means they point in roughly opposite directions.",3:"Length scales the answer, but 0 times anything is still 0."},
    why:"At a right angle, b's shadow on a has length 0<br>a · b = (length of a) × 0 = 0<br>Example: [3, 0] · [0, 2] = 3×0 + 0×2 = 0"},
  {t:"gen",n:3}
]},

{id:"la-3",title:"Matrices: many dot products at once",skill:"la-mat",steps:[
  {t:"read",html:"<p>A <b>matrix</b> is a table of numbers: an array of rows. Multiplying a matrix by a vector takes the dot product of <b>each row</b> with the vector, giving one answer per row.</p>"+we("[[2, 1], [0, 3]] × [5, 4]",["Row 1 · v: 2×5 + 1×4 = 14","Row 2 · v: 0×5 + 3×4 = 12","Result: <b>[14, 12]</b>"])+"<p>Shapes must line up: each row needs as many numbers as the vector has. A 5×3 matrix (5 rows, 3 columns) times a 3-entry vector gives 5 entries.</p>",
    code:"const matVec = (M, v) =>\n  M.map(row => dot(row, v));"},
  {t:"read",html:"<p>Here's why investors care. Each row of <b>R</b> is a scenario, each column an asset, and <b>w</b> is your mix. One multiplication prices <b>every scenario at once</b>.</p><p>Watch the rows get scanned, then slide the mix:</p>",widget:"matscan"},
  {t:"num",q:"Rows are scenarios, columns are stocks and bonds (returns in %). With a 60/40 mix, what's your return in a crash? (Third entry of R × w.)",src:"//          stocks bonds\nconst R = [[25, 2],    // boom\n           [8, 4],     // normal\n           [-30, 6]];  // crash\nconst w = [0.6, 0.4];",a:-15.6,post:"%",tol:0.01,hints:[[-30,"That's stocks alone. Bonds help: 0.6 × −30 + 0.4 × 6."]],why:"Crash row · w:<br>0.6 × −30 = −18<br>0.4 × 6 = 2.4<br>Add: −18 + 2.4 = −15.6%<br>All three rows at once: [15.8, 6.4, −15.6]"},
  {t:"read",html:"<p>A 2×2 matrix can also <b>move the whole plane</b>: it sends every point (x, y) to (ax + by, cx + dy).</p><p>The trick for reading one: <b>column 1 is where [1, 0] lands</b>, and column 2 is where [0, 1] lands. Everything else just follows along. Try the buttons:</p>",widget:"mattrans"},
  {t:"read",html:"<p>That's how spreadsheets, risk systems, 3D graphics and machine learning work in bulk: one matrix of data, one vector of weights, one multiplication. Libraries like NumPy run it in fast native code.</p>"},
  {t:"gen",n:3}
]},

{id:"la-4",title:"Solving two equations",skill:"la-sys",steps:[
  {t:"read",html:"<p>Two unknowns need two equations. Say you split <b>$12,000</b> between stocks (7%) and bonds (2%) and want 5% overall. Call the stocks x and the bonds y:</p><p class='ex'>x + y = 12,000 &nbsp; (all the money)<br>0.07x + 0.02y = 600 &nbsp; (5% of it)</p>"+we("Substitute",["From the first: y = 12,000 − x","Into the second: 0.07x + 0.02 × (12,000 − x) = 600","So 0.05x + 240 = 600, and 0.05x = 360","x = <b>$7,200</b> in stocks, y = $4,800 in bonds"]),
    code:"// x = T × (target − bonds) ÷ (stocks − bonds)\nconst x = 12000 * (5 - 2)\n  / (7 - 2);  // 7200"},
  {t:"read",html:"<p>Each equation is a <b>line</b>: every point on it fits that equation. The answer fits both, so it's where the lines <b>cross</b>.</p><p>Slide the target and watch the crossing move. Then tap <b>Both pay 7%</b>:</p>",widget:"lines2"},
  {t:"read",html:"<p>A second trick, <b>elimination</b>: add or subtract the equations so one unknown cancels out.</p>",widget:"elim"},
  {t:"num",q:"x + y = 20 and x − y = 6. What's x?",a:13,hints:[[20,"Add the two equations: the y's cancel, leaving 2x = 26."]],why:"Add the equations: (x + y) + (x − y) = 20 + 6<br>The y's cancel: 2x = 26<br>x = 13 (and y = 20 − 13 = 7)"},
  {t:"read",html:"<p>Subtracting works too, after scaling one equation so a term matches:</p>"+we("2 shares of A and 3 of B cost $205. 1 of A and 1 of B cost $80.",["Double the second: 2A + 2B = 160","Subtract it from the first: B = 205 − 160 = <b>$45</b>","Then A = 80 − 45 = <b>$35</b>"])+"<p>With more unknowns, the same idea is written as a matrix equation <b>Ax = b</b>, and a library solves it.</p>"},
  {t:"gen",n:3}
]},

{id:"la-5",title:"Diversification in matrix form",skill:"la-cov",steps:[
  {t:"read",html:"<p>Volatility (Unit 8) doesn't simply average. For two assets with correlation ρ:</p><p><span class='f'>σ² = w₁²σ₁² + w₂²σ₂² + 2w₁w₂ρσ₁σ₂</span></p><p>Only when ρ = 1 does that come out as the weighted average. Below 1, one asset's ups partly cancel the other's downs: that's diversification, as arithmetic.</p>"+we("50% in a 20% asset, 50% in a 10% asset, ρ = 0",["w₁²σ₁² = 0.25 × 400 = 100","w₂²σ₂² = 0.25 × 100 = 25","ρ = 0, so the last term is 0","σ = √125 ≈ <b>11.18%</b>, not the 15% average"])},
  {t:"read",html:"<p>Watch it live. The orange line is jumpy stocks, the blue is calm bonds, and the thick green line is your mix.</p><p>Drag the correlation down and the mix smooths out. Tap <b>Market shock!</b> to see who takes the hit.</p>",widget:"wobble"},
  {t:"num",q:"50% stocks (16% volatility), 50% bonds (6%), correlation 0. What's the portfolio's volatility? (2 decimals)",a:8.54,post:"%",tol:0.02,hints:[[11,"That's the weighted average, true only when ρ = 1."]],why:"0.5² × 16² = 0.25 × 256 = 64<br>0.5² × 6² = 0.25 × 36 = 9<br>ρ = 0, so no third term<br>√(64 + 9) = √73 ≈ 8.54%, well below the 11% average"},
  {t:"read",html:"<p>More assets, more cancelling. With N <b>uncorrelated</b> assets of the same volatility σ, held in equal amounts:</p><p><span class='f'>portfolio σ = σ ÷ √N</span></p>"+we("36 uncorrelated assets, each 12%",["√36 = 6","12 ÷ 6 = <b>2%</b>"])+"<p>That's why a fund of hundreds of stocks is far calmer than any one of them. Real stocks are partly correlated, so the drop stops short of this.</p>"},
  {t:"read",html:"<p>For many assets, keep every pair in a <b>covariance matrix Σ</b>: each asset's variance σ² on the diagonal, and ρσᵢσⱼ for each pair off it. Stocks 16%, bonds 6%, gold 15%:</p><table class='cm'><tr><th></th><th>Stocks</th><th>Bonds</th><th>Gold</th></tr><tr><th>Stocks</th><td class='dg'>256</td><td>19.2</td><td class='ng'>−24</td></tr><tr><th>Bonds</th><td>19.2</td><td class='dg'>36</td><td>27</td></tr><tr><th>Gold</th><td class='ng'>−24</td><td>27</td><td class='dg'>225</td></tr></table><p>Blue: variances (16² = 256). Red: a negative pair, which hedges. It's symmetric: stocks-with-bonds equals bonds-with-stocks.</p><p>Then portfolio variance is a matrix sandwich, <span class='f'>σ² = wᵀ Σ w</span>: Σ × w (a vector), then a dot product with w. The two-asset formula above is exactly this, written out.</p>",
    code:"const variance =\n  dot(w, matVec(Sigma, w));\nconst vol = Math.sqrt(variance);"},
  {t:"gen",n:3}
]}

]},


{id:"cf",title:"Corporate finance",blurb:"How companies decide: the cost of capital (WACC), project cash flows, ranking projects, debt and leverage, and paying shareholders.",lessons:[

{id:"cf-1",title:"The cost of capital",skill:"cf-wacc",steps:[
  {t:"read",html:"<p>Every company is always asking one question: <b>is this worth doing?</b> A new store, a robot, a takeover. This unit is the toolkit managers (and the analysts who judge them) use to answer it.</p><p><b>What does money cost a company? Which cash flows count? How do you choose between projects? How much should it borrow? How should it hand profits back?</b></p>"},
  {t:"read",html:"<p>A company is funded by <b>equity</b> (shareholders) and <b>debt</b> (lenders). Each wants a return. The blended cost is the <b>weighted average cost of capital</b>:</p><p><span class='f'>WACC = E/V × r<sub>E</sub> + D/V × r<sub>D</sub> × (1 − t)</span></p><p>V = E + D. The (1 − t) is there because interest is tax-deductible, so debt costs less than its rate.</p>"+we("65% equity at 11%, 35% debt at 6%, tax rate 20%",["Debt after tax: 6% × (1 − 0.20) = 4.8%","Equity part: 0.65 × 11 = 7.15","Debt part: 0.35 × 4.8 = 1.68","WACC = 7.15 + 1.68 = <b>8.83%</b>"]),
    code:"const wacc = (E / V) * rE\n  + (D / V) * rD * (1 - tax);"},
  {t:"read",html:"<p>The WACC is a <b>hurdle</b>: a project as risky as the company must return at least this much, or it destroys value. Slide the funding mix and watch the bar move.</p><p>(A project riskier than the company's average needs a higher hurdle of its own.)</p>",widget:"wacc"},
  {t:"num",q:"A company is 70% equity costing 10% and 30% debt costing 5% before tax. The tax rate is 25%. What's the WACC?",a:8.13,post:"%",tol:0.01,hints:[[8.5,"Use the after-tax cost of debt: 5% × 0.75 = 3.75%."]],why:"Debt after tax: 5% × (1 − 0.25) = 3.75%<br>Equity part: 0.7 × 10 = 7<br>Debt part: 0.3 × 3.75 = 1.125<br>WACC = 7 + 1.125 = 8.125%"},
  {t:"read",html:"<p>The weights use <b>market values</b>: what the shares and debt are worth today, not what's on the balance sheet.</p>"+we("30 million shares at $25, plus $250 million of debt",["Equity: 30M × $25 = $750M","Total: $750M + $250M = $1,000M","Equity share: 750 ÷ 1,000 = <b>75%</b> (debt 25%)"])},
  {t:"read",html:"<p>Where does r<sub>E</sub> come from? A common answer is <b>CAPM</b>:</p><p><span class='f'>r<sub>E</sub> = risk-free + β × market risk premium</span></p><p><b>β</b> (beta) measures how much a stock swings with the market: 1 is average, 1.5 swings 50% more, 0.5 half as much. More swing, more risk, higher required return. Drag β:</p>",widget:"beta"},
  {t:"read",html:we("Risk-free 2%, β = 0.9, market risk premium 7%",["Only the premium is scaled by β: 0.9 × 7 = 6.3","Add the risk-free rate: 2 + 6.3 = <b>8.3%</b>"])},
  {t:"num",q:"Risk-free 3.5%, β = 1.2, market risk premium 5.5%. What's the cost of equity?",a:10.1,post:"%",tol:0.01,hints:[[10.8,"Only the premium is multiplied by β: 3.5 + 1.2 × 5.5."]],why:"β × premium: 1.2 × 5.5 = 6.6<br>Add the risk-free rate: 3.5 + 6.6 = 10.1%"},
  {t:"gen",n:3}
]},

{id:"cf-2",title:"Project cash flows",skill:"cf-cash",steps:[
  {t:"read",html:"<p>To value a project, discount its <b>free cash flow</b>: the cash it actually generates, after taxes and investment.</p><p><span class='f'>FCF = EBIT × (1 − t) + depreciation − capital spending − rise in working capital</span></p><p>EBIT is profit before interest and tax. Depreciation is added back because no cash leaves. Working capital is cash tied up in inventory and unpaid bills. Watch it build, then change the capital spending:</p>",widget:"fcfwf"},
  {t:"num",q:"A project's EBIT after 25% tax is $300k. Depreciation is $60k, capital spending $100k, and working capital rises $20k. What's its free cash flow, in $k?",a:240,pre:"$",hints:[[300,"Add depreciation, then subtract capex and working capital."],[360,"Subtract the capex and working capital too."]],why:"Start: 300<br>Add back depreciation: 300 + 60 = 360<br>Subtract capex: 360 − 100 = 260<br>Subtract working capital: 260 − 20 = $240k"},
  {t:"read",html:"<p>Depreciation spreads a purchase's cost over its life. <b>Straight-line</b>: (cost − resale value) ÷ years. It isn't cash, but it cuts taxable income, so it saves real tax: the <b>depreciation tax shield</b>.</p>"+we("A $80,000 machine, 6 years, sells for $8,000 at the end",["(80,000 − 8,000) ÷ 6 = <b>$12,000</b> a year"])+we("Depreciation of $40,000 a year at a 26% tax rate",["Tax saved = 40,000 × 26% = <b>$10,400</b> a year"]),
    code:"const dep = (cost - salvage) / years;\nconst shield = dep * tax;"},
  {t:"read",html:"<p>Only <b>incremental</b> cash flows count: the ones that change because you do the project.</p><p>• <b>Sunk costs</b> (already spent): ignore.<br>• <b>Opportunity costs</b> (what you give up): count.<br>• <b>Side effects</b> (sales you steal from yourself): count.<br>• <b>Financing</b> (interest): leave out. The WACC already charges for it.</p><p>Sort these:</p>",widget:"sorter"},
  {t:"gen",n:3}
]},

{id:"cf-3",title:"Choosing projects",skill:"cf-rank",steps:[
  {t:"read",html:"<p>Unit 9 introduced NPV and IRR. Companies use three rules, and they can disagree:</p><p>• <b>NPV</b>: dollars of value added at the cost of capital. The best rule.<br>• <b>IRR</b>: the rate where NPV = 0. Easy to compare, but ignores size.<br>• <b>Payback</b>: years to earn the cost back. Simple, but blind to everything after.</p><p>Watch a payback race:</p>",widget:"payrace"},
  {t:"read",html:"<p>Payback with steady cash is one division. With uneven cash, add years until you're nearly there, then take a fraction of the next year.</p>"+we("Costs $90k, returns $30k a year",["90 ÷ 30 = <b>3 years</b>"])+we("Costs $60k, returns $25k, $25k, $40k",["After 2 years: 25 + 25 = $50k","Still need 60 − 50 = $10k of year 3's $40k","2 + 10 ÷ 40 = <b>2.25 years</b>"])},
  {t:"num",q:"Project B costs $1,000 and pays $100, $300, then $1,050. What's its payback period, in years?",a:2.57,tol:0.01,hints:[[3,"After 2 years it's recovered $400. It needs $600 of year 3's $1,050."]],why:"After 2 years: 100 + 300 = $400<br>Still need 1,000 − 400 = $600 of year 3's $1,050<br>2 + 600 ÷ 1,050 ≈ 2.57 years"},
  {t:"read",html:"<p>Now NPV. Two $1,000 projects: A pays back fast ($1,000, $200, $50), B pays later ($100, $300, $1,050). Slide the discount rate and watch them swap places:</p>",widget:"npvprof"},
  {t:"read",html:we("Costs $1,500, pays $900 in year 1 and $800 in year 2, at 6%",["Year 1: 900 ÷ 1.06 = 849.06","Year 2: 800 ÷ 1.06² = 800 ÷ 1.1236 = 712.00","NPV = −1,500 + 849.06 + 712.00 = <b>$61.06</b>"])+"<p>The <b>profitability index</b> is the ratio version: PV of the cash flows ÷ cost. Above 1 means positive NPV.</p>"+we("PV of $330k for a cost of $300k",["330 ÷ 300 = <b>1.10</b>"])},
  {t:"choice",q:"The cost of capital is 8%. A has the higher IRR (20% vs 15%); B has the higher NPV ($183 vs $137). You can do only one. Which?",opts:["B: the higher NPV","A: the higher IRR","A: it pays back faster"],a:0,fb:{1:"IRR is a rate. NPV is the value added in dollars, which is what you want most of.",2:"Payback ignores B's big final year."},why:"Pick by NPV at your cost of capital: B adds $183 vs $137<br>IRR is a rate, not an amount of value<br>(Above about 11%, A would win.)"},
  {t:"gen",n:3}
]},

{id:"cf-4",title:"Debt and leverage",skill:"cf-lev",steps:[
  {t:"read",html:"<p>“Leverage” is a good name: debt works like a lever. Shareholders keep everything assets earn above the cost of debt, so the excess gets magnified. Ignoring taxes:</p><p><span class='f'>ROE = ROA + (ROA − r<sub>D</sub>) × D/E</span></p><p>Watch the plank, then add debt and hit <b>Bad year</b>:</p>",widget:"lever",code:"const roe = roa + (roa - rD) * (D / E);"},
  {t:"read",html:we("Assets earn 9%, debt costs 4%, D/E = 2",["Spread: 9 − 4 = 5","Magnified: 5 × 2 = 10","ROE = 9 + 10 = <b>19%</b>"])+we("Bad year: assets earn 3%, debt costs 7%, D/E = 1.5",["Spread: 3 − 7 = −4","Magnified: −4 × 1.5 = −6","ROE = 3 − 6 = <b>−3%</b>"])},
  {t:"num",q:"Assets earn only 2%, debt costs 5%, D/E = 1. What's the return on equity? (Type − if negative.)",a:-1,post:"%",hints:[[2,"Leverage works against you here: (2 − 5) × 1 = −3."]],why:"Spread: 2 − 5 = −3<br>Magnified: −3 × 1 = −3<br>ROE = 2 − 3 = −1%"},
  {t:"read",html:"<p>So how much debt? <b>Modigliani–Miller</b>: with no taxes and no bankruptcy costs, it doesn't matter. Debt is cheaper, but it makes equity riskier by exactly enough to cancel out.</p><p>Real life adds two forces:</p><p>• <b>Tax shield</b>: interest is deductible, so debt saves tax.<br>• <b>Distress costs</b>: too much debt risks missed payments, nervous customers and bankruptcy.</p><p>Find the balance:</p>",widget:"tradeoff"},
  {t:"read",html:"<p>Two numbers to watch:</p>"+we("$40M of debt at 7%, tax rate 26%",["Interest: 40 × 7% = $2.8M","Tax saved: 2.8 × 26% = <b>$0.728M</b> a year"])+we("EBIT $36M, interest $12M",["<b>Interest coverage</b> = EBIT ÷ interest","36 ÷ 12 = <b>3×</b>. Lenders get nervous below about 2–3×."])},
  {t:"gen",n:3}
]},

{id:"cf-5",title:"Paying shareholders",skill:"cf-pay",steps:[
  {t:"read",html:"<p>Profit not reinvested can go back to shareholders two ways:</p><p>• <b>Dividends</b>: cash to every shareholder.<br>• <b>Buybacks</b>: the company buys some of its own shares and cancels them.</p><p>Ignoring taxes, they're worth the same: the cash leaves either way, and the company is worth that much less. See for yourself:</p>",widget:"buyback"},
  {t:"read",html:"<p>The ratios you'll see quoted:</p>"+we("Dividend $1.20 a year, share price $48",["<b>Dividend yield</b> = dividend ÷ price","1.20 ÷ 48 = <b>2.5%</b>"])+we("Net income $300M, dividends $90M",["<b>Payout ratio</b> = dividends ÷ earnings","90 ÷ 300 = <b>30%</b>; the other 70% is reinvested"])+we("Net income $90M, 30M shares; a $60M buyback at $40",["Shares bought: 60 ÷ 40 = 1.5M","Shares left: 30 − 1.5 = 28.5M","EPS: 90 ÷ 28.5 = <b>$3.16</b>, up from $3.00"]),
    code:"const newShares =\n  shares - spent / price;\nconst eps = netIncome / newShares;"},
  {t:"num",q:"A company has $100M of net income and 50M shares. It spends $200M buying back shares at $50 each. What's the new EPS?",a:2.17,pre:"$",tol:0.005,hints:[[2,"That's before. $200M ÷ $50 = 4M shares fewer."],[2.22,"That's at $40 a share. At $50, only 4M shares are bought."]],why:"Shares bought: 200 ÷ 50 = 4M<br>Shares left: 50 − 4 = 46M<br>EPS: 100 ÷ 46 ≈ $2.17, up from $2.00"},
  {t:"read",html:"<p>Higher EPS doesn't mean shareholders gained: the company also has $200M less cash. Real differences come from:</p><p>• <b>Taxes</b>: in Canada, eligible dividends get a dividend tax credit; buybacks create capital gains only for those who sell.<br>• <b>Signals</b>: cutting a dividend is read as bad news.<br>• <b>Flexibility</b>: buybacks are easier to stop.</p>"},
  {t:"gen",n:3}
]}

]},


{id:"est",title:"Estate planning and wills",blurb:"What happens to your money when you die: wills, taxes at death, probate, homes and cottages, and fair shares (Canadian rules, Ontario examples).",lessons:[

{id:"est-1",title:"Why a will matters",skill:"est-will",steps:[
  {t:"read",html:"<p>Everything you've saved in this course ends up somewhere. Without a plan, the province, the tax rules and the courts decide where, and the result can surprise your family.</p><p><b>Who gets your money without a will? What's taxed when you die? How do you skip probate? What about the cottage? And how do you split things fairly?</b></p><p>Canadian rules, with Ontario as the example. General information, not legal advice.</p>"},
  {t:"read",html:"<p>A <b>will</b> says who gets what, names an <b>executor</b> (in Ontario, the estate trustee) to carry it out, and names a <b>guardian</b> for minor children.</p><p>Without one, you die <b>intestate</b> and provincial rules decide. Ontario's:</p><p>• Married spouse, no children: the spouse gets everything.<br>• Spouse and children: the spouse gets the first <b>$350,000</b>, then half the rest (one child) or a third (two or more). The children share what's left.<br>• <b>Common-law partners get nothing</b> automatically.</p><p>Watch where the money goes, then flip to common-law:</p>",widget:"flowwill"},
  {t:"read",html:we("No will: $1,000,000 estate, a married spouse and one child",["The spouse gets the first $350,000","The rest: 1,000,000 − 350,000 = $650,000","One child, so the spouse gets half of it: $325,000","Spouse: 350,000 + 325,000 = <b>$675,000</b>; the child gets <b>$325,000</b>"])+"<p>With two or more children, the spouse gets a third of the rest instead, and the children split the other two thirds.</p>",
    code:"const share = kids === 1 ? 1/2 : 1/3;\nconst spouse = 350000\n  + (estate - 350000) * share;"},
  {t:"num",q:"No will, Ontario. A $950,000 estate, a married spouse and two children. How much does the spouse get?",a:550000,pre:"$",hints:[[316666.67,"The spouse gets $350,000 first."],[350000,"Plus a third of the remaining $600,000."]],why:"The spouse gets the first $350,000<br>The rest: 950,000 − 350,000 = $600,000<br>Two children, so the spouse gets a third: $200,000<br>Spouse: 350,000 + 200,000 = $550,000 (each child gets $200,000)"},
  {t:"read",html:"<p>Also part of an estate plan: <b>powers of attorney</b>, for property and for personal care. They name who decides for you if you're alive but can't decide yourself, after a stroke, say. A will does nothing until you die.</p>"},
  {t:"gen",n:3}
]},

{id:"est-2",title:"Taxes at death",skill:"est-tax",steps:[
  {t:"read",html:"<p>Canada has no inheritance tax, but your <b>final tax return</b> can be large:</p><p>• <b>Deemed disposition</b>: you're treated as selling everything at market value. Half of each capital gain is taxable.<br>• <b>RRSPs and RRIFs</b>: the whole balance counts as income that year, often at top rates.<br>• <b>TFSAs</b>: pass tax-free.</p><p>Leaving things to a <b>spouse</b> defers the tax: RRSPs roll into their plan and gains carry over. Watch the bites:</p>",widget:"finaltax"},
  {t:"read",html:we("Shares cost $80,000 and are worth $230,000 at death; 48% tax rate",["Gain: 230,000 − 80,000 = $150,000","Half is taxable: $75,000","Tax: 75,000 × 48% = <b>$36,000</b>"])+we("A $250,000 RRIF left to adult children, taxed at about 42% on average",["All of it is income: 250,000 × 42% = <b>$105,000</b>"])},
  {t:"num",q:"Your non-registered shares have a $300,000 gain at death. Half is taxable, at 50%. How much tax?",a:75000,pre:"$",hints:[[150000,"Only half of the gain is taxable."]],why:"Half is taxable: 300,000 × ½ = $150,000<br>Tax: 150,000 × 50% = $75,000"},
  {t:"gen",n:3}
]},

{id:"est-3",title:"Probate and beneficiaries",skill:"est-prob",steps:[
  {t:"read",html:"<p><b>Probate</b> is the court confirming the will and the executor. Provinces charge a fee or tax on assets that pass through the estate. Ontario's estate administration tax: nothing on the first $50,000, then <b>1.5%</b>.</p>"+we("A $700,000 estate goes through probate",["The first $50,000 is free: 700,000 − 50,000 = $650,000","1.5% of that: 650,000 × 0.015 = <b>$9,750</b>"]),
    code:"const probate = 0.015\n  * Math.max(0, estate - 50000);"},
  {t:"read",html:"<p>Some assets <b>skip the estate</b>, and so skip probate:</p><p>• RRSPs, RRIFs, TFSAs and life insurance with a <b>named beneficiary</b>.<br>• Property held <b>jointly with right of survivorship</b> (common for spouses).</p><p>They're paid out faster and stay private, too: a probated will becomes a public record. Move the accounts across:</p>",widget:"lanes"},
  {t:"num",q:"$400,000 of your assets goes through your estate; the rest has named beneficiaries. What's Ontario's probate tax?",a:5250,pre:"$",hints:[[6000,"The first $50,000 is free."]],why:"The first $50,000 is free: 400,000 − 50,000 = $350,000<br>1.5% of that: 350,000 × 0.015 = $5,250"},
  {t:"read",html:"<p>Be careful with tricks to dodge probate. Adding an adult child as joint owner of your accounts can expose the money to their creditors or divorce, and cause fights among siblings. Saving 1.5% isn't worth that. Get advice.</p>"},
  {t:"gen",n:3}
]},

{id:"est-4",title:"Homes, cottages and the tax bill",skill:"est-home",steps:[
  {t:"read",html:"<p>Your <b>principal residence</b> is usually exempt from capital gains tax. A family can designate one property per year.</p><p>A <b>cottage</b> that isn't designated is taxed like any other gain at death: half the gain is taxable. <b>Capital improvements</b> (a new roof, an addition) add to the cost base and shrink the gain, so keep the receipts. Watch the gain turn into a tax bill:</p>",widget:"cottagetax"},
  {t:"read",html:we("Cottage bought for $250,000, $40,000 of improvements, worth $720,000; 53% tax rate",["Cost base: 250,000 + 40,000 = $290,000","Gain: 720,000 − 290,000 = $430,000","Half is taxable: $215,000","Tax: 215,000 × 53% = <b>$113,950</b>"])},
  {t:"num",q:"A cottage worth $700,000 at death was bought for $200,000, with $50,000 of improvements. Half the gain is taxable, at 50%. How much tax is owed?",a:112500,pre:"$",hints:[[225000,"Only half the gain is taxable. Then apply 50%."],[125000,"Improvements add to the cost base: subtract the $50,000 too."]],why:"Cost base: 200,000 + 50,000 = $250,000<br>Gain: 700,000 − 250,000 = $450,000<br>Half is taxable: $225,000<br>Tax: 225,000 × 50% = $112,500"},
  {t:"read",html:"<p>Own a home and a cottage? Only one can be the principal residence for a given year, so pick the one with the bigger <b>gain per year</b>.</p>"+we("Home: $300,000 gain over 20 years. Cottage: $280,000 gain over 10 years.",["Home: 300,000 ÷ 20 = $15,000 a year","Cottage: 280,000 ÷ 10 = $28,000 a year","Designate the <b>cottage</b> for the years you owned both"])+"<p>Another common fix: a <b>last-to-die life insurance</b> policy sized to pay the tax, so the family doesn't have to sell.</p>"},
  {t:"gen",n:3}
]},

{id:"est-5",title:"Fair shares and gifts",skill:"est-share",steps:[
  {t:"read",html:"<p><b>Equal isn't always simple.</b> If one child gets the cottage, count its value toward their share and top up the others with cash.</p>"+we("A $2,100,000 estate, 3 children; child 1 gets the $500,000 cottage",["Equal share: 2,100,000 ÷ 3 = $700,000","Child 1: cottage $500,000 + cash 700,000 − 500,000 = <b>$200,000</b>","Children 2 and 3: $700,000 each"])},
  {t:"read",html:"<p>The trap: accounts with different tax. An RRSP and a TFSA with the same balance aren't worth the same, because the RRSP is taxed at death and the TFSA isn't. Watch:</p>",widget:"fairsplit"},
  {t:"num",q:"Your estate is $1,500,000 in total, including a $400,000 cottage going to one of your 3 children. To keep things equal, how much cash should that child get on top of the cottage?",a:100000,pre:"$",hints:[[500000,"That's the full equal share. The cottage counts toward it."]],why:"Equal share: 1,500,000 ÷ 3 = $500,000<br>The cottage counts toward it: 500,000 − 400,000 = $100,000 in cash"},
  {t:"read",html:"<p><b>Gifts while alive</b>: Canada has no gift tax. Cash gifts to adult children are simply tax-free, and you get to see them used. But giving away property that has grown in value counts as selling it, so you pay tax on the gain.</p>"+we("You give your daughter shares you bought for $15,000, now worth $45,000",["Treated as a sale: gain 45,000 − 15,000 = $30,000","Half is taxable: <b>$15,000</b> on your return"])+"<p>Gifts to a spouse or minor child can trigger <b>attribution rules</b>, taxing the income back to you. Review your will and beneficiaries after big changes: marriage, separation, children, a move.</p>"},
  {t:"gen",n:3}
]}

]},


{id:"mix",title:"Mixed review",blurb:"Questions drawn from across the course, weighted toward the skills you miss most. Replay these any time.",lessons:[

{id:"mix-1",title:"Core maths",skill:"mix-core",steps:[
  {t:"read",html:"<p>Real problems don't tell you which unit they're from. Picking the method yourself is the real skill, and mixing topics is how you practise it. (It also makes memories stick far better than doing one topic at a time.)</p><p>Every mixed question shows the unit it came from, and <b>Stuck? Show me how</b> takes you back to that unit's explanation.</p><p>A four-step habit for any problem:</p>"+we("Your rent rose from $1,850 to $2,035. By what percent?",["<b>Spot the type</b>: a before and an after, so it's a percent change","<b>Set it up</b>: change ÷ before = (2,035 − 1,850) ÷ 1,850","<b>Work it out</b>: 185 ÷ 1,850 = 0.10 = <b>10%</b>","<b>Sanity check</b>: 10% of 1,850 is 185, and 1,850 + 185 = 2,035 ✓"])},
  {t:"read",html:"<p>Practise step 1 on its own. This round mixes percentages, growth, algebra, logs, series, functions, exponents, Big-O and linear algebra. Which tool does each problem need?</p>",widget:"whichtool"},
  {t:"read",html:"<p>Questions aren't drawn evenly. Topics you've <b>missed</b>, or that are <b>due for review</b>, come up more often. This wheel is built from your own answers so far. Spin it:</p>",widget:"wheel",
    code:"// weight per skill\nconst w = 1 + 4 * missRate\n  + (isDue ? 1 : 0)\n  + (justMissed ? 1 : 0);"},
  {t:"gen",n:8}
]},

{id:"mix-2",title:"Probability and risk",skill:"mix-risk",steps:[
  {t:"read",html:"<p>This round mixes probability and expected value, statistics, Bayes, Monte Carlo, risk and return, and behavioural finance.</p><p>Before computing anything, ask: is this a <b>probability</b>, an <b>average</b>, a <b>spread</b>, or an <b>update</b> to a belief?</p>"+we("A coin-flip bet: heads you win $10, tails you lose $6. Worth playing?",["<b>Spot the type</b>: an average payoff, so expected value","<b>Set it up</b>: 0.5 × 10 + 0.5 × (−6)","<b>Work it out</b>: 5 − 3 = <b>+$2</b> a flip on average","<b>Sanity check</b>: you win more than you lose at even odds, so positive makes sense ✓"])},
  {t:"read",html:"<p>Which tool does each problem need?</p>",widget:"whichtool"},
  {t:"gen",n:8}
]},

{id:"mix-3",title:"Investing",skill:"mix-invest",steps:[
  {t:"read",html:"<p>This round mixes time value of money, bonds, options, funds and fees, financial statements, valuing stocks, currencies and corporate finance.</p><p>Most of these come back to one idea: <b>money now vs. money later, at some rate</b>. Find the cash flows and the rate first.</p>"+we("You're promised $5,000 in 4 years. At 6%, what's it worth today?",["<b>Spot the type</b>: money later, valued now, so present value","<b>Set it up</b>: 5,000 ÷ 1.06⁴","<b>Work it out</b>: 1.06⁴ = 1.2625, so 5,000 ÷ 1.2625 = <b>$3,960.47</b>","<b>Sanity check</b>: less than $5,000, as money later should be ✓"])},
  {t:"read",html:"<p>Which tool does each problem need?</p>",widget:"whichtool"},
  {t:"gen",n:8}
]},

{id:"mix-4",title:"Money and taxes",skill:"mix-money",steps:[
  {t:"read",html:"<p>This round mixes taxes and registered accounts, mortgages, retirement, budgeting and debt, credit cards, rent vs. buy, insurance, RESP/FHSA/RDSP, withdrawals and estates.</p><p>Watch for the tax angle: is this taxed as <b>income</b>, as a <b>capital gain</b>, or <b>not at all</b>?</p>"+we("You take $8,000 out of your RRSP. Your marginal rate is 30%. How much tax?",["<b>Spot the type</b>: RRSP withdrawals are income, at your marginal rate","<b>Set it up</b>: 8,000 × 30%","<b>Work it out</b>: <b>$2,400</b>","<b>Sanity check</b>: not a capital gain, so no halving; and a TFSA withdrawal would be $0 ✓"])},
  {t:"read",html:"<p>Which tool does each problem need?</p>",widget:"whichtool"},
  {t:"gen",n:8}
]},

{id:"mix-5",title:"Everything, weighted to your misses",skill:"mix-all",steps:[
  {t:"read",html:"<p>The whole course in one round. Questions come from any skill you've learned, picked more often the more you've missed it.</p><p>Here's your wheel for the whole course. The biggest slices are where the next questions will most likely come from:</p>",widget:"wheel"},
  {t:"read",html:"<p>A warm-up from every corner of the course:</p>",widget:"whichtool"},
  {t:"read",html:"<p>Replay this lesson whenever you like. Every answer also updates the review schedule of the skill it came from, so the wheel keeps reshaping around you.</p>"},
  {t:"gen",n:10}
]}

]}
];

/* ---------- mixed review: skills that draw from other units' skills ---------- */
/* app.js picks which member skill to use (weighted toward misses); these gens pick uniformly, for tests. */
[["mix-core","Mixed: core maths",["pct","grow","alg","log","sum","fn","exp","bigo","la"]],
 ["mix-risk","Mixed: probability and risk",["prob","stat","bayes","mc","rr","beh"]],
 ["mix-invest","Mixed: investing",["tvm","bond","opt","fund","fs","val","fx","cf"]],
 ["mix-money","Mixed: money and taxes",["tax","mort","ret","debt","cc","rb","ins","gov","wd","est"]],
 ["mix-all","Mixed: everything",null]].forEach(function(m){
  var ids=[];
  UNITS.forEach(function(u){if(u.id!=="mix"&&(!m[2]||m[2].indexOf(u.id)>=0))u.lessons.forEach(function(l){if(ids.indexOf(l.skill)<0)ids.push(l.skill)})});
  SKILLS[m[0]]={name:m[1],mix:ids,gens:[function(){var id=pick(ids),g=SKILLS[id].gens,s=pick(g)();s.sub=id;return s}]};
});

var MT=(typeof globalThis!=="undefined"?globalThis:window).MT||{};
MT.UNITS=UNITS;MT.SKILLS=SKILLS;MT.util={money:money,fmt:fmt,pct:pct,signed:signed,shuffle:shuffle,r2:r2};
(typeof globalThis!=="undefined"?globalThis:window).MT=MT;
})();
