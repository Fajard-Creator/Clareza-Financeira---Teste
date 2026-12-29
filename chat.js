// Conversational entry uses the same local account, ledger and validation rules.
let chatSession=[],chatPrompt=null,chatPrivate=false,chatEpoch=0,chatInput='',chatTransient=''
function chatReset(){
 chatSession=[];chatPrompt=null;chatPrivate=false;chatInput='';chatTransient='';chatEpoch++
 if(typeof simulationReset==='function')simulationReset()
}
function chatView(){
 const log=chatPrivate?chatSession:(Array.isArray(state.chatLog)?state.chatLog:[])
 const messages=log.slice(-30).map(x=>'<div class="chat-message"><strong>'+esc(x?.q)+'</strong><p>'+esc(x?.a)+'</p></div>').join('')
 return panel('Assistente Clareza','<small>'+ (chatPrivate?'Conversa privada · somente nesta sessão':'Histórico local · últimas 30 mensagens')+'</small>'+
 '<div id="chatLog" role="log" aria-live="polite" style="max-height:40dvh;overflow:auto;margin:12px 0">'+(messages||'<p>O que você quer organizar hoje?</p>')+chatTransient+'</div>'+
 '<label for="chatText">Mensagem</label><textarea maxlength="1500" rows="2" id="chatText" placeholder="Gastei R$ 85 ontem no mercado">'+esc(chatInput)+'</textarea>'+
 actions(btn('Enviar','chat:send','','primary'),btn('Falar','chat:voice'),btn('Anexar','chat:file'))+
 actions(btn('Meu saldo','chat:sample','Qual é meu saldo?'),btn('Gastos do mês','chat:sample','Quanto gastei este mês?'),btn('Simular','page',8),btn('Programar','page',7))+
 '<details><summary>Conversa e privacidade</summary><p>Interpretação por regras locais. Arquivos e gravações não entram no histórico. No modo normal, perguntas e respostas em texto podem integrar cópias de segurança. Ao apagar, backups anteriores não são alterados.</p>'+
 actions(btn(chatPrivate?'Sair do modo privado':'Modo privado','chat:private'),btn('Limpar conversa','chat:clear'))+'</details>','wide')
}
function chatScroll(){
 const el=$('chatLog');if(el)el.scrollTop=el.scrollHeight
}
function chatRender(){if(page===6&&!hidden){draw();chatScroll()}}
function chatAnswer(q,a,html=''){
 chatTransient=html
 const item={q:String(q).slice(0,1500),a:String(a).slice(0,3000)}
 if(chatPrivate){chatSession=[...chatSession,item].slice(-30);return chatRender()}
 // Keep conversation edits out of the financial audit trail and preserve financial undo.
 chatSave([...Array.isArray(state.chatLog)?state.chatLog:[],item].slice(-30))
}
async function chatSave(log){
 const previous=undo,epoch=chatEpoch
 if(!await change('Conversa local',()=>state.chatLog=log,secret,false,true))return
 if(epoch!==chatEpoch)return
 if(previous)previous.chatLog=log
 undo=previous;chatScroll()
}
function chatDate(s){
 const d=s.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/)
 if(d){const v=d[3]+'-'+d[2].padStart(2,'0')+'-'+d[1].padStart(2,'0');return iso(new Date(v+'T12:00:00'))===v?v:''}
 const day=new Date(now()+'T12:00:00')
 if(/\b(ontem|hoje|amanha|anteontem)\b/.test(s)){
 day.setDate(day.getDate()+(/anteontem/.test(s)?-2:/ontem/.test(s)?-1:/amanha/.test(s)?1:0));return iso(day)}
 return ''
}
function chatParse(raw,doc=false){
 const q=normalize(raw),income=/\b(recebi|receita|recebido|credito recebido|salario recebido|entrada)\b/.test(q),
 expense=/\b(gastei|despesa|paguei|pagar|comprei|enviado|debito efetuado|boleto|compra|nota fiscal|saida)\b/.test(q)
 const accounts=state.accounts.map((a,k)=>q.includes(normalize(a.name))?k:-1).filter(k=>k>=0)
 const frequency=q.match(/\b(diari[oa]|semanal|quinzenal|mensal|trimestral|semestral|anual|todo mes|todos os meses|toda semana|todo dia)\b/)?.[1]||''
 const payment=q.match(/\b(pix|debito|credito|dinheiro|boleto)\b/)?.[1]||''
 const parts=Number(q.match(/\b(\d{1,2})\s*(?:x\b|parcelas)/)?.[1]||1)
 const sanitized=q.replace(/\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2}:\d{2}|\b\d+\s*(?:x\b|parcelas)|\bdia \d+/g,' ')
 const amountRE=/(?:r\$\s*)?\b(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2}|\.\d{1,2})?(?:\s*mil\b)?/gi
 const candidates=doc?[...q.matchAll(/(?:\btotal(?: a pagar)?|\bvalor(?: pago| do documento| da transacao)?|r\$)\s*[:\-]?\s*(?:r\$\s*)?([\d.]+(?:,\d{1,2})?)/g)].map(x=>x[1]):[...sanitized.matchAll(amountRE)].map(x=>x[0])
 const valueSet=candidates.map(x=>Number(x.replace(/r\$|\s+|mil/g,'').replace(/\.(?=\d{3}(?:\D|$))/g,'').replace(',','.'))*(/mil/.test(x)?1000:1))
 const amount=(doc?new Set(valueSet).size:valueSet.length)===1&&validMoney(valueSet[0])?valueSet[0]:0
 let desc=doc?raw.match(/(?:estabelecimento|favorecido|benefici[aá]rio|descri[cç][aã]o|recebedor)\s*:\s*([^\n]{2,80})/i)?.[1]?.trim()||'':raw.replace(/\d{1,2}\/\d{1,2}\/\d{4}|\b\d+\s*(?:x\b|parcelas)/gi,' ').replace(amountRE,' ').replace(/\b(registrar|registre|adicionar|agendar|agende|recebi|receita|entrada|gastei|despesa|paguei|comprei|reais|ontem|hoje|amanh[aã]|anteontem|de|do|da|na|no|em|com|via|pelo|para|por|pix|d[eé]bito|cr[eé]dito|dinheiro)\b/gi,' ').replace(/\s+/g,' ').trim()
 if(accounts.length===1)desc=desc.split(' ').filter(w=>normalize(w)!==normalize(state.accounts[accounts[0]].name)).join(' ')
 const type=income===expense?'':income?'receita':'despesa'
 const dates=[...new Set(q.match(/\b\d{1,2}\/\d{1,2}\/\d{4}\b|\b(?:ontem|hoje|amanha|anteontem)\b/g)||[])]
 const time=q.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/)
 return {desc,time:time?time[1].padStart(2,'0')+':'+time[2]:undefined,amount,type,date:dates.length===1?chatDate(q):'',account:accounts.length===1?accounts[0]:state.accounts.length===1?0:-1,frequency,payment,parts,doc,bankId:doc?raw.match(/(?:id da transa[cç][aã]o|identifica[dç][oa]r?|autentica[cç][aã]o|endtoendid)\s*:\s*([\w.-]{6,80})/i)?.[1]:'',cat:type==='receita'?'Renda':guess(desc)}
}
function chatReview(d){
 const missing=[['type','É receita ou despesa?'],['amount','Qual é o valor total em reais?'],['date','Qual é a data? Use DD/MM/AAAA, hoje, ontem ou amanhã.'],['desc','Qual é a descrição?'],['account','Qual conta você usou? '+names('accounts').join(', ')]].find(([k])=>k==='account'?d.account<0:!d[k])
 if(missing){chatPrompt={d,k:missing[0]};chatTransient='<p>'+esc(missing[1])+'</p>'+btn('Cancelar','chat:cancel');return chatRender()}
 chatPrompt=null
 d.value=d.amount*(d.type==='receita'?1:-1)
 if(d.parts===1&&(d.frequency||d.scheduled||d.date>now())){
  const freq={'diario':'diária','diaria':'diária','todo dia':'diária','todo mes':'mensal','todos os meses':'mensal','toda semana':'semanal'}
  return agendaDraft({...d,frequency:freq[d.frequency]||d.frequency})
 }
 if(d.parts>1&&d.frequency)return alert('Separe o parcelamento da recorrência para evitar duplicar valores.')
 if(d.parts>48||d.parts<1||d.type==='receita'&&d.parts>1)return toast('Confira o número de parcelas na Agenda.')
 const account=state.accounts[d.account]
 if(!account)return toast('Confira a conta.')
 const warning=reviewImport([{...d,parts:d.parts}],d.account)[0].reason
 const needCard=d.payment==='credito'||d.parts>1
 popup('Revisar lançamento',line(d.desc,d.type+' · '+d.date.split('-').reverse().join('/'),money(d.value))+line(d.cat,account.name,d.payment||'')+(d.parts>1?line('Parcelas',String(d.parts)):'')+
 (needCard?'<p>Confira o cartão e a data da fatura ao editar.</p>':'')+
 (warning?'<p role="alert">'+esc(warning)+'</p><label><input type="checkbox" required> Conferi e quero registrar novamente</label>':'')+
 (d.doc?'<p>Confira se o documento foi efetivamente pago.</p>':'')+
 select('chatStatus','Situação',['Pendente','Efetivado'],d.doc||needCard?0:1)+actions(btn('Editar informações','chat:edit'),btn('Cancelar','chat:cancel')),f=>{
 if(needCard)return chatEdit(d)
 if(!state.accounts[d.account]||state.accounts[d.account].name!==account.name)return alert('Confira a conta novamente.')
 const r={id:id(),desc:d.desc,cat:d.cat,date:d.date,account:d.account,value:d.value,parts:1,recurring:false,paid:+f.chatStatus?{[ordinal(d.date)]:now()}:{},skip:[],payment:d.payment,bankId:d.bankId||undefined}
 change('Lançamento pelo assistente',()=>{state.rows.push(r);i=ordinal(d.date)}).then(ok=>{if(ok){chatTransient='<p>'+esc(d.desc)+' · '+money(d.value)+' · '+(+f.chatStatus?'Confirmado':'Pendente')+'</p>'+btn('Desfazer lançamento','chat:undo',r.id);chatRender()}})
 },needCard?'Conferir cartão e parcelas':'Confirmar lançamento')
 $('form').querySelector('[data-act="chat:edit"]').onclick=e=>{e.stopPropagation();chatEdit(d)}
}
function chatEdit(d){entry(null,'all',{...d,paid:{}})}
function chatSend(text){
 const q=normalize(text)
 if(!q)return
 chatInput='';chatTransient=''
 if(q==='cancelar')return chatAction('chat:cancel')
 if(chatPrompt){
 const {d,k}=chatPrompt
 if(k==='type'){d.type=['receita','despesa'].includes(q)?q:'';d.cat=d.type==='receita'?'Renda':guess(d.desc)}
 if(k==='amount')d.amount=chatParse(q).amount
 if(k==='date')d.date=chatDate(q)
 if(k==='desc'){d.desc=text;d.cat=d.type==='receita'?'Renda':guess(text)}
 if(k==='account')d.account=state.accounts.findIndex(a=>normalize(a.name)===q)
 return chatReview(d)
 }
 const sim=simulationChat(text)
 if(sim){chatTransient=sim;return chatRender()}
 const ask=/^(quanto|qual|quais|como|mostr|ver |consult|listar|meu |minhas |meus )/.test(q)||q.endsWith('?')
 if(!ask&&/\b(recebi|receita|despesa|gastei|paguei|comprei|entrada|saida|agende|agendar|registrar|registre|programar|mensal|semanal|quinzenal|todo mes)\b/.test(q)){
 if((q.match(/\b(?:recebi|gastei|paguei|comprei)\b/g)||[]).length>1){chatTransient='<p>Envie uma operação por vez para conferir os valores separadamente.</p>';return chatRender()}
 const draft=chatParse(text);draft.scheduled=/agend|programar/.test(q)
 return chatReview(draft)
 }
 const month=/mes (anterior|passado)/.test(q)?current()-1:/este mes|nesse mes/.test(q)?current():i
 const rows=active(month).filter(r=>r.to==null),done=rows.filter(r=>r.done)
 let a=''
 if(/saldo/.test(q)){const b=balances();a='Saldo confirmado hoje '+money(total(b,x=>x))+' · '+b.map((v,k)=>state.accounts[k].name+' '+money(v)).join(' · ')}
 else if(/historico|extrato|ultim[ao]s? (?:lancamentos|compras|transacoes)/.test(q))a=label(month)+' · '+(rows.sort((a,b)=>b.due.localeCompare(a.due)).slice(0,10).map(r=>r.desc+' '+money(portion(r))+' ('+(r.done?'confirmado':'pendente')+')').join(' · ')||'Sem movimentações.')
 else if(/recebi|receitas?|entradas?|gastei|gastos?|despesas?|saiu|saidas?/.test(q)){
 const incoming=/recebi|receitas?|entradas?/.test(q)
 const cat=rows.find(r=>q.includes(normalize(r.cat)))?.cat
 const filter=r=>(r.value>0)===incoming&&(!cat||cat===r.cat)
 a=label(month)+' · '+(cat|| (incoming?'Receitas':'Despesas'))+' · Confirmado '+money(Math.abs(total(done.filter(filter),r=>portion(r))))+' · Pendente '+money(Math.abs(total(rows.filter(r=>!r.done&&filter(r)),r=>portion(r))))
 }else if(/metas?|parcelas?|assinatura|recorr|aument|variacao/.test(q))a=insight(text)
 else a='Posso consultar saldo, receitas e gastos, registrar operações ou simular uma compra. Experimente “Gastei R$ 40 hoje em transporte”.'
 chatAnswer(text,a)
}
async function chatOCR(image){
 if(!window.Tesseract)await new Promise((resolve,reject)=>{
 const el=document.createElement('script');el.src='./tesseract.min.js';el.onload=resolve;el.onerror=reject;document.head.append(el)
 })
 const url=x=>new URL(x,location.href).href
 const worker=await Tesseract.createWorker('por',1,{workerPath:url('worker.min.js'),corePath:url('tesseract-core-lstm.wasm.js'),langPath:url('.').replace(/\/$/,''),workerBlobURL:false,cacheMethod:'none'})
 try{return (await worker.recognize(image)).data.text}finally{await worker.terminate()}
}
async function chatRead(file){
 if(!file||file.size>10000000)throw Error('Selecione um arquivo de até 10 MB.')
 if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
 const pdf=await import('./pdf.min.mjs')
 pdf.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.min.mjs',location.href).href
 const doc=await pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,disableFontFace:true}).promise
 try{
 if(doc.numPages>12)throw Error('Divida o PDF em arquivos de até 12 páginas.')
 const pages=[]
 for(let n=1;n<=doc.numPages;n++){
 const page=await doc.getPage(n),items=(await page.getTextContent()).items
 let text=items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('').trim()
 if(!text){
 const dim=page.getViewport({scale:1}),viewport=page.getViewport({scale:Math.min(2,2000/Math.max(dim.width,dim.height))}),canvas=document.createElement('canvas')
 canvas.width=viewport.width;canvas.height=viewport.height
 await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
 text=await chatOCR(canvas)
 }
 pages.push(text)
 }
 return pages.join('\n')
 }finally{await doc.destroy()}
 }
 if(!file.type.startsWith('image/'))throw Error('Escolha PDF ou imagem.')
 if(typeof TextDetector!=='undefined'){
 try{const bmp=await createImageBitmap(file);try{const s=(await new TextDetector().detect(bmp)).map(x=>x.rawValue).join('\n');if(s.trim())return s}finally{bmp.close()}}catch{}
 }
 return chatOCR(file)
}
function chatFile(){
 popup('Ler documento','<p>PDF ou imagem de até 10 MB. A leitura ocorre no aparelho e pode levar alguns instantes. Revise uma operação por vez. Para extratos estruturados, use CSV ou OFX.</p>'+actions(btn('Importar CSV ou OFX','import'))+field('chatFile','Câmera, galeria ou arquivo','file','','accept="image/*,application/pdf"')+'<p id="chatProgress" role="status"></p><label>Texto do documento<textarea rows="7" maxlength="60000" required name="documentText" id="documentText"></textarea></label><small>Se houver várias transações, selecione o trecho de uma delas ou deixe apenas esse trecho acima.</small>',f=>{
 const area=$('documentText'),s=area.value.slice(area.selectionStart,area.selectionEnd).trim()||f.documentText.trim()
 if(!s)return
 const d=chatParse(s,true)
 if(/\bextrato\b/i.test(s)&&(!d.amount||!d.date))return alert('Selecione a linha de uma única movimentação ou importe o extrato em CSV ou OFX.')
 modal.close();chatReview(d)
 },'Revisar dados')
 const file=$('chatFile'),area=$('documentText'),progress=$('chatProgress'),button=$('form').querySelector('button.primary')
 file.onchange=async()=>{
 const f=file.files[0];if(!f)return
 file.disabled=area.disabled=button.disabled=true;area.value='';progress.textContent='Lendo no aparelho…'
 try{
 const text=await chatRead(f)
 if(!text.trim())throw Error('Texto não identificado.')
 if(text.length>60000)throw Error('Texto muito longo. Divida o arquivo.')
 area.value=text
 const kind=/boleto|linha digit[aá]vel/i.test(text)?'Boleto':/extrato/i.test(text)?'Extrato':/nota fiscal|nf-e|nfc-e/i.test(text)?'Nota fiscal':/comprovante|recibo/i.test(text)?'Comprovante':'Documento'
 progress.textContent=kind+' · confira o texto antes de continuar.'
 }catch(e){progress.textContent=(/^(Selecione|Divida|Texto)/.test(e.message)?e.message:'Leitura indisponível neste dispositivo ou arquivo.')+' Cole o texto abaixo ou tente outro arquivo.'}
 finally{file.disabled=area.disabled=button.disabled=false}
 }
}
function chatAction(a,n){
 switch(a){
 case 'chat:undo':
 if(!undo||!state.rows.some(r=>r.id===n)||undo.rows.some(r=>r.id===n))return toast('Outra operação ocorreu. Revise o Extrato.')
 chatTransient='';return handle('undo','')
 case 'chat:send':return chatSend($('chatText').value.trim())
 case 'chat:sample':return chatSend(n)
 case 'chat:private':{const toggle=!chatPrivate;chatReset();chatPrivate=toggle;return chatRender()}
 case 'chat:clear':if(confirm('Apagar a conversa atual neste aparelho?')){const priv=chatPrivate;chatReset();chatPrivate=priv;if(priv)return chatRender();return chatSave([])}return
 case 'chat:cancel':modal.close();chatPrompt=null;chatTransient='';simulationReset();chatRender();return toast('Cancelado.')
 case 'chat:file':return chatFile()
 case 'chat:voice':
 popup('Falar com o Clareza','<p>O navegador pode enviar o áudio ao serviço de reconhecimento. Você também pode digitar.</p><label><input type="checkbox" id="voiceConsent"> Autorizo o uso de voz nesta captura</label>'+actions(btn('Iniciar microfone','listen'))+'<p role="status" id="feedback"></p><label>Mensagem<textarea id="phrase" name="phrase" maxlength="1500" required></textarea></label>',f=>{modal.close();chatSend(f.phrase.trim())},'Enviar mensagem');return
 }
}
document.addEventListener('input',e=>{if(e.target.id==='chatText')chatInput=e.target.value})
document.addEventListener('keydown',e=>{if(e.target.id==='chatText'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!busy){e.preventDefault();chatAction('chat:send')}})
