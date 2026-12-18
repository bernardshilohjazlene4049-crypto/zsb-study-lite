import {cardTitle,icon,esc} from "./room.js";
import {sumFormula} from "./practical-office.js";

// 输入空白或完整的题内公式时，快捷按钮才接管。区间内已有的 $ 要保留。
const template=/^=(SUMIF|COUNTIF)\((\$?A\$?2:\$?A\$?5),"(|交通|餐饮|购物)"(?:,(\$?B\$?2:\$?B\$?5))?\)$/;
function expenseParts(text){
  const normalized=text.normalize("NFKC").replace(/[“”]/g,'"').replace(/"[^"]*"|\s+/g,x=>x.startsWith('"')?x:"").toUpperCase();
  if(normalized==="="||!normalized)return {fn:"",range:"A2:A5",category:"",amount:"B2:B5"};
  const match=normalized.match(template);
  if(!match||(match[1]==="SUMIF")!==!!match[4])return null;
  return {fn:match[1],range:match[2],category:match[3],amount:match[4]||"B2:B5"};
}
export function expenseEdit(text,key,value){
  const state=expenseParts(text);
  if(!state||!(key==="fn"?["SUMIF","COUNTIF"]:key==="category"?["交通","餐饮","购物"]:[]).includes(value))return null;
  state[key]=value;
  const name=state.fn||"SUMIF";
  return `=${name}(${state.range},"${state.category}"${name==="SUMIF"?","+state.amount:""})`;
}
export function expenseControls(){
  const group=(k,arr,label)=>`<div class="lab-choices" role="group" aria-label="${label}">${arr.map(val=>
    `<button type="button" data-expense="${k}" data-part="${val}" aria-pressed="false">${val}</button>`).join("")}</div>`;
  return `<section class="room-card expense-controls">
    ${cardTitle("函数与条件",'<small>本周开销</small>',"table")}
    ${group("fn",["SUMIF","COUNTIF"],"函数")}
    <div class="expense-kind"><b>筛选类别</b>${group("category",["交通","餐饮","购物"],"类别")}</div>
    <p class="expense-note" role="status"></p>
    </section>`;
}
export function refreshExpense(room,text){
  const model=expenseParts(text);
  for(const btn of room.querySelectorAll("[data-expense]")){
    btn.disabled=!model;
    btn.setAttribute("aria-pressed",String(model?.[btn.dataset.expense]===btn.dataset.part));
  }
  const note=room.querySelector(".expense-note");
  note.textContent=!model?"正在手写公式。补全或清空后可用快捷选择。":
    !model.category?"选函数和类别，或手写 B6 的公式。":
    model.fn==="COUNTIF"?"按 A 列数符合条件的记录，共 "+sumFormula(text)+" 笔。":"按 A 列筛选，累加 B 列金额，共 "+sumFormula(text)+" 元。";
  const grid=room.querySelector(".pk-preview table");
  for(const row of grid.tBodies[0].rows){
    const name=row.cells[1].textContent;
    row.classList.toggle("is-match",!!model?.category&&name===model.category);
  }
  if(model?.category){
    const last=grid.tBodies[0].rows[5];
    last.cells[1].textContent=model.category+(model.fn==="SUMIF"?"合计":"笔数");
    last.cells[2].querySelector("b").textContent+=model.fn==="SUMIF"?" 元":" 笔";
  }
}

export function fieldSettings(id,fields){
  // 同一组字段兼顾分段点选和原生下拉。两种方式都走原有 change 与草稿逻辑。
  return fields.map(([label,...choices],i)=>{
    const name="field-"+i;
    const attr=["logo","motion"].includes(id)&&i===0;
    const options=choices.map((item,n)=>`<option value="${n}">${esc(item)}</option>`).join("");
    const buttons=choices.map((item,n)=>`<button type="button" data-choice="${i}" data-option="${n}" ${attr?'data-pick="'+n+'"':""} aria-pressed="false">${esc(item)}</button>`).join("");
    return `<div class="field-row">
      <label class="field-label" for="${name}"><span>${esc(label)}</span>${icon("down",12)}
        <select id="${name}" data-field="${i}" aria-label="${esc(label)}">${options}</select></label>
      <div class="lab-choices" role="group" aria-label="${esc(label)}">${buttons}</div>
      </div>`;
  }).join("");
}

// 报告中的预览只画内容结构，方向、章节按本题当前设置计算。
function paper(i,wide){
  const [w,h]=wide?[130,88]:[88,124];
  const rect=(x,y,width,height,color)=>`<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${color}" rx=".7"/>`;
  let marks=rect(10,12,32,4,"#25477f");
  if(!i){
    marks+=rect(10,21,49,6,"#142742")+rect(10,32,26,2.5,"#98b0dc")+
      `<path d="M0 ${h-20}Q19 ${h-66} ${w} ${h-52}V${h}H0Z" fill="#a5d5ff"/>
      <path d="M0 ${h-22}Q25 ${h-53} ${w} ${h-35}V${h}H0Z" fill="#4b7bd9"/>
      <path d="M0 ${h-13}Q32 ${h-5} ${w} ${h-40}V${h}H0Z" fill="#244f9c"/>`;
  }else if(i===1){
    marks+=rect(9,24,w-18,9,"#437ddc");
    for(let j=0;j<5;j++){
      if(j%2===0)marks+=rect(9,34+8*j,w-18,8,"#e7f0ff");
      for(let k=0;k<4;k++)marks+=rect(12+(w-18)/4*k,37+8*j,(w-18)/4-6,1.8,"#829abd");
    }
    for(let j=1;j<=3;j++)marks+=rect(8+(w-18)*j/4,24,1,50,"#aac5ee");
  }else{
    for(let j=0;j<(wide?2:3);j++)for(let k=0;k<4;k++)marks+=rect(9,23+30*j+6*k,(w-18)*(k===3?.55:1),2.6,"#b2bfda");
  }
  return `<svg aria-hidden="true" viewBox="0 0 ${w} ${h}">${marks}</svg>`;
}
export function paperPreview(data,state,clickable=true){
  const labels=data.pages.filter(p=>p.landscape).map(p=>p.label);
  const pages=data.pages.map(({label,landscape},i)=>{
    const on=state.values[2]===i;
    const content=`<span class="page-paper${landscape?" wide":""}${on?" selected":""}">${paper(i,landscape)}<span>${label}</span></span>
      <small>${i+1} · ${label}</small>`;
    const tag=clickable?"button":"div";
    const attrs=clickable?` type="button" data-paper="${i}" aria-pressed="${on}" aria-label="第 ${i+1} 页，${label}，${landscape?"横向":"纵向"}"`:"";
    const sep=i<2?`<span class="doc-split${state.values[i]?" split-on":""}" aria-label="${state.values[i]?"分节符":"分页符"}"><b>${state.values[i]?"¶":"·"}</b></span>`:"";
    return `<${tag} class="page-item"${attrs}>${content}</${tag}>${sep}`;
  }).join("");
  return `<div class="page-strip">${pages}</div><div class="paper-status">${icon("note",16)} 共 ${1+state.values[0]+state.values[1]} 节　${labels.length?labels.join("、")+"横向":"全部纵向"}</div>`;
}
