'use strict';
const one=s=>document.querySelector(s),many=s=>document.querySelectorAll(s);
const menu=one('#menu'),nav=one('#nav');
function menuState(open){
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('open',open);
}
menu.addEventListener('click',ev=>{
  menuState(!nav.classList.contains('open'));
  if(!ev.detail && nav.classList.contains('open')) nav.querySelector('a').focus();
});
document.addEventListener('click',ev=>{
  if (!menu.contains(ev.target) && (!nav.contains(ev.target) || ev.target.closest('a'))) menuState(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('open')){
    menuState(false);
    menu.focus();
  }
});
one('header').addEventListener('focusout',e=>{if(e.relatedTarget&&!one('header').contains(e.relatedTarget)) menuState(false)});
window.matchMedia('(min-width: 901px)').addEventListener('change',()=>menuState(false));
const help=one('.cv-note');
one('#closePdf').addEventListener('click',()=>{help.hidden=true});
many('.cv').forEach(el=>el.addEventListener('click',()=>{help.hidden=false}));
document.addEventListener('click',ev=>{
  if(!ev.target.closest('.cv, .cv-note'))help.hidden=true;
});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')help.hidden=true});
many('.choice').forEach(el=>el.addEventListener('click',()=>{
  many('.choice').forEach(c=>{
    c.setAttribute('aria-pressed', String(el===c));
    one('#'+c.getAttribute('aria-controls')).hidden=el!==c;
  });
}));
let locale='es';
const t=(a,b)=>locale==='es'?a:b;
const set=(key,txt)=>{one('#'+key).textContent=txt};
const cash=(v,unit=true)=>new Intl.NumberFormat(t('es-ES','en-IE'),{useGrouping:'always',style:unit?'currency':'decimal',currency:'EUR',maximumFractionDigits:0}).format(v);
function projection(cover,late){
 const events=[[480,100000,'opening'],[540,-60000,'pay'],[600,-70000,'pay'],[late?750:660,90000,'receive'],[720,-20000,'pay']];
 if(cover>0)events.push([585,cover,'fund'],[780,-cover,'return']);
 let balance=0;
 const rows=events.sort((a,b)=>a[0]-b[0]).map(([minute,flow,kind])=>{
  balance+=flow;
  return {minute,flow,kind,balance,time:String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0')};
 });
 const min=rows.reduce((a,b)=>a.balance<=b.balance?a:b);
 return {rows,min,first:rows.find(e=>e.balance<0),gap:Math.max(0,-min.balance),balance};
}
function workload(hours,busy){
 const ops=busy?165:150,plan=hours*5,margin=175-ops-plan;
 return {ops,plan,margin,usable:Math.min(plan,175-ops)};
}
function displayPlot(r,raw){
 const width=Math.max(245,Math.round(one('#chart').getBoundingClientRect().width)),left=32,right=width-20;
 const x=m=>left+(right-left)*(m-480)/300,y=v=>140-v/880;
 let svg='<svg viewBox="0 0 '+width+' 240" width="100%" role="img" aria-label="'+t('Saldo mínimo de ','Lowest balance of ')+cash(r.min.balance)+'">';
 for(let n of [-50,0,50,100]){
  svg+='<path d="M'+left+' '+y(n*1000)+'H'+right+'" stroke="'+(n===0?'#ead6b0':'#3e5061')+'"/><text x="'+(left-6)+'" y="'+(y(n*1000)+5)+'" text-anchor="end">'+n+'</text>';
 }
 for(let n=8;n<=13;n++)svg+='<text x="'+x(n*60)+'" y="225" text-anchor="middle">'+String(n).padStart(2,'0')+(width>395?':00':'h')+'</text>';
 function line(a){return 'M'+left+' '+y(100000)+a.rows.slice(1).map(z=>'H'+x(z.minute)+'V'+y(z.balance)).join('')+'H'+right}
 svg+='<path d="'+line(raw)+'" fill="none" stroke="#9eafbf" stroke-width="2.5" stroke-dasharray="5 5"/><path d="'+line(r)+'" fill="none" stroke="#edca91" stroke-width="3" stroke-linejoin="round"/>';
 for(const z of r.rows)svg+='<circle cx="'+x(z.minute)+'" cy="'+y(z.balance)+'" r="4.3" stroke="#101c29" stroke-width="1.5" fill="'+(z.balance<0?'#ff9e86':'#ffe6b7')+'"/>';
 svg+='<text x="'+x(r.min.minute)+'" y="'+(y(r.min.balance)+18)+'" style="fill:'+(r.gap?'#ffb29c':'#f9d99d')+';font-weight:bold" text-anchor="middle">'+(r.min.balance/1000)+'</text></svg>';
 one('#chart').innerHTML=svg;
}
const itemName=k=>({opening:t('Inicio','Opening'),pay:t('Pago','Payment'),receive:t('Cobro','Receipt'),fund:t('Cobertura','Funding'),return:t('Retorno','Return')})[k];
function readFunds(){const cover=+one('#cover').value,late=one('#delay').checked;return {cover,late,r:projection(cover,late),raw:projection(0,late)}}
function renderLab(){
 if(!one('#cover'))return;
 const {cover,late,r,raw}=readFunds();
 set('coveramount',cash(cover));set('lowest',cash(r.min.balance));set('gap',cash(r.gap));set('close',cash(r.balance));
 one('#gap').classList.toggle('low',r.gap>0);set('signal',r.first?t('Faltan fondos a las ','Shortfall at ')+r.first.time:t('Todos los pagos tienen cobertura','All payments are funded'));
 const tip=r.gap>0?t('La cobertura mínima es de ','Minimum funding required is ')+cash(raw.gap)+t('. El mayor déficit se produce a las ','. The biggest gap occurs at ')+r.min.time+'.':
 cover===raw.gap?t('El saldo llega a cero a las ','The balance reaches zero at ')+r.min.time+t('. Revisaría el margen ante posibles retrasos.','. I would check for a safety buffer before approving.'):
 t('Has reservado ','You have reserved ')+cash(cover-raw.gap)+t(' por encima del mínimo. Compararía el coste de ese margen con el riesgo de retraso.',' above the minimum. I would weigh the cost against the risk of delay.');
 set('decision',tip);
 one('#moves').innerHTML=r.rows.map(z=>'<tr><td>'+z.time+'</td><td>'+itemName(z.kind)+'</td><td>'+cash(z.flow,false)+'</td><td class="'+(z.balance<0?'warn':'')+'">'+cash(z.balance,false)+'</td></tr>').join('');
 displayPlot(r,raw);
 one('#fundgap').disabled=cover===raw.gap;
}
function renderCapacity(){
 if(!one('#hours'))return;
 const hours=+one('#hours').value,busy=one('#busy').checked;
 const {ops,plan,margin,usable}=workload(hours,busy);
 set('hoursvalue',hours+' h');set('opsNum',ops+' h');set('changeNum',plan+' h');set('marginNum',margin+' h');
 one('#marginNum').classList.toggle('warn',margin<0);
 one('#opsBar').style.width=(100*ops/175)+'%';
 one('#changeBar').style.width=(100*usable/175)+'%';
 set('capacityTitle',margin<0?t('La carga supera la capacidad en ','Work exceeds capacity by ')+(-margin)+' h':plan<20?t('Al piloto le faltan ','The pilot needs another ')+(20-plan)+' h':t('El piloto cabe esta semana','The pilot fits this week'));
 set('capacityBody',busy?t('La operativa deja 10 h disponibles. Pactaría 4 h de análisis y 6 h de diseño. Reprogramaría con el equipo las 10 h restantes antes de implantar.','Operations leave 10 hours available. Agree on 4 hours of analysis and 6 of design, then reschedule the remaining 10 hours before rollout.'):
 plan<20?t('Podemos proteger 4 h por persona para completar las 20 h del piloto. Si el equipo no puede reservarlas, dividiría la entrega en dos semanas.','Protect 4 hours per person to cover the 20-hour pilot. If the team cannot spare them, split delivery across two weeks.'):
 margin<0?t('Acordaría 4 h por persona para el piloto. Así quedan 5 h de margen para incidencias sin ampliar la jornada.','I would agree on 4 hours per person for the pilot, leaving 5 hours for incidents without extending the working day.'):
 t('Reservaría los bloques en la agenda, asignaría un responsable a cada fase y revisaría el viernes qué cambió en cada turno.','I would book time in the calendar, give each phase an owner and review the impact on each shift on Friday.'));
}
one('#hours')?.addEventListener('input',renderCapacity);
one('#busy')?.addEventListener('change',renderCapacity);
one('#cover')?.addEventListener('input',renderLab);
one('#delay')?.addEventListener('change',renderLab);
one('#fundgap')?.addEventListener('click',()=>{one('#cover').value=readFunds().raw.gap;renderLab()});
one('#restart')?.addEventListener('click',()=>{one('#cover').value=0;one('#delay').checked=false;renderLab()});
window.addEventListener('resize',renderLab);
one('#export')?.addEventListener('click',()=>{
 const {r,raw,cover}=readFunds();
 const report=[
 t('RODRIGO VIDAL  /  PAGOS Y LIQUIDEZ INTRADÍA','RODRIGO VIDAL  /  PAYMENTS AND INTRADAY LIQUIDITY'),
 t('Simulación con datos ficticios en EUR. Sin crédito disponible.','Simulation using synthetic EUR data. No credit facility.'),
 '',t('PROMPT PARA IA','AI PROMPT'),
 t('Actúa primero como analista de tesorería y después como responsable de riesgos. Ordena los flujos por hora. La apertura es un saldo inicial. Conserva todos los horarios de pago. Identifica el primer déficit, el pico de financiación y el saldo al cierre. Calcula la cobertura temporal mínima si el dinero llega a las 09:45 y se devuelve a las 13:00. Contrasta un cobro a las 11:00 y otro a las 12:30 como escenarios alternativos de un solo ingreso. No sumes ambos cobros.','Act first as a treasury analyst, then as a risk manager. Order the flows by time. Opening is an initial balance. Keep payment times fixed. Identify the first deficit, peak funding need and closing balance. Calculate minimum temporary funding if it arrives at 09:45 and is returned at 13:00. Test 11:00 and 12:30 as alternative times for the same receipt. Do not count it twice.'),
 t('Cuestiona el supuesto más frágil. Distingue el saldo proyectado del disponible. Compara los flujos actual y propuesto con un SIPOC y dibuja la decisión de cobertura. Indica qué datos faltan, quién autoriza, qué pruebas harías con el equipo y cuándo escalarías. Propón un indicador técnico y otro de adopción. No supongas autorizaciones ni ejecutes operaciones.','Challenge the most fragile assumption. Distinguish forecast from available funds. Compare current and proposed flows with a SIPOC and map the funding decision. Identify missing data, approval owner, team tests and escalation trigger. Give one technical metric and one adoption metric. Do not assume approval or execute transactions.'),
 '',t('DATOS DE PARTIDA','INPUTS'),'time,type,amount_eur',...raw.rows.map(z=>[z.time,z.kind,z.flow].join(',')),
 '',t('RESULTADO DE MI SIMULACIÓN','MY SIMULATION RESULTS'),
 t('Cobertura elegida ','Funding selected ')+cash(cover),'time,type,amount_eur,projected_balance_eur',...r.rows.map(z=>[z.time,z.kind,z.flow,z.balance].join(',')),
 t('Cobertura mínima ','Minimum funding ')+cash(raw.gap),one('#signal').textContent,one('#decision').textContent];
 const href=URL.createObjectURL(new Blob(['\uFEFF'+report.join('\r\n')],{type:'text/plain;charset=utf-8'}));
 const dl=document.createElement('a');dl.download='Rodrigo_Vidal_'+t('Liquidez','Liquidity')+'.txt';
 dl.href=href;document.body.appendChild(dl);dl.click();dl.remove();setTimeout(()=>URL.revokeObjectURL(href),30000);
});
function poolValues(reserve,early){
  const start=[55000-(early?40000:0),65000,5000,15000];
  const total=start.reduce((s,n)=>s+n,0);
  const end=[total-3*reserve,reserve,reserve,reserve];
  return {start,end,total};
}
function renderPool(){
  if(!one('#pool'))return;
  const reserve=Number(one('#reserve').value);
  const {start,end,total}=poolValues(reserve,one('#payment').checked);
  set('reservevalue',cash(reserve));
  const names=[t('Central','Central'),t('Filial A','Unit A'),t('Filial B','Unit B'),t('Filial C','Unit C')];
  one('#pool').innerHTML=names.map((name,i)=>'<tr><td>'+name+'</td><td>'+cash(start[i],false)+'</td><td>'+(end[i]>start[i]?'+':'')+cash(end[i]-start[i],false)+'</td><td class="'+(end[i]<0?'warn':'')+'">'+cash(end[i],false)+'</td></tr>').join('')+'<tr><td>Total</td><td>'+cash(total,false)+'</td><td>0</td><td>'+cash(total,false)+'</td></tr>';
  const safe=Math.floor(total/3/5000)*5000;
  set('pooltitle',end[0]<0?t('Faltan ','Shortfall of ')+cash(-end[0]):t('Disponible en la central · ','Available centrally · ')+cash(end[0]));
  set('poolinfo',end[0]<0?t('Detendría el barrido. Con estos saldos, la mayor reserva por filial en tramos de 5.000 € sería ','I would stop the sweep. With these balances, the highest reserve per subsidiary in €5,000 steps is ')+cash(safe)+'.':t('El barrido redistribuye los fondos. El grupo mantiene ','The sweep redistributes funds. The group retains ')+cash(total)+t(' en conjunto. Verificaría la posición entre sociedades antes del cierre.',' overall. I would verify the intercompany positions before closing.'));
}
one('#payment')?.addEventListener('change',renderPool);
one('#reserve')?.addEventListener('input',renderPool);
many('.pick').forEach(el=>el.addEventListener('click',()=>{
  const key=el.dataset.group;
  many('.pick[data-group="'+key+'"]').forEach(peer=>{
    peer.setAttribute('aria-pressed',String(el===peer));
    one('#'+peer.getAttribute('aria-controls')).hidden=el!==peer;
  });
}));
function setLanguage(lang){
  document.documentElement.lang=locale=lang;
  try {sessionStorage.setItem('rv-lang',lang)}catch(e){}
  try {localStorage.setItem('rv_lang',lang)}catch(e){}
  try {
    const current=new URL(window.location.href);
    if (lang==='en'||current.searchParams.has('lang')){
      current.searchParams.set('lang',lang);
      window.history.replaceState(window.history.state,'',current);
    }
  }catch(e){}
  const pdf='Rodrigo_Vidal_CV_2026_'+lang.toUpperCase()+'.pdf';
  one('#openPdf').href=pdf;
  document.title=document.body.getAttribute('data-title-'+lang)+' · Rodrigo Vidal';
  many('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.lang===lang)));
  many('[data-es]').forEach(el=>el.setAttribute('aria-label',el.dataset[lang]));
  many('.cv').forEach(el=>{el.href=pdf;el.download=pdf});
  renderLab();renderCapacity();renderPool();
}
many('[data-lang]').forEach(el=>el.addEventListener('click',()=>setLanguage(el.dataset.lang)));
let initial='es';
try {if(localStorage.getItem('rv_lang')==='en')initial='en'}catch(e){}
try {const saved=sessionStorage.getItem('rv-lang');if(['es','en'].includes(saved))initial=saved}catch(e){}
try {const linked=new URL(window.location.href).searchParams.get('lang');if(['es','en'].includes(linked))initial=linked}catch(e){}
setLanguage(initial);
function supportOldLinks(){
 if(!document.body.classList.contains('index')||!window.location)return;
 const dest={'#metodo':'#metodo','#brecha':'#liquidez','#laboratorio':'#liquidez'}[window.location.hash];
 if(dest)window.location.replace('laboratorio.html'+(locale==='en'?'?lang=en':'')+dest);
}
supportOldLinks();
window.addEventListener('hashchange',supportOldLinks);
const mast=one('header'),introCta=one('.hero .actions, .workhero .actions');
function checkHeader(){
  mast.classList.toggle('down',window.scrollY>26);
  mast.classList.toggle('past',introCta.getBoundingClientRect().bottom<60);
}
checkHeader();
window.addEventListener('scroll',checkHeader,{passive:true});
window.addEventListener('resize',checkHeader);
window.addEventListener('pageshow',()=>{let x;try{x=sessionStorage.getItem('rv-lang')}catch(e){}if(x&&x!==locale)setLanguage(x);checkHeader()});
