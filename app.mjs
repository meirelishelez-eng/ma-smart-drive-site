import * as api from './api.mjs?v=auditoria-20261224-v22';
import {empty,day,brl,cents,show,kmText,goals,greeting,launch,earnings,correctEarnings,odometer,refuel,fuelDetails,fuelConsumption,fuelRecord,correctFuel,editedFuelDetails,statuses,schedule,report,allocate,changeTrip} from './domain.mjs?v=auditoria-20261224-v22';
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
  const currentJourney=editing?(f.journeyDate??''):(s.active?.date??s.history.slice().sort((a,b)=>b.date.localeCompare(a.date))[0]?.date??'');
  const previousJourney=s.history.filter(t=>t.date<(f.date??day())).sort((a,b)=>b.date.localeCompare(a.date))[0];
  const trips=[...new Set([...(s.active?[s.active.date]:[]),...s.history.map(t=>t.date),...(currentJourney?[currentJourney]:[])])];
  return '<form data-form="'+form+'">'+(archive?'<p>Registro antigo: '+esc(f.period??show(f.date))+'. A data e a quilometragem original permanecem como registradas.</p>':field('Data','date','date',f.date??day(),'required')+kmField(editing?'KM deste abastecimento (completo)':'KM real no painel (confirme ou corrija)',f.km??s.last??''))+
    moneyField('Valor do abastecimento','amount',f.amount??0)+field('Quantidade abastecida (litros)','liters','text',f.liters>0?decimalText(f.liters):'','inputmode="decimal" autocomplete="off" placeholder="Ex.: 25,350"')+fuelPriceField(f.literPrice)+
    (archive?'':selectField('Combustível','fuelType',['Não informado','Etanol','Gasolina'],f.fuelType??'Não informado'))+
    '<p data-fuel-preview aria-live="polite">'+(editing?'Confira os dados. Deixe o preço em branco para calculá-lo pelos litros.':'Preencha o valor e os litros, ou o preço por litro, para calcular automaticamente.')+'</p><small>Consumo em km/L é estimado entre abastecimentos. Abastecimentos parciais podem distorcer a média.</small>'+
    (archive?selectField('Finalidade','category',['Uber/99','Outros'],f.category??'Outros'):'<p>Último KM real: '+kmText(s.last)+(editing?' · A correção não reduz o hodômetro geral nem altera o KM inicial ou final da jornada.':' · Confira no painel antes de salvar.')+'</p><p>Abasteceu antes da nova jornada? Confira a jornada anterior sugerida. O rateio considera o hodômetro do abastecimento posterior, sem alterar a data do comprovante ou o início da nova jornada.</p><label>Jornada para rateio<select name="journeyDate"><option value="" '+(!currentJourney?'selected':'')+'>Avulso</option>'+trips.map(d=>'<option value="'+esc(d)+'" '+(d===currentJourney?'selected':'')+'>'+show(d)+(d===s.active?.date?' · Jornada aberta':d===previousJourney?.date?' · Jornada anterior':'')+'</option>').join('')+'</select></label>'+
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
let s=empty(),version=0,mode='home',target=null,segment='first',access=null,estimate=null,busy=false,notice='',readOnlyAfterClose=false,pendingScreen=null,targetFuel=null,fuelSnapshot=null,shareDraft=null;
api.acceptInvitation();
let setup=api.passwordSetupPending();
const todayTrip=()=>s.active??s.history.find(t=>t.date===day());
const selected=()=>target?(s.active?.date===target?s.active:s.history.find(t=>t.date===target)):null;
const allTrips=()=>[...(s.active?[s.active]:[]),...s.history];
function setNotice(message){notice=message;const node=document.querySelector('#notice');if(node)node.textContent=message;}
function go(next){
  if(readOnlyAfterClose){pendingScreen=next;access=null;notice='Jornada encerrada. Entre novamente para continuar.';render();return;}
  mode=next;estimate=null;lookupNumber++;routeNumber++;clearTimeout(lookupTimer);notice='';shareDraft=null;render();document.querySelector('#screen')?.scrollIntoView({block:'start'});
}
const routeTotal=t=>Math.round(Object.values(t?.estimates??{}).reduce((sum,l)=>sum+(Number.isFinite(Number(l?.km))&&Number(l.km)>=0?Number(l.km):0),0)*1000)/1000;
function routeLegs(t,segment,leg){const estimates={...t.estimates};return {...estimates,[segment]:leg};}
function manualEditLeg(t,key,l){return '<details><summary>Corrigir manualmente</summary><form data-form="edit-leg"><input type="hidden" name="tripDate" value="'+esc(t.date)+'"><input type="hidden" name="legKey" value="'+esc(key)+'">'+field('Origem','from','text',l.from,'required')+field('Destino','to','text',l.to,'required')+field('Distância (km)','distance','text',l.km,'required inputmode="decimal"')+field('Data do trecho','legDate','date',l.date??t.date,'required')+field('Horário (opcional)','legTime','time',l.time??'')+submit('Salvar correção')+'</form></details>';}
function routeHistory(t){
  const legs=Object.entries(t?.estimates??{});
  const estimated=routeTotal(t);
  const end=s.active?.date===t?.date?s.last:t?.end;
  const measured=t?.start!=null&&end!=null?Math.max(0,end-t.start):null;
  return '<section class="card"><h2>Deslocamentos da jornada</h2><p>KM inicial real: '+kmText(t?.start)+'</p><p>Último hodômetro real: '+kmText(s.last)+'</p><p>KM de trajetos estimados: '+kmText(estimated)+'</p><p>KM já percorridos (mínimo conhecido): '+kmText(Math.max(measured??0,estimated))+'</p><small>Estimativa parcial; não inclui corridas não registradas e não altera o hodômetro.</small>'+legs.map(([key,l])=>'<p><b>'+ (key.startsWith('pickup-pm')?'Transporte PM':key.startsWith('pickup-cacau')?'Transporte Cacau':key==='pickup'?'Origem de Meirelis':key==='first'?'Primeira corrida':'Última corrida')+'</b> · '+esc(l.from)+' → '+esc(l.to)+' · '+kmText(l.km)+' '+manualEditLeg(t,key,l)+button('Excluir deslocamento','delete-leg:'+esc(key)+':'+esc(t.date),'danger')+(l.savedAt?' · '+esc(new Date(l.savedAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})):'')+'</p>').join('')+button('Registrar deslocamento','map'+(t?.date?':'+esc(t.date):''))+'</section>';
}
function performance(t){
  const total=t.digital+t.cash;
  const fuel=periodFuel(t.date);
  const cost=tripNumbers(t).uber;
  const distance=t.start!=null&&s.last!=null?Math.max(0,s.last-t.start):0;
  return '<section class="card"><h2>Rentabilidade da jornada</h2><p>Combustível Uber registrado: '+brl(cost)+'</p><p>Saldo após combustível Uber: '+brl(total-cost)+'</p><p>Ganhos por hora: '+(t.hours>0?brl(total/t.hours):'Informe as horas')+'</p><p>Ganhos por KM medido: '+(distance>0?brl(total/distance):'Aguardando KM real')+'</p><small>Saldo de caixa antes de manutenção e demais custos; não equivale ao lucro líquido.</small></section>';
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
    (api.configured()?'<form data-form="login">'+field('E-mail','email','email','meirelishelez@gmail.com','required readonly autocomplete="username"')+field('Senha','password','password','','required autocomplete="current-password"')+submit('Entrar')+'</form>'+(api.hasSession()?button('Tentar recuperar sessão','reload'):''):'<p>A configuração do acesso está pendente.</p>')+'</section>';
    return;
  }
  if(shareDraft){root.innerHTML=header+'<p id="notice" role="status">'+esc(notice)+'</p>'+shareDraftPanel();return;}
  const navigation='<nav class="shortcuts" aria-label="Ferramentas do painel">'+button('Painel','home',mode==='home'?'nav-active':'')+button('Abastecer','fuel',mode==='fuel'?'nav-active':'')+button('Deslocamento','map',mode==='map'?'nav-active':'')+button('Histórico e relatórios','history',mode==='history'?'nav-active':'')+'</nav>';
  const footer='<footer><span>Hodômetro '+kmText(s.last)+' · Outros '+kmText(s.other)+'</span><span>Use somente com o veículo estacionado.</span><details><summary>Mais opções e conta</summary><div class="actions">'+button('Agenda','agenda')+button('Manutenção','maintenance')+'</div><div class="actions">'+button('Conversa financeira','share-settings')+button('Recarregar dados','reload')+button('Sair','logout')+'</div></details></footer>';
  const noticeBlock='<p id="notice" role="status">'+esc(notice)+'</p>';
  if(mode!=='home'){root.innerHTML=header+navigation+noticeBlock+screen()+footer;return;}
  const stats=t?homeStats(t):'';
  root.innerHTML=header+'<section class="greeting"><h1 id="greeting">'+greeting().replace('Ariadne','Meirelis')+'</h1><p>Ariadne · '+show(t?.date??day())+'</p></section>'+
  '<section class="card"><p>Ganhos '+(s.active?'da jornada':'registrados')+'</p><div class="gains"><strong>'+brl(total)+'</strong><aside><b>'+percent+'%</b> da meta</aside></div>'+
  '<progress max="100" value="'+Math.min(100,Math.max(0,percent))+'" aria-label="Progresso da meta"></progress><div class="goals"><span>Meta base <b>'+brl(base)+'</b></span>'+
  (ideal?'<span>Meta ideal <b>'+brl(ideal)+'</b></span>':'')+'</div><p class="remaining">'+(total<base?'Faltam <b>'+brl(base-total)+'</b> para a meta base.':'Meta atingida')+'</p></section>'+
  '<div class="actions primary-actions">'+(s.active?button('Atualizar / corrigir ganhos','earn','primary')+button('Finalizar jornada','close'):button('Iniciar jornada','start','primary')+button('Já estou trabalhando','resume'))+'</div>'+
  navigation+noticeBlock+stats+
  (t?'<section class="panel share-card"><h2>'+(s.active?'Resumo em andamento':'Fechamento do dia')+'</h2>'+shareButtons(t.date)+button('Ver relatório completo','report:'+esc(t.date))+'</section>':'')+
  (s.active?suggestions(s.active)+'<details class="panel compact-details"><summary>Deslocamentos e rentabilidade</summary>'+routeHistory(s.active)+performance(s.active)+'</details>':'')+
  fuelDashboard()+
  ((s.active?.date==='2026-12-23'&&s.active.digital+s.active.cash===2000)||(s.active?.date==='2026-12-23'&&s.last===200356)||(!s.active&&t?.date==='2026-12-23'&&total===2000)?'<details class="panel"><summary>Correções de registros de teste</summary>'+(s.active?.date==='2026-12-23'&&s.active.digital+s.active.cash===2000?button('Remover teste de R$ 20','remove-test'):'')+(s.active?.date==='2026-12-23'&&s.last===200356?button('Corrigir KM inicial para 200.327','correct-test-km'):'')+(!s.active&&t?.date==='2026-12-23'&&total===2000?button('Corrigir teste e retomar jornada','restore-test'):'')+'</details>':'')+footer;

}
let summaryMonth=day().slice(0,7);
function metric(label,value){return '<div class="metric"><small>'+label+'</small><strong>'+esc(value)+'</strong></div>';}
function homeStats(t){
 const total=t.digital+t.cash, n=tripNumbers(t), active=s.active?.date===t.date;
 const measured=t.start!=null?(active?Math.max(0,(s.last??t.start)-t.start):t.end==null?null:t.end-t.start):null;
 const estimates=routeTotal(t);
 const known=active?Math.max(measured??0,estimates):measured;
 const reserve=monthReserveMap(t.date.slice(0,7)).out[t.date]??{};
 const available=n.base-reserveDefs.reduce((sum,[k])=>sum+(reserve[k]??0),0);
 return '<section class="metrics">'+metric('Combustível registrado',brl(n.fuel))+metric(active?'KM conhecido (parcial)':'KM real',known==null?'A confirmar':kmText(known))+metric('KM deslocamentos registrados',kmText(estimates))+metric('Ganhos por hora',t.hours>0?brl(total/t.hours):'A informar')+metric(n.pending||active?'Saldo estimado':'Saldo após reservas',brl(available))+'</section>';
}
function suggestions(t){
 const items=[];
 if(!t.hours)items.push({text:'Informe as horas para acompanhar ganhos por hora.',action:'earn',label:'Informar'});
 if(!Object.keys(t.estimates??{}).length)items.push({text:'Registre os deslocamentos para facilitar o rateio de KM.',action:'map',label:'Registrar'});
 if(s.fuel.some(f=>f.journeyDate===t.date&&!(f.liters>0)))items.push({text:'Complete os litros do abastecimento para melhorar o consumo estimado.',action:'fuel',label:'Conferir'});
 if(!items.length)return '';
 return '<section class="panel suggestions"><h2>Sugestões</h2>'+items.slice(0,2).map(x=>'<div class="suggestion"><p>'+esc(x.text)+'</p>'+button(x.label,x.action)+'</div>').join('')+'</section>';
}
const allocationKeys=['uber','cacau','pm','outros'];
function validParts(t,p){
 return Boolean(t&&t.start!=null&&t.end!=null&&t.end>t.start&&p&&allocationKeys.every(k=>Number.isInteger(p[k])&&p[k]>=0)&&allocationKeys.reduce((n,k)=>n+p[k],0)===t.end-t.start);
}
function cycleParts(t,fs){
 if(!t||t.start==null||t.end==null)return null;
 const linked=fs.filter(f=>f.journeyDate===t.date&&f.date>t.date&&Number.isFinite(f.km)&&f.km>=t.end).sort((a,b)=>a.km-b.km)[0];
 if(!linked)return null;
 const extra=linked.km-t.end;if(extra<=0)return null;
 const legs=Object.entries(t.estimates??{}).filter(([k])=>k.startsWith('pickup'));
 const p={uber:0,cacau:0,pm:0,outros:0};
 for(const [k,l] of legs){const km=Math.round(Number(l.km));if(!Number.isFinite(km)||km<0)return null;const cat=k.startsWith('pickup-pm')||l.stop==='pm'?'pm':k.startsWith('pickup-cacau')||l.stop==='cacau'?'cacau':'outros';p[cat]+=km;}
 const total=linked.km-t.start; p.uber=total-p.cacau-p.pm-p.outros;
 return p.uber>=0&&legs.length?p:null;
}
function suggestedParts(t){
 if(!t||t.start==null||t.end==null||t.end<=t.start)return null;
 const pickups=Object.entries(t.estimates??{}).filter(([k])=>k.startsWith('pickup'));
 if(!pickups.length)return null;
 const p={uber:0,cacau:0,pm:0,outros:0};
 for(const [key,leg] of pickups){const km=Number(leg.km);if(!Number.isFinite(km)||km<0)return null;const category=key.startsWith('pickup-pm')||leg.stop==='pm'?'pm':key.startsWith('pickup-cacau')||leg.stop==='cacau'?'cacau':'outros';p[category]+=Math.round(km);}
 p.uber=t.end-t.start-p.cacau-p.pm-p.outros;
 return validParts(t,p)?p:null;
}
function automaticParts(t){
 // Preserve explicit and previously saved valid allocations. Do not silently overwrite historical values.
 if(validParts(t,t?.allocation))return t.allocation;
 return suggestedParts(t);
}
function fuelSplit(t,amount,fs=periodFuel(t?.date)){
 const cycle=cycleParts(t,fs),p=cycle??automaticParts(t),d=cycle?Object.values(cycle).reduce((a,b)=>a+b,0):t?.end-t?.start;
 if(!cycle&&!validParts(t,p)||!d)return null;
 const keys=[...allocationKeys], result=Object.fromEntries(keys.map(k=>[k,Math.floor(amount*p[k]/d)]));
 let rest=amount-Object.values(result).reduce((n,v)=>n+v,0);
 for(const k of keys.sort((a,b)=>(amount*p[b]/d-result[b])-(amount*p[a]/d-result[a])))if(rest>0){result[k]++;rest--;}
 return result;
}
function ariSummary(date=null){
  const current=s.history.filter(t=>date?t.date===date:t.date.startsWith(summaryMonth));
  const days=new Map(current.map(t=>[t.date,t.digital+t.cash]));
  for(const row of s.archive??[])if((date?row.date===date:row.date.startsWith(summaryMonth))&&!days.has(row.date)&&row.date!==s.active?.date&&Number.isSafeInteger(row.amount))days.set(row.date,row.amount);
  const rows=[...days].sort(([a],[b])=>b.localeCompare(a));
  const total=rows.reduce((n,[,v])=>n+v,0);
  const historyFuel=allFuel().filter(f=>{const d=fuelDate(f);return date?d===date:(d?.slice(0,7)??f.month)===summaryMonth;});
  const fuel=historyFuel.filter(f=>!(s.active&&fuelDate(f)===s.active.date));
  let uber=0,cacau=0,pm=0,pending=0;
  const grouped=new Map();for(const f of fuel){const d=f.journeyDate??f.date;grouped.set(d,[...(grouped.get(d)??[]),f]);}
  for(const [d,fs] of grouped){const split=fuelSplit(allTrips().find(t=>t.date===d),fs.reduce((n,f)=>n+f.amount,0));if(split){uber+=split.uber;cacau+=split.cacau;pm+=split.pm;pending+=split.outros;}else for(const f of fs){if(f.category==='Uber/99')uber+=f.amount;else if(f.category==='Cacau Park')cacau+=f.amount;else if(f.category==='PM')pm+=f.amount;else pending+=f.amount;}}
  const remaining=total-uber;
  return '<section class="monthly-summary"><h2>Resumo do mês · jornadas fechadas</h2><div class="metrics">'+metric('Faturamento Uber + 99',brl(total))+metric('Saldo após combustível Uber',brl(remaining))+metric('Abastecimento Uber',brl(uber))+metric('Outros / pendentes',brl(cacau+pm+pending))+'</div></section>'+
    (!date?'<details open><summary>Jornadas · '+rows.length+'</summary>'+rows.map(([d,v])=>'<div class="history-earning"><div><small>'+show(d)+'</small><p><b>'+brl(v)+'</b></p></div><div class="row-actions">'+button('Relatório','report:'+esc(d))+button('Corrigir ganhos','correct-earnings:'+esc(d))+'</div></div>').join('')+'</details>':'')+
    '<details><summary>Abastecimentos · '+historyFuel.length+'</summary>'+historyFuel.map(fuelHistoryRow).join('')+'</details>';

}

function dailyMetrics(t,fuel,split,base,total){
 const lines=[];
 if(t?.hours>0)lines.push('Horas: '+t.hours+' · Bruto/h: '+brl(Math.round(total/t.hours))+' · Lucro/h: '+brl(Math.round(base/t.hours)));
 const p=automaticParts(t);if(p?.uber>0)lines.push('Faturamento/KM Uber: '+brl(Math.round(total/p.uber)));
 if(split&&fuel.length&&fuel.every(f=>['Meirelis','Ariadne'].includes(f.payer))){
 const paid=fuel.filter(f=>f.payer==='Meirelis').reduce((n,f)=>n+f.amount,0), due=split.cacau+split.pm;
 if(split.outros===0){const balance=due-paid;lines.push('Acerto estimado: '+(balance>0?'Meirelis → Ariadne '+brl(balance):balance<0?'Ariadne → Meirelis '+brl(-balance):'Sem diferença pelo rateio (não confirma transferências)'));}
 else lines.push('Acerto pendente: há deslocamentos sem responsável.');
 }
 return lines;
}
const reserveDefs=[['maintenance','Manutenção',10],['college','Faculdade',10],['vehicle','Financiamento',15]];
function fuelDate(f){return f.journeyDate??f.date;}
function allFuel(state=s){return [...state.fuel,...(state.archiveFuel??[])];}
function periodFuel(date,state=s){return allFuel(state).filter(f=>fuelDate(f)===date);}
function receiptKey(f){
 if(f.id)return String(f.id);
 const archived=(s.archiveFuel??[]).indexOf(f);if(archived>=0)return 'legado-arquivo-'+(archived+1);
 const regular=s.fuel.indexOf(f);return regular>=0?'legado-abastecimento-'+(s.fuel.length-regular):'legado-sem-id';
}
function receiptLine(f){return 'Comprovante '+receiptKey(f)+' · '+(f.period??show(f.date))+' · '+brl(f.amount)+(f.liters>0?' · '+decimalText(f.liters)+' L':'')+(f.literPrice>0?' · R$ '+fuelPriceText(f.literPrice)+'/L':'')+' · '+(f.category??'Finalidade a confirmar')+' · '+(f.method??'Pagamento a confirmar')+' · '+(f.payer??'Pagador a confirmar');}
function periodSelection(start,end){
 const inPeriod=d=>typeof d==='string'&&d>=start&&d<=end;
 const active=inPeriod(s.active?.date)?s.active:null;
 const trips=s.history.filter(t=>inPeriod(t.date)),dates=new Set([...trips.map(t=>t.date),...(active?[active.date]:[])]);
 const archived=(s.archive??[]).filter(t=>inPeriod(t.date)&&!dates.has(t.date));
 const fuel=allFuel().filter(f=>inPeriod(fuelDate(f))&&fuelDate(f)!==active?.date);
 const partialFuel=active?periodFuel(active.date):[];
 return {trips,archived,fuel,partialFuel,active};
}
function tripNumbers(t,state=s){
 const fs=periodFuel(t.date,state),fuel=fs.reduce((n,f)=>n+f.amount,0),split=fuelSplit(t,fuel,fs),uber=split?.uber??fs.filter(f=>f.category==='Uber/99').reduce((n,f)=>n+f.amount,0),gross=t.digital+t.cash,cost=t.otherCosts??0;
 return {gross,fuel,uber,cost,base:gross-uber-cost,km:Math.max(0,(t.end??t.start)-t.start)||0,hours:t.hours??0,meirelis:split?split.cacau+split.pm:0,pending:!split&&fuel>0};
}
function monthReserveMap(month,state=s){
 const used={},out={};for(const [k] of reserveDefs)used[k]=0;
 for(const t of [...(state.active?[state.active]:[]),...state.history].filter(t=>t.date.startsWith(month)).sort((a,b)=>a.date.localeCompare(b.date))){
 const r=t.optionalReserves??{},base=Math.max(0,tripNumbers(t,state).base),row={};let remaining=base;
 for(const [k,,rate] of reserveDefs){const goal=Number(state.reserveGoals?.[month]?.[k]??0),pct=Number(r[k+'Rate']??rate),raw=r[k+'Enabled']&&Number.isFinite(pct)?Math.round(base*Math.max(0,Math.min(100,pct))/100):0;row[k]=Math.max(0,Math.min(remaining,raw,goal>0?goal-used[k]:raw));used[k]+=row[k];remaining-=row[k];}
 out[t.date]=row;
 }return {used,out};
}
function periodReport(start,end){
 const {trips:ts,archived,fuel:fs,partialFuel,active}=periodSelection(start,end);
 const sums={gross:0,fuel:0,uber:0,cost:0,base:0,km:0,hours:0,meirelis:0,pending:0,maintenance:0,college:0,vehicle:0};
 for(const t of ts){const n=tripNumbers(t);for(const k of Object.keys(n))sums[k]+=Number(n[k]);const r=monthReserveMap(t.date.slice(0,7)).out[t.date]??{};for(const [k] of reserveDefs)sums[k]+=r[k]??0;}
 const reserved=reserveDefs.reduce((n,[k])=>n+sums[k],0), archivedGross=archived.reduce((n,t)=>n+(t.amount??0),0), fuelTotal=fs.reduce((n,f)=>n+f.amount,0);
 return ['M&A DRIVE 360 · '+show(start)+' a '+show(end),'Jornadas detalhadas: '+ts.length,'Faturamento total: '+brl(sums.gross+archivedGross),'Abastecimento total: '+brl(fuelTotal),'KM registrados: '+kmText(sums.km),'Combustível Uber (jornadas detalhadas): '+brl(sums.uber),...(fuelTotal>sums.fuel?['Abastecimentos fora das jornadas detalhadas: '+brl(fuelTotal-sums.fuel)+' (não incluídos no lucro detalhado)']:[]),'Parcela Meirelis estimada: '+brl(sums.meirelis),'Lucro operacional detalhado: '+brl(sums.base),...reserveDefs.filter(([k])=>sums[k]>0).map(([k,label])=>'Reserva '+label+': '+brl(sums[k])),'Lucro disponível detalhado: '+brl(sums.base-reserved),...(sums.hours>0&&ts.every(t=>t.hours>0)?['Lucro/h: '+brl(Math.round(sums.base/sums.hours))]:[]),...(sums.pending?['Jornadas com rateio pendente: '+sums.pending]:[]),...(archived.length?['Histórico antigo sem detalhamento: '+brl(archivedGross)+' (fora do lucro calculado)']:[]),...(active?['Jornada em andamento fora do fechamento: '+show(active.date)+' · Ganhos '+brl(active.digital+active.cash)+' · Abastecimento '+brl(partialFuel.reduce((n,f)=>n+f.amount,0))]:[]),'Resumo gerencial: não relançar despesas já conciliadas.'];
}
function shiftDay(date,n){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function consumptionWindow(end,n){
 const start=shiftDay(end,1-n),{trips:ts}=periodSelection(start,end),dates=new Set(ts.map(t=>t.date)),fs=allFuel().filter(f=>dates.has(fuelDate(f)));
 const km=ts.reduce((n,t)=>n+tripNumbers(t).km,0),liters=fs.reduce((n,f)=>n+(Number(f.liters)||0),0);
 return n+' dias: '+(km>0&&liters>0&&fs.every(f=>Number(f.liters)>0)?(km/liters).toFixed(2).replace('.',',')+' km/l aparente ('+km+' km registrados; '+liters.toFixed(2)+' L)':'dados insuficientes');
}
function periodPanel(){
 const end=summaryMonth===day().slice(0,7)?day():shiftDay(summaryMonth+'-01',32).slice(0,7)+'-01';
 const last=summaryMonth===day().slice(0,7)?end:shiftDay(end,-1);
 const monday=shiftDay(last,-((new Date(last+'T12:00:00Z').getUTCDay()+6)%7));
 const goals=s.reserveGoals?.[summaryMonth]??{}, used=monthReserveMap(summaryMonth).used;
 return '<section class="period-grid">'+[['Semanal',monday,last],['Mensal',summaryMonth+'-01',last]].map(([label,start,end])=>'<div class="period-card"><h3>Fechamento '+label.toLowerCase()+'</h3><small>'+show(start)+' a '+show(end)+'</small><div class="share-actions">'+button('ChatGPT','period-chatgpt:'+start+':'+end,'primary')+button('WhatsApp','period-share:'+start+':'+end,'whatsapp')+'</div><details><summary>Ver resumo</summary><pre>'+esc(styledReport(shortPeriod(start,end)))+'</pre></details><details><summary>Relatório completo</summary><pre>'+esc(styledReport(periodReport(start,end)))+'</pre>'+button('Copiar detalhado','period-copy:'+start+':'+end)+'</details></div>').join('')+'</section>'+
 '<details><summary>Metas mensais das reservas</summary><form data-form="reserve-goals">'+reserveDefs.map(([k,label])=>'<p>'+label+': '+brl(used[k])+' / '+(goals[k]>0?brl(goals[k]):'sem teto')+'</p>'+optionalMoney('Meta '+label,k,goals[k]??null)).join('')+submit('Salvar metas')+'</form><small>Ao atingir o teto mensal, novas reservas dessa categoria ficam zeradas. Alterações recalculam o mês.</small></details>'+
 '<details><summary>Consumo médio estimado</summary><p>'+esc(consumptionWindow(last,7))+'</p><p>'+esc(consumptionWindow(last,30))+'</p><small>Quilômetros registrados / litros abastecidos; não é medição tanque a tanque.</small></details>';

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
 const cycle=cycleParts(t,fuel),parts=cycle??automaticParts(t), distance=cycle?Object.values(cycle).reduce((a,b)=>a+b,0):t?.start!=null&&t?.end!=null?t.end-t.start:0, fuelTotal=uber+cacau+other;
 const split=fuelSplit(t,fuelTotal);
 const liters=fuel.reduce((n,f)=>n+(Number(f.liters)||0),0), complete=fuel.length>0&&fuel.every(f=>Number(f.liters)>0);
 const optional=t?.optionalReserves??{}, base=total-(split?split.uber:uber)-costs;
 const capped=monthReserveMap(date.slice(0,7)).out[date]??{}; const reserve=capped.maintenance??0,college=capped.college??0,vehicle=capped.vehicle??0;
 const net=base-reserve-college-vehicle;
 const pct=n=>total?(100*n/total).toFixed(1).replace('.',',')+'%':'—';
 return ['M&A DRIVE 360 · '+show(date),'Faturamento: '+brl(total),'KM total rodado: '+(distance>0?kmText(distance):'a confirmar'),...(parts?['KM Uber/99 (por diferença): '+kmText(parts.uber),'KM Cacau: '+kmText(parts.cacau),'KM PM: '+kmText(parts.pm),'KM outros: '+kmText(parts.outros)]:[]),'Abastecimento total: '+brl(fuelTotal),'Abastecimento Uber: '+brl(split?split.uber:uber),'Abastecimento outros: '+brl(split?fuelTotal-split.uber:cacau+other),...(split?['Parcela Meirelis (Cacau + PM): '+brl(split.cacau+split.pm),'Custo médio abastecido/km: '+brl(Math.round(fuelTotal/distance))]:[]),...(liters>0?['Litros abastecidos: '+decimalText(liters,2)+(complete?'':' (parcial; faltam dados)')]:[]),...(complete&&distance>0?['Consumo aparente Grand Siena 1.0 2020: '+decimalText(distance/liters,2)+' km/l (estimativa; não mede consumo real do tanque)']:[!fuel.length?'Consumo km/l: sem abastecimentos registrados.':complete?'Consumo km/l: aguarda quilometragem final real.':'Consumo km/l: informe litros ou preço por litro em todos os abastecimentos.']),split?(validParts(t,t?.allocation)?'Rateio por KM salvo; custo proporcional estimado.':'Rateio por KM estimado; conferir deslocamentos.'):'Rateio por KM pendente; valores conforme lançamento.','Outros custos: '+(t?.otherCosts==null?'não informados (R$ 0,00 na estimativa)':brl(costs)),'Lucro antes das reservas: '+brl(base),...dailyMetrics(t,fuel,split,base,total),...(reserve?['Reserva manutenção: '+brl(reserve)+' · '+(optional.maintenanceRate??10)+'% do lucro']:[]),...(college?['Reserva faculdade: '+brl(college)]:[]),...(vehicle?['Reserva financiamento veículo: '+brl(vehicle)]:[]),'Lucro disponível: '+brl(net)+' · '+pct(net),split?'Saldo Uber após custo proporcional estimado e reserva; não equivale ao saldo de caixa.':'Saldo após abastecimento Uber registrado e reserva; rateio pendente.'];
}
function reserveOptions(t){
 if(!t)return '';
 const r=t.optionalReserves??{};
 const options=[['maintenance','Manutenção do veículo',10],['college','Faculdade',10],['vehicle','Financiamento do veículo',15]];
 return '<details><summary>Reservas opcionais</summary><form data-form="optional-reserves">'+options.map(([k,label,rate])=>'<label class="check"><input type="checkbox" name="'+k+'Enabled" value="1" '+(r[k+'Enabled']?'checked':'')+'><span>'+label+' · '+(r[k+'Rate']??rate)+'% do lucro</span></label>').join('')+'<details><summary>Configurar percentuais</summary>'+options.map(([k,label,rate])=>field(label+' (%)',k+'Rate','number',r[k+'Rate']??rate,'min="0" max="100" step="0.1" required')).join('')+'</details><small>Base: lucro após combustível Uber e outros custos. Desmarque para desativar.</small>'+submit('Salvar reservas')+'</form></details>';
}
const chatLinkKey='ma-drive-finance-chat-link';
function financeChatURL(){
 try{return localStorage.getItem(chatLinkKey)||'https://chatgpt.com/';}catch{return 'https://chatgpt.com/';}
}
function safeChatURL(raw){
 const text=String(raw??'').trim();if(!text)return 'https://chatgpt.com/';
 let u;try{u=new URL(text);}catch{throw Error('Cole o endereço da conversa do ChatGPT.');}
 if(u.protocol!=='https:'||u.hostname!=='chatgpt.com'||u.username||u.password||u.port)throw Error('Use um link HTTPS de chatgpt.com.');
 return u.origin+u.pathname;
}
function shareButtons(date){
 return '<div class="share-actions">'+button('ChatGPT · financeiro','chatgpt-share:'+esc(date),'primary')+button('WhatsApp','rateio-share:'+esc(date),'whatsapp')+'</div>';
}
function reportIcon(line){
 const label=line.toLowerCase();
 if(/^(m&a|projeto)/.test(label))return '🚘';
 if(/^(uber-|período|jornadas|status|revisão)/.test(label))return '📅';
 if(/^(faturamento|ganhos|dinheiro|espécie)/.test(label))return '💰';
 if(/^(km|hodômetro|deslocamento)/.test(label))return '🛣️';
 if(/^(abastecimento|combustível|litros|comprovante|consumo|custo médio)/.test(label))return '⛽';
 if(/^(lucro disponível|saldo disponível|saldo após|saldo uber)/.test(label))return '✅';
 if(/^(lucro|outros custos|horas|faturamento\/km)/.test(label))return '📊';
 if(/^(reserva|manutenção|faculdade|financiamento)/.test(label))return '🛡️';
 if(/^(parcela|acerto|repasse|a receber)/.test(label))return '🤝';
 if(/^(meta)/.test(label))return '🎯';
 if(/^(rateio|histórico|resumo gerencial)/.test(label))return 'ℹ️';
 return '•';
}
function styledReport(lines,whatsapp=false){
 return lines.map((line,i)=>{
  const icon=reportIcon(line),colon=line.indexOf(':');
  if(!whatsapp)return icon+' '+line;
  if(i===0)return icon+' *'+line+'*';
  if(colon>0&&colon<48)return icon+' *'+line.slice(0,colon+1)+'*'+line.slice(colon+1);
  return icon+' '+line;
 }).join('\n');
}
function reportDate(date){
 const t=allTrips().find(x=>x.date===date), archived=(s.archive??[]).find(x=>x.date===date);
 if(!t&&!archived)throw Error('Jornada não encontrada.');
 const pending=t&&s.active?.date===date;
 const lines=[...rateioData(date)];
 if(t){
   const {base,ideal}=goals(date),gross=t.digital+t.cash;
   lines.splice(1,0,'Status: '+(pending?'EM ANDAMENTO — parcial':'FINALIZADA'),'Ganhos digitais: '+brl(t.digital),'Dinheiro em espécie: '+brl(t.cash),'Meta: '+brl(base)+' · '+Math.round(gross/base*100)+'%'+(ideal?' · Ideal '+brl(ideal):''));
   if(t.credited!=null)lines.push('Repasse bancário informado: '+brl(t.credited));
   else lines.push('Repasse bancário: a conciliar');
   if(t.receivable!=null)lines.push('A receber: '+brl(t.receivable));
   const routes=Object.entries(t.estimates??{});
   if(routes.length)lines.push(...routes.map(([key,l])=>'Deslocamento '+(key==='pickup-pm'?'PM':key==='pickup-cacau'?'Cacau':key==='pickup'?'Meirelis':key==='first'?'primeira corrida':'última corrida')+': '+kmText(l.km)+' estimados'));
 }else lines.splice(1,0,'Status: histórico antigo sem detalhamento');
 return lines;
}
// The default share is concise; the complete ledger export remains available.
function shortDay(date,financial=false){
 const t=allTrips().find(x=>x.date===date),legacy=(s.archive??[]).find(x=>x.date===date);
 if(!t&&!legacy)throw Error('Jornada não encontrada.');
 const active=s.active?.date===date,fs=periodFuel(date),fuel=fs.reduce((sum,f)=>sum+f.amount,0);
 const liters=fs.reduce((sum,f)=>sum+(Number(f.liters)||0),0);
 const lines=['M&A Drive 360 · '+show(date)+(active?' · PARCIAL':t?' · FINALIZADA':' · HISTÓRICO')];
 if(!t){
  lines.push('Faturamento: '+brl(legacy.amount),'Abastecimento registrado: '+brl(fuel),'Saldo: a confirmar (histórico sem detalhamento)');
 }else{
  const n=tripNumbers(t),gross=n.gross,reserves=monthReserveMap(date.slice(0,7)).out[date]??{},reserved=reserveDefs.reduce((sum,[k])=>sum+(reserves[k]??0),0);
  lines.push('Faturamento: '+brl(gross)+' · Digital '+brl(t.digital)+' | Espécie '+brl(t.cash));
  lines.push('Abastecimento: '+brl(fuel)+(fuel!==n.uber?' · Uber '+brl(n.uber):'')+(liters>0?' · '+decimalText(liters,2)+' L'+(fs.some(f=>!(f.liters>0))?' informados':''):''));
  if(n.cost>0)lines.push('Outros custos: '+brl(n.cost));
  if(reserved>0)lines.push('Reservas: '+brl(reserved)+' ('+reserveDefs.filter(([k])=>reserves[k]>0).map(([k,label])=>label+' '+brl(reserves[k])).join(' · ')+')');
  lines.push('Saldo disponível estimado: '+brl(n.base-reserved));
  const km=t.start!=null&&t.end!=null?t.end-t.start:null;
  const partial=active&&t.start!=null?Math.max(0,(s.last??t.start)-t.start,Object.values(t.estimates??{}).reduce((sum,l)=>sum+(Number(l.km)||0),0)):null;
  const distance=km??partial;
  lines.push('KM: '+(distance==null?'a confirmar':kmText(distance)+(active?' parciais':''))+(t.hours>0?' · '+decimalText(t.hours,2)+' h':'')+(km>0&&liters>0&&fs.every(f=>f.liters>0)?' · '+decimalText(km/liters,2)+' km/L est.':''));
  lines.push('Meta: '+Math.round(gross/goals(date).base*100)+'%'+(n.pending?' · Rateio pendente':''));
  if(financial)lines.push('Repasse: '+(t.credited==null?'a conciliar':brl(t.credited))+(t.receivable!=null?' · A receber '+brl(t.receivable):''));
 }
 if(financial){
  lines.push('UBER-'+date+' · '+(t?'Rev. '+(t.revision??0):'Histórico')+(active?' · PARCIAL':''));
  if(fs.length)lines.push(...fs.map((f,i)=>'Comprovante '+(f.id??'legado '+(f.period??f.date??date)+' #'+(i+1))+': '+brl(f.amount)+' · '+(f.category??'Finalidade a confirmar')+' · '+(f.payer??'Pagador a confirmar')+' · '+(f.method??'Pagamento a confirmar')));
  lines.push('Conciliar pelo ID/revisão; sem duplicidade. Reservas são provisões, não despesas.');
 }
 return lines;
}
function shortPeriod(start,end,financial=false){
 const full=periodReport(start,end),line=(prefix)=>full.find(x=>x.startsWith(prefix));
 const rows=[full[0],line('Jornadas detalhadas:'),line('Faturamento total:'),line('Abastecimento total:')].filter(Boolean);
 const trips=s.history.filter(t=>t.date>=start&&t.date<=end);
 const reserve=full.filter(x=>x.startsWith('Reserva '));
 if(reserve.length)rows.push('Reservas: '+reserve.map(x=>x.replace(/^Reserva /,'')).join(' · '));
 if(trips.length)rows.push(line('Lucro disponível detalhado:').replace('Lucro disponível detalhado:','Saldo disponível estimado (detalhado):'),line('KM registrados:'));
 const warning=line('Jornadas com rateio pendente:'),legacy=line('Histórico antigo sem detalhamento:'),partial=line('Jornada em andamento fora do fechamento:');
 if(warning||legacy||partial)rows.push([warning,legacy,partial?'Jornada em andamento: fora do fechamento':null].filter(Boolean).join(' · '));
 if(financial)rows.push('Período '+start+' a '+end+' · consolidado para conferência; não relançar totais ou duplicar jornadas.');
 return rows.filter(Boolean);
}
function financeExport(date=target){
 const t=allTrips().find(x=>x.date===date),archived=(s.archive??[]).find(x=>x.date===date);
 if(!t&&!archived)throw Error('Jornada não encontrada.');
 const records=periodFuel(date);
 return ['PROJETO LIBERDADE 360 — CONCILIAR SEM DUPLICIDADE','UBER-'+date+' · '+(t?'Revisão '+(t.revision??0):'Histórico antigo; revisão '+(archived.revision??0))+(s.active?.date===date?' · PARCIAL':''),
 ...(t?['Hodômetro: '+kmText(t.start)+' → '+kmText(t.end)]:[]),...reportDate(date),
 ...records.map(receiptLine),
 'Instrução: confira o ID e a revisão; substitua o lançamento anterior quando corrigido. Comprovantes legado têm identificador local e exigem conferência manual. Não duplique ganhos, despesas, transferências ou reservas. Rateio e reservas são gerenciais, não equivalem a despesas pagas. '+(s.active?.date===date?'Jornada em andamento: trate como parcial.':'')].join('\n');
}
function periodFinanceExport(start,end){
 const {trips,archived,fuel}=periodSelection(start,end);
 return ['PROJETO LIBERDADE 360 — FECHAMENTO GERENCIAL','Período: '+start+' a '+end,...periodReport(start,end),
 'Jornadas incluídas: '+(trips.map(t=>'UBER-'+t.date+' (revisão '+(t.revision??0)+')').join('; ')||'nenhuma detalhada'),
 ...archived.map(t=>'UBER-'+t.date+' · histórico antigo · revisão '+(t.revision??0)+': '+brl(t.amount)),
 ...fuel.map(receiptLine),
 'Instrução: fechamento consolidado para conferência, não lançar os totais como nova receita ou despesa. Jornadas em andamento não incluídas.'].join('\n');
}
function previewRows(lines){
 return lines.map((line,i)=>{
  const colon=line.indexOf(':'),label=i===0?'<strong>'+esc(line)+'</strong>':colon>0&&colon<48?'<strong>'+esc(line.slice(0,colon+1))+'</strong>'+esc(line.slice(colon+1)):esc(line);
  return '<div class="preview-row'+(i===0?' preview-title':'')+'"><span class="preview-icon" aria-hidden="true">'+reportIcon(line)+'</span><span>'+label+'</span></div>';
 }).join('');
}
function shareDraftPanel(){
 if(!shareDraft)return '';
 const wa=shareDraft.kind==='whatsapp';
 return '<section id="share-preview" class="panel share-preview" aria-labelledby="preview-heading"><div class="preview-top"><h1 id="preview-heading">'+(wa?'WhatsApp · resumo':'ChatGPT · financeiro')+'</h1>'+button('Voltar','close-draft')+'</div>'+
 '<div class="share-actions">'+button('Copiar relatório','copy-draft','primary')+button(wa?'Enviar pelo WhatsApp':'Abrir conversa','open-draft',wa?'whatsapp':'')+'</div>'+
 (!wa?'<small>Copie o relatório e cole na conversa do Projeto Liberdade 360.</small>':'')+
 '<div class="preview-report '+(wa?'preview-wa':'preview-finance')+'" aria-label="Relatório">'+previewRows(shareDraft.lines)+'</div>'+
 '<details class="manual-copy"><summary>Selecionar texto manualmente</summary><textarea readonly rows="'+(wa?8:12)+'" aria-label="Texto do relatório para copiar">'+esc(shareDraft.copy)+'</textarea></details></section>';
}
function showShareReport(kind,lines){
 shareDraft={kind,lines,copy:styledReport(lines,kind==='whatsapp')};
 notice='';render();document.querySelector('#share-preview')?.scrollIntoView({block:'start'});
}
function shareToChat(lines){showShareReport('chatgpt',lines);}
function shareWhatsApp(lines){showShareReport('whatsapp',lines);}
function dailyPanel(){
 const t=selected(),legacy=(s.archive??[]).find(x=>x.date===target);if(!t&&!legacy)return '';
 const lines=reportDate(target);
 return '<section class="card report-hero"><pre style="font:inherit;line-height:1.6">'+esc(styledReport(shortDay(target)))+'</pre></section>'+shareButtons(target)+'<details class="report-detail"><summary>Relatório completo</summary><pre id="rateio-text">'+esc(styledReport(lines))+'</pre>'+button('Copiar detalhado','copy')+'</details>'+
 '<div class="actions">'+button('Corrigir ganhos','correct-earnings:'+esc(target))+'</div>'+(readOnlyAfterClose?'':reserveOptions(t))+(t?'<details><summary>Ajustes de KM e deslocamentos</summary>'+button('Conferir rateio KM','allocate:'+esc(target))+button('Registrar deslocamento','map:'+esc(target))+'</details>':'')+
 (periodFuel(target).length?'<details><summary>Abastecimentos vinculados</summary>'+periodFuel(target).map(fuelHistoryRow).join('')+'</details>':'');
}
function rateioScreen(){
 const dates=[...new Set([...allTrips().map(t=>t.date),...(s.archive??[]).map(t=>t.date)])].sort().reverse();
 if(!dates.length)return wrap('Rateio automático','<p>Nenhuma jornada registrada.</p>');
 if(!dates.includes(target))target=dates[0];
 return wrap('Rateio automático','<label>Jornada<select name="rateioDate">'+dates.map(d=>'<option value="'+esc(d)+'" '+(d===target?'selected':'')+'>'+show(d)+'</option>').join('')+'</select></label>'+dailyPanel());
}

function screen(){
  switch(mode){
    case 'rateio':return rateioScreen();
    case 'share-settings':return wrap('Conversa financeira','<p>Cole o link da sua conversa do Projeto Liberdade 360. O relatório financeiro abrirá primeiro no Drive 360. Após copiar o texto, use Abrir conversa para acessar este endereço, sem envio automático.</p><form data-form="share-settings">'+field('Link do ChatGPT (opcional)','chatURL','url',financeChatURL(),'placeholder="https://chatgpt.com/c/..."')+submit('Salvar link')+'</form><small>O endereço fica somente neste navegador. Sem um link específico, abrimos a página inicial do ChatGPT.</small>');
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
      return wrap('Abastecimento',fuelForm()+(s.fuel.length?'<details open><summary>Abastecimentos registrados</summary>'+s.fuel.slice(0,8).map(fuelHistoryRow).join('')+button('Ver todos no histórico','history')+'</details>':''));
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
    case 'history':{
      const months=[...new Set([summaryMonth,day().slice(0,7),...s.history.map(t=>t.date.slice(0,7)),...(s.archive??[]).map(t=>t.date.slice(0,7)),...s.fuel.map(f=>f.date?.slice(0,7)),...(s.archiveFuel??[]).map(f=>f.month??f.date?.slice(0,7))].filter(m=>/^\d{4}-\d{2}$/.test(m??'')))].sort().reverse();
      return wrap('Histórico e relatórios','<label>Período<select name="summaryMonth">'+months.map(m=>'<option value="'+esc(m)+'" '+(m===summaryMonth?'selected':'')+'>'+esc(m.split('-').reverse().join('/'))+'</option>').join('')+'</select></label>'+ariSummary()+periodPanel()+
        '<details><summary>Histórico anterior</summary><p><a href="https://ma-smart-drive-360.floot.app" target="_blank" rel="noopener noreferrer">Consultar histórico antigo no Floot</a></p></details>');
    }
    case 'report':
      return wrap('Resumo da jornada',dailyPanel()||'<p>Jornada não encontrada.</p>');
    case 'allocate':
      return wrap('Rateio em quilômetros','<p>O rateio salvo tem prioridade. A sugestão automática separa o transporte de Meirelis; confira os valores antes de salvar.</p><pre>'+esc(rateioData(target).join('\n'))+'</pre>'+'<form data-form="allocate">'+Object.entries({uber:'Uber / 99',cacau:'Cacau',pm:'PM',outros:'Outros'}).map(([k,label])=>field(label,k,'number',automaticParts(selected())?.[k]??0,'required min="0"')).join('')+button('Calcular sugestão','auto-km')+'<p id="km-auto-result" role="status"></p>'+submit()+'</form>'+reserveOptions(selected()));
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
  const trip=selected(),existing=trip?.estimates?.[segment];
  const fixedStop=segment==='pickup-pm'?'pm':segment==='pickup-cacau'?'cacau':null;
  const stop=fixedStop??existing?.stop??trip?.estimates?.['pickup-pm']?.stop??trip?.estimates?.['pickup-cacau']?.stop??'';
  const point=segment==='last'?'Onde buscou Meirelis':'Onde deixou Meirelis';
  const street=segment.startsWith('pickup')?'Rua onde Meirelis embarcou':segment==='first'?'Onde pegou o primeiro passageiro':'Onde deixou o último passageiro';
  const extra=trip?'<details><summary>Adicionar outro trecho independente</summary><form data-form="extra-leg">'+field('Data','legDate','date',day(),'required')+field('Hora','legTime','time','','required')+'<label>Categoria<select name="category"><option value="pm">PM</option><option value="cacau">Cacau</option></select></label>'+field('Origem','from','text','','required')+field('Destino','to','text','','required')+field('Distância consultada (km)','distance','text','','required inputmode="decimal" placeholder="Ex.: 12,5"')+submit('Salvar trecho independente')+'</form></details>':'';
  return wrap('Estimar KM por endereço','<label>Jornada do deslocamento<select name="routeJourney">'+option('','Consulta avulsa')+allTrips().map(t=>'<option value="'+esc(t.date)+'" '+(t.date===target?'selected':'')+'>'+show(t.date)+(t.date===s.active?.date?' · Em andamento':'')+'</option>').join('')+'</select></label>'+
    '<div class="actions">'+button('Transporte PM','pickup-pm',segment==='pickup-pm'?'primary':'')+button('Transporte Cacau','pickup-cacau',segment==='pickup-cacau'?'primary':'')+button('Primeira corrida','first',segment==='first'?'primary':'')+button('Última corrida','last',segment==='last'?'primary':'')+'</div>'+
    (trip?'<p><b>Total de deslocamentos salvos: '+kmText(routeTotal(trip))+'</b></p>':'<p>Consulta avulsa: selecione uma jornada para salvar e somar os quilômetros.</p>')+
    '<form data-form="route"><label>'+point+'<select name="stop" required>'+option('','Selecione o ponto')+'<option value="cacau" '+(stop==='cacau'?'selected':'')+(fixedStop==='pm'?' disabled':'')+'>Cacau Park</option><option value="pm" '+(stop==='pm'?'selected':'')+(fixedStop==='cacau'?' disabled':'')+'>PM · CPI-7</option></select></label>'+
    field(street,'street','search',existing?(segment==='first'?existing.to:existing.from):'','required autocomplete="off" maxlength="160" placeholder="Rua, número ou bairro em Sorocaba"')+
    '<div id="address-results" aria-live="polite"></div>'+button('Não achei a rua · Buscar também no ViaCEP','wide')+submit('Calcular distância')+
    '<div id="route-result" aria-live="polite">'+(existing?'<p>Trecho salvo: '+kmText(Number(existing.km))+' · '+esc(existing.from)+' → '+esc(existing.to)+'</p>':'')+'</div>'+
    (trip?field('Distância a confirmar (km)','manualKm','text','','inputmode="decimal" autocomplete="off" placeholder="Preenchida pelo mapa, ou informe manualmente"')+
      '<small>Se o mapa não responder, consulte a distância e digite o valor acima. '+(existing?'A confirmação atualiza este trecho, sem duplicar.':'A confirmação adiciona o trecho ao total da jornada.')+'</small><p id="route-preview" aria-live="polite"></p><button type="button" class="primary" data-action="save-route" disabled>'+(existing?'Confirmar e atualizar trecho':'Confirmar pontos e salvar')+'</button>':'')+'</form>'+
    extra+(trip?routeHistory(trip):''));
}
let lookupTimer, lookupNumber=0, routeNumber=0, candidates=[], picked=null;
function routeDistance(raw){
  const value=String(raw??'').trim().replace(',','.');
  const km=Number(value);
  return /^\d+(\.\d+)?$/.test(value)&&Number.isFinite(km)&&km>0?km:null;
}
function routeContext(form){
  const stop=form?.elements?.stop?.value,street=form?.elements?.street?.value?.trim()??'';
  if(!street||!['pm','cacau'].includes(stop)||segment==='pickup-pm'&&stop!=='pm'||segment==='pickup-cacau'&&stop!=='cacau')return null;
  return {target,segment,stop,street};
}
function sameRoute(a,b){return !!a&&!!b&&['target','segment','stop','street'].every(k=>a[k]===b[k]);}
function routeDraft(form){
  const ctx=routeContext(form),km=routeDistance(form?.elements?.manualKm?.value);
  if(!ctx||km===null)return null;
  if(sameRoute(estimate?.context,ctx)&&estimate.leg.km===km)return estimate.leg;
  const place=ctx.stop==='cacau'?'Cacau Park':'PM · CPI-7';
  return {km,stop:ctx.stop,from:ctx.segment==='first'?place:ctx.street,to:ctx.segment==='first'?ctx.street:place,source:'manual'};
}
function updateRoutePreview(form=root.querySelector('[data-form="route"]')){
  const node=form?.querySelector('#route-preview'),save=form?.querySelector('[data-action="save-route"]');
  if(!node||!save)return;
  const t=selected(),leg=routeDraft(form);
  save.disabled=!t||!leg;
  if(!t||!leg){node.textContent='Preencha o endereço e calcule ou informe a distância para confirmar.';return;}
  const total=routeTotal({...t,estimates:routeLegs(t,segment,leg)});
  node.textContent=(leg.source==='manual'?'Distância manual: ':'Distância calculada: ')+kmText(leg.km)+' · Total após salvar: '+kmText(total)+(t.estimates?.[segment]?' (substitui o trecho anterior).':'.');
}
function resetRoute(form,clearAddress=false){
  estimate=null;routeNumber++;
  if(form?.elements?.manualKm)form.elements.manualKm.value='';
  form?.querySelector('#route-result')?.replaceChildren();
  const calc=form?.querySelector('button[type="submit"]');if(calc){calc.disabled=false;calc.textContent='Calcular distância';}
  if(clearAddress){picked=null;lookupNumber++;clearTimeout(lookupTimer);form?.querySelector('#address-results')?.replaceChildren();}
  updateRoutePreview(form);
}
async function calculateRoute(form){
  const ctx=routeContext(form),result=form?.querySelector('#route-result'),calc=form?.querySelector('button[type="submit"]');
  if(!ctx||!result){form?.reportValidity();return;}
  resetRoute(form);
  const request=++routeNumber;
  if(calc){calc.disabled=true;calc.textContent='Calculando…';}
  result.textContent='Calculando a rota… Você também pode informar a distância manualmente.';
  try{
    let found=await api.maps('route',{stop:ctx.stop,segment:ctx.segment.startsWith('pickup')?'last':ctx.segment,query:ctx.street,choice:picked});
    if(Array.isArray(found)&&found.length===1)found=found[0];
    if(request!==routeNumber||!result.isConnected||!sameRoute(ctx,routeContext(form)))return;
    const km=routeDistance(found?.km);
    if(km===null||!found?.from||!found?.to)throw Error('O mapa não retornou uma distância válida.');
    const leg={...found,km,stop:ctx.stop,source:'map'};
    estimate={context:ctx,leg};
    if(form.elements.manualKm)form.elements.manualKm.value=String(km).replace('.',',');
    result.innerHTML='<p><b>'+kmText(km)+' estimados</b></p><p>'+esc(leg.from)+' → '+esc(leg.to)+'</p>';
    updateRoutePreview(form);
  }catch(error){
    if(request===routeNumber&&result.isConnected){
      result.textContent=(error.message||'Não foi possível consultar o mapa.')+' Informe a distância manualmente ou tente novamente.';
      updateRoutePreview(form);
    }
  }finally{
    if(request===routeNumber&&calc?.isConnected){calc.disabled=false;calc.textContent='Calcular distância';}
  }
}
async function lookup(broad=false){
  const input=document.querySelector('[name=street]');
  if(!input||input.value.trim().length<4)return;
  const request=++lookupNumber;
  const result=document.querySelector('#address-results');
  result.textContent='Buscando em Sorocaba…';
  try{
    const data=await api.maps('suggest',{query:input.value.trim(),broad});
    if(request!==lookupNumber||!result.isConnected)return;
    candidates=Array.isArray(data?.results)?data.results:[];
    result.innerHTML=candidates.length?candidates.map((row,i)=>button(esc(row.label)+' · '+esc(row.source),'pick:'+i)).join(''):'Nenhum resultado. Tente bairro, CEP ou ponto próximo.';
  }catch(error){if(request===lookupNumber&&result.isConnected)result.textContent=error.message;}
}
async function persist(next,after='home',recalculate=true){
  // Keep user-confirmed rateios intact; report suggestions are derived without rewriting history.
  // A change to monthly reserve caps or an earlier shift can affect later reports.
  const oldTrips=new Map(allTrips().map(t=>[t.date,t])),before={},afterReserve={};
  const revise=t=>{const old=oldTrips.get(t.date);if(!old||(old.revision??0)!==(t.revision??0))return t;
   const m=t.date.slice(0,7);before[m]??=monthReserveMap(m,s).out;afterReserve[m]??=monthReserveMap(m,next).out;
   return JSON.stringify(before[m][t.date])!==JSON.stringify(afterReserve[m][t.date])?{...t,revision:(t.revision??0)+1}:t;};
  next={...next,active:next.active?revise(next.active):null,history:next.history.map(revise)};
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
  const routeForm=e.target.form;
  if(routeForm?.dataset.form==='route'){
    if(e.target.name==='street'){
      resetRoute(routeForm,true);
      lookupTimer=setTimeout(()=>void lookup(),650);
    }else if(e.target.name==='stop'){
      resetRoute(routeForm);
      if(routeContext(routeForm)&&picked)void calculateRoute(routeForm);
    }else if(e.target.name==='manualKm'){
      if(!sameRoute(estimate?.context,routeContext(routeForm))||routeDistance(e.target.value)!==estimate?.leg?.km){
        estimate=null;routeNumber++;
        routeForm.querySelector('#route-result').textContent='Distância informada manualmente.';
        const calc=routeForm.querySelector('button[type="submit"]');if(calc){calc.disabled=false;calc.textContent='Calcular distância';}
      }
      updateRoutePreview(routeForm);
    }
  }
});
root.addEventListener('change',async e=>{
  if(e.target.name==='routeJourney'){target=e.target.value||null;picked=null;go('map');return;}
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
  const [action,arg,arg2]=el.dataset.action.split(':');
  try{
    if(action==='logout'){try{await api.logout();}finally{access=null;s=empty();readOnlyAfterClose=false;pendingScreen=null;go('home');}return;}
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
    if(action==='reload'){await refresh();setNotice(access?'Dados atualizados.':'Entre novamente para acessar o painel.');return;}
    if(action==='auto-km'){
      const t=selected(),form=root.querySelector('[data-form=allocate]'),result=root.querySelector('#km-auto-result');
      const p=suggestedParts(t);
      if(!p){if(result)result.textContent='Registre a origem de Meirelis e confira se a distância cabe no KM real. Você também pode preencher o rateio manualmente.';return;}
      for(const k of allocationKeys)form.elements[k].value=p[k];
      result.textContent='Sugestão: apenas o transporte de Meirelis é separado. Primeira e última corrida permanecem no total Uber por diferença. Confira os demais deslocamentos e salve para confirmar.';
      return;
    }
    if(action==='rateio'){target=arg??todayTrip()?.date??null;go('rateio');return;}
    if(action==='rateio-copy'){await navigator.clipboard.writeText(styledReport(reportDate(arg??target)));setNotice('Resumo copiado.');return;}
    if(action==='rateio-share'){shareWhatsApp(shortDay(arg??target));return;}
    if(action==='chatgpt-share'||action==='chatgpt-complete'){shareToChat(financeExport(arg??target).split('\n'));return;}
    if(action==='copy-draft'){
      if(!shareDraft)return;
      try{await navigator.clipboard.writeText(shareDraft.copy);setNotice('Relatório copiado.');}
      catch{const details=document.querySelector('.manual-copy');if(details){details.open=true;details.querySelector('textarea')?.select();}setNotice('Selecione e copie o texto manualmente.');}
      return;
    }
    if(action==='open-draft'){
      if(!shareDraft)return;
      if(shareDraft.kind==='whatsapp')window.open('https://wa.me/?text='+encodeURIComponent(shareDraft.copy),'_blank','noopener,noreferrer');
      else window.open(safeChatURL(financeChatURL()),'_blank','noopener,noreferrer');
      return;
    }
    if(action==='close-draft'){shareDraft=null;notice='';render();return;}
    if(action==='correct-fuel'){
      const entry=fuelRecord(s,arg);if(!entry)throw Error('Abastecimento não encontrado.');
      targetFuel=arg;fuelSnapshot=JSON.stringify(entry.record);go('correct-fuel');return;
    }
    if(action==='report'||action==='allocate'||action==='correct-earnings'){target=arg;go(action);return;}
    if(action==='map'){target=arg??todayTrip()?.date??s.history.slice().sort((a,b)=>b.date.localeCompare(a.date))[0]?.date??null;segment='pickup-pm';picked=null;go('map');return;}
    if(action==='delete-leg'){
 const t=allTrips().find(x=>x.date===arg2),leg=t?.estimates?.[arg];if(!leg)throw Error('Deslocamento não encontrado.');
 if(!confirm('Excluir este deslocamento de '+kmText(leg.km)+'?'))return;
 const estimates={...t.estimates};delete estimates[arg];target=t.date;busy=true;
 try{await persist(changeTrip(s,t.date,x=>({...x,estimates,revision:(x.revision??0)+1})),'map');}finally{busy=false;}return;
 }
 if(action==='edit-route'){if(!['pickup','pickup-pm','pickup-cacau','first','last'].includes(arg))throw Error('Trecho inválido.');target=arg2;segment=arg;picked=null;go('map');return;}
    if(action==='first'||action==='last'||action==='pickup'||action==='pickup-pm'||action==='pickup-cacau'){segment=action;picked=null;go('map');return;}
    if(action==='wide'){clearTimeout(lookupTimer);await lookup(true);return;}
    if(action==='pick'){
      picked=candidates[Number(arg)];
      const form=root.querySelector('[data-form="route"]');
      if(picked&&form){form.elements.street.value=picked.label;lookupNumber++;clearTimeout(lookupTimer);resetRoute(form);form.querySelector('#address-results').replaceChildren();if(routeContext(form))void calculateRoute(form);}
      return;
    }
    if(action==='save-route'){
      const form=root.querySelector('[data-form="route"]'),trip=selected(),leg=routeDraft(form);
      if(!trip||!leg){updateRoutePreview(form);return;}
      busy=true;routeNumber++;el.disabled=true;
      const old=trip.estimates?.[segment];
      const saved={...leg,...(old?.date?{date:old.date}:{}),...(old?.time?{time:old.time}:{}),savedAt:new Date().toISOString()};
      const next=changeTrip(s,trip.date,t=>({...t,estimates:routeLegs(t,segment,saved),revision:(t.revision??0)+1}));
      await persist(next,'map');estimate=null;
      setNotice('Deslocamento salvo. Total acumulado: '+kmText(routeTotal(selected()))+'.');
      const result=root.querySelector('#route-result');if(result)result.textContent='Trecho salvo com sucesso: '+kmText(saved.km)+' · Total: '+kmText(routeTotal(selected()))+'.';
      return;
    }
    if(['period-copy','period-share','period-chatgpt','period-chatgpt-complete'].includes(action)){
      if(action==='period-share')shareWhatsApp(shortPeriod(arg,arg2));
      else if(action==='period-chatgpt'||action==='period-chatgpt-complete')shareToChat(periodFinanceExport(arg,arg2).split('\n'));
      else {await navigator.clipboard.writeText(periodFinanceExport(arg,arg2));setNotice('Fechamento copiado.');}
      return;
    }
    if(action==='copy'){
      try{await navigator.clipboard.writeText(financeExport());setNotice('Relatório copiado.');}
      catch{setNotice('Selecione o texto do relatório para copiar.');}
      return;
    }
    go(action);
  }catch(error){setNotice(error.message);if(action==='save-route'){const form=root.querySelector('[data-form="route"]');const result=form?.querySelector('#route-result');if(result)result.textContent='Não foi salvo: '+error.message+' Seus dados preenchidos foram mantidos.';updateRoutePreview(form);}}finally{if(action==='save-route')busy=false;}
});
root.addEventListener('submit',async e=>{
  e.preventDefault();
  if(busy)return;
  if(e.target.dataset.form==='route'){await calculateRoute(e.target);return;}
  busy=true;
  const form=e.target, data=new FormData(form), f=Object.fromEntries(data);
  const saveButton=form.querySelector('button[type=submit]'), originalLabel=saveButton?.textContent;
  if(saveButton){saveButton.disabled=true;saveButton.textContent='Aguarde…';}
  try {
    switch(form.dataset.form){
      case 'share-settings':localStorage.setItem(chatLinkKey,safeChatURL(f.chatURL));go('home');setNotice('Conversa financeira configurada neste navegador.');break;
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
      case 'edit-leg': {
 const t=allTrips().find(x=>x.date===f.tripDate),old=t?.estimates?.[f.legKey];if(!old)throw Error('Trecho não encontrado.');const raw=f.distance.trim().replace(',','.');const km=Number(raw);if(!/^\d+(\.\d+)?$/.test(raw)||!Number.isFinite(km)||km<=0)throw Error('Informe uma distância positiva.');const leg={...old,km,from:f.from.trim(),to:f.to.trim(),date:f.legDate,time:f.legTime,source:'manual',savedAt:new Date().toISOString()};const estimates={...t.estimates,[f.legKey]:leg};const boundary=periodFuel(t.date).filter(x=>x.date>t.date&&Number(x.km)>=t.end).sort((a,b)=>a.km-b.km)[0]?.km??t.end;if(boundary!=null&&Object.entries(estimates).filter(([k])=>k.startsWith('pickup')).reduce((n,[k,l])=>n+Number(l.km),0)>boundary-t.start)throw Error('Deslocamentos excedem o hodômetro do intervalo.');if(!confirm('Salvar correção sem criar outro registro?'))break;target=t.date;await persist(changeTrip(s,t.date,x=>({...x,estimates,revision:(x.revision??0)+1})),'map');break;
 }
 case 'extra-leg': {
 const t=selected();if(!t)throw Error('Selecione a jornada anterior.');const km=routeDistance(f.distance);if(km===null||!['pm','cacau'].includes(f.category))throw Error('Distância ou categoria inválida.');const key='pickup-'+f.category+'-'+f.legDate+'-'+f.legTime.replace(':','');const leg={km,stop:f.category,from:f.from.trim(),to:f.to.trim(),date:f.legDate,time:f.legTime,source:'manual',savedAt:new Date().toISOString()};if(t.estimates?.[key]&&!confirm('Corrigir trecho já registrado?'))break;const estimates=routeLegs(t,key,leg);const boundary=periodFuel(t.date).filter(x=>x.date>t.date&&x.km>=t.end).sort((a,b)=>a.km-b.km)[0]?.km??t.end;if(boundary!=null&&Object.entries(estimates).filter(([k])=>k.startsWith('pickup')).reduce((n,[k,l])=>n+Number(l.km),0)>boundary-t.start)throw Error('Deslocamentos excedem o hodômetro do intervalo.');await persist(changeTrip(s,target,x=>({...x,estimates,revision:(x.revision??0)+1})),'map');break;
 }

    }
  }catch(error){setNotice(error.message);let msg=form.querySelector('[data-save-error]');if(!msg){msg=document.createElement('p');msg.dataset.saveError='true';msg.setAttribute('role','alert');msg.style.color='#b42318';form.append(msg);}msg.textContent=error.message;if(form.dataset.form==='route'){const node=root.querySelector('#route-result');if(node)node.textContent='Confira os pontos e tente novamente.';}}finally{busy=false;if(saveButton){saveButton.disabled=false;saveButton.textContent=originalLabel;}}
});
setInterval(()=>{const node=document.querySelector('#greeting');if(node)node.textContent=greeting().replace('Ariadne','Meirelis');},15000);
render();
if(!setup)refresh().catch(error=>{access=null;setNotice(error.message);render();});


