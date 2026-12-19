let session=null,refreshing=null,generation=0
const bucket='/storage/v1/object/kitchen-receipts/'
const validConfig=()=>/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(PROJECT_URL)&&/^sb_publishable_[\w-]+$/.test(PUBLISHABLE_KEY)
async function request(path,options={},auth=true){
 if(!navigator.onLine)throw Error('Offline. Reconnect and try again.')
 if(auth){
 if(!session)throw Error('Please sign in again.')
 if(session.expires_at*1000<Date.now()+60000){
 const g=generation
 refreshing??=request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})},false).then(s=>{if(g===generation)session=s}).finally(()=>refreshing=null)
 await refreshing
 if(g!==generation)throw Error('Session ended.')
 }}
 const headers={apikey:PUBLISHABLE_KEY,'Content-Type':'application/json',...options.headers}
 if(auth)headers.Authorization='Bearer '+session.access_token
 let r=await fetch(PROJECT_URL+path,{...options,headers,cache:'no-store',referrerPolicy:'no-referrer'})
 if(!r.ok){let e=await r.json().catch(()=>({}));throw Error(e.message||e.msg||e.error_description||'Request failed. Check the connection and retry.')}
 if(options.binary)return r.blob()
 let body=await r.text();return body?JSON.parse(body):null
}
async function api(path,body,type){
 if(path==='/file'){
 const id=uid()
 if(!['application/pdf','image/jpeg','image/png','image/webp'].includes(type))throw Error('Choose a PDF, JPEG, PNG or WebP file.')
 await request(bucket+id,{method:'POST',headers:{'Content-Type':type},body});return {id}}
 if(body){
 const {version,data}=JSON.parse(body)
 data.settings.name='ASHA KITCHEN'
 const revision=accessLevel==='manager'?await teamCall('save',{version,data}):await request('/rest/v1/rpc/kitchen_save',{method:'POST',body:JSON.stringify({expected:version,payload:data})})
 if(revision!==version+1)throw Error('Save not confirmed. Reload to check the latest records.')
 return {version:revision}}
 return teamCall('read')
}
async function openReceipt(f){
 try{if(!/^[a-f0-9-]{36}$/.test(f.id))throw Error('Invalid file reference')
 const blob=await request('/storage/v1/object/authenticated/kitchen-receipts/'+f.id,{binary:true})
 const url=URL.createObjectURL(blob)
 dialog(f.name,'<a class="button" href="'+url+'" download="'+esc(f.name)+'.'+(blob.type.split('/')[1]||'pdf')+'">Download file</a>'+(blob.type.startsWith('image/')?'<img alt="Receipt" style="max-width:100%" src="'+url+'">':''))
 setTimeout(()=>URL.revokeObjectURL(url),300000)
 }catch(e){alert(e.message)}
}
function login(){
 closeForm();accessLevel="blocked";canFiles=false;cloudStatus("");D=undefined;V=undefined;actions=[];page=0;homePane=0;filter='All';q=''
 $('root').innerHTML='<main class="auth-main" style="min-height:100dvh"><div class="auth-card panel"><div class="brand"><span class="brand-mark">A</span><strong>ASHA KITCHEN</strong></div><h2>Sign in</h2>'+(validConfig()?'<form id="auth" class="stack">'+field('Email','email','','email','autocomplete="username" required')+field('Password','password','','password','autocomplete="current-password" required')+'<button id="enter" class="button">Sign in</button><div id="message" role="alert"></div></form>':'<p>Cloud connection needs setup. Follow the setup guide before publishing.</p>')+'</div></main>'
 if(!$('auth'))return
 $('auth').onsubmit=async e=>{e.preventDefault();$('enter').disabled=true;$('message').textContent='Signing in…'
 try{let s=await request('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:$('email').value.trim(),password:$('password').value})},false)
 session=s;generation++;let r=await api('/data');accessLevel=r.level;canFiles=r.receipts;D=r.data;V=r.version;render()
 }catch(e){session=null;$('message').textContent=e.message;$('enter').disabled=false}}
}
async function logout(){
 const token=session?.access_token;generation++;session=null;login()
 if(token)try{await request('/auth/v1/logout?scope=local',{method:'POST',headers:{Authorization:'Bearer '+token}},false)}catch{}
}
function cloudStatus(s){const node=$('connection');if(node){node.hidden=!s;node.textContent=s}}
async function refreshCloud(){
 if(!session||!D||document.hidden||busy)return
 const original=V,g=generation
 try{
 const rights=await teamCall('access')
 if(g!==generation)return
 if(rights.level!==accessLevel||rights.receipts!==canFiles){await logout();cloudStatus('Your access changed. Sign in again.');return}
 if($('entry'))return
 let r=await api('/data')
 if(g===generation&&original===V&&!$('entry')&&!busy&&r.level===accessLevel&&r.receipts===canFiles){if(r.version>V){D=r.data;V=r.version;render()}cloudStatus('')}
 }catch(e){if(g===generation)cloudStatus('Could not refresh. '+e.message)}
}
function importBook(){
 dialog('Transfer laptop records','<p>Choose the transfer file from your laptop. This works only before the first cloud save.</p><input name="transfer" type="file" required accept=".json"><p id="progress"></p>',async x=>{
 if(V!==0)throw Error('This cloud database is already in use. Nothing was replaced.')
 const pack=JSON.parse(await x.transfer.text()),d=pack.records
 if(pack.format!=='asha-transfer-1'||!d?.settings||!['orders','customers','goals','expenses','materials','menu','files'].every(k=>Array.isArray(d[k])))throw Error('Choose a valid transfer file.')
 if(!confirm('Import '+d.orders.length+' orders, '+d.expenses.length+' expenses and '+d.files.length+' documents?'))return
 d.settings.name='ASHA KITCHEN'
 for(const [i,f] of d.files.entries()){
 $('progress').textContent='Uploading receipt '+(i+1)+' of '+d.files.length
 const file=pack.attachments[f.id];if(!file)throw Error('Missing receipt. No ledger was imported.')
 const bytes=Uint8Array.from(atob(file.base64),c=>c.charCodeAt(0))
 f.id=(await api('/file',new Blob([bytes],{type:file.type}),file.type)).id
 }
 await commit(copy=>Object.assign(copy,d))
 },'Import records')
}
document.addEventListener('click',e=>{if(e.target.closest('[data-logout]')){e.preventDefault();if(!busy)logout()}})
window.addEventListener('online',refreshCloud)
window.addEventListener('offline',()=>cloudStatus('Offline. Reconnect before saving.'))
window.addEventListener('focus',refreshCloud)
document.addEventListener('visibilitychange',refreshCloud)
setInterval(refreshCloud,20000)

