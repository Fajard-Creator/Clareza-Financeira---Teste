// Compare and write within one IndexedDB transaction to guard concurrent tabs.
let vaultConnection
async function vaultOpen(){
 if(vaultConnection)return vaultConnection
 return new Promise((resolve,reject)=>{
 const request=indexedDB.open('clareza-financeira',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('records')
 request.onerror=()=>reject(request.error)
 request.onsuccess=()=>{vaultConnection=request.result;resolve(vaultConnection)}
 })
}
async function vault(mode='read',value,copy){
 const conn=await vaultOpen()
 return new Promise((resolve,reject)=>{
 const t=conn.transaction('records',mode==='read'?'readonly':'readwrite'),s=t.objectStore('records')
 let result=null,conflict=false
 t.oncomplete=()=>resolve(result)
 t.onabort=()=>reject(conflict?Error('Dados alterados em outra aba. Recarregue antes de continuar.'):t.error||Error('Falha de armazenamento'))
 const get=s.get(mode==='copy'?'backup':'current')
 get.onsuccess=()=>{
 result=get.result??null
 if(mode==='read'||mode==='copy')return
 if(mode==='migrate'){if(result===null){s.put(value,'current');if(copy)s.put(copy,'backup');result=value}return}
 if(result!==saved){conflict=true;t.abort();return}
 if(mode==='erase'){s.clear();return}
 if(copy)s.put(copy,'backup');else s.delete('backup')
 s.put(value,'current')
 }
 })
}
function vaultNotify(){try{localStorage.setItem(db+'_revision',id())}catch{}}
