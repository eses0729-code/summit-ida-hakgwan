/* academy.js — 학원 진도(방학 진도) · 숙제 (2026-12-26). 직원 화면과 학생 앱이 같이 쓴다. exams.js 뒤에 읽는다.
   원장 «인강 말고 학원으로 대체하는 학생들 있으니까 학원진도 넣도록 해줘. 방학진도와 숙제.»
   ★ 문서는 시험 · 수행과 같은 progress/{sid}__exam — ac:{학원 수업}, hw:{숙제}. 학생 · 직원이 다 쓴다(규칙 변경 없음).
     ac = {s:과목, nm:학원 · 선생님, bk:교재, k:겨울방학|여름방학|학기 중, from, to, dw:{월:1}, u:{단원:{t,d:학원 일정표 날짜,o,s:0|1 배움|2 복습까지,ld}}, lg:{날짜:{t:나간 진도}}, at:넣은 날}
     hw = {a:수업, s, nm, t:내용, g:내준 날, d:낼 날, m:done|part|miss}   · acNo:1 = 학원에 안 다닌다고 함
   ★ 적는 사람은 학생이다(원장 2026-12-26 «다른 학원도 있으니까 학생들이 직접 하도록 하자») — 단과 수업일지에서 보내는 길은 두지 않는다. 대신 안 적은 날을 이틀 동안 알리고, 2주 비면 원장 · 멘토에게 알린다.
   ★ 진도 속도는 학원이 정한다. 단원 앞에 날짜가 있으면 그 날짜, 없으면 기간에 고르게 나눈 «어림»이고 그렇게 밝힌다.
   ★ 배운 것과 복습한 것을 가른다 — 학원을 듣는 학생이 가장 잘 밀리는 것이 복습이다. */
const AC=(function(){
const {E,add,diff,mon,md,mdw,isD,uid,dday,DW,chip,live,modal,V,num,focused,refocus,SUBS}=EX._;
const KD=["겨울방학","여름방학","학기 중"], DAY=["월","화","수","목","금","토","일"];
const courses=x=>live((x||{}).ac).filter(a=>isD(a.from)).sort((a,b)=>a.from<b.from?-1:1), units=a=>live(a.u).sort((p,q)=>(p.o||0)-(q.o||0));
const on=(a,t)=>a.from<=t&&(!isD(a.to)||a.to>=t), homes=x=>live((x||{}).hw).filter(h=>h.t).map(h=>Object.assign(h,{d:isD(h.d)?h.d:""})).sort((p,q)=>(p.d||"9")<(q.d||"9")?-1:1);
const days=a=>DAY.filter(d=>(a.dw||{})[d]);
/* 다음 수업 날 — 숙제 낼 날의 기본값 */
function nextDay(dw,d){ if(!dw.length) return ""; for(let i=1;i<=7;i++){ const n=add(d,i); if(dw.includes(DW[new Date(n+"T00:00").getDay()])) return n; } return ""; }
/* 계획 — 날짜가 적힌 단원은 그 날짜, 아니면 기간에 고르게 */
function planned(a){ const U=units(a), N=U.length, span=isD(a.to)?diff(a.to,a.from):0; return U.map((u,i)=>Object.assign(u,{pd:isD(u.d)?u.d:span>0?add(a.from,Math.round(span*(i+1)/N)):"",est:!isD(u.d)})); }
function stat(a,t){ const U=planned(a), n=U.length, le=U.filter(u=>+u.s>=1).length, rv=U.filter(u=>+u.s>=2).length, pl=U.filter(u=>u.pd&&u.pd<=t).length; return {U,n,le,rv,pl,est:U.some(u=>u.est),gap:pl-le,back:le-rv}; }
function weekUnits(a,w){ const e=add(w,6); return planned(a).filter(u=>+u.s<1&&u.pd&&u.pd<=e).slice(0,4); }
/* 그 날 수업을 적었나 — 나간 진도나 그 날 받은 숙제 */
const wrote=(x,a,d)=>!!((a.lg||{})[d]||{}).t||homes(x).some(h=>h.a===a.id&&h.g===d);
const born=a=>isD(a.at)&&a.at>a.from?a.at:a.from, isDay=(a,d)=>!!(a.dw||{})[DW[new Date(d+"T00:00").getDay()]];
/* 이틀 안에 지나간 수업 가운데 아직 안 적은 가장 가까운 날 */
function missed(x,a,t){ for(const n of [1,2]){ const d=add(t,-n); if(d>=born(a)&&on(a,d)&&isDay(a,d)) return wrote(x,a,d)?"":d; } return ""; }
const MK=[["done","끝냈다"],["part","조금 했다"],["miss","못 했다"]];
const late=(h,t)=>!h.m&&h.d&&h.d<t;

function hwHTML(h,c,t,mini){ const n=h.d?diff(h.d,t):null; return `<div class="ac-h${h.m?" m-"+h.m:""}${late(h,t)?" late":""}"><span class="ex-dd${!h.m&&n!=null&&n<=1?" hot":""}">${h.m?MK.find(k=>k[0]===h.m)[1]:n==null?"날짜 없음":n===0?"오늘까지":n<0?`${-n}일 지남`:n===1?"내일까지":`${md(h.d)}까지`}</span><div class="x">${chip(h.s)} <b>${E(h.t)}</b><small>${E(h.nm||"")}${h.g?`${h.nm?" · ":""}${md(h.g)} 내줌`:""}${h.ab?" · 결석한 날 숙제":""}</small></div><span class="mk" role="group" aria-label="숙제 기록">${MK.map(([k,l])=>`<button type="button" data-x="hm" data-id="${E(h.id)}" data-k="${k}" class="${k}${h.m===k?" on":""}" aria-pressed="${h.m===k}">${l}</button>`).join("")}</span>${mini?"":`<button type="button" class="ed" data-x="he" data-id="${E(h.id)}" aria-label="숙제 고치기">✎</button>`}</div>`; }
function courseHTML(a,c,t){ const S=stat(a,t), L=Object.entries(a.lg||{}).filter(([,v])=>v&&v.t).sort((p,q)=>p[0]<q[0]?1:-1), act=on(a,t);
  let h=`<div class="ex-e ac"><div class="ex-et">${chip(a.s)}<b>${E(a.nm||"학원")}</b>${a.k?`<span class="ac-k">${E(a.k)}</span>`:""}<small>${mdw(a.from)}${isD(a.to)?" ~ "+mdw(a.to):" 부터"}${days(a).length?" · "+days(a).join(" "):""}${a.bk?" · "+E(a.bk):""}</small><span class="ex-ac">${act?`<button type="button" class="go" data-x="cl" data-id="${E(a.id)}">수업 기록</button>`:""}<button type="button" data-x="ce" data-id="${E(a.id)}">고치기</button>${c.people?`<button type="button" data-x="cp" data-id="${E(a.id)}">다른 학생에게도</button>`:""}</span></div>`;
  if(S.n){ const g=S.gap; h+=`<div class="ac-b" role="img" aria-label="${S.n}단원 가운데 ${S.le}단원 배움, ${S.rv}단원 복습"><i style="width:${S.le/S.n*100}%"></i><i class="r" style="width:${S.rv/S.n*100}%"></i>${S.pl&&act?`<em style="left:${S.pl/S.n*100}%"></em>`:""}</div><div class="ac-s"><span><i class="l"></i>배움 <b>${S.le}</b>/${S.n}</span><span><i class="r"></i>복습까지 <b>${S.rv}</b></span>${act&&S.pl?`<span><i class="p"></i>${S.est?"고르게 나눈 어림":"학원 일정표"}로는 <b>${S.pl}</b>${g>=1?` · ${g}단원 덜 나감`:g<=-1?` · ${-g}단원 더 나감`:""}</span>`:""}</div>
    <div class="ac-u">${S.U.map(u=>`<button type="button" data-x="us" data-id="${E(a.id)}" data-s="${E(u.id)}" class="s${+u.s||0}"><b>${+u.s>=2?"✓✓ ":+u.s===1?"✓ ":""}${E(u.t)}</b><small>${+u.s>=2?"복습까지":+u.s===1?"배움 · 복습 남음":u.pd?`${md(u.pd)}${u.est?"쯤":""}`:"아직"}</small></button>`).join("")}</div><div class="ex-n">단원을 누를 때마다 배움 → 복습까지 → 아직으로 바뀝니다.</div>`; }
  else h+=`<div class="ex-n">«고치기»에서 단원을 한 줄에 하나씩 적으면 진도 막대가 섭니다. 안 적어도 «수업 기록»은 남길 수 있습니다.</div>`;
  if(L.length) h+=`<details class="ex-old"><summary>수업 기록 ${L.length}번 <small>마지막 ${mdw(L[0][0])} — ${E(L[0][1].t)}</small></summary>${L.map(([d,v])=>`<div class="r"><b>${mdw(d)}</b> ${E(v.t)}</div>`).join("")}</details>`;
  return h+`</div>`; }
function panel(x,c){ const t=c.today, C=courses(x), act=C.filter(a=>!isD(a.to)||a.to>=add(t,-3)), old=C.filter(a=>!act.includes(a)), H=homes(x), op=H.filter(h=>!h.m||(h.d&&h.d>=t)), dn=H.filter(h=>!op.includes(h)).reverse();
  let h=`<div class="ex-top"><div><div class="${c.eye||"eyebrow"}">ACADEMY</div><h2>학원 진도 · 숙제</h2></div><span><button type="button" class="ex-b" data-x="cn">+ 학원</button><button type="button" class="ex-b" data-x="hn">+ 숙제</button></span></div>`;
  if(!C.length&&!H.length) return h+`<div class="ex-emp">인강 대신 학원에서 배우는 과목을 넣어 두세요. 방학 동안 나갈 단원을 적으면 어디까지 배웠고 복습은 했는지, 숙제는 언제까지인지 여기서 챙깁니다.</div>`;
  if(op.length) h+=`<div class="ex-h">숙제 <small>${op.filter(z=>!z.m).length}개 남음</small></div>`+op.map(z=>hwHTML(z,c,t)).join("");
  h+=act.map(a=>courseHTML(a,c,t)).join("");
  if(dn.length) h+=`<details class="ex-old hw"><summary>지난 숙제 ${dn.length}개 <small>끝냈다 ${dn.filter(z=>z.m==="done").length} · 조금 ${dn.filter(z=>z.m==="part").length} · 못 했다 ${dn.filter(z=>z.m==="miss").length}</small></summary>${dn.slice(0,40).map(z=>hwHTML(z,c,t)).join("")}</details>`;
  if(old.length) h+=`<details class="ex-old co"><summary>끝난 학원 수업 ${old.length}개</summary>${old.reverse().map(a=>courseHTML(a,c,t)).join("")}</details>`;
  return h; }
/* 학생 «오늘» — 오늘 학원 · 내일까지 낼 숙제 · 지나간 숙제(7일) */
function todayHTML(x,c){ const t=c.today, dow=DW[new Date(t+"T00:00").getDay()], A=courses(x).filter(a=>on(a,t)), T=A.filter(a=>(a.dw||{})[dow]), H=homes(x).filter(h=>!h.m&&h.d&&h.d<=add(t,2)&&h.d>=add(t,-7)), B=A.map(a=>[a,stat(a,t)]).filter(v=>v[1].back>0), M=A.map(a=>[a,missed(x,a,t)]).filter(v=>v[1]);
  if(!courses(x).length&&!homes(x).length) return (x||{}).acNo?"":`<div class="ex-top"><h2>학원에 다니나요?</h2></div><div class="ex-emp">과목과 요일만 넣어 두면 진도와 숙제를 여기서 챙겨 드려요.</div><div class="ac-ask"><button type="button" class="ex-b" data-x="cn">학원 넣기</button><button type="button" class="ex-b g" data-x="no">안 다녀요</button></div>`;
  if(!T.length&&!H.length&&!B.length&&!M.length) return "";
  let h=`<div class="ex-top"><h2>학원 진도 · 숙제</h2></div>`+T.map(a=>{ const l=((a.lg||{})[t]||{}).t; return `<div class="ex-t"><span class="ex-dd">오늘 학원</span><div>${chip(a.s)} <b>${E(a.nm||"학원")}</b><small>${l?`오늘 나간 진도 — ${E(l)}`:"다녀와서 나간 진도와 숙제를 적어 두세요"}</small></div><button type="button" data-x="cl" data-id="${E(a.id)}">${l?"고치기":"적기"}</button></div>`; }).join("")+M.map(([a,d])=>`<div class="ex-t"><span class="ex-dd hot">${diff(t,d)===1?"어제":mdw(d)}</span><div>${chip(a.s)} <b>${E(a.nm||"학원")}</b><small>아직 안 적었어요. 나간 진도와 숙제를 남겨 두세요</small></div><button type="button" data-x="cl" data-id="${E(a.id)}" data-d="${d}">적기</button></div>`).join("");
  h+=H.map(z=>hwHTML(z,c,t,1)).join("");
  if(B.length) h+=`<div class="ex-n">배우고 아직 복습 안 한 단원 — ${B.map(([a,s])=>`<b>${E(a.s)} ${s.back}개</b>`).join(" · ")}</div>`;
  return h+`<button type="button" class="dgs-more" data-x="go">전체 진도 · 숙제 보기 →</button>`; }

/* ── 창 ── */
const dl=(id,c)=>`<datalist id="${id}">${(c.gr===1?SUBS[1]:c.gr===2?SUBS[2]:SUBS[1].concat(SUBS[2])).map(v=>`<option value="${v}">`).join("")}</datalist>`;
function term(t){ const y=+t.slice(0,4), m=+t.slice(5,7); if(m===12) return [KD[0],t,`${y+1}-02-28`]; if(m<=2) return [KD[0],t,`${y}-02-28`]; if(m===7||(m===8&&+t.slice(8)<=15)) return [KD[1],t,`${y}-08-20`]; return [KD[2],t,m<=6?`${y}-07-15`:`${y}-12-20`]; }
function lines(v,from){ return v.split("\n").map(z=>z.trim()).filter(Boolean).slice(0,60).map(z=>{ const m=/^(\d{1,2})\s*[\/월]\s*(\d{1,2})일?\s*[:.)\-–]?\s+(.+)$/.exec(z); if(!m||+m[1]<1||+m[1]>12) return {t:z,d:""}; const fy=+from.slice(0,4), fm=+from.slice(5,7), y=+m[1]<fm-1?fy+1:fy, d=`${y}-${String(m[1]).padStart(2,"0")}-${String(m[2]).padStart(2,"0")}`; return isD(d)?{t:m[3].trim(),d}:{t:z,d:""}; }); }
function courseForm(c,a){ const nw=!a, T=term(c.today), s=a||{k:T[0],from:T[1],to:T[2]}, id=nw?uid():a.id, U=nw?[]:units(a);
  const m=modal(nw?"학원 수업 넣기":"학원 수업 고치기",`<div class="r2"><label>과목<input data-f="s" list="acS" value="${E(s.s||"")}"></label><label>학원 · 선생님<input data-f="nm" value="${E(s.nm||"")}" placeholder="예) ○○수학학원"></label></div>${dl("acS",c)}
   <label>교재 <small>선택</small><input data-f="bk" value="${E(s.bk||"")}"></label><div class="k">언제 듣나요</div><div class="ac-ks">${KD.map(k=>`<button type="button" data-kd="${k}" class="${s.k===k?"on":""}">${k}</button>`).join("")}</div>
   <div class="r2"><label>첫날<input type="date" data-f="a" value="${E(s.from||"")}"></label><label>마지막 날 <small>모르면 비움</small><input type="date" data-f="b" value="${E(s.to||"")}"></label></div><div class="ac-ks">${DAY.map(d=>`<button type="button" data-dy="${d}" class="${(s.dw||{})[d]?"on":""}" aria-pressed="${!!(s.dw||{})[d]}">${d}</button>`).join("")}</div>
   <label>나갈 단원 <small>한 줄에 하나. 학원 일정표가 있으면 앞에 날짜를 적으세요</small><textarea data-f="u" rows="6" placeholder="1/5 다항식의 연산&#10;1/9 나머지정리&#10;인수분해">${E(U.map(u=>(isD(u.d)?md(u.d)+" ":"")+u.t).join("\n"))}</textarea></label>`,m=>{
    const g=k=>V(m,`[data-f="${k}"]`), from=g("a"), to=g("b"); if(!g("s")) return "과목을 넣어 주세요."; if(!isD(from)) return "첫날을 넣어 주세요."; if(to&&to<from) return "마지막 날이 첫날보다 앞섭니다.";
    const u={}, pool=U.slice(); lines(g("u"),from).forEach((l,i)=>{ const j=pool.findIndex(z=>z.t===l.t), k=j>=0?pool.splice(j,1)[0].id:uid(); u[k]=Object.assign({t:l.t,d:l.d,o:i},j<0?{s:0}:{}); }); pool.forEach(z=>u[z.id]=null);
    const dw={}; m.querySelectorAll("[data-dy]").forEach(b=>dw[b.dataset.dy]=b.classList.contains("on")?1:0); const kd=m.querySelector("[data-kd].on");
    c.save({ac:{[id]:{s:g("s"),nm:g("nm"),bk:g("bk"),k:kd?kd.dataset.kd:"",from,to,dw,u,...(nw?{at:c.today}:{})}}},nw?"학원 수업을 넣었습니다":"학원 수업을 고쳤습니다"); },nw?null:()=>c.save({ac:{[id]:null}},"학원 수업을 지웠습니다"));
  m.querySelectorAll("[data-kd]").forEach(b=>b.onclick=()=>m.querySelectorAll("[data-kd]").forEach(z=>z.classList.toggle("on",z===b))); m.querySelectorAll("[data-dy]").forEach(b=>b.onclick=()=>{ b.classList.toggle("on"); b.setAttribute("aria-pressed",b.classList.contains("on")); }); }
/* 수업 기록 — 나간 진도와 숙제를 한 창에서 */
function logForm(c,a,d0){ const t=c.today, d1=isD(d0)?d0:t, nx=d=>nextDay(days(a),d), U=units(a).filter(u=>+u.s<1).slice(0,8), was=((a.lg||{})[d1]||{}).t||"";
  const m=modal(`${a.s} 수업 기록`,`<label>수업한 날<input type="date" data-f="d" value="${d1}" max="${t}"></label>${U.length?`<div class="k">오늘 배운 단원</div><div class="wy">${U.map(u=>`<label><input type="checkbox" data-u="${E(u.id)}"><span>${E(u.t)}</span></label>`).join("")}</div>`:""}
   <label>나간 진도 <small>${U.length?"덧붙일 것이 있으면":"예) 교재 32~41쪽"}</small><input data-f="t" value="${E(was)}"></label><label>숙제 <small>없으면 비움</small><textarea data-f="h" rows="2" placeholder="예) 워크북 32~41쪽, 오답 노트"></textarea></label><label>언제까지<input type="date" data-f="e" value="${nx(d1)}"></label>`,m=>{
    const d=V(m,'[data-f="d"]'), tx=V(m,'[data-f="t"]'), hw=V(m,'[data-f="h"]'), e=V(m,'[data-f="e"]'), P=[...m.querySelectorAll("[data-u]:checked")].map(b=>U.find(u=>u.id===b.dataset.u)); if(!isD(d)||d>t) return "수업한 날을 확인해 주세요."; if(!tx&&!hw&&!P.length) return "나간 진도나 숙제를 하나는 적어 주세요."; if(hw&&!isD(e)) return "숙제를 언제까지 하는지 넣어 주세요."; if(hw&&e<d) return "숙제 날짜가 수업한 날보다 앞섭니다.";
    const patch={}, log=[...new Set(P.map(u=>u.t).concat(tx?[tx]:[]))].join(" · ");
    if(log){ const u={}; P.forEach(z=>u[z.id]={s:1,ld:d}); patch.ac={[a.id]:Object.assign({lg:{[d]:{t:log}}},P.length?{u}:{})}; }
    if(hw) patch.hw={[uid()]:{a:a.id,s:a.s,nm:a.nm||"",t:hw,g:d,d:e,m:""}}; c.save(patch,"수업 기록을 남겼습니다"); });
  m.querySelector('[data-f="d"]').onchange=ev=>{ if(isD(ev.target.value)) m.querySelector('[data-f="e"]').value=nx(ev.target.value); }; }
function hwForm(c,h){ const x=c.data(), A=courses(x).filter(a=>on(a,c.today)), nw=!h, s=h||{}, id=nw?uid():h.id;
  const m=modal(nw?"숙제 넣기":"숙제 고치기",`${nw&&A.length?`<div class="k">어느 수업인가요</div><div class="ac-ks">${A.map(a=>`<button type="button" data-a="${E(a.id)}">${E(a.s)}${a.nm?` · ${E(a.nm)}`:""}</button>`).join("")}</div>`:""}<div class="r2"><label>과목<input data-f="s" list="acS2" value="${E(s.s||"")}"></label><label>언제까지<input type="date" data-f="d" value="${E(s.d||"")}"></label></div>${dl("acS2",c)}<label>숙제<textarea data-f="t" rows="3" placeholder="예) 워크북 32~41쪽">${E(s.t||"")}</textarea></label>`,m=>{ const sj=V(m,'[data-f="s"]'), t=V(m,'[data-f="t"]'), d=V(m,'[data-f="d"]'); if(!sj) return "과목을 넣어 주세요."; if(!t) return "숙제 내용을 넣어 주세요."; if(!isD(d)) return "언제까지인지 넣어 주세요."; const b=m.querySelector("[data-a].on"), a=b&&A.find(z=>z.id===b.dataset.a);
    c.save({hw:{[id]:Object.assign({s:sj,t,d},nw?{g:c.today,m:"",a:a?a.id:"",nm:a?a.nm||"":""}:{})}},nw?"숙제를 넣었습니다":"숙제를 고쳤습니다"); },nw?null:()=>c.save({hw:{[id]:null}},"숙제를 지웠습니다"));
  m.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{ m.querySelectorAll("[data-a]").forEach(z=>z.classList.toggle("on",z===b)); const a=A.find(z=>z.id===b.dataset.a); m.querySelector('[data-f="s"]').value=a.s; const n=nextDay(days(a),c.today); if(n) m.querySelector('[data-f="d"]').value=n; }); }

/* 직원 — 같은 수업을 듣는 학생에게 학원 · 기간 · 단원만. 배움 표시 · 수업 기록 · 숙제는 넘기지 않고, 그 학생이 이미 한 표시도 건드리지 않는다 */
function share(a){ return {ac:{[a.id]:{s:a.s,nm:a.nm||"",bk:a.bk||"",k:a.k||"",from:a.from,to:a.to||"",dw:a.dw||{},u:Object.fromEntries(units(a).map(u=>[u.id,{t:u.t,d:u.d||"",o:u.o||0}]))}}}; }
function copyForm(c,a){ const P=c.people(a); if(!P.length) return; const m=modal("같은 수업을 듣는 학생에게도 넣기",`<div class="ex-n">${E(a.s)} · ${E(a.nm||"학원")}의 기간과 단원 ${units(a).length}개를 넣습니다. 학생마다 한 체크와 숙제는 그대로 둡니다.</div><div class="wy">${P.map(p=>`<label><input type="checkbox" data-p="${E(p.id)}"${p.on?" checked":""}><span>${E(p.name)} <small>${E(p.sub||"")}</small></span></label>`).join("")}</div>`,m=>{ const L=[...m.querySelectorAll("[data-p]:checked")].map(b=>b.dataset.p); if(!L.length) return "학생을 고르세요."; c.send(L,share(a)); }); m.querySelector('[data-k="ok"]').textContent="넣기"; }

function bind(box,c){ box.onclick=ev=>{ const b=ev.target.closest("[data-x]"); if(!b||!box.contains(b)) return; const x=c.data(), k=b.dataset.x, id=b.dataset.id, a=courses(x).find(v=>v.id===id), h=homes(x).find(v=>v.id===id);
    if(k==="cn") courseForm(c); else if(k==="ce"&&a) courseForm(c,a); else if(k==="cp"&&a) copyForm(c,a); else if(k==="cl"&&a) logForm(c,a,b.dataset.d); else if(k==="no") c.save({acNo:1}); else if(k==="hn") hwForm(c); else if(k==="he"&&h) hwForm(c,h); else if(k==="go"&&c.go) c.go();
    else if(k==="us"&&a){ const u=units(a).find(z=>z.id===b.dataset.s); if(u){ const n=((+u.s||0)+1)%3; c.save({ac:{[id]:{u:{[u.id]:Object.assign({s:n},n===1?{ld:c.today}:{})}}}}); } }
    else if(k==="hm"&&h) c.save({hw:{[id]:{m:h.m===b.dataset.k?"":b.dataset.k}}}); }; }
function mount(box,c,html){ if(!box) return; const fo=focused(box), op=[...box.querySelectorAll(":scope > details[open]")].map(d=>d.className); box.innerHTML=html; op.forEach(k=>{ const d=[...box.querySelectorAll(":scope > details")].find(z=>z.className===k); if(d) d.open=true; }); bind(box,c); refocus(box,fo); }
function weekLines(x,w){ const e=add(w,6), o=[]; courses(x).filter(a=>a.from<=e&&(!isD(a.to)||a.to>=w)).forEach(a=>{ const U=weekUnits(a,w); if(U.length) o.push({s:a.s,t:`[학원] ${a.nm?a.nm+" ":""}— ${U.map(u=>u.t).join(" · ")}`}); const b=units(a).filter(u=>+u.s===1); if(b.length) o.push({s:a.s,t:`[학원 복습] ${b.slice(0,3).map(u=>u.t).join(" · ")}`}); }); homes(x).filter(h=>!h.m&&h.d&&h.d>=w&&h.d<=add(e,2)).forEach(h=>o.push({s:h.s,t:`[숙제] ${h.t} (${md(h.d)}까지)`})); return o; }
function signals(x,t){ const o=[], H=homes(x).filter(h=>h.d&&h.d<t&&h.d>=add(t,-14)), ms=H.filter(h=>h.m==="miss"), no=H.filter(h=>!h.m), nm=h=>`${E(h.s)} ${md(h.d)} — ${E(h.t)}`; if(ms.length>=2) o.push({c:"gold",w:2,t:`학원 숙제 못 함 ${ms.length}번`,why:`2주 동안 «못 했다»:<br>${ms.map(nm).join("<br>")}`}); if(no.length>=2) o.push({c:"navy",w:1,t:`학원 숙제 체크 없음 ${no.length}`,why:no.map(nm).join("<br>")});
  courses(x).filter(a=>on(a,t)).forEach(a=>{ const s=stat(a,t); { let n=0,w=0; for(let i=1;i<=14;i++){ const d=add(t,-i); if(d<born(a)||!isDay(a,d)) continue; n++; if(wrote(x,a,d)) w++; } if(n>=3&&!w&&!units(a).some(u=>isD(u.ld)&&u.ld>=add(t,-14))) o.push({c:"navy",w:1,t:`${a.s} 학원 기록 없음`,why:`<b>${E(a.nm||a.s)}</b> — 2주 동안 수업 ${n}번인데 진도도 숙제도 적지 않았습니다. 아직 다니는지 확인해 주세요.`}); } if(s.back>=3) o.push({c:"navy",w:1,t:`${a.s} 학원 복습 밀림 ${s.back}`,why:`<b>${E(a.nm||a.s)}</b> — 배운 ${s.le}단원 가운데 복습까지 한 것이 ${s.rv}단원입니다.`}); }); return o; }
return {courses,units,homes,stat,planned,panel:(b,c)=>mount(b,c,panel(c.data(),c)),today:(b,c)=>{ if(!b) return; const h=todayHTML(c.data(),c); b.hidden=!h; mount(b,c,h); },weekLines,signals,lines,nextDay,edit:(c,id)=>{ const a=courses(c.data()).find(z=>z.id===id); if(a) courseForm(c,a); },on};
})();
if(typeof window!=="undefined") window.AC=AC;
