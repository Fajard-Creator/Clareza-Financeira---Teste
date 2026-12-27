let state
const assert=require('node:assert/strict'),fs=require('node:fs')
const src=fs.readFileSync(__dirname+'/core.js','utf8')+'\n'+fs.readFileSync(__dirname+'/investments.js','utf8')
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
 const lot={date:'2026-01-02',cost:400,qty:0.001}
 const asset={id:'btc',name:'Bitcoin',bank:'Nubank',type:1,symbol:'BTC',rate:0,cash:0,maturity:'',lots:[lot],quote:{value:500000,date:'2026-01-05',source:'manual'}}
 const testState=upgrade({rows:[],reserve:0,limit:0,investments:[asset],cdiStart:'2026-01-02',cdi:[{date:'2026-01-02',rate:.05}]})
 assert.equal(invValue(asset,testState,'2026-01-05').value,500)
 assert.equal(invValue(asset,testState,'2026-01-05').gain,100)
 assert.equal(invValue(asset,testState,'2026-01-05').cdi,.2)
 const added={...asset,lots:[lot,{date:'2026-01-03',cost:100,qty:.0002}]}
 assert.equal(invValue(added,testState,'2026-01-05').value,600)
 assert.equal(invValue(added,testState,'2026-01-05').gain,100)
 assert.equal(invQuantity(invValue(added,testState,'2026-01-05').qty),'0,0012')
 assert.equal(invQuantity(1e-18),'0,000000000000000001')
 assert.equal(invValue({...asset,quote:null},testState).value,null)
 assert.equal(invValue({...asset,lots:[{...lot,date:'2026-01-06'}]},testState).value,null)
 const cdb={...asset,id:'cdb',type:2,rate:110,lots:[{...lot,qty:0}],quote:null}
 assert.equal(invValue(cdb,testState,'2026-01-05').value,400.22)
 assert.equal(invFactor(testState,'2025-01-01','2026-01-05'),null)
 assert.throws(()=>upgrade({...testState,investments:[{...asset,lots:[{...lot,qty:0}]}]}))
 assert.throws(()=>upgrade({...testState,investments:[asset,asset]}))
 assert.equal(invSummary({...testState,investments:[asset,{...asset,id:'noquote',quote:null}]}).covered,400)
 assert.deepEqual(invCoinbaseQuote({data:{base:'BTC',currency:'BRL',amount:'550000'}},'BTC','2026-01-05'),{value:550000,date:'2026-01-05',source:'Coinbase (consulta)'})
 assert.throws(()=>invCoinbaseQuote({data:{base:'ETH',currency:'BRL',amount:'550000'}},'BTC'))
 assert.throws(()=>invCoinbaseQuote({data:{currency:'USD',amount:'550000'}},'BTC'))
 assert.throws(()=>invCoinbaseQuote({data:{currency:'BRL',amount:'0'}},'BTC'))
 assert.equal(invValue({...asset,quote:invCoinbaseQuote({data:{base:'BTC',currency:'BRL',amount:'550000'}},'BTC','2026-01-05')},testState,'2026-01-05').value,550)
 assert.doesNotThrow(()=>upgrade({...testState,investments:[{...asset,quote:invCoinbaseQuote({data:{currency:'BRL',amount:'550000'}},'BTC','2026-01-05')}]}))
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

