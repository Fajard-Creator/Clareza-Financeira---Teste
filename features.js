function home(){
 const s=sums(i),b=budget(i),rows=active(i),cash=total(balances(),x=>x)
 const pending=rows.filter(r=>!r.done&&r.value<0&&r.to==null).sort((a,b)=>a.due.localeCompare(b.due))
 const due=-total(pending,r=>portion(r)),days=new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate()-new Date().getDate()+1
 const prior=agendaOverdue()+total(state.rows.filter(r=>r.to==null&&r.value<0),r=>{
 let v=0
 for(let k=ordinal(r.date);k<Math.min(current(),r.end??Infinity,r.recurring?Infinity:ordinal(r.date)+r.parts);k++)if(!r.paid[k]&&!r.skip.includes(k))v-=portion(r,r.recurring?0:k-ordinal(r.date))
 return v
 })
 const daily=Math.floor(Math.max(0,cash-prior-due-b.reserve)*100/days)/100
 const empty=!state.schedules.length&&!state.rows.length&&!state.accounts.some(a=>a.value)
 const heroCurrent=i===current()
 const heroValue=heroCurrent?cash:s.free
 const intro=heroCurrent?'Saldo confirmado hoje':'Margem prevista · '+label(i)
 const head=panel('','<div class="heroTop"><div><small>'+intro+'</small><div class="big">'+money(heroValue)+'</div></div>'+(heroCurrent?'<div class="daily"><small>Por dia até o fim do mês</small><strong>'+money(daily)+'</strong></div>':btn('Voltar a hoje','period',current()))+'</div>'+
 '<div class="heroStats">'+grid(metric(heroCurrent?'Margem do mês':'Receitas do mês',heroCurrent?s.free:s.inc),metric('A pagar no mês',due))+'</div>'+
 (heroCurrent&&prior?'<p>Em atraso antes deste mês · '+money(prior)+'</p>':'')+
 '<details><summary>Como calculamos?</summary><p>A margem considera todas as receitas e despesas previstas ou confirmadas, menos a reserva do mês. Transferências entre contas não alteram o total.</p>'+(heroCurrent?'<p>O saldo inclui os saldos iniciais e os valores confirmados. Para a referência diária, descontamos '+money(prior)+' em atrasos, '+money(due)+' em contas do mês e '+money(b.reserve)+' de reserva. Dividimos o restante por '+days+' dias. Confira os lançamentos antes de decidir.</p>':'')+'</details>','hero')
 const shortcuts='<div class="shortcuts wide">'+btn(icon('M12 3V16M6 10L12 16L18 10M4 17V21H20V17')+'Importar','import')+btn(icon('M9 5A3 3 0 0 1 15 5V11A3 3 0 0 1 9 11ZM5 11A7 7 0 0 0 19 11M12 18V22')+'Por voz','voice')+btn(icon('M3 3H21V21H3ZM3 9H21M9 9V21M15 9V21M3 15H21')+'Simular','sim')+btn(icon('M3 4H21V17H10L4 21V17H3ZM8 10H16')+'Perguntar','ask')+'</div>'
 const start=empty?panel('Por onde começar?', '<p>Informe o saldo que já tinha antes do primeiro lançamento. Depois, registre uma receita ou uma despesa.</p>'+actions(btn('Definir saldo inicial','account',0,'primary'),btn('Adicionar receita','income')),'wide welcome'):''
 const cats=new Map()
 for(const r of rows)if(r.value<0&&r.to==null)cats.set(r.cat,(cats.get(r.cat)||0)-portion(r))
 const data=Array.from({length:range},(_,j)=>sums(i+j-range+1)),max=Math.max(1,...data.map(x=>Math.max(x.inc,x.out)))
 const late=pending.filter(r=>r.due<now()),soon=pending.filter(r=>r.due>=now()&&r.due<=iso(new Date(Date.now()+3*86400000)))
 const cards={
 'Resumo':grid(metric('Receitas previstas e recebidas',s.inc),metric('Despesas previstas e pagas',s.out),metric('Reserva',b.reserve),metric('Receitas pendentes',total(rows.filter(x=>x.value>0&&!x.done),r=>portion(r))))+(b.limit?'<p>Teto de gastos · '+money(b.limit)+'</p><progress max="'+b.limit+'" value="'+s.out+'"></progress>':'')+actions(btn('Definir orçamento','budget')),
 'Em foco':(late.length?'<p class="negative">Em atraso neste período · '+late.length+' · '+money(-total(late,r=>portion(r)))+'</p>':'')+(soon.length?'<p>Hoje e nos próximos 3 dias · '+soon.length+' · '+money(-total(soon,r=>portion(r)))+'</p>':'')+(s.free<0?'<p>Faltam '+money(-s.free)+' na projeção mensal.</p>':'')+(b.limit&&s.out>b.limit?'<p>Teto excedido em '+money(s.out-b.limit)+'</p>':'')+'<p>'+esc(insight('resumo'))+'</p>'+((late.length||soon.length)?btn('Ver vencimentos','calendar'):''),
 'Agenda':movements(pending.slice(0,4))+actions(btn('Calendário completo','calendar')),
 'Categorias':[...cats].sort((a,b)=>b[1]-a[1]).map(([c,n])=>line(c,'',money(n))+'<progress max="'+s.out+'" value="'+n+'"></progress>').join('')||'<p>Suas despesas aparecerão aqui.</p>',
 'Fluxo mensal':'<small>Receitas em verde · Despesas em coral</small><div class="chart">'+data.map((x,j)=>btn('<span class="sr">Receitas '+money(x.inc)+', despesas '+money(x.out)+'</span><span class="bars"><i style="height:'+x.inc/max*100+'%"></i><i style="height:'+x.out/max*100+'%"></i></span>'+label(i+j-range+1).split('.')[0],'period',i+j-range+1)).join('')+'</div>'+actions(btn(range===6?'Ver trimestre':'Ver semestre','range')),
 'Recentes':movements(rows.sort((a,b)=>b.due.localeCompare(a.due)).slice(0,3))+actions(btn('Abrir extrato','page',1))}
 return head+shortcuts+start+state.order.filter(t=>!empty||['Resumo','Fluxo mensal'].includes(t)).map(t=>panel(esc(t),cards[t])).join('')+panel('Ajude a melhorar o Clareza','<p>Está testando? Conte o que funcionou e o que precisa melhorar.</p>'+actions(btn('Enviar avaliação','feedback')),'wide')
}
function insight(q){
 q=normalize(q)
 const list=active(i).filter(x=>x.value<0&&x.to==null),prev=active(i-1).filter(x=>x.value<0&&x.to==null)
 const numeric=q.match(/(?:r\$\s*)?(\d[\d.]*,?\d*)\s*(mil)?/i)
 const amountAsked=numeric?Number(numeric[1].replaceAll('.','').replace(',','.'))*(numeric[2]?1000:1):0
 if(amountAsked&&/compr|posso|cabe/.test(q)){
 const data=sums(i)
 return data.inc?'Margem após a compra à vista: '+money(data.free-amountAsked)+'. Saldo confirmado hoje: '+money(total(balances(),x=>x))+'. Confira os vencimentos no simulador.':'Informe as receitas antes de avaliar a compra.'
 }
 if(amountAsked&&/juntar|poupar/.test(q))return budget(i).reserve?'Com a reserva atual e partindo de zero: '+Math.ceil(amountAsked/budget(i).reserve)+' meses, sem rendimentos.':'Defina uma reserva mensal para estimar o prazo.'
 if(/aument|mais|variacao/.test(q)&&prev.length){
 const delta=new Map()
 for(const [sign,set] of [[1,prev],[-1,list]])for(const r of set)delta.set(r.cat,(delta.get(r.cat)||0)+sign*portion(r))
 return [...delta].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([c,x])=>c+': '+(x>0?'+':'')+money(x)).join(' · ')+' em relação ao mês anterior.'
 }
 const cat=list.find(r=>normalize(r.cat).length>2&&q.includes(normalize(r.cat)))?.cat
 if(cat)return cat+' · '+money(-total(list.filter(r=>r.cat===cat),r=>portion(r)))
 if(/parcela|termin/.test(q))return 'Última parcela prevista: '+(list.some(x=>x.parts>1)?label(Math.max(...list.filter(x=>x.parts>1).map(x=>Math.min(ordinal(x.date)+x.parts-1,(x.end??Infinity)-1)))):'nenhuma série ativa.')
 if(/meta|juntar/.test(q))return state.goals.map(g=>g.name+': '+(g.monthly?Math.ceil(Math.max(0,g.value-g.saved)/g.monthly)+' meses':'defina um aporte')).join(' · ')||'Cadastre uma meta em Planejar.'
 const fixed=list.filter(r=>r.recurring||prev.some(x=>normalize(x.desc)===normalize(r.desc)&&x.parts===1))
 if(/assin|recorr/.test(q))return fixed.map(r=>r.desc+' '+money(-portion(r))).join(' · ')||'Sem repetições detectadas.'
 if(!list.length)return 'Sem despesas registradas no período.'
 const delta=cents(sums(i).out-sums(i-1).out)
 const top=list.sort((a,b)=>portion(a)-portion(b))[0]
 return 'Maior despesa: '+top.desc+' ('+money(-portion(top))+'). '+(prev.length?'Variação sobre o mês anterior: '+money(delta)+'. ':'')+(fixed.length?'Possíveis recorrências: '+fixed.length+'.':'')
}
function plan(){
 return panel('Planejamento',actions(btn('Simular compra','sim'),btn('Orçamento mensal','budget'),btn('Assistente','ask'))+Array.from({length:6},(_,j)=>line(label(i+j),'Margem prevista',money(sums(i+j).free))).join(''))+
 panel('Metas',state.goals.map((g,j)=>line(g.name,'Meta de '+money(g.value)+' · aporte de '+money(g.monthly),money(g.saved),btn('Atualizar','goal',j))+'<progress max="'+g.value+'" value="'+g.saved+'"></progress>').join('')+actions(btn('+ Meta','goal'))+'<small>Inclua os aportes na reserva mensal. Atualize o saldo das metas manualmente.</small>')+inventory('debts','Dívidas')+inventory('assets','Bens e posições manuais')+panel('Investimentos', '<p>Acompanhe aportes e rentabilidade na nova carteira.</p>'+btn('Abrir investimentos','page',5))
}
function inventory(k,t){return panel(t,state[k].map((a,j)=>line(a.name,a.note,money(a.value),btn('Editar','inventory',k+':'+j))).join('')+actions(btn('Adicionar','inventory',k+':')))}
function used(j){return cardExposure(j,current())}
function wallet(){
 const b=balances()
 return panel('Contas',state.accounts.map((a,j)=>line(a.name,'Saldo inicial '+money(a.value),money(b[j]),btn('Conferir saldo','reconcile',j)+btn('Editar','account',j))).join('')+actions(btn('+ Conta','account'),btn('Transferir','transfer')))+panel('Cartões',state.cards.map((a,j)=>line(a.name,'Fecha dia '+a.close+' · vence dia '+a.due+' · limite livre hoje '+money(a.value-used(j)),money(-total(active(i).filter(r=>r.card===j&&!r.done),r=>portion(r))),btn('Fatura','invoice',j))).join('')+actions(btn('+ Cartão','card'))+'<small>Compras no fechamento entram na fatura atual. O limite considera parcelas abertas e recorrências em aberto até hoje.</small>')+
 panel('Patrimônio estimado',grid(metric('Contas e bens',total(b,x=>x)+total(state.assets,x=>x.value)),metric('Dívidas cadastradas',total(state.debts,x=>x.value)))+'<p>Inventário manual. Registre as faturas entre as dívidas se desejar incluí-las.</p>')+
 panel('Orçamento em família','<p>Perfis neste aparelho. Sem sincronização entre dispositivos.</p>'+state.people.map(a=>line(a.name,'Despesas no mês',money(-total(active(i).filter(r=>r.person===a.name&&r.value<0&&r.to==null),r=>portion(r))))).join('')+actions(btn('+ Pessoa','person')))
}
function simulator(){
 popup('Posso comprar?',amount('price','Preço (R$)','',.01)+grid(field('parts','Parcelas','number',1,'min="1" max="48" required'),amount('rate','Juros mensais (%)',0))+amount('discount','Desconto à vista (%)',0)+select('card','Cartão',['Sem cartão',...names('cards')])+field('first','Primeiro vencimento sem cartão ou compra no cartão','date',i===current()?now():period(i)+'-01')+'<div id="results" aria-live="polite"></div>',f=>{
 const n=+f.parts,c=state.cards[f.card-1],start=ordinal(c?invoice(f.first,c):f.first),cost=finance(+f.price,n,+f.rate),cash=cents(f.price*(1-f.discount/100))
 if(+f.discount>100||!validMoney(cost)||cost*100<n-.001)return alert('Revise os valores.')
 let risk='',missing=false,output='',gap=0
 for(let j=0;j<Math.max(n,4);j++){
 const k=start+j,s=sums(k),p=j<n?portion({value:cost,parts:n},j):0
 if(p&&!s.inc)missing=true
 if(p){const target=total(state.goals,g=>g.monthly),room=s.free+budget(k).reserve;gap+=Math.min(target,Math.max(0,room))-Math.min(target,Math.max(0,room-p))}
 if(p&&s.free<p&&!risk)risk='Margem negativa em '+label(k)+'.'
 output+=line(label(k),money(s.free)+' − '+money(p),money(s.free-p))
 }
 $('results').innerHTML=line('À vista','Desconto aplicado',money(cash))+line('Parcelado','Custo adicional de '+money(cost-cash),money(cost))+'<p>'+(missing?'Faltam receitas para avaliar todos os meses. ':risk||'Parcelas dentro da margem mensal registrada. ')+(c&&cost>c.value-used(f.card-1)?'Limite insuficiente. ':'')+'Se a reserva cobrir primeiro as metas, a compra pode comprometer até '+money(gap)+' em aportes. Confira o saldo e os vencimentos.</p>'+output
 $('results').scrollIntoView()
 },'Calcular impacto')
}
function settings(){
 return panel('Modo convidado · Beta','<p>Você pode testar sem criar conta. Seus dados ficam neste navegador. A avaliação é opcional e enviada por formulário externo, sem transmitir seus lançamentos.</p>'+actions(btn('Enviar avaliação','feedback')))+panel('Preferências','<p>Abrir em '+(startPage()===6?'Chat':'Início')+'</p>'+actions(btn('Abrir no chat','startPage',6),btn('Abrir no início','startPage',0))+actions(btn('Rever tutorial','tour'),btn('Claro','light'),btn('Escuro','dark'),btn('Sistema','auto'))+'<p>Ordem da tela inicial</p>'+state.order.map((t,j)=>line(t,'','',j?btn('Subir','up',j):'')).join('')+actions(btn('Instalar aplicativo','install')))+
 panel('Privacidade e cópias','<p>'+(secret?'Proteção ativa. Bloqueio após 5 minutos de inatividade.':'Dados sem senha neste navegador.')+'</p><small>Limpar este navegador pode apagar tudo. Guarde uma cópia protegida fora do aparelho.</small>'+actions(secret?btn('Bloquear agora','lock'):btn('Proteger com senha','protect'),btn('Baixar cópia','backup'),btn('Restaurar arquivo','restore'),btn('Central de privacidade','legal:center'))+'<p>Último download solicitado: '+esc(lastBackup()||'nenhum')+'</p>'+actions(btn(state.auto?'Desativar cópia local':'Ativar cópia local','autoCopy'),btn('Recuperar anterior','recover'))+'<small>A cópia local mantém uma versão anterior no mesmo navegador.</small>')+
 panel('Fechamento e histórico','<p>'+(state.closed!=null?'Fechado até '+label(state.closed):'Todos os meses abertos')+'</p>'+actions(btn('Fechar até este mês','finish'),state.closed!=null?btn('Reabrir períodos','reopen'):'',undo?btn('Desfazer última ação','undo'):'')+state.history.slice(0,12).map(x=>line(x.msg,x.time)).join(''))+
 panel('Novidades · '+$('ver').textContent,'<p>Lançamento simplificado com seleção direta da operação e do pagamento. Confira o vencimento e a primeira parcela antes de salvar. O saldo usa apenas movimentações confirmadas.</p><p>Deslize uma movimentação para abrir as ações. O extrato CSV contém as ocorrências do mês. Para preservar tudo, use a cópia protegida.</p>')
}
function capture(voice){
 popup(voice?'Registrar por voz':'Ler comprovante','<p>Revise os dados antes de salvar. Você também pode colar o texto do banco.</p>'+(voice?'<small>O serviço de reconhecimento do navegador pode processar o áudio externamente. Você pode digitar sem usar o microfone.</small><label><input id="voiceConsent" type="checkbox"> Autorizo o processamento de voz para esta captura.</label>'+actions(btn('Iniciar microfone','listen')):field('photo','Imagem para leitura local','file','','accept="image/*"'))+'<label>Texto<textarea required id="phrase" name="phrase" placeholder="Gastei 85 reais no mercado ontem"></textarea></label><p id="feedback" role="status"></p>',f=>{
 const s=f.phrase,match=s.match(/(?:r\$|valor|total)\s*:?\s*([\d.,]+)/i)||s.match(/([\d.,]+)\s*(?:reais|real)\b/i)||s.match(/(\d+[,.]\d\d)/)
 const value=Number((match?.[1]||'').replace(/\.(?=\d{3}\b)/g,'').replace(',','.'))
 const dt=s.match(/(\d\d)\/(\d\d)\/(\d{4})/)
 const date=dt?dt[3]+'-'+dt[2]+'-'+dt[1]:/ontem/i.test(s)?iso(new Date(Date.now()-86400000)):now()
 const inc=/recebi|recebido/i.test(s)
 entry(null,'all',{date,desc:s.replace(match?.[0]||'','').replace(/^(gastei|paguei|recebi)\s*(no|na|com)?\s*/i,'').trim().slice(0,90),value:value?(inc?value:-value):undefined,cat:inc?'Renda':guess(s),card:/cr[eé]dito/i.test(s)&&state.cards.length===1?0:undefined})
 },'Revisar lançamento')
 if(!voice)$('photo').onchange=async e=>{
 try{
 if(!window.TextDetector)throw Error()
 const file=e.target.files[0];if(file.size>8000000)throw Error()
 const image=await createImageBitmap(file),lines=await new TextDetector().detect(image);image.close()
 if(!lines.length)throw Error()
 $('phrase').value=lines.map(x=>x.rawValue).join(' ')
 }catch{if($('feedback'))$('feedback').textContent='Leitura de imagem indisponível. Copie o texto da foto e cole acima.'}
 }
}
function listen(){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition
 const feedback=$('feedback'),target=$('phrase')
 if(!$('voiceConsent')?.checked){feedback.textContent='Autorize o uso da voz ou digite o texto.';return}
 try{const rec=new SR();rec.lang='pt-BR';rec.onresult=e=>{target.value=e.results[0][0].transcript;feedback.textContent='Confira a transcrição.'};rec.onerror=()=>feedback.textContent='Não foi possível ouvir. Confira o microfone ou digite o texto.';rec.start();feedback.textContent='Ouvindo…';modal.addEventListener('close',()=>rec.abort(),{once:true})}catch{feedback.textContent='Use o ditado do teclado neste navegador.'}
}
function importFile(){
 pending=[]
 popup('Importar extrato','<p>OFX em reais ou CSV UTF-8. Cabeçalho do CSV</p><code>data;descricao;valor;categoria</code><p>Use AAAA-MM-DD e despesas negativas. Aceita ainda as colunas parcelas e recorrente.</p>'+select('account','Conta',names('accounts'))+select('status','Após importar',['Manter pendentes','Confirmar os avulsos até hoje'])+field('file','Arquivo de até 5 MB','file','','accept=".csv,.ofx" required')+'<div id="preview"></div>',f=>{
 const rows=pending.filter((_,j)=>$('imp'+j).checked)
 if(!rows.length)return alert('Selecione registros.')
 if(rows.some(r=>r.duplicate)&&!confirm('Você marcou registros com alertas. Importar mesmo assim?'))return
 change('Importação de '+rows.length+' registros',()=>{for(const r of rows){r.account=+f.account;r.skip=[];r.paid={};if(+f.status&&r.date<=now()&&!r.recurring&&r.parts===1)r.paid[ordinal(r.date)]=r.date;delete r.reason;delete r.duplicate;state.rows.push(r)}i=ordinal(rows[0].date);page=1;kind=0;query='';count=50})
 },'Importar selecionados')
 $('file').onchange=async e=>{
 pending=[];const file=e.target.files[0],preview=$('preview');$('account').onchange=null;preview.textContent='Lendo arquivo…'
 try{
 if(!file||file.size>5000000)throw Error('Selecione um arquivo de até 5 MB.')
 const s=await file.text()
 if(!e.target.isConnected||file!==e.target.files[0])return
 const {found}=/<OFX[> ]/i.test(s)?parseOFX(s):parseCSV(s)
 function review(){
 pending=reviewImport(found,+$('account').value)
 preview.innerHTML='<p>'+pending.length+' registros. '+pending.filter(r=>r.duplicate).length+' para revisar, desmarcados por precaução. Trocar de conta refaz a seleção.</p><p id="chosen" aria-live="polite"></p>'+pending.map((r,j)=>'<label><input type="checkbox" id="imp'+j+'" '+(r.duplicate?'':'checked')+'>'+esc(r.date+' · '+r.desc+' · '+r.cat+' · '+money(r.value))+(r.reason?'<strong class="negative"> · '+esc(r.reason)+'</strong>':'')+'</label>').join('')
 const update=()=>{const rows=pending.filter((_,j)=>$('imp'+j).checked);$('chosen').textContent=rows.length+' selecionados · valor líquido dos registros '+money(total(rows,r=>r.value))}
 preview.onchange=update;update()
 }
 $('account').onchange=review;review()
 }catch(err){preview.textContent=err.message}
 }
}
function saveFile(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function backup(mode){
 const restore=mode==='restore',protecting=mode==='protect'
 popup(protecting?'Proteger dados':restore?'Recuperar arquivo':'Cópia protegida','<p>Use 12 caracteres ou mais. Não há recuperação da senha.</p>'+(protecting?'<p>Ao proteger, a cópia antiga sem senha será removida deste navegador. Baixe um backup antes de continuar.</p>':'')+field('pass','Senha','password','','minlength="12" required')+(restore?field('file','Arquivo .clareza','file'):field('repeatPass','Repita a senha','password')),async f=>{
 try{
 if(restore){
 if(f.file.size>30000000)throw Error()
 const next=await unpack(new Uint8Array(await f.file.arrayBuffer()),f.pass)
 if(confirm('Substituir tudo por '+next.rows.length+' lançamentos desta cópia?'))change('Cópia restaurada',()=>state=next,secret,true)
 }else{
 if(f.pass!==f.repeatPass)return alert('Senhas diferentes.')
 if(protecting)return change('Proteção ativada',()=>{},f.pass)
 saveFile(await pack(state,f.pass),'clareza-'+now()+'.clareza')
 localStorage.setItem(db+'_last',new Date().toLocaleString('pt-BR'));modal.close();draw()
 }
 }catch{alert('Confira a senha, o arquivo e o espaço disponível.')}
 },'Continuar')
}
let installer
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e})
async function handle(a,n){
 if(a.startsWith('chat:'))return chatAction(a,n)
 if(a.startsWith('sim:'))return simulationAction(a,n)
 if(a.startsWith('agenda:'))return agendaAction(a,n)
 if(a==='details'&&String(n).startsWith('scheduled:'))return agendaAction('agenda:detail',n)
 if(a==='startPage'){localStorage.setItem('clarezaStart',n);draw();return toast('Tela inicial atualizada.')}
 if(a==='page'&&+n===9)return popup('Mais',actions(...[1,3,5,2,4].map(j=>btn(titles[j],'page',j))))
 if(a==='page'&&modal.open)modal.close()
 if(a.startsWith('legal:'))return legalAction(a)
 if(a.startsWith('invest:'))return investmentAction(a,n)
 const j=+n,orig=state.rows.find(r=>r.id===n)
 if(a.startsWith('edit'))return entry(orig,a.slice(4))
 if(a.startsWith('delete')){if(confirm('Excluir conforme o período escolhido?'))change('Exclusão registrada',()=>removePart(state.rows.find(r=>r.id===n),i,a.slice(6)));return}
 switch(a){
 case 'close':modal.close();break
 case 'tour':tutorial();break
 case 'feedback':legalAction('legal:support');break
 case 'page':go(j);break
 case 'reveal':hidden=false;draw();break
 case 'range':range=range===6?3:6;draw();break
 case 'period':i=j;draw();break
 case 'clearFilters':kind=0;query='';count=50;draw();break
 case 'more':count+=50;$('list').innerHTML=listing();break
 case 'details':details(n);break
 case 'paid':change('Confirmação atualizada',()=>{let r=state.rows.find(x=>x.id===n);if(r.paid[i])delete r.paid[i];else r.paid[i]=now()});break
 case 'income':entry(null,'all',{income:true,cat:'Renda'});break
 case 'transfer':if(state.accounts.length<2)return toast('Adicione uma segunda conta.');entry(null,'all',{to:1});break
 case 'ask':popup('Assistente local','<p>Consultas por categoria, variação de gastos, parcelas, metas e assinaturas. Para compras, use o simulador.</p>'+field('question','Sua pergunta')+'<p aria-live="polite" id="response"></p>'+btn('Simular compra','sim'),f=>$('response').textContent=insight(f.question),'Consultar');break
 case 'calendar':popup('Agenda · '+label(i),movements(active(i).sort((a,b)=>a.due.localeCompare(b.due))));break
 case 'sim':simulator();break
 case 'budget':popup('Orçamento · '+label(i),amount('reserve','Reserva mensal',budget(i).reserve)+amount('limit','Teto de despesas (0 desativa)',budget(i).limit)+select('scope','Aplicar',['Apenas este mês','A partir deste mês até o próximo ajuste']),f=>change('Orçamento atualizado',()=>{if(!+f.scope&&!state.budgets[i+1])state.budgets[i+1]=budget(i+1);state.budgets[i]={reserve:+f.reserve,limit:+f.limit}}));break
 case 'goal':case 'account':case 'person':case 'card':case 'inventory':{
 const [k,index]=a==='inventory'?n.split(':'):[a==='person'?'people':a+'s',n],list=state[k],x=list[index]||{}
 const day=(key,t)=>field(key,t,'number',x[key],'min="1" max="31" required')
 popup(({goal:'Meta',account:'Conta',person:'Pessoa',card:'Cartão',inventory:'Posição manual'})[a],field('name','Nome','text',x.name)+(a==='person'?'':amount('value',a==='account'?'Saldo inicial':a==='card'?'Limite':'Valor',x.value??'',a==='account'?-1e9:a==='goal'?.01:0))+(a==='card'?grid(day('close','Fechamento'),day('due','Vencimento')):a==='goal'?amount('saved','Já economizado',x.saved||0)+amount('monthly','Aporte mensal',x.monthly||0):a==='inventory'?field('note','Observações','text',x.note,''):''),
 f=>{if(!f.name.trim())return;for(const key of ['value','saved','monthly','close','due'])if(key in f)f[key]=+f[key];change('Cadastro atualizado',()=>state[k][index===''?list.length:+index]=f)})
 break}
 case 'reconcile':{
 const balance=balances()[j],rows=active(i).filter(r=>r.account===j||r.to===j)
 popup('Conferir · '+esc(names('accounts')[j]),line('Saldo confirmado hoje','Inclui todos os meses',money(balance))+amount('statement','Saldo observado no banco','',-1e9)+'<p id="diff" aria-live="polite"></p><p>Esta comparação não altera o saldo. Confira as pendências e transferências de '+label(i)+'.</p>'+movements(rows))
 $('statement').oninput=e=>{$('diff').textContent=e.target.value?'Banco menos Clareza: '+money(cents(+e.target.value-balance)):''}
 break}
 case 'invoice':{
 const rows=active(i).filter(r=>r.card===j),open=rows.filter(r=>!r.done)
 popup('Fatura · '+esc(names('cards')[j]),line('Total',label(i),money(-total(rows,r=>portion(r))))+line('Em aberto',open.length+' pendentes',money(-total(open,r=>portion(r))))+(open.length?btn('Confirmar pagamentos pendentes','paycard',n):'')+field('billsearch','Buscar na fatura por descrição ou valor','search','','')+'<div id="billlist">'+movements(rows)+'</div>')
 $('billsearch').oninput=e=>$('billlist').innerHTML=movements(rows.filter(r=>matches(r,e.target.value)))
 break}
 case 'paycard':if(confirm('Registrar os pagamentos nas contas indicadas? Não registre a fatura como outra despesa. Nenhum dinheiro será enviado.'))change('Fatura confirmada',()=>{const ids=new Set(active(i).filter(r=>r.card===j&&!r.done).map(x=>x.id));state.rows.forEach(r=>{if(ids.has(r.id))r.paid[i]=now()})});break
 case 'light':case 'dark':case 'auto':theme={light:'0',dark:'1',auto:'auto'}[a];paint();break
 case 'up':change('Ordem atualizada',()=>state.order.splice(j-1,0,...state.order.splice(j,1)));break
 case 'finish':if(confirm('Bloquear alterações até '+label(i)+'?'))change('Período fechado',()=>state.closed=Math.max(state.closed||0,i));break
 case 'reopen':if(confirm('Permitir alterações no histórico?'))change('Histórico reaberto',()=>delete state.closed);break
 case 'undo':change('Ação desfeita',()=>state=structuredClone(undo),secret,true);break
 case 'lock':lock();break
 case 'backup':case 'restore':case 'protect':backup(a);break
 case 'autoCopy':change('Cópia local configurada',()=>state.auto=!state.auto);break
 case 'recover':{
 const raw=await vault('copy')
 if(!raw)return toast('Nenhuma cópia local.')
 if(confirm('Voltar à última cópia local?'))read(raw,secret).then(x=>change('Cópia recuperada',()=>state=x,secret,true)).catch(()=>alert('Falha ao ler a cópia.'));break}
 case 'voice':case 'receipt':capture(a==='voice');break
 case 'listen':listen();break
 case 'import':importFile();break
 case 'csv':{
 const clean=s=>s.replace(/[;\r\n]/g,' ').replace(/^(?=\s*[=+@-])/,"'")
 const csv=['data;descricao;valor;categoria',...active(i).filter(r=>r.to==null).map(r=>[r.due,clean(r.desc),portion(r).toFixed(2),clean(r.cat)].join(';'))].join('\n')
 saveFile(new Blob(['\uFEFF',csv],{type:'text/csv'}),'extrato-'+period(i)+'.csv');break}
 case 'install':if(installer){installer.prompt();installer=null}else popup('Instalar','<p>No Safari do iPhone, toque em Compartilhar e depois em Adicionar à Tela de Início. Em outros navegadores, procure Instalar no menu.</p>');break
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!busy)handle(b.dataset.act,b.dataset.n)})
let swipe
document.addEventListener('touchstart',e=>{swipe=e.touches[0]},{passive:true})
document.addEventListener('touchend',e=>{const t=e.changedTouches[0],b=e.target.closest('.row')?.querySelector('[data-act="details"]');if(b&&swipe&&Math.abs(t.clientY-swipe.clientY)<30&&Math.abs(t.clientX-swipe.clientX)>75)b.click()},{passive:true})
$('ver').textContent='2.0.0 beta'
function tutorial(){
 if(modal.open||hidden||blocked||$('tour'))return
 const steps=[
 [0,'#add','Receitas e despesas','Use + Lançamento para registrar o que entrou ou saiu.'],
 [0,'.big','Seu saldo','Aqui entram só os valores confirmados de todas as contas.'],
 [0,'.chart','Fluxo mensal','Compare receitas e despesas no gráfico. Para ver cada lançamento, abra o Extrato.'],
 [2,'[data-act="goal"]','Metas','Em Planejar, toque em + Meta e defina quanto quer guardar.'],
 [5,'[data-act="invest:add"]','Investimentos','Cadastre posições de diferentes bancos e acompanhe seus aportes.'],
 [0,'#theme','Claro ou escuro','Toque na lua ou no sol para trocar o tema.']
 ]
 let n=0,target
 const origin=page,y=scrollY,d=document.createElement('dialog')
 d.id='tour'
 d.setAttribute('aria-labelledby','tourTitle')
 d.innerHTML=`<style>
 #tour[open]{position:fixed;inset:0;margin:0;padding:0;border:none;width:100%;max-width:none;height:100dvh;max-height:none;overflow:hidden;background:transparent;animation:none}
 #tour::backdrop{background:transparent;backdrop-filter:none}
 #spot{position:absolute;box-shadow:0 0 0 200vmax #001416ad;border-radius:14px;outline:2px solid #56e6cc}
 #tip{position:absolute;width:min(355px,94vw);background:var(--paper);border-radius:18px;padding:16px;overflow:auto}
 #tip h2,#tip p{margin:6px 0 10px}
 #tip div{display:flex;gap:6px}
 #tip button{padding:8px;min-height:44px;flex:1;font-size:14px}
 </style><aside id="spot"></aside><article id="tip" aria-live="polite"><small></small><h2 id="tourTitle"></h2><p></p><div><button>Pular</button><button>Voltar</button><button class="primary">Próximo</button></div></article>`
 document.body.append(d)
 const [skip,back,next]=d.querySelectorAll('button'),tip=$('tip')
 function position(){
 if(!d.open)return
 const r=target.getBoundingClientRect(),h=d.clientHeight,w=d.clientWidth
 Object.assign($('spot').style,{top:r.top-4+'px',left:r.left-4+'px',width:r.width+8+'px',height:r.height+8+'px'})
 const below=h-r.bottom-24,above=r.top-24
 tip.style.maxHeight=Math.max(100,below,above)+'px'
 tip.style.top=(below>=above?r.bottom+12:r.top-12-tip.offsetHeight)+'px'
 tip.style.left=Math.max(8,Math.min(w-tip.offsetWidth-8,r.left+(r.width-tip.offsetWidth)/2))+'px'
 }
 function show(){
 const [p,sel,title,desc]=steps[n]
 if(page!==p)go(p)
 target=Array.from(document.querySelectorAll(sel)).pop()||document.querySelector('nav button')
 tip.querySelector('small').textContent=(n+1)+' de '+steps.length
 $('tourTitle').textContent=title
 tip.querySelector('p').textContent=desc
 back.disabled=!n
 next.textContent=n===steps.length-1?'Concluir':'Próximo'
 target.scrollIntoView({block:'center',behavior:'instant'})
 position()
 requestAnimationFrame(position)
 setTimeout(position,230)
 next.focus({preventScroll:true})
 }
 function finish(){
 removeEventListener('resize',show)
 observer.disconnect()
 document.documentElement.style.overflow=previous
 d.close();d.remove()
 if(!modal.open){go(origin);scrollTo(0,y)}
 }
 const previous=document.documentElement.style.overflow
 document.documentElement.style.overflow='hidden'
 const observer=new MutationObserver(()=>{if(modal.open)finish()})
 observer.observe(modal,{attributes:true,attributeFilter:['open']})
 skip.onclick=finish
 d.oncancel=e=>{e.preventDefault();finish()}
 back.onclick=()=>{n--;show()}
 next.onclick=()=>{if(++n===steps.length)finish();else show()}
 addEventListener('resize',show)
 d.showModal();show()
 try{localStorage.setItem('clarezaTour','1')}catch{}
}
page=startPage()
loadData().then(()=>{
 try{if(!saved&&!localStorage.getItem(old)&&!localStorage.getItem('clarezaTour'))tutorial()}catch{}
})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>toast('Modo offline indisponível.'))

function lastBackup(){try{return localStorage.getItem(db+'_last')}catch{return ''}}


setInterval(()=>{if(state.invAuto&&state.investments.length&&!document.hidden&&Date.now()-Math.max(state.invLast||0,invAttempt)>3600000)invRefresh(true)},60000)
