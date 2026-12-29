const fs=require('node:fs'),assert=require('node:assert/strict')
let state
eval(['core.js','investments.js','agenda.js'].map(x=>fs.readFileSync(__dirname+'/'+x,'utf8')).join('\n')+';('+test.toString()+')()')
function test(){
 const s={id:'teste',desc:'Casa',account:0,cat:'Moradia',date:'2024-01-31',time:'09:00',value:-10.55,count:0,until:'',freq:4,used:[],pauses:[]}
 assert.equal(agendaSlot(s,1),'2024-02-29');assert.equal(agendaSlot(s,2),'2024-03-31')
 assert.equal(agendaSlot({...s,freq:5},1),'2024-04-30')
 assert.equal(agendaSlot({...s,freq:6},1),'2024-07-31')
 assert.equal(agendaSlot({...s,freq:7},1),'2025-01-31')
 assert.equal(agendaSlot({...s,freq:3},1),'2024-02-15')
 assert.equal(agendaSlot({...s,freq:2},1),'2024-02-07')
 s.freq=1;s.until='2024-02-04';s.pauses=[['2024-02-02','2024-02-03']]
 state=validate({rows:[],schedules:[s],reserve:0,limit:0})
 const k=ordinal('2024-02')
 assert.equal(active(k).length,3);assert.equal(sums(k).out,31.65)
 assert.equal(balances()[0],0)
 const key=active(k)[0].id,prev=structuredClone(state)
 agendaConfirm(state,key,9.99)
 assert.throws(()=>agendaConfirm(state,key,9.99));assert.equal(balances()[0],-9.99)
 assert.equal(active(k).length,3);assert.equal(sums(k).out,31.09)
 assert.equal(validate(JSON.parse(JSON.stringify(state))).rows.length,1)
 assert.throws(()=>checkClosed({...prev,closed:k},state));state=prev
 assert.equal(balances()[0],0)
 state.schedules[0].count=2;assert.equal(active(k).length,1)
 assert.throws(()=>agendaValidate({...state,schedules:[s,s]}))
 console.log('Agenda: frequências, pausa, limite, duplicidade, confirmação, histórico e saldo OK.')
}
