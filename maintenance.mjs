export const groups = {
  'Motor e filtros': ['Revisão programada','Óleo do motor','Filtro de óleo','Filtro de ar do motor','Filtro de combustível','Filtro de cabine','Velas de ignição','Cabos de vela','Bobina','Correia dentada','Tensor da correia dentada','Correia de acessórios','Tensor e polias','Juntas e retentores','Coxins','Bomba de combustível','Bicos injetores','Sonda lambda','Catalisador','Escapamento'],
  'Pneus, rodas e direção': ['Pneu dianteiro esquerdo','Pneu dianteiro direito','Pneu traseiro esquerdo','Pneu traseiro direito','Pneu do estepe','Rodízio dos pneus','Alinhamento','Balanceamento','Calibragem e inspeção','Válvulas','Rodas','Rolamentos e cubos','Terminais','Barras axiais','Caixa de direção','Bomba da direção hidráulica','Fluido da direção'],
  'Freios e suspensão': ['Fluido de freio','Pastilhas dianteiras','Discos','Lonas traseiras','Tambores','Flexíveis de freio','Cilindros de roda','Cilindro mestre','Pinças','Cabo de freio de estacionamento','Sensores ABS','Amortecedores dianteiros','Amortecedores traseiros','Molas','Coxins e batentes','Bandejas e buchas','Pivôs','Bieletas','Barra estabilizadora'],
  'Arrefecimento e transmissão': ['Líquido de arrefecimento','Óleo do câmbio manual','Fluido da embreagem hidráulica','Bomba d’água','Radiador','Mangueiras','Válvula termostática','Reservatório de expansão','Eletroventilador','Kit de embreagem','Coxim do câmbio','Homocinéticas e coifas','Semieixos'],
  'Elétrica, cabine e carroceria': ['Bateria','Alternador','Motor de partida','Lâmpadas e fusíveis','Palhetas','Bomba do lavador','Compressor do ar-condicionado','Carga do ar-condicionado','Ventilador da cabine','Cintos','Máquinas dos vidros','Fechaduras','Banco do motorista e estofado','Carroceria e proteções inferiores']
};
export const intervals={
  'Revisão programada':[10000,12], 'Óleo do motor':[5000,0], 'Filtro de óleo':[5000,0], 'Filtro de ar do motor':[5000,6],
  'Filtro de combustível':[10000,12], 'Velas de ignição':[30000,0], 'Correia dentada':[30000,24], 'Correia de acessórios':[30000,24],
  'Rodízio dos pneus':[10000,0], 'Calibragem e inspeção':[500,0], 'Fluido de freio':[40000,24], 'Líquido de arrefecimento':[0,24],
  'Fluido da embreagem hidráulica':[40000,24]
};
export const serviceNotes={
  'Alinhamento':'Verificar após rodízio e conforme condição.',
  'Balanceamento':'Verificar após rodízio ou se houver vibração.',
  'Óleo do câmbio manual':'Consultar o histórico da 12ª revisão prevista no manual.',
  'Fluido da embreagem hidráulica':'Quando aplicável.',
  'Cabos de vela':'Verificar nas revisões do ciclo de 30 mil km.',
  'Pastilhas dianteiras':'Verificar na revisão. A Fiat indica troca abaixo de 5 mm de espessura útil.',
};
export function services(records){
  return [...records].sort((a,b)=>b.date.localeCompare(a.date));
}
export function nextDate(date,months){
  const [y,m,d]=date.split('-').map(Number);
  const last=new Date(Date.UTC(y,m+months,0)).getUTCDate();
  return new Date(Date.UTC(y,m+months-1,Math.min(last,d))).toISOString().slice(0,10);
}
export function saveServices(s, items,date,km,today){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>today)throw Error('Confira a data do serviço.');
  if(!items.length||items.some(item=>!Object.values(groups).flat().includes(item)))throw Error('Marque os itens realizados.');
  return {...s,maintenance:[...items.map(item=>({item,date,km})),...s.maintenance.filter(r=>r.date!==date||!items.includes(r.item))]};
}
