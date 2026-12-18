import {esc,icon,cardTitle,actionButton,dataTable,keyPad,hintLine,openSheet} from "./room.js";

import {previewShell,choiceBar} from "./room-preview.js";
export {joinRows,queryChoices,chooseQuery} from "./room-preview.js";

const fields={sid:"学号",cls:"班级",score:"成绩",lid:"借阅编号",stock:"库存",id:"书号",room:"教室"};
const token=/\b(?:SELECT|FROM|AS|WHERE|GROUP|BY|HAVING|ORDER|ASC|DESC|IS|NULL|NOT|AND|OR|ON|LEFT|JOIN|INNER|OUTER|CREATE|VIEW|TABLE|INT|INTEGER|PRIMARY|KEY|UPDATE|SET|DISTINCT|EXISTS|IN|AVG|COUNT|SUM|MAX|MIN)\b|\b\d+(?:\.\d+)?\b|'[^']*'/gi;
const sqlColor=text=>{
  let html="",start=0;
  for(const found of text.matchAll(token)){
    const word=found[0],tone=/^['\d]/.test(word)?"num":/^(AVG|COUNT|SUM|MAX|MIN)$/i.test(word)?"func":"keyword";
    html+=esc(text.slice(start,found.index))+`<span class="sql-${tone}">${esc(word)}</span>`;
    start=found.index+word.length;
  }
  return html+esc(text.slice(start));
};

// 行号及着色层不捕获光标，保留原生输入、选择、复制和输入法。
export function sqlListing(text,mark){
  return text.split("\n").map((line,i)=>{
    const active=i===mark?.line;
    const value=active?sqlColor(line.slice(0,mark.start))+"<mark>"+esc(line.slice(mark.start,mark.end))+"</mark>"+sqlColor(line.slice(mark.end)):sqlColor(line);
    return `<div class="sql-line" data-row="${i+1}">${value||"&#8203;"}</div>`;
  }).join("");
}
export function sqlExamples(spec,expand=true){
  return spec.tables.map((t,i)=>{
    const label=name=>`${esc(name)}<span> · ${esc(["Stu","Work"].includes(t.name)?"学号":fields[name])}</span>`;
    const head=name=>expand?`<button type="button" data-insert="${esc(name)}" aria-label="插入字段 ${esc(name)} · ${esc(fields[name]||"字段")}">${label(name)}</button>`:label(name);
    const tools=expand?`<span class="room-tools"><small>${t.rows.length} 条记录</small>${actionButton('data-expand="'+i+'"',"放大 "+t.name,"expand")}</span>`:"";
    return `<section class="room-card sql-table">${cardTitle(esc(t.name),tools,"table")}
      ${dataTable(t,undefined,head,t.name+" 样表")}</section>`;
  }).join("");
}
export function sqlEditor(id,v,spec){
  const controls=`<span class="room-tools">${actionButton("data-undo","撤销","undo")}${actionButton("data-redo","重做","redo")}${actionButton("data-clear","重置语句","reset")}</span>`;
  const tokens=spec.tables.length?[...new Set(spec.tables.flatMap(t=>t.columns.map(c=>c.name)))]:spec.fields;
  const buttons=tokens.map(name=>`<button type="button" data-insert="${name}">${name}</button>`).join("");
  const order=id==="group"?(v?[0,4,5,6,1,2,3,7]:[1,2,3,5,7,0,4,6]):undefined;
  const help=spec.tables.length?"也可以从下方样表点选字段，插入到光标处。":"按顺序输入列名、类型和约束。";
  return `${previewShell(id,v,spec)}
    <section class="room-card sql-editor">
      ${cardTitle('<label for="pk-input">SQL 编辑器</label>',controls)}
      <div class="sql-edit-area">
        <div class="sql-paint" aria-hidden="true"></div>
        <textarea id="pk-input" aria-label="SQL 语句" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" maxlength="1000" rows="4"></textarea>
      </div>
      ${choiceBar(id,v,spec)}
      <div class="sql-shortcuts">${keyPad(spec,order)}</div>
    </section>
    <div class="sql-schema room-card"><strong>${icon("table",17)} ${spec.tables.map(t=>t.name).join(" / ")||spec.name}</strong>${buttons}
      ${spec.tables.length?actionButton("data-view-all","查看样表","expand"):""}</div>
    ${hintLine(help,"keyboard")}
    ${spec.tables.length?`<div class="sql-samples${id==="join"?" sql-pair":""}">${sqlExamples(spec)}</div>`:""}`;
}
export function bindCode(room,spec,input,sample=()=>spec){
  const paint=room.querySelector(".sql-paint");
  const sync=()=>{paint.scrollTop=input.scrollTop;};
  const fit=()=>{
    // 根据同一字体的实际换行数量扩展高度。更长的查询在输入框内滚动。
    if(!input.isConnected||!input.clientWidth)return;
    const desired=Array.from(paint.children).reduce((n,el)=>n+el.offsetHeight,0);
    input.parentElement.style.setProperty("--code-height",Math.max(desired,4*27)+"px");
    sync();
  };
  input.addEventListener("scroll",sync);
  const onAction=event=>{
    const target=event.target.closest("[data-expand],[data-view-all],[data-view-sample]");
    if(!target)return;
    const active=target.closest(".query-preview")?sample():spec;
    const tables=target.hasAttribute("data-expand")?[spec.tables[Number(target.dataset.expand)]]:active.tables;
    openSheet(room,active===spec?"原始样表":"临界值样表",`<div class="sql-big">${sqlExamples({tables},false)}</div>`);
  };
  room.addEventListener("click",onAction);
  return {fit,draw(){
    paint.innerHTML=sqlListing(input.value);
    if(spec.blank && input.value===spec.blank && paint.lastElementChild){
      paint.lastElementChild.innerHTML='<span class="sql-placeholder">'+(spec.blank.includes("GROUP BY")?"补充分组筛选条件":"补充筛选条件和分组")+"</span>";
    }
    fit();
  }};
}

// 判断依据来自当前结果或题目边界，不能用样表中碰巧相同的数值代替通过。
export function sqlMistake(id,v,text,result){
  if(result.ok)return null;
  const rows=result.data?.rows;
  const find=(re,reason,headline)=>{
    const match=re.exec(text);
    if(!match)return null;
    const pos=match.index+match[0].lastIndexOf(match[1]);
    const before=text.slice(0,pos),line=before.split("\n").length-1,start=before.length-before.lastIndexOf("\n")-1;
    return {headline,reason,line,start,end:start+match[1].length};
  };
  if(id==="absent"&&rows){
    if(!v)return find(/\b(NOT IN)\b/i,"提交名单含有 NULL。未匹配的学号与 NULL 比较得到未知，WHERE 只保留真值。用 NOT EXISTS 检查有无匹配行。","空值让未提交的学生消失了")||
      find(/\b(EXISTS)\b/i,"EXISTS 保留有匹配记录的学生。要找没提交的人，需要反过来判断。","找反了提交状态");
    return find(/\b(NOT)\s+(?:IN|EXISTS)\b/i,"本题要找已提交的学生。逐个检查是否存在匹配记录，同一位学生只返回一次。","要保留已提交的学生");
  }
  if(id==="group"&&!v){
    const wrongStage=find(/\b(WHERE)\s+AVG\s*\(/i,"WHERE 逐行筛选时还没有班级均分。先按 cls 分组，再用 HAVING 对均分设条件。","筛选位置提前了");
    if(wrongStage)return wrongStage;
  }
  if(!rows)return null;
  if(id==="group"&&!v&&!rows.some(row=>row[0]==="A")){
    const issue=find(/HAVING\s+AVG\s*\(\s*(?:\w+\.)?score\s*\)\s*(>)\s*80\b/i,
      "A 班均分是 (90 + 70) ÷ 2 = 80。“至少”包含等号，应使用 >=。","漏掉了 A 班");
    if(issue)return issue;
  }
  if(id==="group"&&v)return find(/\bscore\s*(>)\s*60\b/i,"及格包含恰好 60 分的同学。换一组有 60 分的数据，> 会漏掉他们。","检查及格线")||
    find(/\b(HAVING)\b/i,"先用 WHERE 排除不及格的成绩，再求均分。HAVING 筛选的是一整组。","先筛每条成绩");
  if(id==="group"&&!v)return find(/\b(WHERE)\s+(?:\w+\.)?score\s*[<>]/i,"要比较整个班的平均分，先按个人成绩筛选会改变分母。请检查 GROUP BY 后的 HAVING。","筛选条件放早了");
  if(id==="join"&&!v){
    const left=find(/\bCOUNT\s*\(\s*(s\.sid)\s*\)/i,"COUNT(s.sid) 统计学生学号。学号 3 虽然没有借书，学号本身并非 NULL。请观察右表的借阅号。","计数对象选在了左表");
    if(left)return left;
  }
  if(id==="join")return v?
    find(/\blid\s*(=)\s*NULL/i,"与 NULL 比较不能用等号。没有匹配记录时，请用 IS NULL。","检查空值判断"):
    find(/\bCOUNT\s*\(\s*(\*)\s*\)/i,"学号 3 没借过书。左连接保留了一行，借阅号为 NULL。COUNT(*) 也数这行，COUNT(l.lid) 只数非空的借阅编号。","多算了一条记录");
  if(id==="above")return find(/([<>]=)\s*\(\s*SELECT/i,"要求严格"+(v?"低于":"高于")+"平均分。分数恰好等于平均分时不能计入。","去掉比较符中的等号");
  if(id==="update"&&v)return find(/\bstock\s*(<=)\s*5\b/i,"库存等于 5 时不补货。只有不足 5 本才需要加 3。","检查补货边界");
  if(id==="view")return find(v?/\bscore\s*(<=)\s*60\b/i:/\bscore\s*(>)\s*60\b/i,"恰好 60 分属于及格名单，不能进入补考名单。","检查 60 分的归属");
  return null;
}
function compareJoin(spec,rows,v){
  const labels=spec.tables[0].rows.map(([sid])=>sid);
  for(const row of rows)if(!labels.includes(row[0]))labels.push(row[0]);
  const cells=labels.map(sid=>{
    const found=rows.filter(r=>r[0]===sid),expected=spec.expected.find(r=>r[0]===sid);
    const status=!found.length?(expected?"漏选":"排除"):found.length>1?"重复":found[0].length!==(v?1:2)?"列数不符":v?"保留":found[0][1];
    const ok=expected?found.length===1&&JSON.stringify(expected)===JSON.stringify(found[0]):!found.length;
    return {row:[sid,status,expected?(v?"保留":expected[1]):"排除"],ok};
  });
  return dataTable({columns:["学号","你的结果",v?"筛选目标":"目标次数"],rows:cells.map(x=>x.row)},
    (val,i,j)=>j!==1?esc(val):`<b class="${cells[i].ok?"room-good":"room-wrong"}">${esc(val)}</b>`,undefined,"按学号对照查询结果");
}
function compareGroups(spec,rows){
  const expected=spec.expected;
  const classes=[...new Set(spec.tables[0].rows.map(r=>r[1]))];
  const report=classes.map(cls=>{
    const target=expected.find(r=>r[0]===cls);
    const actual=rows.filter(r=>r[0]===cls);
    const passed=target?actual.length===1&&JSON.stringify(actual[0])===JSON.stringify(target):!actual.length;
    const label=!actual.length?(target?"漏选":"已排除"):!target?"多选":actual.length>1?"重复":passed?"正确":actual[0][1]??"少一列";
    return [cls,target?target[1]:"排除",label,passed];
  });
  for(const row of rows){
    if(!classes.includes(row[0]))report.push([row[0],"不在样表","多选",false]);
  }
  return dataTable({columns:["班级","目标均分","你的结果"],rows:report.map(r=>r.slice(0,3))},
    (val,i,j)=>j!==2?esc(val):`<span class="${report[i][3]?"room-good":"room-wrong"}">${esc(val)}</span>`,undefined,"逐班核对");
}
function passedGroups(spec,v,data,sample){
  const rows=data.rows.map(([cls,avg])=>{
    const scores=spec.tables[0].rows.filter(([,key,score])=>key===cls&&(!v||score>=60)).map(r=>r[2]);
    return [cls,scores.join("、"),avg];
  });
  const result=dataTable({columns:["班级","参与计算的成绩","平均分"],rows},
    (value,i,j)=>j===2?`<b class="room-good">${esc(value)}</b>`:esc(value),undefined,"逐班计算");
  return `<section class="room-card sql-group-pass">${cardTitle("逐班计算",sample)}${result}
    <details><summary>查看查询输出</summary>${dataTable(data)}</details></section>`;
}
export function queryFeedback(id,v,spec,sql,result){
  const issue=sqlMistake(id,v,sql,result);
  const data=result.data;
  const check=!!data&&["group","join"].includes(id)&&!result.ok;
  const sample=spec.tables.length?'<button type="button" class="room-subtle" data-view-sample>查看原表　›</button>':"";
  const comparison=check?`<section class="room-card">${cardTitle(id==="join"?"按学号核对":"逐班核对",sample)}${id==="join"?compareJoin(spec,data.rows,v):compareGroups(spec,data.rows)}
    <details><summary>查看我的结果</summary>${dataTable(data)}</details></section>`:"";
  const actual=data&&!check?`<section class="room-card">${cardTitle(id==="create"?"表结构":id==="update"?"更新后的库存":"运行结果",sample)}${dataTable(data)}</section>`:"";
  const title=issue?.headline||(result.secondFailed?"换一组数据就出错了":"检查这条语句");
  const note=result.secondFailed&&issue?'<p>当前样表通过了，第二组数据没有通过。</p>':"";
  const yourCode=`<div class="sql-review">${sqlListing(sql,issue)}</div>`;
  if(result.ok)return (id==="group"?passedGroups(spec,v,data,sample):actual)+`<section class="room-card sql-recap">${cardTitle("为什么这样写")}<p>${esc(spec.why)}</p>
    ${id==="group"?'<div class="room-separate"><strong>WHERE</strong> 分组前筛行　<strong>HAVING</strong> 分组后筛组</div>':""}
    <details><summary>我的语句</summary>${yourCode}</details></section>`;
  const wrongStage=id==="group"&&!v&&issue?.headline==="筛选条件放早了";
  if(wrongStage)return `<section class="v9-correction">
    <small>已加入待重练</small><h2>筛选条件放早了</h2>
    <p>WHERE 先筛掉了不达标的学生。题目要比较的是<b>全班均分</b>。</p>
    <section class="room-card">${cardTitle("看 B 班的两条记录",sample)}
      <div class="v9-marks"><b>55 分</b><b>85 分</b></div>
      <div class="v9-why"><span>先筛学生<strong>只剩 85 分</strong></span><span>先算均分<strong>(55 + 85) ÷ 2 = 70</strong></span></div>
      <p>70 低于 80，所以结果里不应出现 B 班。</p>
    </section><section class="room-card">${cardTitle("改到分组后筛选")}
    <div class="sql-review">${sqlListing(spec.start+"GROUP BY cls\nHAVING AVG(score) >= 80")}</div>
    <details><summary>对照我的语句</summary>${yourCode}</details></section></section>${comparison}`;
  return `<section class="room-card sql-recap">${cardTitle(esc(title),issue?`<span class="room-wrong">第 ${issue.line+1} 行</span>`:"","code")}
    ${yourCode}${note}<p class="room-issue">${esc(issue?.reason||result.message)}</p></section>${comparison}${actual}
    ${!issue?`<p class="room-explain">${esc(spec.why)}</p>`:""}`;
}
