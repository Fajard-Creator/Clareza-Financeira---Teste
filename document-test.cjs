const assert=require('node:assert/strict')
module.exports=async p=>{
 const action=key=>p.locator('[data-act="chat:'+key+'"]').click()
 await p.evaluate(()=>go(6))
  await action('file')
  await p.locator('#chatFile').setInputFiles({name:'teste.pdf',mimeType:'application/pdf',buffer:samplePDF()})
  await p.waitForFunction(()=>!document.getElementById('chatFile').disabled)
  assert.match(await p.locator('#documentText').inputValue(),/35,27/,await p.locator('#chatProgress').innerText())
  await p.getByRole('button',{name:'Fechar',exact:true}).click()
  console.log('Leitura real de PDF local OK')
 await action('file')
 const data=await p.evaluate(()=>{
 const c=document.createElement('canvas');c.width=920;c.height=350
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';g.font='46px sans-serif'
 for(const [k,t] of ['Comprovante Pix enviado','Valor: R$ 330,90','Favorecido: Padaria','27/12/2021'].entries())g.fillText(t,45,65+k*75)
 return c.toDataURL().split(',')[1]
 })
 await p.locator('#chatFile').setInputFiles({name:'teste.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')})
 await p.waitForFunction(()=>!document.getElementById('chatFile').disabled,null,{timeout:90000})
 assert.match(await p.locator('#documentText').inputValue(),/330|padaria/i,await p.locator('#chatProgress').innerText())
 await p.getByRole('button',{name:'Fechar',exact:true}).click()
 console.log('Leitura real de imagem local OK')
}
// Generate a searchable one-page PDF locally without sending any document to a service.
function samplePDF(){
 const lines=['Comprovante Pix enviado','Valor: R$ 35,27','Favorecido: Padaria','27/12/2021']
 const stream='BT /F1 16 Tf 40 700 Td '+lines.map(x=>'('+x+') Tj 0 -26 Td').join(' ')+' ET'
 let pdf='%PDF-1.4\n'
 const offsets=[0],objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream']
 for(const object of objects){offsets.push(pdf.length);pdf+=(offsets.length-1)+' 0 obj\n'+object+'\nendobj\n'}
 const xref=pdf.length
 pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF'
 return Buffer.from(pdf)
}
