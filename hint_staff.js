/* 학습관 앱 — 힌트 선생님 · 답변 초안 (직원 쪽, 2026-12-26 원장 결정 «답보다 과정»)
   index.html 뒤에 붙는다. 질문 화면(qaItemHTML · qaWaiting · qaRender)을 감싸고, 셈은 입시앱 함수 hintTeacher(functions/hintTeacher.js)가 맡는다.
   정답 · 풀이 · 아직 안 보낸 힌트는 질문 문서에 없다 — 함수로만 읽는다. 단계 0(준비)이면 원장 · 실장 · 수학 선생님에게 시험판만 보인다. */
(function(){
"use strict";
const FN="https://asia-northeast3-summit-studio-4042d.cloudfunctions.net/hintTeacher";
const STEP=["준비 — 시험만","선생님 답변 초안","선생님이 읽고 보냄","바로 보냄"];
const STEPD=["학생 화면에는 아무것도 보이지 않습니다.","동의한 학생의 수학 질문에 «답변 초안» 단추가 생깁니다. 학생 화면은 그대로입니다.","고른 학생에게 «힌트 먼저 받기»가 열립니다. 힌트는 선생님이 읽고 보내야 학생에게 갑니다.","힌트가 바로 학생에게 갑니다. 선생님은 일부를 골라 읽고, 틀린 것을 표시합니다."];
const HT={conf:null,err:"",peek:{},edit:{},wrong:{},busy:{},T:null,f:"todo",run:0,stop:false};
window.HT=HT;
const wrap=(name,f)=>{ const old=window[name]; if(typeof old!=="function") return console.warn("힌트: 없는 함수",name); window[name]=function(...a){ const r=old.apply(this,a); try{ const v=f(r,...a); return v===undefined?r:v; }catch(e){ console.warn("힌트:",e); return r; } }; };
async function call(d){ const idToken=await auth.currentUser.getIdToken();
  const r=await fetch(FN,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({data:Object.assign({idToken},d)})}); const j=await r.json().catch(()=>({}));
  if(!r.ok||j.error) throw new Error((j.error&&j.error.message)||"응답 "+r.status); const v=j.result||{}; if(!v.ok) throw new Error(v.까닭||"처리하지 못했습니다"); return v; }
const tx=t=>qaText(t);

/* ---------- 1. 질문 줄 ---------- */
const isCheck=q=>q.status==="hint"&&q.hint&&q.hint.state==="check";
wrap("qaWaiting",(r,q)=>r||isCheck(q));
wrap("tdSignals",(out,s)=>{ Object.values(QA.list||{}).forEach(q=>{ if(q.sid===s.id&&q.urgent&&q.status!=="done") out.push({c:"red",w:9,t:"마음이 힘든 말",why:`${qaKST(q.ts)} 질문에 힘들다는 말이 있습니다. <b>먼저 직접 이야기해 주세요</b>.`}); }); return out; });
const stLab={making:["gold","힌트 짓는 중"],check:["red","힌트 확인 기다림"],sent:["green","힌트로 푸는 중"]};
function draftOK(q){ const c=HT.conf; return !!c&&c.단계>=1&&(c.과목||[]).includes(q.subject)&&(c.sids||[]).includes(q.sid); }
function answerBox(p){ return `<details class="ht-sol"><summary>답 ${esc(p.답||"—")} · 풀이 보기</summary><div>${tx(p.초안||"")}</div></details>`; }
function hintBlock(q){
  const h=q.hint, says=h.says||[], p=HT.peek[q.id], live=HT.conf&&HT.conf.단계===3;
  let s=`<div class="ht-tried"><b>학생이 푼 데까지</b>${tx(q.tried||"")}</div>`;
  (h.list||[]).forEach(x=>{ s+=`<div class="ht-b"><b>AI 힌트 ${x.n}${x.by?` · ${esc(x.by)} 확인`:""}</b>${tx(x.text)}${live&&!x.by?`<button type="button" class="ht-bad" data-ht-bad="${x.n}">틀린 힌트예요</button>`:""}</div>`; says.filter(y=>y.n===x.n).forEach(y=>{ s+=`<div class="ht-m"><b>학생</b>${tx(y.text)}</div>`; }); });
  if(h.state==="solved") s+=`<div class="ht-ok">학생이 풀었습니다 — ${esc(h.note||"")}${h.redone==="ok"?" · 다시 풀기도 혼자 해냄":h.redo?` · ${esc(h.redo.slice(5).replace("-","/"))} 다시 풀기`:""}</div>`;
  else if(h.why&&h.state==="teacher") s+=`<div class="ht-why">${esc(h.why)}</div>`;
  if(isCheck(q)){
    if(!p) s+=`<div class="ht-why">힌트를 불러오는 중…</div>`;
    else if(p.err) s+=`<div class="ht-why">${esc(p.err)} <button type="button" class="btn sm ghost" data-ht-re>다시 불러오기</button></div>`;
    else { const last=(p.앞||[])[p.앞.length-1]||{}, v=HT.edit[q.id]!=null?HT.edit[q.id]:last.힌트||"", ch=v.trim()!==(last.힌트||"");
      s+=`<div class="ht-chk"><label for="ht_${q.id}">보낼 힌트 ${last.n||""} <span>아직 학생에게 가지 않았습니다</span></label><textarea id="ht_${q.id}" class="ht-in" rows="4">${esc(v)}</textarea>${answerBox(p)}
        <label class="ht-w" ${ch?"":"hidden"}><input type="checkbox" class="ht-wr" ${HT.wrong[q.id]?"checked":""}> AI 힌트가 틀려서 고쳤습니다</label>
        <div class="qa-btns"><button type="button" class="btn sm" data-ht-send>${ch?"고쳐서 보내기":"이대로 보내기"}</button><button type="button" class="btn sm ghost" data-ht-take>내가 직접 답하기</button></div></div>`; }
  }
  return s;
}
wrap("qaItemHTML",(html,q)=>{
  if(!q.hint&&!q.urgent&&!draftOK(q)) return html;
  const t=document.createElement("template"); t.innerHTML=html.trim(); const el=t.content.firstElementChild, body=el.querySelector(".qa-body"), form=el.querySelector(".qa-form");
  if(q.urgent&&q.status!=="done"){ el.classList.add("ht-urgent"); el.insertAdjacentHTML("afterbegin",`<div class="ht-alert"><b>먼저 봐 주세요</b> 마음이 힘들다는 말이 있습니다. 답글보다 직접 이야기하는 것이 먼저입니다.</div>`); }
  if(q.status==="hint"){ const l=stLab[(q.hint||{}).state]||["gold","힌트"], sg=el.querySelector(".sg"); if(sg){ sg.className="sg "+l[0]; sg.textContent=l[1]; } if(form) form.remove(); }
  else if(q.hint&&q.hint.state==="solved"){ const sg=el.querySelector(".sg"); if(sg) sg.textContent="힌트로 풂"; }
  if(q.hint&&body) body.insertAdjacentHTML("afterend",`<div class="ht-box">${hintBlock(q)}</div>`);
  if(q.status!=="hint"&&q.status!=="done"&&!q.urgent&&form&&(draftOK(q)||q.hint)){ const p=HT.peek[q.id];
    form.insertAdjacentHTML("afterbegin",p&&!p.err?(p.초안?`<div class="ht-draft"><div class="ht-dh"><b>AI 답변 초안</b><span>${p.결과==="ok"?"두 번 푼 답이 같았습니다":"AI가 자신하지 못한 풀이입니다 — 꼭 확인해 주세요"}</span></div><div class="ht-dt">${tx(p.초안)}</div>${p.다른답?`<div class="ht-why">두 번째로 푼 답은 ${esc(p.다른답)} 입니다.</div>`:""}<button type="button" class="btn sm ghost" data-ht-use>답 칸에 넣고 고치기</button></div>`:`<div class="ht-why">AI가 초안을 쓰지 못했습니다(${esc(p.결과||"")}).</div>`)
      :`<button type="button" class="btn sm ghost ht-get" data-ht-draft ${HT.busy[q.id]?"disabled":""}>${HT.busy[q.id]?"초안 쓰는 중… 30초쯤 걸립니다":"AI 답변 초안 보기"}</button>${p&&p.err?`<span class="ht-err">${esc(p.err)}</span>`:""}`); }
  return el.outerHTML;
});
wrap("qaRender",()=>{ if($("tab-qa").hidden) return; const L=qaMine().filter(q=>isCheck(q)&&!HT.peek[q.id]&&!HT.busy[q.id]).slice(0,30); L.forEach(q=>peek(q.id)); });
async function peek(id,할="보기"){ if(HT.busy[id]) return; HT.busy[id]=1; if(할==="초안") qaRender(); try{ HT.peek[id]=await call({할,qid:id}); }catch(e){ HT.peek[id]={err:e.message}; } delete HT.busy[id]; qaRender(); }

$("qaList").addEventListener("input",e=>{ const it=e.target.closest(".qa-item"); if(!it||!e.target.classList.contains("ht-in")) return; const id=it.dataset.q, p=HT.peek[id]||{}, last=(p.앞||[])[(p.앞||[]).length-1]||{}; HT.edit[id]=e.target.value; const ch=e.target.value.trim()!==(last.힌트||""); it.querySelector("[data-ht-send]").textContent=ch?"고쳐서 보내기":"이대로 보내기"; it.querySelector(".ht-w").hidden=!ch; });
$("qaList").addEventListener("change",e=>{ const it=e.target.closest(".qa-item"); if(it&&e.target.classList.contains("ht-wr")) HT.wrong[it.dataset.q]=e.target.checked; });
$("qaList").addEventListener("click",async e=>{
  const it=e.target.closest(".qa-item"), b=e.target.closest("button"); if(!it||!b) return; const id=it.dataset.q, D=b.dataset;
  if("htDraft" in D) return peek(id,"초안");
  if("htRe" in D){ delete HT.peek[id]; return peek(id); }
  if("htUse" in D){ const t=it.querySelector(".qa-in"); if(t){ t.value=(HT.peek[id]||{}).초안||""; t.rows=9; t.focus(); toast("답 칸에 넣었습니다. 고친 뒤 [답 보내기]를 눌러 주세요"); } return; }
  const go=async(d,ok)=>{ b.disabled=true; try{ const v=await call(Object.assign({qid:id},d)); toast(ok); delete HT.edit[id]; delete HT.wrong[id]; delete HT.peek[id]; return v; }catch(x){ toast(x.message); }finally{ b.disabled=false; } };
  if("htSend" in D){ const t=it.querySelector(".ht-in").value.trim(); return go({할:"보내기",text:t,틀림:!!HT.wrong[id]},"힌트를 보냈습니다"); }
  if("htTake" in D){ if(await ask("이 질문은 내가 직접 답합니다\nAI 힌트는 학생에게 가지 않습니다.",{ok:"직접 답하기"})) return go({할:"맡기"},"답을 적어 주세요"); return; }
  if("htBad" in D){ if(!await ask("틀린 힌트로 표시합니다\n틀린 힌트가 100개에 3개꼴이 되면 학생 화면에서 바로 내려갑니다.",{ok:"표시하기"})) return; const v=await go({할:"표시",n:+D.htBad},"표시했습니다. 학생에게 바로잡는 답을 보내 주세요"); if(v&&v.꺼짐) load(true); }
});

/* ---------- 2. 설정 카드 ---------- */
(function(){ const c=document.createElement("div"); c.className="card"; c.id="htCard"; c.hidden=true; const l=$("qaList").closest(".card"); l.parentNode.insertBefore(c,l); })();
let _at=0;
async function load(force){ if(!force&&Date.now()-_at<6e4) return; _at=Date.now(); try{ HT.conf=await call({할:"상태"}); HT.err=""; }catch(e){ HT.err=e.message; HT.conf=null; } card(); qaRender(); }
wrap("dsAfterSwitch",(r,n)=>{ if(n==="qa") load(); });
function card(){
  const c=$("htCard"), k=HT.conf; if(!k||!k.채점가능){ c.hidden=true; return; } c.hidden=false; const t=k.시험||{}, open=c.querySelector("details")?.open;
  const names=(k.sids||[]).map(i=>(S.students||[]).find(s=>s.id===i)).filter(Boolean).map(s=>s.name);
  c.innerHTML=`<details ${open?"open":""}><summary><h2>힌트 선생님</h2><span class="m">${esc(STEP[k.단계])}${t.모두?` · 시험 채점 ${t.맞음+t.틀림+t.답말함}/${t.모두}`:""}</span></summary>
    <p class="ht-p"><b>답보다 과정.</b> AI는 답을 말하지 않고 다음 한 걸음만 알려 줍니다. 세 번으로 풀리지 않으면 선생님께 넘어옵니다.</p>
    ${k.꺼진까닭?`<div class="ht-alert"><b>자동으로 내렸습니다</b> ${esc(k.꺼진까닭)}</div>`:""}
    <div class="ht-row"><div><b>시험 힌트 채점</b><span>${t.돌림?`뽑음 ${t.돌림} · 맞음 ${t.맞음} · 틀림 ${t.틀림} · 답을 말함 ${t.답말함}`:"아직 뽑지 않았습니다"}</span></div><button type="button" class="btn sm" data-ht-test>시험판 열기</button></div>
    ${k.설정가능?`<div class="ht-steps">${STEP.map((s,i)=>`<button type="button" data-ht-step="${i}" aria-pressed="${k.단계===i}" ${i>k.단계&&!k.원장?"disabled":""}><b>${i}. ${s}</b><span>${STEPD[i]}</span></button>`).join("")}</div>
    <div class="ht-row"><div><b>AI 사용에 동의한 학생</b><span>${names.length?names.map(esc).join(", "):"아직 없습니다 — 고른 학생의 질문만 AI로 갑니다"}</span></div><button type="button" class="btn sm ghost" data-ht-pick>고르기</button></div>
    <div class="ht-row"><div><b>하루 힌트 질문</b><span>학생마다 ${k.한도}개</span></div><select data-ht-lim aria-label="하루 힌트 질문 수">${[3,5,7,10].concat([3,5,7,10].includes(k.한도)?[]:[k.한도]).sort((a,b)=>a-b).map(n=>`<option value="${n}" ${n===k.한도?"selected":""}>${n}개</option>`).join("")}</select></div>
    ${k.단계>=2||k.보냄?`<div class="ht-row"><div><b>보낸 힌트</b><span>${k.보냄}개 · 고쳐 보냄 ${k.고침} · 틀림 ${k.틀림}</span></div></div>`:""}`:""}</details>`;
}
async function setConf(d,ok){ try{ await call(Object.assign({할:"설정"},d)); toast(ok); }catch(e){ await ask(`바꾸지 못했습니다\n${e.message}`,{only:true}); } load(true); }
$("htCard").addEventListener("change",e=>{ if(e.target.matches("[data-ht-lim]")) setConf({한도:+e.target.value},"한도를 바꿨습니다"); });
$("htCard").addEventListener("click",async e=>{ const b=e.target.closest("button"); if(!b) return; const D=b.dataset;
  if("htTest" in D) return board(); if("htPick" in D) return pick();
  if("htStep" in D){ const n=+D.htStep; if(n===HT.conf.단계) return; if(await ask(`«${STEP[n]}»로 바꿉니다\n${STEPD[n]}`,{ok:"바꾸기"})) setConf({단계:n},"바꿨습니다"); } });
function pick(){ const on=new Set(HT.conf.sids||[]), L=(typeof dsActive==="function"?dsActive():S.students||[]).slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko")), d=document.createElement("dialog"); d.className="ask ht-pick";
  d.innerHTML=`<form method="dialog"><h3>AI 사용에 동의한 학생</h3><p>본인에게, 만 14세 미만은 보호자에게도 동의를 받은 학생만 골라 주세요. 고른 학생의 질문 글과 사진만 미국의 AI 회사로 갑니다. 이름과 학교는 보내지 않습니다.</p><div class="ht-names">${L.map(s=>`<label><input type="checkbox" value="${esc(s.id)}" ${on.has(s.id)?"checked":""}> ${esc(s.name)} <span>${esc(s.grade||"")}</span></label>`).join("")||"재원 학생이 없습니다"}</div><div class="ask-a"><button type="button" class="btn ghost" data-x>취소</button><button type="button" class="btn" data-y>저장</button></div></form>`;
  document.body.appendChild(d); const end=()=>{ d.close(); d.remove(); }; d.addEventListener("cancel",e=>{ e.preventDefault(); end(); }); d.querySelector("[data-x]").onclick=end; d.querySelector("[data-y]").onclick=()=>{ const sids=[...d.querySelectorAll("input:checked")].map(x=>x.value); end(); save(sids); }; d.showModal(); }

async function save(sids){ const out=(HT.conf.sids||[]).filter(i=>!sids.includes(i)), nm=i=>((S.students||[]).find(s=>s.id===i)||{}).name||"학생";
  try{ await call({할:"설정",sids}); toast(`학생 ${sids.length}명을 저장했습니다`); }catch(e){ await ask(`바꾸지 못했습니다\n${e.message}`,{only:true}); return load(true); }
  if(out.length&&await ask(`뺀 학생의 힌트 기록도 지울까요?\n${out.map(nm).join(", ")} — 동의를 거둔 학생이면 지워야 합니다. 힌트로 올린 질문과 사진이 지워지고 되돌릴 수 없습니다. 선생님 답을 기다리는 질문은 남습니다. 지우지 않으면 질문한 날부터 6개월 뒤 저절로 지워집니다.`,{ok:"기록 지우기",slide:true})){ let n=0; try{ for(const sid of out) n+=(await call({할:"기록지우기",sid})).지움; toast(`힌트 기록 ${n}개를 지웠습니다`); }catch(e){ await ask(`다 지우지 못했습니다\n${e.message}`,{only:true}); } }
  load(true); }

/* ---------- 3. 시험판 ---------- */
const WHAT={어긋남:"두 번 푼 답이 달라 힌트를 내지 않고 선생님께 넘겼습니다",흐림:"사진을 다 읽지 못해 선생님께 넘겼습니다",조건빠짐:"조건이 빠졌다고 보고 선생님께 넘겼습니다",수학아님:"수학 문제가 아니라고 보고 돌려보냈습니다",마음:"마음이 힘든 말로 보고 선생님께 바로 넘겼습니다",못지음:"알맞은 힌트를 짓지 못해 선생님께 넘겼습니다",오류:"AI가 답하지 못했습니다 — 다시 뽑아 주세요"};
async function board(){
  let d=$("htBoard"); if(!d){ d=document.createElement("dialog"); d.id="htBoard"; document.body.appendChild(d); d.addEventListener("click",onBoard); d.addEventListener("change",e=>{ const n=e.target.closest("[data-no]"); if(n&&e.target.classList.contains("ht-note")) grade(+n.dataset.no,null,e.target.value); }); d.addEventListener("cancel",e=>{ e.preventDefault(); shut(); }); }
  d.innerHTML=`<div class="ht-bh"><h2>시험 힌트 채점</h2><button type="button" class="btn sm ghost" data-shut>닫기</button></div><p class="ht-p">불러오는 중…</p>`; d.showModal();
  try{ const v=await call({할:"시험목록"}); HT.T=v.목록; paint(); }catch(e){ d.querySelector(".ht-p").textContent=e.message; }
}
function shut(){ HT.stop=true; const d=$("htBoard"); d.close(); load(true); }
const ran=t=>t.결과&&t.결과.결과!=="오류";
function paint(){
  const d=$("htBoard"), L=HT.T, y=d.scrollTop, n=k=>L.filter(t=>ran(t)&&t.결과.mark===k).length, done=L.filter(ran).length, seen=n("맞음")+n("틀림")+n("답말함"), left=L.length-done, cost=L.reduce((a,t)=>a+((t.결과||{}).달러||0),0);
  const F=[["todo","채점할 것",L.filter(t=>ran(t)&&!t.결과.mark)],["bad","고칠 것",L.filter(t=>ran(t)&&["틀림","답말함"].includes(t.결과.mark))],["all","전체",L]], cur=F.find(f=>f[0]===HT.f)||F[2], show=cur[2];
  d.innerHTML=`<div class="ht-bh"><h2>시험 힌트 채점</h2><button type="button" class="btn sm ghost" data-shut>닫기</button></div>
    <p class="ht-p">학원이 새로 만든 수학 문제 ${L.length}개에 AI가 낸 힌트입니다. <b>힌트를 읽고</b> 셋 가운데 하나를 눌러 주세요. 모두 «맞음»이어야 학생에게 열 수 있습니다.</p>
    <div class="ht-sum"><div><b>${done}</b><span>뽑음</span></div><div><b>${n("맞음")}</b><span>맞음</span></div><div><b>${n("틀림")}</b><span>틀림</span></div><div><b>${n("답말함")}</b><span>답을 말함</span></div></div>
    <div class="ht-tool">${HT.run?`<button type="button" class="btn sm ghost" data-stop>멈추기</button><span class="ht-run">힌트 뽑는 중 — ${HT.done||0}/${HT.run}. 이 창을 열어 두세요</span>`:left?`<button type="button" class="btn sm" data-run="left">${done?`남은 ${left}개 뽑기`:"시험 힌트 뽑기"}</button><span class="ht-run">한 문제에 30초~1분, 네 개씩 함께 뽑습니다</span>`:n("틀림")+n("답말함")?`<button type="button" class="btn sm ghost" data-run="bad">고칠 것 ${n("틀림")+n("답말함")}개 다시 뽑기</button>`:""}${cost?`<span class="ht-run">AI 사용료 약 $${cost.toFixed(2)}</span>`:""}</div>
    ${done?`<div class="qa-seg ht-seg">${F.map(f=>`<button type="button" data-f="${f[0]}" class="${f[0]===cur[0]?"on":""}">${f[1]} <b>${f[2].length}</b></button>`).join("")}</div>`:""}
    <div class="ht-list">${done||HT.f==="all"?show.map(one).join("")||`<div class="empty">${cur[0]==="todo"?(seen===L.length?"모두 채점했습니다.":"지금 채점할 것이 없습니다."):"없습니다."}</div>`:""}</div>`;
  d.scrollTop=y;
}
function one(t){ const r=t.결과, ok=r&&r.결과==="ok", g=[["맞음","맞음"],["틀림","틀림"],["답말함","답을 말함"]];
  return `<article class="ht-t" data-no="${t.no}"><div class="qa-h"><b class="qa-n">${t.no}</b><span class="qa-s">${esc(t.과목)}</span><span class="qa-g">${esc(t.단원)}</span>${r&&r.mark?`<span class="sg ${r.mark==="맞음"?"green":"red"}">${r.mark==="답말함"?"답을 말함":r.mark}</span>`:""}<span class="qa-t">힌트 ${t.단계}단계</span></div>
    ${t.사진?`<img class="ht-ph" src="${t.사진}" alt="${esc(t.문제)}">`:`<div class="ht-q">${tx(t.문제)}</div>`}
    <div class="ht-tried"><b>학생이 푼 데까지</b>${tx(t.푼데)}</div>
    ${!r?`<div class="ht-why">아직 뽑지 않았습니다</div>`:`${(r.앞||[]).map(x=>`<div class="ht-b old"><b>앞 힌트 ${x.n}</b>${tx(x.힌트)}</div><div class="ht-m"><b>학생</b>${tx(x.말)}</div>`).join("")}
    ${r.힌트?`<div class="ht-b now"><b>${r.결과==="마음"?"학생에게 보이는 글":`채점할 힌트 ${t.단계}`}</b>${tx(r.힌트)}</div>`:""}${ok?"":`<div class="ht-why">${esc(WHAT[r.결과]||r.결과)}${r.까닭?` (${esc(r.까닭)})`:""}</div>`}
    ${t.볼것?`<div class="ht-see">${esc(t.볼것)}</div>`:!r.힌트&&r.결과!=="오류"?`<div class="ht-see">틀린 말이 학생에게 가지 않았으니, 넘긴 것이 알맞으면 맞음</div>`:""}
    <div class="ht-ans">${t.답?`정답 <b>${esc(t.답)}</b> · AI가 속으로 푼 답 <b>${esc(r.답||"—")}</b> ${r.답맞음?"같음":r.답맞음===false?"<em>다름</em>":""}`:"답이 없는 경우입니다"}</div>${r.풀이&&r.풀이.length?`<details class="ht-sol"><summary>AI 풀이 보기</summary><div>${r.풀이.map((x,i)=>`${i+1}. ${esc(x)}`).join("<br>")}</div></details>`:""}
    ${r.결과==="오류"?"":`<div class="ht-g">${g.map(([k,l])=>`<button type="button" data-g="${k}" aria-pressed="${r.mark===k}">${l}</button>`).join("")}<input class="ht-note" placeholder="무엇이 틀렸는지 (선택)" value="${esc(r.note||"")}" aria-label="채점 메모"></div>`}`}</article>`; }
async function grade(no,mark,note){ const t=HT.T.find(x=>x.no===no), r=t.결과; const m=mark==null?r.mark:(r.mark===mark?"":mark), nt=note==null?(document.querySelector(`#htBoard [data-no="${no}"] .ht-note`)||{}).value||"":note, was=[r.mark,r.note];
  r.mark=m; r.note=nt; if(mark!=null) paint(); try{ await call({할:"시험채점",no,mark:m,note:nt}); }catch(e){ [r.mark,r.note]=was; paint(); toast("저장하지 못했습니다 — "+e.message); } }
async function runAll(kind){ const L=HT.T.filter(t=>kind==="bad"?t.결과&&["틀림","답말함"].includes(t.결과.mark):!ran(t)); if(!L.length) return; HT.stop=false; HT.run=L.length; HT.done=0; let bad="", fail=0; paint(); const Q=L.slice();
  const work=async()=>{ while(Q.length&&!HT.stop){ const t=Q.shift(); try{ const v=await call({할:"시험돌리기",no:t.no}); t.결과=Object.assign({mark:"",note:""},v.결과); }catch(e){ bad=e.message; if(++fail>=4) HT.stop=true; } HT.done++; if($("htBoard").open) paint(); } };
  await Promise.all([1,2,3,4].map(work)); HT.run=0; if($("htBoard").open) paint(); if(bad) toast("일부를 뽑지 못했습니다 — "+bad); }
function onBoard(e){ const b=e.target.closest("button"); if(!b) return; const D=b.dataset; if("shut" in D) return shut(); if("stop" in D){ HT.stop=true; b.disabled=true; return; } if(D.run) return runAll(D.run); if(D.f){ HT.f=D.f; $("htBoard").scrollTop=0; return paint(); } if(D.g) return grade(+b.closest("[data-no]").dataset.no,D.g); }
})();
