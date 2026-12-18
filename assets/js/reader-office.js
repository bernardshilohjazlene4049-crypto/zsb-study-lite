import {icon,btn,tool,pressed,segments,line,tip,label,face,badge,tinyTable} from "./reader-widgets.js";
import {openSheet} from "./room.js";
import {calcOrder,cellName,orderDiagnostic,workshopState,students,hours} from "./workshop-office.js";
const fx=v=>`<code class="formula" translate="no">=<b class="sea">${v.left}</b><span>*</span><b class="lav">${v.right}</b></code>`;

function orderView(x){
 const a=calcOrder(x),dest=cellName(x.row,x.col),d=orderDiagnostic(x,a);
 const focusError=x.miss&&d&&dest==='D3'&&a.wrong.length>0;
 const v=focusError?a.wrong[0]:a.active;
 const content=a.g.map((row,r)=>`<tr><th scope="row">${r+1}</th>${row.map((amt,c)=>{
  const cut=r>0&&c>0, within=cut&&r<=x.row&&c<=x.col, active=cut&&x.row===r&&x.col===c;
  const colref=r===v.r&&c===v.p,rowref=r===v.q&&c===v.c;
  const wrong=within&&x.miss&&a.wrong.some(e=>e.r===r&&e.c===c);
  const kind=[focusError&&r===v.r&&c===v.c?'firstError':'',within?'inrange':'',active?'current':'',colref?'sourceA':'',rowref?'sourceB':'',wrong?'wrong':'',within&&r===1?'topBound':'',within&&r===x.row?'botBound':'',within&&c===1?'leftBound':'',within&&c===x.col?'rightBound':''].filter(Boolean).join(' ');
  const display= cut?(within?amt:''):(amt||'单价');
  const hint=wrong?`，应为 ${row[0]*a.g[0][c]}`:'';
  return `<td class="${kind}">${cut?btn(`dest:${r}:${c}`,`<span>${display}</span>${active?'<i aria-hidden="true" class="knob"></i>':''}`,'dataCell '+(String(display).length>5?'bigNum':''),`填充到 ${cellName(r,c)}${within?'，金额 '+display:'，尚未填充'}${hint}`,pressed(active)):display}</td>`;
 }).join('')}</tr>`).join('');
 const table=face('orderCard',`<div class="fxRow ${focusError?'badFx':''}"><strong>${cellName(v.r,v.c)}</strong><i>fx</i>${fx(v)}${btn('undoFill',icon('undo',19),'tool','撤销上一次填充',x.canUndo?'':'disabled')}</div>
   <table class="orderSheet" aria-label="数量在第 1 行，单价在 A 列，点选填充终点"><thead><tr><th aria-label="行号"></th>${['A','B','C','D'].map((s,i)=>`<th class="${i===x.col?'sel':''}" scope="col">${s}</th>`).join('')}</tr></thead><tbody>${content}</tbody></table>
   <div class="rangeHelp"><span>${dest==='B2'?'B2 → D3':'B2:'+dest}</span>${focusError?`<span class="bad">首个错格 ${cellName(v.r,v.c)}</span>`:dest==='D3'?'<span class="act">拖动绿点或点选终点</span>':btn('dest:2:3','预览填充'+icon('arrow',15),'link')}</div>`);
 const tog=(k,name,id,recolor)=>btn('toggle:'+k,`<span>${icon(x[k]?'lock':'unlock',17)}${name}</span> <code>${id}</code>`,'lockBtn '+recolor+' '+(x[k]?'isLocked':''),'',pressed(x[k])+` aria-description="${x[k]?'解锁':'锁定'}${name}"`);
 const controls=face('locks',line('锁定引用',btn('reset',icon('reset',18),'tool','重置公式'))+
 `<div class="lockKeys">${tog('colLock','A 列',x.colLock?'$A2':'A2','ocean')}${tog('rowLock','第 1 行',x.rowLock?'B$1':'B1','grape')}</div>`+
 (x.miss&&d?tip(`<b>${d[0]}</b>。${d[1]}`,'alert','notice'): `<div class="liveEq"><span>${dest} 金额</span><strong><b class="sea">${v.lf}</b> × <b class="lav">${v.rt}</b> <i>=</i> <b>${v.num}</b></strong></div>`));
 return table+controls;
}

function copyView8(x){
 const {dx,dy,left,right,newLeft,newRight}=x,base=x.dest?"C4":"E5";
 const expr=(l,r)=>`<code>=<b class="sea">${l}</b> * <b class="lav">${r}</b></code>`;
 const scene=face('copyBox',line('复制路径',tool('reset','reset','还原复制路径',18))+
 `<div class="transforms">
 <div><strong>D3</strong>${expr(left,right)}</div>
 <div class="movePath"><span>↓</span>向${dx>0?'右':'左'} 1 列　向下 ${dy} 行</div>
 <div><strong>${base}</strong>${expr(newLeft,newRight)}</div>
 </div>`+segments('dest',['复制到 E5','复制到 C4'],x.dest,'粘贴位置'));
 const choose=face('copyLocks',line('哪些位置要固定？')+
 btn('toggle:col',`<i class="sea">B</i><span>锁定单价列</span><i class="switcher"></i>`,'optionSwitch','锁定单价列',`role="switch" aria-checked="${!!x.col}"`)+
 btn('toggle:row',`<i class="lav">2</i><span>锁定系数行</span><i class="switcher"></i>`,'optionSwitch','锁定系数行',`role="switch" aria-checked="${!!x.row}"`)+
 (tip('复制后，比较两种颜色的引用。','swap')));
 return scene+choose;
}
function pivotView(x){
 const {rows,data}=x;
 const measure=['求和','计数','平均值'][x.calc];
 const table=face('pivotTable',line(`工时${measure} <small>${x.calc===1?"笔":"小时"}</small>`,btn('refreshPivot',icon('rotate',16)+(x.refresh?'已刷新':'刷新数据'),'link','刷新数据'))+
 `<div class="pivotRows">${data.map(([dep,arr,v])=>`<div title="${dep} · ${arr.join('、')} 小时"><strong>${dep}</strong><div class="pivotBar"><span style="width:${v/[16,2,10][x.calc]*100}%"></span></div><b>${v}</b></div>`).join('')}</div>`+
 `<div class="deltaLine"><span>${icon('grid',17)} ${rows.length} / 6 条记录</span>${label('pivotSource','看明细')}</div>`);
 const controls=face('pivotKeys',line('字段设置')+`<div class="shelves"><span>行<b>部门</b></span><span>值<b>工时</b></span></div>`+segments('calc',['求和','计数','平均值'],x.calc,'工时汇总方式')+
 (tip(x.refresh?`已更新到 6 条记录，按部门${measure}。`:'运营组新增 10 小时，刷新后纳入计算。',x.refresh?'good':'info')));
 return table+controls;
}

function mergeView(x){
 const names=students.map(s=>s[0]),n=x.record;
 const labels=["上方","下方"];
 const pass=face('passCard',line('合并预览',badge('第 '+(n+1)+' 条'))+
 `<div class="libraryPass"><span>${x.variant?"校园考试中心":"校园图书馆"}</span><b>${x.variant?"座位卡":"借阅证"}</b><i class="passEmblem">${icon('book',29)}</i>
 <div class="passName">${x.records[n][0]}</div><div class="passId">${x.variant?"姓名":"学号"}　${x.records[n][1]}</div><em aria-hidden="true"></em></div>`+
 segments('record',names,x.record,'预览记录'));
 const fields=face('docControls',line('匹配合并域',label('mergeSource','数据源'))+
 ['first','second'].map((k,i)=>`<div class="docOpt"><span>${labels[i]}</span>${segments(k,['姓名','学号'],x[k],labels[i])}</div>`).join('')+(tip('切换学生，逐一核对姓名和学号。','swap')));
 return pass+fields;
}
function slideView(x){
 const on=x.step,hasTitle=(on>=1&&!x.sequence)||(on>=2),hasPhoto=(on>=1&&x.sequence)||(on>=2);
 const preview=face('deckView',line('放映预览',btn('playSlide',icon('play',15)+(x.playing?'下一步':'重新播放'),'link'))+
 `<div class="deckSlide">${hasPhoto?'<span class="mountainIllustration"><i></i><b></b><em></em></span>':''}${hasTitle?'<div class="deckTitle"><small>地理研学　/　01</small><strong>山海之间</strong><span>辽东半岛考察纪行</span></div>':''}</div>`+
 segments('step',['初始','第 1 步','第 2 步'],on,'预览动画步骤'));
 const steps=face('effectPanel',line('动画顺序',label('toggle:sequence','交换顺序','swap'))+
 `<div class="sequence">${(x.sequence?['图片','标题']:['标题','图片']).map((n,i)=>`<span><i>${i+1}</i>${n}淡入</span>`).join(icon('arrow',16))}</div>`+
 segments('auto',['单击时','上一动画之后'],x.auto,'第二项开始方式')+
 (tip(x.auto?'单击一次，两个对象先后出现。':'单击两次才能看见两个对象。','play')));
 return preview+steps;
}


// 手柄在单元格内拖动才接管手势，其他区域仍可滚动。点单元格与拖动走同一条更新路径。
function bindFillDrag(host,apply){
  let drag;
  host.onpointerdown=e=>{
    const knob=e.target.closest(".knob");
    if(!knob||!e.isPrimary||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,cells:[...host.querySelectorAll(".dataCell")]};
    knob.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  host.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
    drag.moved=true;
    drag.target=drag.cells.find(b=>{
      const r=b.getBoundingClientRect();
      return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
    });
    for(const b of drag.cells)b.classList.toggle("hoverDrop",b===drag.target);
  };
  host.onpointercancel=()=>{
    drag=null;
    host.querySelector(".hoverDrop")?.classList.remove("hoverDrop");
  };
  host.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    host.onpointermove(e);
    const {target,moved}=drag;
    host.onpointercancel();
    if(!moved)return;
    const suppress=click=>{
      if(click.target.closest(".knob")){click.preventDefault();click.stopPropagation();}
    };
    host.addEventListener("click",suppress,{once:true,capture:true});
    requestAnimationFrame(()=>{
      host.removeEventListener("click",suppress,true);
      if(target?.isConnected)apply(target);
    });
  };
}

export function bindWorkshopOffice(room,id,v,spec,ctx){
  const host=room.querySelector(".reader-ui");
  const render={matrix:v?copyView8:orderView,hours:pivotView,cards:mergeView,sequence:slideView}[id];
  const names={matrix:v?["col","row","dest"]:["colLock","rowLock"],hours:["calc","refresh"],cards:["first","second","record"],sequence:["sequence","auto"]}[id];
  let history=[],miss=false,step=2,timer=null,playing=false;
  function draw(){
    const x=workshopState(id,v,ctx.state.values);
    host.innerHTML=render({...x,step,playing,miss,canUndo:!!history.length,variant:v});
    const live=room.querySelector(".pk-content .reader-status");
    live.textContent=host.querySelector(".liveEq,.tip,.pivotRows,.libraryPass")?.textContent.trim()||"";
  }
  function cancel(){clearTimeout(timer);playing=false;}
  function reset(){cancel();history=[];miss=false;step=2;}
  ctx.signal.addEventListener("abort",cancel,{once:true});
  function play(){
    if(playing){cancel();step=2;draw();return;}
    step=0;draw();
    timer=setTimeout(()=>{
      step=1;playing=!ctx.state.values[1];draw();
      if(!playing)timer=setTimeout(()=>{step=2;draw();},950);
    },400);
  }
  function handle(b){
    if(ctx.locked||!b.dataset.act)return;
    const [op,key,n]=b.dataset.act.split(":");
    const values=ctx.state.values;
    const i=names.indexOf(key);
    if(op==="pivotSource"){
      openSheet(room,"工时明细",`<div class="reader-ui">${tinyTable(["部门","工时"],hours.map((r,i)=>[r[0]+(i===5?" · 新增":""),r[1]]),"来源表")}${tip("第 6 条记录需要刷新后才会进入透视表。")}</div>`);
      return;
    }
    if(op==="mergeSource"){
      openSheet(room,"合并数据源",`<div class="reader-ui">${tinyTable(["姓名","学号"],students,"学生名册")}</div>`);
      return;
    }
    if(op==="playSlide"){clearTimeout(timer);play();return;}
    const focus=b.matches(":focus-visible");
    cancel();
    if(op==="reset"){ctx.state.values=spec.init.slice();reset();}
    else if(op==="dest"){
      if(values[2]===key-1&&values[3]===n-1)return;
      history.push(values.slice(2));
      if(history.length>32)history.shift();
      values.splice(2,2,key-1,n-1);
    }
    else if(op==="undoFill"&&history.length)values.splice(2,2,...history.pop());
    else if(op==="refreshPivot")values[1]=1;
    else if(op==="set"&&key==="step")step=Number(n);
    else if(op==="set"&&i>=0)values[i]=Number(n);
    else if(op==="toggle"&&i>=0)values[i]=1-values[i];
    else return;
    miss=false;
    ctx.draw();ctx.store();
    if(focus){
      const replacement=[...host.querySelectorAll("[data-act]")].find(el=>el.dataset.act===b.dataset.act&&!el.disabled);
      (replacement||host.querySelector(".current button"))?.focus({preventScroll:true});
    }
  }
  if(id==="matrix"&&!v)bindFillDrag(host,handle);
  return {draw,handle,reset,cancel,showMistake(){miss=true;draw();}};
}
