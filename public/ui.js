export const $=id=>document.getElementById(id)
export function el(type,text='',cls=''){
  const v=document.createElement(type)
  if(text!=='')v.textContent=text
  if(cls)v.className=cls
  return v
}
export function button(label,click,cls=''){
  const b=el('button',label,cls);b.type='button';b.onclick=click;return b
}
export function group(cls,...items){
  const v=el('div','',cls);v.append(...items);return v
}
const paths={
  face:'M4 9q0-7 8-7t8 7v3q0 7-8 10q-8-3-8-10z M8 10v1m8-1v1 M9 15q3 3 6 0',
  comb:'M3 13L14 2l4 4L7 17z M14 10l3 3m-6 0 3 3m-6 0 3 3 M19 14v8m-4-4h8',
  build:'M15 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M5 7l5 3 4-2 4 4h4 M13 9l-3 6 4 2v5 M10 15l-4 5-4-3',
  shades:'M2 8h8v4a4 4 0 0 1-8 0z M14 8h8v4a4 4 0 0 1-8 0z M10 10q2-2 4 0 M2 8l2-4m18 4-2-4',
  shirt:'M8 3a4 4 0 0 0 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5Z',
  kicks:'M3 9l3-1q2 4 5 0l2-3 3 6 5 3q1 1 1 5H2z M3 16h18 M14 9l-2 2m4 0-2 2',
  lamp:'M5 13l3-10h8l3 10z M12 13v8 M7 21h10 M17 13v4',
  more:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  chat:'M21 12a8.8 8.8 0 0 1-9 8H5l-3 2 1.9-5.3A8.4 8.4 0 0 1 3 12a9 9 0 0 1 18 0Z M8 12h.1 M12 12h.1 M16 12h.1',
  pin:'M15 3l6 6-3 1-4 5v4l-9-9h4l5-4z M9.5 14.5L3 21',
  performance:'M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4 M6 11v2m3-5v8m3-6v4m3-7v10m3-6v2',
  city:'M2 21V9h5v12m0-16h6v16m0-10h3V6h5v15H2M5 12v2m5-6v1m0 3v1m0 3v1m8-8v1m0 3v1M10 5V2',
  learn:'M3 17V11a9 9 0 0 1 18 0v6M3 14h4v7H5q-2 0-2-2zM21 14h-4v7h2q2 0 2-2z M9 10v4m3-7v10m3-7v4',
  play:'M6 3l15 9-15 9z',
  stop:'M5 5h14v14H5z',
  sync:'M2 7h3l3-5 3 10 2-5h9 M2 17h3l3-5 3 10 2-5h9',
  drift:'M2 16L22 8M2 16h20 M18 5l4 3-1 5',
  bar:'M2 6h20m-20 12h20 M4 4v16m5-13v10m5-10v10m5-10v10 M1 12h6',
  bass:'M2 10c7 0 7 8 13 8h7m-3-3 3 3-3 3 M2 17c6 0 7-11 13-11h7m-3-3 3 3-3 3',
  level:'M4 5v14M12 5v14M20 5v14 M1 9h6m2 5h6m2-7h6',
  stems:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  break:'M2 12h5l3-9 4 18 3-9h5',
  tempo:'M2 8h20M2 16h20 M4 5v6m4-6v6m4-6v6m4-6v6m4-6v6M4 13v6m8-6v6m8-6v6',
  date:'M3 5h18v16H3z M3 10h18 M7 3v5m10-5v5 M6 14h2m3 0h2m3 0h2M6 17h2m3 0h2',
  home:'M3 10L12 3L21 10V21H15V14H9V21H3ZM2 11L12 2L22 11',
  artist:'M12 13a5 5 0 1 0 0-10a5 5 0 1 0 0 10 M3 21c0-4 3-6 9-6s9 2 9 6 M4 11V8a8 8 0 0 1 16 0v3 M7 8h10',
  stage:'M3 4h18v12H3z M2 20h20 M7 16l-2 4m12-4l2 4 M5 12l3-4 5 5 4-6 2 3',
  sofa:'M5 12V8q0-3 3-3h8q3 0 3 3v4 M4 19v2m16-2v2 M3 11q-2 0-2 2v6h22v-6q0-2-2-2t-2 2v2H5v-2q0-2-2-2z M12 5v10',
  shop:'M4 8H20L21 21H3z M8 10V6a4 4 0 0 1 8 0v4 M9 14h6',
  phone:'M6 2h12q1 0 1 2v16q0 2-1 2H6q-1 0-1-2V4q0-2 1-2 M10 5h4m-3 14h2 M8 10h5m-2 3h5',
  vinyl:'M12 22a10 10 0 1 1 0-20a10 10 0 1 1 0 20 M12 15a3 3 0 1 1 0-6a3 3 0 1 1 0 6 M5 12a7 7 0 0 1 7-7m7 7a7 7 0 0 1-7 7',
  heart:'M12 21C8 17 2 13 2 8a5 5 0 0 1 10 0a5 5 0 0 1 10 0c0 5-6 9-10 13Z',
  feed:'M3 17h2v4H3zM8 13h2v8H8zM13 8h2v13h-2zM18 3h2v18h-2z',
  history:'M3 9a9 9 0 1 1 0 6 M3 4v5h5 M12 7v5l4 2',
  goal:'M6 3h12v5a6 6 0 0 1-12 0V3 M12 14v6m-4 1h8 M6 5H2q0 6 5 6 M18 5h4q0 6-5 6',
  message:'M3 4h18v13H9l-6 4V4 M7 9h10 M7 12h7',
  deck:'M2 5h20v14H2z M6.3 14a2.5 2.5 0 1 1 0-5a2.5 2.5 0 1 1 0 5 M17.7 14a2.5 2.5 0 1 1 0-5a2.5 2.5 0 1 1 0 5 M12 8v8 M5 16h3m8 0h3',
  monitor:'M5 2h14v20H5z M12 18a4 4 0 1 1 0-8a4 4 0 1 1 0 8 M12 7a1 1 0 1 1 0-2a1 1 0 1 1 0 2',
  mirror:'M12 22a9 9 0 1 1 0-18a9 9 0 1 1 0 18 M12 4V1 M12 22a4 9 0 0 1 0-18a4 9 0 1 1 0 18 M4 10h16M4 16h16'
}
export function icon(id){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-linecap':'round','stroke-width':1.8,'stroke-linejoin':'round','aria-hidden':true}))svg.setAttribute(k,v)
  const path=document.createElementNS(svg.namespaceURI,'path')
  path.setAttribute('d',paths[id]||paths.vinyl);svg.append(path);return svg
}
if(typeof document!=='undefined')for(const spot of document.querySelectorAll('[data-icon]'))spot.replaceChildren(icon(spot.dataset.icon))
