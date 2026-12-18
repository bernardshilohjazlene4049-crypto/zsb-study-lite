import {areas,pairs,readProgress,duePairs,updatePair,checkAnswer,key,totals,makeDiagnosis,readDiagnosis,diagnosticKey,reportKey} from "./exam-bank.js";
import {experiments,mountExperiment} from "./exam-interact.js";
import {tasks,practiceKey} from "./practical-data.js";
import {renderPractical,practicalFor,practiceNote,practiceTitle,pendingPracticalCount} from "./practical.js";
import {demoTitle} from "./lesson-demos.js";
import {readerDemos} from "./reader-demos.js";
import {roomHeader,bindRoom,leaveRoom,action,icon} from "./room.js";
import {visuals} from "./room-lessons.js";
import {mountHub,describe} from "./atlas-courses.js";
import {lessonFor} from "./exam-lessons.js";

const $ = id => document.getElementById(id);
const work = $("work");
const byArea = id => areas.find(a=>a.id===id);
const inArea = id => pairs.filter(p=>p.area===id);
const html = text => String(text).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const course = id => "#/course/"+id;
const question = p => "#/"+p.area+"/"+p.id;
const lesson = p => "#/lesson/"+p.id;
const home = id => ["database","office"].includes(id) ? course(id) : "../"+byArea(id).link;
const warning = () => { $("save-warning").hidden=false; };
let storage, progress={}, queue=[], pos=0, results=[], mode, active;
function refresh() {
  if (!$("save-warning").hidden) return;
  try {
    storage=window.localStorage;
    const fresh=readProgress(storage,warning);
    if($("save-warning").hidden) progress=fresh;
  } catch { warning(); }
}
refresh();
const solved=p=>progress[p.id]?.solved?.length || 0;
const retry=p=>progress[p.id]?.retry;
const needs=p=>[0,1].includes(retry(p));
const first=p=>needs(p) ? retry(p) : solved(p)===1 ? 1-progress[p.id].solved[0] : 0;
const order = list => [...list].sort((a,b)=>Number(needs(b))-Number(needs(a)) || solved(a)-solved(b));
const item=(p,v=first(p))=>({p,v});
function stats(list) {
  const {done,passed,pending}=totals(list,progress);
  return `<div class="ex-stats"><div><b>${done}</b>已练题数</div><div><b>${passed}</b>答对题数</div><div><b>${pending}</b>待重练考点</div></div>`;
}
function navigation(id) {
  active=id;
  window.ZSBShell?.setCount(duePairs(progress).length+pendingPracticalCount());
  $("review").textContent="错题重练 "+(duePairs(progress).length+pendingPracticalCount());
  let links="",options="";
  for (const group of new Set(areas.map(a=>a.group))) {
    links+="<h2>"+group+"</h2>";
    options+='<optgroup label="'+group+'">';
    for (const a of areas.filter(a=>a.group===group)) {
      const list=inArea(a.id), score=totals(list,progress);
      links+=`<a href="${course(a.id)}" ${id===a.id?'aria-current="page"':''}>${a.name}<small aria-label="答对 ${score.passed} 道，共 ${list.length*2} 道">${score.passed}/${list.length*2}</small></a>`;
      const shortName={office:"办公技能",computer_basics:"计算机基础",web_design:"网页设计"}[a.id] || a.name;
      options+=`<option value="${a.id}">${shortName}　${score.passed}/${list.length*2}</option>`;
    }
    options+="</optgroup>";
  }
  $("areas").innerHTML=links;
  $("area-picker").innerHTML='<option value="">专项错题本</option>'+options;
  $("area-picker").value=id||"";
}
function rows(list,review=false) {
  return `<div class="ex-rows">${list.map((p,i)=>{
    const label=needs(p)?"待重练":solved(p)===2?"已答对两题":progress[p.id]?.tries?"已练":"未练";
    return `<div class="ex-line"><a href="${review?question(p):lesson(p)}"><i>${!needs(p)&&solved(p)===2?"✓":String(i+1).padStart(2,"0")}</i><span>${p.title}<small>${experiments[p.id]&&!review?"互动讲义 · ":""}${review?byArea(p.area).name+" · ": ""}${label} · 答对 ${solved(p)}/2</small></span></a><a href="${review?lesson(p):question(p)}" aria-label="${p.title}${review?'讲义':'练习'}">${review?'讲义':'练习'} ›</a></div>`;
  }).join("")}</div>`;
}
const diagLabel="八项诊断";
let session=readDiagnosis(storage);
let report=readDiagnosis(storage,reportKey);
if("scrollRestoration" in history)history.scrollRestoration="manual";
function persistSession(data) {
  session=data;
  if(!$("save-warning").hidden)return;
  try {
    if(data)storage.setItem(diagnosticKey,JSON.stringify(data));
    else storage.removeItem(diagnosticKey);
  }catch{warning();}
}
function diagnosticItems(data=session){
  return data.plan.map(q=>item(pairs.find(t=>t.id===q.id),q.v));
}
function startDiagnosis() {
  if(!session) persistSession(makeDiagnosis(progress));
  queue=diagnosticItems();
  mode=diagLabel;
  pos=session.scores.length;
  results=session.scores.map((ok,i)=>({...queue[i],ok}));
  if(pos<queue.length)render();
  else {navigation(queue.at(-1).p.area);summary();}
}
function resumeLink() {
  if(!session) return report?'<a class="dash-link" href="#/report">上次诊断结果　›</a>':"";
  const n=session.scores.length;
  return `<a class="dash-link" href="#/resume">${n===areas.length?"查看诊断结果":"继续八项诊断　"+n+" / "+areas.length}　›</a>`;
}
function renderResume(){
  if(!session||session.scores.length===areas.length){ startDiagnosis();return; }
  const tasks=diagnosticItems(), n=session.scores.length, current=tasks[n].p;
  const missed=tasks.slice(0,n).filter(({p},i)=>!session.scores[i]&&needs(p));
  navigation("");
  work.innerHTML=`<article class="ex-resume">
    <a href="../index.html">‹　学习首页</a>
    <h2>${n?"接着上次练":"八项诊断"}</h2>
    <p>${n?"下一项":"从这里开始"}　${byArea(current.area).name}</p>
    <div class="ex-card">
      <div class="lab-between"><b class="dash-score">${n} <small>/ ${areas.length} 项</small></b><small>首次答对 ${session.scores.filter(Boolean).length} 项</small></div>
      <progress aria-label="已完成诊断项目" value="${n}" max="${areas.length}"></progress>
      <div class="lab-between"><b>${current.title}</b><small>第 ${n+1} 项</small></div>
      <a class="primary" href="#/mixed">${n?"继续":"开始"}诊断　›</a>
    </div>
    ${missed.length?'<h3>本轮待重练</h3>'+missed.map(({p})=>`<div class="ex-card">
       <div class="lab-between"><b>${p.title}</b><a href="${lesson(p)}">讲义　›</a></div>
       <p>${html(p.rule)}</p><a href="${question(p)}">换个条件再练　›</a></div>`).join(""):""}
    <h3>本轮进度</h3>
    <ol class="dash-rows">${tasks.map(({p},i)=>`<li class="lab-between"><span>${byArea(p.area).name}</span>${i===n?'<a href="#/mixed">继续　›</a>':`<small>${i>n?"未答":session.scores[i]?"首次答对":needs(p)?"待重练":"已重练"}</small>`}</li>`).join("")}</ol>
    <p class="ex-meta">每项只记录第一次作答。练对变式可解除重练，首次结果会保留到本轮结束。</p>
  </article>`;
}
function renderLesson(p,backTask,from){
  const [title,example,steps,trap]=lessonFor(p);
  const demo=experiments[p.id],visual=visuals[p.id];
  const current=session && session.plan[session.scores.length];
  const continuing=current?.id===p.id && !needs(p);
  const back=backTask&&"#/task/"+backTask.id;
  const exampleSpec=readerDemos[p.id];
  const article=exampleSpec?.view(exampleSpec.initial);
  const target=back||(continuing?"#/mixed":question(p));
  const label=back?"继续实操":continuing?"继续第 "+(session.scores.length+1)+" 项":needs(p)?"换个条件再练":p.area==="english"?"换句子练":"练一道题";
  const name=article?.title||visual?.title||demoTitle(p.id)||title;
  const hint=article?.hint||visual?.hint||html(demo?.[1]||p.rule);
  const sub=backTask?"来自实操 · "+practiceTitle(backTask):demo?.[0]==="Excel 2016"?"Excel 2016":"互动讲义 · "+(article?.topic||demo?.[0]||p.title);
  navigation(p.area);
  work.innerHTML=`<article class="ex-lesson study-room room-lesson" data-topic="${p.id}" data-area="${p.area}">
    <div class="room-page">
    ${roomHeader({area:p.area,id:p.id,title:name,hint,back:from==="library"?"#/library":back,sub})}
    ${demo?'<div class="interactive" tabindex="-1"></div>':""}
    <section id="lesson-guide" class="ex-reading lesson-guide" tabindex="-1" aria-label="讲义推导">
      <div class="room-line"><h3>${html(p.title)}</h3>${demo?'<button class="room-subtle" data-live>回到示例</button>':""}</div>
      ${practiceNote(backTask)}
      <p class="lesson-rule">${html(p.rule)}</p>
      <h3>再看一个例子</h3><p>${html(example)}</p><p>${html(steps)}</p>
      <div class="lesson-trap"><h3>${icon("bulb",18)} 容易错在哪里</h3><p>${html(trap)}</p></div>
      ${backTask?"":practicalFor(p.id)}${resumeLink()}
      <a class="dash-link" href="#/library">浏览全部互动讲义　›</a>
    </section>
    </div>
    <div class="ex-reader-actions">
      <button type="button" data-read aria-controls="lesson-guide">${action(p.id==="clause"?"看语法":"看推导","book")}</button>
      <a class="primary" href="${target}">${action(label,"arrow")}</a>
    </div>
  </article>`;
  const room=work.querySelector(".study-room");
  const signal=bindRoom(room,{area:p.area,id:p.id});
  const focus=el=>{
    el.focus({preventScroll:true});
    el.scrollIntoView({behavior:"instant",block:"start"});
  };
  const exampleBox=room.querySelector(".interactive");
  const reader=room.querySelector("[data-read]");
  const guide=room.querySelector(".lesson-guide");
  if(demo){
    mountExperiment(exampleBox,p.id);
    const phone=matchMedia("(max-width:930px)");
    const label=reader.innerHTML;
    const page=room.querySelector(".room-page");
    let exampleTop=0;
    const show=reading=>{
      if(reading)exampleTop=page.scrollTop;
      room.classList.toggle("reading-guide",reading);
      reader.innerHTML=reading?action("回示例","undo"):label;
      if(phone.matches)reader.setAttribute("aria-expanded",String(reading));
      else reader.removeAttribute("aria-expanded");
    };
    show(false);
    phone.addEventListener("change",()=>show(false),{signal});
    reader.onclick=()=>{
      if(!phone.matches){focus(guide);return;}
      const reading=!room.classList.contains("reading-guide");
      show(reading);
      page.scrollTop=reading?0:exampleTop;
      (reading?guide:exampleBox).focus({preventScroll:true});
    };
    room.querySelector("[data-live]").onclick=()=>focus(exampleBox);
  }else reader.onclick=()=>focus(guide);
}
function focusWork() {
  work.focus({preventScroll:true});
  const target = work.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({top:Math.max(0,target-82),behavior:"instant"});
}
function start(label,list){
  mode=label;queue=list;pos=0;results=[];render();
}
document.addEventListener("zsb:chrome",()=>{
  const [,topic]=location.hash.replace(/^#\/?/,"").split("/");
  describe(document.body.dataset.view||"practice",topic);
  window.ZSBShell?.setCount(duePairs(progress).length+pendingPracticalCount());
});
function route() {
  leaveRoom(work);
  refresh();
  if($("save-warning").hidden) {
    session=readDiagnosis(storage);
    report=readDiagnosis(storage,reportKey);
  }
  const [id,topic,fromTask]=location.hash.replace(/^#\/?/,"").split("/");
  const p=pairs.find(t=>t.id===topic);
  const due=duePairs(progress);
  const task=id==="task"&&tasks.find(t=>t.id===topic);
  const view=!id?"practice":id==="review"&&!due.length?"book":id==="report"&&!report?"practice":id;
  const hub=["catalog","practice","course","book","saved","library"].includes(view);
  if(hub&&mountHub(work,view,topic,fromTask,progress,resumeLink(),session))navigation(view==="course"?topic:"");
  else if(id==="sources"){work.replaceChildren();navigation("");}
  else if(task)renderPractical(work,task,navigation);
  else if(id==="lesson"&&p)renderLesson(p,tasks.find(t=>t.topic===p.id&&t.id===fromTask),fromTask);
  else if(id==="review") start("错题重练",due.map(t=>item(t)));
  else if(id==="mixed") startDiagnosis();
  else if(id==="resume") renderResume();
  else if(id==="report" && report) renderReport(report);
  else if(byArea(id)){
    const list=p?.area===id?[p]:order(inArea(id));
    start("考点练习",list.flatMap(t=>needs(t)?[item(t)]:[item(t),item(t,1-first(t))]));
  } else {
    navigation("");
    work.innerHTML='<article class="a-empty"><h1>没找到这项练习</h1><p>可以从课程目录按科目查找。</p><a class="v9-primary" href="#/catalog">查看课程</a></article>';
  }
  describe(view,topic);
  if(task || (id==="lesson" && p) || (p && byArea(id))) {
    const kind=task?"task":id==="lesson"?"lesson":"quiz";
    const t=task||p;
    try { storage?.setItem("zsb.atlas.last.v1",JSON.stringify({kind,id:t.id,at:Date.now(),topic:task?pairs.find(p=>p.id===t.topic)?.title:""})); }catch{}
  }
  document.body.classList.toggle("ex-lesson-mode",!!work.querySelector(".ex-lesson"));
  document.body.classList.toggle("ex-reading-mode",!!work.querySelector(".ex-lesson,.ex-question"));
  window.scrollTo({top:0,behavior:"instant"});
}
function go(hash) {
  if(location.hash===hash)route();
  else location.hash=hash;
}
function shuffle(list){
  const a=[...list];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a;
}
function render() {
  const {p,v}=queue[pos], a=byArea(p.area), q=p.questions[v];
  navigation(p.area);
  const multi=q.answers.length>1;
  const options=q.choices?shuffle(q.choices).map((text,i)=>`<label class="ex-option"><input name="answer" type="${multi?'checkbox':'radio'}" value="${html(text)}"><span>${String.fromCharCode(65+i)}</span><b>${html(text)}</b></label>`).join("") :
    '<input class="ex-fill" name="answer" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="填写答案" placeholder="输入答案" maxlength="100">';
  const sql=["group","scoremean"].includes(p.id)?q.text.split("\n"):null;
  const stem=sql?html(sql[0])+"<code>"+html(sql.slice(1).join("\n"))+"</code>":html(q.text);
  work.innerHTML=`<div class="ex-card ex-question">
    <div class="ex-top"><a href="${course(p.area)}">‹　${a.name}</a><span>${mode}　${pos+1} / ${queue.length}</span></div>
    <progress max="${queue.length}" value="${pos}" aria-label="本组已完成"></progress>
    <h2>${p.title}</h2>
    <div class="ex-kind">原创${needs(p)?"重练":v?"变式":"基础"}题　·　${q.choices?multi?"多选，选出所有正确项":"单选":"填空"}</div>
    <form>
      <fieldset><legend>${stem}</legend><div class="ex-options">${options}</div></fieldset>
      <div id="alert" role="alert"></div><div id="feedback" role="status"></div>
      <div class="ex-bottom"><button type="submit" class="primary">提交答案</button><a href="${lesson(p)}">${icon("book",18)} 讲义</a><a href="#/book">错题本</a></div>
    </form></div>
    ${mode===diagLabel?'<a class="dash-link" href="#/resume">查看本轮进度　›</a>':resumeLink()}
    <details class="ex-shortcuts"><summary>${a.name} · 本项考点</summary>
    <p>已练 ${totals(inArea(p.area),progress).done} 题 · 共 ${inArea(p.area).length*2} 道原创题</p>
    <div>${inArea(p.area).map(t=>`<a href="${question(t)}" ${p===t?'aria-current="true"':''}>${t.title}</a>`).join("")}</div>
    <p class="ex-source-link"><a href="${home(p.area)}">返回课程</a>　${a.lab?'<a href="lab.html?lang='+a.lab+'">在线实操</a>　':""}<a href="#sources">考纲依据</a></p></details>`;
  const form=work.querySelector("form"),next=form.querySelector("button");
  let submitted=false;
  form.onsubmit=e=>{
    e.preventDefault();
    if(submitted){
      if(++pos<queue.length) render(); else summary();
      focusWork();return;
    }
    const values=new FormData(form).getAll("answer").map(x=>x.trim()).filter(Boolean);
    if(!values.length){ $("alert").textContent="先填写答案或选择选项。";return; }
    submitted=true;
    $("alert").textContent="";
    const ok=checkAnswer(q,values);
    refresh();
    progress[p.id]=updatePair(progress[p.id],v,ok);
    if($("save-warning").hidden)try{storage.setItem(key,JSON.stringify(progress));}catch{warning();}
    const previous=results.find(r=>r.p===p && r.v===v);
    if(previous) previous.ok=ok;
    else results.push({p,v,ok});
    if(mode===diagLabel) {
      // 诊断提交后就保存下一项，离开反馈页或刷新都不会重做已答项。
      persistSession({plan:session.plan,scores:results.map(r=>r.ok)});
    }
    const count = totals(inArea(p.area),progress);
    work.querySelector(".ex-shortcuts p").textContent="已练 "+count.done+" 题 · 答对 "+count.passed+" 题 · 待重练 "+count.pending+" 个考点";
    form.querySelector("fieldset").disabled=true;
    for(const opt of form.querySelectorAll(".ex-option")){
      const control=opt.querySelector("input");
      if(q.answers.includes(control.value))opt.classList.add("correct");
      else if(control.checked)opt.classList.add("wrong");
    }
    const feedback=$("feedback");
    const msg=needs(p)?"待重练 · 答对指定的另一种问法后移出。":"本题已答对，当前考点无需重练。";
    feedback.className=ok?"ex-ok":"ex-miss";
    feedback.innerHTML=`<strong>${ok?'回答正确':'再看一下条件'}</strong><p>参考答案　${html(q.answers.join("、"))}</p>
    <p>${html(q.why)}</p><p><b>关键条件　</b>${html(p.rule)}</p>
    <a href="${lesson(p)}">查看${p.title}讲义　›</a><small>${msg}</small>`;
    const immediate=queue[pos+1]?.p===p;
    if(!ok && !immediate) {
      const practice=document.createElement("button");
      practice.type="button";practice.className="primary";
      practice.textContent=retry(p)===v?"重做这道变式":"换个条件再练";
      practice.onclick=()=>{
        if(mode===diagLabel) { go(question(p));return; }
        if(retry(p)!==v) queue.splice(++pos,0,item(p));
        render();focusWork();
      };
      next.before(practice);next.classList.remove("primary");
    }
    next.textContent=pos+1===queue.length?"查看本组结果":immediate?"换个条件再练":"下一题";
    work.querySelector("progress").value=pos+1;
    navigation(active);
    form.querySelector('button').focus({preventScroll:true});
    feedback.scrollIntoView({block:"center",behavior:"instant"});
  };
}
function renderReport(data) {
  document.body.classList.remove("ex-reading-mode");
  const tasks=diagnosticItems(data);
  const rows=tasks.map(({p},i)=>({p,ok:data.scores[i]}));
  const incorrect=rows.filter(r=>!r.ok);
  const pending=incorrect.filter(r=>needs(r.p));
  const next=pending[0]?.p;
  navigation("");
  work.innerHTML=`<article class="ex-resume ex-report">
    <a href="../index.html">‹　学习首页</a>
    <h2>本组答对 ${rows.length-incorrect.length} / ${rows.length} 题</h2>
    <p>八项诊断按首次作答计分。答对变式后，重练状态会更新，首次成绩保留。</p>
    <div class="ex-stats">
      <div><b>${rows.length-incorrect.length}</b>首次答对</div>
      <div><b>${incorrect.length-pending.length}</b>已重练</div>
      <div><b>${pending.length}</b>待重练</div>
    </div>
    ${next?`<a class="primary" href="${question(next)}">重练 · ${next.title}　›</a>`:
      `<a class="primary" href="#/mixed">${session?"继续当前诊断":"再做一轮诊断"}　›</a>`}
    <h3>逐项回看</h3>
    <ol class="dash-rows">${rows.map(({p,ok})=>`<li class="lab-between"><a href="${lesson(p)}">${p.title}</a><small>${ok?"首次答对":needs(p)?"待重练":"已重练"}</small></li>`).join("")}</ol>
    <div class="ex-bottom"><a href="#/book">专项错题本</a><a href="overview.html">学习记录</a><a href="#/mixed">${session?"继续当前诊断":"再做一轮诊断"}</a></div>
  </article>`;
}
function summary(){
  document.body.classList.remove("ex-reading-mode");
  if(mode===diagLabel){
    report=session;
    if($("save-warning").hidden)try{storage.setItem(reportKey,JSON.stringify(report));}catch{warning();}
    persistSession(null);
    history.replaceState(null,"","#/report");
    describe("report");
    renderReport(report);
    return;
  }
  const missed=duePairs(progress),n=results.filter(x=>x.ok).length;
  const list=[...new Set(results.map(x=>x.p))];
  const next=missed[0] || order(pairs.filter(t=>solved(t)<2))[0];
  work.innerHTML=`<div class="ex-card"><small>${mode}完成</small><h2>本组答对 ${n} / ${results.length} 题</h2>
    ${stats(list)}<p>本组按题去重，单次作答不折算考试分数。</p>${resumeLink()}
    ${next?`<p class="ex-meta">下一步　<a href="${question(next)}">${missed.length?'重练':'练习'} · ${next.title}　›</a></p>`:'<p>所有专项题都已答对。</p>'}
    ${rows(list,true)}<div class="ex-bottom"><a class="primary" href="${home(active)}">返回课程</a><a href="#/book">专项错题本</a><a href="overview.html">学习记录</a></div></div>`;
}
$("area-picker").onchange=()=>go($("area-picker").value?course($("area-picker").value):"#/book");
$("mix").onclick=()=>go(session?"#/resume":"#/mixed");
$("review").onclick=()=>go("#/book");
document.querySelector(".exam").addEventListener("click",e=>{
  const anchor=e.target.closest('a[href^="#"]');
  if(anchor && anchor.hash===location.hash){e.preventDefault();route();}
});
window.addEventListener("hashchange",route);
window.addEventListener("pageshow",e=>{if(e.persisted)route();});
window.addEventListener("storage",e=>{if(e.key===diagnosticKey && $("save-warning").hidden && /^#\/(mixed|resume)$/.test(location.hash)){
    if(!e.newValue && readDiagnosis(storage,reportKey))go("#/report");
    else route();
    return;
  }
  if(e.key===key || e.key===practiceKey){refresh();navigation(active);if(/^#\/(course|book|practice|library)/.test(location.hash))route();}});
function network(){
  $("ex-offline").hidden=navigator.onLine;
}
window.addEventListener("online",network);
window.addEventListener("offline",network);
network();route();
// 只在打开专项后准备本地资源，沿用站点现有缓存策略与版本，不改变首屏预缓存预算。
// Optional visual assets stay on demand so mobile first visit does not download them.
// assets/visuals/subject-books.webp and assets/visuals/subject-glass.webp remain available to the explicit room UI.
async function preparePractice() {
  if (!("serviceWorker" in navigator) || !navigator.onLine) return;
  const files=["assets/js/atlas-courses.js","assets/css/atlas-training.css","assets/css/atlas-room.css","assets/css/atlas.css","assets/css/atlas-night.css",
    ...["db","office","math","english","network","code","web","basic","logo"].map(k=>"assets/visuals/atlas/"+k+".svg"),
    "assets/css/study-layout.css","assets/css/reader.css","assets/css/reader-widgets.css",
    "assets/js/reader-topics.js","assets/js/reader-demos.js","assets/js/reader-widgets.js","assets/js/reader-office.js","assets/js/workshop-office.js",
    "assets/js/room-preview.js","assets/js/room-spreadsheet.js",
    "assets/css/room-glass.css","assets/css/room-desk.css","assets/css/room-visual.css","assets/css/room-dark.css",
    "study/exam.html","assets/css/room.css","assets/css/room-practice.css","assets/css/room-lessons.css",
    "assets/js/room.js","assets/js/room-art.js","assets/js/room-input.js","assets/js/room-sql.js","assets/js/room-office.js","assets/js/room-lessons.js",
    "assets/js/lesson-demos.js","assets/js/practical-data.js","assets/js/practical.js",
    "assets/js/practical-worker.js","assets/js/practical-sql.js","assets/js/practical-office.js","assets/js/lab/sql-runner.js",
    "assets/js/exam.js","assets/js/exam-bank.js","assets/js/exam-extra.js",
    "assets/js/exam-lessons.js","assets/js/exam-interact.js","assets/icons/stack.svg","assets/css/exam.css","assets/css/motion-studio.css",
    "assets/icons/favicon.svg","assets/js/site-shell.js","assets/css/site-shell.css","assets/css/linen-cobalt.css",
    "assets/js/motion/site-motion.js","assets/js/vendor/motion.min.js","assets/js/vendor/anime.min.js",
    "assets/js/vendor/tween-suite.min.js","assets/js/sw-register.js","manifest.webmanifest"];
  await navigator.serviceWorker.ready;
  if(!navigator.serviceWorker.controller) return;
  const root=new URL("../../",import.meta.url);
  const urls=files.map(path=>new URL(path,root).href);
  const status=$("local-ready");
  status.textContent="正在准备离线练习…";
  await Promise.all(urls.map(async url=>{
    if(await caches.match(url)) return;
    const result=await fetch(url,{cache:"force-cache"});
    if(!result.ok) throw new Error("无法缓存专项资源");
    await result.arrayBuffer();
  }));
  // 收到响应时，Service Worker 可能仍在写入缓存。实际读回后才能提示可以离线。
  for (const delay of [0,100,300,600,1200]) {
    if(delay) await new Promise(resolve=>setTimeout(resolve,delay));
    const ready=await Promise.all(urls.map(url=>caches.match(url)));
    if(ready.every(r=>r?.ok)){
      status.textContent="专项练习已缓存到本机";
      return;
    }
  }
  status.textContent="离线资源尚未备齐，请联网刷新。";
}
if("serviceWorker" in navigator){
  const prepare=()=>preparePractice().catch(()=>{ $("local-ready").textContent="离线资源未备齐，联网后再试。"; });
  navigator.serviceWorker.addEventListener("controllerchange",prepare);
  window.addEventListener("online",prepare);
  if(navigator.serviceWorker.controller) prepare();
}
