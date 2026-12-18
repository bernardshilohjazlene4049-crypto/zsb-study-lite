import {tasks,taskLink,pendingTasks,practiceKey,readTasks} from "./practical-data.js";
import {sqlSpec} from "./practical-sql.js";
import {officeSpec,gradeOffice} from "./practical-office.js";
import {pairs,updatePair} from "./exam-bank.js";
import {workshopState,calcOrder} from "./workshop-office.js";
import {esc,icon,action,openSheet,dataTable,roomHeader,bindRoom,seeRoom,keepVisible,courseURL} from "./room.js";
import {sqlEditor,bindCode,queryFeedback} from "./room-sql.js";
import {officeEditor,bindOffice,officeFeedback} from "./room-office.js";
import {bindPreview,queryChoices} from "./room-preview.js";
import {bindInput,bindHistory,keyEdit} from "./room-input.js";

const due=r=>[0,1].includes(r?.retry);
const choose=r=>due(r)?r.retry:r?.solved?.length===1?1-r.solved[0]:0;
const pairOf=t=>pairs.find(p=>p.id===t.topic);
const areaName=t=>t.area==="office"?"办公技能":"数据库";
let memory={};
let volatile=false;
function warn(){
  volatile=true;
  const msg=document.getElementById("practice-warning");
  msg.textContent="实操记录暂时无法保存，已保留原数据。本次实操只在当前页面有效。";
  msg.hidden=false;
}
export function records(){
  if(volatile)return memory;
  try {
    const data=readTasks(localStorage,warn);
    if(!volatile)memory=data;
    return memory;
  }catch{warn();return memory;}
}
export const pendingPracticalCount=()=>pendingTasks(records()).length;
function save(task,row){
  const all=records();
  memory[task.id]=row;
  if(volatile)return;
  try{localStorage.setItem(practiceKey,JSON.stringify({...all,[task.id]:row}));}
  catch{warn();}
}
export const skills={
  group:["分组筛选","切换 WHERE 和 HAVING，观察哪些分数参加了平均值计算。再试一次临界值，比较有无等号的结果。"],
  absent:["空值与子查询","看 Work.id 里的空值。尝试不同的条件，核对没有匹配记录时的筛选结果。"],
  join:["左连接","选择没有借阅记录的学号，比较整行和非空字段的计数，再检查需要保留哪些学号。"],
  above:["子查询","先求全表平均分，再与每条成绩比较。用临界值检查等于均分的记录。"],
  create:["建表与主键","看哪一列能唯一标识一行，再检查字段名、类型和主键的位置。"],
  update:["更新记录","先核对哪些行符合条件，再看每一行更新后的库存。"],
  view:["创建视图","核对视图名和列顺序，再用 60 分这条记录检验边界。"],
  matrix:["混合引用","点选终点或拖动填充柄。先看横向复制时哪一列不动，再看纵向复制时哪一行不动。"],
  hours:["数据透视表","对照明细和已载入的记录数，分别检查汇总方式和数据是否已刷新。"],
  cards:["邮件合并","先对照模板的上下两行匹配合并域，再切换学生，检查姓名和学号是否一起变化。"],
  sequence:["对象动画","先看第一个出现的对象，再决定第二个对象何时开始。用重新播放核对单击次数。"],
  sum:["条件函数","先区分要算金额还是笔数。可点列标插入范围，点类别输入条件。"],
  fill:["公式填充","先看复制方向，再确定要固定的引用。输入公式后拖动填充柄，或点填充按钮。"],
  sort:["多关键字排序","先看排序范围，再设置主次关键字。用相同主关键字的两行检查顺序。"],
  total:["分类汇总","看同一类别有没有出现多个小计，再检查小计显示的是金额还是笔数。"],
  outline:["标题与目录","先调整每个标题的层级，再更新目录，比较缩进和条目。"],
  page:["分节与方向","检查分隔符和分节数，选择要修改的页，再核对其他页的方向。"],
  logo:["幻灯片母版","先看要改一页还是整套，再点缩略图核对每一页的校徽位置。"],
  motion:["动画与切换","先分清要改变页内对象还是整张幻灯片，再预览放映，核对触发方式。"]
};
export function practiceTitle(t){
  return versionFor(t.id,records()[t.id])?t.other:t.title;
}
export function practicalPanel(area){
  const progress=records();
  const list=area?tasks.filter(t=>t.area===area):pendingTasks(progress);
  if(!list.length)return "";
  const missed=list.filter(t=>due(progress[t.id]));
  const tried=list.reduce((n,t)=>n+(progress[t.id]?.tried.length||0),0);
  const correct=list.reduce((n,t)=>n+(progress[t.id]?.solved.length||0),0);
  const links=list.map(t=>{
    const r=progress[t.id],v=choose(r);
    return `<a href="${taskLink(t)}"><span>${due(r)?"重练 · ":""}${v?t.other:t.title}</span><small>${r?.solved.length||0}/2　›</small></a>`;
  }).join("");
  if(!area)return `<div class="pk-panel"><h3>实操待重练 · ${list.length}</h3><div class="pk-list">${links}</div></div>`;
  const next=missed[0]||list.find(t=>(progress[t.id]?.solved.length||0)<2)||list[0];
  return `<section class="pk-panel" aria-label="原创实操任务"><div class="lab-between"><h3>${area==="office"?"办公技能":"数据库"}实操</h3>
    <a href="${taskLink(next)}">${missed.length?"重练":tried?"继续":"开始"}实操　›</a></div>
    <p>${list.length} 组原创任务 · 已练 ${tried} / ${list.length*2} · 通过 ${correct} · 待重练 ${missed.length}</p>
    <div class="pk-list">${links}</div></section>`;
}
export function practiceNote(task) {
  if(!task)return "";
  const spec=task.area==="database"?sqlSpec:officeSpec;
  return `<div class="practice-compare"><h4>实操里，条件怎么变？</h4>
    ${[task.title,task.other].map((title,v)=>`<p><b>${title}</b>${esc(spec(task.id,v).why)}</p>`).join("")}
    <a href="${taskLink(task)}">回到实操　›</a></div>`;
}
export function practicalFor(id) {
  const related={outercount:"join",cost:"sum",scoremean:"above"};
  return tasks.filter(t=>t.topic===id||t.id===related[id]).map(t=>`<a class="dash-link" href="${taskLink(t)}">动手实操 · ${esc(practiceTitle(t))}　›</a>`).join("");
}
function runSql(id,v,sql) {
  return new Promise(resolve=>{
    const worker=new Worker(new URL("./practical-worker.js",import.meta.url),{type:"module"});
    const finish=r=>{clearTimeout(timer);worker.terminate();resolve(r);};
    const timer=setTimeout(()=>finish({unavailable:true,message:"本次运行超时。请精简语句后再试，没有计入答题。"}),3500);
    worker.onmessage=e=>finish(e.data);
    worker.onerror=()=>finish({unavailable:true,message:"SQL 组件未加载，请联网刷新后重试。"});
    worker.postMessage({id,v,sql});
  });
}


const answerKey=(id,v)=>"zsb.work."+id+"."+v;
function versionFor(id,row,forced){
  if(forced!=null)return forced;
  if(due(row))return row.retry;
  // 两题都通过后主动再做变式，刷新、去讲义再返回时保留正在编辑的那一道。
  if(row?.solved.length===2){
    try{
      const last=Number(sessionStorage.getItem("zsb.editing."+id));
      if([0,1].includes(last)&&sessionStorage.getItem(answerKey(id,last)))return last;
    }catch{}
  }
  return choose(row);
}
function draft(spec,key){
  const state={text:spec.initialSQL||spec.start||"",values:spec.init?.slice()||spec.fields?.map(()=>0)||[],toc:[],extent:0,filled:false,stage:0};
  try {
    const r=JSON.parse(sessionStorage.getItem(key));
    if(r&&typeof r.text==="string"&&r.text.length<=(spec.cell?110:1000)&&
      Array.isArray(r.values)&&r.values.length===state.values.length&&
      r.values.every((n,i)=>Number.isInteger(n)&&n>=0&&n<spec.fields[i].length-1)&&
      Array.isArray(r.toc)&&r.toc.length<=state.values.length&&r.toc.every(n=>[0,1,2].includes(n))){
      return {...state,text:r.text,values:r.values,toc:r.toc,extent:r.filled?2:r.extent===1?1:0,filled:r.filled===true};
    }
  } catch {}
  return state;
}
function phrase(id,v,spec){
  if(id==="join")return v?"按学号左连接，<br>只返回<b>从未借书的学号</b>。":"按学号列出每人的借阅次数，<br>没借过书的也要<b>显示 0</b>。";
  if(id==="above")return "用<b>子查询</b>求全表均分，<br>按顺序返回"+(v?"低于":"高于")+"均分的学号、分数。";
  if(id==="update"&&v)return "只给库存<b>不足 5 本</b>的书加 3 本。<br>正好 5 本的书保持不变。";
  if(id==="group")return v?"先排除低于 <b>60 分</b>的记录，再求各班均分。":"按班级求平均分，保留均分<b>至少 80 分</b>的班级。";
  if(id==="matrix"&&!v)return "金额 = 单价 × 件数。将 <b>B2</b> 的公式填充到 <b>D3</b>。";
  if(id==="absent")return v?"列出已交作业的学号，每人只列一次。":"列出未交作业的学号，忽略空学号。";
  if(id==="cards")return v?"制作 3 张座位卡，上方学号，下方姓名。":"制作 3 张借阅证，上方姓名，下方学号。";
  if(id==="fill")return v?"用 A1 的含税系数计算含税价。<br>从 A3 <b>向右填充</b>到 C3。":"用 C1 的折扣系数计算折后价。<br>从 B2 <b>向下填充</b>到 B4。";
  if(id==="outline")return v?"把“准备工作”“报名方式”“日程安排”都设为<b>一级标题</b>，再更新目录。":"把“准备工作”和“日程安排”设为一级标题。“报名方式”是前者的<b>二级标题</b>。";
  if(id==="logo")return v?"只给第 1 页的<b>左上角</b>加校徽，其他页保持原样。":"三页共用一个母版。一次设置，让每页的<b>右上角</b>都显示校徽。";
  return esc(spec.goal);
}
function controls(t,spec,v,goal,help,sub){
  const sql=t.area==="database";
  const label=sql?"运行并检查":spec.workshop?spec.label:spec.cell?"检查公式":t.id==="outline"?"检查目录":"检查结果";
  const hint=phrase(t.id,v,spec);
  return `<article class="study-room pk-work ex-lesson" data-area="${t.area}" data-task="${t.id}" data-variant="${v}">
    <div class="room-page">
    ${roomHeader({area:t.area,id:t.id,title:goal,hint,task:true,sub})}
    <div class="input-pin">${icon("pin",17)}<div>${hint.replace("<br>","")}</div></div>
    <div class="pk-stage">
      <div class="pk-content">${sql?sqlEditor(t.id,v,spec):officeEditor(t.id,v,spec)}</div>
      <div class="v9-task-tools">
        <button type="button" data-hint aria-haspopup="dialog" aria-label="看提示与检查范围">${icon("bulb",17)}看提示</button>
        ${sql||spec.cell?`<button type="button" data-type>${icon("keyboard",18)}手动输入</button>`:""}
      </div>
      <div class="pk-notice" role="status" tabindex="-1" hidden></div>
      <div class="pk-feedback" tabindex="-1" hidden></div>
    </div>
    </div>
    <div class="ex-reader-actions">
      <a class="pk-guide" href="${help}">${action("讲义","book")}</a>
      <button type="button" class="exit-input"></button><span class="input-status" role="status"></span>
      <button type="button" class="primary" data-check>${action(label,sql?"play":"ok")}</button>
    </div>
  </article>`;
}
function feedbackView(t,v,spec,state,result,updated,help,wasDue){
  const ok=result.ok;
  const status=!ok?"还需要重练":due(updated)?"原题已改对，继续练变式":wasDue?"已从重练清单移出":"检查通过";
  const sql=t.area==="database";
  const content=sql?queryFeedback(t.id,v,spec,state.text,result):spec.workshop?workshopFeedback(t,v,spec,state,result):officeFeedback(t.id,v,spec,state,result);
  const recap=spec.answer?`<details class="answer-sample"><summary>参考写法</summary><code>${esc(spec.answer)}</code></details>`:"";
  const badge=ok?`<div class="result-status"><span>${icon("ok",26,2.6)}</span><div><strong>${status}</strong><small>本组通过 ${updated.solved.length} / 2${sql&&t.id!=="create"?"　·　两组数据都已通过":""}</small></div></div>`:"";
  return `${badge}${content}
    ${!ok?`<button type="button" class="pk-edit" data-edit>${action("修改这次答案","undo")}</button>`:""}
    <a href="${help}">读「${esc(pairOf(t).title)}」讲义　›</a>
    ${due(updated)?`<small>${icon("bookmark",15)} 通过“${updated.retry?t.other:t.title}”后，才会移出重练清单。</small>`:""}
    ${recap}`;
}
function workshopFeedback(t,v,spec,state,result){
  const x=workshopState(t.id,v,state.values);
  let content="";
  if(t.id==="matrix"&&!v){
    const order=calcOrder(x);
    const point=order.wrong[0]||order.active;
    const dest="ABCD"[point.c]+(point.r+1);
    content=`<div class="v9-formula-case">
      <strong>${dest}　=${point.left}*${point.right}</strong>
      <span>${point.lf} × ${point.rt} = ${point.num}</span>
      ${point.expected!=null?`<b>正确金额　${point.expected}</b>`:""}</div>`;
  }else if(t.id==="matrix"){
    content=`<div class="v9-formula-case"><strong>D3　=${x.left}*${x.right}</strong>
        <span>${x.dest?"C4":"E5"}　=${x.newLeft}*${x.newRight}</span></div>`;
  }else{
    content=`<div class="v9-check-rows">${spec.fields.map(([key,...choices],i)=>`<div><span>${esc(key)}</span><b>${esc(choices[state.values[i]])}</b></div>`).join("")}</div>`;
  }
  return `<section class="room-card"><h2>${esc(result.ok?"操作核对":result.title||"再看一下条件")}</h2>
    <p class="${result.ok?"room-explain":"room-issue"}">${esc(result.message)}</p>${content}</section>
    ${result.ok?"":`<details class="room-card"><summary>看推导</summary><p>${esc(spec.why)}</p></details>`}`;
}

function handleKey(b,spec,ctx){
  const {input}=ctx;
  let a=input.selectionStart,z=input.selectionEnd;
  const token=b.dataset.insert??spec.keys[b.dataset.key]??"";
  if(b.hasAttribute("data-empty")){a=0;z=input.value.length;}
  if(b.hasAttribute("data-erase")&&a===z)a=Math.max(0,a-1);
  const edit=keyEdit(input.value,a,z,token);
  ctx.replace(edit.token,edit.from,edit.to,edit.caret);
}

export function renderPractical(root,t,nav,forced){
  const row=records()[t.id],v=versionFor(t.id,row,forced);
  const list=tasks.filter(x=>x.area===t.area);
  const idx=list.indexOf(t);
  const sql=t.area==="database",spec=sql?sqlSpec(t.id,v):officeSpec(t.id,v);
  if(t.id==="group"){
    spec.blank=spec.start+(v?"":"GROUP BY cls\n");
    spec.initialSQL=spec.blank;
  }else if(t.id==="absent")spec.initialSQL=queryChoices(t.id,v,spec)[v?1:0].text;
  const key=answerKey(t.id,v);
  let state=draft(spec,key),locked=false;
  const goal=v?t.other:t.title,help="#/lesson/"+t.topic+"/"+t.id;
  const sub=`${skills[t.id][0]} · ${due(row)?"待重练":v?"原创变式":"原创"}　${idx+1}/${list.length}`;
  nav(t.area);
  root.innerHTML=controls(t,spec,v,goal,help,sub);
  const room=root.querySelector(".pk-work"),get=q=>room.querySelector(q);
  document.title=goal+" · 辽宁专升本";
  const signal=bindRoom(room,{area:t.area,id:t.id,task:true});
  get("[data-hint]").onclick=()=>openSheet(room,"提示与检查范围",`<div class="practice-help">
    <h3>${esc(goal)}</h3><p>${esc(spec.goal)}</p>
    <h3>怎么做</h3><p>${esc(skills[t.id][1])}</p>
    <h3>怎么检查</h3><p>${sql?"每次用全新样表执行一条语句，核对结果值与列顺序，行的顺序不限。教学引擎仅支持部分 SQL，建表请使用列级主键。":"这里只模拟题目需要的 WPS 操作，不会读取或修改本机文件。表格只计算题内区域，支持题内函数或两格相乘。"}</p>
    <p>未提交的草稿保存在当前标签页。答错后，答对指定变式才会移出重练清单。</p>
    <a href="${help}">查看相关讲义 ${icon("right",16)}</a></div>`);
  const input=get("#pk-input"),feedback=get(".pk-feedback"),check=get("[data-check]"),notice=get(".pk-notice");
  const form=get(".pk-content"),guide=get(".pk-guide"),heading=get(".room-heading");
  const submitLabel=check.innerHTML,subtitle=get(".room-kicker");
  const fields=Array.from(room.querySelectorAll("[data-field]"));
  let available=true;
  const ctx={
    signal,input,controls:fields,get state(){return state;},get locked(){return locked;},
    exitInput(){},
    store(){
      try{
        sessionStorage.setItem(key,JSON.stringify(state));
        sessionStorage.setItem("zsb.editing."+t.id,String(v));
        available=true;
      }
      catch{available=false;}
      ctx.setDraftStatus?.(available);
      if(!available)ctx.notice("浏览器未允许保存草稿。刷新或离开页面前请先完成此题。");
    },
    notice(text){
      notice.hidden=false;
      notice.textContent=text;
      if(!room.classList.contains("input-active"))keepVisible(notice);
    },
    draw(){
      notice.hidden=true;
      office?.draw(state);
      sqlView?.draw();
      preview?.draw();
    },
    changeText(extent=0){
      state.text=input.value;
      state.filled=extent===2;state.extent=extent;
      ctx.draw();ctx.store();
    }
  };
  const preview=sql?bindPreview(room,t.id,v,spec,ctx):null;
  const sqlView=sql?bindCode(room,spec,input,preview.sample):null;
  const office=sql?null:bindOffice(room,t.id,v,spec,ctx);
  const typeButton=get("[data-type]");
  if(typeButton)typeButton.onclick=()=>input?.focus();
  function reset(){
    if(input){
      input.value=state.text;
      input.setSelectionRange(input.value.length,input.value.length);
    }
    office?.reset();preview?.reset();
    ctx.draw();
  }
  reset();
  if(input){
    bindHistory(room,ctx);
    bindInput(room,ctx,sqlView);
    try{if(sessionStorage.getItem(key))ctx.setDraftStatus(true);}catch{ctx.setDraftStatus(false);}
  }
  for(const field of fields)field.onchange=()=>{
    office.onField(field);
    state.stage=0;
    state.values=fields.map(c=>Number(c.value));
    ctx.draw();ctx.store();
  };
  function disable(on){
    for(const el of form.querySelectorAll("input,textarea,select,button"))el.disabled=on;
    check.disabled=on;
    if(!on){ctx.history?.buttons();ctx.draw();}
  }
  function edit(){
    feedback.hidden=true;
    feedback.replaceChildren();
    feedback.className="pk-feedback";
    room.classList.remove("has-result");
    heading.hidden=false;
    subtitle.textContent=sub;
    form.hidden=false;
    delete check.dataset.another;
    check.innerHTML=submitLabel;
    disable(false);
    ctx.draw();ctx.store();
    const first=input||fields.find(el=>!el.closest("[hidden]"));
    if(first && matchMedia("(min-width:931px)").matches)first.focus({preventScroll:true});
    if(!room.classList.contains("input-active"))first?.scrollIntoView({block:"center"});
  }
  room.onpointerdown=e=>{
    if(input&&document.activeElement===input&&e.target.closest("button:not([data-grip]),[data-address]"))e.preventDefault();
  };
  room.onclick=async e=>{
    const b=e.target.closest("button");
    if(!b||b.disabled||locked||b.closest(".room-dialog")||b.closest(".room-bar"))return;
    if(b.hasAttribute("data-another")){
      renderPractical(root,t,nav,Number(b.dataset.another));
      seeRoom(root.querySelector(".pk-work"));return;
    }
    if(b.hasAttribute("data-edit")){edit();return;}
    if(b.hasAttribute("data-clear")){
      state={text:spec.initialSQL||spec.start||"",values:spec.init?.slice()||spec.fields?.map(()=>0)||[],toc:[],extent:0,filled:false,stage:0};
      reset();ctx.history?.remember();ctx.store();return;
    }
    if(b.matches("[data-undo],[data-redo]")){ctx.history.apply(b.hasAttribute("data-undo")?-1:1);return;}
    if(b.matches("[data-key],[data-insert],[data-erase],[data-empty]")){
      handleKey(b,spec,ctx);return;
    }
    if(b!==check){office?.handle(b);preview?.handle(b);return;}
    if(input&&(!state.text.trim()||state.text.trim()==="=")){
      ctx.notice("请先输入内容。");input.focus();return;
    }
    if(t.id==="group"&&state.text.trim()===spec.blank.trim()){
      ctx.notice("先选择 WHERE 或 HAVING，或在编辑器中补充筛选条件。");return;
    }
    if(t.id==="fill"&&!state.filled){
      ctx.exitInput();ctx.notice("先拖动填充柄到最后一格，或点填充按钮。");return;
    }
    locked=true;
    ctx.exitInput();input?.blur();office?.cancel();
    const submitted=structuredClone(state);
    disable(true);check.textContent="正在检查…";
    let result;
    try{
      result=sql?await runSql(t.id,v,submitted.text):gradeOffice(t.id,v,submitted);
    }catch{result={unavailable:true,message:"这次没有完成检查。请刷新后再试。"};}
    if(signal.aborted||!room.isConnected)return;
    locked=false;
    if(result.unavailable){
      disable(false);check.innerHTML=submitLabel;ctx.notice(result.message);return;
    }
    const previous=records()[t.id];
    const updated=updatePair(previous,v,result.ok);
    save(t,updated);nav(t.area);
    try{sessionStorage.removeItem(key);sessionStorage.removeItem("zsb.editing."+t.id);}catch{}
    const target=due(updated)?updated.retry:1-v;
    if(!result.ok)office?.showMistake?.();
    form.hidden=true;notice.hidden=true;heading.hidden=true;
    room.classList.add("has-result");
    subtitle.textContent=(due(updated)?"待重练":"已通过")+" · "+goal;
    feedback.className="pk-feedback "+(result.ok?"is-pass":"is-miss");
    feedback.innerHTML=feedbackView(t,v,spec,submitted,result,updated,help,due(previous));
    feedback.hidden=false;
    check.disabled=false;
    check.dataset.another=String(target);
    check.innerHTML=action(target===v?"再试本题":"换个条件再练","arrow");
    if(!result.ok){
      guide.innerHTML=action("改原题","undo");
      guide.onclick=event=>{event.preventDefault();guide.onclick=null;guide.innerHTML=action("讲义","book");edit();};
    }
    if(result.ok){
      guide.href=courseURL(t.area);guide.innerHTML=action("返回课程","back");
      if(due(previous)&&!due(updated)||updated.solved.length===2){
        const rest=list.slice(idx+1).concat(list.slice(0,idx));
        const next=rest.find(other=>due(records()[other.id]))||rest.find(other=>(records()[other.id]?.solved.length||0)<2);
        if(next){
          check.insertAdjacentHTML("beforebegin",`<a class="primary" href="${taskLink(next)}">${action("下一组实操","arrow")}</a>`);
          check.hidden=true;check.className="pk-repeat";check.innerHTML=action("再练这一组","reset");
          feedback.append(check);check.hidden=false;
        }
      }
    }
    seeRoom(room);
    feedback.focus({preventScroll:true});
  };
}
