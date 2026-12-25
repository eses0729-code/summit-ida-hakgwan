/* mocks.js — 학평 오답 · 복습할 단원 · 외울 단어 범위 (2026-12-26). 직원 화면과 학생 앱이 같이 쓴다. exams.js · lectures12.js 뒤에 읽는다.
   원장 «고1 · 2를 위한 기능 — 추천대로 진행» 여섯 가지 가운데 마지막.
   ★ 문서는 시험 · 수행과 같은 progress/{sid}__exam — mk:{회차}. 규칙을 바꾸지 않는다.
     mk["g1-2026-10"] = {g:학년, y, m, p:1(기출로 연습), at:넣은 날, w:{과목:{번호:{u:단원, c:까닭, ok:다시 풀어 맞힌 날}}}}   지운 것은 null
   ★ 문항마다 무슨 단원인지는 «학생이 고른다» — 회차별 문항표를 가지고 있지 않으므로 짐작해 넣지 않는다. 영어만 번호 자리가 정해져 있어(18 목적 … 43~45 장문) 저절로 붙는다.
   ★ 등급 · 점수를 셈하지 않는다. 점수는 «모의고사 성적»의 일이다.
   ★ 단어는 써밋 보카에 있다 — 여기서는 «어느 회차 몇 번 지문»만 넘긴다. */
const MK=(function(){
const {E,add,diff,mon,md,mdw,isD,live,chip,modal,focused,refocus}=EX._;
const SJ={k:["국어",45],m:["수학",30],e:["영어",45],h:["한국사",20],s:["통합사회",25],c:["통합과학",25]}, KEYS=Object.keys(SJ);
const MON=[3,6,9,10];
/* 단원 — 2022 개정 교과서의 큰 단원 이름 그대로. 고1 3월은 중학교 범위라 따로 둔다 */
const UNIT={
 k:[["독서",["인문 · 예술","사회 · 문화","과학 · 기술","주제 통합"]],["문학",["현대시","현대소설 · 극","고전시가","고전산문","수필"]],["그 밖",["화법과 작문","문법"]]],
 m:[["공통수학1",["다항식","방정식과 부등식","경우의 수","행렬"]],["공통수학2",["도형의 방정식","집합과 명제","함수와 그래프"]],["대수",["지수함수와 로그함수","삼각함수","수열"],2],["미적분Ⅰ",["함수의 극한과 연속","미분","적분"],2],["확률과 통계",["경우의 수","확률","통계"],2],["중학 수학",["수와 식","방정식 · 부등식","함수","도형","확률 · 통계"],1]],
 h:[["한국사",["근대 이전","근대 국가 수립","일제 강점기","대한민국"]]],
 s:[["통합사회1",["통합적 관점","인간 · 사회 · 환경과 행복","자연환경과 인간","문화와 다양성","생활공간과 사회"]],["통합사회2",["인권 보장과 헌법","사회정의와 불평등","시장경제와 지속가능발전","세계화와 평화","미래와 지속가능한 삶"]],["중학 사회",["지리","일반사회"],1]],
 c:[["통합과학1",["과학의 기초","물질과 규칙성","시스템과 상호작용"]],["통합과학2",["변화와 다양성","환경과 에너지","과학과 미래 사회"]],["중학 과학",["물리","화학","생명과학","지구과학"],1]]};
const C={c:"개념을 몰랐어요",a:"풀이가 안 떠올랐어요",v:"단어를 몰랐어요",r:"해석이 안 됐어요",x:"지문이 안 읽혔어요",d:"자료를 잘못 읽었어요",j:"보기 둘에서 헷갈렸어요",l:"안 들렸어요",t:"시간이 모자랐어요",m:"실수했어요"};
const CS={k:"xcjtm",m:"catm",e:"vrjtlm",h:"cdtm",s:"cdjtm",c:"cdatm"};
/* 까닭마다 다시 볼 때 할 일 하나 — «써밋 제안» */
const DO={c:"그 단원 개념을 먼저 다시 보고 풀기",a:"풀이를 덮고 처음부터 혼자 써 보기",v:"틀린 지문 단어부터 외우고 다시 읽기",r:"한 문장씩 끊어 해석해 보기",x:"문단마다 한 줄로 줄여 보기",d:"표 · 그림에서 읽은 것을 말로 적어 보기",j:"정답과 헷갈린 보기의 근거를 지문에서 찾기",l:"대본을 보며 한 번, 안 보고 한 번 다시 듣기",t:"시간을 재고 같은 유형만 모아 풀기",m:"어디서 어긋났는지 풀이에 표시하기"};
/* 영어 — 번호가 곧 유형 */
function eng(n){ return n<=17?"듣기":n<=24?["목적","심경","주장","함축 의미","요지","주제","제목"][n-18]:n===25?"도표":n===26?"내용 일치":n<=28?"안내문":n===29?"어법":n===30?"어휘":n<=34?"빈칸":n===35?"무관한 문장":n<=37?"글의 순서":n<=39?"문장 넣기":n===40?"요약문":"장문"; }
const rounds=x=>live((x||{}).mk).filter(r=>+r.g&&+r.y&&+r.m).sort((a,b)=>b.y-a.y||b.m-a.m||b.g-a.g);
const name=r=>`고${r.g} ${r.y}년 ${r.m}월`, rid=(g,y,m)=>`g${g}-${y}-${m}`;
/* 틀린 문항 줄 — 번호 순 */
function wrong(r,k){ return Object.entries(((r.w||{})[k])||{}).filter(([n,v])=>v&&typeof v==="object"&&+n>=1&&+n<=SJ[k][1]).map(([n,v])=>({n:+n,u:k==="e"?eng(+n):v.u||"",c:v.c||"",ok:v.ok||""})).sort((a,b)=>a.n-b.n); }
const all=r=>KEYS.flatMap(k=>wrong(r,k).map(v=>Object.assign(v,{k}))), left=r=>all(r).filter(v=>!v.ok);
/* 외울 단어 — 틀린 독해 문항(18번부터). 다시 맞힌 문항은 뺀다 */
const words=r=>wrong(r,"e").filter(v=>v.n>=18&&!v.ok).map(v=>v.n);
const nums=L=>L.join(" · ")+"번";
/* 단원마다 모으기 — 여러 회차를 합친다. 많이 남은 것부터 */
function byUnit(R){ const o={}; R.forEach(r=>all(r).forEach(v=>{ if(!v.u) return; const q=v.k+"|"+v.u, z=o[q]=o[q]||{k:v.k,u:v.u,n:0,left:0,at:[]}; z.n++; if(!v.ok){ z.left++; } if(!z.at.includes(r.id)) z.at.push(r.id); })); return Object.values(o).sort((a,b)=>b.left-a.left||b.n-a.n||KEYS.indexOf(a.k)-KEYS.indexOf(b.k)); }
/* 단원 → 무료 EBSi 개념 강좌 하나 */
function lec(k,u){ if(typeof L12==="undefined"||!"mhsc".includes(k)) return null; const a=u.split(" · ")[0], P=L12.pool(SJ[k][0],"EBSi",0).length?L12.pool(SJ[k][0],"EBSi",0):L12.T.filter(t=>t.s===SJ[k][0]&&t.p==="EBSi"); for(const t of P){ const c=t.c.find(z=>z.a===a&&z.st==="개념"); if(c) return {n:c.n,url:L12.link("EBSi",SJ[k][0])}; } return null; }
const top=(L,f)=>{ const o={}; L.forEach(v=>{ const q=f(v); if(q) o[q]=(o[q]||0)+1; }); return Object.entries(o).sort((a,b)=>b[1]-a[1]); };

/* ── 그리기 ── */
const pick={};
function roundHTML(r,c,open){ const A=all(r), L=left(r), S=KEYS.filter(k=>wrong(r,k).length||(r.w||{})[k]), k=S.includes(pick[r.id])?pick[r.id]:S.find(z=>wrong(r,z).some(v=>!v.ok))||S[0], W=k?wrong(r,k):[], ws=words(r);
  let h=`<div class="ex-e mk"><div class="ex-et"><b>${name(r)} 학평</b>${r.p?`<span class="ac-k">기출 연습</span>`:""}<small>${A.length?`틀린 문항 ${A.length} · 다시 맞힘 ${A.length-L.length}`:"아직 문항을 안 골랐습니다"}</small><span class="ex-ac"><button type="button" data-x="rd" data-id="${E(r.id)}">지우기</button></span></div>`;
  if(A.length) h+=`<div class="ex-bar" role="img" aria-label="틀린 ${A.length}문항 가운데 ${A.length-L.length}문항을 다시 맞힘"><i style="width:${Math.round((A.length-L.length)/A.length*100)}%"></i><span>${A.length-L.length}/${A.length}</span></div>`;
  h+=`<div class="mk-s" role="group" aria-label="과목">${KEYS.map(z=>{ const n=wrong(r,z).length, d=n-wrong(r,z).filter(v=>!v.ok).length; return `<button type="button" data-x="${n?"sj":"wn"}" data-id="${E(r.id)}" data-k="${z}" style="--c:${EX.col(SJ[z][0])}" class="${z===k?"on":""}${n?"":" no"}" aria-pressed="${z===k}">${SJ[z][0]}<small>${n?`${d}/${n}`:"+ 넣기"}</small></button>`; }).join("")}</div>`;
  if(k&&W.length){ const t=top(W,v=>v.c)[0];
    h+=`<div class="mk-l">${W.map(v=>`<div class="mk-w${v.ok?" ok":""}"><b>${v.n}번</b><div><span>${v.u?E(v.u):"<em>단원 아직</em>"}</span>${v.c?`<small>${C[v.c]||""}</small>`:""}</div><button type="button" data-x="ok" data-id="${E(r.id)}" data-k="${k}" data-n="${v.n}" aria-pressed="${!!v.ok}">${v.ok?"✓ 맞힘":"다시 맞힘"}</button></div>`).join("")}</div>
     <div class="mk-f">${t?`<span>가장 많은 까닭은 <b>${C[t[0]]}</b> ${t[1]}문항 — ${DO[t[0]]}</span>`:"<span></span>"}<button type="button" class="ex-b g" data-x="wn" data-id="${E(r.id)}" data-k="${k}">${SJ[k][0]} 문항 고치기</button></div>`; }
  if(ws.length) h+=`<div class="mk-v"><div><b>외울 단어 범위</b><span>${name(r)} · ${nums(ws)} 지문</span></div>${c.voca?`<button type="button" class="ex-b" data-x="vo" data-id="${E(r.id)}">보카에서 외우기</button>`:""}</div>`;
  return h+`</div>`; }
function unitHTML(R){ const U=byUnit(R).filter(u=>u.left>0).slice(0,8); if(!U.length) return ""; const mx=Math.max(...U.map(u=>u.n));
  return `<div class="ex-h">다시 볼 단원 <small>남은 문항이 많은 것부터${R.length>1?` · ${R.length}회차 합침`:""}</small></div><div class="mk-u">${U.map(u=>{ const l=lec(u.k,u.u); return `<div>${chip(SJ[u.k][0])}<div class="x"><b>${E(u.u)}</b><div class="b" role="img" aria-label="틀린 ${u.n}문항, 남은 ${u.left}문항"><i style="width:${u.n/mx*100}%"></i><i class="l" style="width:${u.left/mx*100}%;background:${EX.col(SJ[u.k][0])}"></i></div>${l?`<a href="${E(l.url)}" target="_blank" rel="noopener">무료 EBSi — ${E(l.n)}</a>`:""}</div><span>${u.left}문항${u.at.length>1?`<small>${u.at.length}회차에서</small>`:""}</span></div>`; }).join("")}</div>`; }
function panel(x,c){ const R=rounds(x);
  let h=`<div class="ex-top"><div><div class="${c.eye||"eyebrow"}">MOCK REVIEW</div><h2>학평 오답</h2></div><span><button type="button" class="ex-b" data-x="rn">+ 학평</button></span></div>`;
  if(!R.length) return h+`<div class="ex-emp">학력평가에서 틀린 번호만 누르면 다시 볼 단원과 외울 단어 범위가 정리됩니다. 점수는 적지 않아도 됩니다.</div>`;
  h+=unitHTML(R.slice(0,4))+`<div class="ex-h">회차</div>`+roundHTML(R[0],c);
  if(R.length>1) h+=`<details class="ex-old"><summary>지난 회차 ${R.length-1}개</summary>${R.slice(1).map(r=>roundHTML(r,c)).join("")}</details>`;
  return h; }
/* 학생 «오늘» — 넣은 지 4주 안의 회차에서 남은 문항만 */
function todayHTML(x,c){ const t=c.today, R=rounds(x).filter(r=>isD(r.at)&&diff(t,r.at)<=28&&left(r).length); if(!R.length) return "";
  return `<div class="ex-top"><h2>학평 오답 다시 풀기</h2></div>`+R.slice(0,2).map(r=>{ const L=left(r), ws=words(r); return `<div class="ex-t"><span class="ex-dd">${L.length}문항</span><div><b>${name(r)}</b><small>${KEYS.map(k=>[k,L.filter(v=>v.k===k).length]).filter(v=>v[1]).map(([k,n])=>`${SJ[k][0]} ${n}`).join(" · ")}${ws.length?` — 단어는 ${nums(ws)} 지문`:""}</small></div>${ws.length&&c.voca?`<button type="button" data-x="vo" data-id="${E(r.id)}">단어</button>`:`<button type="button" data-x="go">보기</button>`}</div>`; }).join("")+`<button type="button" class="dgs-more" data-x="go">틀린 문항 · 단원 보기 →</button>`; }

/* ── 창 ── */
function roundForm(c){ const y0=+c.today.slice(0,4), m0=+c.today.slice(5,7), Y=[y0,y0-1].filter(y=>y>=2025), s={g:c.gr===2?2:1,y:y0,m:0,p:0};
  const ok=(y,m)=>y<y0||m<=m0, last=()=>MON.filter(m=>ok(s.y,m)).pop()||0; s.m=last(); if(!s.m){ s.y=y0-1; s.m=10; }
  const m=modal("학평 넣기",`<div class="mk-p"></div>`,()=>{ const id=rid(s.g,s.y,s.m), was=((c.data().mk)||{})[id]; if(was) return `${name(s)} 학평은 이미 있습니다.`; pick[id]="k"; c.save({mk:{[id]:{g:s.g,y:s.y,m:s.m,p:s.p,at:c.today,w:{}}}},"학평을 넣었습니다"); setTimeout(()=>wrongForm(c,Object.assign({id},s,{w:{}}),"k"),60); });
  const box=m.querySelector(".mk-p"), B=(k,v,l,dis)=>`<button type="button" data-k="${k}" data-v="${v}" class="${s[k]===v?"on":""}" aria-pressed="${s[k]===v}"${dis?" disabled":""}>${l}</button>`;
  const draw=()=>{ box.innerHTML=`<div class="k">학년</div><div class="ac-ks">${[1,2].map(v=>B("g",v,`고${v}`)).join("")}</div><div class="k">언제 시험인가요</div><div class="ac-ks">${Y.map(v=>B("y",v,`${v}년`)).join("")}</div><div class="ac-ks">${MON.map(v=>B("m",v,`${v}월`,!ok(s.y,v))).join("")}</div><div class="k">어떻게 풀었나요</div><div class="ac-ks">${B("p",0,"학교에서 봤어요")}${B("p",1,"기출로 풀었어요")}</div>`; };
  box.onclick=ev=>{ const b=ev.target.closest("button[data-k]"); if(!b||b.disabled) return; s[b.dataset.k]=+b.dataset.v; if(!ok(s.y,s.m)) s.m=last()||3; const q=`[data-k="${b.dataset.k}"][data-v="${b.dataset.v}"]`; draw(); const n=box.querySelector(q); if(n) n.focus(); };
  m.querySelector('[data-k="ok"]').textContent="틀린 번호 고르기"; draw(); }
const unitsOf=(k,g,m)=>(UNIT[k]||[]).filter(u=>!u[2]||(u[2]===1?g===1&&m===3:g===2)).sort((a,b)=>(b[2]===1)-(a[2]===1));
function wrongForm(c,r,k){ const T=SJ[k], S={}; wrong(r,k).forEach(v=>S[v.n]={u:k==="e"?"":v.u,c:v.c,ok:v.ok}); const was=Object.keys(S); let last="";
  const m=modal(`${name(r)} · ${T[0]}`,`<div class="k">틀린 번호를 모두 누르세요 <small class="n"></small></div><div class="mk-g" role="group" aria-label="문항 번호">${Array.from({length:T[1]},(_,i)=>`<button type="button" data-n="${i+1}">${i+1}</button>`).join("")}</div><div class="mk-r"></div>`,()=>{ const o={}; Object.keys(S).forEach(n=>o[n]=S[n]); was.forEach(n=>{ if(!(n in S)) o[n]=null; }); if(!Object.keys(o).length) return "틀린 번호가 없으면 «취소»를 누르세요."; pick[r.id]=k; c.save({mk:{[r.id]:{w:{[k]:o}}}},`${T[0]} ${Object.keys(S).length}문항을 저장했습니다`); });
  m.querySelector(".bx").classList.add("mk-bx");
  const box=m.querySelector(".mk-r"), U=unitsOf(k,+r.g,+r.m), opt=v=>`<option value="">단원 고르기</option>`+U.map(([a,L])=>`<optgroup label="${a}">${L.map(z=>{ const q=a+" · "+z; return `<option value="${q}"${q===v?" selected":""}>${z}</option>`; }).join("")}</optgroup>`).join("");
  const cs=n=>[...CS[k]].filter(z=>k!=="e"||(z==="l"?n<=17:z==="v"||z==="r"||z==="t"||z==="m"||n>17));
  const draw=()=>{ const N=Object.keys(S).map(Number).sort((a,b)=>a-b); m.querySelector(".n").textContent=N.length?`${N.length}문항`:""; m.querySelectorAll(".mk-g button").forEach(b=>{ const on=b.dataset.n in S; b.classList.toggle("on",on); b.setAttribute("aria-pressed",on); });
    box.innerHTML=N.length?`<div class="k">${k==="e"?"왜 틀렸나요":"무슨 단원이고, 왜 틀렸나요"} <small>모르면 비워 두어도 됩니다</small></div>`+N.map(n=>`<div class="r${n===last?" now":""}"><b>${n}번</b>${k==="e"?`<span>${eng(n)}</span>`:`<select data-u="${n}" aria-label="${n}번 단원">${opt(S[n].u)}</select>`}<select data-c="${n}" aria-label="${n}번 틀린 까닭"><option value="">까닭</option>${cs(n).map(z=>`<option value="${z}"${S[n].c===z?" selected":""}>${C[z]}</option>`).join("")}</select></div>`).join(""):""; };
  m.querySelector(".mk-g").onclick=ev=>{ const b=ev.target.closest("[data-n]"); if(!b) return; const n=b.dataset.n; if(n in S) delete S[n]; else { S[n]={u:"",c:"",ok:""}; last=+n; } draw(); };
  box.onchange=ev=>{ const i=ev.target; if(i.dataset.u) S[i.dataset.u].u=i.value; if(i.dataset.c) S[i.dataset.c].c=i.value; }; draw(); }

function bind(box,c){ box.onclick=ev=>{ const b=ev.target.closest("[data-x]"); if(!b||!box.contains(b)) return; const x=c.data(), k=b.dataset.x, r=rounds(x).find(z=>z.id===b.dataset.id);
    if(k==="rn") roundForm(c); else if(k==="go"&&c.go) c.go(); else if(!r) return;
    else if(k==="sj"){ pick[r.id]=b.dataset.k; paint(box,c); } else if(k==="wn") wrongForm(c,r,b.dataset.k);
    else if(k==="ok"){ const v=(((r.w||{})[b.dataset.k])||{})[b.dataset.n]||{}; pick[r.id]=b.dataset.k; c.save({mk:{[r.id]:{w:{[b.dataset.k]:{[b.dataset.n]:{ok:v.ok?"":c.today}}}}}}); }
    else if(k==="vo"&&c.voca) c.voca(r,words(r));
    else if(k==="rd"){ if(b.dataset.s) c.save({mk:{[r.id]:null}},"학평을 지웠습니다"); else { b.dataset.s=1; b.textContent="한 번 더 누르면 지웁니다"; } } }; }
function paint(box,c){ const fo=focused(box), op=box.querySelector("details.ex-old[open]"), f=box.contains(document.activeElement)&&document.activeElement.dataset.k&&document.activeElement.dataset.id?`[data-id="${document.activeElement.dataset.id}"][data-k="${document.activeElement.dataset.k}"]${document.activeElement.dataset.n?`[data-n="${document.activeElement.dataset.n}"]`:""}`:fo; box.innerHTML=panel(c.data(),c); if(op){ const d=box.querySelector("details.ex-old"); if(d) d.open=true; } bind(box,c); refocus(box,f); }
/* 주간 계획에 설 줄 — 넣고 3주 동안, 과목마다 한 줄 */
function weekLines(x,w){ const o=[]; rounds(x).filter(r=>isD(r.at)&&r.at<=add(w,6)&&diff(w,r.at)<=21).slice(0,2).forEach(r=>{ KEYS.forEach(k=>{ const L=wrong(r,k).filter(v=>!v.ok); if(!L.length) return; const u=k==="e"?"":top(L,v=>v.u).slice(0,2).map(v=>v[0]).join(", "); o.push({s:SJ[k][0],t:`[학평 오답] 고${r.g} ${r.m}월 ${nums(L.slice(0,8).map(v=>v.n))}${L.length>8?` 외 ${L.length-8}문항`:""} 다시 풀기${u?` — ${u}`:""}`}); }); const v=words(r); if(v.length) o.push({s:"영어",t:`[학평 단어] 고${r.g} ${r.m}월 ${nums(v)} 지문 단어`}); }); return o; }
function signals(x,t){ return rounds(x).filter(r=>isD(r.at)&&diff(t,r.at)>=14&&diff(t,r.at)<=42).map(r=>[r,all(r),left(r)]).filter(([,A,L])=>A.length>=3&&A.length===L.length).map(([r,A])=>({c:"navy",w:1,t:`학평 오답 다시 안 풂 ${A.length}`,why:`<b>${E(name(r))}</b> — 2주 넘게 틀린 ${A.length}문항 가운데 다시 푼 것이 없습니다.`})); }
return {rounds,wrong,all,left,words,byUnit,lec,eng,name,SJ,weekLines,signals,panel:(b,c)=>{ if(b) paint(b,c); },today:(b,c)=>{ if(!b) return; const h=todayHTML(c.data(),c); b.hidden=!h; b.innerHTML=h; bind(b,c); }};
})();
if(typeof window!=="undefined") window.MK=MK;
