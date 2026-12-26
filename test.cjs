let state
const assert=require('node:assert/strict'),fs=require('node:fs')
const src=fs.readFileSync(__dirname+'/core.js','utf8')
eval(src+';('+test.toString()+')()')
async function test(){
 const r={id:'a',date:'2026-01-31',desc:'Teste',cat:'teste',value:-100,recurring:false,parts:3}
 state=validate({reserve:0,rows:[r]})
 const i=ordinal(r.date)
 assert.deepEqual([0,1,2].map(j=>sums(i+j).out),[33.34,33.33,33.33])
 assert.equal(active(i+1)[0].due,'2026-02-28')
 assert.equal(invoice('2026-12-26',{close:25,due:5}),'2027-02-05')
 assert.equal(invoice('2026-12-25',{close:25,due:5}),'2027-01-05')
 assert.equal(parseCSV('data;descricao;valor;categoria\n2026-02-28;Teste;-33,33;teste').duplicates,1)
 assert.equal(parseOFX('<CURDEF>BRL<STMTTRN><DTPOSTED>20260410<TRNAMT>-10<NAME>Mercado').found[0].cat,'Alimentação')
 state.rows[0].paid[i]=now()
 assert.equal(balances()[0],-33.34)
 removePart(state.rows[0],i+1,'one')
 assert.equal(sums(i+1).out,0)
 assert.equal(sums(i+2).out,33.33)
 state.budgets[i+1]={reserve:20,limit:0}
 assert.equal(sums(i).free,-33.34)
 state.closed=i
 assert.throws(()=>checkClosed(state,{...state,rows:[]}))
 state.accounts.push({name:'Conta',value:0})
 state.rows[0].to=1
 assert.deepEqual(balances(),[-33.34,33.34])
 assert.ok(!sums(i).out)
 const pass='teste-unitario-123'
 const bytes=new Uint8Array(await (await pack(state,pass)).arrayBuffer())
 assert.deepEqual(await unpack(bytes,pass),state)
 await assert.rejects(unpack(bytes,pass+'x'))
 state.rows=[{...r,account:0,card:0,parts:1,value:-50,recurring:true,paid:{[i]:now()},skip:[]}]
 assert.equal(cardExposure(0,i+2),100)
 removePart(state.rows[0],i+1,'one')
 assert.equal(cardExposure(0,i+2),50)
 const record={...r,parts:1,date:'2026-03-31',value:-50}
 assert.equal(reviewImport([record],0)[0].duplicate,true)
 assert.equal(reviewImport([record],1)[0].duplicate,false)
 assert.equal(reviewImport([{...record,date:'2026-02-28'}],0)[0].duplicate,false)
 assert.equal(reviewImport([{...record,desc:'Pagamento de fatura'}],1)[0].duplicate,true)
 const ofx=parseOFX('<CURDEF>BRL<STMTTRN><FITID>A123<DTPOSTED>20260410<TRNAMT>-10<NAME>Mercado').found[0]
 assert.equal(ofx.bankId,'A123')
 assert.equal(reviewImport([ofx,{...ofx,desc:'Nome alterado'}],0)[1].duplicate,true)
 assert.throws(()=>parseCSV('data;descricao;valor;categoria;parcelas;recorrente\n2026-03-01;Teste;-0,01;Outros;2;nao'))
 state.rows=Array.from({length:10000},(_,j)=>({...r,id:String(j),skip:[],paid:{}}))
 console.time('10 mil registros');assert.equal(sums(i).out,333400);console.timeEnd('10 mil registros')
}
