// 办公模拟只读取题内的数据。预览与判分使用相同的引用、汇总和字段映射。
const mny=Object.freeze({q:[2,3,4],unit:[5,8]}), cellName=(r,c)=>'ABCD'[c]+(r+1);
export function calcOrder(x){
 const g=[[0,...mny.q],...mny.unit.map(u=>[u])];
 for(let r=1;r<=2;r++)for(let c=1;c<=3;c++){
  g[r][c]=g[r][x.colLock?0:c-1]*g[x.rowLock?0:r-1][c];
 }
 const report=(r,c)=>{
  const p=x.colLock?0:c-1,q=x.rowLock?0:r-1;
  return {r,c,left:(x.colLock?'$':'')+cellName(r,p),right:'ABCD'[c]+(x.rowLock?'$':'')+(q+1),num:g[r][c],lf:g[r][p],rt:g[q][c],p,q};
 };
 const active=report(x.row,x.col);
 const wrong=[];
 for(let r=1;r<=x.row;r++)for(let c=1;c<=x.col;c++)if(g[r][c]!==g[r][0]*g[0][c])wrong.push({...report(r,c),expected:g[r][0]*g[0][c]});
 return {g,active,wrong,report};
}
export const orderDiagnostic=(x,a)=>{
 if(x.row!==2||x.col!==3)return ['还有空格','从 B2 填到 D3。拖动右下角的绿点，或直接点 D3。'];
 if(!a.wrong.length)return null;
 const {r,c,left,right,num,expected}=a.wrong[0];
 return [`${cellName(r,c)} 应为 ${expected}，实际为 ${num}`,!x.colLock?`向右填充时，单价从 A${r+1} 移到了 ${left}。锁定 A 列再试。`:`向下填充时，件数从 ${'ABCD'[c]}1 移到了 ${right}。锁定第 1 行再试。`];
};

export {cellName};
export const hours=[['策划',4],['设计',7],['策划',8],['设计',3],['运营',6],['运营',10]];
export const students=[["陈可","0701"],["林然","0702"],["周宁","0703"]];

export function officeWorkshop(id,v){
  const toggle=name=>[name,"否","是"];
  const info=(goal,why,label,fields,target,init=fields.map(()=>0))=>({workshop:true,goal,why,label,fields,target,init});
  if(id==="matrix"){
    if(v)return info("从 D3 复制公式。单价始终取 B 列，系数始终取第 2 行。",
      "复制到 E5 时向右 1 列、向下 2 行，得到 =$B5*D$2。复制到 C4 时向左 1 列、向下 1 行，得到 =$B4*B$2。","检查引用",
      [toggle("固定 B 列"),toggle("固定第 2 行"),["粘贴位置","E5","C4"]],[1,1,0]);
    return info("从 B2 填到 D3，单价 × 件数。",
      "锁住单价所在的 A 列和件数所在的第 1 行。D3 的公式为 =$A3*D$1，结果是 8 × 4 = 32。","检查公式",
      [toggle("固定 A 列"),toggle("固定第 1 行"),["末行","2","3"],["末列","B","C","D"]],[1,1,1,2],[1,1,0,0]);
  }
  if(id==="hours")return info(v?"按部门统计全部 6 条工时记录的笔数。":"按部门求平均值，包含新增的第 6 条记录。",
    v?"每个部门各有 2 条工时记录。计数统计非空的工时单元格，时长不影响笔数。":"按部门取平均值。策划 6 小时、设计 5 小时、运营 (6 + 10) ÷ 2 = 8 小时。","核对汇总",
    [["汇总方式","求和","计数","平均值"],toggle("刷新数据")],[v?1:2,1],[v?2:0,0]);
  if(id==="cards")return info(v?"用一份模板制作 3 张座位卡。上方是学号，下方是姓名。":"用一份模板制作 3 张借阅证。上方是姓名，下方是学号。",
    "3 条记录共用一个模板。"+(v?"首行放学号，次行放姓名。":"首行放姓名，次行放学号。")+"两处的内容来自数据源的同一行。","检查合并域",
    [["首行","姓名","学号"],["次行","姓名","学号"],["当前记录",...students.map(r=>r[0])]],[v?1:0,v?0:1,1],[0,0,1]);
  if(id==="sequence")return info(v?"第一次单击让图片淡入，再单击一次让标题淡入。":"标题先淡入，结束后图片自动出现。",
    v?"先放图片，再放标题。两个对象都在单击时开始，放映时需要单击两次。":"标题由单击触发。图片设为“上一动画之后”，标题淡入完成后图片就会自动出现。","检查动画",
    [["对象顺序","标题在前","图片在前"],["第二项开始","单击时","上一动画之后"]],[v?1:0,v?0:1],[v?0:1,v?1:0]);
}

export function workshopState(id,v,values){
  const [a,b,c,d]=values;
  if(id==="matrix"){
    if(!v)return {colLock:a,rowLock:b,row:c+1,col:d+1};
    const dx=c?-1:1,dy=c?1:2;
    const left=(a?"$":"")+"B3",right=b?"C$2":"C2";
    const newLeft=(a?"$B":"ABC"[1+dx])+(3+dy),newRight="ABCD"[2+dx]+(b?"$2":2+dy);
    return {col:a,row:b,dest:c,dx,dy,left,right,newLeft,newRight};
  }
  if(id==="hours"){
    const rows=hours.slice(0,b?6:5);
    const data=["策划","设计","运营"].map(k=>{
      const vals=rows.filter(r=>r[0]===k).map(r=>r[1]);
      const sum=vals.reduce((m,n)=>m+n,0);
      return [k,vals,[sum,vals.length,sum/vals.length][a]];
    });
    return {calc:a,refresh:b,rows,data};
  }
  if(id==="cards")return {first:a,second:b,record:c,records:students.map(row=>[row[a],row[b]])};
  if(id==="sequence")return {sequence:a,auto:b};
}

export function assessWorkshop(id,v,spec,values){
  const fail=(title,message,field)=>({ok:false,title,message,field});
  if(!Array.isArray(values)||values.length!==spec.fields.length||
    !spec.fields.every((f,i)=>Number.isInteger(values[i])&&values[i]>=0&&values[i]<f.length-1))
    return fail("设置未完成","请重置后再核对每一项设置。");
  const x=workshopState(id,v,values);
  if(id==="matrix"){
    if(v){
      if(!x.col)return fail("单价列移动了",`单价从 B 列移到了 ${x.newLeft[0]} 列。在 B 前加 $，行号仍随目标移动。`,0);
      if(!x.row)return fail("系数行移动了",`第二项变成 ${x.newRight}，系数要始终取自第 2 行。在 2 前加 $。`,1);
    }else{
      const d=orderDiagnostic(x,calcOrder(x));
      if(d)return fail(...d);
    }
  }
  if(id==="hours"){
    if(x.calc!==spec.target[0])return fail("汇总方式选错了",v?"题目要统计笔数。每条非空的工时记录只记 1 笔，不能把工时相加或平均。":"题目要算平均工时。求和把工时累加，计数只给出记录条数。",0);
    if(!x.refresh)return fail("漏了新增记录","来源表新增了运营组 10 小时的记录。刷新透视表后再核对运营组的"+(v?"笔数。":"平均值。"),1);
  }
  if(id==="cards"){
    const i=spec.target.findIndex((field,i)=>i<2&&values[i]!==field);
    if(i!==-1)return fail("合并域放错位置",`第 ${i+1} 行应放“${["姓名","学号"][spec.target[i]]}”域。切换记录，核对姓名和学号是否来自同一人。`,i);
  }
  if(id==="sequence"){
    if(x.sequence!==spec.target[0])return fail("出现顺序反了",v?"把图片移到第一个，标题排在第二个。":"把标题移到第一个，图片排在第二个。",0);
    if(x.auto!==spec.target[1])return fail(v?"标题自动出现了":"图片还要再点一次",v?"将第二项改为“单击时”，让标题等待第二次单击。":"将第二个动画的开始方式设为“上一动画之后”。",1);
  }
  return {ok:true,message:spec.why};
}
