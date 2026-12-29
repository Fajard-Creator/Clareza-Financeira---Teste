const db='clareza_v6', old=key, empty=()=>upgrade({rows:[],reserve:0,limit:0})
let state=empty(),secret='',saved=null,busy=false,undo=null,last=Date.now(),blocked=false
const encode=bytes=>Array.from(bytes).reduce((s,b)=>s+String.fromCharCode(b),'')
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
async function read(raw,password){
 return raw.startsWith('!')?unpack(decode(raw.slice(1)),password):validate(JSON.parse(raw))
}
async function loadData(password=''){
 try{
 saved=await vault()
 const legacy=localStorage.getItem(db)||localStorage.getItem(old)
 if(!saved&&legacy){
  if(!legacy.startsWith('!'))await read(legacy,'')
  saved=await vault('migrate',legacy,localStorage.getItem(db+'_copy'))
 }
 if(saved&&legacy===saved)for(const k of [db,old,db+'_copy'])localStorage.removeItem(k)
 const raw=saved
 if(raw?.startsWith('!')&&!password)return lock()
 state=raw?await read(raw,password):empty()
 secret=password;blocked=false;last=Date.now()
 $('warning').textContent=!saved&&raw?'Histórico anterior carregado. Revise os pagamentos pendentes.':''
 draw()
 }catch(err){
 if(saved?.startsWith('!'))return lock('Confira a senha ou restaure uma cópia válida.')
 blocked=true;$('warning').textContent='Falha de leitura. Gravação suspensa. Verifique o armazenamento antes de continuar.'
 draw()
 }
}
async function change(msg,fn,pass=secret,replace=false,chatOnly=false){
 if(busy||blocked)return toast('Gravação indisponível. Tente novamente.')
 busy=true
 const prev=state,screen={i,page,query,kind,count}
 try{
 state=structuredClone(prev)
 fn()
 if(!replace)checkClosed(prev,state)
 if(!chatOnly)state.history=[{time:new Date().toLocaleString('pt-BR'),msg},...state.history].slice(0,100)
 state=validate(state)
 const raw=pass?'!'+btoa(encode(new Uint8Array(await (await pack(state,pass)).arrayBuffer()))):JSON.stringify(state)
 await vault('save',raw,pass===secret&&state.auto?saved:null)
 saved=raw;secret=pass;if(!chatOnly)undo=replace?null:prev
 vaultNotify()
 }catch(e){state=prev;({i,page,query,kind,count}=screen);busy=false;return alert(e.name==='QuotaExceededError'?'Sem espaço. A alteração não foi salva. Baixe uma cópia em Ajustes.':e.message||'Não foi possível salvar. Confira os dados e o espaço disponível.')}
 busy=false;modal.close();draw();if(!chatOnly)toast(msg);return true
}
function lock(error=''){
 if(busy)return
 chatReset();simulationReset(true);secret='';invBrapiToken='';state=empty();undo=null;pending=[];query='';$('toast').textContent='';modal.close();$('form').replaceChildren()
 $('view').replaceChildren();$('warning').textContent=''
 modal.oncancel=e=>e.preventDefault()
 $('form').innerHTML='<h2 id="dialogTitle">Clareza bloqueado</h2><p>'+esc(error)+'</p>'+field('password','Senha','password')+'<button class="primary">Desbloquear</button>'
 $('form').onsubmit=e=>{e.preventDefault();const p=$('password').value;$('password').value='';modal.oncancel=null;modal.close();loadData(p)}
 modal.showModal()
}
for(const ev of ['keydown','pointerdown','scroll'])addEventListener(ev,()=>last=Date.now())
setInterval(()=>{if(secret&&Date.now()-last>300000)lock()},10000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&secret&&Date.now()-last>300000)lock()})
addEventListener('storage',e=>{if(e.key!==db+'_revision')return
 if(modal.open||busy){
 $('warning').textContent='Outra aba alterou seus dados. Recarregue para continuar.'
 alert('Os dados foram atualizados em outra aba. Copie suas alterações pendentes antes de recarregar. Não vamos substituir seus dados.')
 }else location.reload()})

