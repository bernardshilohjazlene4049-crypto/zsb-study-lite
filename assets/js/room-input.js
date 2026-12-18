import {action} from "./room.js";

// 只在移动端输入时收拢页面。visualViewport 高度排除了屏幕键盘，offsetTop 随系统自动平移变化。
export function bindInput(room,ctx,code){
  const {signal,input}=ctx;
  const phone=matchMedia("(max-width:930px)");
  const viewport=window.visualViewport;
  const label=room.querySelector(".exit-input");
  const stage=room.querySelector(".pk-stage");
  const dock=room.querySelector(".ex-reader-actions");
  const dockStatus=room.querySelector(".input-status");
  let active=false,frame=0,smallest=Infinity;
  const viewportHeight=()=>viewport?.height||innerHeight;
  function reveal(){
    if(!active||!room.isConnected)return;
    const field=input.getBoundingClientRect();
    const bottom=dock.getBoundingClientRect().top-8;
    if(field.bottom>bottom)stage.scrollTop+=Math.min(field.bottom-bottom,Math.max(0,field.top-stage.getBoundingClientRect().top-8));
  }
  function fit(){
    frame=0;
    if(!phone.matches&&active){exit();return;}
    if(active){
      const height=viewportHeight();
      room.style.setProperty("--visible-top",(viewport?.offsetTop||0)+"px");
      room.style.setProperty("--visible-height",height+"px");
      room.classList.toggle("compact-keyboard",height<495);
      room.classList.toggle("short-keyboard",height<420);
      room.classList.toggle("landscape-keyboard",height<333);
      // 用户收起键盘时回到完整样表。缩放和切换方向时不阻止页面正常放大。
      if(viewport?.scale===1&&height-smallest>145&&height>=innerHeight-30){exit();return;}
      smallest=Math.min(smallest,height);
    }
    code?.fit();
    reveal();
  }
  function refresh(){
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(fit);
  }
  function enter(){
    if(active||!phone.matches||ctx.locked||input.disabled)return;
    active=true;
    room.classList.add("input-active");
    smallest=viewportHeight();
    fit();
    refresh();
  }
  function exit(){
    if(!active)return;
    active=false;
    input.blur();
    room.classList.remove("input-active","compact-keyboard","short-keyboard","landscape-keyboard");
    room.style.removeProperty("--visible-height");
    room.style.removeProperty("--visible-top");
    code?.fit();
    if(!signal.aborted&&room.isConnected){
      input.scrollIntoView({block:"center",behavior:"instant"});
    }
  }
  label.innerHTML=action("收起","keyboard");
  label.addEventListener("click",exit,{signal});
  input.addEventListener("focus",enter,{signal});
  input.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&active){e.preventDefault();exit();}
    if(e.key==="Enter"&&!e.isComposing&&(e.metaKey||e.ctrlKey)){
      e.preventDefault();room.querySelector("[data-check]").click();
    }
  },{signal});
  input.addEventListener("input",refresh,{signal});
  window.addEventListener("resize",refresh,{signal});
  viewport?.addEventListener("resize",refresh,{signal});
  viewport?.addEventListener("scroll",refresh,{signal});
  const resize=typeof ResizeObserver==="undefined"?null:new ResizeObserver(refresh);
  resize?.observe(input.parentElement);
  signal.addEventListener("abort",()=>{
    cancelAnimationFrame(frame);resize?.disconnect();
  },{once:true});
  ctx.exitInput=exit;
  ctx.setDraftStatus=ok=>{dockStatus.textContent=ok?"草稿已保存":"未保存草稿";};
  refresh();
}

// 快捷键既可补全光标处的内容，也可替换已给的 COUNT(*) 并保留后续输入位置。
export function keyEdit(text,from,to,token){
  const star=token==="COUNT(l.lid) "&&/\bCOUNT\s*\(\s*\*\s*\)/i.exec(text);
  if(star){
    const end=star.index+star[0].length;
    const replacement=token.trim();
    const caret=to>end?to+replacement.length-star[0].length:star.index+replacement.length;
    return {token:replacement,from:star.index,to:end,caret};
  }
  return {token,from,to};
}

// 原生输入和点选补全共用文本历史。只保留当前题的有限步数，不把未提交的代码写入成绩记录。
export function bindHistory(room,ctx){
  const {input}=ctx;
  const undo=room.querySelector("[data-undo]"),redo=room.querySelector("[data-redo]");
  const history=[];
  let index=-1;
  const snapshot=()=>({text:input.value,from:input.selectionStart,to:input.selectionEnd,extent:ctx.state.extent});
  const buttons=()=>{if(undo)undo.disabled=index<=0;if(redo)redo.disabled=index>=history.length-1;};
  function remember(){
    const step=snapshot();
    if(history[index]?.text!==step.text){
      history.splice(index+1);
      history.push(step);
      if(history.length>80)history.shift();
      index=history.length-1;
    }else history[index]=step;
    buttons();
  }
  function apply(delta){
    const step=history[index+delta];
    if(!step)return;
    index+=delta;
    input.value=step.text;
    input.setSelectionRange(step.from,step.to);
    ctx.changeText(step.extent);
    buttons();
  }
  input.addEventListener("beforeinput",()=>{
    if(history[index]?.text===input.value)history[index]=snapshot();
  });
  input.addEventListener("input",e=>{
    if(!e.isComposing)remember();
    ctx.changeText();
  });
  input.addEventListener("compositionend",remember);
  input.addEventListener("keydown",e=>{
    if(!e.isComposing&&(e.ctrlKey||e.metaKey)&&!e.altKey&&["z","y"].includes(e.key.toLowerCase())){
      e.preventDefault();
      apply(e.key.toLowerCase()==="y"||e.shiftKey?1:-1);
    }
  });
  ctx.replace=(text,from=input.selectionStart,to=input.selectionEnd,caret,keepRange=false)=>{
    if(input.value.length+text.length-(to-from)>input.maxLength){
      ctx.notice("输入已达 "+input.maxLength+" 字，请精简后重试。");return;
    }
    remember();
    input.setRangeText(text,from,to,"end");
    if(caret!=null)input.setSelectionRange(caret,caret);
    ctx.changeText(keepRange?ctx.state.extent:0);
    remember();
    if(input.selectionEnd===input.value.length)input.scrollTop=input.scrollHeight;
  };
  ctx.history={remember,apply,buttons};
  remember();
}
