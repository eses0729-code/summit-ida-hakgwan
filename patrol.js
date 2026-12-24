/* 학습관 앱 — 순찰 (2026-12-25 원장 요청)
   도는 길: [순찰 시작 · 촬영] → 돌며 찍기(소리 없음) → [순찰 마침] → 전원 상태 체크 → 저장.
   자료: Firestore patrols/{id} = { date, at, hm, by, byName, done, st:{ 학생: {s 상태, z 자유석, n 메모, a 조치[]} }, clips:{ 조각: {state, sec, size, until} } }
        patrolConf/main = { consent, consentAt, consentBy, noFilm[], perHour, from, to } · patrolViews = 본 사람(서버만 적음)
   영상은 이 프로젝트에 두지 않는다 — 입시앱 함수 patrolVideo 가 맡아 7일 뒤 지운다(functions/patrolVideo.js).
   index.html 뒤에 붙는 파일이다. $, S, db, auth, esc, toast, tdKey, tdShift, tdLog, dsIc, switchTab … 은 index.html 것을 쓴다. */
(function(){
"use strict";
const FN="https://asia-northeast3-summit-studio-4042d.cloudfunctions.net/patrolVideo";
const KEEP_DAYS=7, CLIP_MAX=10*60, DAY=864e5;
/* 열쇠 · 이름 · 짧은 이름 · 점 색 · 바탕 · 글자 · 무리(good 공부 / warn 살필 것 / off 자리 밖) */
const ST=[
  ["study","학습중","학습","#9A9AA0","#F1F1F3","#111","good"],
  ["focus","집중함","집중","#1D7050","#DFF0E6","#0E4A33","good"],
  ["self","스스로 공부중","스스로","#5C6B84","#EAEEF5","#111","good"],
  ["lecture","인강 시청중","인강","#3E5F99","#E3EBF8","#16294A","good"],
  ["qna","질문·상담중","질문","#7F9BC8","#EEF3FB","#16294A","good"],
  ["drift","집중 못함","집중못함","#D9A800","#FFF3C4","#5C4600","warn"],
  ["drowsy","졸음","졸음","#EF7F00","#FFE0BA","#7A3B00","warn"],
  ["sleep","자고 있음","잠","#D92D20","#FBD3CE","#8A1A10","warn"],
  ["phone","휴대폰·딴짓","딴짓","#8A1A10","#F3D3CE","#8A1A10","warn"],
  ["rest","쉬는 중·식사","휴식","#C4C4C8","#FAFAFA","#6E6E73","off"],
  ["away","자리 비움","자리비움","#6E6E73","#FFFFFF","#4A4A4E","off"],
  ["out","외출중","외출","#111111","#FFFFFF","#111","off"]
].map(([k,l,h,c,b,t,g])=>({k,l,h,c,b,t,g}));
const BY=Object.fromEntries(ST.map(x=>[x.k,x])), ACTS=["깨움","말로 주의","자유석으로 옮김","자리 옮김","물·스트레칭"];
const PT={list:[],conf:{},cur:null,st:{},brush:"focus",free:false,cam:null,up:{},view:null,extra:new Set(),norule:false};
window.PT=PT;
const V=(x)=>`--c:${x.c};--b:${x.b};--t:${x.t}`;
const hm=(ms)=>new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Seoul",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(ms));
const ago=(ms)=>{ const m=Math.max(0,Math.round((Date.now()-ms)/6e4)); return m<1?"방금":m<60?`${m}분 전`:`${Math.floor(m/60)}시간 ${m%60}분 전`; };
const mmss=(s)=>`${String(Math.floor(s/60)).padStart(2,"0")}:${String(Math.floor(s%60)).padStart(2,"0")}`;
const secs=(s)=>s>=60?`${Math.floor(s/60)}분${s%60?` ${s%60}초`:""}`:`${s}초`;
const nid=(p)=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const conf=()=>Object.assign({consent:false,noFilm:[],perHour:3,from:7,to:24},PT.conf);
const today=()=>PT.list.filter(p=>p.date===tdKey()).sort((a,b)=>a.at-b.at);
const doneToday=()=>today().filter(p=>p.done);
const recOf=(p,sid)=>(p&&p.st||{})[sid]||null;
const box=()=>$("ptBox");
/* 2026-12-25 원장 결정 — 순찰은 실장도 원장과 똑같이(촬영 설정·지우기·본 기록). 수납·직원 관리만 원장. */

/* ---------- 1. 메뉴 · 구독 (index.html 의 함수를 감싼다) ---------- */
TABS.push("patrol");
DS_TAB_ICON.patrol="patrol"; DS_I.patrol='<rect x="2" y="6" width="13" height="12" rx="3"/><path d="m15 11 6-3.5v9L15 13"/>';
DS_PAGE.patrol={r:"실장",e:"실장 · 촬영과 상황판",t:"순찰",d:"돌면서 찍고, 마치면 전원 상태를 체크합니다. 영상은 소리 없이 찍고 7일 뒤 지워집니다."};
(function(){ const G=DS_GROUPS.find(g=>g.g==="실장"); if(G&&!G.tabs.includes("patrol")) G.tabs.splice(1,0,"patrol");
  const R=DS_GROUPS_RT.find(g=>g.g==="실장"); if(R&&!R.tabs.includes("patrol")) R.tabs.splice(1,0,"patrol");
  const sec=document.createElement("section"); sec.id="tab-patrol"; sec.hidden=true; sec.innerHTML='<div id="ptBox"></div>'; document.querySelector(".main .wrap").appendChild(sec);
  const nav=$("nav"), b=document.createElement("button"); b.type="button"; b.dataset.tab="patrol"; b.dataset.grp="실장"; b.textContent="순찰"; b.style.display="none"; b.insertAdjacentHTML("afterbegin",dsIc("patrol")); b.onclick=()=>switchTab("patrol");
  const a=nav.querySelector('button[data-tab="siljang"]'); a?a.after(b):nav.appendChild(b); })();
const wrap=(name,f)=>{ const old=window[name]; window[name]=function(...a){ const r=old.apply(this,a); try{ f(...a); }catch(e){ console.warn("순찰:",e); } return r; }; };
wrap("dsAfterSwitch",n=>{ if(n==="patrol") render(); });
wrap("dsBuildBnav",()=>{ if(!isMgr()) return; const m=document.querySelector('#dsBnav button[data-tab="msgs"]'); if(!m) return;
  m.dataset.tab="patrol"; m.innerHTML=dsIc("patrol")+"순찰"; m.onclick=()=>switchTab("patrol"); });
wrap("renderToday",()=>{ const k=$("tdKpis"); if(!k||!isMgr()) return; const L=doneToday(), last=L[L.length-1], w=last?warnOf(last).length:0;
  k.insertAdjacentHTML("beforeend",`<div class="kpi" role="button" tabindex="0" id="ptKpi" style="cursor:pointer"><div class="k">오늘 순찰</div><div class="v num">${L.length}<small>번</small></div><div class="d">${last?`마지막 ${last.hm} · 살필 학생 ${w}명`:"아직 없습니다"}</div></div>`);
  $("ptKpi").onclick=()=>switchTab("patrol"); });
{ const old=window.tdSignals; window.tdSignals=function(s,key){ const out=old(s,key); try{ out.push(...signals(s.id,key)); }catch(e){ console.warn(e); } return out; }; }
wrap("subscribeAll",()=>{ PT.list=[]; PT.conf={}; if(!isMgr()) return;
  _unsub.push(db.collection("patrols").where("date",">=",tdShift(tdKey(),-7)).onSnapshot(s=>{ PT.norule=false; PT.list=s.docs.map(d=>Object.assign({id:d.id},d.data())).filter(p=>!p.dropped); resume(); render(); if(!$("tab-today").hidden) renderToday(); },norule));
  _unsub.push(db.collection("patrolConf").doc("main").onSnapshot(d=>{ PT.conf=d.exists?d.data():{}; render(); },norule));
  setTimeout(flush,1500); });

const norule=(e)=>{ console.warn("순찰 구독",e); PT.norule=true; render(); };

/* 오늘 «먼저 볼 학생» 신호 — 순찰에서 본 사실만 */
function signals(sid,key){
  const out=[], of=(from)=>PT.list.filter(p=>p.done&&p.date>=from&&p.date<=key&&recOf(p,sid)).map(p=>({p,r:recOf(p,sid)}));
  const T=of(key), W=of(tdShift(key,-6)), dz=x=>x.r.s==="drowsy"||x.r.s==="sleep";
  const td=T.filter(dz), wd=W.filter(dz);
  if(td.length>=2) out.push({c:"gold",w:2,t:`오늘 졸음 ${td.length}번`,why:`순찰 ${T.length}번 가운데 졸거나 잔 때: <b>${td.map(x=>x.p.hm).join(" · ")}</b>.`});
  else if(wd.length>=4){ const h={}; wd.forEach(x=>{ const k=+x.p.hm.slice(0,2); h[k]=(h[k]||0)+1; }); const top=Object.entries(h).sort((a,b)=>b[1]-a[1])[0];
    out.push({c:"gold",w:2,t:`졸음 ${wd.length}번 / 7일`,why:`최근 7일 순찰에서 졸거나 잔 것 ${wd.length}번${top[1]>1?` — <b>${top[0]}시대</b>에 ${top[1]}번`:""}.`}); }
  const ph=W.filter(x=>x.r.s==="phone"); if(ph.length>=2) out.push({c:"gold",w:2,t:`휴대폰·딴짓 ${ph.length}번 / 7일`,why:`순찰에서 본 때: ${ph.map(x=>`${tdMD(x.p.date)} ${x.p.hm}`).join(", ")}.`});
  return out;
}
const warnOf=(p)=>Object.entries(p.st||{}).filter(([,r])=>r&&BY[r.s]&&BY[r.s].g==="warn");

/* ---------- 2. 누가 센터에 있나 (출석 체크 기록 그대로) ---------- */
function roster(){
  const R={here:[],out:[],notYet:[],gone:[]};
  sortByNameKo(activeStudents()).forEach(s=>{ const l=tdLog(s.id,tdKey());
    if(l&&l.status==="결석"){} else if(l&&l.outTime) R.gone.push(s); else if(l&&l.outStart) R.out.push(s); else if(l&&(l.inTime||["정상","지각"].includes(l.status))) R.here.push(s); else R.notYet.push(s); });
  return R;
}

/* ---------- 3. 화면 ---------- */
function render(){
  const b=box(); if(!b||$("tab-patrol").hidden) return;
  if(PT.cur){ if(!b.querySelector("#ptGrid")) drawCheck(); else paintAll(); return; }
  drawHome();
}
function drawHome(){
  if(PT.norule){ box().innerHTML='<div class="pt-warn"><span><b>순찰 자료를 아직 열 수 없습니다.</b> 원장님이 Firebase 콘솔에 규칙 v3.5를 게시하면 바로 열립니다. 게시한 뒤 이 화면을 새로 고쳐 주세요.</span></div>'; return; }
  const b=box(), c=conf(), T=doneToday(), last=T[T.length-1], now=new Date(), H=+hm(now.getTime()).slice(0,2), gap=Math.round(60/c.perHour);
  const byH={}; T.forEach(p=>{ const h=+p.hm.slice(0,2); byH[h]=(byH[h]||0)+1; });
  const mine=byH[H]||0, due=last?last.at+gap*6e4:0;
  const say=!last?"오늘 첫 순찰입니다.":Date.now()>=due?`마지막 순찰이 <b>${ago(last.at)}</b>입니다. 지금 도실 차례입니다.`:`마지막 ${last.hm} · 다음은 <b>${hm(due)}쯤</b>이면 됩니다.`;
  let hrs=""; for(let h=c.from;h<c.to;h++){ const n=byH[h]||0, k=Math.max(c.perHour,n); hrs+=`<div class="${h===H?"now":h>H?"fut":""}" title="${h}시 — ${n}번"><span class="d">${Array.from({length:Math.min(k,5)},(_,i)=>`<i class="${i<n?"on":""}"></i>`).join("")}</span>${h}시</div>`; }
  const R=roster();
  b.innerHTML=`
  <div class="pt-top"><div><div class="k">이번 시간 (${H}시)</div><div class="big">${mine}번<small>/ ${c.perHour}번 · 오늘 모두 ${T.length}번</small></div><p>${say}</p></div>
    <div class="pt-go"><button type="button" class="rec" id="ptRec" ${c.consent?"":"disabled"}><i></i>순찰 시작 · 촬영</button><button type="button" class="plain" id="ptPlain">찍지 않고 상태만 체크</button></div>
    <div class="pt-hours">${hrs}</div></div>
  ${c.consent?"":`<div class="pt-warn"><span><b>촬영은 아직 잠겨 있습니다.</b> 학생·보호자 동의를 받은 뒤 아래 «촬영 설정»에서 켜 주세요. 상태 체크는 지금도 됩니다.</span></div>`}
  <div id="ptPend"></div>
  ${last?`<div class="card"><div class="card-h"><h2>지금 상황판</h2><span class="m">${last.hm} 순찰 · ${esc(last.byName||"")}</span></div>${board(last)}</div>`:""}
  <div class="card"><div class="card-h"><h2>오늘 흐름</h2><span class="m">학생마다 순찰 때 모습 · 칸을 누르면 메모</span></div>${matrix(T,R)}</div>
  <div class="card"><div class="card-h"><h2>순찰 기록</h2><span class="m">영상은 7일 동안 원장·실장만 봅니다</span></div>${logs()}</div>
  ${settings(c)}`;
  pend();
}
function board(p){
  const n={}; Object.values(p.st||{}).forEach(r=>{ if(r&&BY[r.s]) n[r.s]=(n[r.s]||0)+1; });
  const L=ST.filter(x=>n[x.k]), tot=L.reduce((a,x)=>a+n[x.k],0)||1;
  const w=warnOf(p).map(([sid,r])=>({sid,r,s:S.students.find(z=>z.id===sid)})).filter(x=>x.s);
  return `<div class="pt-bar" aria-hidden="true">${L.map(x=>`<i style="${V(x)};flex:${n[x.k]}"></i>`).join("")}</div>
    <div class="pt-sum">${L.map(x=>`<span><i class="pt-dot" style="${V(x)}"></i>${x.l} <b>${n[x.k]}</b></span>`).join("")}</div>
    ${w.length?`<div class="pt-sec">살필 학생 <span>${w.length}명 / ${tot}명</span></div><div class="pt-chips">${w.map(({s,r})=>`<span style="border-color:${BY[r.s].c}"><i class="pt-dot" style="${V(BY[r.s])}"></i><b>${esc(s.name)}</b> ${BY[r.s].l}${(r.a||[]).length?` → ${esc(r.a.join(", "))}`:""}</span>`).join("")}</div>`:`<div class="hint" style="margin:0">졸거나 딴짓한 학생이 없었습니다.</div>`}`;
}
function matrix(T,R){
  const L=T.slice(-24); if(!L.length) return '<div class="empty">순찰을 마치면 학생마다 한 줄로 쌓입니다.</div>';
  const ids=new Set(); L.forEach(p=>Object.keys(p.st||{}).forEach(i=>ids.add(i)));
  const rows=sortByNameKo(S.students.filter(s=>ids.has(s.id)));
  return `<div class="pt-mx"><table><tr><th class="n">학생</th>${L.map(p=>`<th>${p.hm}</th>`).join("")}</tr>${rows.map(s=>`<tr><td class="n">${esc(s.name)}</td>${L.map(p=>{ const r=recOf(p,s.id), x=r&&BY[r.s];
    return `<td>${x?`<div style="${V(x)}" title="${esc(`${p.hm} ${x.l}${r.z?" · 자유석":""}${r.n?" — "+r.n:""}${(r.a||[]).length?" → "+r.a.join(", "):""}`)}">${x.h}${r.z?"·자유":""}</div>`:'<div class="z">–</div>'}</td>`; }).join("")}</tr>`).join("")}</table></div>`;
}
function logs(){
  const L=PT.list.filter(p=>p.done).sort((a,b)=>b.at-a.at).slice(0,60); if(!L.length) return '<div class="empty">아직 순찰 기록이 없습니다.</div>';
  let d=""; return `<div class="pt-log">${L.map(p=>{ const h=p.date!==d?`<div class="pt-sec" style="margin:${d?16:0}px 0 0">${tdMD(p.date)}</div>`:""; d=p.date; const w=warnOf(p).length, n=Object.keys(p.st||{}).length;
    return h+`<div class="pt-l"><div class="t">${p.hm}</div><div class="m"><b>${esc(p.byName||"")}</b> · ${n}명 체크${w?` · 살필 학생 <b>${w}명</b>`:""}${p.memo?`<br>${esc(p.memo)}`:""}</div><div class="v">${clips(p)}${isMgr()?`<button class="btn sm ghost" type="button" data-pt-del="${p.id}" aria-label="${p.hm} 순찰 기록 지우기">지우기</button>`:""}</div></div>`; }).join("")}</div>`;
}
function clips(p){
  const C=Object.entries(p.clips||{}).sort(([a],[b])=>a<b?-1:1);
  return C.map(([cid,c],i)=>{ const u=PT.up[cid], no=C.length>1?` ${i+1}`:"";
    if(c.state==="ok"){ const left=Math.ceil((c.until-Date.now())/DAY); return left>0?`<button class="btn sm" type="button" data-pt-see="${p.id}|${cid}">영상${no} 보기 · ${secs(c.sec||0)}</button>`:`<span class="up">영상${no} 보관 끝남</span>`; }
    if(c.state==="gone") return `<span class="up">영상${no} 지움</span>`;
    if(u) return `<span class="up">영상${no} 올리는 중 ${u.pct}%<u><i style="width:${u.pct}%"></i></u></span>`;
    return `<span class="up">영상${no} — 찍은 기기에서 아직 안 올라옴</span>`; }).join("");
}
function settings(c){
  const no=new Set(c.noFilm||[]);
  return `<div class="card"><div class="card-h"><h2>촬영 설정</h2><span class="m">원장·실장만 봅니다</span></div><div class="pt-set">
    <div class="row"><b>동의 확인</b><div><p>학생이 찍히는 영상이라 학생(만 14세 미만은 보호자)의 동의를 먼저 받아 주세요. 동의서와 안내문을 인쇄해 쓰실 수 있습니다. 법률 검토를 거친 문안은 아니니 한 번 읽어 보고 쓰세요.</p>
      <div class="pt-chips"><button type="button" id="ptForm">동의서 인쇄</button><button type="button" id="ptPoster">출입문 안내문 인쇄</button></div>
      <label class="ck" style="display:flex;gap:10px;margin-top:12px;font-weight:700"><input type="checkbox" id="ptConsent" ${c.consent?"checked":""} style="width:20px;height:20px"> 학생·보호자에게 촬영 동의를 받았습니다</label>${c.consent&&c.consentAt?`<p style="margin:6px 0 0 30px">${esc(c.consentBy||"")} · ${tdMD(tdKey(new Date(c.consentAt)))} 켬</p>`:""}</div></div>
    <div class="row"><b>찍지 않는 학생</b><div><p>동의하지 않은 학생을 누르세요. 촬영을 시작할 때와 상태판에 이름이 뜹니다.</p><div class="pt-chips">${sortByNameKo(activeStudents()).map(s=>`<button type="button" data-pt-no="${s.id}" aria-pressed="${no.has(s.id)}" style="${no.has(s.id)?"background:#111;color:#fff;border-color:#111":""}">${esc(s.name)}</button>`).join("")}</div></div></div>
    <div class="row"><b>한 시간에 도는 횟수</b><div class="pt-chips">${[1,2,3,4,5].map(n=>`<button type="button" data-pt-per="${n}" aria-pressed="${n===c.perHour}" style="${n===c.perHour?"background:#111;color:#fff;border-color:#111":""}">${n}번</button>`).join("")}</div></div>
    <div class="row"><b>영상을 보거나 지운 기록</b><div><button class="btn sm ghost" type="button" id="ptViews">최근 기록 보기</button><div id="ptViewList" style="margin-top:10px"></div></div></div></div></div>`;
}

/* ---------- 4. 순찰 시작 · 상태 체크 ---------- */
async function start(video){
  if(!isMgr()) return; const at=Date.now(), id=nid("p"), R=roster();
  PT.cur=id; PT.st={}; PT.extra=new Set(); PT.memo=""; PT.brush="focus"; PT.free=false;
  R.here.forEach(s=>PT.st[s.id]={s:"study",z:0,n:"",a:[]}); R.out.forEach(s=>PT.st[s.id]={s:"out",z:0,n:"",a:[]});
  const doc={date:tdKey(),at,hm:hm(at),by:currentUser.uid,byName:dsMyName(),done:false,st:PT.st,clips:{}};
  PT.list=PT.list.concat([Object.assign({id},doc)]);
  if(video){ const ok=await openCam(id); if(!ok){ PT.cur=null; PT.list=PT.list.filter(p=>p.id!==id); render(); return; } }
  mark(id); db.collection("patrols").doc(id).set(doc).catch(fbErr);
  drawCheck(); window.scrollTo(0,0);
}
/* 앱이 닫혔다 열려도 40분 안의 순찰은 이어서 — 이 기기에서 시작한 것만(같은 계정을 여러 기기에서 써도 섞이지 않게) */
const mark=(id)=>{ try{ id?localStorage.setItem("pt_cur",id):localStorage.removeItem("pt_cur"); }catch(e){} };
const marked=()=>{ try{ return localStorage.getItem("pt_cur"); }catch(e){ return null; } };
function resume(){
  if(PT.cur) return; const p=PT.list.find(x=>!x.done&&x.id===marked()&&Date.now()-x.at<40*6e4);
  if(p){ PT.cur=p.id; PT.st=JSON.parse(JSON.stringify(p.st||{})); PT.memo=p.memo||""; }
}
function drawCheck(){
  const b=box(), p=PT.list.find(x=>x.id===PT.cur)||{hm:""}; if(!b) return;
  b.innerHTML=`<div class="pt-brush"><p class="h"><b>${p.hm} 순찰</b> — 모두 «학습중»으로 놓았습니다. 다른 학생만 바꾸면 됩니다. 상태를 고르고 이름을 누르세요.</p>
    <div class="pt-pal" role="group" aria-label="상태 고르기">${ST.map(x=>`<button type="button" data-pt-b="${x.k}" style="${V(x)}" aria-pressed="${!PT.free&&PT.brush===x.k}"><i></i><span class="l">${x.l}</span><span class="s">${x.h}</span></button>`).join("")}<span class="sep"></span><button type="button" data-pt-free="1" aria-pressed="${PT.free}">자유석</button></div></div>
    <div id="ptGrid"></div>
    <div class="field" style="margin-top:18px"><label class="f" for="ptMemo">이번 순찰 메모 (선택)</label><input type="text" id="ptMemo" maxlength="120" placeholder="예) 3열 히터 바람이 셈 · 복도 소음" value="${esc(PT.memo||"")}"></div>
    <div class="pt-end"><span id="ptCount"></span><button type="button" id="ptSave">체크 끝 · 저장</button></div>
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">${conf().consent?'<button class="btn ghost" type="button" id="ptMore">영상 더 찍기</button>':""}<button class="btn ghost" type="button" id="ptDrop">이번 순찰 버리기</button></div>`;
  paintAll();
}
function tile(s){
  const r=PT.st[s.id], x=BY[r.s]||BY.study, tr=doneToday().slice(-8), no=(conf().noFilm||[]).includes(s.id);
  return `<div class="pt-s ${no?"nofilm":""}" role="button" tabindex="0" data-pt-s="${s.id}" style="${V(x)}" aria-label="${esc(s.name)} ${x.l}${r.z?" 자유석":""}"><b>${esc(s.name)} <span>${esc(s.grade||"")}</span></b><em>${x.l}${r.z?' <span class="pt-tag">자유석</span>':""}</em>${r.n||(r.a||[]).length?`<span class="nt">${esc([...(r.a||[]),r.n].filter(Boolean).join(" · "))}</span>`:""}<span class="tr" aria-hidden="true">${tr.map(p=>{ const o=recOf(p,s.id); return `<i style="--c:${o&&BY[o.s]?BY[o.s].c:"#EBEBEB"}"></i>`; }).join("")}</span><button type="button" class="more" data-pt-m="${s.id}" aria-label="${esc(s.name)} 메모·조치">⋯</button></div>`;
}
function paintAll(){
  const g=$("ptGrid"); if(!g) return; const R=roster(), on=sortByNameKo(S.students.filter(s=>PT.st[s.id])), off=R.notYet.concat(R.here,R.out).filter(s=>!PT.st[s.id]);
  g.innerHTML=(on.length?`<div class="pt-grid">${on.map(tile).join("")}</div>`:`<div class="pt-none"><b>오늘 출석 체크에 등원한 학생이 없습니다</b><p>지금 센터에 있는 학생을 아래에서 누르세요. 거의 다 와 있으면 모두 넣고, 없는 학생만 «⋯ → 빼기» 하면 됩니다.</p></div>`)
    +(off.length?`<div class="pt-sec">등원 기록이 없는 학생 <span>센터에 있으면 누르세요 · 등원 시각은 «출석 체크»에서 찍습니다</span></div><div class="pt-chips">${off.length>1?`<button type="button" id="ptAll" style="background:#111;color:#fff;border-color:#111">${off.length}명 모두 넣기</button>`:""}${off.map(s=>`<button type="button" data-pt-add="${s.id}">+ ${esc(s.name)}</button>`).join("")}</div>`:"");
  count();
}
function count(){ const w=Object.values(PT.st).filter(r=>BY[r.s]&&BY[r.s].g==="warn").length, n=Object.keys(PT.st).length, c=$("ptCount"); if(c) c.innerHTML=`${n}명 <span class="s">· 살필 학생 ${w}명</span>`; }
let _sv=null; function push(sid){ clearTimeout(_sv); const id=PT.cur; PT.dirty=Object.assign(PT.dirty||{},{[sid]:PT.st[sid]});
  _sv=setTimeout(()=>{ const st=PT.dirty; PT.dirty=null; if(PT.cur===id) db.collection("patrols").doc(id).set({st},{merge:true}).catch(fbErr); },700); }
function repaint(sid){ const el=document.querySelector(`[data-pt-s="${sid}"]`), s=S.students.find(x=>x.id===sid); if(el&&s) el.outerHTML=tile(s); count(); push(sid); }
function tap(sid){ const r=PT.st[sid]; if(!r) return; if(PT.free) r.z=r.z?0:1; else r.s=r.s===PT.brush?"study":PT.brush; repaint(sid); }
async function done(){
  clearTimeout(_sv); const id=PT.cur, p=PT.list.find(x=>x.id===id); PT.memo=($("ptMemo")||{}).value||"";
  if(!Object.keys(PT.st).length&&!await ask("체크한 학생이 없습니다\n이대로 저장할까요?",{ok:"저장"})) return;
  const v={st:PT.st,memo:PT.memo.trim(),done:true,endAt:Date.now()}; if(p) Object.assign(p,v); PT.dirty=null; PT.cur=null; mark(null);
  db.collection("patrols").doc(id).set(v,{merge:true}).then(()=>toast("순찰을 저장했습니다")).catch(fbErr); render(); window.scrollTo(0,0); flush();
}
async function drop(){
  if(!await ask("이번 순찰을 버립니다\n적은 상태와 이 기기에 남은 영상이 지워집니다.",{ok:"순찰 버리기",slide:true})) return; const id=PT.cur; clearTimeout(_sv); PT.dirty=null; PT.cur=null; mark(null);
  await forget(id); PT.list=PT.list.filter(p=>p.id!==id);
  db.collection("patrols").doc(id).set({done:true,dropped:true,st:{},memo:"버린 순찰",endAt:Date.now()},{merge:true}).catch(fbErr); render();
}
/* 잘못 넣은 학생 빼기 — 저장된 칸도 지운다(합쳐 쓰기로는 지워지지 않는다) */
function takeOut(sid){ delete PT.st[sid]; if(PT.dirty) delete PT.dirty[sid]; const p=PT.list.find(x=>x.id===PT.cur); if(p&&p.st) delete p.st[sid];
  db.collection("patrols").doc(PT.cur).update({["st."+sid]:firebase.firestore.FieldValue.delete()}).catch(fbErr); paintAll(); }
/* 메모 · 조치 · 생활 코멘트 */
function more(sid){
  const s=S.students.find(x=>x.id===sid), r=PT.st[sid]; if(!s||!r) return;
  dlg(`<h3>${esc(s.name)}</h3><p class="p">${BY[r.s].l}${r.z?" · 자유석":""}</p>
    <label class="f">한 일</label><div class="pt-chips">${ACTS.map(a=>`<button type="button" data-pt-a="${a}" aria-pressed="${(r.a||[]).includes(a)}" style="${(r.a||[]).includes(a)?"background:#111;color:#fff;border-color:#111":""}">${a}</button>`).join("")}</div>
    <label class="f" for="ptN">메모</label><div class="field"><input type="text" id="ptN" maxlength="80" value="${esc(r.n||"")}" placeholder="예) 어제 늦게 잤다고 함"></div>
    <label class="ck"><input type="checkbox" id="ptLife"> <span>생활 코멘트로도 남기기<br><span style="color:#6E6E73">학부모 월말 리포트 «생활 관리»에 날짜와 함께 실립니다</span></span></label>
    <div class="a"><button class="btn ghost" type="button" id="ptOut">여기 없음 · 빼기</button><button class="btn" type="button" id="ptNOk">남기기</button></div>`,d=>{
    d.querySelectorAll("[data-pt-a]").forEach(b=>b.onclick=()=>{ const on=b.getAttribute("aria-pressed")!=="true"; b.setAttribute("aria-pressed",on); b.style.cssText=on?"background:#111;color:#fff;border-color:#111":""; });
    d.querySelector("#ptOut").onclick=()=>{ close(); takeOut(sid); };
    d.querySelector("#ptNOk").onclick=()=>{ r.a=[...d.querySelectorAll("[data-pt-a][aria-pressed=true]")].map(b=>b.dataset.ptA); r.n=d.querySelector("#ptN").value.trim(); if(r.a.includes("자유석으로 옮김")) r.z=1;
      if(d.querySelector("#ptLife").checked) life(sid,r); close(); repaint(sid); }; });
}
function life(sid,r){
  const key=tdKey(), p=PT.list.find(x=>x.id===PT.cur)||{hm:hm(Date.now())}, l=tdLog(sid,key); if(!l){ alert("오늘 출석 기록이 없어 생활 코멘트로 남기지 못했습니다. 출석 체크를 먼저 해 주세요."); return; }
  const text=`${p.hm} 순찰 — ${BY[r.s].l}${(r.a||[]).length?`, ${r.a.join(" · ")}`:""}${r.n?`. ${r.n}`:""}`;
  l.comments=(l.comments||[]).concat([{role:"실장",text,ts:Date.now()}]); save(); toast("생활 코멘트에 남겼습니다");
}
function dlg(html,f){ close(); const d=document.createElement("div"); d.className="pt-dlg"; d.setAttribute("role","dialog"); d.setAttribute("aria-modal","true"); d.innerHTML=`<div>${html}</div>`; document.body.appendChild(d);
  d.addEventListener("click",e=>{ if(e.target===d||e.target.closest("[data-pt-x]")) close(); }); if(f) f(d); }
function close(){ document.querySelectorAll(".pt-dlg").forEach(d=>d.remove()); }

/* ---------- 5. 촬영 — 소리 없이. 찍는 대로 이 기기에 조금씩 남겨 끊겨도 잃지 않는다 ---------- */
const MIMES=["video/mp4;codecs=avc1.640028","video/mp4;codecs=avc1","video/mp4","video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"];
function openCam(pid){ return new Promise(async res=>{
  if(!navigator.mediaDevices||!window.MediaRecorder){ alert("이 기기의 브라우저는 촬영을 지원하지 않습니다. 크롬이나 사파리 최신판에서 열어 주세요."); return res(false); }
  let stream; try{ stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:24,max:30}}}); }
  catch(e){ alert(e&&e.name==="NotAllowedError"?"카메라 사용이 막혀 있습니다. 브라우저 주소창 옆 설정에서 카메라를 «허용»으로 바꿔 주세요.":`카메라를 열지 못했습니다 — ${e&&(e.message||e.name)||e}`); return res(false); }
  const no=(conf().noFilm||[]).map(studentName).filter(n=>n!=="–");
  const el=document.createElement("div"); el.id="ptCam"; el.innerHTML=`<video muted playsinline autoplay></video><div class="h"><i class="r"></i><time>00:00</time><span class="q">소리 없이 찍는 중</span></div><div class="f"><button type="button" id="ptStop">순찰 마침</button></div>${no.length?`<div class="no" style="padding-bottom:18px;background:rgba(0,0,0,.75)">찍지 않기: ${esc(no.join(", "))}</div>`:""}`;
  document.body.appendChild(el); const v=el.querySelector("video"); v.srcObject=stream; v.play().catch(()=>{});
  const mime=MIMES.find(m=>{ try{ return MediaRecorder.isTypeSupported(m); }catch(e){ return false; } })||"", cid=nid("c"), t0=Date.now(); let seq=0, over=false, lock=null, q=Promise.resolve();
  const rec=new MediaRecorder(stream,Object.assign({videoBitsPerSecond:1200000},mime?{mimeType:mime}:{})), type=(rec.mimeType||mime||"video/mp4").split(";")[0];
  try{ lock=await navigator.wakeLock.request("screen"); }catch(e){}
  try{ const A=new (window.AudioContext||window.webkitAudioContext)(), o=A.createOscillator(), g=A.createGain(); o.connect(g); g.connect(A.destination); g.gain.value=.08; o.frequency.value=880; o.start(); o.stop(A.currentTime+.18); setTimeout(()=>A.close(),500); }catch(e){}
  await idb("clips","put",{cid,pid,type,at:t0,sec:0,done:false}).catch(()=>{});
  rec.ondataavailable=e=>{ if(!e.data||!e.data.size) return; const n=seq++; q=q.then(()=>idb("chunks","put",{k:`${cid}#${String(n).padStart(5,"0")}`,cid,b:e.data})).catch(err=>{ console.warn("조각 저장",err); PT.mem=(PT.mem||{}); (PT.mem[cid]=PT.mem[cid]||[]).push([n,e.data]); }); };
  const tick=setInterval(()=>{ const s=Math.floor((Date.now()-t0)/1000); el.querySelector("time").textContent=mmss(s); if(s>=CLIP_MAX) finish("10분이 되어 멈췄습니다. 이어서 찍으려면 «영상 더 찍기»를 누르세요."); },500);
  const finish=(why)=>{ if(over) return; over=true; clearInterval(tick); const sec=Math.round((Date.now()-t0)/1000);
    const end=async()=>{ await q; stream.getTracks().forEach(t=>t.stop()); try{ lock&&lock.release(); }catch(e){} el.remove();
      await idb("clips","put",{cid,pid,type,at:t0,sec,done:true}).catch(()=>{}); const p=PT.list.find(x=>x.id===pid); if(p) p.clips=Object.assign({},p.clips,{[cid]:{sec}});
      db.collection("patrols").doc(pid).set({clips:{[cid]:{sec}}},{merge:true}).catch(fbErr); if(why) toast(why); flush(); };
    if(rec.state==="inactive") end(); else { rec.onstop=end; rec.stop(); } };
  stream.getVideoTracks()[0].addEventListener("ended",()=>finish("촬영이 끊겨 여기까지 담았습니다. 이어서 찍으려면 «영상 더 찍기»를 누르세요."));
  document.addEventListener("visibilitychange",function f(){ if(over){ document.removeEventListener("visibilitychange",f); return; } if(document.hidden) finish("화면이 꺼지거나 다른 앱으로 가서 여기까지 담았습니다."); });
  el.querySelector("#ptStop").onclick=()=>finish(); rec.onerror=()=>finish("촬영이 끊겨 여기까지 담았습니다."); rec.start(4000); res(true);
}); }

/* ---------- 6. 이 기기의 임시 보관 → 올리기 ---------- */
let _db=null; function idbOpen(){ return _db||(_db=new Promise((ok,no)=>{ const r=indexedDB.open("summit-patrol",1); r.onupgradeneeded=()=>{ r.result.createObjectStore("clips",{keyPath:"cid"}); const s=r.result.createObjectStore("chunks",{keyPath:"k"}); s.createIndex("cid","cid"); }; r.onsuccess=()=>ok(r.result); r.onerror=()=>{ _db=null; no(r.error); }; })); }
async function idb(st,op,a,b){ const d=await idbOpen(); return new Promise((ok,no)=>{ const t=d.transaction(st,/get/.test(op)?"readonly":"readwrite"), s=t.objectStore(st), r=op==="byCid"?s.index("cid").getAll(a):s[op](...(a===undefined?[]:[a])); let v; r.onsuccess=()=>{ v=r.result; }; t.oncomplete=()=>ok(v); t.onerror=()=>no(t.error); t.onabort=()=>no(t.error); }); }
const chunksOf=async(cid)=>(await idbOpen(),new Promise(async(ok,no)=>{ const d=await idbOpen(), r=d.transaction("chunks").objectStore("chunks").index("cid").getAll(cid); r.onsuccess=()=>ok(r.result||[]); r.onerror=()=>no(r.error); }));
async function wipe(cid){ for(const c of await chunksOf(cid)) await idb("chunks","delete",c.k); await idb("clips","delete",cid); if(PT.mem) delete PT.mem[cid]; }
async function forget(pid){ try{ for(const c of (await idb("clips","getAll"))||[]) if(c.pid===pid) await wipe(c.cid); }catch(e){} }
async function call(d){ const idToken=await auth.currentUser.getIdToken(); const r=await fetch(FN,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({data:Object.assign({idToken},d)})}); const j=await r.json().catch(()=>({})); if(!r.ok||j.error) throw new Error((j.error&&j.error.message)||`응답 ${r.status}`); const x=j.result||{}; if(!x.ok) throw new Error(x.까닭||"처리하지 못했습니다"); return x; }
function put(url,blob,type,cid){ return new Promise((ok,no)=>{ const x=new XMLHttpRequest(); x.open("PUT",url); x.setRequestHeader("Content-Type",type); x.upload.onprogress=e=>{ if(e.lengthComputable) prog(cid,Math.round(e.loaded/e.total*100)); }; x.onload=()=>x.status>=200&&x.status<300?ok():no(new Error(`올리기 응답 ${x.status}`)); x.onerror=()=>no(new Error("인터넷이 끊겼습니다")); x.send(blob); }); }
function prog(cid,pct){ PT.up[cid]={pct}; if(PT.cur) return; clearTimeout(PT._pr); PT._pr=setTimeout(pend,150); }
let _busy=false; async function flush(){
  if(_busy||!isMgr()||!navigator.onLine) return; _busy=true;
  try{ const L=((await idb("clips","getAll"))||[]).sort((a,b)=>a.at-b.at);
    for(const c of L){
      if(document.getElementById("ptCam")&&!c.done) continue;
      if(Date.now()-c.at>KEEP_DAYS*DAY){ await wipe(c.cid); continue; }
      const mem=((PT.mem||{})[c.cid]||[]).map(([n,b])=>({k:`${c.cid}#${String(n).padStart(5,"0")}`,b})), ch=(await chunksOf(c.cid)).concat(mem).sort((a,b)=>a.k<b.k?-1:1); if(!ch.length){ await wipe(c.cid); continue; }
      const blob=new Blob(ch.map(x=>x.b),{type:c.type}); PT.up[c.cid]={pct:0};
      try{ const u=await call({할:"올리기",id:c.pid,cid:c.cid,mime:c.type,size:blob.size}); if(!u.이미){ await put(u.url,blob,c.type,c.cid); await call({할:"끝",id:c.pid,cid:c.cid,sec:c.sec||ch.length*4}); } await wipe(c.cid); delete PT.up[c.cid]; delete (PT.fail||{})[c.cid]; }
      catch(e){ delete PT.up[c.cid]; PT.fail=Object.assign(PT.fail||{},{[c.cid]:e.message}); console.warn("순찰 영상 올리기",e); } } }
  catch(e){ console.warn("순찰 임시 보관",e); } finally{ _busy=false; pend(); }
}
window.addEventListener("online",()=>flush()); setInterval(()=>{ if(!PT.cur&&!document.hidden) flush(); },120000);
async function pend(){
  const b=$("ptPend"); if(!b) return; let L=[]; try{ L=(await idb("clips","getAll"))||[]; }catch(e){}
  const bad=Object.values(PT.fail||{})[0], up=Object.values(PT.up)[0];
  b.innerHTML=!L.length?"":up?`<div class="pt-warn" style="background:#fff;border-color:var(--line)"><span class="up" style="flex:1">영상 ${L.length}개 올리는 중 — ${up.pct}%. 이 화면을 켜 두세요.</span></div>`
    :`<div class="pt-warn"><span>이 기기에 아직 안 올린 영상 <b>${L.length}개</b>가 있습니다${bad?` — ${esc(bad)}`:""}.</span><button class="btn sm" type="button" id="ptRetry">지금 올리기</button></div>`;
}

/* ---------- 7. 영상 보기 · 설정 · 인쇄 ---------- */
async function see(v){
  const [id,cid]=v.split("|"), p=PT.list.find(x=>x.id===id); dlg('<p class="p">영상을 여는 중…</p>');
  try{ const x=await call({할:"보기",id,cid}), c=(p.clips||{})[cid]||{};
    dlg(`<h3>${tdMD(p.date)} ${p.hm} 순찰</h3><p class="p">${esc(p.byName||"")} · ${secs(c.sec||0)} · ${tdMD(tdKey(new Date(c.until)))} ${hm(c.until)}에 지워집니다. 본 기록이 남습니다.</p><video controls playsinline muted autoplay controlslist="nodownload" src="${esc(x.url)}"></video><div class="a">${isMgr()?`<button class="btn ghost" type="button" id="ptVDel">영상 지우기</button>`:""}<button class="btn" type="button" data-pt-x="1">닫기</button></div>`,d=>{
      const vd=d.querySelector("video"); vd.oncontextmenu=e=>e.preventDefault(); vd.onerror=()=>vd.insertAdjacentHTML("afterend",'<p class="p" style="margin-top:10px">이 기기에서는 이 형식을 재생하지 못합니다. PC 크롬에서 열어 주세요.</p>');
      const k=d.querySelector("#ptVDel"); if(k) k.onclick=async()=>{ if(!await ask("이 영상을 지웁니다\n되돌릴 수 없습니다.",{ok:"영상 지우기",slide:true})) return; try{ await call({할:"지우기",id,cid}); toast("영상을 지웠습니다"); close(); }catch(e){ alert(e.message); } }; }); }
  catch(e){ dlg(`<h3>영상을 열지 못했습니다</h3><p class="p">${esc(e.message)}</p><div class="a"><button class="btn" type="button" data-pt-x="1">닫기</button></div>`); }
}
const setConf=(v)=>db.collection("patrolConf").doc("main").set(v,{merge:true}).then(()=>toast("저장했습니다")).catch(fbErr);
async function views(){ const b=$("ptViewList"); b.textContent="불러오는 중…"; try{ const s=await db.collection("patrolViews").orderBy("at","desc").limit(30).get(); const L=s.docs.map(d=>d.data());
  b.innerHTML=L.length?`<table><tr><th>때</th><th>사람</th><th>한 일</th><th>순찰</th></tr>${L.map(x=>{ const p=PT.list.find(z=>z.id===x.pid); return `<tr><td>${tdMD(tdKey(new Date(x.at)))} ${hm(x.at)}</td><td>${esc(x.byName||"")} (${esc(x.role||"")})</td><td>${x.act==="지움"?"지움":"봄"}</td><td>${p?`${tdMD(p.date)} ${p.hm}`:"지난 순찰"}</td></tr>`; }).join("")}</table>`:"아직 기록이 없습니다."; }catch(e){ b.textContent="불러오지 못했습니다 — 규칙 v3.5를 게시했는지 확인하세요."; } }
function paper(kind){
  const css=`@page{size:A4;margin:18mm}body{font-family:Pretendard,"Malgun Gothic",sans-serif;color:#111;line-height:1.65;font-size:11.5pt;letter-spacing:-.01em}h1{font-size:21pt;margin:0 0 4mm}h2{font-size:12.5pt;margin:6mm 0 1.5mm}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:2.6mm 3mm;text-align:left;vertical-align:top;font-size:10.8pt}th{width:34mm;background:#f4f4f2}.sg{display:grid;grid-template-columns:1fr 1fr;gap:7mm 10mm;margin-top:9mm}.sg div{border-bottom:1px solid #111;padding-bottom:1.5mm;height:9mm;display:flex;align-items:flex-end}.c{margin-top:5mm;font-weight:700}.p{text-align:center;padding-top:32mm}.p h1{font-size:38pt;margin-bottom:12mm}.p p{font-size:18pt;margin:4mm 0}.p .s{font-size:13pt;color:#444;margin-top:16mm;line-height:1.8}`;
  const rows=[["찍는 까닭","자습 지도와 안전 확인, 졸거나 힘들어하는 학생을 바로 돕기"],["남기는 것","소리 없는 순찰 영상 · 순찰 때의 학습 상태(학습중 · 졸음 등)와 메모"],["영상 보관","찍은 날부터 7일. 그 뒤 자동으로 지웁니다"],["보는 사람","원장 · 실장. 볼 때마다 기록이 남습니다"],["밖으로","다른 곳에 주거나 홍보에 쓰지 않습니다. 파일은 학원이 쓰는 Google 클라우드에 보관합니다"],["학습 상태 기록","재원하는 동안 학습 지도에 쓰고, 생활 코멘트로 남긴 것은 학부모 리포트에 실립니다"]];
  const form=`<h1>자습실 순찰 촬영 안내와 동의서</h1><p>써밋대치IDA 학습관은 실장이 한 시간에 ${conf().perHour}번쯤 자습실을 돌며 휴대폰이나 태블릿으로 짧은 영상을 찍습니다.</p><table>${rows.map(([a,b])=>`<tr><th>${a}</th><td>${b}</td></tr>`).join("")}</table>
    <h2>동의하지 않을 수 있습니다</h2><p style="margin:0">동의하지 않아도 학습관 이용에 불이익이 없습니다. 그 학생은 찍지 않도록 자리를 살피고 상태만 적습니다. 동의한 뒤에도 언제든 거둘 수 있고, 내가 찍힌 영상을 보거나 지워 달라고 할 수 있습니다. 문의는 원장에게 해 주세요.</p>
    <p class="c">☐ 순찰 영상 촬영에 동의합니다　　☐ 동의하지 않습니다<br>☐ 순찰 때 학습 상태를 적는 것에 동의합니다　　☐ 동의하지 않습니다</p><div class="sg"><div>날짜 :</div><div>학생 이름 · 서명 :</div><div>보호자 이름 · 서명 :</div><div>학생과의 관계 :</div></div><p style="font-size:9.5pt;color:#555;margin-top:5mm">만 14세 미만 학생은 보호자 서명이 꼭 있어야 합니다. 그보다 나이가 많아도 미성년 학생은 보호자께도 알리고 함께 서명받기를 권합니다.</p>`;
  const post=`<div class="p"><h1>순찰 촬영 안내</h1><p>자습 지도와 안전을 위해</p><p><b>실장이 돌며 소리 없는 영상을 찍습니다</b></p><p>영상은 7일 뒤 지웁니다</p><p class="s">찍는 곳 — 자습실 · 자유석 · 복도<br>시간 — 학습관 여는 시간, 한 시간에 ${conf().perHour}번쯤<br>보는 사람 — 원장 · 실장<br>문의 · 찍히고 싶지 않을 때 — 원장 또는 실장</p></div>`;
  const w=window.open("","_blank"); if(!w) return alert("새 창이 막혀 있습니다. 팝업을 허용해 주세요."); w.document.write(`<!doctype html><html lang="ko"><meta charset="utf-8"><title>${kind==="form"?"순찰 촬영 동의서":"순찰 촬영 안내문"}</title><style>${css}</style><body>${kind==="form"?form:post}</body></html>`); w.document.close(); setTimeout(()=>w.print(),350);
}
async function delPatrol(id){ const p=PT.list.find(x=>x.id===id); if(!p||!await ask(`${tdMD(p.date)} ${p.hm} 순찰 기록을 지웁니다\n영상도 함께 지워지고 되돌릴 수 없습니다.`,{ok:"순찰 기록 지우기",slide:true})) return;
  try{ for(const [cid,c] of Object.entries(p.clips||{})) if(c.state==="ok") await call({할:"지우기",id,cid}); await forget(id); await db.collection("patrols").doc(id).delete(); toast("지웠습니다"); }catch(e){ alert("지우지 못했습니다 — "+e.message); } }

$("tab-patrol").addEventListener("click",e=>{
  const q=s=>e.target.closest(s); let t;
  if(q("#ptRec")) return start(true); if(q("#ptPlain")) return start(false); if(q("#ptSave")) return done(); if(q("#ptDrop")) return drop(); if(q("#ptMore")) return openCam(PT.cur); if(q("#ptRetry")) return flush();
  if(q("#ptForm")) return paper("form"); if(q("#ptPoster")) return paper("poster"); if(q("#ptViews")) return views();
  if(t=q(".pt-mx td div[title]")) return toast(t.title);
  if(t=q("[data-pt-see]")) return see(t.dataset.ptSee); if(t=q("[data-pt-del]")) return delPatrol(t.dataset.ptDel);
  if(t=q("[data-pt-m]")) return more(t.dataset.ptM); if(t=q("[data-pt-s]")) return tap(t.dataset.ptS);
  if(t=q("[data-pt-b],[data-pt-free]")){ PT.free=!!t.dataset.ptFree; if(t.dataset.ptB) PT.brush=t.dataset.ptB; document.querySelectorAll(".pt-pal button").forEach(b=>b.setAttribute("aria-pressed",b===t)); return; }
  if(q("#ptAll")){ const R=roster(); R.notYet.concat(R.here,R.out).forEach(s=>{ if(!PT.st[s.id]){ PT.st[s.id]={s:"study",z:0,n:"",a:[]}; push(s.id); } }); return paintAll(); }
  if(t=q("[data-pt-add]")){ PT.st[t.dataset.ptAdd]={s:PT.free?"study":PT.brush==="focus"?"study":PT.brush,z:0,n:"",a:[]}; push(t.dataset.ptAdd); return paintAll(); }
  if(t=q("[data-pt-no]")){ const L=new Set(conf().noFilm||[]); L.has(t.dataset.ptNo)?L.delete(t.dataset.ptNo):L.add(t.dataset.ptNo); return setConf({noFilm:[...L]}); }
  if(t=q("[data-pt-per]")) return setConf({perHour:+t.dataset.ptPer});
});
$("tab-patrol").addEventListener("keydown",e=>{ if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-pt-s]")){ e.preventDefault(); tap(e.target.dataset.ptS); } });
$("tab-patrol").addEventListener("change",e=>{ if(e.target.id==="ptConsent"){ const el=e.target, on=el.checked, 넣기=()=>setConf({consent:on,consentAt:Date.now(),consentBy:dsMyName()}); if(!on) return 넣기();
  ask("촬영 동의를 모두 받으셨나요?\n학생에게, 만 14세 미만은 보호자에게도 받아야 합니다. 동의하지 않은 학생은 «찍지 않는 학생»에 표시해 주세요.",{ok:"모두 받았습니다"}).then(y=>{ if(y) 넣기(); else el.checked=false; }); } });
setInterval(()=>{ if(!PT.cur&&!$("tab-patrol").hidden&&!document.hidden&&!document.querySelector(".pt-dlg")&&!(document.activeElement&&document.activeElement.closest("#ptBox .pt-set"))) render(); },60000);

/* 출석 체크 날짜 — 태블릿을 밤새 켜 두면 어제 날짜에 찍히던 것. 날이 바뀌면 오늘로 넘긴다(사람이 고른 지난 날짜는 그대로) */
let _day=tdKey(); setInterval(()=>{ const n=tdKey(); if(n===_day) return; ["ciDate","silDate","gridDate","smsDate"].forEach(i=>{ const x=$(i); if(x&&x.value===_day){ x.value=n; } }); _day=n; if(!$("tab-checkin").hidden) renderCheckin(); },60000);
})();
