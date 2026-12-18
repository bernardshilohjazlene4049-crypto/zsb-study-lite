// 每组的两个任务分别判分。讲义与实操用同一考点 ID，实操记录单独保存。
const sql = (id,topic,title,other,keywords)=>({id,topic,title,other,keywords,area:"database"});
const office = (id,topic,title,other,keywords)=>({id,topic,title,other,keywords,area:"office"});
export const tasks=[
  sql("group","group","找出达标的班级","只统计及格学生","SQL 分组筛选 平均分 AVG WHERE HAVING"),
  sql("absent","subquery","谁还没交作业？","谁已经交过作业？","SQL NOT IN NOT EXISTS 相关子查询 空值 NULL 已交名单"),
  sql("join","join","查出每人借阅次数","列出未借书的学生","SQL 左连接 LEFT JOIN COUNT NULL"),
  sql("above","subquery","选出高于平均分的学生","找出低于平均分的学生","SQL 子查询 AVG"),
  sql("create","keys","建一张借阅表","建一张座位表","SQL 创建表 主键 CREATE TABLE PRIMARY KEY"),
  sql("update","ddl","只改一本书的库存","按条件补库存","SQL 修改记录 UPDATE SET WHERE"),
  sql("view","objects","创建及格名单视图","创建补考名单视图","SQL 创建视图 CREATE VIEW"),
  office("matrix","copy","批量计算金额","复制后引用哪格？","WPS 表格 Excel 跨行列填充 单价 件数 锁行 锁列 混合引用 D3 E5 C4"),
  office("hours","pivot","各组平均工时","各组记录笔数","WPS Excel 数据透视表 刷新 计数 平均值 工时 部门"),
  office("cards","merge","批量制作借阅证","按学号印制座位卡","Word WPS 文字 邮件合并 姓名 学号 编号 数据源 合并域"),
  office("sequence","slides","只单击一次","单击两次放映","PPT PowerPoint WPS 演示 动画顺序 上一动画之后 单击 标题 图片"),
  office("sum","sheet","算出交通支出","统计餐饮笔数","WPS Excel 条件汇总 SUMIF COUNTIF 表格 公式"),
  office("fill","copy","向下填充折后价","向右填充含税价","WPS Excel 填充 混合引用 锁行 锁列 表格"),
  office("sort","sortrows","按班级排成绩","按分数排名","WPS 多关键字 排序 表格"),
  office("total","subtotal","按类别汇总金额","按类别统计笔数","WPS 分类汇总 求和 计数 表格"),
  office("outline","field","给报告生成目录","调整目录层级","WPS 文字 Word 文档 样式 标题 目录 更新域"),
  office("page","section","让中间宽表横排","让封面单独横排","WPS 文字 Word 分节符 页面方向 文档排版"),
  office("logo","master","给整套幻灯片加校徽","只给封面加校徽","WPS 演示 PowerPoint 母版 幻灯片"),
  office("motion","slides","设置要点依次出现","让两页自动切换","WPS 演示 PowerPoint 动画 切换 幻灯片")
];
export const practiceKey="zsb.exam.07.practical.v1";
export function readTasks(storage,onError) {
  try {
    const data=JSON.parse(storage.getItem(practiceKey)||"{}");
    if(!data||typeof data!=="object"||Array.isArray(data))throw Error("记录格式异常");
    for(const task of tasks){
      const r=data[task.id];
      if(r===undefined)continue;
      if(!r||typeof r!=="object"||Array.isArray(r)||![undefined,null,0,1].includes(r.retry)||
        ![r.solved,r.tried].every(a=>Array.isArray(a)&&a.every(i=>i===0||i===1)))throw Error("实操进度异常");
    }
    return data;
  } catch(e){onError?.(e);return {};}
}
export const pendingTasks=state=>tasks.filter(t=>[0,1].includes(state[t.id]?.retry));
export const taskLink=t=>"#/task/"+t.id;
export function practicalMatches(match){
  return tasks.filter(t=>[t.keywords,t.title,t.other,t.area==="office"?"办公技能":"数据库","实操"].some(match))
    .map(t=>({type:"example",subject:t.area,title:t.title,meta:(t.area==="office"?"办公技能":"数据库")+" / 实操",
      excerpt:"原创实操 · "+t.title+"，换条件再练「"+t.other+"」",href:"study/exam.html"+taskLink(t),score:42}));
}
