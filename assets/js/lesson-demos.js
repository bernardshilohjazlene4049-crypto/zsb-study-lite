// 输入范围和示例来自站内讲义。演示不读写答题记录。
const range=(name,min,max,step,value)=>({name,min,max,step,value});
const math="高等数学", c="C 语言",net="计算机网络",basic="计算机基础",web="网页设计";
const signed=n=>Number(n.toFixed(4));
import {visuals,mountVisual,rangeBar,syncRange} from "./room-lessons.js";
import {esc,icon,keepVisible,cardTitle} from "./room.js";
const tiles=(items,on)=>'<div class="demo-tiles">'+items.map((s,i)=>`<span class="${on(i)?"is-on":""}">${s}</span>`).join("")+'</div>';
const code=s=>`<code class="demo-code">${s}</code>`;
const demos={
  limit:[math,"极限存在，就连续吗？","在 x ≠ 2 时，f(x) = (x²−4)/(x−2)。试着改变 x = 2 处的函数值。",["左侧趋近","右侧趋近"],range("f(2)",0,7,1,5),(m,n)=>{
    const xs=[.1,.01,.001].map(d=>2+(m?d:-d));
    return [tiles(xs.map(x=>`${x}<br>↓<br>${signed(x+2)}`),()=>true),`极限为 4　·　${n===4?"连续":"不连续"}`,`约分后是 x + 2。两侧都趋近 4，${n===4?"恰好等于":"却不等于"}指定的函数值 ${n}。`];
  }],
  partial:[math,"只让一个变量动","z = x²y + 3y。固定 y = 3，拖动 x，再比较两种偏导。",["对 x 求偏导","对 y 求偏导"],range("x",-3,3,1,2),(m,n)=>[code(`(x, y) = (${n}, 3)<br>${m?"∂z/∂y = x² + 3":"∂z/∂x = 2xy"}`),`偏导数　${m?n*n+3:6*n}`,m?"对 y 求偏导时，x 是常量，3y 的导数是 3。":"对 x 求偏导时，y 是常量，3y 的导数是 0。"]],
  divide:[c,"什么时候转成浮点数？","将一个正整数除以 2。拖到奇数，更容易看出区别。",["先整除","先转换"],range("a",1,15,1,7),(m,n)=>[code(m?`(double)${n} / 2`:`(double)(${n} / 2)`),`输出　${(m?n/2:Math.floor(n/2)).toFixed(1)}`,m?"先把左操作数转成 double，执行浮点除法。":"两个整数先相除，小数部分丢失，再转成 double。"]],
  array:[c,"偏移指针，还是改变数值？","p 指向数组的第二个元素 a[1]，移动 k 看看括号的影响。",["*(p+k)","*p+k"],range("k",0,3,1,2),(m,n)=>{
    const list=[2,5,9,14,20],j=m?1:n+1;
    return [tiles(list.map((a,i)=>`a[${i}]<br>${a}`),i=>i===j),`结果　${m?5+n:list[j]}`,m?`先读取 a[1] 的值 5，再加 ${n}。`:`先移动 ${n} 个元素，再读取 a[${j}]。`];
  }],
  paths:[web,"相对路径要退几层？","图片放在站点根目录的 images 下。改变当前 HTML 文件的层数。",["嵌入图片","链接图片"],range("目录层数",0,3,1,1),(m,n)=>{
    const dirs=["pages/","news/","local/"].slice(0,n).join("");
    return [code(dirs+"list.html<br>images/logo.png"),`${m?"href":"src"}="${"../".repeat(n)}images/logo.png"`,`每个 ../ 回到上一级，先回退 ${n} 层再进入 images。`];
  }]
};

for(const [id,spec] of Object.entries(visuals)){
  if(id==="join")continue;
  demos[id]=[spec.subject,spec.title,spec.hint,spec.options,spec.slider,(m,n=spec.start)=>{
    const view=spec.view(m,n);
    return [view.body,view.summary,view.note];
  }];
}

// 两种条件放在同一例子里比较，第一列为按钮文字，后续依次为场景、结果与依据。
const cases={
  layers:[net,"同一个数据包会看哪个地址？",["交换机","帧到达二层交换机","查目的 MAC 地址","已学习到目的地址时，交换机按转发表选端口。"],["路由器","分组要跨网段转发","查目的 IP 地址","普通 IPv4 路由查询按目的地址匹配前缀。"]],
  protocol:[net,"输入网址之后发生什么？",["查地址","浏览器还不知道域名对应的地址","DNS · 解析主机名","先取得目标 IP 地址，才知道向哪里连接。"],["取页面","已知服务器地址，明文请求网页","HTTP · 请求资源","域名解析不负责传送网页正文。"]],
  form:[web,"id 和 name 各负责什么？",["点标签","&lt;input id='city' name='place' value='鞍山'&gt;","label 的 for 指向 city","标签通过 id 找到控件。"],["提交表单","&lt;input id='city' name='place' value='鞍山'&gt;","提交字段 place=鞍山","普通提交使用 name 作为字段名，值来自 value。"]],
  system:[basic,"桌面图标和文件是同一个吗？",["删快捷方式","桌面快捷方式 → 资料.docx","原文件仍在","移除的只是访问入口，可以重新创建。"],["改副本","资料.docx → 资料副本.docx","原文件内容不变","复制产生独立文件，编辑副本不改变原件。"]],
  word:[basic,"一份文件，选哪些页打印？",["连续页","打印第 3 至 6 页","3-6　共 4 页","连字符表示连续范围，两个端点都包含。"],["分散页","打印第 2 页和第 5 至 7 页","2,5-7　共 4 页","用英文逗号分隔不连续的页码或范围。"]],
  reading:["英语","哪一天有例外？",["Thursday","Open at 9 on weekdays. On Fridays we open one hour later.","周四 9:00","周四适用平日时间。不要见到 later 就加一小时。"],["Friday","Open at 9 on weekdays. On Fridays we open one hour later.","周五 10:00","周五命中例外条件，在 9 点基础上往后推一小时。"]],
  notice:["英语","最迟周五，还是周五起？",["by","Submit your form by Friday.","最迟周五提交","by 给出截止点，周四提交也符合要求。"],["from","Submit your form from Friday onwards.","从周五起提交","from 指明开始时间，周四还没有开始。"]],
  keys:["数据库","学号放在哪张表？",["学生表","Student(sid, name)","sid 作主键","每位学生只登记一次，学号唯一且非空。"],["选课表","Enroll(sid, cid)","sid 作外键","学生可以选多门课，sid 允许重复，但需引用已有学生。"]],
  objects:["数据库","查询还是自动记录？",["按需查询","每周查看库存不足的图书","视图","用命名查询表示符合条件的记录。"],["写入时触发","库存变化后自动记入历史","触发器","由数据修改事件触发，而非定时查询。"]],
  model:["数据库","联系改变，关系表如何变？",["班级与学生","一个班有多人，每人只在一个班","一对多","将班号作为外键放在学生表中。"],["学生与课程","一人多课，一课多人","多对多","单独建选课关系保存学号和课程号。"]],
  storage:["数据库","这份记录存在哪里？",["数据页","要读取表中保存的商品","数据文件","表、索引的数据页位于数据文件中。"],["异常恢复","要识别未提交的修改","事务日志","根据日志记录恢复和撤销。"]],
  check:["数据库","限制数值，还是补上缺省值？",["范围","成绩列非空，只能为 0 至 100","CHECK (score BETWEEN 0 AND 100)","检查范围时包含 0 和 100。"],["缺省","新增记录未指定学分","DEFAULT 2","没有提供该列时使用默认值，显式写 NULL 是另一回事。"]],
  proc:["数据库","修改还是执行存储过程？",["改定义","已有过程 dbo.Report","ALTER PROCEDURE dbo.Report …","修改过程体用 ALTER。"],["运行","已有无参数过程 dbo.Report","EXEC dbo.Report","已经定义好，只需要调用。"]],
  normal:["数据库","依赖关系变了，范式怎么变？",["部分依赖","键是学号与课号，姓名只依赖学号","满足 1NF，未满足 2NF","假定字段值原子。姓名只依赖组合键的一部分。"],["传递依赖","学号 → 院号 → 院名，唯一候选键是学号","满足 2NF，未满足 3NF","不存在部分依赖，但院名通过非键属性院号传递依赖学号。"]],
  subquery:["数据库","名单里有空值会怎样？",["NOT IN","学号 7，黑名单为 2 和 NULL","查询不返回 7","与 NULL 比较得到未知，WHERE 不保留未知值。"],["NOT EXISTS","按学号与黑名单 2、NULL 逐行匹配","查询返回 7","不存在等于 7 的匹配行。"]],
  index:["数据库","索引需要限制重复吗？",["加速查询","同一学号有多条成绩","普通索引","单列唯一会阻止第二门课程的记录。"],["限制重复","同一学生同一场次只允许一次报名","联合唯一索引","约束学号和场次的组合。"]],
  ddl:["数据库","增加列还是改数据？",["加列","Book 表还没有 stock 列","ALTER TABLE Book ADD stock INT","先修改表结构。"],["更新行","把 7 号图书现有库存改成 12","UPDATE Book SET stock=12 WHERE id=7","已有列只改值，条件限制在目标行。"]],
  filegroup:["数据库","哪种文件属于文件组？",["主文件","Main.mdf","PRIMARY","主数据文件位于主文件组。"],["日志文件","Main.ldf","不属于文件组","文件组组织数据文件。"]],
  viewedit:["数据库","改动能写回哪里？",["原始列","SELECT id, price FROM Book","price 可直接对应原列","简单单表视图且有权限、无其他限制时可更新。"],["汇总列","SELECT AVG(price) FROM Book","均价不能直接回写","一个目标均价不能唯一决定每本书的单价。"]],
  triggerrows:["数据库","更新前后分别查哪张表？",["旧值","UPDATE 将库存从 15 改为 12","deleted 中为 15","UPDATE 触发器可读取原行。"],["新值","UPDATE 将库存从 15 改为 12","inserted 中为 12","新值减旧值是 −3。多行时按不变主键配对。"]],
  scoremean:["数据库","结果有几行？",["先过滤","A 班 40、90，B 班 70、80。去掉不及格者再保留均分至少 80 的班","1 行","A 班剩 90，B 班平均 75。"],["不过滤","A 班 40、90，B 班 70、80。只看整班均分是否至少 80","0 行","两个班均分分别为 65 和 75。"]],
  merge:["办公技能","同样一封通知，改什么？",["批量发信","80 份通知，每份姓名不同","邮件合并","从收件人数据源逐行读取姓名。"],["统一标题","一份长文档的各章标题字体一起变化","标题样式","修改样式后，引用它的段落同步更新。"]],
  slides:["办公技能","动的是对象还是页面？",["要点出现","同一页三行文字先后出现","对象动画","设置各对象的开始方式和顺序。"],["换页","淡出第一页，再进入第二页","页面切换","改页间过渡，检查换片时间。"]],
  section:["办公技能","什么时候要另起一节？",["另起一页","正文方向不变，下一章换页","分页符","只需控制起始位置。"],["局部横向","只有中间一页放宽表","前后分节","把宽表隔离成一节，单独更改方向。"]],
  pivot:["办公技能","保留明细还是生成汇总？",["找明细","查看二班低于 60 分的学生","筛选班级和成绩","保留符合条件的人员明细。"],["求平均","每个班只显示一行平均分","班级放行字段，分数求平均","每组返回一个统计值。"]],
  master:["办公技能","图片放在哪一层？",["全套课件","每页都要校徽，且使用同一母版","修改母版","检查所有版式是否显示母版图形。"],["仅一页","只在第三页加集体照","修改第三页","不要把单页内容放到母版。"]],
  import:["办公技能","00126 导入后为何变成 126？",["准考证号","00126","按文本导入 → 00126","编号中的前导零有意义。"],["库存数量","00126","按数值导入 → 126","数量用于计算，不需要保留前导零。"]],
  track:["办公技能","改稿处在哪个阶段？",["开始修改","后续增删需要留痕","打开修订","记录接下来的修改。"],["确认定稿","现有改动已审阅且全部采用","接受所有修订","隐藏标记只改变显示，不会接受更改。"]],
  field:["办公技能","目录要更新哪些内容？",["插图后","标题未变，仅页码后移","只更新页码","重算已有条目的位置。"],["新增小节","新加了标题 2","更新整个目录","重新收集目录层级和标题。"]],
  export:["办公技能","交付的文件要保留什么？",["继续编辑","三张表、公式和图表","XLSX 工作簿","保留表格结构和计算。"],["系统导入","一张表，只要逗号分隔的数据","CSV 文本","不保留多表结构和样式。"]],
  show:["办公技能","现场讲解还是静态阅读？",["备用页","常规放映跳过第 4 页","隐藏第 4 页","内容保留，可以再次取消隐藏。"],["静态阅读","对方只需查阅、打印","导出 PDF","无需保留动画。"]],
  sortrows:["办公技能","两个关键字谁优先？",["班级优先","甲 2 班 95，乙 1 班 81，丙 1 班 90","丙 → 乙 → 甲","先班级升序，同班成绩降序。"],["成绩优先","甲 2 班 95，乙 1 班 81，丙 1 班 90","甲 → 丙 → 乙","先成绩降序，高分在前。"]],
  subtotal:["办公技能","同一类报销算什么？",["求和","交通 12 元、交通 8 元","交通合计 20 元","相加每行的金额。"],["计数","交通 12 元、交通 8 元","交通共 2 笔","每个非空金额贡献 1。"]],
  chart:["办公技能","时间序列和占比怎样区分？",["走势","比较两家店全年逐月销量","两条折线","月份是横轴，两家店分别作为数据系列。"],["占比","分析一家店本月各品类占比","饼图只取各项明细","把合计也计入会使分母翻倍。"]]
};
for(const [id,[group,title,...items]] of Object.entries(cases)){
  demos[id]=[group,title,"先选出判断，再切换条件对照。这里的尝试不计入答题记录。",items.map(a=>a[0]),null,m=>{
    const [,body,answer,why]=items[m];return [code(body),answer,why];
  }];
}
export const demoMeta=Object.fromEntries(Object.entries(demos).map(([id,[label,,hint]])=>[id,[label,hint,0]]));
export const demoTitle=id=>demos[id]?.[1];
export const computeDemo=(id,mode,value)=>demos[id][5](mode,value);

export function mountDemo(node,id){
  if(visuals[id])return mountVisual(node,id);
  const [,title,,opts,slider,calculate]=demos[id];
  const options=cases[id]?.slice(2);
  let mode=0,value=slider?.value,selected=null;
  // 同一题的按钮顺序稳定，两种条件对照时不调换位置。
  const order=id.charCodeAt(id.length-1)%2?[1,0]:[0,1];
  const ask=options?`<div class="case-answers" role="group" aria-label="选择判断">${order.map((i,k)=>`<button type="button" data-predict="${i}"><span>${k?"B":"A"}</span>${esc(options[i][2])}</button>`).join("")}</div>`:"";
  node.innerHTML=`<section class="ex-live demo-panel" aria-label="${esc(title)}">
    <div class="room-card lesson-stage">
      <div class="lab-choices" role="group" aria-label="切换条件">${opts.map((opt,i)=>`<button type="button" data-mode="${i}">${esc(opt)}</button>`).join("")}</div>
      <div class="lab-body"></div>
      <div class="room-line"><b class="demo-label"></b><button type="button" class="room-subtle" data-reset>${icon("reset",17)} 重置</button></div>
      ${slider?rangeBar(slider,value):ask}
    </div>
    <div class="room-card lesson-answer" role="status" aria-atomic="true">
      <div class="lab-output"></div><p class="lab-note"></p>
    </div>
  </section>`;
  const q=s=>node.querySelector(s);
  function draw(){
    const [body,out,note]=calculate(mode,value);
    node.querySelectorAll("[data-mode]").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===mode)));
    q(".lab-body").innerHTML=body;
    q(".demo-label").textContent=slider?slider.name+" = "+value:"当前条件 · "+opts[mode];
    if(slider)syncRange(q("input"),value);
    if(options){
      const picked=selected!==null,ok=selected===mode;
      node.querySelectorAll("[data-predict]").forEach(b=>{
        const i=Number(b.dataset.predict);
        b.setAttribute("aria-pressed",String(i===selected));
        b.classList.toggle("case-wrong",selected===i&&!ok);
        b.classList.toggle("case-right",picked&&i===mode);
      });
      q(".lesson-answer").hidden=!picked;
      q(".lab-output").innerHTML=cardTitle(ok?"判断正确":"再看这个条件",icon(ok?"ok":"bulb",20))+`<strong>${esc(out)}</strong>`;
      q(".lab-note").textContent=note+(picked&&!ok?" 你选的判断适用于“"+opts[selected]+"”。":"");
    }else{
      q(".lab-output").textContent=out;
      q(".lab-note").textContent=note;
    }
  }
  if(slider)q("input").oninput=e=>{value=Number(e.target.value);draw();};
  node.onclick=e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.hasAttribute("data-reset")){mode=0;value=slider?.value;selected=null;}
    else if(b.hasAttribute("data-predict"))selected=Number(b.dataset.predict);
    else {mode=Number(b.dataset.mode);selected=null;}
    draw();
    keepVisible(q(options&&selected==null?".case-answers":".lesson-answer"));
  };
  draw();
}
