import {icon,esc,cardTitle,keepVisible} from "./room.js";
import {connection,joinRows} from "./room-preview.js";
import {sqlSpec} from "./practical-sql.js";

// 图、算式与文字共用同一份状态。互动讲义只用于推演，不写入练习成绩。
const modeButtons=(options,mode)=>`<div class="lab-choices" role="group" aria-label="切换条件">${options.map((name,i)=>
  `<button type="button" data-mode="${i}" aria-pressed="${mode===i}">${name}</button>`).join("")}</div>`;
const signed=n=>String(n).replace("-","−");
const fmt=n=>n<0?"("+signed(n)+")":String(n);
const equation=(title,expr,value)=>`<div class="lesson-equation">
  <div><h3>${title}</h3><div class="lesson-expression">${expr}</div></div><b>${value}</b></div>`;
const reset=`<button type="button" class="room-tool" data-reset aria-label="重置示例" title="重置示例">${icon("reset",18)}</button>`;
const at=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export function rangeBar(config,n){
  const {min,max,name,step}=config;
  return `<div class="lesson-range"><span>${signed(min)}</span>
    <input type="range" min="${min}" max="${max}" step="${step}" aria-label="${esc(name)}" value="${n}" style="--pc:${(n-min)*100/(max-min)}%">
    <span>${max}</span></div>`;
}
export function syncRange(el,value){
  el.value=String(value);
  el.style.setProperty("--pc",((value-Number(el.min))*100/(Number(el.max)-Number(el.min)))+"%");
}
function calculus(m,n){
  const x=t=>165+60*t,y=t=>195-30*t*t;
  const px=x(n),py=y(n),bx=at(px-36,12,238),by=py-50;
  const val=m?n**3:6*n,label=m?"定积分":"切线斜率";
  const tangent=t=>py-60*n*(t-n);
  const curve="M15 7.5 Q165 382.5 315 7.5";
  const area=`M165 195 Q${x(n/2)} 195 ${px} ${py}V195Z`;
  const graph=`<svg class="demo-plot" role="img" aria-label="抛物线 y 等于 3 x 平方。x 等于 ${n}，${label}等于 ${val}" viewBox="0 0 330 222">
    <defs>
      <linearGradient id="room-plot"><stop stop-color="#b299ff"/><stop offset="1" stop-color="#5b32ff"/></linearGradient>
      <linearGradient id="room-shade" x2="0" y2="1"><stop stop-color="#aa88ff" stop-opacity=".26"/><stop offset="1" stop-color="#9b82ff" stop-opacity=".035"/></linearGradient>
      <clipPath id="room-window"><rect x="12" y="6" width="306" height="191"/></clipPath>
      <pattern id="room-grid" width="30" height="30" x="15" y="15" patternUnits="userSpaceOnUse"><path d="M0 30V0H30" stroke="#d9dce9" stroke-width="1" fill="none"/></pattern>
    </defs>
    <rect x="12" y="8" width="306" height="187" fill="url(#room-grid)"/>
    <path d="M9 195H322l-4-3m4 3-4 3M165 198V8l-3 4m3-4 3 4" fill="none" stroke="#979eae"/>
    <path d="${curve}V195H15Z" fill="url(#room-shade)"/>
    ${m?`<path d="${area}" fill="#9963ff" opacity=".4"/>`:""}
    <path d="${curve}" stroke="url(#room-plot)" fill="none" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M${px} ${py}V195" stroke="#7b52f7" stroke-width="1.4" stroke-dasharray="${m?"none":"4 4"}"/>
    ${m?"":`<path clip-path="url(#room-window)" d="M${px-58} ${tangent(n-58/60)}L${px+58} ${tangent(n+58/60)}" stroke="#ee7810" stroke-width="2.6" stroke-linecap="round"/>`}
    <g text-anchor="middle" font-size="13" fill="#525d71">${[-2,-1,0,1,2].map(i=>`<text x="${x(i)}" y="215">${signed(i)}</text>`).join("")}<text x="320" y="214" font-style="italic">x</text></g>
    <text x="${n<0?217:48}" y="43" font-family="Georgia,serif" font-style="italic" font-size="20" fill="#5436cd">y = 3x²</text>
    <g fill="#6944ec"><circle cx="${px}" cy="${py}" r="17" opacity=".17"/><circle cx="${px}" cy="${py}" r="8" stroke="white" stroke-width="3"/>
      <rect x="${bx}" y="${by}" width="80" height="30" rx="15"/></g>
    <text x="${bx+40}" y="${by+20}" font-size="14" fill="white" font-weight="625" text-anchor="middle">x = ${signed(n)}</text>
  </svg>`;
  const expr=m?`∫<sub>0</sub><sup>${signed(n)}</sup> 3x² dx = ${fmt(n)}³ − 0³`:`f′(${signed(n)}) = 6 × ${fmt(n)}`;
  const note=m?n<0?`上限小于下限，定积分为负。紫色区域的面积是 ${Math.abs(val)}。`:
    n===0?"上下限相同，区间长度为 0，定积分也为 0。":"3x² 的一个原函数是 x³。把上下限分别代入，再相减。":
    n===0?"切点在原点，切线水平，斜率为 0。":`f′(x) = 6x。切线向右${n<0?"下降":"上升"}，越靠近原点，斜率的绝对值越小。`;
  return {body:graph,out:equation(label,expr,signed(val)),note,caption:"x = "+signed(n),summary:label+" "+val};
}

function loop(m,n){
  const op=m?"break":"continue",all=[1,2,3,4,5,6],kept=all.filter(i=>m?i<n:i!==n);
  const sum=kept.reduce((a,b)=>a+b,0);
  const listing=`<div class="loop-source" lang="en" aria-label="循环代码">
    <div><i>1</i><b>for</b> (i = 1; i &lt;= 6; i++) {</div>
    <div><i>2</i>  <b>if</b> (i == <em>${n}</em>) <strong>${op}</strong>;</div>
    <div><i>3</i>  s += i;</div><div><i>4</i>}</div></div>`;
  const steps=all.map(i=>{
    const active=i===n;
    const label=active?m?"退出":"跳过":kept.includes(i)?"+"+i:"未执行";
    return `<button type="button" aria-label="第 ${i} 轮触发 ${op}" data-step="${i}" aria-pressed="${active}" class="${m&&i>n?"step-off":""}">
      <b>${i}</b><span>${label}</span></button>`;
  }).join("");
  const note=m?`第 ${n} 轮在加法之前退出。${n===1?"还没加过任何数，s 仍为 0。":"只累加到 "+(n-1)+"。"}`:
    `第 ${n} 轮跳过加法，接着执行 i++。${n===6?"随后 i 为 7，循环结束。":"下一轮从 "+(n+1)+" 继续。"}`;
  return {body:listing,interaction:cardTitle("逐轮跟踪","<small>点选轮次 · 初始值 s = 0</small>")+`<div class="lesson-steps">${steps}</div>`,
    out:`<div class="lesson-sum"><code>${kept.join(" + ")||"0"}</code><b>${sum}</b></div>`,summary:`s = ${sum}`,note,caption:`i = ${n}`};
}

export function subnetBounds(n){
  const size=2**(32-n),start=Math.floor(142/size)*size;
  return {size,start,end:start+size-1};
}
function subnet(m,n){
  const {size,start,end}=subnetBounds(n);
  const point=(142-start+.5)/size*100;
  const ticks=Array.from({length:size},(_,i)=>`<i class="${i+start===142?"host":i===0||i===size-1?"edge":""}"></i>`).join("");
  const body=`<div class="net-labels"><span>${start}</span><span>${end}</span></div>
    <div class="net-bar" aria-hidden="true" style="--marker:${point}%;--gutter:${size>=128?0:size===64?1:3}px">
      <b>142</b>${ticks}</div>
    <div class="net-legend"><span>网络与广播</span><span>可用主机</span><span>当前主机</span></div>`;
  const rows=[["网络地址","192.0.2."+start],["广播地址","192.0.2."+end],["可用主机范围",`192.0.2.${start+1} – 192.0.2.${end-1}`]];
  const out=equation("可用主机地址数",`2<sup>${32-n}</sup> − 2 = ${size-2}`,size-2)+
    `<div class="net-rows">${rows.map(([a,b],i)=>`<div class="room-line${m===i?" room-strong":""}"><span>${a}</span><span>${b}</span></div>`).join("")}</div>`;
  return {body,out,summary:rows[m][1],caption:"/"+n,note:m?`起点 ${start} 加上块长 ${size} 再减 1，广播地址的末字节为 ${end}。`:
    `块长为 ${size}。把 142 除以 ${size}，商向下取整再乘回块长，得到起点 ${start}。`};
}
function box(m,n){
  const width=m?200:204+2*n,content=m?196-2*n:200;
  const body=`<div class="box-example" style="--size:${width/264*100}%;--inset:${100*n/264}%">
      每侧边框 2 px<div class="box-border"><span>内边距 ${n} px</span>
        <div>内容区　${content} px</div></div></div>
      <div class="box-measure" style="width:${width/264*100}%">${width} px</div>`;
  return {body,out:equation("边框盒宽度",m?`${content} + 2 × (${n} + 2)`:`200 + 2 × (${n} + 2)`,width+" px"),
    caption:n+" px",summary:width+"px",note:m?`200 px 已包含内边距和边框。内边距增大时，内容区变窄，现在剩 ${content} px。`:
    "content-box 只限定内容区宽度。左右两边都要加上内边距和边框。"};
}

function bits(m,n){
  const weights=[16,8,4,2,1],fraction=m ? .25 : 0;
  const binary=v=>v.toString(2).padStart(5,"0")+(m?".01":"");
  const sum=weights.filter(w=>w&n);
  if(m)sum.push(.25);
  const candidate=weights.find(w=>!(w&n))||1,other=n^candidate;
  const toggle=candidate&n?"熄灭":"点亮";
  const body=`<div class="bit-readout"><div><b>${binary(n)}</b><small>二进制</small></div>${icon("arrow",23)}
    <div><b>${n+fraction}</b><small>十进制</small></div></div>
    <div class="bit-controls">${weights.map(w=>`<button type="button" data-bit="${w}" aria-pressed="${!!(w&n)}" aria-label="切换位权 ${w}">
      <b>${w&n?1:0}</b><span>${w}</span></button>`).join("")}</div>
    <div class="lesson-sum">位权之和<span>${sum.join(" + ")||"0"} = ${n+fraction}</span></div>`;
  const show=(v,label)=>`<div class="room-line"><small>${label}</small><code>${binary(v)}</code><b>${v+fraction}</b></div>`;
  const out=cardTitle(`再${toggle} ${candidate} 这一位`,icon("bulb",18))+
    `<div class="bit-example">${show(n,"现在")}${show(other,toggle+"后")}</div>`;
  return {body,out,summary:binary(n)+"₂ = "+(n+fraction),caption:"整数部分 "+n,note:m?
    "小数点后第二位点亮，位权为 2⁻²，所以再加 0.25。":"只有值为 1 的位参与求和。切换任意一位，看看十进制数改变了多少。"};
}
const words=["which","where","when"];
function clause(m,n,answer){
  const chosen=Number.isInteger(answer),ok=answer===m;
  const verb=m?"studied":"visited",part=m?"地点状语":"宾语";
  const body=`<p class="sentence" lang="en">This is the library <strong class="${chosen&&!ok?"try-again":""}">${words[answer]||"____"}</strong> we <u>${verb}</u> yesterday.</p>
    <p class="sentence-zh">${m?"这就是我们昨天学习的图书馆。":"这就是我们昨天参观的图书馆。"}</p>
    <div class="word-buttons">${words.map((w,i)=>`<button type="button" data-word="${i}" aria-pressed="${answer===i}">${w}</button>`).join("")}</div>`;
  const out=cardTitle("还原从句",`<small class="room-strong">缺${part}</small>`)+
    `<div class="clause-parts">${[["we","主语"],[verb,"谓语"],[m?"in the library":"the library",part]].map(([word,role])=>`<div><span lang="en">${word}</span><small>${role}</small></div>`).join("")}</div>`;
  const reason=m?"we studied 已有主语和谓语。表示学习地点，用 where 或 in which。":"visited 后缺参观的对象。这里可用 which 或 that，也可省略关系代词。";
  const note=!chosen?"点选一个关系词，先看它替代的是哪部分。":ok?"选对了。"+reason:
    (answer===2?"when 表示时间。":answer===1?"where 不能充当 visited 的宾语。":"which 前还需要介词 in 才能表示地点。")+reason;
  return {body,out,note,summary:words[m]+" · "+part,caption:chosen?ok?"正确":"再试一次":"选择关系词"};
}
function join(m,student=2){
  const [people,loans]=sqlSpec("join",0).tables;
  const rows=joinRows(people.rows,loans.rows);
  const counts=rows.map(r=>m?r.lids.length:r.rows),total=counts.reduce((a,b)=>a+b,0);
  const body=connection(rows,student,m,0);
  const out=`<table class="join-counts" aria-label="每名学生的${m?"借阅次数":"连接行数"}">
      <tbody>${counts.map((count,i)=>`<tr><th scope="row">学号 ${rows[i].sid}</th><td>${count}</td></tr>`).join("")}</tbody>
    </table><div class="lesson-sum">${m?"合计借阅次数":"合计连接行数"}<b>${total}</b></div>`;
  return {body,out,summary:"合计 "+total,caption:"按 sid 左连接",note:m?"3 号同学的记录还在。右表的借阅编号为 NULL，按这一列计数得到 0。":
    "左连接保留 3 号同学。COUNT(*) 数连接结果里的整行，借阅编号为空也算 1 行。"};
}
export const visuals={
  calculus:{
    subject:"高等数学",title:"切线有多陡？",hint:"左右拖动切点，观察 <b>y = 3x²</b> 的切线斜率怎么变。",
    options:["切线斜率","定积分"],slider:{name:"x",min:-2,max:2,step:.25},start:1.5,view:calculus
  },
  subnet:{
    subject:"计算机网络",title:"子网边界在哪？",hint:"主机地址是 <b>192.0.2.142</b>。试着改变网络前缀长度。",
    options:["网络地址","广播地址"],slider:{name:"前缀长度",min:24,max:30,step:1},start:27,heading:"最后一个字节",view:subnet,below:true
  },
  loop:{
    subject:"C 语言",title:"哪一轮被跳过？",hint:"让 i 从 1 增加到 6。点选任意一轮，改变触发位置。",
    options:["continue","break"],start:3,view:loop
  },
  clause:{
    subject:"英语",title:"该填 where 吗？",hint:"先看从句缺什么成分。试着把 <b>the library</b> 放回句中。",
    options:["参观图书馆","在图书馆学习"],view:clause
  },
  bits:{
    subject:"计算机基础",title:"哪几位组成 22？",hint:"点亮二进制位，把对应的<b>位权</b>相加，观察十进制结果。",
    options:["整数","加上小数 .01"],start:22,view:bits
  },
  box:{
    subject:"网页设计",title:"盒子到底有多宽？",hint:"设宽度为 <b>200 px</b>，左右边框各 2 px。拖动滑块调整内边距。",
    options:["content-box","border-box"],slider:{name:"单侧内边距",min:0,max:30,step:2},start:16,view:box
  },
  join:{
    subject:"数据库",title:"谁没有借过书？",hint:"按学号做<b>左连接</b>。切换计数列，看看 3 号同学的结果。",
    options:["COUNT(*)","COUNT(l.lid)"],start:2,view:join
  }
};

export function mountVisual(container,id){
  const spec=visuals[id];
  let mode=0,value=spec.start,answer=null,drag=null;
  const tabs=modeButtons(spec.options,mode);
  const slider=spec.slider?rangeBar(spec.slider,value):"";
  const extra=id==="subnet"||id==="box";
  const cap=`<span class="demo-label room-strong"></span>`;
  container.innerHTML=`<section class="ex-live demo-panel visual-demo" aria-label="${spec.title}">
    <div class="room-card lesson-stage">
      ${spec.heading?cardTitle(spec.heading,extra?"<small>主机地址 .142</small>":cap):""}
      ${spec.below?"":tabs}
      <div class="lab-body"></div>
      ${extra?`<div class="room-line demo-slider-name"><span>${spec.slider.name}</span>${cap}</div>`:""}
      ${slider}
    </div>
    <div class="room-card lesson-answer">
      ${spec.below?tabs:""}
      <div class="lesson-extra"></div>
      <div role="status" aria-atomic="true"><div class="lab-output"></div><p class="lab-note"></p></div>
    </div>
    <div class="lesson-restart">${spec.heading||extra?"":cap}${reset}</div>
  </section>`;
  const get=s=>container.querySelector(s),body=get(".lab-body");
  const head=container.closest(".study-room").querySelector(".room-heading");
  const input=get('input[type="range"]');
  function draw(){
    const view=spec.view(mode,value,answer);
    if(id==="calculus"){
      head.querySelector("h2").textContent=mode?"定积分是多少？":spec.title;
      head.querySelector("p").innerHTML=mode?"固定下限 0，拖动<b>积分上限</b>，看看阴影面积和积分值怎么变。":spec.hint;
    }
    if(id==="loop"){
      head.querySelector("h2").textContent=mode?"循环在哪一轮结束？":spec.title;
      head.querySelector("p").innerHTML=`让 i 从 1 增加到 6。<br>在 <b>i = ${value}</b> 时执行 ${spec.options[mode]}。`;
    }
    if(id==="bits")head.querySelector("h2").textContent=`哪几位组成 ${value+(mode ? .25 : 0)}？`;
    container.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(mode===Number(b.dataset.mode))));
    if(input)syncRange(input,value);
    get(".demo-label").textContent=view.caption;
    body.innerHTML=view.body;
    get(".lesson-extra").innerHTML=view.interaction||"";
    get(".lab-output").innerHTML=view.out;
    get(".lab-note").textContent=view.note;
  }
  container.onclick=e=>{
    const b=e.target.closest("button");
    if(!b)return;
    if(b.hasAttribute("data-reset")){mode=0;value=spec.start;answer=null;}
    else if(b.hasAttribute("data-mode")){
      const next=Number(b.dataset.mode);
      if(next!==mode){
        mode=next;answer=null;
        if(id==="calculus")value=mode?2:spec.start;
      }
    }else if(b.hasAttribute("data-person"))value=Number(b.dataset.person);
    else if(b.hasAttribute("data-step"))value=Number(b.dataset.step);
    else if(b.hasAttribute("data-bit"))value^=Number(b.dataset.bit);
    else if(b.hasAttribute("data-word"))answer=Number(b.dataset.word);
    else return;
    draw();
    for(const key of ["step","bit","word","person"]){
      if(b.dataset[key]!=null)get(`[data-${key}="${b.dataset[key]}"]`).focus({preventScroll:true});
    }
    keepVisible(get(".lab-output"));
  };
  if(input)input.oninput=()=>{value=Number(input.value);draw();};
  if(id==="calculus"){
    // 指针留在容器上，重画曲线时拖动不会中断。滑杆同时保留键盘和读屏入口。
    const move=e=>{
      if(!drag||drag.pointer!==e.pointerId)return;
      const point=((e.clientX-drag.left)*330/drag.width-165)/60;
      const next=at(Math.round(point*4)/4,-2,2);
      if(next!==value){value=next;draw();}
    };
    body.addEventListener("touchstart",e=>{
      if(e.cancelable&&e.touches.length===1)e.preventDefault();
    },{passive:false});
    body.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      const {width,left}=get(".demo-plot").getBoundingClientRect();
      drag={pointer:e.pointerId,width,left};
      body.setPointerCapture(e.pointerId);
      move(e);
    };
    body.onpointermove=move;
    body.onpointerup=body.onpointercancel=body.onlostpointercapture=()=>{drag=null;};
  }
  draw();
}
