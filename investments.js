const INV_TYPES=['Ações / FIIs / ETFs / BDRs (B3)','Criptomoeda','Renda fixa (% do CDI)','Renda fixa prefixada','Tesouro Direto','Fundos de investimento','Outros investimentos']
const INV_TEST=['PETR4','VALE3','MGLU3','ITUB4']
const invDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&iso(new Date(d+'T12:00:00'))===d
const invNum=(n,max=1e12)=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=max
const invText=(x,max=120)=>typeof x==='string'&&x.trim().length>0&&x.length<=max
function validateInvestments(s){
 if(!Array.isArray(s.investments)||s.investments.length>1000||!Array.isArray(s.cdi)||s.cdi.length>30000)throw Error('Carteira de investimentos inválida.')
 const ids=new Set()
 for(const a of s.investments){
  if(!invText(a.id)||ids.has(a.id)||!invText(a.name)||!invText(a.bank)||!Number.isInteger(a.type)||!INV_TYPES[a.type]||!Array.isArray(a.lots)||!a.lots.length||a.lots.length>1000||!invNum(a.rate,1000)||!invNum(a.cash,1e9)||!validMoney(a.cash))throw Error('Investimento inválido.')
  ids.add(a.id)
  if(a.type<2&&!/^[A-Z0-9]{1,16}$/.test(a.symbol))throw Error('Código de ativo inválido.')
  if(a.maturity!==''&&!invDate(a.maturity))throw Error('Vencimento inválido.')
  for(const l of a.lots)if(!invDate(l.date)||l.date<'1990-01-01'||l.date>now()||!validMoney(l.cost)||l.cost<=0||!invNum(l.qty)||a.type<2&&l.qty<=0||a.maturity&&l.date>a.maturity)throw Error('Aporte inválido.')
  if(a.quote!=null&&(!invNum(a.quote.value)||!invDate(a.quote.date)||a.quote.date>now()||!['manual','brapi','Mercado Bitcoin','Coinbase (consulta)'].includes(a.quote.source)))throw Error('Cotação inválida.')
 }
 let prev=''
 for(const x of s.cdi){if(!invDate(x.date)||x.date<=prev||!invNum(x.rate,5))throw Error('Série CDI inválida.');prev=x.date}
 if(s.cdiStart&&!invDate(s.cdiStart))throw Error('Período CDI inválido.')
 if(s.invLast!=null&&!Number.isFinite(s.invLast))throw Error('Atualização inválida.')
}
function invFactor(s,start,end,p=100){
 if(end<start)return null
 if(end===start)return 1
 if(!s.cdiStart||s.cdiStart>start||!s.cdi.length)return null
 const relevant=s.cdi.filter(x=>x.date>=start&&x.date<end)
 if((Date.parse(end)-Date.parse(start))/86400000>7&&(!relevant.length||(Date.parse(relevant[0].date)-Date.parse(start))/86400000>7||(Date.parse(end)-Date.parse(relevant.at(-1).date))/86400000>7||relevant.some((x,j)=>j&&(Date.parse(x.date)-Date.parse(relevant[j-1].date))/86400000>7)))return null
 const last=s.cdi.at(-1).date
 // Do not assume unpublished daily rates; weekends/holidays may have no observation.
 if((Date.parse(end)-Date.parse(last))/86400000>4)return null
 return relevant.reduce((f,x)=>f*(1+x.rate/100*p/100),1)
}
function invValue(a,s,day=now()){
 const cost=total(a.lots,l=>l.cost),qty=a.lots.reduce((n,l)=>n+l.qty,0)
 let value=null,date=day,source='Sem valor atualizado'
 if(a.type<2&&a.quote){date=a.quote.date;value=qty*a.quote.value;source=a.quote.source}
 else if(a.type===2||a.type===3){
  date=a.maturity&&a.maturity<day?a.maturity:day
  if(a.type===2&&s.cdi.length){
   const through=iso(new Date(new Date(s.cdi.at(-1).date+'T12:00:00').getTime()+86400000))
   if(through<date)date=through
  }
  let sum=0,ok=true
  for(const l of a.lots){
   const factor=a.type===2?invFactor(s,l.date,date,a.rate):date>=l.date?Math.pow(1+a.rate/100,(Date.parse(date)-Date.parse(l.date))/86400000/365):null
   if(factor==null)ok=false;else sum+=l.cost*factor
  }
  if(ok){value=sum;source=a.type===2?'Estimativa bruta · CDI diário':'Estimativa bruta · dias corridos'}
  if(a.quote&&a.quote.date>=date){date=a.quote.date;value=a.quote.value;source='manual'}
 }else if(a.quote){date=a.quote.date;value=a.quote.value;source='manual'}
 // A quote before a contribution cannot value the whole position.
 if(a.lots.some(l=>l.date>date))value=null
 if(!Number.isFinite(value)||value>1e15)value=null
 const gain=value==null?null:cents(value+a.cash-cost)
 const parts=a.lots.map(l=>{const f=invFactor(s,l.date,date);return f==null?null:l.cost*f})
 const cdi=parts.some(x=>x==null)?null:cents(parts.reduce((n,x)=>n+x,0)-cost)
 return {cost,qty,value:value==null?null:cents(value),gain,date,source,cdi,percent:gain==null?null:gain/cost*100}
}
const invQuantity=n=>n.toLocaleString('pt-BR',{maximumSignificantDigits:15,useGrouping:false})
const invPercent=n=>n==null?'—':(n>0?'+':'')+n.toLocaleString('pt-BR',{maximumFractionDigits:2,minimumFractionDigits:2})+'%'
const invMoney=n=>n==null?'—':money(n)
const invTone=n=>n==null?'':n<0?'negative':n>0?'positive':''
const invDay=d=>d.split('-').reverse().join('/')
function invSummary(s){
 const items=s.investments.map(a=>({a,...invValue(a,s)})),known=items.filter(x=>x.value!=null)
 return {items,known,cost:total(items,x=>x.cost),value:known.length?total(known,x=>x.value):null,gain:known.length?total(known,x=>x.gain):null,covered:total(known,x=>x.cost)}
}
let invFilter='',invRefreshing=false,invNotice='',invAttempt=0,invBrapiToken=''
function investments(){
 const t=invSummary(state),partial=t.known.length!==t.items.length,show=t.items.filter(x=>!invFilter||normalize(x.a.name+' '+x.a.bank+' '+x.a.symbol+' '+INV_TYPES[x.a.type]).includes(normalize(invFilter)))
 const stat=(title,v,tone='')=>'<div><small>'+title+'</small><b class="'+tone+'">'+esc(v)+'</b></div>'
 const list=show.map(x=>'<article class="inv-item"><div class="inv-head"><div><b>'+esc(x.a.name)+'</b><small>'+esc(x.a.bank)+' · '+esc(INV_TYPES[x.a.type])+'</small></div><strong>'+invMoney(x.value)+'</strong></div><div class="inv-stats">'+stat('Aportado',money(x.cost))+stat('Resultado bruto',invMoney(x.gain),invTone(x.gain))+stat('Variação',invPercent(x.percent),invTone(x.gain))+'</div><small>'+esc(x.value==null?'Cotação ou saldo pendente':x.source+' · '+invDay(x.date)+(x.date<now()?' · última referência':''))+'</small>'+actions(btn('Detalhes','invest:details',x.a.id),btn('+ Aporte','invest:lot',x.a.id))+'</article>').join('')
 const dist=new Map();for(const x of t.known)dist.set(x.a.bank,(dist.get(x.a.bank)||0)+x.value)
 return panel('', '<small>Patrimônio investido '+(partial?'· parcial':'')+'</small><div class="big">'+(t.items.length?invMoney(t.value):money(0))+'</div><div class="grid inv-summary">'+stat('Total aportado',money(t.cost))+stat('Resultado bruto '+(partial?'· parcial':''),t.items.length?invMoney(t.gain):money(0),invTone(t.gain))+'</div>'+(partial?'<p>'+t.known.length+' de '+t.items.length+' posições avaliadas. Capital coberto: '+money(t.covered)+'.</p>':'')+actions(btn('+ Investimento','invest:add','', 'primary'),btn(invRefreshing?'Consultando…':'Atualizar cotações','invest:refresh'),btn('Fontes e automação','invest:config'))+'<small role="status">'+esc(invNotice|| (state.invLast?'Última tentativa: '+new Date(state.invLast).toLocaleString('pt-BR'):'Nenhuma consulta realizada.'))+'</small><small>Consultar cotações compartilha códigos e datas com as fontes externas. Consulte Fontes e automação para detalhes.</small>','hero')+
 panel('Meus investimentos',t.items.length?field('invSearch','Buscar por ativo ou instituição','search',invFilter,'')+'<div id="invList">'+(list||'<p>Nenhum resultado encontrado.</p>')+'</div>':'<div class="inv-empty"><p>Reúna seus investimentos de diferentes instituições, sem conectar suas contas.</p>'+btn('Cadastrar primeiro investimento','invest:add')+'</div>','wide')+
 (dist.size?panel('Distribuição por instituição',[...dist].sort((a,b)=>b[1]-a[1]).map(([bank,v])=>line(bank,t.value>0?(v/t.value*100).toFixed(1)+'% do valor avaliado':'',money(v))+'<progress aria-label="'+esc('Distribuição em '+bank)+'" max="'+(t.value||1)+'" value="'+v+'"></progress>').join('')):'')+
 panel('Como funciona','<p>O Clareza acompanha posições e aportes, mas não movimenta dinheiro. Retorno bruto inclui proventos informados; não desconta impostos e taxas. O CDI usa a série diária 12 do Banco Central.</p><p>Preços podem sofrer atraso. Renda fixa por taxa é estimada; Tesouro e fundos podem ser atualizados manualmente. Não registre a mesma posição também em Bens.</p>','wide')
}
function invForm(a){
 const x=a||{name:'',bank:'',type:0,symbol:'',rate:100,maturity:'',cash:0}
 popup(a?'Editar investimento':'Novo investimento',field('invName','Nome do investimento','text',x.name,'required maxlength="120"')+field('invBank','Banco ou corretora','text',x.bank,'required maxlength="120" placeholder="Ex.: Nubank, Genial, XP"')+select('invType','Tipo',INV_TYPES,x.type)+ '<div id="invTicker">'+field('invSymbol','Código do ativo','text',x.symbol,'maxlength="16" placeholder="Ex.: PETR4 ou BTC"')+'</div><div id="invRate">'+field('invRateValue','Taxa contratada','number',x.rate,'min="0" max="1000" step=".01"')+field('invMaturity','Vencimento (opcional)','date',x.maturity,'')+'</div>'+
 (a?'':field('invDate','Data do primeiro aporte','date',now(),'required max="'+now()+'"')+amount('invCost','Valor aportado (R$)','',.01)+'<div id="invQtyBox">'+field('invQty','Quantidade adquirida','number','','step="any" min="0" inputmode="decimal"')+'</div>')+amount('invCash','Proventos recebidos (R$)',x.cash)+ '<p id="invFormHint"></p>',f=>{
 const type=+f.invType,symbol=String(f.invSymbol||'').trim().toUpperCase(),rate=type===2||type===3?+f.invRateValue:0
 const o={...x,id:x.id||id(),name:f.invName.trim(),bank:f.invBank.trim(),type,symbol,rate,maturity:type===2||type===3?f.invMaturity:'',cash:+f.invCash,lots:a?a.lots:[{date:f.invDate,cost:+f.invCost,qty:type<2?+f.invQty:0}],quote:a&&a.type===type&&a.symbol===symbol?a.quote:null}
 try{validateInvestments({...state,investments:[o]})}catch(e){return alert(e.message)}
 change(a?'Investimento atualizado':'Investimento cadastrado',()=>{if(a)state.investments=state.investments.map(z=>z.id===a.id?o:z);else state.investments.push(o)})
 })
 if(a)$('invType').disabled=true
 function update(){const type=a?a.type:+$('invType').value;$('invTicker').hidden=type>=2;$('invSymbol').required=type<2;$('invRate').hidden=type!==2&&type!==3;$('invRateValue').required=type===2||type===3; if($('invQtyBox')){$('invQtyBox').hidden=type>=2;$('invQty').required=type<2} $('invFormHint').textContent=type===2?'Informe o percentual do CDI (ex.: 110 para 110% do CDI).':type===3?'Informe a taxa anual em %. Estimativa por dias corridos, não é marcação a mercado.':type<2?'Informe a quantidade efetivamente adquirida; a cotação pública não substitui seu preço de compra.':'Informe o saldo atualizado manualmente após cadastrar.'}
 // Disabled select is not serialized by FormData; keep type fixed on edits via hidden input.
 if(a){const h=document.createElement('input');h.type='hidden';h.name='invType';h.value=a.type;$('form').append(h)}
 $('invType').onchange=update;update()
}
function invDetails(a){
 const v=invValue(a,state)
 popup(esc(a.name),line('Instituição',INV_TYPES[a.type],a.bank)+line('Aportado','',money(v.cost))+line('Valor da posição',v.value==null?'Pendente':v.source+' · '+invDay(v.date),invMoney(v.value))+line('Resultado bruto','Inclui proventos informados',invMoney(v.gain))+line('CDI comparável','Mesmo capital e datas até a avaliação',invMoney(v.cdi))+line('Diferença frente ao CDI','Resultado menos rendimento do CDI',v.gain==null||v.cdi==null?'—':money(v.gain-v.cdi))+ (a.type<2?line('Quantidade total','Unidades',invQuantity(v.qty)): '')+'<h3>Aportes</h3>'+a.lots.map((l,j)=>line(invDay(l.date),a.type<2?invQuantity(l.qty)+' unidades':'',money(l.cost),btn('Editar','invest:lot',a.id+':'+j))).join('')+actions(btn('+ Aporte','invest:lot',a.id),btn('Editar cadastro','invest:edit',a.id),btn(a.type<2?'Informar cotação':'Informar saldo','invest:manual',a.id),btn('Excluir posição','invest:delete',a.id))+'<small>Para vendas ou resgates, ajuste a posição e os lotes remanescentes. Não há apuração fiscal ou histórico de vendas nesta versão.</small>')
}
function invLot(a,j){
 const old=a.lots[j]
 popup(old?'Editar aporte':'Novo aporte',field('invDate','Data do aporte','date',old?.date||now(),'required max="'+now()+'"')+amount('invCost','Valor aportado (R$)',old?.cost??'',.01)+(a.type<2?field('invQty','Quantidade adquirida','number',old?.qty??'','required step="any" min="0"'):'')+(old&&a.lots.length>1?btn('Excluir aporte','invest:removeLot',a.id+':'+j):''),f=>{
 const l={date:f.invDate,cost:+f.invCost,qty:a.type<2?+f.invQty:0},lots=[...a.lots];if(old)lots[j]=l;else lots.push(l)
 try{validateInvestments({...state,investments:[{...a,lots}]})}catch(e){return alert(e.message)}
 change('Aporte atualizado',()=>{const z=state.investments.find(z=>z.id===a.id);z.lots=lots;if(z.type>=2&&z.quote)z.quote=null})
 })
}
function invManual(a){
 popup(a.type<2?'Cotação manual':'Saldo manual',field('invPrice',a.type<2?'Preço por unidade (R$)':'Saldo total atual (R$)','number',a.quote?.value??'','required step="any" min="0"')+field('invDate','Data de referência','date',now(),'required max="'+now()+'"'),f=>{
 const q={value:+f.invPrice,date:f.invDate,source:'manual'}
 if(!invNum(q.value)||!invDate(q.date)||q.date>now()||a.lots.some(l=>l.date>q.date))return alert('Informe um valor e uma data posteriores ou iguais aos aportes.')
 change('Valor manual atualizado',()=>state.investments.find(z=>z.id===a.id).quote=q)
 })
}
function invConfig(){
 popup('Fontes e atualização','<p>Consultas gratuitas: Banco Central (CDI), Coinbase (criptomoedas em reais; referência na hora da consulta), Mercado Bitcoin (fonte alternativa) e brapi (PETR4, VALE3, MGLU3, ITUB4 em modo teste). Outros códigos B3: use sua própria chave de consulta do plano gratuito da brapi ou informe a cotação manualmente.</p><p>Códigos públicos dos ativos e intervalos de datas são enviados às fontes; eles podem revelar interesses financeiros. Os provedores também podem receber IP e metadados. Seus valores, aportes e instituições permanecem no navegador. A atualização automática é opcional.</p><label>Chave brapi gratuita (opcional, somente nesta sessão)<input name="invToken" type="password" autocomplete="off" maxlength="200" placeholder="'+(invBrapiToken?'Chave já definida nesta sessão':'Sem chave')+'"></label><small>Não é senha de banco. A chave não é salva nem incluída em cópias. Limites e termos da brapi se aplicam.</small><label><input name="invAuto" type="checkbox" '+(state.invAuto?'checked':'')+'> Atualizar aproximadamente a cada hora, enquanto o app estiver aberto e desbloqueado</label><small>Conexão, limites gratuitos e disponibilidade das fontes podem impedir consultas. Nunca substituímos valores por cotações fictícias. Dados: <a href="https://www.coinbase.com/" target="_blank" rel="noopener">Coinbase</a>, <a href="https://www.bcb.gov.br/" target="_blank" rel="noopener">BCB</a>, <a href="https://api.mercadobitcoin.net/" target="_blank" rel="noopener">Mercado Bitcoin</a> e <a href="https://brapi.dev/" target="_blank" rel="noopener">brapi</a>.</small>',f=>{if(f.invToken)invBrapiToken=f.invToken.trim();change('Automação configurada',()=>state.invAuto=!!f.invAuto)})
}
async function invFetch(url,headers={}){const r=await fetch(url,{headers,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
function invTimestamp(n){n=Number(n);if(n>1e17)n/=1e6;else if(n>1e14)n/=1e3;else if(n<1e11)n*=1000;const d=new Date(n);if(!Number.isFinite(d.getTime())||n>Date.now()+300000||n<946684800000)throw Error('Data de cotação inválida');return iso(d)}
function invCoinbaseQuote(payload,symbol,date=now()){
 const d=payload?.data
 if(!d||d.currency!=='BRL'||(d.base&&d.base!==symbol)||typeof d.amount!=='string'&&typeof d.amount!=='number')throw Error('Par de cotação incompatível')
 const value=Number(d.amount)
 if(!invNum(value)||value<=0||!invDate(date))throw Error('Preço inválido')
 return {value,date,source:'Coinbase (consulta)'}
}
async function invRefresh(auto=false){
 if(invRefreshing||busy||blocked||hidden||modal.open)return
 if(!state.investments.length){if(!auto)toast('Cadastre um investimento antes de consultar cotações.');return}
 if(!auto&&Date.now()-invAttempt<60000)return toast('Aguarde um minuto entre consultas.')
 const snapshot=state;invAttempt=Date.now();invRefreshing=true;invNotice='Consultando fontes públicas…';if(page===5)draw()
 const updates=new Map(),errors=[];let cdi=null,start=null
 const groups=new Map();for(const a of snapshot.investments.filter(x=>x.type<2)){const k=a.type+':'+a.symbol;groups.set(k,a)}
 const earliest=snapshot.investments.flatMap(a=>a.lots.map(l=>l.date)).sort()[0]
 const queryStart=earliest
 const jobs=[(async()=>{try{
  const rows=[];let from=queryStart
  while(from<=now()){
   const next=new Date(from+'T12:00:00');next.setFullYear(next.getFullYear()+5);const end=iso(next)<now()?iso(next):now()
   const url='https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados?formato=json&dataInicial='+invDay(from).replaceAll('-','/')+'&dataFinal='+invDay(end)
   const data=await invFetch(url);if(!Array.isArray(data))throw Error();for(const x of data){const d=String(x.data).split('/').reverse().join('-'),rate=Number(x.valor);if(!invDate(d)||!invNum(rate,5))throw Error();rows.push({date:d,rate})}
   if(end===now())break;from=iso(new Date(new Date(end+'T12:00:00').getTime()+86400000))
  }
  cdi=[...new Map(rows.map(x=>[x.date,x])).values()].sort((a,b)=>a.date.localeCompare(b.date));start=queryStart
 }catch{errors.push('CDI')}})()]
 jobs.push((async()=>{for(const [k,a] of groups){
  if(a.type===0&&!INV_TEST.includes(a.symbol)&&!invBrapiToken){errors.push(a.symbol+' (manual)');continue}
  if(a.type===1)continue
  try{const r=await invFetch('https://brapi.dev/api/quote/'+encodeURIComponent(a.symbol),invBrapiToken?{Authorization:'Bearer '+invBrapiToken}:{});const x=r.results?.find(x=>x.symbol===a.symbol);if(!x||!invNum(x.regularMarketPrice)||x.regularMarketPrice<=0||x.currency&&x.currency!=='BRL')throw Error();const date=iso(new Date(x.regularMarketTime));if(!invDate(date)||date>now())throw Error();updates.set(k,{value:x.regularMarketPrice,date,source:'brapi'})}catch{errors.push(a.symbol)}
  await new Promise(r=>setTimeout(r,3100))
 }})())
 const crypt=[...groups.values()].filter(a=>a.type===1)
 if(crypt.length)jobs.push((async()=>{
  const remaining=[]
  for(const a of crypt){
   try{
    const r=await invFetch('https://api.coinbase.com/v2/prices/'+encodeURIComponent(a.symbol+'-BRL')+'/spot')
    updates.set('1:'+a.symbol,invCoinbaseQuote(r,a.symbol))
   }catch{remaining.push(a)}
  }
  for(let j=0;j<remaining.length;j+=20){
   const slice=remaining.slice(j,j+20)
   try{
    const r=await invFetch('https://api.mercadobitcoin.net/api/v4/tickers?symbols='+encodeURIComponent(slice.map(a=>a.symbol+'-BRL').join(',')))
    for(const a of slice){try{const x=r.find(x=>x.pair===a.symbol+'-BRL');if(!x||!invNum(+x.last)||+x.last<=0)throw Error();updates.set('1:'+a.symbol,{value:+x.last,date:invTimestamp(x.date),source:'Mercado Bitcoin'})}catch{errors.push(a.symbol)}}
   }catch{errors.push(...slice.map(a=>a.symbol))}
   if(j+20<remaining.length)await new Promise(r=>setTimeout(r,1100))
  }
 })())
 await Promise.allSettled(jobs);invRefreshing=false
 if(state!==snapshot||modal.open||busy||hidden||blocked){invNotice='Consulta interrompida; seus dados foram preservados.';if(!modal.open&&page===5)draw();return}
 invNotice=updates.size+' cotação(ões) consultada(s). '+(cdi?'CDI consultado. ':'')+(errors.length?'Indisponíveis: '+errors.join(', ')+'. Valores anteriores preservados.':'')
 await change('Consulta de investimentos concluída',()=>{state.invLast=Date.now();if(cdi&&(!state.cdi.length||cdi.at(-1)?.date>=state.cdi.at(-1).date)){state.cdi=cdi;state.cdiStart=start}for(const a of state.investments){const q=updates.get(a.type+':'+a.symbol);if(q&&(!a.quote||q.date>=a.quote.date))a.quote=q}})
}
function investmentAction(a,n){
 const [key,j]=String(n||'').split(':'),x=state.investments.find(z=>z.id===key)
 if(a==='invest:add')return invForm()
 if(a==='invest:config')return invConfig()
 if(a==='invest:refresh')return invRefresh()
 if(!x)return
 if(a==='invest:details')return invDetails(x)
 if(a==='invest:edit')return invForm(x)
 if(a==='invest:lot')return invLot(x,j)
 if(a==='invest:manual')return invManual(x)
 if(a==='invest:delete'&&confirm('Excluir esta posição e seus aportes?'))return change('Investimento excluído',()=>{state.investments=state.investments.filter(z=>z.id!==key)})
 if(a==='invest:removeLot'&&x.lots.length>1&&confirm('Excluir este aporte?'))return change('Aporte excluído',()=>{const z=state.investments.find(z=>z.id===key);z.lots.splice(+j,1);if(z.type>=2)z.quote=null})
}
