const assert=require('node:assert/strict')
module.exports=async p=>{
 const action=key=>p.locator('[data-act="chat:'+key+'"]').click()
 const before=await p.evaluate(()=>{go(6);return state.rows.length})
 await p.locator('#chatText').fill('Gastei R$ 85 hoje no mercado')
 await action('send')
 await p.getByRole('button',{name:'Confirmar lançamento',exact:true}).click()
 await p.waitForFunction(()=>!busy&&state.rows.some(x=>x.value===-85))
 await p.locator('#chatText').fill('Qual é meu saldo?')
 await action('send')
 await p.waitForFunction(()=>!busy&&document.getElementById('chatLog').textContent.includes('85,00'))
 await action('file')
 await p.locator('#documentText').fill('Comprovante Pix enviado\nValor: R$ 18,90\nFavorecido: Mercado\n27/12/2021')
 await p.getByRole('button',{name:'Revisar dados'}).click()
 assert.match(await p.locator('dialog[open]').innerText(),/18,90/)
 await action('cancel')
 assert.equal(await p.evaluate(()=>state.rows.length),before+1)
 await action('voice')
 await p.locator('#phrase').fill('Recebi 50 hoje do cliente')
 await p.getByRole('button',{name:'Enviar mensagem'}).click()
 await p.getByRole('button',{name:'Confirmar lançamento',exact:true}).click()
 await p.waitForFunction(()=>!busy&&state.rows.some(x=>x.value===50))
 if(require('node:fs').existsSync(__dirname+'/pdf.min.mjs')){
  await action('file')
  await p.locator('#chatFile').setInputFiles({name:'teste.pdf',mimeType:'application/pdf',buffer:samplePDF()})
  await p.waitForFunction(()=>!document.getElementById('chatFile').disabled)
  assert.match(await p.locator('#documentText').inputValue(),/35,27/,await p.locator('#chatProgress').innerText())
  await p.getByRole('button',{name:'Fechar',exact:true}).click()
  console.log('Leitura real de PDF local OK')
 }
 console.log('Chat · revisão, saldo, documento em texto, cancelamento e transcrição OK')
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
