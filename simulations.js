// One calculator for manual and conversational scenarios. Read-only projections.
const simKinds=['Acumular dinheiro','Alcançar uma meta','Compra parcelada','Projetar investimento','Sobra no mês']
const simFields=[['monthly','months','initial','rate'],['target','months','initial','rate'],['price','months','rate'],['initial','months','rate','monthly'],[]]
const simLabels={initial:'Capital inicial (R$)',monthly:'Aporte mensal (R$)',months:'Prazo em meses',rate:'Taxa mensal (%)',price:'Valor financiado após entrada (R$)',target:'Meta (R$)'}
let simPending=null,simResults=[],simSeq=0
function simulationReset(full=false){simPending=null;if(full)simResults=[]}
function simCalculate(data){
 const kind=+data.kind,start=+data.start
 if(!simFields[kind]||!Number.isInteger(start)||start<1900*12||start>9998*12)throw Error('Revise o mês inicial.')
 const p={kind,start,months:1,initial:0,rate:0,monthly:0}
 for(const key of simFields[kind]){
  const v=+data[key]
  if(data[key]==null||String(data[key]).trim()===''||!Number.isFinite(v)||v<0||
    (key==='months'?(!Number.isInteger(v)||v<1||v>(kind===2?48:600)):key==='rate'?v>100:!validMoney(v))||
    (['price','target'].includes(key)||kind===0&&key==='monthly')&&!v)throw Error('Confira '+simLabels[key]+'.')
  p[key]=v
 }
 const n=p.months,r=p.rate/100
 if(kind===3&&!(p.initial||p.monthly))throw Error('Informe capital inicial ou aporte mensal.')
 const accumulation=(monthly,count)=>{
  let amount=p.initial
  for(let j=0;j<count;j++)amount=cents(amount*(1+r)+monthly)
  return amount
 }
 if(kind===1){
  let low=0,high=Math.ceil(p.target*100)
  while(low<high){const mid=Math.floor((low+high)/2);if(accumulation(mid/100,n)>=p.target)high=mid;else low=mid+1}
  p.monthly=low/100
 }
 const cost=kind===2?finance(p.price,n,p.rate):0
 if(kind===2&&(!validMoney(cost)||Math.round(cost*100)<n))throw Error('Valor por parcela inválido.')
 let balance=p.initial
 const rows=[]
 for(let j=0;j<n;j++){
  const k=start+j,base=sums(k),payment=kind===2?portion({value:cost,parts:n},j):p.monthly
  balance=cents(balance*(1+r)+payment)
  if(!Number.isSafeInteger(Math.round(balance*100)))throw Error('Resultado fora do limite de precisão.')
  rows.push({k,payment,balance,free:cents(base.free-payment),inc:base.inc,out:base.out,reserve:budget(k).reserve})
 }
 const value=[balance,p.monthly,cost,balance,rows[0].free][kind]
 return {p,rows,value,cost,profit:cents(balance-p.initial-n*p.monthly)}
}
function simDisplay(s){
 const {p,rows,value,cost,profit}=s
 const title=['Acumulado','Aporte mínimo por mês','Custo total','Saldo projetado','Margem prevista'][p.kind]
 const note=p.kind===4?'Receitas '+money(rows[0].inc)+' − despesas '+money(rows[0].out)+' − reserva '+money(rows[0].reserve):
  p.kind===2?'Financiado '+money(p.price)+' · juros '+money(cents(cost-p.price))+' · primeira parcela '+money(rows[0].payment):
  'Inicial '+money(p.initial)+' · aporte no fim do mês '+money(p.monthly)+' · rendimento bruto '+money(profit)+(p.kind===1?' · meta '+money(p.target):'')
 const free=rows.reduce((a,b)=>a.free<b.free?a:b)
 return line(title,simKinds[p.kind]+' · '+label(p.start),money(value))+'<p>'+esc(note)+'</p>'+
 (p.kind===4?'':'<small>'+p.months+' meses · '+p.rate+'% ao mês · taxa fixa, sem impostos ou tarifas adicionais. Menor margem após o compromisso em '+label(free.k)+': '+money(free.free)+'.</small>')+
 '<small>Considera o orçamento cadastrado, inclusive pendências. Aportes simulados são adicionais à reserva. '+(rows.some(x=>!x.inc)?'Há meses sem receitas registradas.':'')+'</small>'+
 (rows.length>1?'<details><summary>Evolução mensal</summary>'+rows.map(x=>line(label(x.k),'Compromisso '+money(x.payment)+' · margem '+money(x.free),p.kind===2?'':money(x.balance))).join('')+'</details>':'')+
 actions(btn('Editar cenário','sim:edit',s.id),btn('Comparar','sim:compare',s.id),p.kind!==4&&rows[0].payment?btn('Revisar lançamento','sim:convert',s.id):'')
}
function simStore(data){
 const s=simCalculate(data)
 s.id=++simSeq;simResults.unshift(s);simResults.length=Math.min(8,simResults.length)
 return s
}
function simulationView(){
 return panel('Novo cenário','<p>Explore possibilidades sem alterar seu saldo. Os cenários ficam disponíveis nesta sessão.</p>'+actions(...simKinds.map((x,j)=>btn(x,'sim:new',j))),'wide')+
 simResults.map(s=>panel('Cenário '+s.id,simDisplay(s)+actions(btn('Remover cenário','sim:remove',s.id)))).join('')
}
function simForm(p){
 const fields=simFields[p.kind].map(k=>field(k,simLabels[k],'number',p[k]??(['rate','initial','monthly'].includes(k)?0:''),'required min="0" step="'+(k==='months'?1:k==='rate'?'0.0001':'0.01')+'" max="'+(k==='months'?(p.kind===2?48:600):k==='rate'?100:1e9)+'"')).join('')
 popup(simKinds[p.kind],field('simStart',p.kind===4?'Mês':'Primeiro mês','month',period(p.start))+fields+'<p role="alert" id="simError"></p>',f=>{
  try{const s=simStore({...f,start:ordinal(f.simStart),kind:p.kind});modal.close();draw();popup('Resultado da simulação',simDisplay(s))}
  catch(e){$('simError').textContent=e.message}
 },'Calcular')
}
function simulationAction(a,n){
 if(a==='sim:new')return simForm({kind:+n,start:i})
 if(a==='sim:cancel'){simulationReset();return toast('Simulação cancelada.')}
 const s=simResults.find(x=>x.id===+n)
 if(!s)return toast('Cenário expirado. Recalcule para continuar.')
 if(a==='sim:edit')return simForm(s.p)
 if(a==='sim:remove'){simResults=simResults.filter(x=>x!==s);return draw()}
 if(a==='sim:compare'){
  const others=simResults.filter(x=>x.p.kind===s.p.kind&&x!==s)
  return popup('Comparar cenários',others.length?[s,...others].map(x=>line('Cenário '+x.id+' · '+label(x.p.start),x.p.months+' meses · '+x.p.rate+'% a.m. · menor margem '+money(Math.min(...x.rows.map(y=>y.free))),money(x.value))+'<small>'+esc(simFields[x.p.kind].filter(k=>!['rate','months'].includes(k)).map(k=>simLabels[k]+' '+money(x.p[k])).join(' · '))+'</small>').join(''):'<p>Altere um parâmetro e recalcule para comparar os dois resultados.</p>',()=>simForm(s.p),'Criar variação')
 }
 if(a==='sim:convert'){
  const buy=s.p.kind===2
  const value=buy?s.cost:s.rows[0].payment
  if(!validMoney(value)||!value)return toast('Valor sem lançamento disponível.')
  return popup('Transformar em lançamento?',line(buy?'Compra parcelada':'Primeiro aporte',buy?s.p.months+' parcela(s)':'Somente um aporte · escolha transferência se mover entre suas contas.',money(value))+'<p>Revise a data, a conta e a categoria na próxima tela. O registro será criado somente ao salvar.</p>',()=>entry(null,'all',{desc:buy?'Compra parcelada':'Aporte planejado',date:period(s.p.start)+'-01',value:-value,parts:buy?s.p.months:1,cat:buy?'Outros':'Investimentos'}),'Continuar para revisão')
 }
}
function simulationChat(text){
 const q=normalize(text)
 if(simPending&&/^(cancelar|sair|parar)$/.test(q)){simulationReset();return 'Simulação cancelada.'}
 const num=x=>Number(x.replace(/\./g,'').replace(',','.'))
 const parse=s=>{const m=s.match(/(\d[\d.]*(?:,\d+)?)\s*(mil\b)?/);return m?num(m[1])*(m[2]?1000:1):null}
 if(!simPending){
  const kind=/sobr|fim do mes|final do mes/.test(q)?4:/preciso (economizar|guardar|poupar)|alcancar|atingir/.test(q)?1:/parcelad|financiar|se eu comprar/.test(q)?2:/render|rendimento|simular investimento/.test(q)?3:/acumul|se eu guardar|guardando|simular poupanca/.test(q)?0:-1
  if(kind<0||!/(quanto|simul|se eu|como fic|projet|quero (alcancar|atingir|financiar))/.test(q))return ''
  const p={kind,start:/proximo mes/.test(q)?current()+1:current()}
  const rest=q.replace(/(\d+)\s*(meses|mes|anos?|parcelas|x)\b/,(m,v,u)=>{p.months=+v*(u.startsWith('ano')?12:1);return ''}).replace(/(\d+(?:,\d+)?)\s*%/,(m,v)=>{p.rate=/ao ano|anual/.test(q)?100*Math.expm1(Math.log1p(num(v)/100)/12):num(v);return ''})
  const key=['monthly','target','price','initial'][kind]
  if(key&&parse(rest)!=null)p[key]=parse(rest)
  if(kind<2){p.initial=0;p.rate??=0}
  if(kind===3)p.monthly=0
  if(/sem juros/.test(q))p.rate=0
  simPending={p}
 }else{
  const {p,key}=simPending
  const v=parse(q)??(/sem juros|zero/.test(q)?0:null)
  if(v==null||/-\s*\d/.test(q))return 'Informe '+esc(simLabels[key])+' ou digite cancelar.'
  p[key]=key==='months'&&/ano/.test(q)?v*12:key==='rate'&&/anual|ao ano/.test(q)?100*Math.expm1(Math.log1p(v/100)/12):v
 }
 const {p}=simPending
 const key=simFields[p.kind].find(k=>p[k]==null)
 if(key){simPending.key=key;return esc(simLabels[key])+'?'+actions(btn('Cancelar simulação','sim:cancel'))}
 simulationReset()
 try{return simDisplay(simStore(p))}
 catch(e){return esc(e.message)+actions(btn('Revisar valores','sim:new',p.kind))}
}
