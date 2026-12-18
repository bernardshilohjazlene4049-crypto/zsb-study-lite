import {gradeSql} from "./practical-sql.js";
self.onmessage=({data:{id,v,sql}})=>{
  try { self.postMessage(gradeSql(id,v,sql)); }
  catch { self.postMessage({ok:false,message:"教学引擎无法处理这条语句，请按题目给出的字段和语法重试。"}); }
};
