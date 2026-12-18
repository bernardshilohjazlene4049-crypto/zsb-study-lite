// 讲义、实操与课程共用的线形图标和本地插画。
const paths={
 link:'M10 13a4.5 4.5 0 0 0 6.5 0l3-3a4.5 4.5 0 0 0-6-6l-2 2M14 11a4.5 4.5 0 0 0-6.5 0l-3 3a4.5 4.5 0 0 0 6 6l2-2',
 back:'M15.3 4.4 7.7 12l7.6 7.6',down:'m6 9 6 6 6-6',right:'m9 5 7 7-7 7',expand:'M14 4h6v6M10 20H4v-6M14 10l6-6M10 14l-6 6',
 arrow:'M4 12h16M13 5l7 7-7 7',undo:'M8 4 3 9l5 5M3 9h10a7 7 0 0 1 7 7v2',redo:'m16 4 5 5-5 5m5-5H11a7 7 0 0 0-7 7v2',
 menu:'M4 6h16M4 12h16M4 18h16',rotate:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
 table:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM3 9h18M3 14.5h18M10 9v11',
 book:'M12 6.4C9.5 4.2 5.6 3.8 2 5v14c3.6-1.2 7.5-.8 10 1.3 2.5-2.1 6.4-2.5 10-1.3V5c-3.6-1.2-7.5-.8-10 1.4v13.9',
 bookmark:'M6 5q0-2 2-2h8q2 0 2 2v16l-6-4.4L6 21Z',
 bulb:'M9 17c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8H9ZM9.5 20.5h5',
 lock:'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM12 14v3',
 grid:'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z',
 code:'m7.5 6-6 6 6 6m9-12 6 6-6 6M14 3l-4 18',
 ok:'M4.5 12.6 9.5 17.6 19.6 6.8',cross:'m6 6 12 12M6 18 18 6',keyboard:'M3 5h18q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V6q0-1 1-1ZM5 9h.1M9.6 9h.1M14 9h.1M18.6 9h.1M5 12h.1M9.6 12h.1M14 12h.1M18.6 12h.1M8 15.5h8',
 reset:'M4 10a8 8 0 1 1 1.4 7M4 4v6h6', erase:'m8 5-6 7 6 7h12q2 0 2-2V7q0-2-2-2H8Zm3 4 6 6m-6 0 6-6',
 note:'M6 4h13q2 0 2 2v13q0 2-2 2H6q-2 0-2-2V6q0-2 2-2Zm3 0v17M12 9h5m-5 4h4',
 list:'M8.5 6H21M8.5 12H21M8.5 18H21M3 6h.5M3 12h.5M3 18h.5',pin:'M5 12 12 19M4 20l5-5m-3-2 8-8-1.5-1.5 2.5-1 6.5 6.5-1 2.5L19 10l-8 8'
};
export const icon=(id,d=20,w=1.8)=>`<svg aria-hidden="true" width="${d}" height="${d}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none">${id==='more'?[5,12,19].map(i=>`<circle cx="${i}" cy="12" r="1.85" stroke="none" fill="currentColor"/>`).join(''):id==='play'?'<path d="M5 4Q5 1.7 7.3 3L20.5 10.5Q22.8 12 20.5 13.5L7.3 21Q5 22.3 5 20Z" fill="currentColor" stroke="none"/>':`<path d="${paths[id]}"/>`} </svg>`;
const tiles={sql:0,sheet:1,math:2,eng:3,code:4,net:5,bits:6,web:7,word:8,slides:8};
export function artwork(theme){
  const cell=tiles[theme]??0;
  return `<span class="room-art" aria-hidden="true" style="--cx:${[4.3,49.95,95.1][cell%3]}%;--cy:${[1.55,50.3,98.1][Math.floor(cell/3)]}%"></span>`;
}
