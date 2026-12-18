import { SqlEngine } from "./lab/sql-runner.js";

// 每次执行只使用临时表。第二组数据专门检查边界、空值和硬编码答案。
function table(name,fields,rows) {
  return {name,columns:fields.split(" ").map(f=>{
    const [name,type]=f.split(":");return {name,type:type||"INT"};
  }),rows};
}
const choices=(v,a,b)=>v?b:a;
export function sqlSpec(id,v,hidden=false) {
  const choose=(a,b)=>choices(v,a,b);
  const scores=hidden?[[5,"C",80],[6,"C",100],[7,"D",60],[8,"D",50],[9,"E",50],[10,"F",80],[11,"G",70]]:
    [[1,"A",90],[2,"A",70],[3,"B",55],[4,"B",85]];
  if(id==="group"&&hidden)scores[0][2]=70; // C 班一高一低，先筛行与先求均分的结果不同。
  if(id==="group"&&!hidden)scores.push([5,"C",84],[6,"C",96]);
  if(id==="absent"){
    const students=hidden?[[4],[5],[6],[7]]:[[1],[2],[3]];
    const submissions=hidden?[[5],[5],[6],[null]]:[[2],[null]];
    const wanted=students.filter(([n])=>submissions.some(([m])=>n===m)===!!v);
    return {tables:[table("Stu","id",students),table("Work","id",submissions)],
      goal:choose("列出从未提交作业的学生学号，忽略提交名单中的空学号。","只列出交过作业的学生学号。多次提交也只返回一次。"),
      start:"SELECT s.id FROM Stu s\nWHERE ",
      keys:["NOT ","EXISTS (","SELECT 1 ","FROM Work w ","WHERE w.id = s.id",")","s.id ","IN (","SELECT id ","FROM Work"],
      answer:"SELECT s.id FROM Stu s WHERE "+choose("NOT ","")+"EXISTS (SELECT 1 FROM Work w WHERE w.id = s.id)",
      why:choose("名单含 NULL 时，对 1 和 3 使用 NOT IN 只能得到未知。让子查询按学号逐人匹配，用 NOT EXISTS 找没有匹配的学生。",
        "从学生表出发。只要 Work 中有一行学号相符，EXISTS 就为真。学生的多次提交不会增加输出行。"),
      expected:wanted};
  }
  const exam=table("Exam","sid cls:CHAR score",scores);
  if(id==="group")return {
    tables:[exam],
    goal:choose("按班级算平均分，只保留均分至少为 80 的班。返回班级和平均分两列。","先排除低于 60 分的记录，再按班级算及格学生的平均分。返回班级和平均分两列。"),
    start:"SELECT cls, AVG(score)\nFROM Exam\n",
    keys:["WHERE ","GROUP BY cls ","HAVING ","AVG(score) ","score ",">= ","60 ","80 "],
    answer:choose("SELECT cls, AVG(score) FROM Exam GROUP BY cls HAVING AVG(score)>=80","SELECT cls, AVG(score) FROM Exam WHERE score>=60 GROUP BY cls"),
    why:choose("保留整班的平均分。分组后用 HAVING，A 班平均 80，B 班平均 70，C 班平均 90。A 和 C 达标。","WHERE 先过滤明细。B 班的 55 分不参与平均，B 班均分变为 85。"),
    expected:[...new Set(scores.map(r=>r[1]))].flatMap(cls=>{
      const rows=scores.filter(r=>r[1]===cls&&(!v||r[2]>=60));
      const avg=rows.reduce((a,r)=>a+r[2],0)/rows.length;
      return rows.length&&(v||avg>=80)?[[cls,avg]]:[];
    })
  };
  if(id==="above"){
    const avg=scores.reduce((s,r)=>s+r[2],0)/scores.length;
    return {tables:[exam],goal:"用子查询列出分数严格"+choose("高于","低于")+"全表平均分的学号和分数，依次返回 sid、score。",
      start:"SELECT sid, score FROM Exam\nWHERE score ",
      keys:["> ","< ","(SELECT ","AVG(score) ","FROM Exam)"],
      answer:"SELECT sid, score FROM Exam WHERE score "+choose(">","<")+" (SELECT AVG(score) FROM Exam)",
      why:"子查询先算出平均分 75，再逐行与 75 比较。题目要求严格"+choose("大于","小于")+"，不能把相等的成绩算入。",
      expected:scores.filter(r=>v?r[2]<avg:r[2]>avg).map(r=>[r[0],r[2]])};
  }
  if(id==="join"){
    const students=hidden?[[6],[7],[8],[9]]:[[1],[2],[3]];
    const loans=hidden?[[4,8],[5,8],[6,8],[7,9]]:[[1,1],[2,1],[3,2]];
    return {tables:[table("Student","sid",students),table("Loan","lid sid",loans)],
      goal:choose("按 sid 左连接，依次返回每个学生的学号、借阅次数。没有借书也要显示 0。","按 sid 左连接，只列出从未借书的学号，返回一列。"),
      start:choose("SELECT s.sid, COUNT(*)\n","SELECT s.sid\n")+"FROM Student s\nLEFT JOIN Loan l ON s.sid=l.sid\n",
      keys:["COUNT(l.lid) ","GROUP BY s.sid","WHERE ","l.lid ","IS NULL"],
      answer:"SELECT s.sid"+choose(", COUNT(l.lid)","")+" FROM Student s LEFT JOIN Loan l ON s.sid=l.sid "+choose("GROUP BY s.sid","WHERE l.lid IS NULL"),
      why:choose("左连接为未借书的学生保留空行。把星号换成右表的 l.lid，再按 s.sid 分组，才能计为 0。","未借书时右侧的借阅编号为空。用 IS NULL 筛选，不能写 = NULL。"),
      expected:students.flatMap(([n])=>{const count=loans.filter(r=>r[1]===n).length;return v?(count?[]:[[n]]):[[n,count]];})};
  }
  if(id==="update"){
    const books=hidden?[[7,9],[8,5],[9,4],[10,1]]:[[7,3],[8,6],[9,2]];
    return {tables:[table("Book","id stock",books)],verb:"UPDATE",
      goal:choose("把 Book 表中 id 为 7 的库存改为 12，其他行不变。","只给库存不足 5 的书增加 3 本。库存正好为 5 的书不动。"),
      start:"UPDATE Book\nSET stock = ",keys:["stock ","+ 3 ","12 ","WHERE ","id = 7","stock < 5"],
      answer:choose("UPDATE Book SET stock=12 WHERE id=7","UPDATE Book SET stock=stock+3 WHERE stock<5"),
      why:choose("用 WHERE 指定书号。缺少条件会覆盖整张表。","先筛出 stock < 5，再用原值加 3。把值直接改成 3 是覆盖库存。"),
      expected:books.map(([key,n])=>[key,v?(n<5?n+3:n):(key===7?12:n)])};
  }
  if(id==="create"){
    const name=choose("Loan","Seat"),fields=choose(["lid","sid"],["sid","room"]);
    return {tables:[],verb:"CREATE TABLE",name,fields,
      goal:`创建 ${name} 表。按顺序定义 ${fields[0]}、${fields[1]} 两个 INT 列，${fields[0]} 为唯一的主键列。`,
      start:`CREATE TABLE ${name} (\n  `,keys:[...fields.map(s=>s+" "), "INT ","PRIMARY KEY",",\n  ",")"],
      answer:`CREATE TABLE ${name} (${fields[0]} INT PRIMARY KEY, ${fields[1]} INT)`,
      why:`先写列名和类型，再把 PRIMARY KEY 放在 ${fields[0]} 的类型后。两个字段间用逗号分隔。教学引擎使用列级主键写法。`};
  }
  if(id==="view"){
    const name=choose("PassList","Retake");
    return {tables:[exam],verb:"CREATE VIEW",name,goal:`创建名为 ${name} 的视图，按顺序包含 sid 和 score 两列，只保留分数${choose("至少为","低于")} 60 的记录。`,
      start:"CREATE VIEW "+name+" AS\n", keys:["SELECT ","sid, score ","FROM Exam ","WHERE score ",">= ","< ","60"],
      answer:`CREATE VIEW ${name} AS SELECT sid, score FROM Exam WHERE score${choose(">=","<")}60`,
      why:"视图保存查询定义。用 AS 连接视图名和 SELECT，注意 60 分"+choose("属于及格名单。","不属于补考名单。"),
      expected:scores.filter(r=>v?r[2]<60:r[2]>=60).map(r=>[r[0],r[2]])};
  }
  throw Error("未知实操项目");
}
function compareRows(a,b){
  const sorted=rows=>rows.map(row=>JSON.stringify(row)).sort().join("\n");
  return sorted(a)===sorted(b);
}
function runOnce(spec,sql) {
  const db=new SqlEngine({tables:{},views:{}});
  for(const t of spec.tables){
    db.db.tables[t.name.toLowerCase()]={...t,rows:t.rows.map(row=>Object.fromEntries(t.columns.map((c,i)=>[c.name,row[i]])))};
  }
  const result=db.execute(sql);
  if(!result.ok)return {ok:false,message:"请检查语句。"+result.error};
  let data=result.results[0];
  if(spec.verb==="CREATE TABLE"){
    const cols=db.getTable(spec.name)?.columns||[];
    const ok=cols.length===2 && cols.every((c,i)=>c.name.toLowerCase()===spec.fields[i] && /^int(eger)?$/i.test(c.type) && !!c.pk===(i===0));
    return {ok,message:ok?"表结构和主键都正确。":"核对表名、两列的顺序、类型以及主键位置。",data:{columns:["字段","类型","主键"],rows:cols.map(c=>[c.name,c.type,c.pk?"是":"否"])}};
  }
  if(spec.verb==="UPDATE")data=db.execute("SELECT id, stock FROM Book").results[0];
  if(spec.verb==="CREATE VIEW"){
    if(!db.getView(spec.name))return {ok:false,message:"没有找到题目要求的视图名。"};
    data=db.execute("SELECT * FROM "+spec.name).results[0];
  }
  if(!data?.rows)return {ok:false,message:"请检查返回列和表名。"};
  const ok=compareRows(data.rows,spec.expected);
  return {ok,data,message:ok?"结果符合要求。":`返回 ${data.rows.length} 行，目标为 ${spec.expected.length} 行。请核对结果值和列顺序。`};
}
export function gradeSql(id,v,text) {
  const spec=sqlSpec(id,v);
  const sql=text.trim().replace(/;\s*$/,"");
  const verb=spec.verb||"SELECT";
  if(!sql||sql.length>1000||sql.includes(";")||!new RegExp("^"+verb.replace(" ","\\s+")+"\\b","i").test(sql))
    return {ok:false,message:"请提交一条以 "+verb+" 开头的语句。"};
  const first=runOnce(spec,sql);
  if(!first.ok)return first;
  const other=runOnce(sqlSpec(id,v,true),sql);
  if(!other.ok)return {...first,ok:false,secondFailed:true,message:"本表结果正确，换一组数据时未通过。检查等号边界或写死的数值。"};
  return {...first,message:id==="create"?"字段与主键检查通过。":"样例和另一组数据都已通过。"};
}
