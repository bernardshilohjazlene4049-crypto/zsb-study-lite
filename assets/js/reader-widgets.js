// 互动讲义和办公实操共用控件。动态内容限本站题目和数值，需转义的字符串经 esc 处理。
import {icon as roomIcon,esc} from "./room.js";
const paths={
  swap:"M16 3l5 5-5 5M3 8h18M8 11l-5 5 5 5M21 16H3",
  chart:"M5 20V10m7 10V4m7 16v-7",
  aim:"M12 1v4m0 14v4M1 12h4m14 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 11v2",
  unlock:"M8 10V7a4 4 0 0 1 8 0M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM12 14v3",
  area:"M3 3v18h18M3 13c6-23 12 19 18-7",
  info:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v6m0-10v.3",
  eye:"M1.4 12Q12-4 22.6 12q-10.6 16-21.2 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0"
};
export function icon(key,w=20){
  const name=({grid:"table",read:"book",check:"ok",next:"right",good:"ok",alert:"bulb"})[key]||key;
  if(!paths[name])return roomIcon(name,w).replace("<svg ",'<svg class="i" ');
  return `<svg aria-hidden="true" class="i" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="${paths[name]}"/></svg>`;
}
export const btn=(action,html,cls='',a11y='',more='')=>`<button type="button" data-act="${esc(action)}" class="${cls}" ${a11y?'aria-label="'+esc(a11y)+'"':''} ${more}>${html}</button>`;
export const tool=(ac,ic,label,sz=21,cls='')=>btn(ac,icon(ic,sz),'tool '+cls,label);
export const pressed=on=>`aria-pressed="${!!on}"`;
export const segments=(key,options,now,label,cls='')=>`<div class="seg ${cls}" role="group" aria-label="${esc(label)}">${options.map((o,i)=>btn(`set:${key}:${i}`,o,'','',pressed(i===now))).join('')}</div>`;
export const line=(title,action='',cls='')=>`<div class="line ${cls}"><h3>${title}</h3>${action}</div>`;
export const tip=(msg,ic='info',cls='')=>`<div class="tip ${cls}">${icon(ic,17)}<span>${msg}</span></div>`;
export const label=(action,text,ic='next')=>btn(action,`${text}${icon(ic,15)}`,'link');
export const face=(n,html,more='')=>`<div class="paper ${n} ${more}">${html}</div>`;
export const textResult=(left,right)=>`<div class="liveEq"><span>${left}</span><strong>${right}</strong></div>`;
export const badge=(txt,cls='')=>`<span class="badge ${cls}">${txt}</span>`;
export const tinyTable=(head,rows,name,cls='')=>`<table class="tableLite ${cls}" aria-label="${esc(name)}"><thead><tr>${head.map(v=>`<th scope="col">${v}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
export const SQLlines=(rows,hi)=>`<div class="sql mono" translate="no">${rows.map((s,i)=>`<div class="${i===hi?'activeCode':''}"><small>${i+1}</small><span>${s}</span></div>`).join('')}</div>`;
