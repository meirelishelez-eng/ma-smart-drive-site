import * as api from './api.mjs?v=session-20261224-v15';
import {empty,day,brl,cents,show,kmText,goals,greeting,launch,earnings,correctEarnings,odometer,refuel,fuelDetails,fuelConsumption,fuelRecord,correctFuel,editedFuelDetails,statuses,schedule,report,allocate,changeTrip} from './domain.mjs?v=corrigir-abastecimento-20261224-v18';
import {groups,intervals,serviceNotes,services,nextDate,saveServices} from './maintenance.mjs';

const root = document.querySelector('#app');
const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const option=(value,label=value)=>'<option value="'+esc(value)+'">'+esc(label)+'</option>';
const button=(label,action,style='')=>'<button type="button" data-action="'+action+'" class="'+style+'">'+label+'</button>';
const field=(label,name,type='text',value='',extra='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
const dateField=()=>field('Data','date','date',day(),'required');
const kmField=(label='Hodômetro completo',value='')=>field(label,'km','text',value,'inputmode="numeric" required');
const photo=()=>'<details><summary>Ler foto (opcional)</summary><label>Foto do painel, comprovante ou ganhos<input name="photo" type="file" accept="image/*"></label><p data-ocr aria-live="polite"></p></details>';
const wrap=(title,content)=>'<section class="panel" id="screen"><h2>'+title+'</h2>'+content+button('Voltar','home')+'</section>';
const moneyText=value=>(value/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const moneyField=(title,name,value=0,required=true)=>'<label>'+title+'<span class="money-input"><span aria-hidden="true">R$</span><input name="'+name+'" type="text" inputmode="decimal" data-money autocomplete="off" placeholder="0,00" value="'+esc(value==null?'':moneyText(value))+'" '+(required?'required':'')+'></span></label>';
const optionalMoney=(label,name,value)=>moneyField(label,name,value??null,false);
const decimalText=(value,places=3)=>Number(value).toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:places});
const fuelPriceText=value=>Number(value).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:3});
const fuelPriceField=(value)=>'<label>Preço por litro (opcional)<span class="money-input"><span aria-hidden="true">R$</span><input name="literPrice" inputmode="decimal" type="text" autocomplete="off" placeholder="5,999" value="'+esc(value>0?fuelPriceText(value):'')+'"></span></label>';
function fuelEditKey(f){
  const i=s.fuel.indexOf(f);if(i>=0)return 'fuel-'+i;
  const j=(s.archiveFuel??[]).indexOf(f);return j>=0?'archiveFuel-'+j:null;
}
function fuelEditButton(f){const key=fuelEditKey(f);return key?button('Corrigir abastecimento','correct-fuel:'+key):'';}
function fuelHistoryRow(f){return '<div class="history-earning"><div><p>'+esc(f.period??show(f.date))+' · <b>'+brl(f.amount)+'</b>'+fuelHistoryInfo(f)+'</p><small>'+[f.category,f.method,f.payer].filter(Boolean).map(esc).join(' · ')+'</small></div>'+fuelEditButton(f)+'</div>';}
const selectField=(label,name,values,current)=>'<label>'+label+'<select name="'+name+'">'+[...new Set([...(current!==undefined&&current!==null?[current]:[]),...values])].map(v=>'<option value="'+esc(v)+'" '+(v===current?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
function fuelForm(previous=null,archive=false){
  const editing=previous!==null, f=previous??{}, form=editing?'correct-fuel':'fuel';
  const currentJourney=editing?(f.journeyDate??''):(s.active?.date??'');
  const trips=[...new Set([...(s.active?[s.active.date]:[]),...s.history.map(t=>t.date),...(currentJourney?[currentJourney]:[])])];
  return '<form data-form="'+form+'">'+(archive?'<p>Registro antigo: '+esc(f.period??show(f.date))+'. A data e a quilometragem original permanecem como registradas.</p>':field('Data','date','date',f.date??day(),'required')+kmField(editing?'KM deste abastecimento (completo)':'KM real no painel (confirme ou corrija)',f.km??s.last??''))+
    moneyField('Valor do abastecimento','amount',f.amount??0)+field('Quantidade abastecida (litros)','liters','text',f.liters>0?decimalText(f.liters):'','inputmode="decimal" autocomplete="off" placeholder="Ex.: 25,350"')+fuelPriceField(f.literPrice)+
    (archive?'':selectField('Combustível','fuelType',['Não informado','Etanol','Gasolina'],f.fuelType??'Não informado'))+
    '<p data-fuel-preview aria-live="polite">'+(editing?'Confira os dados. Deixe o preço em branco para calculá-lo pelos litros.':'Preencha o valor e os litros, ou o preço por litro, para calcular automaticamente.')+'</p><small>Consumo em km/L é estimado entre abastecimentos. Abastecimentos parciais podem distorcer a média.</small>'+
    (archive?selectField('Finalidade','category',['Uber/99','Outros'],f.category??'Outros'):'<p>Último KM real: '+kmText(s.last)+(editing?' · A correção não reduz o hodômetro geral nem altera o KM inicial ou final da jornada.':' · Confira no painel antes de salvar.')+'</p><label>Jornada<select name="journeyDate"><option value="" '+(!currentJourney?'selected':'')+'>Avulso</option>'+trips.map(d=>'<option value="'+esc(d)+'" '+(d===currentJourney?'selected':'')+'>'+show(d)+(d===s.active?.date?' · Jornada aberta':'')+'</option>').join('')+'</select></label>'+
      selectField('Finalidade','category',['Uber/99','Outros'],f.category??'Uber/99')+selectField('Quem pagou','payer',['Ariadne','Meirelis'],f.payer??'Ariadne')+selectField('Meio de pagamento','method',['Pix','Dinheiro','Débito','Crédito'],f.method??'Pix')+photo())+
    submit(editing?'Salvar correção':'Salvar')+'</form>';
}
const fuelHistoryInfo=f=>{const c=fuelConsumption(f,s.fuel);return (f.liters>0?' · '+decimalText(f.liters)+' L':'')+(f.literPrice>0?' · R$ '+fuelPriceText(f.literPrice)+'/L':'')+(c?' · '+decimalText(c.kmPerLiter,2)+' km/L estimados':'');};
function fuelDashboard(){
  const last=[...s.fuel].sort((a,b)=>b.date.localeCompare(a.date)||b.km-a.km)[0];
  if(!last)return '';
  const c=fuelConsumption(last,s.fuel);
  return '<section class="panel"><h2>Consumo do Grand Siena</h2><p>Último abastecimento: '+show(last.date)+' · '+brl(last.amount)+(last.liters>0?' · '+decimalText(last.liters)+' L':'')+'</p><p><strong>'+(c?decimalText(c.kmPerLiter,2)+' km/L estimados':'Consumo entre abastecimentos: faltam litros ou KM anterior.')+'</strong></p>'+(c?'<small>'+decimalText(c.distance)+' km entre abastecimentos. Leituras parciais podem distorcer a média.</small>':'')+'<div class="actions">'+fuelEditButton(last)+'</div></section>';
}
function updateFuelPreview(form){
  const node=form?.querySelector('[data-fuel-preview]');if(!node)return;
  try{
    const fields=Object.fromEntries(new FormData(form));
    const amount=cents(fields.amount||'0');
    const previous=form.dataset.form==='correct-fuel'?fuelRecord(s,targetFuel)?.record:null;
    const info=previous?editedFuelDetails(previous,fields,amount):fuelDetails(fields,amount);
    let messages=[];
    if(info.liters>0)messages.push('Litros: '+decimalText(info.liters)+' L'+(!fields.liters?' (calculado)':''));
    if(info.literPrice>0)messages.push('Preço por litro: R$ '+fuelPriceText(info.literPrice)+(!fields.literPrice?' (calculado)':''));
    if(info.liters>0&&fields.km){
      try{
        const estimate=fuelConsumption({id:previous?.id??null,date:fields.date,km:odometer(fields.km,previous?null:s.last,!previous),liters:info.liters},s.fuel.filter(f=>f!==previous));
        messages.push(estimate?'Consumo estimado: '+decimalText(estimate.kmPerLiter,2)+' km/L · '+decimalText(estimate.distance)+' km desde o abastecimento anterior.':'Consumo entre abastecimentos: aguardando uma leitura anterior com KM menor.');
      }catch{/* The KM may still be being typed. */}
    }
    node.textContent=messages.join(' | ')||'Preencha o valor e os litros, ou o preço por litro, para calcular automaticamente.';
  }catch(error){node.textContent=error.message;}
}
const submit=(label='Salvar')=>'<button class="primary" type="submit">'+label+'</button>';
let s=empty(),version=0,mode='home',target=null,segment='first',access=null,estimate=null,busy=false,notice='',readOnlyAfterClose=false,pendingScreen=null,targetFuel=null,fuelSnapshot=null;
api.acceptInvitation();
let setup=api.passwordSetupPending();
const todayTrip=()=>s.active??s.history.find(t=>t.date===day());
const selected=()=>s.active?.date===target?s.active:s.history.find(t=>t.date===target);
const allTrips=()=>[...(s.active?[s.active]:[]),...s.history];
function setNotice(message){notice=message;const node=document.querySelector('#notice');if(node)node.textContent=message;}
function go(next){
  if(readOnlyAfterClose){pendingScreen=next;access=null;notice='Jornada encerrada. Entre novamente para continuar.';render();return;}
  mode=next;estimate=null;notice='';render();document.querySelector('#screen')?.scrollIntoView({block:'start'});
}
function routeHistory(t){
  const legs=Object.entries(t?.estimates??{});
  const estimated=legs.reduce((n,[,l])=>n+(Number(l.km)||0),0);
  const measured=t?.start!=null&&s.last!=null?Math.max(0,s.last-t.start):null;
  return '<section class="card"><h2>Deslocamentos da jornada</h2><p>KM inicial real: '+kmText(t?.start)+'</p><p>Último hodômetro real: '+kmText(s.last)+'</p><p>KM de trajetos estimados: '+kmText(estimated)+'</p><p>KM já percorridos (mínimo conhecido): '+kmText(Math.max(measured??0,estimated))+'</p><small>Estimativa parcial; não inclui corridas não registradas e não altera o hodômetro.</small>'+legs.map(([key,l])=>'<p><b>'+ (key==='pickup'?'Origem de Meirelis':key==='first'?'Primeira corrida':'Última corrida')+'</b> · '+esc(l.from)+' → '+esc(l.to)+' · '+kmText(l.km)+(l.savedAt?' · '+esc(new Date(l.savedAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})):'')+'</p>').join('')+button('Registrar deslocamento','map')+'</section>';
}
function performance(t){
  const total=t.digital+t.cash;
  const fuel=s.fuel.filter(f=>f.journeyDate===t.date);
  const cost=fuel.reduce((n,f)=>n+f.amount,0);
  const distance=t.start!=null&&s.last!=null?Math.max(0,s.last-t.start):0;
  return '<section class="card"><h2>Rentabilidade da jornada</h2><p>Abastecimentos vinculados: '+brl(cost)+'</p><p>Saldo após abastecimentos: '+brl(total-cost)+'</p><p>Ganhos por hora: '+(t.hours>0?brl(total/t.hours):'Informe as horas')+'</p><p>Ganhos por KM medido: '+(distance>0?brl(total/distance):'Aguardando KM real')+'</p><small>Saldo de caixa antes de manutenção e demais custos; não equivale ao lucro líquido.</small></section>';
}
function render(){
  const t=todayTrip(), total=(t?.cash??0)+(t?.digital??0), {base,ideal}=goals(t?.date??day()), percent=Math.round(total/base*100);
  const header='<header><strong><b>M&amp;A</b> Smart Drive 360</strong>'+(access&&s.active?'<span>● Jornada ativa</span>':'')+'</header>';
  if(setup){
    root.innerHTML=header+'<section class="panel"><h1>Crie sua senha</h1><p id="notice" role="status">'+esc(notice)+'</p><form data-form="password">'+
      field('Nova senha','password','password','','required minlength="8" autocomplete="new-password"')+submit('Salvar senha')+'</form></section>';
    return;
  }
  if(!access){
    root.innerHTML=header+'<section class="panel"><h1>Entrar no Smart Drive</h1><p id="notice" role="status">'+esc(notice)+'</p>'+
    (api.configured()?'<form data-form="login">'+field('E-mail','email','email','meirelishelez@gmail.com','required readonly autocomplete="username"')+field('Senha','password','password','','required autocomplete="current-password"')+submit('Entrar')+'</form>':'<p>A configuração do acesso está pendente.</p>')+'</section>';
    return;
  }
  root.innerHTML=header+'<section class="greeting"><h1 id="greeting">'+greeting().replace('Ariadne','Meirelis')+'</h1><p>Controle da motorista Ariadne.</p></section>'+
  '<section class="card"><p>Ganhos registrados</p><div class="gains"><strong>'+brl(total)+'</strong><aside><b>'+percent+'%</b> da meta base</aside></div>'+
  '<progress max="100" value="'+Math.min(100,percent)+'" aria-label="Progresso da meta"></progress><div class="goals"><span>Meta base <b>'+brl(base)+'</b></span>'+
  (ideal?'<span>Meta ideal <b>'+brl(ideal)+'</b></span>':'')+'</div><p class="remaining">'+(total<base?'Faltam <b>'+brl(base-total)+'</b> para a meta base.':'Meta atingida')+'</p></section>'+
  '<div class="actions">'+(s.active?button('Atualizar / corrigir ganhos','earn','primary')+button('Finalizar jornada','close')+(s.active.date==='2026-12-23'&&s.active.digital+s.active.cash===2000?button('Remover teste de R$ 20','remove-test'):''):button('Iniciar jornada','start','primary')+button('Já estou trabalhando','resume')+(t?.date==='2026-12-23'&&total===2000?button('Corrigir teste e retomar jornada','restore-test'):'') )+'</div>'+
  (!s.active&&t?'<div class="actions">'+button('Corrigir ganhos','correct-earnings:'+esc(t.date))+'</div>':'')+
  (s.active?routeHistory(s.active)+performance(s.active)+(s.active.date==='2026-12-23'&&s.last===200356?button('Corrigir KM inicial para 200.327','correct-test-km','primary'):''):'')+(s.active?'':'<details><summary>Ferramentas de deslocamento</summary>'+button('Estimar KM por endereço','map')+'</details>')+
  '<nav class="shortcuts" aria-label="Ferramentas do painel">'+button('Abastecer','fuel')+button('Histórico e relatórios','history')+'</nav>'+fuelDashboard()+'<details><summary>Mais opções</summary>'+button('Agenda','agenda')+button('Manutenção','maintenance')+'</details>'+
  '<p id="notice" role="status">'+esc(notice)+'</p>'+screen()+
  '<footer><span>Hodômetro '+kmText(s.last)+' · Outros '+kmText(s.other)+'</span><span>Use somente com o veículo estacionado.</span><div class="actions">'+'<details><summary>Conta e sincronização</summary>'+button('Recarregar dados','reload')+button('Sair','logout')+'</details>'+'</div></footer>';
}
let summaryMonth=day().slice(0,7);
function automaticParts(t){
 if(!t||t.start==null||t.end==null||t.end<=t.start)return null;
 const total=t.end-t.start, p={uber:0,cacau:0,pm:0,outros:0};let recognized=0;
 for(const [key,l] of Object.entries(t.estimates??{})){
  const label=[l.stop,l.from,l.to].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const category=/cacau/.test(label)?'cacau':/\b(?:o?pm|pmesp|copom)\b|cpi[\s-]*7|policia militar/.test(label)?'pm':key==='pickup'?'outros':null;
  const km=Number(l.km);if(category&&Number.isFinite(km)&&km>=0){p[category]+=km;recognized++;}
 }
 if(!recognized)return t.allocation??null;
 for(const k of ['cacau','pm','outros'])p[k]=Math.max(Math.round(p[k]),Number(t.allocation?.[k])||0);
 p.uber=total-p.cacau-p.pm-p.outros;
 return p.uber>=0?p:null;
}
function fuelSplit(t,amount){
 const p=automaticParts(t), d=t?.end-t?.start;
 if(!p||!(d>0)||Object.values(p).some(v=>!Number.isFinite(v)||v<0)||Object.values(p).reduce((n,v)=>n+v,0)!==d)return null;
 const keys=['uber','cacau','pm','outros'], result=Object.fromEntries(keys.map(k=>[k,Math.floor(amount*p[k]/d)]));
 let rest=amount-Object.values(result).reduce((n,v)=>n+v,0);
 for(const k of keys.sort((a,b)=>(amount*p[b]/d-result[b])-(amount*p[a]/d-result[a])))if(rest>0){result[k]++;rest--;}
 return result;
}
function ariSummary(date=null){
  const current=s.history.filter(t=>date?t.date===date:t.date.startsWith(summaryMonth));
  const days=new Map(current.map(t=>[t.date,t.digital+t.cash]));
  for(const row of s.archive??[])if((date?row.date===date:row.date.startsWith(summaryMonth))&&!days.has(row.date)&&Number.isSafeInteger(row.amount))days.set(row.date,row.amount);
  const rows=[...days].sort(([a],[b])=>b.localeCompare(a));
  const total=rows.reduce((n,[,v])=>n+v,0);
  const fuel=[...s.fuel,...(s.archiveFuel??[])].filter(f=>{const d=f.journeyDate??f.date;return date?d===date:(f.month??d?.slice(0,7))===summaryMonth;});
  let uber=0,cacau=0,pm=0,pending=0;
  const grouped=new Map();for(const f of fuel){const d=f.journeyDate??f.date;grouped.set(d,[...(grouped.get(d)??[]),f]);}
  for(const [d,fs] of grouped){const split=fuelSplit(allTrips().find(t=>t.date===d),fs.reduce((n,f)=>n+f.amount,0));if(split){uber+=split.uber;cacau+=split.cacau;pm+=split.pm;pending+=split.outros;}else for(const f of fs){if(f.category==='Uber/99')uber+=f.amount;else if(f.category==='Cacau Park')cacau+=f.amount;else if(f.category==='PM')pm+=f.amount;else pending+=f.amount;}}
  const remaining=total-uber;
  const percent=n=>total?(100*n/total).toLocaleString('pt-BR',{maximumFractionDigits:2})+'%':'—';
  const u=total?Math.min(100,100*uber/total):0, c=total?Math.min(100-u,100*0/total):0, net=100-u-c;
  return '<section aria-label="Distribuição do faturamento" style="display:grid;gap:12px"><h2>Ganhos e abastecimentos da Ari</h2><p>Uber + 99 bruto <strong>'+brl(total)+'</strong></p>'+
    '<div aria-hidden="true" style="width:min(72vw,230px);aspect-ratio:1;margin:auto;border-radius:50%;display:grid;place-items:center;background:conic-gradient('+(!total?'#dbe1de':'#2871bb 0% '+net+'%,#e77b26 '+net+'% '+(net+u)+'%,#8062bd '+(net+u)+'% 100%')+')"><div style="width:74%;height:74%;border-radius:50%;background:#fffdf9;display:grid;place-content:center;text-align:center"><strong style="font-size:clamp(25px,7vw,43px);color:#205f9b">'+percent(remaining)+'</strong><small>Após abastecimentos</small></div></div>'+
    '<p>🔵 Saldo Uber + 99 <strong>'+brl(remaining)+' · '+percent(remaining)+'</strong></p><p>🟠 Abastecimento Uber <strong>'+brl(uber)+' · '+percent(uber)+'</strong></p><p>🟣 Abastecimento outros <strong>'+brl(cacau+pm+pending)+' · '+percent(cacau+pm+pending)+'</strong></p>'+
    
    (!date?'<details open><summary>Ganhos por dia</summary>'+rows.map(([d,v])=>'<div class="history-earning"><p>'+show(d)+' · <b>'+brl(v)+'</b></p>'+button('Corrigir ganhos','correct-earnings:'+esc(d))+'</div>').join('')+'</details>':'')+
    '<details open><summary>Abastecimentos do período</summary>'+fuel.map(fuelHistoryRow).join('')+'</details></section>';
}

function dailyMetrics(t,fuel,split,base,total){
 const lines=[];
 if(t?.hours>0)lines.push('Horas: '+t.hours+' · Bruto/h: '+brl(Math.round(total/t.hours))+' · Lucro/h: '+brl(Math.round(base/t.hours)));
 const p=automaticParts(t);if(p?.uber>0)lines.push('Faturamento/KM Uber: '+brl(Math.round(total/p.uber)));
 if(split&&fuel.every(f=>['Meirelis','Ariadne'].includes(f.payer))){
 const paid=fuel.filter(f=>f.payer==='Meirelis').reduce((n,f)=>n+f.amount,0), due=split.cacau+split.pm;
 if(split.outros===0){const balance=due-paid;lines.push('Acerto estimado: '+(balance>0?'Meirelis → Ariadne '+brl(balance):balance<0?'Ariadne → Meirelis '+brl(-balance):'Quitado pelo rateio (sem considerar transferências)'));}
 else lines.push('Acerto pendente: há deslocamentos sem responsável.');
 }
 return lines;
}
const reserveDefs=[['maintenance','Manutenção',10],['college','Faculdade',10],['vehicle','Financiamento',15]];
function periodFuel(date){return [...s.fuel,...(s.archiveFuel??[])].filter(f=>(f.journeyDate??f.date)===date);}
function tripNumbers(t){
 const fs=periodFuel(t.date),fuel=fs.reduce((n,f)=>n+f.amount,0),split=fuelSplit(t,fuel),uber=split?.uber??fs.filter(f=>f.category==='Uber/99').reduce((n,f)=>n+f.amount,0),gross=t.digital+t.cash,cost=t.otherCosts??0;
 return {gross,fuel,uber,cost,base:gross-uber-cost,km:Math.max(0,(t.end??t.start)-t.start)||0,hours:t.hours??0,meirelis:split?split.cacau+split.pm:0,pending:!split&&fuel>0};
}
function monthReserveMap(month){
 const used={},out={};for(const [k] of reserveDefs)used[k]=0;
 for(const t of allTrips().filter(t=>t.date.startsWith(month)).sort((a,b)=>a.date.localeCompare(b.date))){
 const r=t.optionalReserves??{},base=Math.max(0,tripNumbers(t).base),row={};
 for(const [k,,rate] of reserveDefs){const goal=Number(s.reserveGoals?.[month]?.[k]??0),raw=r[k+'Enabled']?Math.round(base*Number(r[k+'Rate']??rate)/100):0;row[k]=Math.max(0,Math.min(raw,goal>0?goal-used[k]:raw));used[k]+=row[k];}
 out[t.date]=row;
 }return {used,out};
}
function periodReport(start,end){
 const ts=s.history.filter(t=>t.date>=start&&t.date<=end), dates=new Set(ts.map(t=>t.date)), archived=(s.archive??[]).filter(t=>t.date>=start&&t.date<=end&&!dates.has(t.date)), allDates=new Set([...dates,...archived.map(t=>t.date)]);
 const fs=[...s.fuel,...(s.archiveFuel??[])].filter(f=>{const d=f.journeyDate??f.date;return d>=start&&d<=end;});
 const sums={gross:0,fuel:0,uber:0,cost:0,base:0,km:0,hours:0,meirelis:0,pending:0,maintenance:0,college:0,vehicle:0};
 for(const t of ts){const n=tripNumbers(t);for(const k of Object.keys(n))sums[k]+=Number(n[k]);const r=monthReserveMap(t.date.slice(0,7)).out[t.date]??{};for(const [k] of reserveDefs)sums[k]+=r[k]??0;}
 const reserved=reserveDefs.reduce((n,[k])=>n+sums[k],0), archivedGross=archived.reduce((n,t)=>n+(t.amount??0),0), fuelTotal=fs.reduce((n,f)=>n+f.amount,0);
 return ['M&A DRIVE 360 · '+show(start)+' a '+show(end),'Jornadas detalhadas: '+ts.length,'Faturamento total: '+brl(sums.gross+archivedGross),'Abastecimento total: '+brl(fuelTotal),'KM registrados: '+kmText(sums.km),'Combustível Uber (jornadas detalhadas): '+brl(sums.uber),'Parcela Meirelis estimada: '+brl(sums.meirelis),'Lucro operacional detalhado: '+brl(sums.base),...reserveDefs.filter(([k])=>sums[k]>0).map(([k,label])=>'Reserva '+label+': '+brl(sums[k])),'Lucro disponível detalhado: '+brl(sums.base-reserved),...(sums.hours>0&&ts.every(t=>t.hours>0)?['Lucro/h: '+brl(Math.round(sums.base/sums.hours))]:[]),...(sums.pending?['Jornadas com rateio pendente: '+sums.pending]:[]),...(archived.length?['Histórico antigo sem detalhamento: '+brl(archivedGross)+' (fora do lucro calculado)']:[]),'Resumo gerencial: não relançar despesas já conciliadas.'];
}
function shiftDay(date,n){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function consumptionWindow(end,n){
 const start=shiftDay(end,1-n),ts=s.history.filter(t=>t.date>=start&&t.date<=end),fs=[...s.fuel,...(s.archiveFuel??[])].filter(f=>{const d=f.journeyDate??f.date;return d>=start&&d<=end;});
 const km=ts.reduce((n,t)=>n+tripNumbers(t).km,0),liters=fs.reduce((n,f)=>n+(Number(f.liters)||0),0);
 return n+' dias: '+(km>0&&liters>0&&fs.every(f=>Number(f.liters)>0)?(km/liters).toFixed(2).replace('.',',')+' km/l aparente ('+km+' km registrados; '+liters.toFixed(2)+' L)':'dados insuficientes');
}
function periodPanel(){
 const end=summaryMonth===day().slice(0,7)?day():shiftDay(summaryMonth+'-01',32).slice(0,7)+'-01';
 const last=summaryMonth===day().slice(0,7)?end:shiftDay(end,-1);
 const monday=shiftDay(last,-((new Date(last+'T12:00:00Z').getUTCDay()+6)%7));
 const goals=s.reserveGoals?.[summaryMonth]??{}, used=monthReserveMap(summaryMonth).used;
 return '<details open><summary>Metas mensais das reservas</summary><form data-form="reserve-goals">'+reserveDefs.map(([k,label])=>'<p>'+label+': '+brl(used[k])+' / '+(goals[k]>0?brl(goals[k]):'sem teto')+'</p>'+optionalMoney('Meta '+label,k,goals[k]??null)).join('')+submit('Salvar metas')+'</form><small>Ao atingir o teto mensal, novas reservas dessa categoria ficam zeradas. Alterações recalculam o mês.</small></details><details><summary>Consumo médio estimado</summary><p>'+esc(consumptionWindow(last,7))+'</p><p>'+esc(consumptionWindow(last,30))+'</p><small>Quilômetros registrados / litros abastecidos; não é medição tanque a tanque.</small></details>'+[['Semanal',monday,last],['Mensal',summaryMonth+'-01',last]].map(([label,start,end])=>'<details><summary>Fechamento '+label.toLowerCase()+'</summary><pre>'+esc(periodReport(start,end).join('\n'))+'</pre>'+button('Copiar para ChatGPT','period-copy:'+start+':'+end)+button('WhatsApp','period-share:'+start+':'+end)+'</details>').join('');
}
function rateioData(date){
 const t=allTrips().find(x=>x.date===date);
 const archived=(s.archive??[]).find(x=>x.date===date);
 const total=t?t.digital+t.cash:archived?.amount??0;
 const fuel=[...s.fuel,...(s.archiveFuel??[])].filter(f=>(f.journeyDate??f.date)===date);
 const uber=fuel.filter(f=>f.category==='Uber/99').reduce((n,f)=>n+f.amount,0);
 const cacau=fuel.filter(f=>f.category==='Cacau Park').reduce((n,f)=>n+f.amount,0);
 const other=fuel.reduce((n,f)=>n+f.amount,0)-uber-cacau;
 const costs=t?.otherCosts??0;
 const parts=automaticParts(t), distance=t?.start!=null&&t?.end!=null?t.end-t.start:0, fuelTotal=uber+cacau+other;
 const valid=distance>0&&parts&&['uber','cacau','pm','outros'].every(k=>Number.isFinite(parts[k])&&parts[k]>=0)&&Object.values(parts).reduce((n,v)=>n+v,0)===distance;
 const split=valid?Object.fromEntries(['uber','cacau','pm','outros'].map(k=>[k,Math.floor(fuelTotal*parts[k]/distance)])):null;
 if(split){let rest=fuelTotal-Object.values(split).reduce((n,v)=>n+v,0);for(const k of ['uber','cacau','pm','outros'].sort((a,b)=>(fuelTotal*parts[b]/distance-split[b])-(fuelTotal*parts[a]/distance-split[a]))){if(rest>0){split[k]++;rest--;}}}
 const liters=fuel.reduce((n,f)=>n+(Number(f.liters)||0),0), complete=fuel.length>0&&fuel.every(f=>Number(f.liters)>0);
 const optional=t?.optionalReserves??{}, base=total-(split?split.uber:uber)-costs;
 const calc=(k,rate)=>optional[k+'Enabled']?Math.round(Math.max(0,base)*Math.min(100,Math.max(0,Number(optional[k+'Rate']??rate)))/100):0;
 const capped=monthReserveMap(date.slice(0,7)).out[date]??{}; const reserve=capped.maintenance??0,college=capped.college??0,vehicle=capped.vehicle??0;
 const net=base-reserve-college-vehicle;
 const pct=n=>total?(100*n/total).toFixed(1).replace('.',',')+'%':'—';
 return ['M&A DRIVE 360 · '+show(date),'Faturamento: '+brl(total),'KM total rodado: '+(distance>0?kmText(distance):'a confirmar'),...(parts?['KM Uber/99 (por diferença): '+kmText(parts.uber),'KM Cacau: '+kmText(parts.cacau),'KM PM: '+kmText(parts.pm),'KM outros: '+kmText(parts.outros)]:[]),'Abastecimento total: '+brl(fuelTotal),'Abastecimento Uber: '+brl(split?split.uber:uber),'Abastecimento outros: '+brl(split?fuelTotal-split.uber:cacau+other),...(split?['Parcela Meirelis (Cacau + PM): '+brl(split.cacau+split.pm),'Custo médio abastecido/km: '+brl(Math.round(fuelTotal/distance))]:[]),...(complete&&distance>0?['Litros abastecidos: '+liters.toFixed(2).replace('.',','),'Consumo aparente Grand Siena 1.0 2020: '+(distance/liters).toFixed(2).replace('.',',')+' km/l (estimativa; não mede consumo real do tanque)']:['Consumo km/l: informe litros ou preço por litro em todos os abastecimentos.']),split?'Rateio por KM estimado.':'Rateio por KM pendente; valores conforme lançamento.','Outros custos: '+brl(costs),'Lucro antes das reservas: '+brl(base),...dailyMetrics(t,fuel,split,base,total),...(reserve?['Reserva manutenção: '+brl(reserve)+' · '+(optional.maintenanceRate??10)+'% do lucro']:[]),...(college?['Reserva faculdade: '+brl(college)]:[]),...(vehicle?['Reserva financiamento veículo: '+brl(vehicle)]:[]),'Lucro disponível: '+brl(net)+' · '+pct(net),split?'Saldo Uber após custo proporcional estimado e reserva; não equivale ao saldo de caixa.':'Saldo após abastecimento Uber registrado e reserva; rateio pendente.'];
}
function reserveOptions(t){
 if(!t)return '';
 const r=t.optionalReserves??{};
 const options=[['maintenance','Manutenção do veículo',10],['college','Faculdade',10],['vehicle','Financiamento do veículo',15]];
 return '<details><summary>Reservas opcionais</summary><form data-form="optional-reserves">'+options.map(([k,label,rate])=>'<label class="check"><input type="checkbox" name="'+k+'Enabled" value="1" '+(r[k+'Enabled']?'checked':'')+'><span>'+label+' · '+(r[k+'Rate']??rate)+'% do lucro</span></label>').join('')+'<details><summary>Configurar percentuais</summary>'+options.map(([k,label,rate])=>field(label+' (%)',k+'Rate','number',r[k+'Rate']??rate,'min="0" max="100" step="0.1" required')).join('')+'</details><small>Base: lucro após combustível Uber e outros custos. Desmarque para desativar.</small>'+submit('Salvar reservas')+'</form></details>';
}
function financeExport(){
 const t=selected();if(!t)return rateioData(target).join('\n');
 return ['PROJETO LIBERDADE 360 — IMPORTAR E CONCILIAR SEM DUPLICIDADE','UBER-'+t.date+' · Revisão '+t.revision,'Ganhos digitais: '+brl(t.digital)+' | Espécie: '+brl(t.cash),'Hodômetro: '+kmText(t.start)+' → '+kmText(t.end),...rateioData(target),...s.fuel.filter(f=>(f.journeyDate??f.date)===t.date).map(f=>'Comprovante '+f.id+' · '+brl(f.amount)+' · '+f.method+' · '+f.payer),'Rateio é gerencial: não lançar novamente os abastecimentos nem as reservas como despesas pagas.'].join('\n');
}
function dailyPanel(){
 const t=selected();if(!t)return '';
 const lines=rateioData(target), net=lines.find(x=>x.startsWith('Lucro disponível:'))??'';
 return '<section class="card" style="padding:18px;border-radius:20px"><small>JORNADA · '+show(target)+'</small><h2>'+brl(t.digital+t.cash)+'</h2><p>Faturamento bruto</p><p><strong>'+esc(net)+'</strong></p><pre id="rateio-text" style="white-space:pre-wrap;font-size:14px;line-height:1.65">'+esc(lines.join('\n'))+'</pre></section><div class="actions">'+button('Enviar WhatsApp','rateio-share','primary')+button('Copiar para controle financeiro','copy','primary')+'</div>'+'<div class="actions">'+button('Corrigir ganhos','correct-earnings:'+esc(target))+'</div>'+(readOnlyAfterClose?'':reserveOptions(t))+'<details><summary>Ajustes de KM e deslocamentos</summary>'+button('Conferir rateio KM','allocate:'+esc(target))+button('Registrar deslocamento','map:'+esc(target))+'</details>';
}
function rateioScreen(){
 const dates=[...new Set([...allTrips().map(t=>t.date),...(s.archive??[]).map(t=>t.date)])].sort().reverse();
 if(!dates.length)return wrap('Rateio automático','<p>Nenhuma jornada registrada.</p>');
 if(!dates.includes(target))target=dates[0];
 return wrap('Rateio automático','<label>Jornada<select name="rateioDate">'+dates.map(d=>'<option value="'+esc(d)+'" '+(d===target?'selected':'')+'>'+show(d)+'</option>').join('')+'</select></label><pre id="rateio-text">'+esc(rateioData(target).join('\n'))+'</pre>'+button('Copiar resumo para Ari','rateio-copy','primary')+button('Compartilhar WhatsApp','rateio-share')+reserveOptions(selected()));
}

function screen(){
  switch(mode){
    case 'rateio':return rateioScreen();
    case 'start':case 'resume':
      return wrap(mode==='start'?'Iniciar jornada':'Jornada em andamento','<form data-form="'+mode+'">'+dateField()+kmField()+(mode==='resume'?field('Hodômetro inicial, se conhecido','initial','text','','inputmode="numeric"'):'')+photo()+submit()+'</form>');
    case 'correct-earnings': {
      const t=selected(), archived=(s.archive??[]).find(t=>t.date===target);
      if(!t&&!archived)return wrap('Corrigir ganhos','<p>Registro não encontrado.</p>');
      return wrap('Corrigir ganhos · '+show(target),'<p>Substitua os valores anteriores pelos corretos. Os hodômetros, deslocamentos e abastecimentos permanecem como registrados.</p><form data-form="correct-earnings">'+(t?moneyField('Uber + 99 sem espécie','digital',t.digital)+moneyField('Dinheiro recebido em espécie','cash',t.cash):moneyField('Ganhos totais do dia','amount',archived.amount)) +submit('Salvar correção')+'</form>');
    }
    case 'earn':case 'close':
      if(!s.active)return wrap('Ganhos','<p>Nenhuma jornada em andamento. Use o histórico para corrigir ganhos já registrados.</p>');
      return wrap(mode==='earn'?'Atualizar ganhos':'Finalizar jornada','<form data-form="'+mode+'">'+moneyField('Uber + 99 sem espécie','digital',s.active?.digital)+moneyField('Dinheiro recebido em espécie','cash',s.active?.cash)+field('Horas trabalhadas (opcional)','hours','text',s.active?.hours??'','inputmode="decimal"')+(mode==='close'?kmField('KM completo ou últimos três dígitos'):'')+'<details><summary>Repasses e outros custos (opcional)</summary>'+optionalMoney('Repasse bancário efetivamente recebido','credited',s.active?.credited)+optionalMoney('A receber','receivable',s.active?.receivable)+optionalMoney('Outros custos da jornada pagos','otherCosts',s.active?.otherCosts)+'</details>'+photo()+submit()+'</form>');
    case 'fuel':
      return wrap('Abastecimento',fuelForm()+(s.fuel.length?'<details open><summary>Abastecimentos registrados</summary>'+s.fuel.map(fuelHistoryRow).join('')+'</details>':''));
    case 'correct-fuel':{
      const entry=fuelRecord(s,targetFuel);
      if(!entry||JSON.stringify(entry.record)!==fuelSnapshot)return wrap('Corrigir abastecimento','<p>O registro mudou. Abra novamente no histórico para continuar.</p>'+button('Histórico e relatórios','history'));
      return wrap('Corrigir abastecimento',fuelForm(entry.record,entry.list==='archiveFuel')+button('Cancelar correção','history'));
    }
    case 'agenda': {
      const dates=Object.entries(s.agenda).sort(([a],[b])=>a.localeCompare(b));
      const planned=dates.filter(([d,status])=>d>=day()&&status==='Planejado');
      const base=planned.reduce((a,[d])=>a+goals(d).base,0), ideal=planned.reduce((a,[d])=>a+(goals(d).ideal??goals(d).base),0);
      return wrap('Agenda','<form data-form="agenda">'+dateField()+'<label>Situação<select name="status">'+statuses.map(x=>option(x)).join('')+'</select></label>'+submit()+'</form>'+
      '<p>'+planned.length+' dias planejados · '+brl(base)+(ideal!==base?' a '+brl(ideal):'')+' de projeção</p>'+dates.map(([d,status])=>'<p>'+show(d)+' · '+esc(status)+'</p>').join(''));
    }
    case 'history':
      return wrap('Histórico e relatórios','<label>Mês do resumo<select name="summaryMonth">'+[...new Set([summaryMonth,day().slice(0,7),...s.history.map(t=>t.date.slice(0,7)),...(s.archive??[]).map(t=>t.date.slice(0,7))])].sort().reverse().map(m=>'<option value="'+esc(m)+'" '+(m===summaryMonth?'selected':'')+'>'+esc(m.split('-').reverse().join('/'))+'</option>').join('')+'</select></label>'+periodPanel()+ariSummary()+s.history.map(t=>'<div class="actions">'+button(show(t.date)+' · '+brl(t.cash+t.digital),'report:'+esc(t.date))+'</div>').join('')+
      s.fuel.map(fuelHistoryRow).join('')+
      '<p><a href="https://ma-smart-drive-360.floot.app" target="_blank" rel="noopener noreferrer">Consultar histórico antigo no Floot</a></p>');
    case 'report':
      return selected()?wrap('Resumo da jornada',dailyPanel()):'';
    case 'allocate':
      return wrap('Rateio em quilômetros','<p>Rateio calculado ao abrir. Confira as estimativas e ajuste se necessário.</p><pre>'+esc(rateioData(target).join('\n'))+'</pre>'+'<form data-form="allocate">'+Object.entries({uber:'Uber / 99',cacau:'Cacau',pm:'PM',outros:'Outros'}).map(([k,label])=>field(label,k,'number',automaticParts(selected())?.[k]??0,'required min="0"')).join('')+submit()+'</form>'+reserveOptions(selected()));
    case 'map':return mapScreen();
    case 'maintenance':return maintenanceScreen();
    default:return '';
  }
}
function maintenanceScreen(){
  const rows=services(s.maintenance), latest=new Map();
  for(const row of rows) if(!latest.has(row.item)) latest.set(row.item,row);
  const catalog=Object.entries(groups).map(([group,items],i)=>'<details '+(i===0?'open':'')+'><summary>'+group+'</summary>'+items.map(item=>{
    const last=latest.get(item), [km,months]=intervals[item]??[0,0];
    const next=[last?.km!=null&&km?kmText(last.km+km):'',last&&months?show(nextDate(last.date,months)):''].filter(Boolean);
    const base=[km?kmText(km):'',months?months+' meses':''].filter(Boolean).join(' ou ');
    const rule=serviceNotes[item]??(item.startsWith('Pneu')?'Inspecionar e substituir conforme desgaste e condição.':'Inspecionar conforme condição.');
    return '<label class="check"><input type="checkbox" name="items" value="'+esc(item)+'"><span><b>'+esc(item)+'</b><small>'+esc(base||rule)+'</small>'+
      (last?'<small>Último: '+show(last.date)+' · '+kmText(last.km)+'</small>':'')+(next.length?'<small>Próximo: '+next.join(' ou ')+'</small>':'')+'</span></label>';
  }).join('')+'</details>').join('');
  return wrap('Manutenção do Grand Siena','<form data-form="maintenance">'+dateField()+kmField()+catalog+submit('Salvar manutenção')+'</form>'+
  '<p>Nos itens indicados, a referência é o uso severo do manual Fiat.</p><a href="https://servicos.fiat.com.br/content/dam/fiat/products/handbooks/197/2020/handbook-2020-grand-siena.pdf" target="_blank" rel="noreferrer">Manual Fiat</a>'+
  '<details><summary>Histórico de manutenção</summary>'+rows.map(r=>'<p>'+show(r.date)+' · '+esc(r.item)+' · '+kmText(r.km)+'</p>').join('')+'</details>');
}
function mapScreen(){
  const point=segment==='last'?'Onde buscou Meirelis':'Onde deixou Meirelis';
  const street=segment==='pickup'?'Rua onde Meirelis embarcou':segment==='first'?'Onde pegou o primeiro passageiro':'Onde deixou o último passageiro';
  return wrap('Estimar KM por endereço','<div class="actions">'+button('Origem de Meirelis','pickup',segment==='pickup'?'primary':'')+button('Primeira corrida','first',segment==='first'?'primary':'')+button('Última corrida','last',segment==='last'?'primary':'')+'</div>'+
    '<p>Selecione onde deixou ou buscou Meirelis e pesquise a rua da corrida.</p><p>'+(selected()?'Jornada de '+show(target):'Consulta avulsa')+'</p><form data-form="route">'+
    '<label>'+point+'<select name="stop" required>'+option('','Selecione o ponto')+option('cacau','Cacau Park')+option('pm','PM · CPI-7')+'</select></label>'+
    field(street,'street','search','','required autocomplete="off" maxlength="160" placeholder="Rua, número ou bairro em Sorocaba"')+
    '<div id="address-results" aria-live="polite"></div>'+button('Não achei a rua · Buscar também no ViaCEP','wide')+submit('Calcular distância')+'</form>'+
    '<div id="route-result" aria-live="polite"></div>');
}
let lookupTimer, lookupNumber=0, candidates=[], picked=null;
async function lookup(broad=false){
  const input=document.querySelector('[name=street]');
  if(!input||input.value.trim().length<4)return;
  const request=++lookupNumber;
  const result=document.querySelector('#address-results');
  result.textContent='Buscando em Sorocaba…';
  try{
    const data=await api.maps('suggest',{query:input.value.trim(),broad});
    if(request!==lookupNumber||!result.isConnected)return;
    candidates=data.results;
    result.innerHTML=candidates.length?candidates.map((row,i)=>button(esc(row.label)+' · '+esc(row.source),'pick:'+i)).join(''):'Nenhum resultado. Tente bairro, CEP ou ponto próximo.';
  }catch(error){if(request===lookupNumber&&result.isConnected)result.textContent=error.message;}
}
async function persist(next,after='home',recalculate=true){
  if(recalculate)next={...next,history:next.history.map(t=>{const p=automaticParts(t);return p?{...t,allocation:p}:t;})};
  const fresh=await api.token();
  if(!fresh)throw Error('Entre novamente para salvar.');
  version=await api.saveState(fresh,version,next);
  s=next;mode=after;notice='Registro salvo.';render();
}
async function refresh(){
  const fresh=await api.token();
  if(!fresh){access=null;render();return;}
  const loaded=await api.loadState(fresh);
  version=loaded.version;s={...empty(),...loaded.data};access=fresh;render();
}
root.addEventListener('focusin',e=>{
  if(e.target.matches('input[data-money]'))e.target.select();
});
root.addEventListener('focusout',e=>{
  const input=e.target;
  if(!input.matches('input[data-money]'))return;
  if(!input.value.trim()){if(input.required)input.value=moneyText(0);return;}
  try{input.value=moneyText(cents(input.value));}catch{/* Keep invalid text visible for the submit error. */}
});
root.addEventListener('input',e=>{
  if(['fuel','correct-fuel'].includes(e.target.form?.dataset.form)&&['amount','liters','literPrice','km','date'].includes(e.target.name))updateFuelPreview(e.target.form);
  if(e.target.id==='rateio-percent'){document.querySelector('#rateio-text').textContent=rateioData(target).join('\n');return;}
  if(e.target.name==='street'){
    picked=null;estimate=null;lookupNumber++;clearTimeout(lookupTimer);
    document.querySelector('#route-result').replaceChildren();
    document.querySelector('#address-results').replaceChildren();
    lookupTimer=setTimeout(()=>void lookup(),650);
  } else if(e.target.name==='stop'){
    estimate=null;document.querySelector('#route-result')?.replaceChildren();
  }
});
root.addEventListener('change',async e=>{
  if(e.target.name==='rateioDate'){target=e.target.value;render();return;}
  if(e.target.name==='summaryMonth'){summaryMonth=e.target.value;render();return;}
  if(e.target.name!=='photo'||!e.target.files[0])return;
  const form=e.target.form, status=form.querySelector('[data-ocr]');
  if(!('TextDetector' in window)){status.textContent='Leitura automática indisponível neste navegador. Preencha os campos pela foto.';return;}
  status.textContent='Lendo a foto…';
  let bitmap;
  try{
    bitmap=await createImageBitmap(e.target.files[0]);
    const text=(await new window.TextDetector().detect(bitmap)).map(x=>x.rawValue).join(' ');
    const amount=text.match(/R\$\s*(\d{1,6}[,.]\d{2})/i)?.[1], km=text.match(/\b(\d{4,7})\s*km\b/i)?.[1];
    if(km&&form.elements.km)form.elements.km.value=km;
    if(amount&&['fuel','correct-fuel'].includes(form.dataset.form)&&/litro|combust|gasolina|etanol/i.test(text))form.elements.amount.value=moneyText(cents(amount));
    else if(amount&&form.elements.digital&&/ganho|uber|99/i.test(text))form.elements.digital.value=moneyText(cents(amount));
    if(['fuel','correct-fuel'].includes(form.dataset.form))updateFuelPreview(form);
    status.textContent=km||amount?'Confira os valores sugeridos antes de salvar.':'Não foi possível identificar os campos. Preencha manualmente.';
  }catch{status.textContent='Não foi possível ler a imagem. Preencha manualmente.';}finally{bitmap?.close();}
});
root.addEventListener('click',async e=>{
  const el=e.target.closest('[data-action]');if(!el||busy)return;
  const [action,arg]=el.dataset.action.split(':');
  try{
    if(action==='logout'){await api.logout();access=null;s=empty();readOnlyAfterClose=false;pendingScreen=null;go('home');return;}
    if(action==='restore-test'){
      if(!confirm('Remover os R$ 20 de teste e reabrir a jornada de 23/12, preservando o KM inicial registrado?'))return;
      busy=true;
      try{await refresh();const t=s.history.find(x=>x.date==='2026-12-23');
      if(s.active||!t||t.digital+t.cash!==2000||t.start==null)throw Error('Registro mudou ou KM inicial não confirmado. Nenhuma alteração realizada.');
      const {allocation,...rest}=t;
      await persist({...s,history:s.history.filter(x=>x!==t),active:{...rest,end:null,digital:0,cash:0,revision:(t.revision??0)+1}});}finally{busy=false;}return;
    }
    if(action==='correct-test-km'){
      if(!confirm('Corrigir KM inicial para 200.327 e remover a leitura de teste 200.356?'))return;
      busy=true;
      try{await refresh();const t=s.active;
      if(t?.date!=='2026-12-23'||s.last!==200356||![200327,200356].includes(t.start)||![200327,200356].includes(t.anchor)||s.fuel.some(f=>f.km===200356)||s.history.some(h=>h.end===200356||h.start===200356))throw Error('Há registros diferentes ou vinculados ao KM de teste. Nenhuma alteração realizada.');
      await persist({...s,last:200327,active:{...t,start:200327,anchor:200327,revision:(t.revision??0)+1}});}finally{busy=false;}return;
    }
    if(action==='remove-test'){
      if(!confirm('Remover somente os R$ 20 de teste? O KM inicial e a jornada serão preservados.'))return;
      busy=true;
      try{await refresh();if(s.active?.date!=='2026-12-23'||s.active.digital+s.active.cash!==2000)throw Error('Ganhos mudaram. Confira e ajuste manualmente em Atualizar ganhos.');
      await persist({...s,active:{...s.active,digital:0,cash:0,revision:s.active.revision+1}});}finally{busy=false;}return;
    }
    if(action==='reload'){await refresh();setNotice('Dados atualizados.');return;}
    if(action==='auto-km'){
      const t=selected(), form=root.querySelector('[data-form=allocate]'), result=root.querySelector('#km-auto-result');
      if(!t||t.start==null||t.end==null||t.end<t.start)throw Error('Hodômetros inicial e final são necessários.');
      const total=t.end-t.start, legs=t.estimates??{}, parts={uber:0,cacau:0,pm:0,outros:0};
      const pickup=legs.pickup, km=Number(pickup?.km??0);
      const dest=String(pickup?.stop??pickup?.to??'').toLowerCase();
      if(pickup&&(!Number.isFinite(km)||km<0))throw Error('Confira a distância do deslocamento.');
      if(pickup){const key=/cacau/.test(dest)?'cacau':/cpi.?7|polícia militar|policia militar|^pm$/.test(dest)?'pm':'outros';parts[key]=Math.round(km);}
      const outside=parts.cacau+parts.pm+parts.outros;
      if(outside>total)throw Error('Deslocamentos estimados excedem a distância medida.');
      parts.uber=total-outside;
      for(const [key,value] of Object.entries(parts))form.elements[key].value=value;
      const reposition=['first','last'].reduce((n,k)=>n+(Number(legs[k]?.km)||0),0);
      result.textContent='Total medido: '+kmText(total)+' | Fora Uber registrado (estimado): '+kmText(outside)+' | Uber por diferença: '+kmText(parts.uber)+' | Deslocamentos antes/depois das corridas: '+kmText(reposition)+' estimados, já incluídos no saldo Uber. KM de corrida efetiva não comprovado. '+(!pickup?'Sem trajeto de Meirelis registrado. ':'')+'Confira outros deslocamentos e confirme em Salvar.';
      return;
    }
    if(action==='rateio'){target=arg??todayTrip()?.date??null;go('rateio');return;}
    if(action==='rateio-copy'){await navigator.clipboard.writeText(rateioData(target).join('\n'));setNotice('Resumo copiado.');return;}
    if(action==='rateio-share'){window.open('https://wa.me/?text='+encodeURIComponent(rateioData(target).join('\n')),'_blank','noopener,noreferrer');return;}
    if(action==='correct-fuel'){
      const entry=fuelRecord(s,arg);if(!entry)throw Error('Abastecimento não encontrado.');
      targetFuel=arg;fuelSnapshot=JSON.stringify(entry.record);go('correct-fuel');return;
    }
    if(action==='report'||action==='allocate'||action==='correct-earnings'){target=arg;go(action);return;}
    if(action==='map'){target=arg??todayTrip()?.date??null;segment='pickup';picked=null;go('map');return;}
    if(action==='first'||action==='last'||action==='pickup'){segment=action;picked=null;go('map');return;}
    if(action==='wide'){clearTimeout(lookupTimer);await lookup(true);return;}
    if(action==='pick'){
      picked=candidates[Number(arg)];
      if(picked)root.querySelector('[name=street]').value=picked.label;
      root.querySelector('#address-results').replaceChildren();
      return;
    }
    if(action==='save-route'&&estimate&&selected()){
      if(selected().estimates?.[segment]&&!confirm('Substituir a estimativa anterior deste trecho? Não será somada duas vezes.'))return;
      busy=true;await persist(changeTrip(s,target,t=>({...t,estimates:{...t.estimates,[segment]:{...estimate,savedAt:new Date().toISOString()}},revision:t.revision+1})),s.active?.date===target?'home':'report');return;
    }
    if(action.startsWith('period-copy:')||action.startsWith('period-share:')){
 const [kind,start,end]=action.split(':');const msg=periodReport(start,end).join('\n');
 if(kind==='period-copy'){await navigator.clipboard.writeText(msg);setNotice('Fechamento copiado.');}else window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank','noopener,noreferrer');return;
 }
 if(action==='copy'){
      try{await navigator.clipboard.writeText(financeExport());setNotice('Relatório copiado.');}
      catch{setNotice('Selecione o texto do relatório para copiar.');}
      return;
    }
    go(action);
  }catch(error){setNotice(error.message);}finally{if(action==='save-route')busy=false;}
});
root.addEventListener('submit',async e=>{
  e.preventDefault();
  if(busy)return;
  busy=true;
  const form=e.target, data=new FormData(form), f=Object.fromEntries(data);
  const saveButton=form.querySelector('button[type=submit]'), originalLabel=saveButton?.textContent;
  if(saveButton){saveButton.disabled=true;saveButton.textContent='Aguarde…';}
  try {
    switch(form.dataset.form){
      case 'password':await api.setPassword(f.password);setup=false;await refresh();break;
      case 'login':{
        await api.login(f.email,f.password);
        readOnlyAfterClose=false;
        await refresh();
        if(access&&pendingScreen){const next=pendingScreen;pendingScreen=null;go(next);}
        break;
      }
      case 'start':case 'resume':await persist(launch(s,{...f,resume:form.dataset.form==='resume'}));break;
      case 'earn':await persist(earnings(s,f),'home',false);break;
      case 'correct-earnings':{
        const next=correctEarnings(s,target,f);
        await persist(next,s.active?.date===target?'home':next.history.some(t=>t.date===target)?'report':'history',false);
        break;
      }
      case 'close':target=s.active.date;await persist(earnings(s,f,true),'report');api.clearSession();readOnlyAfterClose=true;notice='Jornada salva. Você pode copiar o relatório; para editar, entre novamente.';render();break;
      case 'correct-fuel':{
        const next=correctFuel(s,targetFuel,f,fuelSnapshot);
        await persist(next,'history',false);targetFuel=null;fuelSnapshot=null;
        break;
      }
      case 'fuel':{
        const next=refuel(s,f,crypto.randomUUID());
        if(s.fuel.some(x=>x.date===next.fuel[0].date&&x.km===next.fuel[0].km&&x.amount===next.fuel[0].amount&&x.payer===next.fuel[0].payer)&&!window.confirm('Possível abastecimento duplicado. Salvar mesmo assim?'))break;
        const details=fuelDetails(f,next.fuel[0].amount);
        next.fuel[0]={...next.fuel[0],category:f.category,...details,fuelType:f.fuelType};
        await persist(next);break;
      }
      case 'agenda':await persist(schedule(s,f.date,f.status),'agenda');break;
      case 'maintenance':await persist(saveServices(s,data.getAll('items'),f.date,odometer(f.km,s.last),day()),'maintenance');break;
      case 'reserve-goals':{
 const goals={};for(const [k] of reserveDefs){goals[k]=f[k]?cents(f[k]):0;}
 await persist({...s,reserveGoals:{...s.reserveGoals,[summaryMonth]:goals}},'history');break;
 }
 case 'optional-reserves':{
 const r={};let sum=0;
 for(const k of ['maintenance','college','vehicle']){const rate=Number(f[k+'Rate']);if(!Number.isFinite(rate)||rate<0||rate>100)throw Error('Percentual inválido.');r[k+'Rate']=rate;r[k+'Enabled']=f[k+'Enabled']==='1';if(r[k+'Enabled'])sum+=rate;}
 if(sum>100)throw Error('Reservas não podem ultrapassar 100% do lucro.');
 await persist(changeTrip(s,target,t=>({...t,optionalReserves:r,revision:(t.revision??0)+1})),mode);break;
 }
 case 'allocate':await persist(allocate(s,target,{uber:Number(f.uber),cacau:Number(f.cacau),pm:Number(f.pm),outros:Number(f.outros)}),'report');break;
      case 'route': {
        const routeResult=form.parentElement.querySelector('#route-result');
        routeResult.textContent='Calculando…';
        estimate=await api.maps('route',{stop:f.stop,segment:segment==='pickup'?'last':segment,query:f.street,choice:picked});
        estimate={...estimate,stop:f.stop};
        if(!routeResult.isConnected)break;
        routeResult.innerHTML='<p><b>'+kmText(estimate.km)+' estimados</b></p><p>'+esc(estimate.from)+' → '+esc(estimate.to)+'</p>'+
          (selected()?button('Confirmar pontos e salvar','save-route','primary'):'');
        break;
      }
    }
  }catch(error){setNotice(error.message);let msg=form.querySelector('[data-save-error]');if(!msg){msg=document.createElement('p');msg.dataset.saveError='true';msg.setAttribute('role','alert');msg.style.color='#b42318';form.append(msg);}msg.textContent=error.message;if(form.dataset.form==='route'){const node=root.querySelector('#route-result');if(node)node.textContent='Confira os pontos e tente novamente.';}}finally{busy=false;if(saveButton){saveButton.disabled=false;saveButton.textContent=originalLabel;}}
});
setInterval(()=>{const node=document.querySelector('#greeting');if(node)node.textContent=greeting().replace('Ariadne','Meirelis');},15000);
render();
if(!setup)refresh().catch(error=>{access=null;setNotice(error.message);render();});

