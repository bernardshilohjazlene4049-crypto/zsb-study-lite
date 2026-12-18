// 每组用两道题辨析容易混淆的条件。全部为站内原创，历史卷只作为设问方式参考。
export {tasks,pendingTasks,readTasks,practicalMatches,taskLink} from "./practical-data.js";
import {tasks,taskLink,pendingTasks} from "./practical-data.js";
import {readerTopics} from "./reader-topics.js";
import { extensions } from "./exam-extra.js";
export const areas = [
  { id:"c_language", name:"C 语言", group:"专业综合课", focus:"表达式、循环、数组、函数与指针", link:"c/notes.html", lab:"c" },
  { id:"network", name:"计算机网络", group:"专业综合课", focus:"通信、协议分层、子网、局域网与网络应用", link:"wl/index.html" },
  { id:"database", name:"数据库", group:"专业综合课", focus:"数据建模、约束、SQL 查询、事务日志与数据库对象", link:"study/lab.html?lang=sql", lab:"sql" },
  { id:"web_design", name:"网页设计与制作", group:"技能考核", focus:"站点文件、HTML 元素、表单与 CSS 布局", link:"wy/index.html", lab:"html" },
  { id:"office", name:"应用文档与数据处理", group:"技能考核", focus:"文档编排、表格计算、数据处理和演示", link:"jsj/index.html" },
  { id:"computer_basics", name:"计算机应用基础", group:"公共课", focus:"系统、Windows 10、Office 2016 与网络基础", link:"jsj/index.html" },
  { id:"math", name:"数学", group:"公共课", focus:"极限、一元微积分、向量与多元微积分", link:"gs/index.html" },
  { id:"english", name:"英语", group:"公共课", focus:"词汇语法、阅读、翻译与应用文写作", link:"yy/index.html" }
];
const one = (text, answer, b, c, why) => ({text, choices:[answer,b,c], answers:[answer], why});
const multi = (text, answers, rest, why) => ({text, choices:[...answers,...rest], answers, why});
const fill = (text, answer, why) => ({text, answers:[answer], why});
const pair = (id, area, title, rule, a, b) => ({id,area,title,rule,questions:[a,b]});
export const pairs = [
  pair("divide","c_language","类型转换与整除","先标出转换发生在哪一步。赋值给浮点变量也无法找回整除已经丢掉的小数。",
    one("int a=7, b=2;\nprintf(\"%.1f\", (double)(a/b));\n输出什么？","3.0","3.5","4.0","先算 7/2，两边都是 int，得到 3。再转成 double 并保留一位小数。"),
    one("int a=7, b=2;\nprintf(\"%.1f\", (double)a/b);\n输出什么？","3.5","3.0","4.0","这次先转换 a，除法按浮点数规则计算，7.0/2 得 3.5。")),
  pair("loop","c_language","循环中的跳转","遇到 continue 时划掉本轮余下语句，遇到 break 时划掉剩余所有轮次。",
    fill("int s=0;\nfor(int i=1;i<=5;i++){\n  if(i==3) continue;\n  s+=i;\n}\n循环结束时 s 为多少？","12","跳过 3 后仍然累加 4 和 5，所以得到 1+2+4+5。"),
    fill("int s=0;\nfor(int i=1;i<=5;i++){\n  if(i==3) break;\n  s+=i;\n}\n循环结束时 s 为多少？","3","i 到 3 时退出循环，只有 1 和 2 计入总和。")),
  pair("array","c_language","数组和指针偏移","画出数组下标，从指针当前指向的位置数格子，最后再取值。",
    fill("int a[]={2,5,9,14};\nint *p=a+1;\n表达式 *(p+2) 的值是多少？","14","p 指向 a[1]，向后两个元素得到 a[3]。"),
    fill("int a[]={2,5,9,14};\nint *p=a+1;\n表达式 *p+2 的值是多少？","7","先取出 a[1] 的值 5，然后做数值加法。")),
  pair("subnet","network","IPv4 子网与广播地址","先求地址块大小，再找包含目标地址的那一段。网络地址取段首，广播地址取段尾。",
    fill("主机地址为 192.0.2.142/27。所在子网的网络地址最后一个字节是多少？","128","每块有 32 个地址，142 落在 128 至 159 之间。段首为 128。"),
    fill("主机地址为 192.0.2.142/27。所在子网的广播地址最后一个字节是多少？","159","段首 128 加上 31 得到 159。158 是最后一个可用主机号对应的末字节。")),
  pair("layers","network","网络设备与转发依据","先分清同一局域网内转发和跨网段转发，再找该层使用的目的地址。",
    one("标准二层交换机收到已知单播帧，查转发表决定出端口时主要依据什么？","目的 MAC 地址","目的 IP 地址","源 MAC 地址","二层交换机学习源 MAC，按目的 MAC 查表转发。"),
    one("路由器做普通 IPv4 单播路由查找，主要用哪项信息匹配前缀？","目的 IP 地址","源 MAC 地址","目的端口号","路由器按目的 IP 做最长前缀匹配。端口号用于区分传输层应用。")),
  pair("protocol","network","应用与传输协议","区分业务目的和传输方式。协议名称要对应题干要求的那一步。",
    one("浏览器需要把主机名解析为地址，且本机没有缓存。通常首先使用哪种服务完成解析？","DNS","HTTP","SMTP","DNS 负责域名解析。HTTP 获取网页，SMTP 用于发送邮件。"),
    one("浏览器已有服务器地址，通过明文 HTTP/1.1 请求页面。请求报文属于哪种应用层协议？","HTTP","DNS","TCP","HTTP 定义请求和响应。TCP 在这里承担传输工作。")),
  pair("keys","database","关系模型与完整性","先问约束作用于本表自身，还是要求另一张表中已有对应记录。默认值不能保证唯一性。",
    one("学生表 Student 的 sid 必须非空且唯一，用它标识每位学生。应定义为哪种键？","主键 PRIMARY KEY","外键 FOREIGN KEY","普通索引","主键保证非空和唯一。普通索引不要求唯一。"),
    one("选课表中的 sid 必须引用 Student 中已有的学号。负责校验这种引用的是哪种约束？","外键 FOREIGN KEY","唯一约束 UNIQUE","默认值 DEFAULT","外键维护参照完整性。非空还应另设 NOT NULL。")),
  pair("group","database","SQL 分组筛选","给条件标上生效时间。先筛原始记录，再按列分组，最后筛选汇总结果。",
    fill("在下列 SQL 的空白处填一个关键字，只把及格记录计入各班人数。\nSELECT class, COUNT(*) FROM Exam\n___ score >= 60 GROUP BY class","WHERE","及格是对每条记录的要求，所以在 GROUP BY 之前按行筛选。"),
    fill("在空白处填一个关键字，只保留平均分至少 80 的班级。\nSELECT class, AVG(score) FROM Exam\nGROUP BY class ___ AVG(score) >= 80","HAVING","平均分在分组后才产生。HAVING 过滤组，不能在这里用 WHERE。")),
  pair("join","database","连接查询与空值计数","先列出连接后的行，再决定数整行还是数非空字段。",
    fill("Student 有甲、乙两人，Enroll 只有甲的两条记录。按学号做 Student LEFT JOIN Enroll 后，COUNT(*) 是多少？","3","左连接保留乙。甲两行加乙的一行，共三行。"),
    fill("Student 有甲、乙两人，Enroll 只有甲的两条记录。按学号左连接后，COUNT(Enroll.sid) 是多少？","2","乙的 Enroll.sid 是 NULL，按列计数会排除这个空值。")),
  pair("objects","database","视图、存储过程与触发器","判断对象由查询访问、由调用者显式执行，还是由数据变更自动触发。",
    one("希望反复查询一个由 SELECT 定义的虚拟表，只展示学号和班级。应建立什么？","视图","触发器","普通索引","视图给查询结果提供可复用的表接口。索引主要服务于检索。"),
    one("希望在成绩表发生更新时，由数据库自动执行一段记录变更的逻辑。哪种对象最直接？","触发器","视图","只供手动调用的存储过程","更新事件可触发 DML 触发器。存储过程本身没有绑定这个更新事件。")),
  pair("model","database","E-R 图与关系设计","看同一实体在对端能匹配几个实例。多对多联系通常单独建表，联系自身的属性也放在该表。",
    one("一个班可以有多名学生，每名学生只属一个班。由班级到学生是哪种联系？","一对多","多对多","一对一","班级一端能对应多名学生，一个学生只对应一个班。可以把班号作为外键放入学生表。"),
    one("每名学生可选多门课，每门课有多名学生。每人每课只有一个成绩，应将成绩放在哪里？","选课表，按学号和课程号确定","学生表，每人一行","课程表，每课一行","同一学生在不同课程上的成绩可能不同。成绩依赖学生和课程的组合，单独一端无法确定它。")),
  pair("storage","database","数据文件与事务日志","区分保存表中实际记录的文件和记录修改过程、支持恢复的文件。日志不能替代完整备份。",
    one("SQL Server 中，表和索引的数据页通常存放在哪类文件中？","数据文件","事务日志文件","查询脚本文件","数据文件承载数据库对象的数据页。脚本只保存指令文本。"),
    one("SQL Server 异常停止后重启，需要识别并撤销尚未提交的更新。主要依据哪类记录？","事务日志记录","列的默认值","视图定义","日志记录事务改动及其状态，恢复时可重做或撤销相应操作。默认值不记录更新历史。")),
  pair("check","database","表约束与默认值","先看题目要求自动补值，还是拒绝不合法的值。非空、范围和唯一性是不同要求。",
    one("成绩列已设为 NOT NULL。还要拒绝 0 至 100 以外的数值，应增加哪一项？","CHECK (score BETWEEN 0 AND 100)","DEFAULT 0","UNIQUE (score)","范围检查会排除负数和大于 100 的值。唯一约束反而会拒绝同分学生。"),
    one("新增一行时，如果 INSERT 未指定学分列，希望系统自动填入 2。该列应设置什么？","DEFAULT 2","CHECK (credit = 2)","UNIQUE","省略列时可使用默认值。检查约束只校验传入值，不负责生成值。")),
  pair("proc","database","存储过程与执行语句","看语句的动作。SQL Server 里 CREATE 定义对象，ALTER 修改已有定义，EXEC 调用过程。",
    fill("SQL Server 中已存在存储过程 dbo.ListCourse。只修改其定义，在空白处填一个关键字。\n___ PROCEDURE dbo.ListCourse AS SELECT title FROM Course","ALTER","对已有过程使用 ALTER PROCEDURE。CREATE 用于创建新过程。"),
    one("SQL Server 中已有无参数存储过程 dbo.ListCourse。哪条语句会调用它？","EXEC dbo.ListCourse","SELECT * FROM dbo.ListCourse","DROP PROCEDURE dbo.ListCourse","EXEC 调用存储过程。表和视图用 FROM 查询，DROP 会移除对象。")),
  pair("paths","web_design","站点目录与相对路径","从当前文件所在的目录出发。每个 ../ 向上一层，再逐层进入目标目录。",
    one("站点内有 pages/list.html 和 images/logo.png。由 list.html 引用图片，正确的相对路径是哪一个？","../images/logo.png","images/logo.png","../../images/logo.png","从 pages 返回站点根目录一次，再进入 images。"),
    one("站点内有 pages/news/list.html 和 images/logo.png。由 list.html 引用图片，应写哪个相对路径？","../../images/logo.png","../images/logo.png","./images/logo.png","先从 news 返回 pages，再从 pages 返回根目录，共两层。")),
  pair("form","web_design","表单提交与标签关联","label 的 for 对应控件 id，表单提交的字段名由 name 给出。",
    fill('已知 <input id="city" name="place" value="鞍山">。关联该输入框的 label，其 for 属性应填什么？','city','for 需要引用页面中该控件的 id。'),
    fill('已知 <input id="city" name="place" value="鞍山">。正常提交时，这个字段的键名是什么？','place','按 name=value 提交，键名为 place，值为鞍山。')),
  pair("box","web_design","CSS 盒模型","先看 box-sizing，再判断左右内边距和边框是否已经计入 width。题目不含外边距。",
    fill("width: 200px; padding: 10px; border: 2px solid; box-sizing: content-box;\n边框盒总宽度是多少像素？","224","内容宽度 200，左右各加 10 和 2，合计 224。"),
    fill("width: 200px; padding: 10px; border: 2px solid; box-sizing: border-box;\n边框盒总宽度是多少像素？","200","指定的 200 已含内边距和边框，内容宽度为 176。")),
  pair("merge","office","文档批量编排","先圈出变化的对象。收件人信息来自数据源，章节格式由样式控制，目录依赖标题级别。",
    one("要给 80 名学生发通知，正文相同，姓名和座位号来自表格。哪项功能适合批量生成？","邮件合并","修订","分栏","将通知作为主文档，连接名单，插入姓名和座位号合并域，再预览合并。"),
    one("要让长文档中同一级标题统一变更字体，且以后能生成分级目录。优先使用哪项功能？","标题样式","邮件合并","手动插入分页符","先为标题应用相应级别的样式，修改该样式即可批量调整。")),
  pair("sheet","office","表格汇总与筛选","分清选出记录和计算结果。条件函数的第一个参数是条件区域，求和区域要与它逐行对齐。",
    one("A2:A21 为班级，B2:B21 为分数。要算一班总分，哪条公式合适？",'=SUMIF(A2:A21,"一班",B2:B21)','=COUNTIF(A2:A21,"一班")','=SUM(B2:B21)',"条件列选班级，求和列选分数。COUNTIF 只能统计条数。"),
    one("A2:A21 为班级，B2:B21 为分数。一人一行，只统计一班人数，哪条公式合适？",'=COUNTIF(A2:A21,"一班")','=SUMIF(A2:A21,"一班",B2:B21)','=COUNT(B2:B21)',"条件计数返回符合班级要求的记录数，不累加分数。")),
  pair("slides","office","演示文稿中的动画与切换","先判断变化是在同一页内，还是出现在两页之间。",
    one("要让同一张幻灯片上的三个要点按点击顺序出现，应该设置什么？","对象动画与开始方式","幻灯片切换","页面大小","把效果绑定在段落或对象上，检查动画次序及开始方式。"),
    one("要让上一张幻灯片淡出后显示下一张，应该设置什么？","幻灯片切换","字符间距","段落动画","页与页之间用切换。对象动画只控制页内元素。")),
  pair("section","office","长文档中的分页和分节","分页改变内容起始页。分节允许前后两部分采用不同的纸张方向、页眉等设置。",
    one("在 WPS 文字中，下一章只需另起一页，纸张方向和页眉都不变。插入哪一个最直接？","分页符","分栏符","制表符","分页符强制后文移到下一页。连续输入空行在改动正文后很容易错位。"),
    one("WPS 文字中前后都是纵向正文，中间一整页宽表要单独横向。应怎样划分范围？","在宽表前后分别分节，只改中间节方向","表前后只分页，再改全文方向","用空格缩进表格","先把宽表置于独立节，再将方向应用于该节。只分页不能隔离页面方向。")),
  pair("pivot","office","筛选明细与分类汇总","先明确需要保留每一行，还是每个班只显示一项统计结果。再核对汇总字段采用求和、计数还是平均值。",
    one("成绩表含班级、姓名、分数三列。只显示二班分数低于 60 的人员明细，不删除其他行。最快用什么？","按班级和分数同时筛选","只按分数排序","对全表求平均值","筛选可暂时隐藏不符合条件的行，姓名等明细仍会保留。排序只改变顺序。"),
    one("成绩表含班级、姓名、分数三列。要按班级生成每班一行的平均分汇总，怎样设置数据透视表？","行字段为班级，值字段为分数并求平均值","行字段为姓名，值字段为班级并计数","行字段为班级，值字段为分数并求和","行字段决定分组，值字段决定统计对象。只拖入分数后还要检查汇总方式。")),
  pair("master","office","演示文稿的母版与版式","要统一多页共用元素，就检查母版及其适用范围。只改当前页的内容，可直接编辑该页。",
    one("WPS 演示的 20 张幻灯片都使用同一母版并显示母版图形。如何统一在右上角加校徽方便以后修改？","在共用母版中插入校徽","在第一页插入校徽","设置自动换片","共用元素放在母版上，同一母版下显示背景图形的页面可统一更新。"),
    one("WPS 演示中只有第 3 页需要一张班级合影，其他页面保持原样。最直接的操作是什么？","在普通视图的第 3 页插入图片","在共用母版上插入图片","对所有幻灯片应用图片背景","合影只属于第 3 页，直接在该页放置图片，避免影响其他页面。")),
  pair("excel","computer_basics","Excel 公式复制","先算目标和原单元格相差几行几列。$ 只固定紧跟它的列字母或行号。",
    one("在 Excel 2016 中把 D3 的公式 =B3*C3 复制到 E5。新公式是什么？","=C5*D5","=B5*C5","=B3*C3","向右一列、向下两行，两处引用都随之移动。仅改行号漏掉了横向位移。"),
    one("在 Excel 2016 中把 D3 的公式 =$B3*C$3 复制到 E5。新公式是什么？","=$B5*D$3","=$C5*D$5","=$B3*C$3","第一项锁定 B 列，行号变为 5。第二项锁定第 3 行，列移到 D。")),
  pair("bits","computer_basics","进制转换与位权","从小数点向两边标位置。左边最低位的权为 1，右边第一位的权为 1/2。",
    fill("二进制 10110 对应的十进制数是多少？","22","有 1 的位置对应 16、4 和 2，相加得 22。"),
    fill("二进制 10110.01 对应的十进制数是多少？","22.25","整数部分为 22。小数点后第二位为 1，增加 1/4。")),
  pair("system","computer_basics","Windows 快捷方式与源文件","先判断操作对象是文件还是指向它的链接。移除链接通常不会改变目标文件。",
    multi("Windows 10 桌面有指向本地文档的快捷方式。只删除快捷方式，哪些说法成立？",["原文档仍在","可以为原文档新建快捷方式"],["原文档内容被清空","原文档同时被删除"],"快捷方式保存访问路径。只删除它不会修改目标。"),
    one("把一个本地文档复制到新目录并保留原件。之后只编辑副本，原件会怎样？","内容保持不变","与副本同步改变","变成快捷方式","普通文件副本独立保存。题目没有同步软件或硬链接。")),
  pair("word","computer_basics","Word 视图与打印范围","把编辑位置与纸面输出分开，先确定题目要求操作的是窗口、页面还是打印范围。",
    one("Word 2016 中需要直接看到页边距和页脚的纸面布局。应切换到哪种视图？","页面视图","大纲视图","草稿视图","页面视图显示页眉、页脚及页边距，便于核对打印布局。"),
    one("Word 2016 中要打印第 2 页和第 5 至 7 页，页码连续且无分节，如何填写自定义页码范围？","2,5-7","2-7","2,5,7","逗号分隔不同区段，短横线连接连续页码。不要漏掉第 6 页。")),
  pair("limit","math","极限与可去间断","先看趋近时的表达式，再单独检查该点有没有定义。两者相等才满足该点连续。",
    fill("当 x 趋近于 2 时，(x²−4)/(x−2) 的极限是多少？","4","在 x≠2 时约去 x−2，剩下 x+2，趋近于 4。"),
    one("设 f(x) 在 x≠2 时为 (x²−4)/(x−2)，在 x=2 时取值 5。它在 x=2 处如何？","极限存在但不连续","连续","极限不存在","函数值 5 不改变极限 4。二者不相等，形成可去间断。")),
  pair("calculus","math","导数与定积分","先看问的是瞬时变化率还是区间累积量，分别使用导数和定积分。",
    fill("设 f(x)=3x²，求 f′(2)。","12","先求导得到 6x，再代入 2。"),
    fill("设 f(x)=3x²，求它在 [0,2] 上的定积分。","8","原函数可取 x³，上限值减下限值是 8−0。")),
  pair("partial","math","多元函数偏导","看清下标。对一个变量求偏导时，其他独立变量按常量处理。",
    fill("z=x²y+3y。在 (2,3) 处，z 对 x 的偏导数是多少？","12","对 x 求导得 2xy，3y 对 x 的导数是 0。"),
    fill("z=x²y+3y。在 (2,3) 处，z 对 y 的偏导数是多少？","7","对 y 求导得 x²+3，代入 x=2 得 7。")),
  pair("clause","english","英语从句中的关系词","先把先行词放回从句，判断缺的是宾语还是地点状语。",
    one("This is the library ___ we visited yesterday.","which","where","when","visit 是及物动词，缺少宾语。library 表示物，在所给选项中用 which。"),
    one("This is the library ___ we studied for the exam yesterday.","where","which","when","此处 study 表示学习，缺少地点状语，where 相当于 in which。")),
  pair("reading","english","短文阅读与条件定位","标出日期、例外条件和动作。开放时间、最后入场时间和停止服务时间可能不同。",
    one("The lab opens at 9 on weekdays. On Fridays it opens an hour later.\nWhen does it open on Thursday?","9:00","10:00","8:00","Thursday 适用工作日的一般规则，例外只在周五生效。"),
    one("The lab opens at 9 on weekdays. On Fridays it opens an hour later.\nWhen does it open on Friday?","10:00","9:00","8:00","Friday 触发第二句的例外条件。later 表示向后推一小时。")),
  pair("notice","english","通知中的时间表达","先辨认截止时间与起始时间，再核对动作及日期是否保留。",
    one("通知中写道 Please submit your form by Friday. 哪项翻译符合原意？","请最迟在周五提交表格。","请从周五开始提交表格。","请在周五之后提交表格。","by 引出截止时间，允许提前提交。"),
    one("通知中写道 You may submit your form from Friday onwards. 哪项翻译符合原意？","从周五起可以提交表格。","最迟在周五提交表格。","只可在周五提交表格。","from ... onwards 指从某时开始并延续下去。"))
];

pairs.push(...extensions(pair, one, multi, fill),...readerTopics);

// 一轮诊断只记录每个项目的首次作答。重练另算，不能回写首次判断。
export const diagnosticKey="zsb.exam.07.diagnosis.v1";
export const reportKey="zsb.exam.07.report.v1";
export function readDiagnosis(storage, name=diagnosticKey) {
  try {
    const data=JSON.parse(storage?.getItem(name)||"null");
    if(!Array.isArray(data?.plan)||data.plan.length!==areas.length||
       !Array.isArray(data.scores)||data.scores.length>areas.length||
       !data.scores.every(ok=>typeof ok==="boolean")) return null;
    if(name===reportKey && data.scores.length!==areas.length) return null;
    const valid=data.plan.every((q,i)=>[0,1].includes(q?.v) &&
      pairs.some(p=>p.id===q.id&&p.area===areas[i].id));
    return valid?data:null;
  } catch { return null; }
}
export function makeDiagnosis(progress) {
  const preferred={office:"copy",database:"group"};
  const plan=areas.map(a=>{
    const list=pairs.filter(p=>p.area===a.id);
    const rank=p=>{
      const row=progress[p.id];
      if([0,1].includes(row?.retry))return -1;
      return (row?.solved?.length||0)*2+(p.id===preferred[a.id]?0:1);
    };
    const p=list.sort((x,y)=>rank(x)-rank(y))[0], row=progress[p.id];
    const v=[0,1].includes(row?.retry)?row.retry:row?.solved?.length===1?1-row.solved[0]:0;
    return {id:p.id,v};
  });
  return {plan,scores:[]};
}

export const key = "zsb.exam.07.v1";
export function readProgress(storage, onError) {
  try {
    const result = JSON.parse(storage.getItem(key) || "{}");
    if (!result || typeof result !== "object" || Array.isArray(result)) throw new TypeError("记录格式异常");
    for (const {id} of pairs) {
      const row = result[id];
      if (row === undefined) continue;
      if (!row || typeof row !== "object" || Array.isArray(row)) throw new TypeError("考点记录异常");
      for (const field of ["tried","solved"]) {
        const ids = row[field];
        if (ids !== undefined && (!Array.isArray(ids) || ids.some(n=>n!==0 && n!==1))) {
          throw new TypeError("题目记录异常");
        }
      }
    }
    return result;
  } catch (error) { onError?.(error); return {}; }
}
// 错过的考点必须答对另一种问法才能出列。反复提交同一道题不算迁移。
export function updatePair(previous, variant, ok) {
  const old = previous || {};
  const solved = new Set(Array.isArray(old.solved) ? old.solved : []);
  if (ok) solved.add(variant);
  else solved.delete(variant);
  const retry = [0,1].includes(old.retry) ? old.retry : null;
  const pending = ok ? (retry === variant ? null : retry) : (retry ?? 1 - variant);
  return {...old, ...(ok && retry===variant?{reviewed:true}:{}), solved:[...solved], retry:pending, tried:[...new Set([...attempted(old),variant])],
    tries:(Number(old.tries)||0)+1, last:variant};
}
export function attempted(row) {
  const ids = [...(row?.tried || []), ...(row?.solved || []), row?.last];
  if ([0,1].includes(row?.retry)) ids.push(1 - row.retry);
  return [...new Set(ids.filter(id => id===0 || id===1))];
}
export function totals(list, progress) {
  return {
    done:list.reduce((sum,p)=>sum+attempted(progress[p.id]).length,0),
    passed:list.reduce((sum,p)=>sum+(progress[p.id]?.solved?.length||0),0),
    pending:list.filter(p=>[0,1].includes(progress[p.id]?.retry)).length
  };
}
// 相同的考点名可能同时有笔试和实操，分别去重后再合并计数。
export function trainingSummary(progress,practice){
  const written=totals(pairs,progress),lab=totals(tasks,practice);
  const pending=pendingTasks(practice)[0];
  const task=pending||tasks.find(t=>practice[t.id]?.solved?.length===1);
  let next=null;
  if(task){
    const row=practice[task.id];
    const v=pending?row.retry:1-row.solved[0];
    next={title:v?task.other:task.title,href:taskLink(task),area:task.area,due:!!pending};
  }
  return {done:written.done+lab.done,passed:written.passed+lab.passed,pending:written.pending+lab.pending,
    goal:2*(tasks.length+pairs.length),next};
}
export const duePairs = (progress) => pairs.filter(p => [0,1].includes(progress[p.id]?.retry));
export function examMatches(matcher) {
  return pairs.flatMap(p => {
    const a = areas.find(row => row.id === p.area);
    const info = [p.title, ...p.questions.flatMap(q=>[q.text,q.why]), a.name, a.group, "考纲练习", p.rule, p.area==="office" ? "WPS 办公 应用文档编辑与数据处理能力" : "",p.area==="database" ? "SQL Server" : ""];
    if (!info.some(matcher)) return [];
    return [{type:"example", subject:p.area, title:p.title, meta:a.name+" / 考纲练习", excerpt:"原创基础题与变式题 · 附考点讲义和错因", href:"study/exam.html#/"+p.area+"/"+p.id, score:40}];
  });
}
export function checkAnswer(q, values) {
  if (q.choices) return values.length === q.answers.length && q.answers.every(a => values.includes(a));
  let input = String(values[0] || "").normalize("NFKC").trim();
  const expected = q.answers[0];
  if (/^\d+(\.\d+)?$/.test(expected)) return /^\d+(\.\d+)?$/.test(input) && Number(input) === Number(expected);
  return /^[A-Z]+$/.test(expected) ? input.toUpperCase() === expected : input === expected;
}
