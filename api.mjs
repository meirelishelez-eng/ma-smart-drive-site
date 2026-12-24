import {config} from './config.mjs';
const storageKey='ma-smart-drive-session';
export const configured=()=>Boolean(config.url&&config.key);
export const hasSession=()=>Boolean(readSession()?.access_token);
function readSession(){try{return JSON.parse(localStorage.getItem(storageKey)??sessionStorage.getItem(storageKey));}catch{return null;}}
export function clearSession(){localStorage.removeItem(storageKey);sessionStorage.removeItem(storageKey);sessionStorage.removeItem(storageKey+'-setup');}
async function request(path,{method='GET',body,token}={}){
  if(!configured())throw Error('O site ainda aguarda a configuração de acesso.');
  const response=await fetch(config.url.replace(/\/$/,'')+path,{method,headers:{apikey:config.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const text=await response.text();
  let result;
  try{result=text?JSON.parse(text):null;}catch{throw Error('Serviço temporariamente indisponível.');}
  if(!response.ok){
    const message=response.status===401?'Confira seu login.':response.status===403?'Acesso não autorizado.':response.status===409?'O painel foi alterado em outro dispositivo. Recarregue e confira antes de gravar.':response.status===429?'Muitas solicitações. Aguarde e tente novamente.':response.status>=500?'Serviço temporariamente indisponível. Tente novamente.':response.status===422&&typeof result?.error==='string'?result.error:'O serviço não concluiu a solicitação.';
    const error=Error(message);error.status=response.status;throw error;
  }
  return result;
}
const ownerEmail='meirelishelez@gmail.com';
async function verifyOwner(access){
  const user=await request('/auth/v1/user',{token:access});
  if(user?.email?.toLowerCase()!==ownerEmail){clearSession();throw Error('Acesso exclusivo do administrador.');}
}
function keep(session){localStorage.setItem(storageKey,JSON.stringify(session));sessionStorage.removeItem(storageKey);return session.access_token;}
export async function token(){
  const session=readSession();
  if(!session?.access_token)return null;
  if((session.expires_at??0)*1000>Date.now()+30000){
    try{await verifyOwner(session.access_token);return session.access_token;}
    catch(error){if(error.status===403){clearSession();return null;}if(error.status!==401)throw error;}
  }
  try{const fresh=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}});await verifyOwner(fresh.access_token);return keep(fresh);}
  catch(error){if([400,401,403].includes(error.status)){clearSession();return null;}throw error;}
}
export async function login(email,password){if(email.trim().toLowerCase()!==ownerEmail)throw Error('Acesso exclusivo do administrador.');const fresh=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:email.trim(),password}});await verifyOwner(fresh.access_token);return keep(fresh);}
export function acceptInvitation(url = window.location) {
  const fields=new URLSearchParams(url.hash.slice(1));
  if(!['invite','recovery'].includes(fields.get('type')))return false;
  const access_token=fields.get('access_token'), refresh_token=fields.get('refresh_token');
  const expires_in=Number(fields.get('expires_in')??3600);
  window.history.replaceState(null,'',url.pathname+url.search);
  if(!access_token||!refresh_token||!Number.isFinite(expires_in)||expires_in<=0)return false;
  keep({access_token,refresh_token,expires_at:Math.floor(Date.now()/1000)+expires_in});
  sessionStorage.setItem(storageKey+'-setup','true');
  return true;
}
export const passwordSetupPending=()=>sessionStorage.getItem(storageKey+'-setup')==='true';
export async function setPassword(password){
  const access=await token();
  if(!access)throw Error('O convite expirou. Solicite um novo acesso.');
  await request('/auth/v1/user',{method:'PUT',token:access,body:{password}});
  sessionStorage.removeItem(storageKey+'-setup');
}
export async function logout(){try{const access=await token();if(access)await request('/auth/v1/logout',{method:'POST',token:access});}finally{clearSession();}}
export async function loadState(access){
  const rows=await request('/rest/v1/smart_drive_state?select=version,data&id=eq.1',{token:access});
  if(!rows?.length)throw Error('A conta não tem acesso ao painel ou o controle inicial ainda não foi configurado.');
  return rows[0];
}
export async function saveState(access,version,data){
  const rows=await request('/rest/v1/rpc/smart_drive_save',{method:'POST',token:access,body:{expected_version:version,next_data:data}});
  if(!rows?.length||rows[0]?.version==null||!Number.isSafeInteger(Number(rows[0].version)))throw Error('O painel foi alterado em outro dispositivo. Recarregue e confira antes de gravar.');
  return rows[0].version;
}
export async function maps(action,body){
  const access=await token();
  if(!access)throw Error('Entre novamente para consultar endereços.');
  const result=await request('/rest/v1/rpc/smart_drive_map',{method:'POST',token:access,body:{payload:{...body,action}}});
  if(result?.error)throw Error(result.error);
  return result;
}

