/* exams.js — 시험 4주 계획 · 수행평가 달력 (2026-12-26). 직원 화면(index.html)과 학생 앱(student.html)이 같은 것을 쓴다.
   원장 «고1 · 2를 위한 기능 — 추천대로 진행»: 시험 날짜와 범위를 넣으면 4주 전부터 과목별 할 일을 거꾸로 나누고, 수행평가는 7일 · 3일 · 1일 전에 챙긴다.
   ★ 문서는 학생마다 하나 — progress/{sid}__exam = {sid, kind:"exam", ex:{시험}, pf:{수행}, ipsi:[입시앱 일정]}. progress 는 학생 · 직원이 다 쓸 수 있어 규칙을 바꾸지 않는다. week 가 없어 실행률 셈에 섞이지 않는다.
   ★ 지운 것은 null 로 둔다(merge 저장이라 열쇠가 남는다). 읽을 때 거른다.
   ★ 공부 시간 · 문항 수를 짓지 않는다. 나누는 것은 학생이 적은 «범위»뿐이고, 할 일 글은 «써밋 제안»이라 칸마다 고칠 수 있다.
   ★ 돌아보기(2026-12-26) — ex.{시험}.rv.{과목} = {sc:점수, why:{까닭:1}, nx:다음에 바꿀 것, wm·wf·wp:비중, ps:수행 점수}. 다음 시험을 넣으면 같은 이름 과목의 까닭이 그 주 할 일 밑에 선다.
     까닭은 학생이 고른 것이라 «준비 체크 몇 칸»을 늘 곁에 세운다(말과 한 일을 같이 본다).
   ★ 내신 목표 — ng = {tgt:목표 평균, b:{a:지금 평균, c:학점}, t:{"1-2":{과목:{s,u:학점,g:예상 등급}}}}. 지난 학기는 입시앱 내신을 학생 화면에서만 읽어 합친다(여기 적지 않는다).
     점수로 등급을 짐작하지 않는다 — 등급은 석차로 정해진다. 대학별 내신은 입시앱의 일이다.
   ★ 수행 · 세특을 대신 써 주지 않는다 — 날짜와 순서만 챙긴다. */
const EX=(function(){
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const D=s=>new Date(s+"T00:00"), Y=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const add=(s,n)=>{ const d=D(s); d.setDate(d.getDate()+n); return Y(d); }, diff=(a,b)=>Math.round((D(a)-D(b))/864e5);
const mon=s=>add(s,-((D(s).getDay()+6)%7)), md=s=>(+s.slice(5,7))+"/"+(+s.slice(8,10)), DW=["일","월","화","수","목","금","토"], mdw=s=>md(s)+"("+DW[D(s).getDay()]+")";
const isD=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||"")&&!isNaN(D(s))&&Y(D(s))===s;
const uid=()=>"e"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const dday=n=>n===0?"오늘":n<0?`${-n}일 지남`:`D-${n}`;
const COL={"국어":"#B23F2A","수학":"#1F4FA3","영어":"#0E7A5F","한국사":"#7A5A12","통합사회":"#6B3FA0","통합과학":"#0F6F86"};
const SOC=/사회|윤리|지리|세계사|역사|정치|법|경제/, SCI=/과학|물리|화학|생명|지구|역학|물질|세포/;
function col(s){ s=s||""; if(COL[s]) return COL[s]; if(/국어|문학|독서|화법|작문|언어/.test(s)) return COL["국어"]; if(/수학|대수|미적분|확률|기하/.test(s)) return COL["수학"]; if(/영어/.test(s)) return COL["영어"]; if(/한국사/.test(s)) return COL["한국사"]; if(SCI.test(s)) return "#2E7A8F"; if(SOC.test(s)) return "#8A4B9C"; return "#5E6673"; }
const chip=s=>`<span class="ex-sj" style="--c:${col(s)}">${E(s||"과목")}</span>`;
const SUBS={1:["국어","수학","영어","한국사","통합사회","통합과학"],2:["문학","독서와 작문","대수","미적분Ⅰ","확률과 통계","영어Ⅰ","영어Ⅱ","사회와 문화","현대사회와 윤리","세계시민과 지리","세계사","물리학","화학","생명과학","지구과학"]};
/* 과목 결에 맞춘 네 마디 — a 처음 보기 · b 문제 · c 틀린 것 · z 전날 */
function KT(s){ const c=col(s);
  if(c===COL["국어"]) return {a:"교과서 지문 · 필기 다시 읽기",b:"학습활동 · 프린트 · 부교재 문제",c:"틀린 문제 다시 · 서술형 직접 써 보기",z:"작품 · 문법 정리 훑기"};
  if(c===COL["수학"]) return {a:"교과서 개념 · 예제 다시 풀기",b:"부교재 · 프린트 문제 풀기",c:"틀린 문제만 다시 · 풀이 과정 쓰기",z:"공식 · 자주 틀린 유형 훑기"};
  if(c===COL["영어"]) return {a:"본문 해석 · 단어 외우기",b:"본문 어법 · 빈칸 · 순서 연습",c:"틀린 것 다시 · 영작 써 보기",z:"본문 처음부터 훑기"};
  return {a:"교과서 · 필기 정리하며 읽기",b:"프린트 · 부교재 문제",c:"틀린 것 다시 · 외울 것 확인",z:"정리한 것 훑기"}; }
const live=o=>Object.entries(o||{}).filter(([,v])=>v&&typeof v==="object").map(([id,v])=>Object.assign({id},v));
const exams=x=>live((x||{}).ex).filter(e=>isD(e.from)).sort((a,b)=>a.from<b.from?-1:1), perfs=x=>live((x||{}).pf).filter(p=>isD(p.d)).sort((a,b)=>a.d<b.d?-1:1);
const end=e=>isD(e.to)&&e.to>=e.from?e.to:e.from;
const subs=e=>live(e.sub).map(s=>Object.assign(s,{d:isD(s.d)?s.d:e.from})).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:(a.o||0)-(b.o||0));
const units=s=>String(s.u||"").split(/\n/).map(x=>x.trim()).filter(Boolean);
/* 준비 주 수 — 시험 첫날 주의 월요일에서 거꾸로 네 주. 늦게 적었으면 남은 주만큼만(지나간 주에 할 일을 쌓지 않는다) */
function weeks(e){ const m0=mon(e.from), a=isD(e.at)?mon(add(e.at,3)):add(m0,-28), n=Math.max(0,Math.min(4,Math.round(diff(m0,a)/7))), o=[]; for(let i=n;i>=0;i--) o.push({i,w:add(m0,-7*i)}); return o; }
/* 틀린 까닭 — [글, 다음 시험에서 설 주, 할 일] */
const WHY={c:["개념이 비었어요",4,"지난번 막힌 단원 개념부터"],r:["범위를 다 못 봤어요",3,"범위를 끝까지 한 번 먼저 보기"],t:["시간이 모자랐어요",2,"시간 재고 풀기"],w:["서술형에서 깎였어요",1,"서술형 답안 손으로 써 보기"],m:["실수했어요(계산 · 잘못 읽음)",1,"풀이 적고 검산하기"],f:["외운 것을 잊었어요",1,"외울 것 여러 날에 나눠 다시 보기"]};
const rvOf=(e,s)=>{ const v=((e.rv||{})[s.id]); return v&&typeof v==="object"?v:null; }, whys=v=>Object.keys(WHY).filter(k=>((v||{}).why||{})[k]);
/* 같은 이름 과목의 바로 앞 시험 돌아보기 */
function prev(x,e,s){ const nm=(s.s||"").trim(); if(!x||!nm) return null; const L=exams(x).filter(v=>v.id!==e.id&&v.from<e.from).reverse(); for(const v of L){ const q=subs(v).find(z=>(z.s||"").trim()===nm), rv=q&&rvOf(v,q); if(rv&&(rv.sc!=null&&rv.sc!==""||whys(rv).length||rv.nx)) return {e:v,s:q,rv}; } return null; }
/* 기말에 몇 점이면 — 학기 점수 = 중간×비중 + 기말×비중 + 수행×비중 */
const num=v=>v===""||v==null||isNaN(+v)?null:+v;
function need(rv,T){ const a=num(rv.sc), wm=num(rv.wm), wf=num(rv.wf), wp=num(rv.wp)||0, ps=num(rv.ps); if(a==null||wm==null||!wf||Math.abs(wm+wf+wp-100)>.01||(wp>0&&ps==null)) return null; return Math.ceil(((T*100-a*wm-(ps||0)*wp)/wf)*10-1e-6)/10; }
const needT=n=>n<=0?"이미 넘음":n>100?"100점으로도 안 됨":`${n}점`;
function plan(e,s,x){ const n=weeks(e).length-1, t=KT(s.s), u=units(s), h=Math.ceil(u.length/2), A=u.length>1?u.slice(0,h).join(" · "):u.length?u[0]:"범위 앞 절반", B=u.length>1?u.slice(h).join(" · "):u.length?u[0]:"범위 뒤 절반", all=u.length?(u.length>2?`${u[0]} ~ ${u[u.length-1]}`:u.join(" · ")):"시험 범위 전체";
  const o={0:{t:t.z,u:`${mdw(s.d)} 시험`}};
  if(n>=4){ o[4]={t:t.a,u:A}; o[3]={t:t.a,u:B}; o[2]={t:t.b,u:all}; o[1]={t:t.c,u:all}; }
  else if(n===3){ o[3]={t:t.a,u:all}; o[2]={t:t.b,u:all}; o[1]={t:t.c,u:all}; }
  else if(n===2){ o[2]={t:t.a+" → "+t.b,u:all}; o[1]={t:t.c,u:all}; }
  else if(n===1) o[1]={t:t.a+" → "+t.c,u:all};
  Object.keys(o).forEach(k=>{ const v=(s.p||{})[k]; if(v) o[k]={t:v,u:k==="0"?o[0].u:"",ed:1}; });
  const q=prev(x,e,s); if(q) whys(q.rv).forEach(k=>{ let i=Math.min(WHY[k][1],n); if(!o[i]) i=0; o[i].tip=(o[i].tip?o[i].tip+" · ":"")+WHY[k][2]; }); return o; }
const ck=(e,s,i)=>!!((e.ck||{})[s.id+"_"+i]);
/* 그 주에 걸린 준비 줄 */
function weekLines(x,w){ const out=[]; exams(x).forEach(e=>{ const c=weeks(e).find(k=>k.w===w); if(!c) return; subs(e).forEach(s=>out.push({e,s,i:c.i,p:plan(e,s,x)[c.i],on:ck(e,s,c.i)})); }); return out; }
/* 수행 순서 — 7일 · 3일 · 1일 전. 이미 지난 마디는 오늘로 당긴다 */
function steps(d,today){ const S=[["주제 정하고 자료 모으기",7],["초안 쓰기 · 연습하기",3],["마무리 · 준비물 챙기기",1]].map(([t,n])=>{ const v=add(d,-n); return {t,d:v<today?(today<d?today:d):v,ok:0}; }); return S; }
const nextStep=p=>(p.st||[]).find(z=>!z.ok);
const ikey=v=>[v.kind,v.date,v.subject,v.title].join("|");
/* 입시앱 «이번 주»에 적어 둔 시험 · 수행 · 제출 — 여기로 옮긴 것은 한 번만 */
function ipsi(x){ const used=new Set(exams(x).concat(perfs(x)).map(v=>v.ip).filter(Boolean)); return ((x||{}).ipsi||[]).filter(v=>isD(v.date)&&/시험|수행|제출/.test(v.kind||"")&&!used.has(ikey(v))); }
/* 날짜 있는 것 전부 — 달력 · 12달 · 신호가 같이 쓴다 */
function marks(x,a,b){ const o=[]; exams(x).forEach(e=>{ const S=subs(e), by={}; S.forEach(s=>(by[s.d]=by[s.d]||[]).push(s.s)); for(let d=e.from;d<=end(e);d=add(d,1)) if(d>=a&&d<=b) o.push({d,k:"ex",s:(by[d]||[])[0]||"",t:(by[d]||[]).join(" · ")||e.t,e}); });
  perfs(x).forEach(p=>{ if(p.d>=a&&p.d<=b) o.push({d:p.d,k:"pf",s:p.s,t:p.t||"수행",ok:p.ok,p}); }); ipsi(x).forEach(v=>{ if(v.date>=a&&v.date<=b) o.push({d:v.date,k:"ip",s:v.subject,t:v.title||v.kind,ok:v.done,v}); }); return o.sort((p,q)=>p.d<q.d?-1:1); }

/* ── 그리기 ── */
function calHTML(x,today){ const w0=mon(today), M=marks(x,w0,add(w0,34)); if(!M.length) return "";
  let h=`<div class="ex-h">다섯 주 달력</div><div class="ex-cal"><div class="hd">${["월","화","수","목","금","토","일"].map(t=>`<span>${t}</span>`).join("")}</div>`;
  for(let i=0;i<35;i++){ const d=add(w0,i), L=M.filter(m=>m.d===d); h+=`<div class="${d===today?"td":d<today?"ps":""}${L.some(m=>m.k==="ex")?" ex":""}"><i>${+d.slice(8)===1||i===0?md(d):+d.slice(8)}</i>${L.slice(0,3).map(m=>`<span class="${m.ok?"ok":""}" style="--c:${m.s?col(m.s):"#16294A"}" title="${E((m.k==="ex"?"시험 — ":"")+(m.s?m.s+" ":"")+m.t)}"><b>${E(m.k==="ex"?"시험":m.s||"수행")}</b><em>${E(m.t)}</em></span>`).join("")}${L.length>3?`<small>+${L.length-3}</small>`:""}</div>`; }
  return h+`</div>`; }
function examHTML(x,e,c,today){ const W=weeks(e), S=subs(e), wn=mon(today), n=diff(e.from,today), cur=(W.find(k=>k.w===wn)||(wn<W[0].w?W[0]:W[W.length-1])).i, tot=S.length*W.length, dn=S.reduce((a,s)=>a+W.filter(k=>ck(e,s,k.i)).length,0);
  let h=`<div class="ex-e" data-e="${E(e.id)}"><div class="ex-et"><span class="ex-dd${n<=7?" hot":""}">${n<=0&&today<=end(e)?"시험 중":dday(n)}</span><b>${E(e.t||"시험")}</b><small>${mdw(e.from)}${end(e)!==e.from?" ~ "+mdw(end(e)):""}</small><span class="ex-ac"><button type="button" data-x="ee" data-id="${E(e.id)}">고치기</button>${c.copy?`<button type="button" data-x="cp" data-id="${E(e.id)}">같은 학교에 넣기</button>`:""}</span></div>`;
  if(!S.length) return h+`<div class="ex-emp">과목을 넣으면 ${W.length>1?`${W.length-1}주 계획이`:"할 일이"} 섭니다.</div></div>`;
  if(wn<W[0].w) h+=`<div class="ex-n">준비는 <b>${mdw(W[0].w)}</b> 주부터입니다. 그 전에는 학교 진도와 이번 달 목표를 따라가면 됩니다.</div>`;
  h+=`<div class="ex-bar" role="img" aria-label="준비 ${tot}칸 가운데 ${dn}칸 끝냄"><i style="width:${tot?Math.round(dn/tot*100):0}%"></i><span>${dn}/${tot}칸</span></div>`;
  h+=`<div class="ex-wk" role="group" aria-label="주 고르기">${W.map(k=>`<button type="button" data-x="wk" data-i="${k.i}" class="${k.i===cur?"on":""}">${k.i?k.i+"주 전":"시험 주"}</button>`).join("")}</div>`;
  h+=`<div class="ex-g" data-c="${cur}" style="--n:${W.length}"><div class="hd s">과목</div>${W.map(k=>`<div class="hd w${k.i}${k.w===wn?" now":""}">${k.i?k.i+"주 전":"시험 주"}<small>${md(k.w)}~${k.w===wn?" · 이번 주":""}</small></div>`).join("")}`;
  S.forEach(s=>{ const P=plan(e,s,x), q=prev(x,e,s), fin=q&&/기말/.test(e.t||"")&&/중간/.test(q.e.t||"")?[90,80,70].map(T=>[T,need(q.rv,T)]).find(v=>v[1]!=null&&v[1]>0&&v[1]<=100):null; h+=`<div class="s">${chip(s.s)}<small>${mdw(s.d)}</small>${units(s).length?"":`<em>범위 아직</em>`}${q&&num(q.rv.sc)!=null?`<small>지난번 ${E(q.rv.sc)}점</small>`:""}${fin?`<small class="g">기말 ${E(fin[1])}점이면 학기 ${fin[0]}점</small>`:""}${q&&q.rv.nx?`<small class="nx">${E(q.rv.nx)}</small>`:""}</div>`+W.map(k=>{ const p=P[k.i], on=ck(e,s,k.i); return `<div class="c w${k.i}${on?" ok":""}${k.w===wn?" now":""}"><label><input type="checkbox" data-x="ck" data-id="${E(e.id)}" data-s="${E(s.id)}" data-i="${k.i}"${on?" checked":""}><span>${E(p.t)}${p.u?`<small>${E(p.u)}</small>`:""}${p.tip?`<small class="tip">지난번에서 — ${E(p.tip)}</small>`:""}</span></label><button type="button" class="ed" data-x="pe" data-id="${E(e.id)}" data-s="${E(s.id)}" data-i="${k.i}" aria-label="${E(s.s)} 할 일 고치기">✎</button></div>`; }).join(""); });
  return h+`</div></div>`; }
function rvHTML(x,e,c,today){ const S=subs(e).filter(s=>s.d<=today), W=weeks(e), mid=/중간/.test(e.t||""); if(!S.length) return ""; const dn=S.filter(s=>num((rvOf(e,s)||{}).sc)!=null).length;
  let h=`<div class="ex-e rv"><div class="ex-et"><b>돌아보기</b><small>${E(e.t||"시험")} · ${mdw(e.from)}${end(e)!==e.from?" ~ "+mdw(end(e)):""}</small><span class="ex-dd${dn<S.length?" hot":""}">${dn}/${S.length}과목</span><span class="ex-ac"><button type="button" data-x="ee" data-id="${E(e.id)}">시험 고치기</button></span></div>`;
  if(!dn) h+=`<div class="ex-n">시험지를 펴 놓고 과목마다 점수와 틀린 까닭을 남기세요. 고른 까닭은 다음 시험 계획의 할 일로 이어집니다.</div>`;
  return h+S.map(s=>{ const v=rvOf(e,s)||{}, sc=num(v.sc), q=prev(x,e,s), ps=q?num(q.rv.sc):null, k=W.filter(z=>ck(e,s,z.i)).length, N=mid&&sc!=null?[90,80,70,60].map(T=>[T,need(v,T)]).filter(z=>z[1]!=null):[];
    return `<div class="ex-r">${chip(s.s)}<div class="x"><div class="b" role="img" aria-label="${sc==null?"점수 아직":sc+"점"}"><i style="width:${sc==null?0:Math.max(0,Math.min(100,sc))}%;background:${col(s.s)}"></i>${ps!=null?`<em style="left:${Math.min(100,ps)}%" title="지난 시험 ${ps}점"></em>`:""}<b>${sc==null?"점수 아직":sc+"점"}</b></div><div class="m">준비 체크 ${k}/${W.length}칸${ps!=null?` · 지난 시험 ${ps}점`:""}</div>${whys(v).length?`<div class="w">${whys(v).map(z=>`<span>${WHY[z][0]}</span>`).join("")}</div>`:""}${v.nx?`<div class="nx">다음에는 — ${E(v.nx)}</div>`:""}${N.length?`<div class="nd"><span>기말에 필요한 점수 —</span> ${N.map(z=>`<span>학기 ${z[0]}점 <b>${needT(z[1])}</b></span>`).join("")}</div>`:""}</div><button type="button" class="ex-b${sc==null?"":" g"}" data-x="rv" data-id="${E(e.id)}" data-s="${E(s.id)}">${sc==null?"적기":"고치기"}</button></div>`; }).join("")+`</div>`; }
function perfHTML(p,c,today){ const n=diff(p.d,today); return `<div class="ex-p${p.ok?" ok":""}${!p.ok&&n<=3?" hot":""}"><span class="ex-dd${!p.ok&&n<=3?" hot":""}">${p.ok?"끝냄":dday(n)}</span><div class="x"><div class="t">${chip(p.s)} <b>${E(p.t||"수행평가")}</b><small>${mdw(p.d)}${p.w?` · 비중 ${E(p.w)}%`:""}</small></div>${p.n?`<div class="n">${E(p.n)}</div>`:""}
  <div class="st">${(p.st||[]).map((z,i)=>`<button type="button" data-x="ps" data-id="${E(p.id)}" data-i="${i}" class="${z.ok?"on":!p.ok&&z.d<today?"late":""}" aria-pressed="${!!z.ok}">${z.ok?"✓ ":""}${E(z.t)}<small>${isD(z.d)?md(z.d)+"까지":""}</small></button>`).join("")}</div></div>
  <span class="ex-ac"><button type="button" data-x="pk" data-id="${E(p.id)}">${p.ok?"되돌리기":"끝냈어요"}</button><button type="button" data-x="pf" data-id="${E(p.id)}">고치기</button>${c.copy?`<button type="button" data-x="cq" data-id="${E(p.id)}">같은 학교에 넣기</button>`:""}</span></div>`; }
function panel(x,c){ const t=c.today, Es=exams(x), Ps=perfs(x), up=Es.filter(e=>end(e)>=t), old=Es.filter(e=>end(e)<t), rec=Es.filter(e=>e.from<=t&&diff(t,end(e))<=35).reverse(), P1=Ps.filter(p=>p.d>=t||(!p.ok&&diff(t,p.d)<=14)), P0=Ps.filter(p=>!P1.includes(p)), I=ipsi(x).filter(v=>v.date>=t);
  let h=`<div class="ex-top"><div><div class="${c.eye||"eyebrow"}">EXAM · TASK</div><h2>시험 · 수행평가</h2></div><span><button type="button" class="ex-b" data-x="en">+ 시험</button><button type="button" class="ex-b" data-x="pn">+ 수행평가</button></span></div>`;
  if(!Es.length&&!Ps.length&&!I.length) return h+`<div class="ex-emp">시험 날짜와 과목별 범위를 적으면 4주 전부터 할 일을 나눠 드립니다. 수행평가는 마감 7일 · 3일 · 1일 전에 할 일이 «오늘» 화면에 뜹니다.</div>`;
  if(up.length) h+=up.map(e=>examHTML(x,e,c,t)).join("")+`<div class="ex-n">할 일은 «써밋 제안»입니다. ✎를 눌러 우리 학교 시험에 맞게 고치세요.</div>`;
  h+=rec.map(e=>rvHTML(x,e,c,t)).join("");
  h+=calHTML(x,t);
  if(P1.length) h+=`<div class="ex-h">수행평가</div>`+P1.map(p=>perfHTML(p,c,t)).join("");
  if(I.length) h+=`<div class="ex-h">입시앱에 적어 둔 일정</div>`+I.map(v=>`<div class="ex-p"><span class="ex-dd">${dday(diff(v.date,t))}</span><div class="x"><div class="t">${v.subject?chip(v.subject):""} <b>${E(v.title||v.kind)}</b><small>${mdw(v.date)} · ${E(v.kind)}</small></div>${v.scope?`<div class="n">${E(v.scope)}</div>`:""}</div><span class="ex-ac">${v.done?"<small>끝냄</small>":`<button type="button" data-x="im" data-k="${E(ikey(v))}">${v.kind==="시험"?"4주 계획 만들기":"할 일 나누기"}</button>`}</span></div>`).join("");
  if(old.length||P0.length) h+=`<details class="ex-old"><summary>지난 시험 · 수행 ${old.length+P0.length}개</summary>${old.slice().reverse().map(e=>`<div class="r"><b>${E(e.t||"시험")}</b> ${mdw(e.from)}${rec.includes(e)?"":rvHTML(x,e,c,t)||` <button type="button" data-x="ee" data-id="${E(e.id)}">보기 · 고치기</button>`}</div>`).join("")}${P0.slice().reverse().map(p=>`<div class="r">${chip(p.s)} ${E(p.t||"수행평가")} ${mdw(p.d)} · ${p.ok?"끝냄":"체크 안 함"} <button type="button" data-x="pf" data-id="${E(p.id)}">보기 · 고치기</button></div>`).join("")}</details>`;
  return h; }
/* 학생 «오늘» 카드 — 이번 주에 할 것과 7일 안 마감만 */
function todayHTML(x,c){ const t=c.today, L=weekLines(x,mon(t)).filter(l=>l.s.d>=t), up=exams(x).filter(e=>end(e)>=t)[0], P=perfs(x).filter(p=>!p.ok&&diff(p.d,t)<=7&&diff(t,p.d)<=14), I=ipsi(x).filter(v=>!v.done&&v.date>=t&&diff(v.date,t)<=7);
  const R=exams(x).filter(e=>end(e)<=t&&diff(t,end(e))<=14).map(e=>[e,subs(e).filter(s=>num((rvOf(e,s)||{}).sc)==null)]).filter(v=>v[1].length);
  if(!up&&!P.length&&!I.length&&!R.length) return c.low?`<div class="ex-top"><h2>시험 · 수행평가</h2></div><div class="ex-emp">다가오는 시험이나 수행평가를 적어 두면 여기서 챙겨 드려요.</div><button type="button" class="dgs-more" data-x="go">적으러 가기 →</button>`:"";
  let h=`<div class="ex-top"><h2>시험 · 수행평가</h2>${up?`<span class="ex-dd${diff(up.from,t)<=7?" hot":""}">${E(up.t||"시험")} ${diff(up.from,t)<=0?"시험 중":dday(diff(up.from,t))}</span>`:""}</div>`;
  if(R.length) h+=R.map(([e,S])=>`<div class="ex-t"><span class="ex-dd hot">끝</span><div><b>${E(e.t||"시험")} 돌아보기</b><small>${S.map(s=>E(s.s)).join(" · ")} — 점수와 틀린 까닭을 남기면 다음 계획에 이어져요</small></div><button type="button" data-x="go">적기</button></div>`).join("");
  if(P.length||I.length) h+=P.map(p=>{ const z=nextStep(p), n=diff(p.d,t); return `<div class="ex-t${n<=3?" hot":""}"><span class="ex-dd${n<=3?" hot":""}">${dday(n)}</span><div>${chip(p.s)} <b>${E(p.t||"수행평가")}</b>${z?`<small>다음 할 일 — ${E(z.t)}${isD(z.d)?` (${md(z.d)}까지)`:""}</small>`:`<small>준비는 다 했어요. 내고 나면 «끝냈어요»를 누르세요.</small>`}</div>${z?`<button type="button" data-x="ps" data-id="${E(p.id)}" data-i="${(p.st||[]).indexOf(z)}">했어요</button>`:`<button type="button" data-x="pk" data-id="${E(p.id)}">끝냈어요</button>`}</div>`; }).join("")+I.map(v=>`<div class="ex-t"><span class="ex-dd">${dday(diff(v.date,t))}</span><div>${v.subject?chip(v.subject):""} <b>${E(v.title||v.kind)}</b><small>입시앱에 적은 ${E(v.kind)}</small></div></div>`).join("");
  if(L.length) h+=`<div class="ex-h">이번 주 시험 준비 <small>${L.filter(l=>l.on).length}/${L.length}</small></div>`+L.map(l=>`<label class="ex-l${l.on?" ok":""}"><input type="checkbox" data-x="ck" data-id="${E(l.e.id)}" data-s="${E(l.s.id)}" data-i="${l.i}"${l.on?" checked":""}><span>${chip(l.s.s)} ${E(l.p.t)}${l.p.u?`<small>${E(l.p.u)}</small>`:""}${l.p.tip?`<small class="tip">지난번에서 — ${E(l.p.tip)}</small>`:""}</span></label>`).join("");
  return h+`<button type="button" class="dgs-more" data-x="go">전체 계획 · 달력 보기 →</button>`; }

/* ── 창 ── */
function modal(title,body,onOk,del){ const m=document.createElement("div"), back=document.activeElement; m.className="ex-m"; m.innerHTML=`<div class="bx" role="dialog" aria-modal="true" aria-label="${E(title)}"><h3>${E(title)}</h3><div class="bd">${body}</div><p class="er" role="alert"></p><div class="ft">${del?`<button type="button" class="dl" data-k="del">지우기</button>`:"<span></span>"}<span><button type="button" class="ex-b g" data-k="no">취소</button><button type="button" class="ex-b" data-k="ok">저장</button></span></div></div>`;
  const close=()=>{ m.remove(); document.removeEventListener("keydown",k); if(back&&back.isConnected) back.focus(); }, k=ev=>{ if(ev.key==="Escape") close(); }; document.addEventListener("keydown",k); document.body.appendChild(m);
  m.querySelector('[data-k="no"]').onclick=close; m.querySelector('[data-k="ok"]').onclick=()=>{ const r=onOk(m); if(typeof r==="string"){ m.querySelector(".er").textContent=r; return; } close(); };
  if(del){ const b=m.querySelector('[data-k="del"]'); b.onclick=()=>{ if(b.dataset.s){ del(); close(); } else { b.dataset.s=1; b.textContent="한 번 더 누르면 지웁니다"; } }; }
  const f=m.querySelector("input,select,textarea"); if(f) setTimeout(()=>f.focus(),30); return m; }
const V=(m,q)=>m.querySelector(q).value.trim();
function examForm(c,e,seed){ const x=c.data(), nw=!e, src=e||seed||{}, id=nw?uid():e.id, was=nw?{}:(e.sub||{}), gr=c.gr===1||c.gr===2?c.gr:0;
  let R=nw?(seed&&seed.rows||(gr===1?SUBS[1]:["국어","수학","영어"]).map(s=>({id:uid(),s,d:"",u:""}))):subs(e).map(s=>({id:s.id,s:s.s,d:s.d,u:s.u||""}));
  const mo=+c.today.slice(5,7), T0=mo<=5?"1학기 중간고사":mo<=7?"1학기 기말고사":mo<=10?"2학기 중간고사":"1학기 중간고사";
  const m=modal(nw?"시험 넣기":"시험 고치기",`<label>이름<input data-f="t" list="exT" value="${E(src.t||(nw?T0:""))}"><datalist id="exT">${["1학기 중간고사","1학기 기말고사","2학기 중간고사","2학기 기말고사"].map(v=>`<option value="${v}">`).join("")}</datalist></label>
   <div class="r2"><label>첫날<input type="date" data-f="a" value="${E(src.from||"")}"></label><label>마지막 날<input type="date" data-f="b" value="${E(src.to||"")}"></label></div>
   <div class="k">과목 · 시험 날 · 범위 <small>범위는 한 줄에 하나씩 적으면 주마다 나눠 드립니다</small></div><div class="rows"></div><button type="button" class="ex-b g" data-k="add">+ 과목</button><datalist id="exS">${(gr===2?SUBS[2]:gr===1?SUBS[1]:SUBS[1].concat(SUBS[2])).map(v=>`<option value="${v}">`).join("")}</datalist>`,m=>{
    pull(); const t=V(m,'[data-f="t"]')||"시험", a=V(m,'[data-f="a"]'), b=V(m,'[data-f="b"]')||a; if(!isD(a)) return "시험 첫날을 넣어 주세요."; if(b<a) return "마지막 날이 첫날보다 앞섭니다."; if(diff(b,a)>20) return "시험 기간이 3주를 넘습니다. 날짜를 확인해 주세요.";
    const L=R.filter(r=>r.s.trim()), bad=L.find(r=>r.d&&(r.d<a||r.d>b)); if(bad) return `${bad.s} 시험 날이 시험 기간 밖입니다.`;
    const sub={}; Object.keys(was).forEach(k=>{ if(was[k]) sub[k]=null; }); L.forEach((r,i)=>sub[r.id]={s:r.s.trim(),d:r.d||"",u:r.u.trim(),o:i});
    c.save({ex:{[id]:Object.assign({t,from:a,to:b,sub},nw?{at:c.today,ck:{}}:{},seed&&seed.ip?{ip:seed.ip}:{})}},nw?"시험 계획을 만들었습니다":"시험을 고쳤습니다"); },nw?null:()=>c.save({ex:{[id]:null}},"시험을 지웠습니다"));
  const box=m.querySelector(".rows"), pull=()=>box.querySelectorAll(".row").forEach((n,i)=>{ R[i].s=n.querySelector('[data-r="s"]').value; R[i].d=n.querySelector('[data-r="d"]').value; R[i].u=n.querySelector('[data-r="u"]').value; });
  const draw=()=>{ box.innerHTML=R.map((r,i)=>`<div class="row"><input data-r="s" list="exS" value="${E(r.s)}" placeholder="과목" aria-label="과목"><input type="date" data-r="d" value="${E(r.d)}" aria-label="시험 날"><button type="button" data-rm="${i}" aria-label="${E(r.s||"이 과목")} 빼기">✕</button><textarea data-r="u" rows="2" placeholder="시험 범위 — 예) 1단원 다항식" aria-label="시험 범위">${E(r.u)}</textarea></div>`).join(""); box.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{ pull(); R.splice(+b.dataset.rm,1); draw(); }); };
  m.querySelector('[data-k="add"]').onclick=()=>{ pull(); R.push({id:uid(),s:"",d:"",u:""}); draw(); const L=box.querySelectorAll('[data-r="s"]'); L[L.length-1].focus(); }; draw(); }
function perfForm(c,p,seed){ const nw=!p, src=p||seed||{}, id=nw?uid():p.id; let S=nw?null:(p.st||[]).map(z=>Object.assign({},z)), auto=nw;
  const m=modal(nw?"수행평가 넣기":"수행평가 고치기",`<div class="r2"><label>과목<input data-f="s" list="exS2" value="${E(src.s||"")}"></label><label>마감 · 하는 날<input type="date" data-f="d" value="${E(src.d||"")}"></label></div><datalist id="exS2">${(c.gr===2?SUBS[2]:c.gr===1?SUBS[1]:SUBS[1].concat(SUBS[2])).map(v=>`<option value="${v}">`).join("")}</datalist>
   <label>무엇을 하나요<input data-f="t" value="${E(src.t||"")}" placeholder="예) 독서 서평 쓰기 · 실험 보고서 · 영어 발표"></label><div class="r2"><label>비중(%) <small>몰라도 됩니다</small><input type="number" min="0" max="100" data-f="w" value="${E(src.w||"")}"></label><label>조건 · 준비물 <small>선택</small><input data-f="n" value="${E(src.n||"")}"></label></div><div class="k">할 일 순서 <small>마감을 넣으면 7일 · 3일 · 1일 전으로 나눕니다</small></div><div class="rows"></div>`,m=>{
    const s=V(m,'[data-f="s"]'), d=V(m,'[data-f="d"]'); if(!s) return "과목을 넣어 주세요."; if(!isD(d)) return "마감 날짜를 넣어 주세요."; pull(); const st=(S||steps(d,c.today)).filter(z=>z.t.trim());
    c.save({pf:{[id]:Object.assign({s,d,t:V(m,'[data-f="t"]'),w:V(m,'[data-f="w"]'),n:V(m,'[data-f="n"]'),st},nw?{ok:0,at:c.today}:{},seed&&seed.ip?{ip:seed.ip}:{})}},nw?"수행평가를 넣었습니다":"수행평가를 고쳤습니다"); },nw?null:()=>c.save({pf:{[id]:null}},"수행평가를 지웠습니다"));
  const box=m.querySelector(".rows"), dI=m.querySelector('[data-f="d"]'), pull=()=>box.querySelectorAll(".row").forEach((n,i)=>{ S[i].t=n.querySelector("[data-r=t]").value; S[i].d=n.querySelector("[data-r=d]").value; });
  const draw=()=>{ box.innerHTML=(S||[]).map((z,i)=>`<div class="row p"><input data-r="t" value="${E(z.t)}" aria-label="할 일 ${i+1}"><input type="date" data-r="d" value="${E(z.d)}" aria-label="할 일 ${i+1} 날짜"></div>`).join("")||`<div class="ex-emp">마감 날짜를 먼저 넣어 주세요.</div>`; box.querySelectorAll("input").forEach(i=>i.oninput=()=>{ auto=false; }); };
  dI.onchange=()=>{ if(auto&&isD(dI.value)){ S=steps(dI.value,c.today); draw(); } }; if(nw&&isD(src.d)) S=steps(src.d,c.today); draw(); }
function rvForm(c,e,s){ const v=rvOf(e,s)||{}, mid=/중간/.test(e.t||""), L=exams(c.data()).filter(z=>z.id!==e.id).reverse(); let w=v; if(num(v.wm)==null) for(const z of [e].concat(L)){ const q=subs(z).map(y=>[y,rvOf(z,y)]).find(y=>y[1]&&num(y[1].wm)!=null&&(y[0].s===s.s)); if(q){ w=q[1]; break; } }
  const m=modal(`${s.s} 돌아보기`,`<label>점수 <small>100점 만점</small><input type="number" min="0" max="100" step="0.1" inputmode="decimal" data-f="sc" value="${E(v.sc==null?"":v.sc)}"></label><div class="k">틀린 까닭 <small>시험지를 보고 고르세요. 여러 개도 됩니다</small></div><div class="wy">${Object.keys(WHY).map(k=>`<label><input type="checkbox" data-w="${k}"${(v.why||{})[k]?" checked":""}><span>${WHY[k][0]}</span></label>`).join("")}</div>
   <label>다음에 바꿀 것 하나 <small>선택</small><input data-f="nx" maxlength="60" value="${E(v.nx||"")}" placeholder="예) 프린트를 2주 전에 끝내기"></label>${mid?`<div class="k">기말에 몇 점이면? <small>성적표나 평가계획의 비중을 넣으면 셈합니다</small></div><div class="r4"><label>중간 %<input type="number" min="0" max="100" data-f="wm" value="${E(num(w.wm)==null?"":w.wm)}"></label><label>기말 %<input type="number" min="0" max="100" data-f="wf" value="${E(num(w.wf)==null?"":w.wf)}"></label><label>수행 %<input type="number" min="0" max="100" data-f="wp" value="${E(num(w.wp)==null?"":w.wp)}"></label><label>수행 점수<input type="number" min="0" max="100" data-f="ps" value="${E(num(v.ps)==null?"":v.ps)}"></label></div><div class="out" aria-live="polite"></div>`:""}`,m=>{ const g=read(m); if(g.sc!==""&&(num(g.sc)==null||g.sc<0||g.sc>100)) return "점수는 0~100 사이로 넣어 주세요."; if(mid&&(g.wm||g.wf||g.wp)&&Math.abs((num(g.wm)||0)+(num(g.wf)||0)+(num(g.wp)||0)-100)>.01) return "비중을 더하면 100이 되어야 합니다."; c.save({ex:{[e.id]:{rv:{[s.id]:g}}}},"돌아보기를 남겼습니다"); });
  function read(m){ const g={sc:V(m,'[data-f="sc"]'),nx:V(m,'[data-f="nx"]'),why:{}}; m.querySelectorAll("[data-w]").forEach(b=>g.why[b.dataset.w]=b.checked?1:0); if(mid) ["wm","wf","wp","ps"].forEach(k=>g[k]=V(m,`[data-f="${k}"]`)); ["sc","wm","wf","wp","ps"].forEach(k=>{ if(num(g[k])!=null) g[k]=+g[k]; }); return g; }
  if(mid){ const o=m.querySelector(".out"), d=()=>{ const g=read(m), sum=(num(g.wm)||0)+(num(g.wf)||0)+(num(g.wp)||0); o.innerHTML=!g.wm&&!g.wf?"":Math.abs(sum-100)>.01?`비중 합이 ${sum}%입니다. 100%가 되게 맞춰 주세요.`:num(g.sc)==null?"점수를 넣으면 셈합니다.":num(g.wp)&&num(g.ps)==null?"수행 점수를 넣어 주세요. 아직이면 받을 것 같은 점수를 넣어 보세요.":`<table><tr>${[90,80,70,60].map(T=>`<th>학기 ${T}점</th>`).join("")}</tr><tr>${[90,80,70,60].map(T=>`<td>${needT(need(g,T))}</td>`).join("")}</tr></table><small>학기 점수가 그 점수가 되려면 기말에서 받아야 하는 점수입니다. 성취도 기준은 보통 A 90 · B 80 · C 70 · D 60이지만 학교마다 다를 수 있고, 석차등급은 점수가 아니라 등수로 정해집니다.</small>`; }; m.querySelectorAll("input").forEach(i=>i.addEventListener("input",d)); d(); } }
function cellForm(c,e,s,i){ const P=plan(e,s)[i]; const m=modal(`${s.s} · ${i?i+"주 전":"시험 주"}`,`<label>이 주에 할 일<textarea data-f="v" rows="3">${E(P.ed?P.t:P.t+(P.u&&i?" — "+P.u:""))}</textarea></label><div class="ex-n">비우고 저장하면 써밋 제안으로 돌아갑니다.</div>`,m=>c.save({ex:{[e.id]:{sub:{[s.id]:{p:{[i]:V(m,'[data-f="v"]')}}}}}},"할 일을 고쳤습니다")); return m; }

/* c = {data(), save(patch,msg), today, gr, copy?(kind,item), go?(), eye?} */
function bind(box,c){ box.onclick=ev=>{ const b=ev.target.closest("[data-x]"); if(!b||!box.contains(b)||b.tagName==="INPUT") return; const x=c.data(), k=b.dataset.x, id=b.dataset.id, e=exams(x).find(v=>v.id===id), p=perfs(x).find(v=>v.id===id);
    if(k==="en") examForm(c); else if(k==="pn") perfForm(c); else if(k==="ee"&&e) examForm(c,e); else if(k==="pf"&&p) perfForm(c,p); else if(k==="pe"&&e) cellForm(c,e,subs(e).find(s=>s.id===b.dataset.s),+b.dataset.i);
    else if(k==="rv"&&e) rvForm(c,e,subs(e).find(s=>s.id===b.dataset.s)); else if(k==="wk"){ const w=b.closest(".ex-e"); w.querySelector(".ex-g").dataset.c=b.dataset.i; w.querySelectorAll(".ex-wk button").forEach(z=>z.classList.toggle("on",z===b)); }
    else if(k==="ps"&&p){ const st=(p.st||[]).map(z=>Object.assign({},z)), z=st[+b.dataset.i]; if(z){ z.ok=z.ok?0:1; c.save({pf:{[id]:{st}}}); } }
    else if(k==="pk"&&p) c.save({pf:{[id]:{ok:p.ok?0:1}}},p.ok?"되돌렸습니다":"수행평가를 끝냈습니다");
    else if(k==="cp"&&e) c.copy("ex",e); else if(k==="cq"&&p) c.copy("pf",p); else if(k==="go"&&c.go) c.go();
    else if(k==="im"){ const v=ipsi(x).find(z=>ikey(z)===b.dataset.k); if(!v) return; if(v.kind==="시험") examForm(c,null,{t:v.title||"시험",from:v.date,to:v.date,ip:ikey(v),rows:[{id:uid(),s:v.subject||"",d:v.date,u:(v.scope||"").replace(/\s*[,·;]\s*/g,"\n")}]}); else perfForm(c,null,{s:v.subject||"",d:v.date,t:v.title||"",n:v.scope||"",ip:ikey(v)}); } };
  box.onchange=ev=>{ const b=ev.target; if(b.dataset.x!=="ck") return; c.save({ex:{[b.dataset.id]:{ck:{[b.dataset.s+"_"+b.dataset.i]:b.checked?1:0}}}}); }; }
/* 다시 그릴 때 고르던 주 · 펼친 칸을 지킨다 */
const FK=["x","id","s","i","k","g"], fkey=b=>FK.filter(k=>b.dataset[k]!=null).map(k=>`[data-${k}="${CSS.escape(b.dataset[k])}"]`).join("");
function refocus(box,f){ if(!f) return; const n=box.querySelector(f); if(n) n.focus({preventScroll:true}); }
const focused=box=>{ const a=document.activeElement; return a&&box.contains(a)&&a.dataset.x?fkey(a):""; };
function mount(box,c){ if(!box) return; const keep={}, fo=focused(box); box.querySelectorAll(".ex-e").forEach(n=>{ const g=n.querySelector(".ex-g"); if(g) keep[n.dataset.e]=g.dataset.c; }); const op=box.querySelector(".ex-old[open]"); box.innerHTML=panel(c.data(),c); if(op){ const o=box.querySelector(".ex-old"); if(o) o.open=true; }
  box.querySelectorAll(".ex-e").forEach(n=>{ const i=keep[n.dataset.e], b=i!=null&&n.querySelector(`.ex-wk [data-i="${i}"]`); if(b){ n.querySelector(".ex-g").dataset.c=i; n.querySelectorAll(".ex-wk button").forEach(z=>z.classList.toggle("on",z===b)); } }); bind(box,c); refocus(box,fo); }
function mountToday(box,c){ if(!box) return; const h=todayHTML(c.data(),c), fo=focused(box); box.hidden=!h; box.innerHTML=h; bind(box,c); refocus(box,fo); }
/* ── 내신 목표(5등급제) ── */
const TM=["1-1","1-2","2-1","2-2","3-1"], tmN=t=>`고${t[0]} ${t[2]}학기`;
/* 지난 학기 — 입시앱 내신에서 등급과 학점이 있는 과목만(입시앱 전체 평균과 같은 자) */
function base(x,c){ const L=(c.grades||[]).filter(g=>TM.includes(g.term)&&+g.units>0&&+g.rank>=1&&+g.rank<=5), done=[...new Set(L.map(g=>g.term))]; if(L.length) return {src:"ipsi",done,c:L.reduce((a,g)=>a+ +g.units,0),s:L.reduce((a,g)=>a+g.units*g.rank,0)}; const b=((x.ng||{}).b)||{}, a=num(b.a), n=num(b.c); return a>=1&&a<=5&&n>0?{src:"typed",done:[],c:n,s:a*n}:{src:"",done:[],c:0,s:0}; }
/* 지금 학기 — 학년과 달로. 이미 등급이 들어온 학기는 건너뛴다 */
function term(c,done,x){ if(!c.gy) return null; const m=+c.today.slice(5,7), sem=m>=3&&m<=8?1:2; let i=c.gy<1?0:TM.indexOf(`${Math.max(1,c.gy)}-${sem}`); if(i<0) return null; if(!c.grades) i=Math.max(i,TM.indexOf((((x||{}).ng||{}).now)||"")); while(i<TM.length&&done.includes(TM[i])) i++; return TM[i]||null; }
const CR={"한국사":3};
function goalRows(x,c,t){ const T=(((x.ng||{}).t)||{})[t]; if(T) return live(T).sort((a,b)=>(a.o||0)-(b.o||0)); const e=exams(x).slice(-1)[0], N=e&&subs(e).length?subs(e).map(s=>s.s):c.gy<=1?SUBS[1]:["국어","수학","영어"]; return [...new Set(N)].map((s,i)=>({id:"d"+i,s,u:CR[s]||4,g:0,o:i})); }
function goalCalc(x,c){ const B=base(x,c), t=term(c,B.done,x); if(!t) return {t:null,B}; const R=goalRows(x,c,t), F=R.filter(r=>+r.u>0), G=F.filter(r=>+r.g>=1), u=F.reduce((a,r)=>a+ +r.u,0), gu=G.reduce((a,r)=>a+ +r.u,0), gs=G.reduce((a,r)=>a+r.u*r.g,0), left=TM.length-1-TM.indexOf(t), tgt=num((x.ng||{}).tgt), o={t,B,R,u,gu,left,tgt,now:B.c?B.s/B.c:null,sem:gu?gs/gu:null,after:gu?(B.s+gs)/(B.c+gu):null,miss:F.length-G.length};
  if(tgt>=1&&tgt<=5&&u){ o.need1=(tgt*(B.c+u)-B.s)/u; o.best=(B.s+u)/(B.c+u); const k=left+1; o.needA=(tgt*(B.c+u*k)-B.s)/(u*k); o.bestA=(B.s+u*k)/(B.c+u*k); } return o; }
const f2=v=>(Math.round(v*100)/100).toFixed(2);
function goalHTML(x,c){ const o=goalCalc(x,c), B=o.B; if(!o.t) return ""; const nt=n=>n>5?"어떤 등급이어도 닿습니다":n<1?null:`평균 ${f2(Math.floor(n*100+1e-6)/100)}등급`, mk=[["지금",o.now,"#7F9BC8"],[o.now==null?"이번 학기 예상":"이번 학기 뒤",o.after,"#16294A"],["목표",o.tgt>=1&&o.tgt<=5?o.tgt:null,"#D9A033"]].filter(m=>m[1]!=null);
  let h=`<div class="ex-top"><div><div class="${c.eye||"eyebrow"}">GRADE GOAL</div><h2>내신 목표 <small>${tmN(o.t)}</small></h2></div></div><div class="ex-n">과목마다 받을 것 같은 등급을 누르면 평균이 어떻게 바뀌는지 보입니다. ${c.stu?"선생님도 함께 봅니다.":""}</div>`;
  h+=`<div class="ex-ru" role="img" aria-label="${mk.map(m=>m[0]+" "+f2(m[1])).join(", ")||"아직 값 없음"}">${[1,2,3,4,5].map(i=>`<span style="left:${(i-1)*25}%">${i}</span>`).join("")}${mk.map(m=>`<i style="left:${(m[1]-1)*25}%;background:${m[2]}"></i>`).join("")}</div><div class="ex-lg">${mk.map(m=>`<span><i style="background:${m[2]}"></i>${m[0]} <b>${f2(m[1])}</b></span>`).join("")||"과목 등급이나 목표를 넣으면 여기에 자리가 섭니다."}</div>`;
  h+=`<div class="ex-gi">${B.src==="ipsi"?`<div><span>지난 학기까지</span><b>${f2(o.now)}</b><small>입시앱 내신 ${B.c}학점</small></div>`:o.t==="1-1"?"":`<label><span>지난 학기까지 평균</span><input type="number" step="0.01" min="1" max="5" data-g="a" data-x="g" data-id="a" value="${E((((x.ng||{}).b)||{}).a||"")}"></label><label><span>그때까지 학점 합</span><input type="number" min="1" max="200" data-g="c" data-x="g" data-id="c" value="${E((((x.ng||{}).b)||{}).c||"")}"></label>`}<label><span>목표 평균 등급</span><input type="number" step="0.1" min="1" max="5" data-g="tgt" data-x="g" data-id="tgt" value="${E(o.tgt||"")}" placeholder="예) 2.0"></label></div>`;
  h+=`<div class="ex-gr"><div class="hd"><span>과목</span><span>학점</span><span>예상 등급</span></div>${o.R.map(r=>`<div class="r"><span>${chip(r.s)}</span><input type="number" min="1" max="10" value="${E(r.u||"")}" data-g="u" data-x="g" data-id="u${E(r.id)}" data-s="${E(r.id)}" aria-label="${E(r.s)} 학점"><span class="gs" role="group" aria-label="${E(r.s)} 예상 등급">${[1,2,3,4,5].map(g=>`<button type="button" data-x="gg" data-s="${E(r.id)}" data-i="${g}" class="${+r.g===g?"on":""}" aria-pressed="${+r.g===g}">${g}</button>`).join("")}</span><small>${+r.u>0&&o.u?`한 등급 바뀌면 평균 ${f2(r.u/(B.c+o.u))} 차이`:""}</small><button type="button" class="rm" data-x="gr" data-s="${E(r.id)}" aria-label="${E(r.s)} 빼기">✕</button></div>`).join("")}<button type="button" class="ex-b g" data-x="ga">+ 과목</button></div>`;
  const L=[]; if(o.sem!=null) L.push(`이번 학기 예상 평균은 <b>${f2(o.sem)}</b>${o.miss?` (아직 안 고른 ${o.miss}과목 빼고)`:""}${o.now!=null?`, 지금까지 합치면 <b>${f2(o.now)} → ${f2(o.after)}</b>`:""}입니다.`);
  if(o.need1!=null){ const a=nt(o.need1); L.push(a?`목표 ${E(o.tgt)}등급이 되려면 이번 학기를 <b>${a}</b>${/닿습니다/.test(a)?".":"으로 마쳐야 합니다."}`:`이번 학기 전 과목이 1등급이어도 <b>${f2(o.best)}</b>라서, 목표 ${E(o.tgt)}등급은 한 학기로는 닿지 않습니다.`);
    if(o.left>0&&B.c&&!(o.need1>5)){ const b=nt(o.needA); L.push(b?`3학년 1학기까지 ${o.left+1}학기 동안 고르게 간다면 학기마다 <b>${b}</b>${/닿습니다/.test(b)?".":"입니다."} (학기마다 학점이 같다고 본 어림)`:`3학년 1학기까지 모두 1등급이어도 <b>${f2(o.bestA)}</b>입니다. 목표를 다시 정해 보세요.`); } }
  if(L.length) h+=`<ul class="ex-go">${L.map(v=>`<li>${v}</li>`).join("")}</ul>`;
  return h+`<div class="ex-n">학점은 표준값에서 시작합니다. 학교 성적표에 맞게 고치세요. 등급이 안 나오는 과목은 빼세요. 대학마다 반영 과목이 달라 실제 대학 내신은 입시앱에서 봅니다.${!c.stu&&B.src!=="ipsi"?" 입시앱에 넣은 지난 학기 내신은 학생 화면에서만 합쳐 셉니다.":""}</div>`; }
/* 처음 손댈 때 기본 과목을 함께 적는다 */
function goalSave(x,c,t,id,patch,msg){ const T=(((x.ng||{}).t)||{})[t], R={}; if(!T) goalRows(x,c,t).forEach(r=>R[r.id]={s:r.s,u:r.u,g:r.g,o:r.o}); if(patch===null) R[id]=null; else R[id]=Object.assign({},R[id]||{},patch); c.save({ng:Object.assign({t:{[t]:R}},c.grades?{now:t}:{})},msg); }
function mountGoal(box,c){ if(!box) return; const h=goalHTML(c.data(),c), fo=focused(box); box.hidden=!h; box.innerHTML=h; if(!h) return;
  const cur=()=>{ const x=c.data(); return [x,term(c,base(x,c).done,x)]; };
  box.onclick=ev=>{ const b=ev.target.closest("button[data-x]"); if(!b) return; const [x,t]=cur(), k=b.dataset.x, id=b.dataset.s; if(k==="gg"){ const r=goalRows(x,c,t).find(v=>v.id===id); goalSave(x,c,t,id,{g:+r.g===+b.dataset.i?0:+b.dataset.i}); } else if(k==="gr") goalSave(x,c,t,id,null); else if(k==="ga") modal("과목 더하기",`<div class="r2"><label>과목<input data-f="s" list="exS3"></label><label>학점<input type="number" min="1" max="10" data-f="u" value="4"></label></div><datalist id="exS3">${(c.gy===1?SUBS[1]:SUBS[2]).map(v=>`<option value="${v}">`).join("")}</datalist>`,m=>{ const s=V(m,'[data-f="s"]'), u=num(V(m,'[data-f="u"]')); if(!s) return "과목을 넣어 주세요."; if(!(u>0&&u<=10)) return "학점은 1~10으로 넣어 주세요."; const [y,tt]=cur(); goalSave(y,c,tt,uid(),{s,u,g:0,o:goalRows(y,c,tt).length+1}); }); };
  box.onchange=ev=>{ const i=ev.target, g=i.dataset.g; if(!g) return; const v=num(i.value), [x,t]=cur(); if(g==="u"){ if(v>0&&v<=10) goalSave(x,c,t,i.dataset.s,{u:v}); return; } if(g==="tgt") c.save({ng:{tgt:v>=1&&v<=5?v:""}}); else c.save({ng:{b:{[g]:v>0?v:""}}}); };
  refocus(box,fo); }

/* 다른 학생에게 넣을 몫 — 날짜 · 과목 · 범위만. 그 학생이 뺀 과목은 되살리지 않고, 체크와 고친 글은 건드리지 않는다 */
function share(kind,item,target){ if(kind==="pf") return {pf:{[item.id]:Object.assign({s:item.s,d:item.d,t:item.t||"",w:item.w||"",n:item.n||""},((target||{}).pf||{})[item.id]?{}:{ok:0,at:item.at||"",st:(item.st||[]).map(z=>({t:z.t,d:z.d,ok:0}))})}};
  const was=(((target||{}).ex||{})[item.id]||{}).sub||{}, sub={}; subs(item).forEach(s=>{ if(s.id in was&&!was[s.id]) return; sub[s.id]={s:s.s,d:s.d,u:s.u||"",o:s.o||0}; }); return {ex:{[item.id]:{t:item.t,from:item.from,to:end(item),at:item.at||"",sub}}}; }
/* 직원 «먼저 볼 학생» 신호 */
function signals(x,t){ const o=[]; exams(x).forEach(e=>{ const n=diff(t,end(e)), S=subs(e); if(n>=7&&n<=21&&S.length&&!S.some(s=>num((rvOf(e,s)||{}).sc)!=null)) o.push({c:"navy",w:1,t:"시험 돌아보기 없음",why:`<b>${E(e.t)}</b> ${mdw(end(e))}에 끝남 — 점수와 틀린 까닭을 아직 남기지 않았습니다.`}); }); exams(x).forEach(e=>{ const n=diff(e.from,t); if(n<0||n>28) return; const S=subs(e), nu=S.filter(s=>!units(s).length); if(n<=21&&(nu.length||!S.length)) o.push({c:"navy",w:1,t:`시험 범위 없음 · D-${n}`,why:`<b>${E(e.t)}</b> ${mdw(e.from)} — ${S.length?nu.map(s=>E(s.s)).join(", ")+" 범위를 아직 적지 않았습니다":"과목을 아직 넣지 않았습니다"}.`});
    const pw=add(mon(t),-7), L=weekLines({ex:{[e.id]:e}},pw); if(L.length&&!L.some(l=>l.on)) o.push({c:"gold",w:2,t:"시험 준비 체크 0",why:`<b>${E(e.t)}</b> D-${n} — 지난주 준비 ${L.length}칸 가운데 체크한 것이 없습니다.`}); });
  const P=perfs(x).filter(p=>!p.ok), late=P.filter(p=>p.d<t&&diff(t,p.d)<=14), soon=P.filter(p=>p.d>=t&&diff(p.d,t)<=3&&!(p.st||[]).some(z=>z.ok)); const nm=p=>`${E(p.s)} «${E(p.t||"수행평가")}» ${mdw(p.d)}`;
  if(late.length) o.push({c:"gold",w:2,t:`수행 마감 지남 ${late.length}`,why:late.map(nm).join("<br>")+" — 냈는지 확인해 주세요."}); if(soon.length) o.push({c:"gold",w:2,t:`수행 D-${diff(soon[0].d,t)} · 준비 전`,why:soon.map(nm).join("<br>")+" — 할 일을 하나도 체크하지 않았습니다."}); return o; }
return {exams,perfs,end,subs,units,weeks,plan,weekLines,steps,ipsi,ikey,marks,mount,mountToday,mountGoal,goalCalc,need,prev,share,signals,col,md,mdw,mon,diff,_:{E,D,Y,add,diff,mon,md,mdw,isD,uid,dday,DW,chip,live,modal,V,num,focused,refocus,SUBS}};
})();
if(typeof window!=="undefined") window.EX=EX;
