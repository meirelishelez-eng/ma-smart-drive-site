export const cutoff = '2026-12-21';
export const empty = () => ({last:null,other:0,active:null,history:[],fuel:[],agenda:{},maintenance:[]});
const zone = 'America/Sao_Paulo';
export const day = (date = new Date()) => new Intl.DateTimeFormat('sv-SE',{timeZone:zone,dateStyle:'short'}).format(date);
export function greeting(date = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('pt-BR',{timeZone:zone,hour:'numeric',hourCycle:'h23'}).format(date));
  return (hour >= 5 && hour < 12 ? 'Bom dia' : hour >= 12 && hour < 18 ? 'Boa tarde' : 'Boa noite') + ', Ariadne!';
}
export const brl = cents => (cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export const show = date => date?.split('-').reverse().join('/') ?? 'a confirmar';
export const kmText = km => km == null ? 'a confirmar' : km.toLocaleString('pt-BR')+' km';
export function goals(date) {
  if (date >= '2027-01-01') return {base:25000,ideal:30000};
  return {base:date === '2026-12-20' ? 24000 : 35000,ideal:null};
}
export function cents(text) {
  text=String(text??'').trim().replace(/^R\$\s*/,'');
  if(/^\d{1,3}(\.\d{3})+(?:,\d{1,2})?$/.test(text))text=text.replace(/\./g,'');
  if(!/^\d{1,6}(?:[.,]\d{1,2})?$/.test(text)) throw Error('Informe um valor em reais.');
  const [whole, decimal=''] = text.replace(',','.').split('.');
  return Number(whole)*100+Number(decimal.padEnd(2,'0'));
}
export function odometer(text, previous, short = false) {
  text=String(text??'').trim().replace(/\s*km$/i,'');
  if(/^\d{1,3}(\.\d{3})+$/.test(text))text=text.replace(/\./g,'');
  if(!/^\d{1,7}$/.test(text)) throw Error('Informe o hodômetro em números.');
  if(text.length >= 4) return Number(text);
  if(!short || text.length !== 3 || previous == null) throw Error('Informe o hodômetro completo.');
  const candidate = Math.floor(previous/1000)*1000+Number(text);
  const next = candidate < previous ? candidate+1000 : candidate;
  if(next-previous>350) throw Error('Confira a distância e informe o hodômetro completo.');
  return next;
}
function validDay(date){
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
  const parsed=new Date(date+'T12:00:00Z');
  return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===date;
}
function checkDay(date, today, minimum = cutoff) {
  if (!validDay(date) || date > today || date < minimum) throw Error('Confira a data.');
}
export function launch(s, fields, today = day()) {
  const {date,km,initial='',resume=false} = fields;
  checkDay(date,today,s.startDate??cutoff);
  if(s.active || s.history.some(t=>t.date===date)||(s.archive??[]).some(t=>t.date===date)) throw Error('Já existe uma jornada aberta ou registrada nesta data.');
  const anchor=odometer(km,s.last);
  const start=resume?(initial?odometer(initial,s.last):null):anchor;
  if(anchor<(s.last??0)||start!==null&&(start<(s.last??0)||start>anchor)) throw Error('Confira o hodômetro inicial e o último registro.');
  return {...s,last:anchor,other:s.other+(s.last!==null&&start!==null?start-s.last:0),active:{date,start,anchor,end:null,digital:0,cash:0,revision:1}};
}
// Edit the existing record, without reopening a closed trip or changing its KM.
export function correctEarnings(s,date,f) {
  const trip=s.active?.date===date?s.active:s.history.find(t=>t.date===date);
  if(trip) return changeTrip(s,date,t=>({...t,digital:cents(f.digital),cash:cents(f.cash),revision:(t.revision??0)+1}));
  const matches=(s.archive??[]).filter(t=>t.date===date);
  if(matches.length!==1)throw Error('Registro de ganhos não encontrado ou duplicado.');
  const amount=cents(f.amount);
  return {...s,archive:s.archive.map(t=>t.date===date?{...t,amount,revision:(t.revision??0)+1}:t)};
}
export function earnings(s, f, close=false) {
  if(!s.active) throw Error('Abra uma jornada.');
  const trip={...s.active,digital:cents(f.digital),cash:cents(f.cash),revision:(s.active.revision??0)+1};
  if(f.hours) {
    const hours=Number(f.hours.replace(',','.'));
    if(!(hours>0&&hours<=24)) throw Error('Confira as horas trabalhadas.');
    trip.hours=hours;
  }
  for(const key of ['credited','receivable','otherCosts']){
    if(f[key]!==undefined) trip[key]=f[key]?cents(f[key]):null;
  }
  if(!close) return {...s,active:trip};
  const end=odometer(f.km,s.last,true);
  if(end<Math.max(s.last??0,trip.anchor)) throw Error('KM final deve ser igual ou superior a '+kmText(Math.max(s.last??0,trip.anchor))+'. Confira o painel do veículo.');
  return {...s,last:end,active:null,history:[{...trip,end},...s.history],agenda:{...s.agenda,[trip.date]:'Trabalhou'}};
}
// Quantities use up to three decimal places, as printed on fuel receipts.
export function fuelDetails(fields, amount) {
  function positive(raw,label) {
    const text=String(raw??'').trim().replace(/^R\$\s*/,'');
    if(!text)return null;
    if(!/^\d{1,6}(?:[.,]\d{1,3})?$/.test(text))throw Error('Confira '+label+' (até 3 casas decimais).');
    const value=Number(text.replace(',','.'));
    if(!(value>0))throw Error('Informe '+label+' maior que zero.');
    return value;
  }
  let liters=positive(fields.liters,'a quantidade de litros'),literPrice=positive(fields.literPrice,'o preço por litro');
  if(amount>0){
    if(liters===null&&literPrice!==null)liters=Math.round(amount/100/literPrice*1000)/1000;
    if(literPrice===null&&liters!==null)literPrice=Math.round(amount/100/liters*1000)/1000;
    if(liters===0||literPrice===0)throw Error('Confira o valor, os litros e o preço por litro.');
    if(liters!==null&&literPrice!==null&&Math.abs(amount/100-liters*literPrice)>Math.max(.05,.0005*(liters+literPrice)+.01))throw Error('O valor não confere com os litros e o preço por litro. Corrija os dados ou deixe o preço em branco para calculá-lo.');
  }
  return {liters,literPrice};
}
// Estimate based on the current receipt and the preceding real fill odometer.
// Partial fills are not a measurement of actual tank consumption.
export function fuelConsumption(current, rows) {
  if(!Number.isFinite(current.km)||!(current.liters>0))return null;
  const previous=rows.filter(f=>f!==current&&(current.id==null||f.id!==current.id)&&Number.isFinite(f.km)&&typeof f.date==='string'&&f.date<=current.date&&f.km<=current.km)
    .sort((a,b)=>b.km-a.km||b.date.localeCompare(a.date))[0];
  if(!previous)return null;
  const distance=current.km-previous.km;
  if(distance<=0)return null;
  return {distance,kmPerLiter:distance/current.liters,previousKm:previous.km};
}
function validateFuelLink(s,journeyDate,km,date){
 if(!journeyDate)return;
 const all=[...s.history,...(s.active?[s.active]:[])],trip=all.find(t=>t.date===journeyDate);
 if(!trip)return;
 const next=all.filter(t=>t.date>journeyDate&&t.start!=null).sort((a,b)=>a.date.localeCompare(b.date))[0];
 if(date<journeyDate||trip.start!=null&&km<trip.start||next&&km>next.start)throw Error('Abastecimento fora do intervalo. Confira o vínculo e o hodômetro.');
}
export function refuel(s,f,id,today=day()) {
  checkDay(f.date,today,s.startDate??cutoff);
  const amount=cents(f.amount), km=odometer(f.km,s.last,true), journeyDate=f.journeyDate||null;
  if(!amount) throw Error('Informe um valor positivo.');
  if(journeyDate&&journeyDate!==s.active?.date&&!s.history.some(t=>t.date===journeyDate)) throw Error('Jornada inexistente.');
  validateFuelLink(s,journeyDate,km,f.date);
  if(s.fuel.some(x=>x.id===id||(x.date===f.date&&x.km===km&&x.amount===amount))) throw Error('Abastecimento já registrado.');
  const last=Math.max(km,s.last??km);
  const effectiveDate=journeyDate??f.date,revise=t=>t.date===effectiveDate?{...t,...(t.end!=null&&km>t.end?{routesComplete:false,...(t.allocation?{allocationReview:true}:{})}:{}),revision:(t.revision??0)+1}:t;
  return {...s,last,other:s.other+(!s.active&&s.last!==null?last-s.last:0),active:s.active?revise(s.active):null,history:s.history.map(revise),...(s.archive?{archive:s.archive.map(revise)}:{}),fuel:[{id,date:f.date,km,amount,journeyDate,payer:f.payer,method:f.method},...s.fuel]};
}
export function fuelRecord(s,key) {
  const match=/^(fuel|archiveFuel)-(\d+)$/.exec(String(key??''));
  if(!match)return null;
  const list=match[1],index=Number(match[2]),record=s[list]?.[index];
  return record?{list,index,record}:null;
}
export function editedFuelDetails(previous,fields,amount){
  const oldPrice=Number(previous?.literPrice)||null;
  const typedPrice=fields.literPrice?Number(String(fields.literPrice).replace(',','.')):null;
  const typedLiters=fields.liters?Number(String(fields.liters).replace(',','.')):null;
  if(typedLiters>0&&oldPrice!==null&&typedPrice===Number(oldPrice.toFixed(3))&&(amount!==previous.amount||typedLiters!==Number(Number(previous.liters??0).toFixed(3))))
    return fuelDetails({...fields,literPrice:''},amount);
  return fuelDetails(fields,amount);
}
export function correctFuel(s,key,f,expected,today=day()){
  const entry=fuelRecord(s,key);
  if(!entry||JSON.stringify(entry.record)!==expected)throw Error('O abastecimento mudou. Abra a correção novamente no histórico.');
  const {list,index,record}=entry;
  const amount=cents(f.amount);
  if(!amount)throw Error('Informe um valor positivo.');
  const details=editedFuelDetails(record,f,amount);
  let updated={...record,amount,...details};
  if(list==='fuel'){
    checkDay(f.date,today,[s.startDate??cutoff,record.date].sort()[0]);
    const km=odometer(f.km,null,false),journeyDate=f.journeyDate||null;
    if(journeyDate&&journeyDate!==record.journeyDate&&journeyDate!==s.active?.date&&!s.history.some(t=>t.date===journeyDate))throw Error('Jornada inexistente.');
    if(km!==record.km||journeyDate!==record.journeyDate||f.date!==record.date)validateFuelLink(s,journeyDate,km,f.date);
    if(s.fuel.some((x,i)=>i!==index&&x.date===f.date&&x.km===km&&x.amount===amount))throw Error('Já existe outro abastecimento com a mesma data, KM e valor.');
    updated={...updated,date:f.date,km,journeyDate,payer:f.payer,method:f.method,category:f.category,fuelType:f.fuelType};
  }else if(f.category!==undefined){updated.category=f.category;}
  const rows=s[list].map((row,i)=>i===index?updated:row);
  const dates=new Set([record.journeyDate??record.date,updated.journeyDate??updated.date].filter(Boolean));
  const revise=t=>dates.has(t.date)?{...t,...(record.km!==updated.km||record.journeyDate!==updated.journeyDate?{routesComplete:false,...(t.allocation?{allocationReview:true}:{})}:{}),revision:(t.revision??0)+1}:t;
  const last=list==='fuel'?Math.max(s.last??0,updated.km):s.last;
  const other=s.other+(!s.active&&s.last!=null?Math.max(0,last-s.last):0);
  return {...s,[list]:rows,last,other,active:s.active?revise(s.active):null,history:s.history.map(revise),...(s.archive?{archive:s.archive.map(revise)}:{})};
}
export const statuses=['Folga','Mecânico','Férias','Não trabalhou','Planejado','Trabalhou'];
export function schedule(s,date,status,today=day()){
  if(!validDay(date)||date<(s.startDate??cutoff)||!statuses.includes(status)||date>today&&status==='Trabalhou') throw Error('Confira a situação e a data.');
  if((s.active?.date===date||s.history.some(x=>x.date===date)||(s.archive??[]).some(x=>x.date===date))&&status!=='Trabalhou') throw Error('Há uma jornada registrada nesse dia.');
  return {...s,agenda:{...s.agenda,[date]:status}};
}
export function changeTrip(s,date,update) {
  if(s.active?.date===date) return {...s,active:update(s.active)};
  if(s.history.filter(t=>t.date===date).length!==1) throw Error('Jornada inexistente ou duplicada.');
  return {...s,history:s.history.map(t=>t.date===date?update(t):t)};
}
export function allocate(s,date,parts){
 return changeTrip(s,date,t=>{
  const info=intervalInfo(s,t),distance=info.distance;
  if(info.conflict||!(distance>0)||categories.some(k=>!Number.isFinite(parts[k])||parts[k]<0)||Math.abs(categories.reduce((n,k)=>n+parts[k],0)-distance)>.00001)throw Error(info.conflict??'O rateio precisa somar a distância real do intervalo.');
  if(categories.some(k=>routeRows(t).filter(l=>l.category===k).reduce((n,l)=>n+Number(l.km),0)>parts[k]+.00001))throw Error('O rateio não pode ficar abaixo dos deslocamentos registrados.');
  return {...t,allocation:parts,allocationSource:'manual',allocationReview:false,routesComplete:true,revision:(t.revision??0)+1};
 });
}
export function report(t, fuel) {
  const rows=fuel.filter(f=>f.journeyDate===undefined?f.date===t.date:f.journeyDate===t.date);
  const paid=rows.filter(f=>f.method!=='Crédito').reduce((sum,f)=>sum+f.amount,0);
  const total=t.digital+t.cash, goal=goals(t.date).base, parts=t.allocation;
  return [
    'M&A SMART DRIVE 360 → PROJETO LIBERDADE 360',
    'UBER-'+t.date+' · Revisão '+t.revision,
    'Jornada '+show(t.date),
    'Uber + 99 sem espécie: '+brl(t.digital),'Dinheiro recebido: '+brl(t.cash),'Ganhos registrados: '+brl(total),
    'Repasse bancário informado: '+(t.credited==null?'a conciliar':brl(t.credited)),
    'A receber: '+(t.receivable==null?'a confirmar':brl(t.receivable)),
    'Hodômetro inicial: '+kmText(t.start),'Hodômetro final: '+kmText(t.end),
    'Distância medida: '+kmText(t.start==null||t.end==null?null:t.end-t.start),
    parts?'Rateio informado: Uber/99 '+kmText(parts.uber)+' | Cacau '+kmText(parts.cacau)+' | PM '+kmText(parts.pm)+' | Outros '+kmText(parts.outros):'Rateio: a confirmar',
    ...Object.entries(t.estimates??{}).map(([key,leg])=>(key==='pickup'?'Transporte de Meirelis até o trabalho':key==='first'?'Antes da primeira corrida':'Após a última corrida')+': '+kmText(leg.km)+' estimados · '+leg.from+' → '+leg.to),
    'Combustível pago e vinculado: '+brl(paid),
    ...rows.map(f=>f.id+' · '+show(f.date)+' · '+brl(f.amount)+' · '+f.method+' · '+f.payer),
    'Saldo dos ganhos após o desembolso vinculado: '+brl(total-paid)+' (consumo a confirmar)',
    'Outros custos informados: '+(t.otherCosts==null?'a confirmar':brl(t.otherCosts)),
    ...(t.otherCosts==null?[]:['Resultado após desembolso e custos informados: '+brl(total-paid-t.otherCosts)]),
    'Meta: '+brl(goal)+' · '+Math.round(total/goal*100)+'% · '+(total>=goal?'Meta atingida':'Faltam '+brl(goal-total)),
    ...(t.hours?['Horas: '+t.hours+' · Ganhos/h: '+brl(total/t.hours)]:[]),
  ].join('\n');
}




// V32: stable route IDs; real odometers never change when an estimate changes.
export const categories=['uber','pm','cacau','outros'];
export const roundKm=n=>Math.round(n*1000)/1000;
export function categoryOf(id,l){
 if(categories.includes(l?.category))return l.category;
 if(id.startsWith('pickup-pm')||id==='pickup'&&l?.stop==='pm')return 'pm';
 if(id.startsWith('pickup-cacau')||id==='pickup'&&l?.stop==='cacau')return 'cacau';
 return id.startsWith('pickup')?'outros':'uber';
}
export function routeRows(t,includeVoided=false){
 return Object.entries(t?.estimates??{}).filter(([id,l])=>l&&(includeVoided||!l.voidedAt)).map(([id,l])=>({...l,id,category:categoryOf(id,l),date:l.date??t.date})).sort((a,b)=>a.date.localeCompare(b.date)||(a.time??'').localeCompare(b.time??''));
}
export function routeTotal(t){return roundKm(routeRows(t).reduce((n,l)=>n+(Number(l.km)||0),0));}
export function intervalInfo(s,t,fs=(s?.fuel??[]).filter(f=>(f.journeyDate??f.date)===t?.date)){
 if(!t)return {end:null,distance:null,conflict:null,receipt:null};
 const next=[...(s.history??[]),...(s.active?[s.active]:[])].filter(x=>x.date>t.date&&x.start!=null).sort((a,b)=>a.date.localeCompare(b.date))[0];
 const closing=t.end==null?[]:fs.filter(f=>f.journeyDate===t.date&&f.date>=t.date&&Number.isFinite(f.km)&&f.km>=t.end).sort((a,b)=>a.km-b.km||a.date.localeCompare(b.date));
 const receipt=closing[0]??null,end=receipt?.km??t.end??null;
 const distance=t.start!=null&&end!=null?roundKm(end-t.start):null;
 const conflict=distance!=null&&distance<0?'Hodômetro final inferior ao inicial.':next&&end!=null&&end>next.start?'Intervalos sobrepostos: confira o abastecimento e a próxima jornada.':closing.some(f=>next&&f.km>next.start)?'Abastecimento vinculado ultrapassa o início da próxima jornada.':null;
 return {end,distance,conflict,receipt,next};
}
export function allocationInfo(s,t,fs){
 const interval=intervalInfo(s,t,fs),parts={uber:0,pm:0,cacau:0,outros:0,unclassified:0};
 const rows=routeRows(t);
 let conflict=interval.conflict;
 for(const l of rows){
  const km=Number(l.km);if(!Number.isFinite(km)||km<0){conflict='Deslocamento com distância inválida.';continue;}
  parts[l.category]=roundKm(parts[l.category]+km);
 }
 const known=roundKm(categories.reduce((n,k)=>n+parts[k],0)),distance=interval.distance;
 if(distance!=null&&known>distance+.00001)conflict='Deslocamentos excedem o KM real do intervalo.';
 const retained=t?.allocation, validManual=distance>0&&retained&&categories.every(k=>Number.isFinite(retained[k])&&retained[k]>=0)&&Math.abs(categories.reduce((n,k)=>n+retained[k],0)-distance)<.00001;
 const review=Boolean(retained&&(t.allocationReview||!validManual||categories.some(k=>parts[k]>retained[k]+.00001)));
 if(!conflict&&validManual&&!t?.allocationReview)return {...interval,parts:{...retained,unclassified:0},confirmed:true,manual:true,review,known};
 const residual=distance==null?null:roundKm(Math.max(0,distance-known));
 if(!conflict&&distance!=null&&t?.routesComplete===true){parts.uber=roundKm(parts.uber+residual);return {...interval,parts,confirmed:true,manual:false,review,known};}
 parts.unclassified=residual??0;
 return {...interval,conflict,parts,confirmed:false,manual:false,review,known};
}
export function splitAllocation(info,amount){
 if(!info.confirmed||info.conflict||!(info.distance>0)||!Number.isSafeInteger(amount)||amount<0)return null;
 // Allocate cents using the largest remainder, never create a second expense.
 const result=Object.fromEntries(categories.map(k=>[k,Math.floor(amount*info.parts[k]/info.distance)]));
 let rest=amount-categories.reduce((n,k)=>n+result[k],0);
 for(const k of [...categories].sort((a,b)=>(amount*info.parts[b]/info.distance-result[b])-(amount*info.parts[a]/info.distance-result[a])))if(rest>0){result[k]++;rest--;}
 if(rest!==0)throw Error('Rateio não fecha em centavos.');
 return result;
}
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function saveLeg(s,date,fields,id,today=day(),stamp=new Date().toISOString()){
 return changeTrip(s,date,t=>{
  const existing=t.estimates?.[id],editing=fields.editing===true;
  if(editing&&(!existing||existing.voidedAt))throw Error('Deslocamento não encontrado. Recarregue.');
  if(!editing&&existing)throw Error('ID já utilizado.');
  const {category,source}=fields,from=String(fields.from??'').trim(),to=String(fields.to??'').trim(),km=roundKm(Number(fields.km)),legDate=fields.date,time=fields.time??'';
  checkDay(legDate,today,date);
  if(!categories.includes(category)||!from||!to||norm(from)===norm(to)||!(km>0)||!Number.isFinite(km)||time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('Confira categoria, origem, destino, data, hora e distância.');
  if([...s.history,...(s.active?[s.active]:[])].some(x=>routeRows(x).some(l=>!(x.date===date&&l.id===id)&&l.category===category&&l.date===legDate&&norm(l.from)===norm(from)&&norm(l.to)===norm(to)&&(!l.time||!time||l.time===time))))throw Error('Possível deslocamento duplicado. Confira o histórico e use Corrigir manualmente.');
  const interval=intervalInfo(s,t);
  if(interval.receipt&&legDate>interval.receipt.date||interval.next&&legDate>interval.next.date)throw Error('O deslocamento é posterior ao intervalo selecionado.');
  const leg={...existing,category,from,to,km,date:legDate,time,source:source==='map'?'map':'manual',savedAt:stamp,...(existing?{correctionHistory:[...(existing.correctionHistory??[]),Object.fromEntries(Object.entries(existing).filter(([k])=>k!=='correctionHistory'))]}:{})};
  const next={...t,estimates:{...t.estimates,[id]:leg},routesComplete:false,...(t.allocation?{allocationReview:true}:{}),revision:(t.revision??0)+1};
  if(interval.distance!=null&&routeTotal(next)>interval.distance+.00001)throw Error('Os trajetos excedem o KM real do intervalo. Confira as distâncias ou o vínculo do abastecimento.');
  return next;
 });
}
export function deleteLeg(s,date,id,stamp=new Date().toISOString()){
 return changeTrip(s,date,t=>{
  const l=t.estimates?.[id];if(!l||l.voidedAt)throw Error('Deslocamento não encontrado.');
  return {...t,estimates:{...t.estimates,[id]:{...l,voidedAt:stamp,voidReason:'Excluído pelo administrador'}},routesComplete:false,...(t.allocation?{allocationReview:true}:{}),revision:(t.revision??0)+1};
 });
}
export function confirmLegs(s,date){
 return changeTrip(s,date,t=>{
  const info=allocationInfo(s,t);
  if(info.conflict||!(info.distance>0))throw Error(info.conflict??'Confirme os hodômetros reais antes de conciliar.');
  return {...t,routesComplete:true,...(t.allocation?{allocationReview:true}:{}),revision:(t.revision??0)+1};
 });
}
