/* 학습관 앱 — 힌트 선생님 (학생 쪽, 2026-12-26 원장 결정 «답보다 과정»)
   student.html 의 질문 화면을 감싼다. 원장이 열고 «동의한 학생»으로 고른 학생에게만 보인다 — 그 전에는 아무것도 뜨지 않는다.
   셈은 입시앱 함수 hintTeacher 가 맡고, 이 학생 문서(questions)에는 보낸 힌트만 온다(정답 · 풀이는 오지 않는다). */
(function(){
"use strict";
const HS={on:null,at:0,busy:false,keep:{},open:{}};
window.HS=HS;
const call=async d=>{ const v=await ipsiCall("hintTeacher",Object.assign({idToken:await auth.currentUser.getIdToken()},d)); if(!v.ok) throw new Error(v.까닭||"처리하지 못했습니다"); return v; };
const wrap=(name,f)=>{ const old=window[name]; if(typeof old!=="function") return console.warn("힌트: 없는 함수",name); window[name]=function(...a){ const r=old.apply(this,a); try{ const v=f(r,...a); return v===undefined?r:v; }catch(e){ console.warn("힌트:",e); return r; } }; };
const day=()=>new Date(Date.now()+9*36e5).toISOString().slice(0,10);
const list=()=>Object.values(QAS.list).sort((a,b)=>(b.updatedAt||b.ts||0)-(a.updatedAt||a.ts||0));
const redo=q=>q.hint&&q.hint.state==="solved"&&!q.hint.redone&&q.hint.redo&&q.hint.redo<=day();

/* ---------- 묻는 칸 ---------- */
(function(){ const b=$("qaSend"); if(!b) return;
  $("qaText").closest(".field").insertAdjacentHTML("beforebegin",`<div id="htIntro" class="ht-intro" hidden><b>답보다 과정.</b> 여기서는 답까지 가는 길을 함께 찾습니다. 어디까지 풀었는지 적어 주면 AI가 다음 한 걸음을 알려 줄게요. 그래도 막히면 선생님이 이어서 봅니다.</div>`);
  b.insertAdjacentHTML("beforebegin",`<div id="htAsk" hidden><div class="field"><label for="htTried">어디까지 풀었나요?</label><textarea id="htTried" rows="3" placeholder="예: 판별식까지 세웠는데 부호를 어떻게 정하는지 모르겠어요."></textarea></div><button class="btn" id="htGo" type="button">힌트 먼저 받기</button><div class="ht-left" id="htLeft"></div></div>`);
  $("htGo").onclick=go; $("qaSubj").addEventListener("change",face); })();
function face(){ if(!$("htAsk")) return; const c=HS.on, on=!!(c&&c.켜짐&&c.과목.includes($("qaSubj").value)); $("htAsk").hidden=!on; $("htIntro").hidden=!on; const b=$("qaSend"); b.classList.toggle("ghost",on); b.textContent=on?"선생님께 바로 질문":"질문 보내기"; if(!on) return;
  $("htLeft").textContent=HS.busy?"힌트를 짓고 있어요. 1분쯤 걸립니다. 다른 화면을 봐도 돼요.":c.남은>0?`오늘 ${c.남은}개 더 물어볼 수 있어요${c.확인뒤?" · 선생님이 읽고 보내 줍니다":""}`:"오늘 힌트 질문을 모두 썼어요. 선생님께는 계속 물어볼 수 있어요"; $("htGo").disabled=HS.busy||!(c.남은>0); }
async function load(force){ if(!force&&Date.now()-HS.at<6e4) return; HS.at=Date.now(); try{ HS.on=await call({할:"상태"}); }catch(e){ HS.on=null; } face(); }
wrap("switchTab",(r,n)=>{ if(n==="qa") load(); });
async function go(){ if(HS.busy) return; const 글=$("qaText").value.trim(), 푼데=$("htTried").value.trim(), 사진=QAS.photo||"";
  if(!글&&!사진) return toast("문제를 적거나 사진을 붙여 주세요"); if(푼데.length<5){ $("htTried").focus(); return toast("어디까지 풀었는지 한 줄이라도 적어 주세요"); }
  HS.busy=true; face(); toast("힌트를 짓고 있어요");
  const p=call({할:"묻기",과목:$("qaSubj").value,글,푼데,사진}); let v; try{ v=await p; $("qaText").value=""; $("htTried").value=""; qaClearPhoto(); if(v.넘김) toast("선생님께 넘겼어요. 선생님이 직접 봅니다"); }catch(e){ toast(e.message); } HS.busy=false; load(true); }

/* ---------- 내 질문 ---------- */
wrap("qaUnseen",n=>n+Object.values(QAS.list).filter(q=>q.status==="hint"&&q.hint&&q.hint.state==="sent"&&q.seen===false).length);
wrap("qaMarkSeen",()=>{ Object.values(QAS.list).filter(q=>q.status==="hint"&&q.seen===false&&(q.hint||{}).state==="sent").forEach(q=>db.collection("questions").doc(q.id).update({seen:true}).catch(()=>{})); });
const badge={making:["w","힌트를 짓는 중"],check:["w","선생님이 힌트를 보는 중"],sent:["ok",""],solved:["ok","스스로 풀었어요"],not:["w","안내"],care:["fw","선생님이 봅니다"]};
function block(q){ const h=q.hint, R=redo(q); let s="";
  if(R) return `<div class="ht-redo"><b>사흘 전에 힌트로 푼 문제예요.</b> 이번에는 힌트를 보지 않고 혼자 풀어 볼까요?</div><div class="ht-act"><button class="btn sm" type="button" data-hs="redoOk">혼자 풀었어요</button><button class="btn sm ghost" type="button" data-hs="redoNo">또 막혔어요</button></div>`;
  s+=`<div class="ht-tried"><b>내가 푼 데까지</b>${qaTxt(q.tried||"")}</div>`;
  (h.list||[]).forEach(x=>{ s+=`<div class="ht-b"><b>AI 힌트 ${x.n}${x.by?` · ${esc(x.by.replace(/ ?선생님$/,""))} 선생님 확인`:""}</b>${qaTxt(x.text)}</div>`; (h.says||[]).filter(y=>y.n===x.n).forEach(y=>{ s+=`<div class="ht-m"><b>나</b>${qaTxt(y.text)}</div>`; }); });
  if(h.state==="care"||h.state==="not") s+=`<div class="ht-why">${qaTxt(h.why||"")}</div>`; else if(h.state==="teacher"&&!(q.thread||[]).length) s+=`<div class="ht-why">${h.why?qaTxt(h.why)+" ":""}선생님이 직접 봅니다.</div>`;
  if(h.state==="making") s+=`<div class="ht-why">다음 한 걸음을 찾고 있어요.</div>`; if(h.state==="check") s+=`<div class="ht-why">선생님이 읽고 보내 줍니다. 기다리는 동안 다른 문제를 풀어도 좋아요.</div>`;
  if(h.state==="solved") s+=`<div class="ht-ok">막혔던 까닭: ${qaTxt(h.note||"")}${h.redone==="ok"?"<br>다시 풀기도 혼자 해냈어요.":h.redo?`<br>${+h.redo.slice(5,7)}월 ${+h.redo.slice(8)}일에 혼자 다시 풀어 봐요.`:""}</div>`;
  if(h.state==="sent"){ const k=HS.keep[q.id]||{}; s+=HS.open[q.id]?`<div class="ht-act col"><label for="hsW_${q.id}">잘했어요. 왜 막혔었나요?</label><input id="hsW_${q.id}" class="hs-w" maxlength="200" placeholder="예: 부호를 바꾸는 것을 잊었다" value="${esc(k.w||"")}"><div><button class="btn sm" type="button" data-hs="done">마치기</button><button class="btn sm ghost" type="button" data-hs="back">뒤로</button></div></div>`
    :`<div class="ht-act col">${h.n<h.max?`<label for="hsT_${q.id}">해 본 것을 적어 주세요</label><textarea id="hsT_${q.id}" class="hs-t" rows="2" maxlength="500" placeholder="예: 말한 대로 식을 세웠는데 x가 두 개 나왔어요.">${esc(k.t||"")}</textarea>`:`<div class="ht-why">힌트 세 번을 모두 봤어요. 풀리지 않으면 선생님께 넘겨 주세요.</div>`}<div><button class="btn sm" type="button" data-hs="solved">풀었어요</button>${h.n<h.max?`<button class="btn sm ghost" type="button" data-hs="more">다음 힌트</button>`:""}<button class="btn sm ghost" type="button" data-hs="give">선생님께 넘기기</button></div></div>`; }
  else if(h.state==="making"||h.state==="check") s+=`<div class="ht-act"><button class="btn sm ghost" type="button" data-hs="give">선생님께 넘기기</button></div>`;
  return s; }
wrap("qaRenderS",()=>{
  const n=qaUnseen(), R=list().filter(redo), bn=$("tdQa");
  if(bn) bn.innerHTML=(n?`<div class="qa-ban"><span>${list().some(q=>q.hint&&q.seen===false)?"힌트나 답이":"선생님 답이"} <b>${n}개</b> 왔어요</span><button class="btn sm" type="button" onclick="switchTab('qa')">보러 가기</button></div>`:"")+(R.length?`<div class="qa-ban"><span>혼자 다시 풀어 볼 문제가 <b>${R.length}개</b> 있어요</span><button class="btn sm" type="button" onclick="switchTab('qa')">풀어 보기</button></div>`:"");
  const box=$("qaMyList"); if(!box) return; const act=document.activeElement, fid=act&&box.contains(act)?act.id:"", its=box.querySelectorAll(".qa-it");
  list().forEach((q,i)=>{ const it=its[i]; if(!it||!q.hint) return; it.dataset.q=q.id; const h=q.hint, b=redo(q)?["new","다시 풀 날"]:badge[h.state], st=it.querySelector(".qa-st"); if(b&&st&&!(q.thread||[]).length){ st.className="qa-st "+b[0]; st.textContent=h.state==="sent"?`힌트 ${h.n} / ${h.max}`:b[1]; }
    { const c=it.querySelector('[onclick^="qaCancel"]'); if(c) c.parentNode.remove(); }
    const th=it.querySelector(".qa-th"), d=document.createElement("div"); d.className="ht-box"; d.innerHTML=block(q); th?it.insertBefore(d,th):it.appendChild(d); });
  if(fid&&$(fid)){ const e=$(fid); e.focus(); try{ e.setSelectionRange(e.value.length,e.value.length); }catch(x){} } });
$("qaMyList").addEventListener("input",e=>{ const it=e.target.closest(".qa-it"); if(!it||!it.dataset.q) return; const k=HS.keep[it.dataset.q]=HS.keep[it.dataset.q]||{}; if(e.target.classList.contains("hs-t")) k.t=e.target.value; if(e.target.classList.contains("hs-w")) k.w=e.target.value; });
$("qaMyList").addEventListener("click",async e=>{ const b=e.target.closest("[data-hs]"); if(!b) return; const qid=b.closest(".qa-it").dataset.q, k=HS.keep[qid]||{}, a=b.dataset.hs;
  if(a==="solved"||a==="back"){ HS.open[qid]=a==="solved"; return qaRenderS(); }
  const go=async(d,ok)=>{ b.disabled=true; try{ const v=await call(Object.assign({qid},d)); toast(v.넘김?"선생님께 넘겼어요. 선생님이 직접 봅니다":ok); return true; }catch(x){ toast(x.message); b.disabled=false; return false; } };
  if(a==="more"){ if((k.t||"").trim().length<2) return toast("해 본 것을 한 줄이라도 적어 주세요"); toast("다음 힌트를 짓고 있어요"); if(await go({할:"이어묻기",말:k.t.trim()},"힌트가 왔어요")) delete HS.keep[qid]; return; }
  if(a==="done"){ if((k.w||"").trim().length<2) return toast("왜 막혔는지 한 줄만 적어 주세요"); if(await go({할:"풀었어요",왜:k.w.trim()},"잘했어요. 사흘 뒤에 혼자 다시 풀어 봐요")){ delete HS.keep[qid]; delete HS.open[qid]; } return; }
  if(a==="give") return go({할:"선생님께"},"선생님께 넘겼어요");
  if(a==="redoOk") return go({할:"다시풀기",됨:true},"혼자 해냈어요"); if(a==="redoNo") return go({할:"다시풀기",됨:false},"선생님께 넘겼어요"); });
})();
