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
export function refuel(s,f,id,today=day()) {
  checkDay(f.date,today,s.startDate??cutoff);
  const amount=cents(f.amount), km=odometer(f.km,s.last,true), journeyDate=f.journeyDate||null;
  if(!amount) throw Error('Informe um valor positivo.');
  if(journeyDate&&journeyDate!==s.active?.date&&!s.history.some(t=>t.date===journeyDate)) throw Error('Jornada inexistente.');
  if(s.fuel.some(x=>x.id===id||(x.date===f.date&&x.km===km&&x.amount===amount))) throw Error('Abastecimento já registrado.');
  const last=Math.max(km,s.last??km);
  const effectiveDate=journeyDate??f.date,revise=t=>t.date===effectiveDate?{...t,revision:(t.revision??0)+1}:t;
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
    if(s.fuel.some((x,i)=>i!==index&&x.date===f.date&&x.km===km&&x.amount===amount))throw Error('Já existe outro abastecimento com a mesma data, KM e valor.');
    updated={...updated,date:f.date,km,journeyDate,payer:f.payer,method:f.method,category:f.category,fuelType:f.fuelType};
  }else if(f.category!==undefined){updated.category=f.category;}
  const rows=s[list].map((row,i)=>i===index?updated:row);
  const dates=new Set([record.journeyDate??record.date,updated.journeyDate??updated.date].filter(Boolean));
  const revise=t=>dates.has(t.date)?{...t,revision:(t.revision??0)+1}:t;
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
  if(!s.history.some(t=>t.date===date)) throw Error('Jornada inexistente.');
  return {...s,history:s.history.map(t=>t.date===date?update(t):t)};
}
export function allocate(s,date,parts){
  return changeTrip(s,date,t=>{
    if(t.start==null||t.end==null||Object.values(parts).some(x=>!Number.isInteger(x)||x<0)||Object.values(parts).reduce((a,b)=>a+b,0)!==t.end-t.start) throw Error('O rateio precisa somar a distância medida.');
    return {...t,allocation:parts,allocationSource:'manual',revision:(t.revision??0)+1};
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


