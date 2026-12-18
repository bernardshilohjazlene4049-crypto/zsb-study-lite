import {officeWorkshop,workshopState,assessWorkshop} from "./workshop-office.js";
// 只计算题中明确支持的函数与引用，不执行输入的脚本。
const clean=s=>String(s||"").normalize("NFKC").replace(/[“”]/g,'"')
  .replace(/"[^"]*"|\s+/g,token=>token.startsWith('"')?token:"").toUpperCase();
const expenses=[["交通",12],["餐饮",25],["交通",8],["购物",19]];
export function sumFormula(text,rows=expenses){
  const re=/^=(SUMIF|COUNTIF)\(\$?A\$?2:\$?A\$?5,"(交通|餐饮|购物)"(,\$?B\$?2:\$?B\$?5)?\)$/;
  const m=clean(text).match(re);
  if(!m||!!m[3]!== (m[1]==="SUMIF"))return null;
  const chosen=rows.filter(r=>r[0]===m[2]);
  return m[1]==="SUMIF"?chosen.reduce((t,r)=>t+r[1],0):chosen.length;
}
export function fillFormula(s,v){
  const parsed=clean(s).match(/^=(\$?)([A-C])(\$?)([1-4])\*(\$?)([A-C])(\$?)([1-4])$/);
  if(!parsed)return [];
  const cells=v?{A1:1.1,A2:100,B2:200,C2:300}:{C1:.8,A2:50,A3:90,A4:120};
  const blanks=new Set(v?["B1","C1"]:["C2","C3","C4"]);
  return [0,1,2].map(delta=>{
    const address=i=>{
      const col=String.fromCharCode(parsed[i+1].charCodeAt(0)+(v&&!parsed[i]?delta:0));
      return parsed[i]+col+parsed[i+2]+(Number(parsed[i+3])+(!v&&!parsed[i+2]?delta:0));
    };
    const a=address(1),b=address(5);
    const keys=[a,b].map(s=>s.replaceAll("$",""));
    const missing=keys.find(addr=>blanks.has(addr));
    const [left,right]=keys.map(addr=>blanks.has(addr)?0:cells[addr]);
    const value=left*right;
    return {formula:"="+a+"*"+b,value:Number.isFinite(value)?Number(value.toFixed(2)):null,...(missing?{missing}:{})};
  });
}
const styles=["正文","标题 1","标题 2"];
const names=["读书分享会","参考资料","答疑"];
const titles=["活动计划","准备工作","报名方式","日程安排"];
const styleCode=["p","h1","h2"];
export function officeSpec(id,v){
  const workshop=officeWorkshop(id,v);
  if(workshop)return workshop;
  const pick=(a,b)=>v?b:a;
  if(id==="sum")return {
    goal:pick("在 B6 输入 SUMIF 公式，合计“交通”类金额。","在 B6 输入 COUNTIF 公式，统计“餐饮”类有几笔。"),
    start:"=",keys:["SUMIF(","COUNTIF(","A2:A5","B2:B5",'"交通"','"餐饮"',",",")"],
    answer:pick('=SUMIF(A2:A5,"交通",B2:B5)','=COUNTIF(A2:A5,"餐饮")'),
    why:pick("A 列决定是否入选，B 列提供金额。交通对应 12 和 8，共 20 元。","只统计符合条件的行，不需要第三个参数。餐饮有 1 笔，金额 25 不参与计数。"),
    label:"本周开销",cell:"B6"
  };
  if(id==="fill")return {
    goal:pick("C1 是统一的折扣系数。先在 B2 写乘法公式，再向下填充到 B4。核对三件商品的折后价。","A1 是统一的含税系数。先在 A3 写乘法公式，再向右填充到 C3。核对三件商品的含税价。"),
    start:"=",keys:pick(["A2","*","C1","C$1","$C1","$C$1"],["A2","*","A1","A$1","$A1","$A$1"]),
    answer:pick("=A2*C$1","=A2*$A1"),label:pick("折后价","含税价"),cell:pick("B2","A3"),
    why:pick("向下填充时，单价的行号要变，系数固定在第 1 行。结果依次是 40、72、96。","向右填充时，单价列要变，系数锁定 A 列。结果依次是 110、220、330。")
  };
  if(id==="sort")return {
    label:"成绩表",goal:pick("整行排序。先按班级升序，同班再按成绩降序。","整行排序。先按成绩降序，同分再按姓名的英文字母升序。"),
    fields:[["范围","整张表","只动成绩列"],["主要关键字","姓名","班级","成绩"],["顺序","升序","降序"],["次要关键字","姓名","班级","成绩"],["次序","升序","降序"]],
    init:[0,0,0,0,0],target:pick([0,1,0,2,1],[0,2,1,0,0]),
    why:pick("班级先排，1 班整体在前。只有班级相同才比较分数。","先排成绩。同为 95 分时，姓名 B 在 D 前面。只移动成绩列会破坏对应关系。")
  };
  if(id==="total")return {
    label:"报销明细",goal:"按类别排序后使用分类汇总，让每个类别只出现一个小计，分别列出各类的"+pick("金额合计。","报销笔数。"),
    fields:[["先排序","保持原序","按类别","按金额"],["分类字段","金额","类别"],["计算方式","求和","计数"]],
    target:[1,1,v],why:pick("相同类别必须相邻。交通支出 12 + 8 = 20，餐饮为 25。","按类别连续分组，再对非空金额计数，交通 2 笔，餐饮 1 笔。")
  };
  if(id==="outline")return {
    label:"活动计划",goal:pick("把“准备工作”和“日程安排”设为一级标题。“报名方式”是准备工作的二级标题。最后更新整个目录。","把“准备工作”“报名方式”“日程安排”设为三个并列的一级标题，再更新整个目录。"),
    fields:titles.slice(1).map(t=>[t,...styles]),target:pick([1,2,1],[1,1,1]),action:"更新整个目录",
    why:"先设置各段落的标题级别，再更新整个目录。只改字形或只改页码，目录层级不会同步。"
  };
  if(id==="page")return {
    label:"三页报告",goal:pick("只有第 2 页是宽表。把这一页单独改成横向，前后两页保持纵向。","只把第 1 页封面设为横向，其余各页保持纵向。用最少的分节符。"),
    fields:[["第 1 页末","分页符","分节符"],["第 2 页末","分页符","分节符"],["操作位置","第 1 页","第 2 页","第 3 页"],["本节方向","纵向","横向"]],
    why:pick("中间页要与前后两页分开，页首和页尾都需分节。只分页无法隔离纸张方向。","在封面后插入分节符，仅修改第 1 页所在的节。后两页可以共用一节。"),
    target:pick([1,1,1,1],[1,0,0,1])
  };
  if(id==="logo")return {
    label:"读书分享会",goal:pick("三张幻灯片共用一个母版。请一次性把校徽放在所有页的右上角。","只给第 1 页增加校徽，放在左上角。其他页保持原样。"),
    fields:[["编辑对象","当前页","共用母版"],["选中页","第 1 页","第 2 页","第 3 页"],["校徽位置","不显示","左上角","右上角"]],
    target:pick([1,0,2],[0,0,1]),why:"需要每页共享才改母版。若只改封面，在普通视图选择第 1 页添加，检查其他页没有被影响。"
  };
  if(id==="motion")return {
    label:"汇报放映",goal:pick("同一页的两个要点用“出现”动画，按标题在前、日期在后的顺序，每次点击显示一项。","让第 1 页停留 3 秒后淡出并切到第 2 页，不需要点击。"),
    fields:[["设置对象","对象动画","页面切换"],["效果","无","出现","淡出"],["开始方式","单击","自动"],pick(["对象顺序","日期先","标题先"],["停留时间","1 秒","3 秒","5 秒"])],
    target:pick([0,1,0,1],[1,2,1,1]),why:pick("一页里的内容分次出现要设置对象动画，并核对顺序和单击条件。","换到下一页时需要设置页面切换。转场效果、换片方式和停留时间是三个独立参数。")
  };
  throw Error("未知办公任务");
}
export function officePreview(id,v,s) {
  const spec=officeSpec(id,v);
  const choice=s.values||[];
  if(spec.workshop)return workshopState(id,v,choice);
  if(id==="sum"){
    const value=sumFormula(s.text);
    return {columns:["","A","B"],rows:[[1,"类别","金额"],...expenses.map((row,i)=>[i+2,...row]),[6,v?"餐饮笔数":"交通合计",value??"…"]],highlight:[5,2],value};
  }
  if(id==="fill"){
    const copies=fillFormula(s.text,v);
    const end=s.filled?2:s.extent===1?1:0;
    const values=copies.map((r,i)=>i<=end?r.value??"检查引用":"…");
    const [a="…",b="…",c="…"]=values;
    return {columns:["","A","B","C"],rows:v?[[1,1.1,"",""],[2,100,200,300],[3,a,b,c]]:[[1,"原价","折后价",.8],[2,50,a,""],[3,90,b,""],[4,120,c,""]],highlight:v?[2,1]:[1,2],values,copies:end?copies.slice(0,end+1):[]};
  }
  if(id==="sort"){
    const [range,col,dir,col2,dir2]=choice;
    const rows=[["D",2,95],["C",1,80],["B",1,95],["A",2,85]];
    const cmp=(a,b,d)=>((a>b)-(a<b))*(d?-1:1);
    const sorted=rows.slice().sort((a,b)=>cmp(a[col],b[col],dir)||cmp(a[col2],b[col2],dir2));
    return {columns:["姓名","班级","成绩"],rows:range?rows.map((r,i)=>[r[0],r[1],sorted[i][2]]):sorted};
  }
  if(id==="total"){
    const [order,group,method]=choice;
    const list=expenses.slice();
    if(order===1)list.sort((a,b)=>a[0].localeCompare(b[0],"zh-CN"));
    if(order===2)list.sort((a,b)=>a[1]-b[1]);
    let n=0;
    const rows=[];
    list.forEach((row,i)=>{
      rows.push(row); n+=method?1:row[1];
      if(row[1-group]!==list[i+1]?.[1-group]){rows.push([row[1-group]+" 小计",n]);n=0;}
    });
    return {columns:["类别","金额"],rows};
  }
  if(id==="outline")return {headings:titles.slice(1).map((label,i)=>({label,style:styleCode[choice[i]]})),
    toc:titles.slice(1).map((label,i)=>({label,level:s.toc?.[i]})).filter(row=>row.level)};
  if(id==="page"){
    const groups=[0,choice[0],choice[0]+choice[1]];
    return {pages:groups.map((n,i)=>({label:["封面","宽表","正文"][i],landscape:!!choice[3]&&n===groups[choice[2]]}))};
  }
  if(id==="logo")return {slides:names.map((title,i)=>({title,logo:choice[0]||i===choice[1]?choice[2]:0}))};
  return {effect:spec.fields[0][choice[0]+1],name:spec.fields[1][choice[1]+1],auto:!!choice[2],
    seconds:[1,3,5][choice[3]],items:choice[3]===1?["读书分享会","5 月 8 日"]:["5 月 8 日","读书分享会"]};
}
export function gradeOffice(id,v,s){
  const spec=officeSpec(id,v);
  if(spec.workshop)return assessWorkshop(id,v,spec,s.values);
  const view=officePreview(id,v,s);
  if(id==="sum"){
    const expected=sumFormula(spec.answer);
    const other=[["餐饮",8],["交通",4],["餐饮",12],["餐饮",6]];
    const ok=view.value===expected&&sumFormula(s.text,other)===sumFormula(spec.answer,other);
    if(!ok&&view.value===expected)return {ok:false,message:"样表中数值碰巧相同。换一组数据后结果不对，请核对引号中的类别。"};
    if(!ok&&view.value!==null&&clean(s.text).startsWith(v?"=SUMIF(":"=COUNTIF("))
      return {ok:false,message:v?"当前算出的是总金额。题目要数有多少笔。":"现在数的是记录条数。题目要把符合条件的金额相加。"};
    return {ok,message:ok?"公式在两套明细上都正确。":view.value===null?"请按样表写完整的条件函数，检查条件区域、引号和括号。":"函数、条件或求和区域需要调整。"};
  }
  if(id==="fill"){
    if(view.values.length!==3)return {ok:false,message:"请用两个单元格相乘，检查等号、星号和地址。"};
    const blank=view.copies.findIndex(r=>r.missing&&r.value===0);
    if(blank>=0){
      const address=v?"ABC"[blank]+"3":"B"+(2+blank),copy=view.copies[blank];
      return {ok:false,message:address+" 的公式 "+copy.formula+" 引用了空白的 "+copy.missing+"，乘积变成 0。"+(v?"系数在 A1，向右填充要固定 A 列。":"折扣在 C1，向下填充要固定第 1 行。")};
    }
    const shifted=view.values.findIndex(value=>value==="检查引用");
    if(shifted>=0){
      const address=v?"ABC"[shifted]+"3":"B"+(2+shifted);
      const expression=view.copies[shifted]?.formula||s.text;
      return {ok:false,message:address+" 的公式 "+expression+" 引用了样表中没有数值的位置。"+(v?"向右填充时留意系数所在的列。":"向下填充时留意系数所在的行。")};
    }
    const ok=s.filled&&JSON.stringify(view.values)===JSON.stringify(v?[110,220,330]:[40,72,96]);
    return {ok,message:ok?"三格结果都正确。":!s.filled?"输入或修改公式后，请执行填充。":"核对三行或三列，固定系数引用，保留原价的相对位移。"};
  }
  const target=spec.target;
  const wrong=target.findIndex((n,i)=>!(id==="logo"&&v===0&&i===1)&&n!==s.values[i]);
  if(wrong>=0){
    const [label,...options]=spec.fields[wrong];
    return {ok:false,message:"「"+label+"」当前选了“"+options[s.values[wrong]]+"”，再对照题目要求。",field:wrong};
  }
  if(id==="outline"&&!target.every((n,i)=>s.toc?.[i]===n))return {ok:false,message:"标题已设好，还要更新整个目录。"};
  return {ok:true,message:"设置与预览均符合任务要求。"};
}
