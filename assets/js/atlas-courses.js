// 所有入口都指向原有课程地址。目录、实操和错题只使用考试区的两份成绩。
import { areas, pairs, totals, duePairs, pendingTasks } from "./exam-bank.js";
import { tasks, taskLink } from "./practical-data.js";
import { practiceTitle, records, skills } from "./practical.js";
import { esc, readMarks } from "./room.js";

const subject = [
  ["math","高等数学","gs","∫","函数、极限与连续","wave"],
  ["english","英语","yy","Aa","定语从句","relative"],
  ["computer_basics","计算机应用基础","jsj","dashboard","进制转换","unsigned"],
  ["c_language","C 语言","c","code","表达式与循环","offset"],
  ["network","计算机网络","wl","trail","子网划分","prefix"],
  ["database","数据库","db","db","分组与筛选","group"],
  ["web_design","网页设计与制作","wy","layers","CSS 盒模型","box"],
  ["office","办公技能","office","sheet","文档与表格","copy"]
].map(([id,name,dir,icon,detail,featured])=>({
  id,name,dir,icon,detail,featured,group:areas.find(t=>t.id===id).group,
  art:({gs:"math",yy:"english",jsj:"basic",c:"code",wl:"network",wy:"web"})[dir]||dir,
  url:["database","office"].includes(id)?"#/course/"+id:"../"+dir+"/index.html"
}));
const by=id=>subject.find(t=>t.id===id);
const groups=["公共课","专业综合课","技能考核"];
const svg=(i,w=18)=>window.ZSBShell.svg(i,w);
const pad=n=>String(n).padStart(2,"0");
const arr=()=>`<span class="v9-arr">${svg("chev",15)}</span>`;
const task=t=>tasks.includes(t);
const url=t=>task(t)?taskLink(t):"#/"+t.area+"/"+t.id;
const retry=r=>[0,1].includes(r?.retry);
const name=t=>task(t)?practiceTitle(t):t.title;
const artwork=a=>`<img width="112" height="112" alt="" src="../assets/visuals/atlas/${a.art}.svg">`;
const tile=a=>`<span class="v9-tile" data-subject="${a.id}" aria-hidden="true">${["Aa","∫"].includes(a.icon)?a.icon:svg(a.icon,21)}</span>`;
const title=(t,side="")=>`<div class="v9-title"><h2>${t}</h2>${side}</div>`;
const group=(text,rows,aside="")=>`<section>${title(text,aside)}<div class="v9-list">${rows.join("")}</div></section>`;
const pairTitle=id=>pairs.find(p=>p.id===id)?.title || "";
const row=(link,text,detail="",prefix="",extra="",attr="")=>`<a href="${link}" ${attr}>${prefix}<span class="v9-name"><strong>${esc(text)}</strong>${detail?`<small>${esc(detail)}</small>`:""}</span>${extra?`<span class="v9-tag">${esc(extra)}</span>`:""}${arr()}</a>`;
const heading=(label,sup="",side="")=>`<div class="a-heading"><div>${sup?`<small>${sup}</small>`:""}<h1>${label}</h1></div>${side}</div>`;
const link=(href,text)=>`<a href="${href}">${text} ${svg("chev",14)}</a>`;
const menu=(tabs,i,label)=>`<nav class="v9-menu" aria-label="${label}">${tabs.map(([href,text],j)=>`<a href="${href}"${i===j?' aria-current="page"':""}>${text}</a>`).join("")}</nav>`;
const status=r=>retry(r)?"待重练":r?.solved?.length===2?"已通过":r?.tries?"已答对 "+(r.solved?.length||0)+"/2":"未练";
const groupCode=g=>["public","major","skill"][groups.indexOf(g)];
const subjectRow=a=>row(a.url,a.name,"",tile(a),a.detail,`data-subject="${a.id}"`);
const directory=()=>`<div class="a-directory">${heading("课程","2027 届 · 计算机组 · 英语",`<a href="#/library" aria-label="互动讲义">${svg("book",22)}</a>`)}
  <div class="a-columns">${groups.map(g=>group(g,subject.filter(a=>a.group===g).map(subjectRow))).join("")}</div>
  <div class="a-tools">${link("../notes/index.html","课堂资料")}${link("../notes/map.html","学习地图")}${link("graph.html","考点关系图")}${link("../tower/index.html","指挥塔")}</div></div>`;
function taskRow(t,i,lab,skip=0) {
  const r=lab[t.id],n=tasks.filter(x=>x.area===t.area).indexOf(t)+1;
  return row(taskLink(t),practiceTitle(t),skills[t.id][0],skip?tile(by(t.area)):`<span class="a-num">${pad(n)}</span>`,retry(r)?"待重练":r?.solved?.length===2?"已通过":(r?.solved?.length||0)+" / 2",`data-subject="${t.area}"`);
}
function course(id,page,progress,lab,resume) {
  const a=by(id);
  const list=pairs.filter(t=>t.area===id), practice=tasks.filter(t=>t.area===id);
  const waiting=list.find(t=>retry(progress[t.id]));
  const pick=waiting||list.find(t=>!progress[t.id]?.solved?.length)||list.find(t=>progress[t.id].solved.length<2)||list[0];
  const labPick=practice.find(t=>retry(lab[t.id]))||practice.find(t=>lab[t.id]?.solved?.length===1)||practice.find(t=>!lab[t.id]?.tries)||practice[0];
  const panel=["read","drill"].includes(page)?page:practice.length?"lab":"read";
  const detail=panel==="lab"?"实操 "+pad(practice.indexOf(labPick)+1)+"　"+practiceTitle(labPick):
    panel==="read"?"讲义　"+pairTitle(a.featured):"专项　"+pick.title;
  const route="#/course/"+id;
  const selected=panel==="lab"?taskLink(labPick):panel==="read"?"#/lesson/"+a.featured:url(pick);
  const tabs=[[practice.length?route:a.url,practice.length?"实操":"章节"],[route+"/read","互动讲义"],[route+"/drill","专项练习"]];
  const stats=totals(list,progress);
  const data=panel==="lab"?group(id==="database"?"SQL 实操":"办公实操",practice.map((t,i)=>taskRow(t,i,lab)),`<small>${practice.length} 组 · ${practice.length*2} 题</small>`):
    panel==="read"?group("互动讲义",list.map((p,i)=>row("#/lesson/"+p.id,p.title,"",`<span class="a-num">${pad(i+1)}</span>`)),`<small>${list.length} 篇</small>`):
    group("按考点练习",list.map((p,i)=>row(url(p),p.title,"",`<span class="a-num">${pad(i+1)}</span>`,status(progress[p.id]))),`<small>答对 ${stats.passed} / ${list.length*2}</small>`);
  return `<article class="a-course" data-subject="${id}">
    <div class="a-course-lead"><header class="v9-course">${artwork(a)}<small>${a.group}</small><h1>${a.name}</h1><p>${esc(detail)}</p>
    <a class="v9-primary" href="${selected}">${panel==="lab"?(lab[labPick.id]?.tries?"继续":"开始")+"实操":panel==="read"?"阅读讲义":waiting?"重练错题":"开始练习"} ${svg("chev",17)}</a></header>
    <div class="a-aside">${title("相关内容")}
      <div class="v9-list">${id==="office"?row("../jsj/excel-notes.html","Excel 课堂笔记")+row("../jsj/ppt5.html","PowerPoint 讲义"):id==="database"?row("lab.html?lang=sql","自由编写 SQL","浏览器本地运行"):row(a.url,a.name+"课程")}
      ${row("#/book","错题重练","", "",stats.pending?stats.pending+" 个考点":"")}${row("#/library","全部互动讲义")}</div>${resume}</div>
    </div>
    <div class="a-pane">${menu(tabs,["lab","read","drill"].indexOf(panel),"课程内容")}${data}
    <p class="a-note">${esc(areas.find(t=>t.id===id).focus)}。每个考点含两道原创题，练习覆盖部分考点。${id==="database"?"SQL 实操用于练习查询逻辑，与具体考试软件有差异。":""}</p></div>
  </article>`;
}
function library(filter,progress) {
  const selected=groups.find(g=>groupCode(g)===filter);
  const list=subject.filter(a=>!selected||a.group===selected);
  const tabs=[["#/library","全部"],...groups.map((g,i)=>["#/library/"+groupCode(g),["公共课","专业课","技能"][i]])];
  const count=pairs.filter(p=>list.includes(by(p.area))).length;
  return `<div class="a-shelf">${heading("互动讲义","",`<span>共 ${count} 篇</span>`)}
    ${menu(tabs,selected?groups.indexOf(selected)+1:0,"讲义分类")}
    <div class="a-books">${["database","office","math","english","computer_basics","network","c_language","web_design"].map(by).filter(a=>list.includes(a)).map(a=>`<a data-subject="${a.id}" href="#/lesson/${a.featured}/library"><div>${artwork(a)}</div><b>${esc(pairTitle(a.featured))}</b><small>${a.name} ›</small></a>`).join("")}</div>
    ${title("全部考点",link("#/saved","我的收藏"))}
    <div class="a-shelves">${list.map(a=>{
      const ps=pairs.filter(p=>p.area===a.id);
      return `<details><summary>${tile(a)}<strong>${a.name}</strong><span>${ps.length} 篇</span>${svg("down",15)}</summary><div class="v9-list">${ps.map(p=>row("#/lesson/"+p.id+"/library",p.title,"","",retry(progress[p.id])?"待重练":"")).join("")}</div></details>`;
    }).join("")}</div></div>`;
}
function practice(filter,lab,resume,session) {
  const selected=["database","office"].includes(filter)?filter:"";
  const items=tasks.filter(t=>!selected||t.area===selected);
  return `<div class="a-practice">${heading("练习","",link("#sources","考纲依据"))}
    <header class="a-start"><div>${svg("trail",66)}</div>
    <h2>${session?"继续本轮诊断":"8 题诊断"}</h2><p>${session?"已完成 "+session.scores.length+" / 8 题":"每科一道，看看先练哪两项"}</p>
    <a href="${session?"#/resume":"#/mixed"}">${session?"继续诊断":"开始诊断"} ${svg("chev",15)}</a></header>
    ${!session?resume:""}
    ${title("专项实操",link("lab.html","代码实操台"))}
    <div class="a-switch">${["database","office"].map(by).map(a=>`<a href="#/course/${a.id}" data-subject="${a.id}"><b>${a.name}</b><span>${a.detail}</span>${artwork(a)}<i aria-hidden="true">↗</i></a>`).join("")}</div>
    <div class="a-grid"><div>${title("按考点练习",link("#/library","全部讲义"))}<div class="v9-list">${["database","office","network","math","english","computer_basics","c_language","web_design"].map(by).map(a=>row("#/course/"+a.id+"/drill",a.name,a.detail,tile(a))).join("")}</div>
    <div class="a-tools">${link("index.html#/practice","课程练习")}${link("#/book","错题本")}</div></div>
    <div>${title("全部实操",`<small>${items.length} 组</small>`)}
    ${menu([["#/practice","全部"],["#/practice/database","数据库"],["#/practice/office","办公技能"]],["","database","office"].indexOf(selected),"实操科目")}
    <div class="v9-list">${items.map((t,i)=>taskRow(t,i,lab,1)).join("")}</div></div></div>
    <p class="a-note">按 2026 年第 07 组安排练习，2027 年安排待核。本站为原创练习，覆盖部分考点。</p></div>`;
}
function book(view,progress,lab,resume) {
  const due=[...pendingTasks(lab),...duePairs(progress)];
  const passed=[...tasks,...pairs].filter(t=>{
    const r=(task(t)?lab:progress)[t.id];
    return r && !retry(r)&&r.solved?.length>0&&r.reviewed===true;
  });
  const other=view==="done";
  const list=other?passed:due;
  const next=list[0];
  const hint=t=>task(t)?skills[t.id][1]:t.rule;
  return `<div class="a-mistakes">${heading("错题本","",link("index.html#/mistakes","课程错题"))}
    ${menu([["#/book","待重练 "+due.length],["#/book/done","已重练 "+passed.length]],other?1:0,"重练状态")}
    <p class="a-note">${other?"仅列出新版中已答对指定变式的练习，历史成绩保留在学习记录里。":"答对指定的另一种问法，才会移出重练清单。"}</p>
    ${!next?`<div class="a-empty">${svg("book",45)}<h2>${other?"还没有重练记录":"没有待重练的题"}</h2>
      <p>${other?"通过变式后，可以回来复习。":"先做一次诊断，找到下一步要练的内容。"}</p>
      <a href="${other?"#/book":"#/mixed"}" class="v9-primary">${other?"查看待重练":"开始诊断"} ${svg("chev",17)}</a></div>`:
    `<article class="a-focus v9-box" data-subject="${next.area}"><small>${tile(by(next.area))}${by(next.area).name}　·　${task(next)?"实操":"专项"}</small>
      <h2>${esc(name(next))}</h2><p>${esc(hint(next))}</p>
      <div><a class="v9-primary" href="${url(next)}">${other?"再练一次":"开始重练"} ${svg("chev",16)}</a>
      <a href="#/lesson/${task(next)?next.topic+"/"+next.id:next.id}">查看讲义</a></div></article>
      ${list.length>1?group(other?"更多记录":"其他待重练",list.slice(1).map(t=>row(url(t),name(t),by(t.area).name+" · "+(task(t)?"实操":"专项"),tile(by(t.area))))):""}`}
    <div class="a-tools">${resume}${link("#/practice","练习中心")}${link("overview.html","学习记录")}</div></div>`;
}
function saved() {
  const entries=readMarks().map(m=>{
    const [kind,id]=m.split("/");
    const t=(kind==="task"?tasks:pairs).find(x=>x.id===id);
    return t?row("#/"+m+(kind==="lesson"?"/library":""),t.title,by(t.area).name+" · "+(kind==="task"?"实操":"互动讲义"),tile(by(t.area))):"";
  }).filter(Boolean);
  return `<div class="a-saved">${heading("我的收藏","本机保存")}${entries.length?`<div class="v9-list">${entries.join("")}</div>`:`<div class="a-empty">${svg("mark",45)}<h2>还没有收藏</h2><p>打开讲义或实操，点右上角的书签即可收藏。</p><a class="v9-primary" href="#/library">浏览互动讲义</a></div>`}
    <div class="a-tools">${link("overview.html","学习记录")}${link("#/library","讲义库")}</div></div>`;
}
const captions={catalog:"课程",book:"错题本",saved:"我的收藏",practice:"练习",library:"互动讲义",course:"课程",sources:"考纲依据",mixed:"8 题诊断",resume:"本轮诊断",report:"诊断结果"};
export function mountHub(work,view,topic,tab,progress,resume,session){
  const lab=records();
  if(view==="course" && by(topic))work.innerHTML=course(topic,tab,progress,lab,resume);
  else if(view==="catalog")work.innerHTML=directory();
  else if(view==="library")work.innerHTML=library(topic,progress);
  else if(view==="practice")work.innerHTML=practice(topic,lab,resume,session);
  else if(view==="book")work.innerHTML=book(topic,progress,lab,resume);
  else if(view==="saved")work.innerHTML=saved();
  else return false;
  return true;
}
export function describe(view,topic) {
  document.body.dataset.view=view;
  const text=captions[view]||"专项练习";
  const caption=document.querySelector(".v9-caption");
  if(caption)caption.textContent=text;
  const back=document.querySelector(".v9-head .v9-back");
  if(back)back.href=view==="course"?"#/catalog":view==="saved"?"overview.html":view==="sources"?"#/practice":"../index.html";
  document.title=((view==="course"?by(topic)?.name:captions[view])||document.querySelector("#work h2")?.textContent||text)+" · 辽宁专升本";
}
