const assert=require('node:assert/strict')
const {chromium,webkit,devices}=require('playwright')
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'}
const root=__dirname
const server=http.createServer((req,res)=>{
 const file=path.join(root,req.url==='/'?'index.html':req.url.split('?')[0])
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',types[path.extname(file)]||'text/plain');fs.createReadStream(file).pipe(res)
})
const fmt=d=>d.toISOString().slice(0,10), before=(n)=>fmt(new Date(Date.now()-n*86400000))
async function run(engine,descriptor,name){
 const browser=await engine.launch()
 try{
 const ctx=await browser.newContext({...descriptor,serviceWorkers:'block'})
 const p=await ctx.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.addInitScript(()=>localStorage.setItem('clarezaTour','1'))
 await p.route('https://api.coinbase.com/**',r=>r.fulfill({json:{data:{base:'BTC',currency:'BRL',amount:'550000'}}}))
 await p.route('https://api.bcb.gov.br/**',r=>r.fulfill({json:Array.from({length:5},(_,i)=>({data:before(4-i).split('-').reverse().join('/'),valor:'0.05'}))}))
 await p.route('https://api.mercadobitcoin.net/**',r=>r.fulfill({status:503,body:'unavailable'}))
 const click=async name=>p.getByRole('button',{name,exact:true}).click()
 const fill=async (id,v)=>p.locator('#'+id).fill(v)
 const view=()=>p.locator('#view').innerText()
 const width=async()=>{const x=await p.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));assert.ok(x.scroll<=x.width+1,JSON.stringify(x))}
 await p.goto('http://127.0.0.1:'+server.address().port+'/')
 await click('Investimentos');assert.match(await view(),/R\$\s*0,00/);await width()
 await click('Cadastrar primeiro investimento');await width()
 await fill('invName','QA Bitcoin');await fill('invBank','Teste A');await p.locator('#invType').selectOption('1');await fill('invSymbol','BTC');await fill('invDate',before(3));await fill('invCost','400');await fill('invQty','0.001');await click('Salvar')
 assert.match(await view(),/400,00/)
 await click('+ Aporte');await fill('invDate',before(2));await fill('invCost','100');await fill('invQty','0.0002');await click('Salvar')
 assert.match(await view(),/500,00/)
 await click('Detalhes');await click('Editar cadastro');await fill('invBank','Teste B');await click('Salvar');assert.match(await view(),/Teste B/)
 await click('Detalhes');await click('Informar cotação');await fill('invPrice','500000');await click('Salvar');assert.match(await view(),/600,00/)
 await click('+ Investimento');await fill('invName','QA CDB');await fill('invBank','Teste C');await p.locator('#invType').selectOption('2');await fill('invRateValue','110');await fill('invCost','1000');await fill('invDate',before(3));await click('Salvar')
 await click('Fontes e automação');await p.locator('input[name=invAuto]').check();await click('Salvar')
 await click('Atualizar cotações')
 await p.waitForFunction(()=>document.querySelector('#view').textContent.includes('CDI consultado')&&document.querySelector('#view').textContent.includes('Coinbase (consulta)'))
 assert.match(await view(),/660,00/)
 await fill('invSearch','Teste B');assert.equal(await p.locator('.inv-item').count(),1);await fill('invSearch','')
 await width()
 const theme=await p.locator('html').getAttribute('class')
 await p.locator('#theme').click();assert.notEqual(await p.locator('html').getAttribute('class'),theme);await width()
 await p.locator('#theme').click();await width()
 await p.reload();await click('Investimentos');assert.match(await view(),/Teste B/);assert.match(await view(),/660,00/)
 assert.deepEqual(errors,[])
 console.log(name+': cadastro, aporte, edição, CDI, cotação simulada, busca, claro/escuro, persistência e largura OK.')
 }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',async()=>{try{
 await run(chromium,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3},'Chromium 390 × 844')
 await run(webkit,devices['iPhone 15']||devices['iPhone 13'],'WebKit iPhone emulado')
 }catch(e){console.error(e);process.exitCode=1}finally{server.close()}})
