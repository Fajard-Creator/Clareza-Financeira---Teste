const $=id=>document.getElementById(id), money=x=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(x||0), cents=n=>Math.round(n*100)/100, id=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36), key='clareza_local_v3';
const today=new Date(), iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const ordinal=m=>Number(m.slice(0,4))*12+Number(m.slice(5,7))-1;
const label=i=>new Date(Math.floor(i/12),i%12,1).toLocaleDateString('pt-BR',{month:'short',year:'2-digit'});
function fingerprint(r){return JSON.stringify([r.date,normalize(r.desc).replace(/\s+/g,' '),r.value])}
function parseCSV(text){
 const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/),header=lines.shift().toLowerCase(),base='data;descricao;valor;categoria';
 const columns=header===base?4:header===base+';parcelas;recorrente'?6:0;
 if(!columns)throw Error('Confira o cabeçalho do CSV.');
 const found=[];
 lines.forEach((line,i)=>{
 if(!line.trim())return;
 const fields=line.split(';').map(x=>x.trim()),[date,desc,raw,cat,count='1',repeat='nao']=fields,value=Number(raw?.replace(',','.')),parts=Number(count);
 if(fields.length!==columns||!/^\d{4}-\d\d-\d\d$/.test(date)||iso(new Date(date+'T12:00:00'))!==date||!desc||!cat||!/^[-+]?\d+([,.]\d{1,2})?$/.test(raw)||!validMoney(Math.abs(value))||!value||!Number.isInteger(parts)||parts<1||parts>48||Math.round(Math.abs(value)*100)<parts||!['sim','nao'].includes(repeat)||parts>1&&(repeat==='sim'||value>0))throw Error('Confira a linha '+(i+2)+'. Use data AAAA-MM-DD e valor com até duas casas decimais.');
 const r={date,desc,value,cat,parts,recurring:repeat==='sim',id:id()};found.push(r)
 });
 const reviewed=reviewImport(found,0);return {found:reviewed,duplicates:reviewed.filter(r=>r.duplicate).length}
}
function validMoney(n){return Number.isFinite(n)&&n>=0&&n<=1e9&&Math.abs(n-cents(n))<1e-7}
function normalize(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()}
function validate(s){
 if(!s||!Array.isArray(s.rows)||!validMoney(s.reserve)||!validMoney(s.limit??0)||s.rows.length>90000)throw Error();
 const ids=new Set();
 const rows=s.rows.map(r=>{const {id,date,desc,cat,value,parts,recurring}=r;
 if(typeof id!=='string'||!id||ids.has(id)||typeof date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(date)||iso(new Date(date+'T12:00:00'))!==date||![desc,cat].every(x=>typeof x==='string'&&x.trim())||!validMoney(Math.abs(value))||typeof value!=='number'||!value||!Number.isInteger(parts)||parts<1||parts>48||typeof recurring!=='boolean'||parts>1&&(recurring||value>0))throw Error();
 ids.add(id);return {...r,id,date,desc,cat,value,parts,recurring}
 });
 return upgrade({...s,rows,limit:s.limit??0})
}
function dateInMonth(r,period=now().slice(0,7)){
 const [y,m]=period.split('-').map(Number);
 return period+'-'+String(Math.min(+r.date.slice(-2),new Date(y,m,0).getDate())).padStart(2,'0')
}
function guess(desc){
 const same=state.rows.find(r=>normalize(r.desc)===normalize(desc)&&r.value<0);
 if(same)return same.cat;
 const d=normalize(desc);
 return [['Alimentação',/mercado|padaria|ifood|restaurante/],['Transporte',/uber|combustivel|posto |estacionamento/],['Saúde',/farmacia|drogaria|clinica/],['Moradia',/aluguel|condominio|energia/],['Lazer',/cinema|netflix|spotify/]].find(x=>x[1].test(d))?.[0]||'Outros'
}
function parseOFX(text){
 if(!/<CURDEF>\s*BRL\b/i.test(text)||/<CURDEF>\s*(?!BRL)[A-Z]{3}/i.test(text))throw Error('Use um extrato OFX em reais (BRL).');
 const bankIds=[];const chunks=text.split(/<STMTTRN>/i).slice(1);
 if(!chunks.length)throw Error('Nenhuma transação encontrada no OFX.');
 const lines=chunks.map((block,j)=>{
 const part=block.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0];
 const read=tag=>(part.match(new RegExp('<'+tag+'>\\s*([^<\\r\\n]+)','i'))?.[1]||'').trim().replaceAll(';',' ');
 bankIds.push(read('FITID'));const date=read('DTPOSTED').slice(0,8),raw=read('TRNAMT'),desc=read('NAME')||read('MEMO')||read('TRNTYPE');
 if(!/^\d{8}$/.test(date)||!desc||!/^[-+]?\d+([.,]\d{1,2}0*)?$/.test(raw))throw Error('Confira o registro OFX '+(j+1)+'.');
 const value=Number(raw.replace(',','.'));
 return [date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(6),desc,value.toFixed(2),value>0?'Renda':guess(desc).replaceAll(';',' ')].join(';')
 });
 const result=parseCSV(['data;descricao;valor;categoria',...lines].join('\n'));result.found.forEach((r,j)=>{if(bankIds[j])r.bankId=bankIds[j]});return result
}
const encoder=new TextEncoder();
async function protect(pass,salt){
 if(pass.length<12)throw Error();
 const raw=await crypto.subtle.importKey('raw',encoder.encode(pass),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function pack(data,pass){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const body=await crypto.subtle.encrypt({name:'AES-GCM',iv},await protect(pass,salt),encoder.encode(JSON.stringify(validate(data))));
 return new Blob(['CLR1',salt,iv,body])
}
async function unpack(bytes,pass){
 if(new TextDecoder().decode(bytes.slice(0,4))!=='CLR1')throw Error();
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(20,32)},await protect(pass,bytes.slice(4,20)),bytes.slice(32));
 return validate(JSON.parse(new TextDecoder().decode(plain)))
}
const period=i=>Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0')
const now=()=>iso(new Date()), current=()=>ordinal(now())
const portion=(r,i=r.index||0)=>{
 const total=Math.round(Math.abs(r.value)*100)
 return Math.sign(r.value)*(Math.floor(total/r.parts)+(i<total%r.parts?1:0))/100
}
function upgrade(data){
 const obj={schedules:[],accounts:[{name:'Principal',value:0}],cards:[],goals:[],assets:[],investments:[],cdi:[],cdiStart:'',invAuto:false,debts:[],people:[],budgets:{},history:[],order:['Resumo','Em foco','Agenda','Categorias','Fluxo mensal','Recentes'],...data}
 for(const k of ['accounts','cards','goals','assets','debts','people','history','order'])if(!Array.isArray(obj[k]))throw Error('Formato inválido')
 if(!obj.accounts.length||!obj.budgets||typeof obj.budgets!=='object')throw Error()
 for(const r of obj.rows){
  r.account??=0;r.paid??={};r.skip??=[]
  if(!obj.accounts[r.account]||!Array.isArray(r.skip)||typeof r.paid!=='object'||!r.paid)throw Error('Dados inválidos')
 }
 if(!Array.isArray(obj.schedules))throw Error('Agenda inválida')
 if(obj.schedules.length)agendaValidate(obj)
 validateInvestments(obj)
 return obj
}
function active(i){
 const list=[]
 for(const r of state.rows){
 const j=i-ordinal(r.date)
 if(j<0||i>=r.end||(!r.recurring&&j>=r.parts)||r.skip.includes(i))continue
 list.push({...r,index:r.recurring?0:j,due:dateInMonth(r,period(i)),done:!!r.paid[i]})
 }
 if(state.schedules?.length)list.push(...agendaMonth(state,i))
 return list
}
function budget(i){
 const k=Object.keys(state.budgets).map(Number).filter(x=>x<=i).sort((a,b)=>b-a)[0]
 return state.budgets[k]||{reserve:state.reserve,limit:state.limit}
}
const total=(arr,fn)=>arr.reduce((n,r)=>n+Math.round(fn(r)*100),0)/100
function sums(i){
 const list=active(i).filter(r=>r.to==null)
 const inc=total(list.filter(r=>r.value>0),r=>portion(r)),out=-total(list.filter(r=>r.value<0),r=>portion(r))
 return {inc,out:out||0,free:cents(inc-out-budget(i).reserve)}
}
function balances(){
 const b=state.accounts.map(a=>Math.round(a.value*100))
 for(const r of state.rows)for(const [k,d] of Object.entries(r.paid)){
 if(!d||d>now()||+k>=r.end||r.skip.includes(+k))continue
 const n=portion(r,r.recurring?0:+k-ordinal(r.date))
 b[r.account]+=Math.round(n*100)
 if(r.to!=null)b[r.to]-=Math.round(n*100)
 }
 if(b.some(v=>!Number.isSafeInteger(v)))throw Error('Saldo excede a precisão suportada.')
 return b.map(v=>v/100)
}
function invoice(date,c){
 const i=ordinal(date)+(+date.slice(-2)>c.close?1:0)+(c.due<=c.close?1:0)
 return dateInMonth({date:'00'+String(c.due).padStart(2,'0')},period(i))
}
function outstanding(r){
 if(r.recurring)return 0
 let n=0
 for(let j=0;j<r.parts;j++){
 const k=ordinal(r.date)+j
 if(k>=r.end||r.skip.includes(k)||r.paid[k])continue
 n+=Math.round(portion(r,j)*100)
 }
 return n/100
}
function removePart(r,i,scope){
 if(scope==='all')state.rows=state.rows.filter(t=>t!==r)
 else if(scope==='next')r.end=i
 else r.skip.push(i)
}
function finance(price,n,rate){
 const f=rate/100
 return cents(f?price*f/(1-Math.pow(1+f,-n))*n:price)
}
function checkClosed(before,after){
 if(before.closed==null)return
 if(before.schedules?.length||after.schedules?.length)agendaClosed(before,after)
 const snap=data=>JSON.stringify([data.accounts.map(a=>a.value),data.rows.filter(r=>ordinal(r.date)<=before.closed).map(r=>({...r,end:r.end<=before.closed?r.end:null,skip:r.skip.filter(k=>k<=before.closed),paid:Object.fromEntries(Object.entries(r.paid).filter(([k])=>+k<=before.closed))})),Object.entries(data.budgets).filter(([k])=>+k<=before.closed)])
 if(snap(before)!==snap(after))throw Error('Período fechado. Reabra em Ajustes para alterar o histórico.')
}

function relevant(r,k){
 const offset=k-ordinal(r.date)
 return offset>=0&&(r.end==null||k<r.end)&&!r.skip.includes(k)&&(r.recurring||offset<r.parts)
}
function cardExposure(j,k){
 return -total(state.rows.filter(r=>r.card===j),r=>{
 if(!r.recurring)return outstanding(r)
 const first=ordinal(r.date),last=Math.min(k,(r.end??Infinity)-1)
 let count=Math.max(0,last-first+1)
 for(const m of new Set([...r.skip,...Object.keys(r.paid).map(Number)])){
 if(m>=first&&m<=last&&(r.skip.includes(m)||r.paid[m]))count--
 }
 return count*r.value
 })
}
function reviewImport(rows,account){
 const known=new Set(), repeated=new Map(),ids=new Set()
 for(const r of state.rows){
 if(r.account!==account)continue
 if(relevant(r,ordinal(r.date)))known.add(fingerprint(r))
 if(r.purchase)known.add(fingerprint({...r,date:r.purchase}))
 if(r.bankId)ids.add(r.bankId)
 if(r.parts>1||r.recurring){
 const name=normalize(r.desc)
 if(!repeated.has(name))repeated.set(name,[])
 repeated.get(name).push(r)
 }
 }
 return rows.map(r=>{
 const name=normalize(r.desc),k=ordinal(r.date),key=fingerprint(r)
 const same=known.has(key)||(repeated.get(name)||[]).some(t=>relevant(t,k)&&dateInMonth(t,r.date.slice(0,7))===r.date&&portion(t,t.recurring?0:k-ordinal(t.date))===r.value)
 const scheduled=state.schedules?.length&&agendaMonth(state,k).some(x=>x.account===account&&fingerprint(x)===key)
 const reason=scheduled?'Programação correspondente na agenda':r.bankId&&ids.has(r.bankId)?'Identificador OFX já encontrado':same?'Possível repetição':r.value<0&&/fatura|pag(?:amento|to|to\.)? (?:de )?cartao/.test(name)?'Confira se a fatura já está lançada':''
 known.add(key);if(r.bankId)ids.add(r.bankId)
 return {...r,account,reason,duplicate:!!reason}
 })
}

