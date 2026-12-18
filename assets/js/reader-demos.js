import {esc} from "./room.js";
import {groupRows} from "./room-preview.js";
import {sqlSpec} from "./practical-sql.js";
import {icon,btn,tool,pressed,segments,line,tip,face,textResult,badge,SQLlines} from "./reader-widgets.js";

const preview=(title,hint,body,topic)=>({title,hint,body,topic});
const slider=(name,n,mi,ma,label,step=1)=>`<input data-range="${name}" id="slider-${name}" type="range" aria-label="${esc(label)}" name="${name}" value="${n}" aria-valuetext="${name==='limit'?piNames[n]:name==='bits'?'/'+(24+n):String(n/2)}" min="${mi}" max="${ma}" step="${step}" style="--f:${100*(n-mi)/(ma-mi)}%">`;
const piNames=['0','π/3','π/2','2π/3','π','4π/3','3π/2','5π/3','2π'];
const multiples=[0,1/3,.5,2/3,1,4/3,1.5,5/3,2];
function waveData(x){
 const b=multiples[x.limit],up=Math.round((1-Math.cos(Math.PI*Math.min(1,b)))*10)/10,
 down=b<=1?0:Math.round((1+Math.cos(Math.PI*b))*10)/10;
 return {b,up,down,value:x.absolute?up+down:up-down};
}
function waveSVG(x){
 const {b,up,down}=waveData(x);
 const y0=104, y=k=>y0-Math.sin(Math.PI*k)*71,X=k=>18+149*k;
 const wave=(a,b)=>Array.from({length:91},(_,i)=>a+(b-a)*i/90).map((k,i)=>(i?'L':'M')+X(k).toFixed(2)+' '+y(k).toFixed(2)).join(' ');
 const lobe=(a,b,fill)=>`<path d="${wave(a,b)}L${X(b)} ${y0}H${X(a)}Z" fill="url(#${fill})"/>`;
 const markerX=Math.max(29,Math.min(309,X(b)));
 return `<svg class="wave" viewBox="0 0 334 211" role="img" aria-label="正弦曲线从 0 到 ${piNames[x.limit]}，上方面积 ${up}，下方面积 ${down}">
 <defs>
 <linearGradient id="pos" x2="0" y2="1"><stop stop-color="#8155ed" stop-opacity=".55"/><stop offset="1" stop-color="#9a6dff" stop-opacity=".12"/></linearGradient>
 <linearGradient id="neg" x2="0" y2="1"><stop stop-color="#ffab4c" stop-opacity=".12"/><stop offset="1" stop-color="#ff891c" stop-opacity=".54"/></linearGradient>
 <pattern id="dots" patternUnits="userSpaceOnUse" x="18" y="104" width="18.625" height="17.75"><circle cx="0.95" cy="0.95" r=".88" fill="var(--off)" opacity=".32"/></pattern>
 </defs>
 <rect fill="url(#dots)" x="16" y="13" width="303" height="181" rx="7"/>
 <g stroke="var(--off)" fill="none" stroke-linecap="round" opacity=".8"><path d="M7 104H331m-4-3 4 3-4 3M18 194V11m-3 4 3-4 3 4"/></g>
 ${b>0?lobe(0,Math.min(1,b),'pos'):''}${b>1?lobe(1,b,'neg'):''}
 <path d="${wave(0,2)}" fill="none" stroke="var(--rail)" stroke-width="3.5" stroke-linecap="round"/>
 ${b>0?`<path d="${wave(0,Math.min(b,1))}" fill="none" stroke="var(--accent)" stroke-width="3.1" stroke-linecap="round"/>`:''}
 ${b>1?`<path d="${wave(1,b)}" fill="none" stroke="var(--hot)" stroke-width="3.1" stroke-linecap="round"/>`:''}
 <g fill="var(--secondary)" font-size="12.5" font-family="var(--text)">
 <text x="3" y="121">0</text><text x="93" y="122" text-anchor="middle">π/2</text><text x="163" y="122">π</text><text x="304" y="122">2π</text>
 <text x="1" y="38">1</text><text x="0" y="180">−1</text>
 </g>
 <g font-family="var(--display)" font-weight="670" font-size="19" text-anchor="middle">
 ${b>=.66?`<text fill="var(--accent)" x="88" y="78">+${up}</text>`:''}
 ${b>=1.5?`<text fill="var(--amber)" x="${b>=1.66?235:212}" y="140">${x.absolute?'+':'−'}${down}</text>`:''}</g>
 <path d="M${X(b)} 28V${Math.max(y0,y(b))}" stroke="var(--accent)" stroke-width="1.15" stroke-dasharray="3 4"/>
 <circle cx="${X(b)}" cy="${y(b)}" r="13" fill="var(--accent)" opacity=".15"/>
 <circle cx="${X(b)}" cy="${y(b)}" r="6.7" fill="var(--accent)" stroke="var(--panel)" stroke-width="2.8"/>
 <g transform="translate(${markerX},${y(b)<56?161:16})"><rect x="-27" y="-13" width="54" height="26" rx="13" fill="var(--accent)"/><text fill="var(--text-on)" font-size="14" font-family="var(--text)" font-weight="620" text-anchor="middle" y="5">${piNames[x.limit]}</text></g>
 </svg>`;
}
function waveText(x){
 const {up,down,value}=waveData(x);
 return `<div class="integral"><div class="mathline"><span class="intMark">∫</span><sub>0</sub><sup>${piNames[x.limit]}</sup><span>${x.absolute?'|sin <i>x</i>|':'sin <i>x</i>'} d<i>x</i></span></div><span class="eqSteps">= ${up} ${x.absolute?'+':'−'} ${down}</span><strong>${value}</strong></div>
 <p class="note">${down===0?'这段曲线都在 x 轴上方或轴上。定积分与图形面积相等。':(x.absolute?'面积都取正值。把 x 轴下方的部分翻到上方再相加。':'曲线在 x 轴下方时，定积分记负值。上下两部分会抵消。')}</p>`;
}
function mathView(x){
 const graph=face('mathCard',line('<span class="mathf"><i>y</i> = sin <i>x</i></span>',tool('reset','reset','重置上限',18))+
 `<div class="plotbox">${waveSVG(x)}</div>
 <div class="ranger"><span>0</span>${slider('limit',x.limit,0,8,'积分上限')}<span>2π</span></div>`);
 const eq=face('eqCard',segments('absolute',['定积分','图形面积'],x.absolute,'计算方式')+`<div id="waveValue">${waveText(x)}</div>`);
 return preview('面积会抵消吗？','拖动积分上限，比较两种结果。',graph+eq,'定积分');
}


function dbNote(x){
 const people=['林然','陈可','周宁'];
 const lines=[[0,0],[0,1],[1,2],[2,3]];
 const p=x.focus, keep=!x.inner||p<2;
 const diagram=`<div class="joinScene"><div class="joinTop"><span>学生表</span><span>借阅表</span></div>
 <div class="wires"><svg viewBox="0 0 140 192" preserveAspectRatio="none" aria-hidden="true">
 ${lines.map(([a,b])=>{
 const y=32+a*64,z=24+b*48,col=a===p?'var(--accent)':'var(--rule)';
 return x.inner&&a===2?'':`<g stroke="${col}" fill="none" stroke-width="${p===a?2.5:1.7}"><path d="M0 ${y}C65 ${y},76 ${z},140 ${z}" ${a===2?'stroke-dasharray="5 5"':''}/><circle cx="0" cy="${y}" r="4" fill="var(--panel)"/><circle cx="140" cy="${z}" r="4" fill="var(--panel)"/></g>`;
 }).join('')}</svg>
 <div class="personList">${people.map((n,i)=>btn(`set:focus:${i}`,n,'','',pressed(p===i))).join('')}</div>
 <div class="loanList">${['借阅 01','借阅 02','借阅 03',x.inner?'无匹配':'NULL'].map((txt,i)=>`<span class="${lines[i][0]===p&&keep?'hotLoan':''} ${i===3?'nullLoan':''}">${txt}</span>`).join('')}</div>
 </div></div>`;
 const guide=face('joinTopCard',segments('inner',['LEFT JOIN','INNER JOIN'],x.inner,'连接方式','codepick')+diagram);
 const cnt=keep?(p===2&&!x.star?0:[2,1,1][p]):'—';
 const eq=face('joinBottom',line(people[p]+'的统计结果',`<strong class="giant">${cnt}<small>${keep?' 次':' 无行'}</small></strong>`)+segments('star',['COUNT(l.id)','COUNT(*)'],x.star,'计数对象','codepick')+
 `<p class="note">${!keep?'内连接排除了周宁，结果中没有他的分组。':p===2?x.star?'左连接保留了一行，COUNT(*) 会把这行也算进去。':'没有匹配的借阅号。COUNT(l.id) 跳过 NULL，结果为 0。':'借阅号都有值，两种计数在这里相同。点周宁，看看没有匹配时会发生什么。'}</p>`);
 return preview('没借书也算一次？','点学生姓名，再切换连接方式。',guide+eq,'连接与计数');
}

const costs=[['交通',20],['餐饮',35],['交通',15],['资料',30]];
function sumView(x){
 const name=['交通','餐饮','资料'][x.kind],total=costs.reduce((s,[c,n])=>s+(name===c?n:0),0), count=costs.filter(([n])=>n===name).length, val=x.fn?count:total,percent=x.fn?count/4:total/100;
 const metric=face('pieCard',line('支出明细',badge('合计 100 元'))+
 `<div class="pieStage"><div class="pie"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="51" stroke="var(--rail)" stroke-width="11" fill="none"/><circle cx="60" cy="60" r="51" pathLength="100" stroke="var(--accent)" stroke-width="11" stroke-dasharray="${percent*100} 100" stroke-linecap="round" transform="rotate(-90 60 60)" fill="none"/></svg><div><strong>${val}</strong><span>${x.fn?'笔':'元'}</span></div></div>
 <div class="costList">${costs.map(([cat,n])=>`<div class="${name===cat?'match':''}"><span>${cat}</span><b>${n}</b></div>`).join('')}</div></div>`+
 segments('kind',['交通','餐饮','资料'],x.kind,'选择类别'));
 const formula=face('sumCode',segments('fn',['SUMIF','COUNTIF'],x.fn,'选择函数','codepick')+`<div class="expression"><code>=<b class="act">${x.fn?'COUNTIF':'SUMIF'}</b>(<span class="sea">A2:A5</span>,"${name}"${x.fn?'':',<span class="lav">B2:B5</span>'})</code></div>`+
 `<p class="note">A 列存类别，B 列存金额。${x.fn?`找到 ${count} 条${name}记录，每条只计 1 次。`:`只加符合条件的金额，${name}合计 ${total} 元。`}</p>`);
 return preview('算金额还是笔数？','选中一类支出，切换统计函数。',metric+formula,'条件统计');
}

function grouping(x){
  const before=x.before===1;
  const groups=groupRows(sqlSpec("group",0).tables[0].rows,before?0:1,0);
  const retained=groups.filter(g=>g.kept).map(g=>g.cls).join("、");
  const graph=face("group-note",segments("before",["HAVING","WHERE"],x.before,"筛选时机")+
    SQLlines(before?["WHERE score >= 80","GROUP BY cls"]:["GROUP BY cls","HAVING AVG(score) >= 80"],before?0:1)+
    `<div class="chart" style="--ref:80%" role="img" aria-label="${groups.map(g=>g.cls+" 班 "+g.avg).join("，")}">
      <div class="scale"><i>80</i><i>40</i><i>0</i></div>
      <div class="plot"><span class="axis"></span><span class="threshold"></span>
      ${groups.map(g=>`<div class="colButton"><span class="pillar ${g.kept?"":"discard"}" style="height:${g.avg}%"><b>${g.avg}</b></span><span class="xlabel">${g.cls} 班</span></div>`).join("")}</div></div>
      <div class="group-kept">保留 ${retained} 班</div>`);
  const note=face("group-why",line(before?"WHERE 先筛每条成绩":"HAVING 筛选每个分组")+
    `<p>${before?"B 班的 55 分先被剔除，只剩 85 分。分组后 B 班也在结果里。":"B 班两人的分数是 55 和 85，均分为 70。先求全班均分再与 80 比较，B 班被排除。"}</p>`+
    textResult("B 班均分",before?"85 ÷ 1 = 85":"(55 + 85) ÷ 2 = 70"));
  return preview("先筛人，还是先分组？","同样是 80 分，先筛学生和先算全班均分，结果有什么不同？",graph+note,"分组与筛选");
}

function pointerView(x){
 const nums=[2,3,5,7],step=x.size?2:4;
 const arr=face('memoryCard',line('连续内存',badge('每个元素 '+step+' 字节'))+
 `<div class="memory">${nums.map((n,i)=>btn(`set:pos:${i}`,`<span class="ptr">p + ${i}${icon('down',15)}</span><b>${n}</b> <small>${1000+step*i}</small>`,'','',pressed(i===x.pos)+` aria-description="第 ${i+1} 个元素，地址 ${1000+step*i}"`)).join('')}</div>`+
 segments('size',['int · 4 字节','short · 2 字节'],x.size,'示例类型大小'));
 const trace=face('traces',SQLlines([`<em>${x.size?'short':'int'}</em> a[] = {2, 3, 5, 7};`,`<em>${x.size?'short':'int'}</em> *p = a;`,`<b>printf</b>("%d", *(p + ${x.pos}));`],2)+textResult('移动距离',`<b>${x.pos*step} 字节</b>`)+textResult('*(p + '+x.pos+')',`<b>${nums[x.pos]}</b>`)+tip(`地址为 1000 + ${x.pos} × ${step} = ${1000+x.pos*step}。`,'aim'));
 return preview('指针加 2，移动多远？','首地址为 1000。本例 int 占 4 字节，short 占 2 字节。点选元素改变偏移量。',arr+trace,'数组与指针');
}

function subnet(x){
 const p=24+x.bits,n=2**(8-x.bits),start=Math.floor(70/n)*n;
 const row=face('netCard',line('192.168.1.70 / '+p,badge('末字节'))+
 `<div class="ipOctet">${[...('01000110')].map((b,i)=>`<span class="${i<x.bits?'netbit':'hostbit'}">${b}</span>`).join('')}</div>
 <div class="bitKey"><span class="act">网络位 ${p}</span><span class="lav">主机位 ${8-x.bits}</span></div>
 <div class="ranger"><span>/24</span>${slider('bits',x.bits,0,6,'网络前缀长度，24 加滑块值')}<span>/30</span></div>`);
 const dots=n<=64?`<div class="v9-hosts" style="--per:${Math.min(16,n)}" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i class="${i===0||i===n-1?"reserved":""}"></i>`).join("")}</div><div class="v9-legend"><span>可用主机</span><span>网络与广播地址</span></div>`:"";
 const range=face('netRange',line('可用主机地址',`<span class="giant">${n-2}<small> 个</small></span>`)+dots+`<div class="addressRange"><div>192.168.1.<b>${start+1}</b></div><span>${icon('arrow',17)}</span><div>192.168.1.<b>${start+n-2}</b></div></div>`+
 `<div class="netStats"><span>网络地址<b>.${start}</b></span><span>广播地址<b>.${start+n-1}</b></span></div>`+
 tip(`主机位共 ${8-x.bits} 位，2<sup>${8-x.bits}</sup> − 2 = ${n-2}。`,'info'));
 return preview('一个子网能放几台主机？','拖动前缀长度，观察地址范围和可用主机数。',row+range,'IPv4 子网');
}

function layoutView(x){
 const mode=['flex-start','center','space-between'][x.mode];
 const sim=face('layoutCard',line('浏览器预览',tool('reset','reset','还原布局',18))+
 `<div class="webPreview"><div class="topDots"><i></i><i></i><i></i></div>
 <div class="flexArea ${x.column?'vert':''}" style="justify-content:${mode}">${['A','B','C'].map(s=>`<b>${s}</b>`).join('')}</div></div>`+
 segments('column',['横向排列','纵向排列'],x.column,'主轴方向'));
 const css=face('cssBox',SQLlines(['<em>display</em>: flex;',`<em>flex-direction</em>: ${x.column?'column':'row'};`,`<em>justify-content</em>: ${mode};`],2)+
 segments('mode',['起点','居中','两端对齐'],x.mode,'主轴分布')+tip(`主轴${x.column?'从上到下':'从左到右'}，${['项目靠起点排列。','项目整体居中。','相邻项目间距相等。'][x.mode]}`,'swap'));
 return preview('主轴朝哪边？','切换排列方向，再调整项目间距。',sim+css,'弹性布局');
}

function englishView(x){
 const obj=x.part,relative=['which','where','that'][x.rel],correct=obj?x.rel!==1:x.rel===1;
 const sentence=face('englishCard',line('例句',badge(correct?'搭配正确':'再想一想',correct?'correct':'incorrect'))+
 `<blockquote lang="en">This is the <u>library</u><br><em class="${correct?'act':'bad'}">${relative}</em> I ${obj?'visited':'studied'}<br>last year.</blockquote><p class="note">${obj?'这是我去年参观的图书馆。':'这是我去年学习的图书馆。'}</p>`+
 segments('part',['I studied','I visited'],x.part,'切换从句谓语','foreign'));
 const judge=face('grammar',line('选择关系词')+segments('rel',['which','where','that'],x.rel,'关系词','foreign')+
 `<p class="note">${obj?'visited 缺宾语。先行词 library 作宾语，可用 which 或 that。':'I studied 已经完整，缺的是地点状语。where 相当于 in which。'}</p>`);
 return preview('地点一定用 where？','换一个动词，看看从句缺什么。',sentence+judge,'定语从句');
}

function binaryView(x){
 const powers=[128,64,32,16,8,4,2,1],set=powers.filter(n=>(n&x.value)>0);
 const grid=face('binaryCard',line('8 位无符号数',tool('reset','reset','重置位值',18))+
 `<div class="bitGrid">${powers.map((n,i)=>btn('bit:'+n,`<small>2<sup>${7-i}</sup></small> <strong>${n&x.value?1:0}</strong> <span>${n}</span>`,'','',pressed(n&x.value)+` aria-description="权值 ${n}，当前位 ${n&x.value?1:0}"`)).join('')}</div>`);
 const sum=face('binResult',line('十进制结果',`<span class="giant">${x.value}</span>`)+`<code>${x.value.toString(2).padStart(8,'0')}<sub>2</sub></code><div class="weighted">${set.join(' + ')||'0'} = <b class="act">${x.value}</b></div>`+tip('只把值为 1 的位所对应的权值相加。','info'));
 return preview('哪几位组成 45？','点任意一位，在 0 和 1 之间切换。',grid+sum,'数制转换');
}

function slopeView(x){
 const n=x.at,a=n/2;
 const mapX=k=>166+61*k,mapY=k=>154-31*k;
 const draw=[-2,-1,0,1,2].map(k=>`<text x="${mapX(k)}" y="174" text-anchor="middle" fill="var(--secondary)" font-size="12">${k}</text>`).join('');
 const graph=face('tanPlot',line('<span class="mathf"><i>y</i> = <i>x</i>²</span>',badge('x = '+a))+
 `<svg viewBox="0 0 332 193" class="tanGraph" role="img" aria-label="抛物线在横坐标 ${a} 处的切线，斜率为 ${2*a}">
 <defs><clipPath id="clipPlot"><rect x="0" y="0" width="332" height="188" rx="12"/></clipPath></defs>
 <g clip-path="url(#clipPlot)">${[1,2,3,4].map(k=>`<path stroke="var(--rule)" stroke-dasharray="3 5" d="M8 ${mapY(k)}H324"/>`).join('')}
 <path d="M5 154H327M166 7V187" stroke="var(--off)" stroke-width="1"/>${draw}
 <path d="M${mapX(-2.4)} ${mapY(5.76)}Q166 ${mapY(-5.76)} ${mapX(2.4)} ${mapY(5.76)}" stroke="var(--accent)" fill="none" stroke-width="3"/>
 <path d="M${mapX(-3)} ${mapY(-6*a-a*a)}L${mapX(3)} ${mapY(6*a-a*a)}" stroke="var(--hot)" stroke-width="2.6"/>
 <circle cx="${mapX(a)}" cy="${mapY(a*a)}" r="13" opacity=".2" fill="var(--accent)"/><circle cx="${mapX(a)}" cy="${mapY(a*a)}" r="7" stroke="var(--panel)" stroke-width="2.5" fill="var(--accent)"/></g></svg>
 <div class="ranger"><span>−2</span>${slider('at',n,-4,4,'切点横坐标的两倍')}<span>2</span></div>`);
 const result=face('tanOut',line('切线斜率',`<b class="giant">${2*a}</b>`)+
 `<div class="mathf"><i>f</i> ′(${a}) = 2 × ${a<0?'('+a+')':a} = ${2*a}</div>`+tip(a===0?'切点在原点，切线水平。':a>0?'切点在右半支，切线从左到右上升。':'切点在左半支，切线从左到右下降。','area'));
 return preview('切线有多陡？','拖动切点，比较左右两侧的斜率。',graph+result,'导数');
}


export const readerDemos={
  group:{view:grouping,initial:{before:0}},
  wave:{view:mathView,initial:{limit:6,absolute:0}},
  outercount:{view:dbNote,initial:{focus:2,inner:0,star:1}},
  cost:{view:sumView,initial:{kind:0,fn:0}},
  offset:{view:pointerView,initial:{pos:2,size:0}},
  prefix:{view:subnet,initial:{bits:2}},
  flex:{view:layoutView,initial:{column:0,mode:2}},
  relative:{view:englishView,initial:{part:0,rel:1}},
  unsigned:{view:binaryView,initial:{value:45}},
  tangent:{view:slopeView,initial:{at:2}}
};
// 更换条件时只更新图解和读数，保留正在拖动的原生范围控件。
export function mountReader(container,id){
  const {initial,view}=readerDemos[id];
  const state={...initial};
  const output=document.createElement("span");
  output.className="reader-status";
  output.setAttribute("role","status");
  container.className="interactive reader-ui";
  function draw(focus){
    const prev=focus?.matches(":focus-visible");
    const content=view(state);
    container.innerHTML=content.body;
    container.append(output);
    if(focus){
      if(prev)container.querySelector('[data-act="'+focus.dataset.act+'"]')?.focus({preventScroll:true});
      const report=container.querySelector(".paper:last-of-type");
      output.textContent=report?.textContent.trim()||content.topic;
    }
  }
  container.onclick=event=>{
    const b=event.target.closest("[data-act]");
    if(!b)return;
    const [op,key,n]=b.dataset.act.split(":");
    if(op==="reset")Object.assign(state,initial);
    else if(op==="set")state[key]=Number(n);
    else if(op==="bit")state.value^=Number(key);
    else return;
    draw(b);
  };
  container.oninput=event=>{
    const range=event.target,key=range.dataset.range;
    if(!key)return;
    state[key]=range.valueAsNumber;
    const tmp=document.createElement("template");
    tmp.innerHTML=view(state).body;
    const incoming=tmp.content.querySelector("input");
    range.style.setProperty("--f",incoming.style.getPropertyValue("--f"));
    range.setAttribute("aria-valuetext",incoming.getAttribute("aria-valuetext"));
    const part=tmp.content.firstElementChild;
    const current=container.firstElementChild;
    const fixed=current.querySelector(".ranger");
    for(const node of [...current.children])if(node!==fixed)node.remove();
    for(const node of [...part.children])if(!node.classList.contains("ranger"))current.insertBefore(node,fixed);
    current.nextElementSibling.replaceWith(tmp.content.lastElementChild);
    output.textContent=current.nextElementSibling.textContent.trim();
  };
  draw();
}
