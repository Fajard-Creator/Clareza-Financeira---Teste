// A projection never writes to the ledger. Each confirmed slot is consumed once.
const agendaFreq=['Única','Diária','Semanal','Quinzenal','Mensal','Trimestral','Semestral','Anual']
const agendaDays=[0,1,7,15],agendaMonths=[0,0,0,0,1,3,6,12]
const agendaDateOK=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&d>='1900-01-01'&&d<='9999-12-31'&&iso(new Date(d+'T12:00:00'))===d
const agendaUTC=d=>Date.parse(d+'T00:00:00Z')/86400000
const agendaTime=()=>new Date().toTimeString().slice(0,5)
const agendaId=(s,d)=>'scheduled:'+s.id+':'+d
function agendaValidate(data){
 const ids=new Set()
 for(const s of data.schedules){
  if(s.split&&(!s.count||Math.round(Math.abs(s.value)*100)<s.count))throw Error('O total precisa cobrir ao menos um centavo por parcela.')
  if(typeof s.id!=='string'||!/^[-\w]+$/.test(s.id)||ids.has(s.id)||!agendaDateOK(s.date)||!Number.isInteger(s.freq)||!agendaFreq[s.freq]||!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time)||!Number.isInteger(s.account)||!data.accounts[s.account]||!validMoney(Math.abs(s.value))||!s.value||typeof s.value!=='number'||![s.desc,s.cat].every(x=>typeof x==='string'&&x.trim())||!Number.isInteger(s.count)||s.count<0||s.count>50000||s.until&&(!agendaDateOK(s.until)||s.until<s.date)||s.stop&&!agendaDateOK(s.stop)||!Array.isArray(s.used)||!s.used.every(agendaDateOK)||!Array.isArray(s.pauses)||!s.pauses.every(p=>Array.isArray(p)&&agendaDateOK(p[0])&&(!p[1]||agendaDateOK(p[1])&&p[1]>=p[0])))throw Error('Programação inválida. Confira os dados.')
  ids.add(s.id)
 }
}
function agendaSlot(s,n){
 if(n<0||s.count&&n>=s.count||!s.freq&&n)return null
 if(!n)return s.date
 if(agendaDays[s.freq])return new Date((agendaUTC(s.date)+n*agendaDays[s.freq])*86400000).toISOString().slice(0,10)
 return dateInMonth(s,period(ordinal(s.date)+n*agendaMonths[s.freq]))
}
function agendaFrom(s,d){
 if(!s.freq)return 0
 const days=agendaDays[s.freq]
 return Math.max(0,days?Math.ceil((agendaUTC(d)-agendaUTC(s.date))/days):Math.ceil((ordinal(d)-ordinal(s.date))/agendaMonths[s.freq]))
}
function agendaRange(s,from,to){
 const list=[]
 if(s.date>to||s.stop&&s.stop<=from||s.until&&s.until<from)return list
 const used=new Set(s.used)
 for(let n=agendaFrom(s,from);;n++){
  const d=agendaSlot(s,n)
  if(!d||d>to||s.stop&&d>=s.stop||s.until&&d>s.until||!agendaDateOK(d))break
  if(d<from||used.has(d)||s.pauses.some(([a,b])=>d>=a&&(!b||d<b)))continue
  list.push({id:agendaId(s,d),schedule:s.id,date:d,due:d,desc:s.desc,cat:s.cat,account:s.account,payment:s.payment||'',bankId:s.bankId||undefined,value:s.split?portion({value:s.value,parts:s.count},n):s.value,time:s.time,seq:n+1,count:s.count,parts:1,index:0,paid:{},skip:[],recurring:false,done:false})
 }
 return list
}
function agendaMonth(data,k){
 const start=period(k)+'-01',end=dateInMonth({date:'31'},period(k))
 return data.schedules.flatMap(s=>agendaRange(s,start,end))
}
function agendaOverdue(){
 const end=iso(new Date(new Date().getFullYear(),new Date().getMonth(),0,12))
 return total(state.schedules.filter(s=>s.value<0),s=>total(agendaRange(s,s.date,end),r=>-r.value))
}
function agendaClosed(before,after){
 const end=dateInMonth({date:'31'},period(before.closed))
 const snap=data=>data.schedules.filter(s=>s.date<=end).map(s=>JSON.stringify({...s,used:s.used.filter(d=>d<=end),stop:s.stop<=end?s.stop:'',pauses:s.pauses.filter(p=>p[0]<=end).map(([a,b])=>[a,b<=end?b:''])}))
 if(JSON.stringify(snap(before))!==JSON.stringify(snap(after)))throw Error('Período fechado. Reabra em Ajustes antes de alterar a agenda.')
}
function agendaFind(data,key){
 const [,sid,d]=key.split(':'),s=data.schedules.find(a=>a.id===sid)
 return s&&agendaDateOK(d)?agendaRange(s,d,d).find(r=>r.id===key):null
}
function agendaConfirm(data,key,value){
 const r=agendaFind(data,key)
 if(!r||data.rows.some(x=>x.slot===key))throw Error('Ocorrência indisponível ou já registrada.')
 if(!validMoney(value)||!value)throw Error('Confira o valor.')
 data.schedules.find(x=>x.id===r.schedule).used.push(r.date)
 data.rows.push({...r,id:id(),slot:key,value:Math.sign(r.value)*value,paid:{[ordinal(r.date)]:now()},done:true})
}
const agendaLabel=d=>d.split('-').reverse().join('/')
function agendaView(){
 const rows=active(i).sort((a,b)=>a.due.localeCompare(b.due)||(a.time||'').localeCompare(b.time||''))
 const targets=state.schedules.filter(s=>!s.stop)
 const listing=rows.map(r=>{
  const status=r.done?'Confirmado':r.due<now()||r.due===now()&&r.time&&r.time<agendaTime()?'Vencido':r.due>now()||r.time&&r.time>agendaTime()?'Programado':'Pendente'
  return line(r.desc,agendaLabel(r.due)+' '+(r.time||'')+' · '+status+(r.seq?' · '+r.seq+(r.count?'/'+r.count:''):''),money(portion(r)),btn('Detalhes',r.schedule&&!r.slot?'agenda:detail':'details',r.id))
 }).join('')
 return panel('Agenda financeira',actions(btn('+ Agendar','agenda:new','','primary'),btn('Hoje','agenda:today'))+'<small>Horários do aparelho · '+esc(Intl.DateTimeFormat().resolvedOptions().timeZone)+'. Lembretes com o app aberto. Para receber avisos fora dele, exporte o evento ao calendário. Confirme cada pagamento ou recebimento.</small>','wide')+panel('Movimentações · '+label(i),listing||'<p>Nenhuma movimentação neste mês.</p>')+panel('Programações',targets.map(s=>{
  const paused=s.pauses.some(p=>!p[1])
  return line(s.desc,agendaFreq[s.freq]+' · '+agendaLabel(s.date)+' · '+s.time+(paused?' · Pausado':'')+(s.variable?' · Estimado':'')+(s.count?' · '+s.count+' vez(es)':s.until?' · Até '+agendaLabel(s.until):''),money(s.value),actions(btn('Editar','agenda:edit',s.id),btn(paused?'Reativar':'Pausar','agenda:toggle',s.id),btn('Excluir','agenda:delete',s.id)))
 }).join('')||'<p>Crie um compromisso único ou uma série.</p>')
}
function agendaDraft(p={},replace='',slot=''){
 const split=p.split||p.parts>1
 const freq=p.freq??(split&&!p.frequency?4:Math.max(0,agendaFreq.findIndex(f=>normalize(f)===normalize(p.frequency))))
 const date=p.date||now()
 popup(replace?'Editar programação':'Agendar lançamento',
 select('agType','Operação',['Despesa','Receita'],p.value>0?1:0)+field('agDesc','Descrição','text',p.desc)+amount('agValue','Valor por ocorrência (R$)',Math.abs(p.value)||'',.01)+field('agCat','Categoria','text',p.cat)+select('agAccount','Conta',names('accounts'),p.account??(state.accounts.length===1?0:-1))+grid(field('agDate','Primeira data','date',date),field('agTime','Horário local','time',p.time||'09:00'))+select('agFreq','Frequência',agendaFreq,freq)+'<div id="agRepeat">'+select('agEnd','Término',['Sem término','Quantidade','Data final'],p.until?2:p.count||split?1:0)+field('agCount','Quantidade de ocorrências','number',p.count||(split?p.parts:''),'min="1" max="50000"')+field('agUntil','Data final inclusiva','date',p.until||'','')+'<label><input type="checkbox" id="agSplit" name="agSplit" '+(split?'checked':'')+'> Dividir o valor total em parcelas</label><label><input type="checkbox" name="agVariable" '+(p.variable?'checked':'')+'> Valor variável, conferir a cada confirmação</label><small>Quinzenal equivale a 15 dias. Meses curtos usam o último dia disponível.</small></div><p>Agendar não altera o saldo.</p>',f=>{
  const freq=+f.agFreq,mode=freq?+f.agEnd:0
  const s={id:id(),desc:f.agDesc.trim(),cat:f.agCat.trim(),account:+f.agAccount,date:f.agDate,time:f.agTime,value:(+f.agType?1:-1)*+f.agValue,freq,count:!freq?1:mode===1?+f.agCount:0,until:mode===2?f.agUntil:'',variable:!!freq&&!!f.agVariable,split:mode===1&&!!f.agSplit,payment:p.payment||'',bankId:p.bankId||undefined,used:replace?p.used.filter(d=>d>=f.agDate):[],pauses:[]}
  if(!s.desc||!s.cat||s.until&&s.until<s.date||replace&&s.date<p.date)return alert('Confira a descrição, categoria e as datas.')
  if(state.closed!=null&&ordinal(s.date)<=state.closed)return alert('Data em período fechado.')
  if((state.schedules.some(x=>x.id!==replace&&normalize(x.desc)===normalize(s.desc)&&x.account===s.account&&x.value===s.value&&agendaRange(x,s.date,s.date).length)||reviewImport([s],s.account)[0].duplicate&&!slot&&!replace)&&!confirm('Há uma operação parecida. Criar outra mesmo assim?'))return
  change('Programação salva',()=>{
   if(replace)state.schedules.find(x=>x.id===replace).stop=p.date
   if(slot)state.schedules.find(x=>x.id===p.schedule).used.push(p.date)
   state.schedules.push(s);i=ordinal(s.date)
  })
 },'Confirmar programação')
 const update=()=>{
  const repeat=+$('agFreq').value>0
  $('agRepeat').hidden=!repeat
  const canSplit=repeat&&+$('agEnd').value===1
  $('agSplit').parentElement.hidden=!canSplit
  $('agValue').parentElement.firstChild.textContent=canSplit&&$('agSplit').checked?'Valor total a dividir (R$)':'Valor por ocorrência (R$)'
  for(const [name,n] of [['agCount',1],['agUntil',2]]){
   const e=$(name),on=repeat&&+$('agEnd').value===n
   e.disabled=!on;e.required=on;e.parentElement.hidden=!on
  }
 }
 $('agFreq').onchange=$('agEnd').onchange=update;$('agSplit').onchange=update;update()
 if(p.account==null&&state.accounts.length>1){$('agAccount').selectedIndex=-1;$('agAccount').required=true}
}
function agendaExport(r){
 const safe=t=>String(t).replace(/[\\,;]/g,x=>'\\'+x).replace(/[\r\n]+/g,' ')
 const when=r.date.replaceAll('-','')+'T'+r.time.replace(':','')+'00'
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Clareza//Agenda PT//BR','BEGIN:VEVENT','UID:'+r.id+'@clareza','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+when,'DURATION:PT15M','SUMMARY:'+safe(r.desc),'DESCRIPTION:'+safe((r.value>0?'Receita ':'Despesa ')+money(Math.abs(r.value))),'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','DESCRIPTION:'+safe(r.desc),'END:VALARM','END:VEVENT','END:VCALENDAR','']
 saveFile(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}),'clareza-'+r.date+'.ics')
}
function agendaAction(a,n=''){
 if(a==='agenda:new')return agendaDraft()
 if(a==='agenda:today'){i=current();draw();return}
 const r=agendaFind(state,n),s=state.schedules.find(x=>x.id===(r?.schedule||n))
 if(!s)return toast('Programação indisponível.')
 if(a==='agenda:detail'&&r)return popup('Detalhes da programação',line(r.desc,agendaLabel(r.date)+' · '+r.time+' · '+r.cat,money(r.value))+line(r.value>0?'Receita':'Despesa',names('accounts')[r.account])+amount('agPaid','Valor efetivo (R$)',Math.abs(r.value),.01)+'<p>Ao confirmar, o saldo será atualizado hoje.'+(r.date>now()?' É uma antecipação.':'')+'</p>'+actions(btn('Editar esta ocorrência','agenda:one',n),btn('Pular ocorrência','agenda:skip',n),btn('Exportar evento (.ics)','agenda:export',n)),f=>{
  const test={...r,value:Math.sign(r.value)*+f.agPaid}
  if(active(ordinal(r.date)).some(z=>z.id!==n&&z.account===r.account&&z.due===r.date&&portion(z)===test.value&&normalize(z.desc)===normalize(r.desc))&&!confirm('Movimentação semelhante encontrada. Confirmar mesmo assim?'))return
  change('Ocorrência confirmada',()=>agendaConfirm(state,n,+f.agPaid))
 },r.value<0?'Confirmar pagamento':'Confirmar recebimento')
 if(a==='agenda:export'&&r){if(confirm('O arquivo contém descrição e valor. O calendário pode sincronizar estes dados. Continuar?'))agendaExport(r);return}
 if(a==='agenda:one'&&r)return agendaDraft({...r,freq:0,count:1},'',n)
 if(a==='agenda:skip'&&r){if(confirm('Pular apenas esta ocorrência?'))change('Ocorrência ignorada',()=>state.schedules.find(x=>x.id===s.id).used.push(r.date));return}
 if(a==='agenda:toggle'){
  const paused=s.pauses.some(p=>!p[1])
  if(!confirm(paused?'Retomar a partir de hoje? Datas anteriores da pausa permanecem ignoradas.':'Pausar a partir de hoje? Ocorrências anteriores serão preservadas.'))return
  change(paused?'Programação reativada':'Programação pausada',()=>{const p=state.schedules.find(x=>x.id===s.id).pauses;if(paused)p.find(x=>!x[1])[1]=now();else p.push([now(),''])});return
 }
 if(a==='agenda:delete'){if(confirm('Excluir os compromissos de hoje em diante? O histórico permanece.'))change('Programação encerrada',()=>state.schedules.find(x=>x.id===s.id).stop=now());return}
 if(a==='agenda:edit'){
  const from=s.date>now()?s.date:now(),d=agendaSlot(s,agendaFrom(s,from))
  let j=agendaFrom(s,from)
  if(d&&d<from)j++
  let date=agendaSlot(s,j)
  while(date&&s.used.includes(date))date=agendaSlot(s,++j)
  if(!date||s.until&&date>s.until)return toast('Série concluída. Crie uma nova programação.')
  if(s.pauses.some(x=>!x[1]))return toast('Reative a programação para editar.')
  if(confirm('Substituir as próximas ocorrências a partir de '+agendaLabel(date)+'? As anteriores e as confirmadas serão mantidas. Para alterar uma única data, abra seus detalhes.'))agendaDraft({...s,date,count:s.count?s.count-j:0,value:s.split?cents(s.value-total(Array.from({length:j},(_,k)=>k),k=>portion({value:s.value,parts:s.count},k))):s.value},s.id)
 }
}
if(typeof document!=='undefined'){
 const announced=new Set()
 setInterval(()=>{
  if(document.hidden||hidden||modal.open||busy||blocked||!state.schedules?.length)return
  const r=agendaMonth(state,current()).find(x=>x.date===now()&&x.time<=agendaTime()&&!announced.has(x.id))
  if(!r)return
  announced.add(r.id)
  const t=$('toast')
  t.innerHTML=btn(esc((r.value>0?'Receita':'Despesa')+' · '+r.desc+' · '+money(Math.abs(r.value))+' · '+agendaLabel(r.date)+' '+r.time),'agenda:detail',r.id)
  clearTimeout(timer);timer=setTimeout(()=>t.replaceChildren(),20000)
 },10000)
}
