import {esc,icon,cardTitle,actionButton,dataTable} from "./room.js";
import {sqlSpec} from "./practical-sql.js";

// 关系来自本题数据。左连接保留未匹配的左行；COUNT(lid) 只数非空字段。
export function joinRows(students,loans){
  return students.map(([sid])=>{
    const hits=loans.filter(row=>row[1]===sid);
    return {sid,lids:hits.map(row=>row[0]).filter(n=>n!=null),rows:Math.max(1,hits.length)};
  });
}

// 预览仅覆盖这些明确的查询形式。自写 SQL 原样交给隔离的教学引擎判分。
export function queryChoices(id,v,spec){
  const item=(label,text)=>({label,text});
  const select="FROM Student s\nLEFT JOIN Loan l ON s.sid = l.sid\n";
  switch(id){
    case "join":return v?
      ["= NULL","IS NULL","IS NOT NULL"].map(test=>item(test,"SELECT s.sid\n"+select+"WHERE l.lid "+test)):
      ["*","l.lid","s.sid"].map(arg=>item("COUNT("+arg+")","SELECT s.sid, COUNT("+arg+")\n"+select+"GROUP BY s.sid"));
    case "group":return groupOptions(v).map(({before,strict,threshold})=>{
      const part=before?"WHERE":"HAVING",op=strict?">":">=";
      const sql=before?"WHERE score "+op+" "+threshold+"\nGROUP BY cls":"GROUP BY cls\nHAVING AVG(score) "+op+" "+threshold;
      return item(part+(strict?" > ":" ≥ ")+threshold,spec.start+sql);
    });
    case "absent":return [
      item("NOT IN",spec.start+"s.id NOT IN (\n  SELECT id FROM Work )"),
      item("NOT EXISTS",spec.start+"NOT EXISTS (\n  SELECT 1 FROM Work w\n  WHERE w.id = s.id )"),
      item("EXISTS",spec.start+"EXISTS (\n  SELECT 1 FROM Work w\n  WHERE w.id = s.id )")
    ];
    case "above":return [">","<",v?"<=":">="].map((op,i)=>item(["高于","低于",v?"不高于":"不低于"][i],
      "SELECT sid, score\nFROM Exam\nWHERE score "+op+" (\n  SELECT AVG(score) FROM Exam\n)"));
    case "update":return v?["stock < 5","stock <= 5","不筛选"].map((s,i)=>item(s,spec.start+"stock + 3"+(i===2?"":"\nWHERE "+s))):
      ["id = 7","stock = 7","不筛选"].map((s,i)=>item(s,spec.start+"12"+(i===2?"":"\nWHERE "+s)));
    case "create":return [0,1,-1].map(k=>item(k===-1?"不设主键":spec.fields[k]+" 主键",spec.start+
      spec.fields.map((f,i)=>f+" INT"+(k===i?" PRIMARY KEY":"")).join(",\n  ")+"\n)"));
    case "view":return [">=","<",v?"<=":">"].map(op=>item(op+" 60",spec.start+"SELECT sid, score\nFROM Exam\nWHERE score "+op+" 60"));
    default:return [];
  }
}
const normalized=text=>text.trim().replace(/;$/,"").replace(/\s+/g," ").replace(/\s*([.=*><+(),])\s*/g,"$1").toUpperCase();
export function matchChoice(options,spec,text){
  const k=normalized(text);
  if(!k||k===normalized(spec.start)||(spec.blank&&k===normalized(spec.blank)))return -1;
  const index=options.findIndex(option=>normalized(option.text)===k);
  return index<0?-2:index;
}
export function chooseQuery(id,v,spec,text,index){
  const options=queryChoices(id,v,spec);
  return matchChoice(options,spec,text)===-2?null:options[index]?.text??null;
}

const person='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" width="19" height="19"><circle cx="12" cy="7" r="4.8"/><path d="M3 20q.5-7 9-7t9 7q.2 2-2 2H5q-2 0-2-2Z"/></svg>';
export function connection(rows,index,choice,v){
  const loans=rows.flatMap(({lids},i)=>(lids.length?lids:[null]).map(lid=>({lid,i})));
  const pins=rows.map(({sid},i)=>`<button type="button" data-person="${i}" aria-pressed="${i===index}">${person}学号 ${sid}</button>`).join("");
  const ends=loans.map(({lid,i})=>`<span class="${i===index?"on":""} ${lid==null?"null":""}">${lid==null?"NULL":icon("book",15)+"借阅 "+lid}</span>`).join("");
  const pipe=loans.map(({lid,i},j)=>{
    const a=(i+.5)*148/rows.length,b=(j+.5)*148/loans.length;
    const path=`M0 ${a} C54 ${a} 66 ${b} 120 ${b}`;
    return `<g class="${i===index?"on":""}"><path d="${path}" stroke-width="7" opacity=".12"/><path d="${path}" ${lid==null?'stroke-dasharray="5 4"':""}/>
      <circle cx="1" cy="${a}" r="3.1"/><circle cx="119" cy="${b}" r="3.1"/></g>`;
  }).join("");
  const {sid,lids,rows:n}=rows[index],has=lids.length>0;
  const count=choice===1?lids.length:n;
  const selected=choice===1?!has:choice===2?has:false;
  const info=v?(choice<0?"点下方条件，观察这行是否保留。":choice===0?"和 NULL 用等号比较，结果不为真。":has?"借阅号有值。":"借阅号为空。"):
    choice<0?"选一个计数对象，比较空行的影响。":has?"匹配到 "+lids.length+" 条借阅记录。":choice===1?"借阅号为空，不参与计数。":choice===0?"左连接保留的空行也被计数。":"学生学号不为空，仍会计入。";
  return `<div class="join-net">
    <div class="join-caps"><b>学生 · sid</b>${icon("arrow",15)}<b>借阅号 · lid</b></div>
    <div class="join-pipes"><div>${pins}</div><svg viewBox="0 0 120 148" preserveAspectRatio="none" aria-hidden="true">${pipe}</svg><div>${ends}</div></div>
    <div class="join-impact" role="status" ${choice>=0&&!v?`data-link-count="${count}"`:""}><div><strong>学号 ${sid} 的${v?"筛选":"计数"}预览</strong><p>${info}</p></div>
      <b>${choice<0?"—":v?(selected?"保留":"排除"):count+"<small> 次</small>"}</b></div>
    </div>`;
}

// 预览与提交分开。图和结果列表从同一份筛选结果生成，允许切到恰好等于边界的数据。
function gradePlot(rows,choice,v){
  const mean=rows.reduce((sum,r)=>sum+r[2],0)/rows.length;
  const result=rows.filter(([,cls,n])=>choice===0?n>mean:choice===1?n<mean:choice===2&&(v?n<=mean:n>=mean))
    .map(([sid,,n])=>[sid,n]);
  const selected=result.map(([sid])=>sid);
  const bars=rows.map(([sid,cls,value])=>`<div><div style="height:${value}%" class="${selected.includes(sid)?"hit":""}"><b>${value}</b></div><small>${sid} 号</small></div>`).join("");
  const equal=rows.filter(r=>r[2]===mean).map(r=>r[0]);
  const info=choice<0?"选比较符，观察均线上下的同学。":!selected.length?"没有符合条件的同学。":"符合条件　"+selected.join("、")+" 号";
  const hint=equal.length?`<div class="edge-info">${equal.join("、")} 号正好 ${mean} 分${choice<0?"。":choice===2?"，等号使这行入选。":"，严格比较时不入选。"}</div>`:"";
  return {result,html:`<div class="score-head">全表平均分 <b>${mean} 分</b></div><div class="query-bars${rows.length>4?" compact":""}">${bars}<span style="bottom:${mean}%">${mean}</span></div>
    <div class="preview-info" role="status">${info}${hint}</div>`};
}
export function groupOptions(v){
  return [[true,false],[false,false],[!!v,true],[!v,true]].map(([before,strict])=>({before,strict,threshold:v?60:80}));
}
export function groupRows(rows,choice,v){
  const {before,strict,threshold}=groupOptions(v)[choice]||{before:false};
  const include=n=>choice<0||(strict?n>threshold:n>=threshold);
  return [...new Set(rows.map(r=>r[1]))].map(cls=>{
    const marks=rows.filter(r=>r[1]===cls).map(r=>r[2]);
    const considered=marks.filter(n=>!before||include(n));
    const avg=considered.length?considered.reduce((s,n)=>s+n,0)/considered.length:null;
    return {cls,marks,considered,avg,kept:avg!==null&&(before||include(avg))};
  });
}
function grouped(rows,choice,v){
  const before=groupOptions(v)[choice]?.before;
  const result=[];
  const detail=groupRows(rows,choice,v).map(({cls,marks:scores,considered,avg,kept})=>{
    const keep=x=>considered.includes(x),remove=!kept;
    if(!remove)result.push([cls,avg]);
    return `<div class="${remove?"omit":""}"><b>${cls}</b><span>${scores.map(s=>keep(s)?"<b>"+s+"</b>":"<del>"+s+"</del>").join("")}</span><b>${avg===null?"<small>无记录</small>":avg+(remove?"<small> 排除</small>":"")}</b></div>`;
  }).join("");
  const info=choice<0?"先比较各班的原始均分。":before?"先筛成绩，再按班级求均分。":"先求各班均分，再筛选班级。";
  return {result,html:`<div class="query-class"><div><span>班级</span><span>参与计算的成绩</span><span>均分</span></div>${detail}</div>
    <div class="preview-info" role="status">${info}</div>`};
}
export function scorePreview(id,v,rows,choice){
  if(id==="above")return gradePlot(rows,choice,v);
  if(id==="group")return grouped(rows,choice,v);
  const result=[];
  const values=rows.map(([sid,cls,n])=>{
    const match=choice===0?n>=60:choice===1?n<60:choice===2&&(v?n<=60:n>60);
    if(match)result.push([sid,n]);
    return [sid,n,choice<0?"待选择":match?"是":"否"];
  });
  const html=dataTable({columns:["学号","分数","进入视图"],rows:values},(value,i,j)=>
    rows[i][2]===60?'<b class="room-strong">'+esc(value)+'</b>':esc(value),undefined,"视图筛选");
  return {result,html};
}
function stockPreview(spec,choice,v){
  const rows=spec.tables[0].rows;
  let changed=0;
  const data=rows.map(([id,n])=>{
    const hit=choice===2||choice===0&&(v?n<5:id===7)||choice===1&&(v?n<=5:n===7);
    if(hit)changed++;
    return [id,n,hit?(v?"+3":"设为 12"):"—",hit?(v?n+3:12):n];
  });
  return dataTable({columns:["书号","原库存","变化","更新后"],rows:data},(x,i)=>data[i][2]==="—"?esc(x):'<b class="room-strong">'+esc(x)+'</b>',undefined,"更新预览")+
    `<div class="preview-info" role="status">${choice<0?"先选择操作条件。":"预计修改 "+changed+" / "+rows.length+" 行"}</div>`;
}
function definition(spec,choice){
  return dataTable({columns:["字段","类型","主键"],rows:spec.fields.map((name,i)=>[name,"INT",choice<0?"待选择":choice===i?"是":"—"])},undefined,undefined,"表结构预览");
}
function gradeChart(rows,choice,v){
  if(choice===-1&&!v)choice=1;
  if(choice<0||rows.length>6)return grouped(rows,choice,v).html;
  const {before,strict,threshold:t}=groupOptions(v)[choice];
  const groups=groupRows(rows,choice,v);
  const kept=groups.filter(r=>r.kept).length;
  return `<div class="chart" style="--ref:${t}%" role="group" aria-label="均分与筛选结果">
    <div class="scale"><i>${t}</i><i>${t/2}</i><i>0</i></div>
    <div class="plot"><span class="axis"></span><span class="threshold"></span>
    ${groups.map(({cls,avg,kept})=>`<button type="button" class="colButton" data-view-all title="${cls} 班，均分 ${avg??"无记录"}，${kept?"保留":"排除"}，查看原始成绩">
      <span class="pillar ${kept?"":"discard"}" style="height:${avg??0}%"><b>${avg??"—"}</b></span><span class="xlabel">${cls} 班</span></button>`).join("")}
    </div></div>
    <div class="chartKey"><span><i></i>保留 ${kept} 班</span><span><i></i>排除 ${groups.length-kept} 班</span><span class="op">${before?"成绩":"均分"} ${strict?"&gt;":"≥"} ${t}</span></div>`;
}
function submissionPreview(tables,choice){
  const ids=tables[1].rows.map(r=>r[0]);
  const rows=tables[0].rows.map(([id])=>{
    const has=ids.includes(id);
    const unknown=choice===0&&!has&&ids.includes(null);
    const keep=choice===2?has:!has&&!unknown;
    return [id,has?"已提交":"无匹配",choice<0?"待运行":unknown?"未知 · 排除":keep?"保留":"排除"];
  });
  return `<div class="recordBand">Work.id ${ids.map(id=>`<code>${esc(id)}</code>`).join("")}</div>`+
    dataTable({columns:["Stu.id","匹配记录","筛选结果"],rows});
}
function groupKeys(){
  const pair=(key,labels)=>`<div class="seg ${key==="before"?"codepick":"compare"}" role="group" aria-label="${key==="before"?"筛选时机":"比较条件"}">${labels.map((label,i)=>`<button type="button" data-part="${key}" data-value="${i}" aria-pressed="false">${label}</button>`).join("")}</div>`;
  return `<div class="reader-ui"><div class="sqlKeys">${pair("before",["HAVING","WHERE"])}${pair("strict",["≥","&gt;"])}</div></div><small class="query-tip"></small>`;
}

const titles={absent:"作业提交记录",join:"左连接",above:"成绩分布",group:"班级均分",update:"库存预览",create:"表结构",view:"视图筛选"};
export function previewShell(id,v,spec){
  const sample=spec.tables.length?(id==="group"?`<button type="button" data-view-all>${icon("table",16)}<span>原始数据</span></button>`:actionButton("data-view-all","查看原始样表","expand")):"";
  const toggle=id==="join"?'<button type="button" data-next-person>换个学号 '+icon("rotate",16)+'</button>':
    (["group","above","view"].includes(id)||v&&id==="update")?'<button type="button" data-edge aria-pressed="false">试试临界值</button>':"";
  return `<section class="room-card query-preview" aria-label="条件图解">
    ${cardTitle(titles[id],'<span class="room-tools">'+toggle+sample+'</span>',id==="join"?"link":id==="group"?"":"table")}
    <div class="query-scene${["group","absent"].includes(id)?" reader-ui":""}"></div>
    </section>`;
}
export function choiceBar(id,v,spec){
  if(id==="group")return groupKeys();
  return `<div class="query-options lab-choices" role="group" aria-label="选择条件并写入示例语句">${queryChoices(id,v,spec).map((q,i)=>`<button type="button" data-query="${i}" aria-pressed="false">${esc(q.label)}</button>`).join("")}</div>
    <small class="query-tip">点选条件写入示例，也可以直接编辑。</small>`;
}
export function bindPreview(room,id,v,spec,ctx){
  const get=s=>room.querySelector(s),wrapper=get(".query-scene");
  const options=queryChoices(id,v,spec);
  const rows=spec.tables[0]?.rows;
  const students=id==="join"?joinRows(rows,spec.tables[1].rows):[];
  let student=students.length-1,edge=false;
  const sample=()=>edge?sqlSpec(id,v,true):spec;
  function draw(){
    const choice=matchChoice(options,spec,ctx.state.text);
    const linked=choice!==-2;
    if(id==="group"){
      const current=groupOptions(v)[choice];
      for(const b of room.querySelectorAll("[data-part]")){
        b.disabled=!linked;
        b.setAttribute("aria-pressed",String(Number(b.dataset.value)===Number(current?.[b.dataset.part])));
      }
    }
    if(id==="absent")wrapper.innerHTML=submissionPreview(spec.tables,choice);
    for(const b of room.querySelectorAll("[data-query]")){
      b.setAttribute("aria-pressed",String(choice===Number(b.dataset.query)));
      b.disabled=!linked;
    }
    get(".query-tip").textContent=!linked?"手写模式 · 图中是原始样例。运行后按你的语句检查。":choice===-1?(id==="group"?"选择筛选时机和比较符，也可以手动输入。":"点选条件写入示例，也可以直接编辑。"):
      edge?"临界示例仅供比较，运行仍会核对两组数据。":"已写入编辑器，运行后检查。";
    const focus=wrapper.querySelector("[data-person]:focus")?.dataset.person;
    if(id==="join")wrapper.innerHTML=connection(students,student,choice,v);
    const toggle=get("[data-edge]");
    if(toggle){
      toggle.textContent=edge?"回到样表":"试试临界值";
      toggle.setAttribute("aria-pressed",String(edge));
      const zoom=get(".query-preview [data-view-all]");
      const label=edge?"查看临界值样表":"查看原始样表";
      zoom.removeAttribute("aria-label");
      zoom.title=label;
      const text=zoom.querySelector("span");
      if(text)text.textContent=id==="group"?(edge?"临界数据":"原始数据"):label;
      else zoom.setAttribute("aria-label", label);
    }
    if(id==="group")wrapper.innerHTML=gradeChart(sample().tables[0].rows,choice,v);
    if(["above","view"].includes(id))wrapper.innerHTML=scorePreview(id,v,sample().tables[0].rows,choice).html;
    if(id==="update")wrapper.innerHTML=stockPreview(sample(),choice,v);
    if(id==="create")wrapper.innerHTML=definition(spec,choice);
    if(focus!=null)get('[data-person="'+focus+'"]')?.focus({preventScroll:true});
  }
  function handle(b){
    if(b.hasAttribute("data-person"))student=Number(b.dataset.person);
    else if(b.hasAttribute("data-next-person"))student=(student+1)%students.length;
    else if(b.hasAttribute("data-edge"))edge=!edge;
    else if(b.hasAttribute("data-part")){
      const phases=groupOptions(v);
      const choice=matchChoice(options,spec,ctx.state.text);
      if(choice===-2)return;
      const next={...(phases[choice]||phases[0]),[b.dataset.part]:b.dataset.value==="1"};
      const i=phases.findIndex(x=>x.strict===next.strict&&x.before===next.before);
      if(choice!==i)ctx.replace(options[i].text,0,ctx.input.value.length);
      return;
    }
    else if(b.hasAttribute("data-query")){
      const text=chooseQuery(id,v,spec,ctx.state.text,Number(b.dataset.query));
      if(text===null)return;
      if(text!==ctx.state.text)ctx.replace(text,0,ctx.input.value.length);
      return;
    }else return;
    draw();
  }
  return {handle,draw,sample,reset(){student=students.length-1;edge=false;}};
}
