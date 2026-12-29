const modal=document.querySelector('dialog'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const titles=['Início','Extrato','Planejar','Carteira','Ajustes','Investimentos','Chat','Agenda','Simulações','Mais']
let i=current(),page=0,hidden=false,pending=[],timer,query='',kind='',count=50,theme='auto',range=6
try{theme=localStorage.getItem('clarezaDark')||'auto'}catch{}
const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" aria-hidden="true"><path d="'+d+'"/></svg>'
const icons=['M3 10L12 3L21 10V21H15V14H9V21H3Z','M3 7H21L17 3M21 17H3L7 21','M4 20V12M12 20V4M20 20V8','M20 8V5H4V20H21V8H4M21 12H15V16H21','M3 6H8M12 6H21M3 18H13M17 18H21M8 4H12V8H8ZM13 16H17V20H13Z','M3 19H21M4 15L10 9L14 13L21 5M15 5H21V11']
icons.push('M4 4H20V16H10L4 21Z','M4 5H20V21H4ZM4 10H20M8 3V7M16 3V7','M5 3H19V21H5ZM8 7H16M8 12H9M12 12H13M16 12H16.1M8 16H9M12 16H13M16 16H16.1','M4 6H20M4 12H20M4 18H20')
function startPage(){try{return localStorage.getItem('clarezaStart')==='0'?0:6}catch{return 6}}
const btn=(title,action,n='',cl='')=>'<button type="button" class="'+cl+'" data-act="'+action+'" data-n="'+esc(n)+'">'+title+'</button>'
const actions=(...b)=>'<div class="actions">'+b.join('')+'</div>'
const panel=(title,s,cl='')=>'<section class="'+cl+'">'+(title?'<h2>'+title+'</h2>':'')+s+'</section>'
const line=(name,note,val='',extra='')=>'<div class="row"><div><b>'+esc(name)+'</b><small>'+esc(note)+'</small></div><b>'+esc(val)+'</b>'+extra+'</div>'
const field=(k,l,type='text',v='',attrs='required')=>'<label>'+l+'<input id="'+k+'" name="'+k+'" type="'+type+'" value="'+esc(v)+'" '+attrs+'></label>'
const amount=(k,l,v='',min=0)=>field(k,l,'number',v,'required step=".01" min="'+min+'" max="1000000000" inputmode="decimal"')
const select=(k,l,items,v=0)=>'<label>'+l+'<select name="'+k+'" id="'+k+'">'+items.map((t,j)=>'<option value="'+j+'" '+(+v===j?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>'
const grid=(...x)=>'<div class="grid">'+x.join('')+'</div>'
const metric=(k,v)=>'<div><small>'+k+'</small><b>'+esc(money(v))+'</b></div>'
const names=k=>state[k].map(x=>x.name)
function toast(s){clearTimeout(timer);$('toast').textContent=s;timer=setTimeout(()=>$('toast').textContent='',3500)}
function popup(title,html,save,ok='Salvar'){
 modal.close();modal.oncancel=null
 $('form').innerHTML='<h2 id="dialogTitle">'+title+'</h2>'+html+actions(btn('Fechar','close'),save?'<button class="primary">'+ok+'</button>':'')
 $('form').onsubmit=e=>{e.preventDefault();if(save)save(Object.fromEntries(new FormData(e.target)))}
 modal.showModal();modal.scrollTop=0
}
const media=matchMedia('(prefers-color-scheme: dark)')
function paint(){
 const dark=theme==='1'||theme==='auto'&&media.matches
 document.documentElement.classList.toggle('dark',dark)
 $('theme').innerHTML=icon(dark?'M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12':'M21 14A9 9 0 1 1 10 3A8 8 0 0 0 21 14Z')
 $('theme').setAttribute('aria-label',dark?'Ativar modo claro':'Ativar modo escuro');try{localStorage.setItem('clarezaDark',theme)}catch{}
}
media.onchange=paint
$('theme').onclick=()=>{theme=document.documentElement.classList.contains('dark')?'0':'1';paint()}
$('hide').onclick=()=>{hidden=!hidden;modal.close();$('form').replaceChildren();$('toast').textContent='';draw()}
$('add').onclick=()=>entry()
$('next').onclick=()=>{i++;draw()};$('prev').onclick=()=>{i--;draw()}
$('month').onchange=e=>{if(e.target.value)i=ordinal(e.target.value);draw()}
function go(n){const navFocus=document.activeElement?.closest('nav');page=n;count=50;draw();scrollTo(0,0);if(navFocus)document.querySelector('nav [aria-current=page]')?.focus({preventScroll:true})}
function draw(){
 paint();for(const k of ['month','prev','next'])$(k).hidden=page===5||page===8;$('month').value=period(i);$('add').disabled=hidden
 document.querySelector('h1').textContent=titles[page]
 document.querySelector('nav').setAttribute('aria-label','Navegação principal')
 document.querySelector('nav').innerHTML=[0,7,6,8,9].map(j=>btn(icon(icons[j])+titles[j],'page',j,j===([1,2,3,4,5].includes(page)?9:page)?'selected':'')).join('')
 document.querySelector('nav button.selected').setAttribute('aria-current','page')
 $('hide').innerHTML=icon('M2 12Q12 -3 22 12Q12 27 2 12M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12'+(hidden?'M3 3L21 21':''))
 $('hide').setAttribute('aria-label',hidden?'Mostrar valores':'Ocultar valores');$('hide').setAttribute('aria-pressed',String(hidden))
 $('view').innerHTML=hidden?panel('Valores ocultos','Seus dados estão fora da tela.'+actions(btn('Mostrar valores','reveal')),'wide'):[home,ledger,plan,wallet,settings,investments,chatView,agendaView,simulationView][page]()
 if(page===6&&!hidden)chatScroll()
 if(!hidden&&page===5&&$('invSearch')){$('invSearch').oninput=e=>{invFilter=e.target.value;const tmp=document.createElement('div');tmp.innerHTML=investments();$('invList').innerHTML=tmp.querySelector('#invList').innerHTML}}
 if(!hidden&&page===1){$('search').oninput=e=>{query=e.target.value;count=50;$('list').innerHTML=listing()};$('kind').onchange=e=>{kind=+e.target.value;count=50;$('list').innerHTML=listing()}}
}
function movements(rows){
 return rows.map(r=>line(r.desc,(r.done?'Confirmado':'Pendente')+' · '+r.due.split('-').reverse().join('/')+' · '+r.cat+' · '+names('accounts')[r.account]+(r.to!=null?' → '+names('accounts')[r.to]:'')+(r.card!=null?' · '+names('cards')[r.card]:'')+(r.parts>1?' · '+(r.index+1)+'/'+r.parts:r.recurring?' · Mensal':''),r.to!=null?'Transferência · '+money(Math.abs(r.value)):money(portion(r)),btn('Detalhes','details',r.id))).join('')||'<p>Nenhuma movimentação.</p>'
}
function matches(r,q){
 return normalize([r.desc,r.cat,r.person,names('accounts')[r.account],names('accounts')[r.to],names('cards')[r.card],money(Math.abs(portion(r))),Math.abs(portion(r)).toFixed(2)].join(' ')).includes(normalize(q))
}
function listing(){
 const rows=active(i).filter(r=>matches(r,query)&&[true,!r.done,r.done,r.value>0,r.value<0&&r.to==null,r.recurring,r.parts>1,r.to!=null,r.card!=null][kind||0]).sort((a,b)=>b.due.localeCompare(a.due))
 if(!rows.length&&(query||kind))return '<p>Nada encontrado em '+label(i)+'.</p>'+btn('Limpar filtros','clearFilters')
 return '<p>'+rows.length+' movimentações · líquido sem transferências '+money(total(rows.filter(r=>r.to==null),r=>portion(r)))+'</p>'+movements(rows.slice(0,count))+(rows.length>count?btn('Mostrar mais','more'):'')
}
function ledger(){
 return panel('Movimentações',actions(btn('Importar','import'),btn('Por voz','voice'),btn('Comprovante','receipt'),btn('Exportar CSV','csv'))+grid(field('search','Buscar','search',query,'placeholder="Nome, conta ou valor"'),select('kind','Filtrar',['Todos','Pendentes','Confirmados','Entradas','Saídas','Mensais','Parcelas','Transferências','Cartões'],kind))+'<div id="list">'+listing()+'</div>','wide')
}
function details(id){
 const r=active(i).find(r=>r.id===id)
 if(!r)return
 popup(esc(r.desc),line(r.cat,r.due,money(portion(r)))+'<p>'+esc([names('accounts')[r.account],r.to!=null?'→ '+names('accounts')[r.to]:'',names('cards')[r.card],r.person,r.purchase?'Compra em '+r.purchase:''].filter(Boolean).join(' · '))+'</p>'+actions(btn(r.done?'Marcar pendente':r.value>0?'Recebi':'Paguei','paid',id))+[...((r.recurring||r.parts>1)?['one','next','all']:['all'])].map((k,j)=>'<small>'+(['Somente este','Este e os próximos','Série inteira'][j])+'</small>'+actions(btn('Editar','edit'+k,id),btn('Excluir','delete'+k,id,'negative'))).join(''))
}
function entry(original,scope='all',preset={}){
 const r=original||preset,one=scope==='one',split=scope!=='all',occ=original&&active(i).find(x=>x.id===r.id)
 const date=split?occ.due:r.purchase||r.date||(i===current()?now():period(i)+'-01')
 const value=split?(one||r.recurring?portion(occ):total(Array.from({length:r.parts-occ.index},(_,j)=>j+occ.index),j=>portion(r,j))):r.value
 const cats=[...new Set(['Alimentação','Transporte','Moradia','Lazer','Saúde','Renda','Outros',...state.rows.map(x=>x.cat)])]
 popup(original?'Editar lançamento':'Novo lançamento',
 select('type','Operação',(state.accounts.length>1?['Despesa','Receita','Transferência']:['Despesa','Receita']),r.to!=null?2:r.value>0||r.income?1:0)+field('desc','Descrição','text',r.desc)+amount('value','Valor total (R$)',Math.abs(value)||'',.01)+field('date','Data da compra ou movimentação','date',date)+select('account','Conta',names('accounts'),r.account)+select('to','Destino',names('accounts'),r.to)+select('card','Cartão',['Sem cartão',...names('cards')],split?0:(r.card??-1)+1)+field('cat','Categoria','text',r.cat||'','list="cats"')+'<datalist id="cats">'+cats.map(x=>'<option>'+esc(x)+'</option>').join('')+'</datalist>'+select('done','Primeiro lançamento',['Pendente','Confirmado'],(split?occ.done:r.paid?.[ordinal(r.date||date)])?1:0)+'<details id="extra" '+(original?'open':'')+'><summary>Parcelas, repetição e responsável</summary>'+grid(field('parts','Parcelas','number',one?1:r.parts?(split?r.parts-occ.index:r.parts):1,'min="1" max="48" required'),select('repeat','Frequência',['Única','Mensal'],!one&&r.recurring?1:0))+field('person','Pessoa responsável (opcional)','text',r.person,'list="people"')+'<datalist id="people">'+names('people').map(x=>'<option>'+esc(x)+'</option>').join('')+'</datalist></details><small id="hint"></small>',f=>{
 const tr=f.type==='2',inc=f.type==='1',card=split?r.card:+f.card-1
 const parts=inc||tr||one||+f.repeat?1:+f.parts
 if(+f.done&&f.date>now()&&!confirm('A data é futura. Confirmar agora e alterar o saldo de hoje?'))return
 if(!f.desc.trim()||tr&&+f.to===+f.account||Math.round(+f.value*100)<parts)return alert('Confira descrição, contas e valor por parcela.')
 const due=card>=0&&!tr&&!inc&&!split?invoice(f.date,state.cards[card]):f.date
 const k=ordinal(due)
 const item={id:original&&!split?r.id:id(),date:due,value:cents(+f.value*(inc?1:-1)),desc:f.desc.trim(),cat:tr?'Transferência':f.cat.trim()||(inc?'Renda':guess(f.desc)),person:f.person,account:+f.account,parts,recurring:!tr&&!one&&!!+f.repeat,paid:{},skip:[]}
 if(tr)item.to=+f.to
 else if(card>=0&&!inc){item.card=card;item.purchase=split?r.purchase:f.date}
 if(original&&!split&&r.bankId)item.bankId=r.bankId;
 if(original&&!one){
 item.end=r.end;item.skip=r.skip.filter(x=>x>=k)
 for(const [m,d] of Object.entries(r.paid))if(+m>=k&&(item.recurring||+m<k+parts))item.paid[m]=d
 }
 if(+f.done)item.paid[k]=item.paid[k]||now();else delete item.paid[k]
 if(original&&scope==='all'&&(r.recurring||r.parts>1)&&!confirm('Aplicar a edição a toda a série, inclusive ao histórico?'))return
 const warning=!original&&reviewImport([item],item.account)[0].reason
 if(warning&&!confirm(warning+'. Registrar mesmo assim?'))return
 change(original?'Lançamento atualizado':'Lançamento registrado',()=>{if(original)removePart(state.rows.find(x=>x.id===r.id),i,scope);state.rows.push(item);i=k;if(page===1){query='';kind=0;count=50}})
 })
 const form=$('form')
 const type=$('type'),status=$('done')
 function switcher(input,title){
 const bar=document.createElement('div')
 bar.className='choice'
 bar.setAttribute('role','group')
 bar.setAttribute('aria-label',title)
 input.parentElement.hidden=true
 input.parentElement.after(bar)
 const buttons=Array.from(input.options,(o,j)=>{
 const b=document.createElement('button')
 b.type='button';b.textContent=o.text
 b.onclick=()=>{input.value=j;input.dispatchEvent(new Event('change'))}
 bar.append(b);return b
 })
 return labels=>buttons.forEach((b,j)=>{
 b.setAttribute('aria-pressed',String(+input.value===j))
 if(labels)b.textContent=labels[j]
 })
 }
 const modes=switcher(type,'Operação'),states=switcher(status,'Situação')
 function adjust(){
 const tr=type.value==='2',expense=type.value==='0'
 const card=expense&&!split&&+$('card').value>0
 $('account').parentElement.hidden=state.accounts.length===1
 $('to').parentElement.hidden=!tr
 $('cat').parentElement.hidden=tr
 $('card').parentElement.hidden=!expense||split||!state.cards.length
 $('parts').disabled=!expense||one||+$('repeat').value===1
 $('parts').parentElement.hidden=!expense||one
 $('repeat').disabled=one||tr
 $('repeat').parentElement.hidden=one||tr
 $('extra').querySelector('summary').textContent=one||tr?'Responsável':expense?'Parcelas, repetição e responsável':'Repetição e responsável'
 if(tr){
 for(const option of $('to').options)option.disabled=option.value===$('account').value
 if($('to').value===$('account').value)$('to').value=$('account').value==='0'?1:0
 }
 const installments=expense&&!$('parts').disabled&&+$('parts').value>1
 const multiple=installments||(!tr&&!one&&+$('repeat').value===1)
 const info=[]
 if(card&&$('date').value)info.push('Vencimento: '+invoice($('date').value,state.cards[$('card').value-1]).split('-').reverse().join('/'))
 if(installments&&+$('value').value>0&&+$('parts').value<=48)info.push('Primeira parcela: '+money(portion({value:+$('value').value,parts:+$('parts').value})))
 if(multiple)info.push('A situação escolhida vale para a primeira ocorrência.')
 if(original&&split)info.push('Use a data do vencimento.')
 $('hint').textContent=info.join(' · ')
 modes();states(['Pendente',tr?'Transferido':expense?'Pago':'Recebido'])
 form.querySelector('button.primary').textContent=original?'Salvar alterações':tr?'Registrar transferência':expense?'Salvar despesa':'Salvar receita'
 }
 type.onchange=()=>{if(!original&&['','Renda','Outros'].includes($('cat').value))$('cat').value=type.value==='1'?'Renda':guess($('desc').value);adjust()}
 for(const k of ['repeat','account','date','done'])$(k).onchange=adjust
 for(const k of ['value','parts'])$(k).oninput=adjust
 $('parts').oninvalid=()=>{$('extra').open=true}
 $('card').onchange=()=>{if(+$('card').value)$('extra').open=true;adjust()}
 $('desc').onchange=()=>{if(!$('cat').value||$('cat').value==='Outros')$('cat').value=type.value==='1'?'Renda':guess($('desc').value)}
 adjust()
}

