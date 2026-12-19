const units=['Kg','Grams','Piece','Set','Plate','Litre','Portion','Fixed amount','Custom'];const statuses=['Draft','New','Confirmed','Preparing','Ready','Out for delivery','Delivered','Cancelled'];const methods=['Cash','UPI','Bank transfer','Mixed payment'];const sources=['Instagram','WhatsApp','Phone call','Direct customer','Referral','Other'];const ranges=['Today','Yesterday','This week','This month','Last month','This year','Custom'];const categories=['Rice','Chicken','Mutton','Egg','Fish','Special','Custom'];

let fullView=localStorage.getItem('asha-layout')==='full'
function switchView(){fullView=!fullView;localStorage.setItem('asha-layout',fullView?'full':'simple');go(0)}
function home(){
 const t=today(),m=summary([t,t]),pending=D.orders.filter(o=>active(o)&&o.status!=='Delivered').sort((a,b)=>(a.delivery||a.date).localeCompare(b.delivery||b.date)),unpaid=D.orders.filter(due)
 const tasks=[['New order','Choose dishes and make a bill',1,()=>editor()],['Add expense','Enter a purchase or shop bill',2,()=>editor('expense')],['Record payment','Enter money received',7,()=>payment()],['Find a bill','View, print or share a bill',3,()=>go(3)]]
 const cards=tasks.map(([name,detail,i,fn])=>'<button type="button" class="task"'+act(fn)+'><span>'+icon(i)+'</span><div><strong>'+name+'</strong><small>'+detail+'</small></div></button>').join('')
 return '<div class="welcome"><div><p>'+new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Kolkata'})+'</p><h1>What would you like to do?</h1></div>'+btn('How to use',help,'button secondary')+'</div><div class="taskgrid">'+cards+'</div><div class="section-title"><h2>Today</h2>'+btn(hide?'Show amounts':'Hide amounts',()=>{hide=!hide;render()})+'</div>'+grid(stat('Money received',amt(m.cash))+stat('Money spent',amt(m.spend))+stat('Cash left today',amt(m.cash-m.spend))+stat('Orders delivered',m.orders.length))+
 (mobileScreen.matches?'<div class="mobile-summary">'+btn('Full dashboard',switchView)+btn('Edit menu',()=>go(5))+'</div>':'<div class="two-col">'+panel('Orders to deliver',pending.slice(0,5).map(o=>row(o.name||o.number,(o.delivery||o.date)+' '+(o.time||'')+' · '+o.status+'\n'+o.lines.map(l=>l.name+' × '+l.qty+' '+l.unit).join(', '),amt(o.total),btn('View bill',()=>invoice(o))+btn('Mark delivered',()=>finishOrder(o),'button'))).join('')||empty('No orders waiting for delivery'),btn('All orders',()=>go(1)))+
 panel('Payments due',unpaid.slice(0,5).map(o=>row(o.name||'Walk-in',o.number,amt(due(o)),btn('Collect',()=>payment(o)))).join('')||empty('All payments are up to date'),btn('All payments',()=>go(7)))+'</div><div class="inline wrap easyfoot">'+btn('View full dashboard',switchView)+btn('Make a quotation',()=>editor('quote'))+btn('Edit food prices',()=>go(5))+'</div>')
}
function finishOrder(o){if(!active(o)||o.status==='Delivered')return;dialog('Mark as delivered?',row(o.name||o.number,o.number+' · '+(o.delivery||o.date)+' '+(o.time||''),amt(o.total))+'<p>This adds the bill to sales. It does not change the payment balance.</p>',()=>commit(d=>{d.orders.find(x=>x.id===o.id).status='Delivered'}),'Yes, mark delivered')}
function help(){dialog('How to use ASHA KITCHEN',[
 ['Take an order','Tap New order. Choose a dish, enter the quantity and check the total. Save the order to see the bill.'],
 ['Finish a delivery','Open Deliveries or Orders and tap Mark delivered when the food reaches the customer.'],
 ['Record money received','If you already entered the amount on the order, it is saved. For a later payment, tap Collect next to the customer.'],
 ['Record a purchase','Tap Add expense. Pick a material, enter its quantity and price, then save.'],
 ['Find an old bill','Tap Find a bill and search by name or bill number. Tap Preview to print or share it.']
 ].map(([a,b])=>'<div class="how"><strong>'+a+'</strong><p>'+b+'</p></div>').join('')+btn('Back to Home',closeForm,'button'))}
function optionsGroup(title,body){return '<details class="options"><summary>'+title+'</summary><div>'+body+'</div></details>'}
function simpleNav(){return [0,1,2,7,3,5].map(i=>'<button type="button" class="nav-item '+(page===i?'active':'')+'"'+act(()=>go(i))+'>'+icon(i)+'<span>'+['Home','Orders','Expenses','Bills','Reports','Food menu','Customers','Payments'][i]+'</span></button>').join('')+btn('More options',more,'nav-item',14)}
function more(){dialog('More options',(accessLevel==='owner'?btn('Manage users',manageUsers,'button',6):'')+'<div class="quick-sheet">'+pages.map((name,i)=>btn(i===0?'Home':name,()=>go(i),'',i)).join('')+'</div>'+btn(fullView?'Use simple home':'Use full dashboard',switchView,'button secondary')+'<a class="button secondary" target="_top" href="#" data-logout>Sign out</a>')}
function changeTheme(){theme(document.documentElement.dataset.theme==='dark'?'Light':'Dark');render()}

const mobileScreen=typeof matchMedia==='function'?matchMedia('(max-width: 760px)'):{matches:false}
let homePane=0,deliveryPage=0
function lastBill(d){
 return d.orders.reduce((n,o)=>Math.max(n,Number(/^ASHA-\d{4}-(\d+)$/.exec(o.number)?.[1]||0)),Math.max(d.orders.length,Number(d.lastBillNumber)||0))
}
function deleteButton(o){
 return accessLevel==='owner'?btn(o.status==='Quotation'?'Delete quote':'Delete order',()=>removeOrder(o),'button secondary small remove-order'):''
}
function removeOrder(o){
 if(accessLevel!=='owner')return
 const label=o.status==='Quotation'?'quote':'order',linked=D.expenses.filter(e=>e.order===o.id)
 dialog('Delete this '+label+'?',row(o.number,o.name,amt(o.total))+
 (o.payments.length?'<p>This will remove '+o.payments.length+' payment or refund entries. Net cash recorded for this order is '+rs(paid(o))+'. No money will be refunded.</p>':'')+
 (o.status==='Delivered'?'<p>Sales will decrease by '+rs(net(o))+'.</p>':'')+
 (linked.length?'<p>Linked expenses of '+rs(sum(linked,e=>e.total))+' will stay in Expenses.</p>':'')+
 '<p>This cannot be undone. To keep the payment history, close this window and change the order status instead.</p>'+
 '<label class="check-row"><input type="checkbox" required name="confirmDelete"> I want to delete '+esc(o.number)+'</label>',()=>commit(d=>{
 if(accessLevel!=='owner'||!o.id||d.orders.filter(x=>x.id===o.id).length!==1)throw Error('Cannot delete this order. Refresh and try again.')
 d.lastBillNumber=lastBill(d)
 d.orders=d.orders.filter(x=>x.id!==o.id)
 for(const e of d.expenses)if(e.order===o.id)e.order=''
 }),'Delete permanently')
}
function deliveryButton(o){return active(o)&&o.status!=='Delivered'?btn('Mark delivered',()=>finishOrder(o),'button deliver'):''}
function deliveryQueue(){return D.orders.filter(o=>active(o)&&o.status!=='Delivered').sort((a,b)=>((a.delivery||a.date)+' '+(a.time||'')).localeCompare((b.delivery||b.date)+' '+(b.time||'')))}
function changePane(n){homePane=n;deliveryPage=0;render();window.scrollTo?.(0,0)}
function paneNav(labels){return '<nav class="pane-nav" aria-label="Home sections">'+labels.map((label,i)=>'<button type="button" aria-pressed="'+(homePane===i)+'"'+act(()=>changePane(i))+'>'+esc(label)+'</button>').join('')+'</nav>'}
function deliveries(limit=4,preview=false){
 const orders=deliveryQueue(),max=Math.max(0,Math.ceil(orders.length/limit)-1)
 deliveryPage=Math.min(max,deliveryPage)
 const offset=preview?0:deliveryPage*limit
 let cards=orders.slice(offset,offset+limit).map(o=>'<article class="delivery"><div class="delivery-top"><strong>'+esc(o.name||'Walk-in')+'</strong><b>'+amt(o.total)+'</b></div><small>'+esc(o.number)+' · '+esc(o.status)+'</small><p>'+esc(o.delivery?(o.delivery===today()?'Today':o.delivery)+' '+(o.time||''):'No delivery date')+'</p><div class="delivery-actions">'+btn('View bill',()=>invoice(o))+deliveryButton(o)+'</div></article>').join('')
 if(!preview&&max)cards+='<div class="pager">'+(deliveryPage?btn('Previous',()=>{deliveryPage--;render();window.scrollTo?.(0,0)}):'')+'<span>'+(deliveryPage+1)+' of '+(max+1)+'</span>'+(deliveryPage<max?btn('Next',()=>{deliveryPage++;render();window.scrollTo?.(0,0)}):'')+'</div>'
 return panel('Orders to deliver',cards||empty('No orders waiting for delivery'),preview&&orders.length>limit?btn('View all',()=>changePane(1)):btn('New order',()=>editor()))
}
function homeScreen(){
 const count=deliveryQueue().length
 if(!fullView&&!mobileScreen.matches)return home()
 let nav=paneNav([fullView?'Overview':'Home','Deliveries'+(count?' ('+count+')':''),fullView?'Activity':'Payments'])
 if(homePane===1)return nav+deliveries(mobileScreen.matches?3:5)
 if(homePane===2){
 if(!fullView)return nav+panel('Payments due',D.orders.filter(due).map(o=>row(o.name||'Walk-in',o.number,amt(due(o)),btn('Collect',()=>payment(o)))).join('')||empty('All payments are up to date'),btn('Payments',()=>go(7)))
 const t=today(),month=summary([t.slice(0,7)+'-01',t])
 return nav+panel('This month',grid(stat('Sales',amt(month.sales))+stat('Expenses',amt(month.spend))+stat('Estimated profit',amt(month.profit))+stat('Cash surplus',amt(month.cash-month.spend))))+panel('Recent activity' ,[...D.orders,...D.expenses].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8).map(o=>row(o.name||o.number||'Purchase',o.date+' · '+(o.status||'Expense'),amt(o.total))).join('')||empty('No activity yet'),btn('Reports',()=>go(4)))+chart()
 }
 if(!fullView)return nav+home()
 return nav+dashboard()
}
function setupSteps(lines,exp,quote){
 const form=$('entry')
 if(!form.querySelector)return
 const stages=[...form.querySelectorAll('.edit-stage')],footer=form.querySelector('.entry-footer')
 let index=0
 const stepNames=[exp?'Purchases':'Dishes','Quantity & price',exp?'Receipt':quote?'Event details':'Payment']
 const next=document.createElement('button'),back=document.createElement('button'),controls=document.createElement('div'),heading=document.createElement('div')
 controls.className='step-nav';heading.className='step-title';heading.setAttribute('aria-live','polite')
 form.prepend(heading);footer.append(controls);back.type=next.type='button';back.className='button secondary';next.className='button';back.textContent='Back';controls.append(back,next,$('save'))
 function show(i){
 index=i;form.classList.toggle('step-form',mobileScreen.matches)
 stages.forEach((el,j)=>el.hidden=mobileScreen.matches&&j!==index)
 back.hidden=!mobileScreen.matches||!i;next.hidden=!mobileScreen.matches||i===2;$('save').hidden=mobileScreen.matches&&i!==2
 heading.hidden=!mobileScreen.matches
 heading.textContent='Step '+(i+1)+' of 3 · '+stepNames[i]
 next.textContent=i===0?'Review items':'Continue'
 $('err').textContent=''
 if(i===2)$('recap').textContent=lines.map(l=>l.name+' × '+l.qty+' '+l.unit).join(' · ')
 form.closest('.modal-body').scrollTop=0
 }
 function advance(){
 if(!lines.length){$('err').textContent='Choose an item first.';$('err').scrollIntoView({block:'nearest'});return}
 for(let el of stages[index].querySelectorAll('input,select'))if(!el.reportValidity())return
 if(index===1&&lines.some(l=>!(l.qty>0&&l.price>0))){$('err').textContent='Enter a quantity and price for each item.';$('err').scrollIntoView({block:'nearest'});return}
 show(index+1)
 }
 next.onclick=advance;back.onclick=()=>show(index-1)
 form.addEventListener('submit',e=>{if(mobileScreen.matches&&index<2){e.preventDefault();e.stopImmediatePropagation();advance()}},true)
 form.addEventListener('invalid',e=>{let section=stages.indexOf(e.target.closest('.edit-stage'));if(section>=0&&section!==index)show(section);let group=e.target.closest('details');if(group)group.open=true},true)
 const resize=()=>{if(form.isConnected)show(index);else mobileScreen.removeEventListener('change',resize)}
 mobileScreen.addEventListener?.('change',resize);show(0)
}
mobileScreen.addEventListener?.('change',()=>{if(D&&!$('entry'))render()})


let D,V,page=0,range='This month',start='',end='',compact=false,hide=false,busy=false,actions=[],q='',filter='All'
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),uid=()=>crypto.randomUUID(),today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10),shift=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),sum=(xs,f)=>xs.reduce((s,x)=>s+Number(f(x)),0),rs=n=>'₹'+(n/100).toLocaleString('en-IN',{maximumFractionDigits:2}),amt=n=>'<span class="amount">'+rs(n)+'</span>',p=x=>Math.round(Number(x||0)*100),paid=o=>sum(o.payments,x=>x.amount),active=o=>!['Draft','Quotation','Cancelled'].includes(o.status),due=o=>active(o)?Math.max(0,o.total-paid(o)-refunds(o)):0,refunds=o=>sum(o.payments,x=>Math.max(0,-x.amount)),net=o=>o.total?Math.round((o.total-o.tax)*(1-refunds(o)/o.total)):0
const pages=['Overview','Orders','Expenses','Bills & Receipts','Analytics','Menu','Customers','Payments','Recipe Costing','Business Goals','Settings']
const paths=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M5 5h14v16H5z M9 3h6v4H9z M9 12h6M9 16h4','M20 8H4a2 2 0 0 1 0-4h14v4M2 6v13h19V8M21 12h-6v4h6','M5 3h10l4 4v14H5z M14 3v6h5M9 13h6M9 17h5','M3 3v18h18M7 16v-5m5 5V5m5 11V8','M4 3v6q3 5 6 0V3M7 3v18M19 21V3q-6 3-4 11h4','M16 21v-2q0-5-7-5t-7 5v2M9 3a4 4 0 1 0 .01 0M17 5q5 4 0 7M18 15q4 1 4 6','M2 5h20v14H2z M2 10h20M6 15h4','M5 2h14v20H5z M8 6h8M9 11h.1M15 11h.1M9 16h.1M15 16h.1','M12 2a10 10 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0M12 12l9-9','M3 6h6m4 0h8M3 12h11m4 0h3M3 18h4m4 0h10M9 4v4h4V4zM14 10v4h4v-4zM7 16v4h4v-4z','M12 4v16M4 12h16','M3 12q9-14 18 0-9 14-18 0M12 9a3 3 0 1 0 .01 0','M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12','M5 12h.1M12 12h.1M19 12h.1','M3 5h18v14H3z M9 5v14','M4 5h16v16H4z M4 10h16M8 3v4M16 3v4','M6 6l12 12M18 6 6 18']
const icon=i=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>',act=fn=>' data-a="'+(actions.push(fn)-1)+'"',btn=(t,f,c='button secondary small',i)=>'<button type="button" class="'+c+'"'+act(f)+' aria-label="'+esc(t||'Control')+'">'+(i==null?'':icon(i))+esc(t)+'</button>',panel=(title,body,extra='')=>'<section class="panel"><div class="panel-head"><h3>'+esc(title)+'</h3>'+extra+'</div>'+body+'</section>',row=(t,s,v='',a='')=>'<div class="row-item"><div><strong>'+esc(t)+'</strong><small>'+esc(s)+'</small></div><b>'+v+'</b><div class="inline">'+a+'</div></div>',empty=t=>'<div class="empty"><div class="empty-icon">'+icon(1)+'</div><strong>'+esc(t)+'</strong></div>',stat=(l,v)=>'<div class="stat"><div class="stat-top">'+l+'</div><strong>'+v+'</strong></div>',grid=s=>'<div class="stats-grid">'+s+'</div>',field=(l,k,v='',type='text',attrs='')=>'<label class="field"><span>'+esc(l)+'</span><input name="'+k+'" id="'+k+'" type="'+type+'" value="'+esc(v)+'" '+(type==='number'?'min="0" step="0.01" ':'')+attrs+'></label>',sel=(l,k,opts,v)=>'<label class="field"><span>'+esc(l)+'</span><select name="'+k+'" id="'+k+'">'+opts.map(x=>{let [a,b]=Array.isArray(x)?x:[x,x];return '<option value="'+esc(a)+'" '+(a===v?'selected':'')+'>'+esc(b)+'</option>'}).join('')+'</select></label>',formgrid=s=>'<div class="form-grid">'+s+'</div>'
document.addEventListener('click',e=>{let el=e.target.closest('[data-a]');if(el&&!busy)actions[el.dataset.a]()})
function closeForm(){$('overlay').innerHTML='';document.body.style.overflow=''}
function dialog(title,html,save,label='Save'){document.body.style.overflow='hidden';$('overlay').innerHTML='<div class="modal-shade"><section class="modal" role="dialog" aria-modal="true"><header><h2>'+esc(title)+'</h2>'+btn('Close',closeForm)+'</header><div class="modal-body"><form id="entry" class="stack">'+html+'<div class="notice error" id="err"></div>'+(save?'<div class="entry-footer">'+(html.includes('id="catalog"')?'<div class="grand" id="total"></div>':'')+'<button class="button" id="save">'+label+'</button></div>':'')+'</form></div></section></div>'; $('entry').onsubmit=async e=>{e.preventDefault();if(busy||!save)return;busy=true;$('save').disabled=true;try{await save(Object.fromEntries(new FormData(e.target)))}catch(err){if($('err')){$('err').textContent=err.message;$('err').scrollIntoView()}else alert(err.message)}finally{busy=false;if($('save'))$('save').disabled=false}}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy)closeForm()})
async function commit(fn){const g=generation;let copy=structuredClone(D);fn(copy);let out=await api('/data',JSON.stringify({version:V,data:copy}));if(g!==generation)return;V=out.version;D=copy;closeForm();render();let t=document.createElement('div');t.className='toast';t.textContent='Saved';document.body.append(t);setTimeout(()=>t.remove(),1800)}
function go(n){closeForm();homePane=0;deliveryPage=0;page=n;q='';filter='All';render();scrollTo(0,0)}
function theme(v){localStorage.setItem('asha-mode',v);document.documentElement.dataset.theme=(v==='Dark'||v==='System'&&matchMedia('(prefers-color-scheme:dark)').matches)?'dark':'light'}
theme(localStorage.getItem('asha-mode')||'Light')
function dates(){let t=today(),first=t.slice(0,7)+'-01',last=shift(first,-1);return {'Today':[t,t],'Yesterday':[shift(t,-1),shift(t,-1)],'This week':[shift(t,-((new Date(t).getUTCDay()+6)%7)),t],'This month':[first,t],'Last month':[last.slice(0,7)+'-01',last],'This year':[t.slice(0,4)+'-01-01',t],'Custom':[start||t,end||t]}[range]}
function summary([a,b]){const inside=d=>d>=a&&d<=b,orders=D.orders.filter(o=>o.status==='Delivered'&&inside(o.date)),costs=D.expenses.filter(e=>inside(e.date)),sales=sum(orders,net),spend=sum(costs,e=>e.total),cash=sum(D.orders.flatMap(o=>o.payments).filter(x=>inside(x.date)),x=>x.amount);return {orders,costs,sales,spend,cash,profit:sales-spend}}
function rangeBtn(){return btn(range,()=>{dialog('Reporting period',sel('Period','period',ranges,range)+formgrid(field('From','from',dates()[0],'date')+field('To','to',dates()[1],'date')),x=>{if(x.period==='Custom'&&(!x.from||!x.to||x.from>x.to))throw Error('Choose a valid date range');range=x.period;start=x.from;end=x.to;closeForm();render()},'Apply')},'button secondary',16)}
function chart(){let [a,b]=dates(),days=1+(Date.parse(b)-Date.parse(a))/86400000,step=Math.ceil(days/10),rows=[];for(let i=0;i<days;i+=step){let d=shift(a,i);rows.push({d,...summary([d,shift(a,Math.min(days-1,i+step-1))])})}let max=Math.max(1,...rows.flatMap(r=>[r.sales,r.spend]));return panel('Sales and expenses',max===1?empty('No sales or expenses in this period'):'<div class="chart-bars">'+rows.map(r=>'<div class="bars" title="'+r.d+' · '+rs(r.sales)+' / '+rs(r.spend)+'"><i style="height:'+r.sales/max*100+'%"></i><i style="height:'+r.spend/max*100+'%"></i></div>').join('')+'</div><div class="ticks">'+rows.map(r=>'<span>'+r.d.slice(8)+'</span>').join('')+'</div>','<span class="legend"><i></i>Sales <i></i>Expenses</span>')}
function quick(){dialog('Quick add','<div class="quick-sheet">'+['New order','Add expense','Quotation','Record payment','Upload receipt','Add food item'].map((t,i)=>i===4&&!canFiles?'':btn(t,[()=>editor(),()=>editor('expense'),()=>editor('quote'),()=>payment(),receipt,()=>food()][i],'',[1,2,3,7,3,5][i])).join('')+'</div>')}
function dashboard(){let m=summary(dates()),t=today(),day=summary([t,t]),month=summary([t.slice(0,7)+'-01',t]),[a,b]=dates(),prev=summary([shift(a,-1-(Date.parse(b)-Date.parse(a))/86400000),shift(a,-1)]),h=new Date(Date.now()+19800000).getUTCHours(),pending=sum(D.orders,due)
return '<div class="welcome"><div><p>'+new Date().toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',weekday:'long',day:'numeric',month:'long',year:'numeric'})+'</p><h1>Good '+(h<12?'morning':h<17?'afternoon':'evening')+', ASHA</h1></div>'+rangeBtn()+'</div><div class="overview-top"><section class="profit-card"><div class="profit-top">Estimated net profit'+btn(hide?'Show':'Hide',()=>{hide=!hide;render()},'privacy-toggle')+'</div><div class="profit-amount">'+amt(m.profit)+'</div><div class="profit-change">'+(prev.profit?'<span class="amount">'+((m.profit-prev.profit)/Math.abs(prev.profit)*100).toFixed(1)+'%</span> vs previous period':'No previous profit to compare')+'</div><div class="profit-divider"></div><div class="profit-grid"><div><span>Sales</span><strong>'+amt(m.sales)+'</strong></div><div><span>Expenses</span><strong>'+amt(m.spend)+'</strong></div><div><span>Margin</span><strong class="amount">'+(m.sales?(100*m.profit/m.sales).toFixed(1)+'%':'—')+'</strong></div></div><p class="profit-note">Delivered sales less recorded purchases and expenses</p></section><section class="panel actions-panel"><h3>Quick actions</h3><div class="quick-grid">'+['New order','Expense','Invoice','Reports'].map((v,i)=>'<button'+act([()=>editor(),()=>editor('expense'),()=>go(3),()=>go(4)][i])+'><span>'+icon([11,2,3,4][i])+'</span>'+v+'</button>').join('')+'</div><div class="cash-mini"><span>Pending payments · all orders</span><strong>'+amt(pending)+'</strong></div></section></div>'+(mobileScreen.matches?'<div class="mobile-summary">'+btn('Orders to deliver ('+deliveryQueue().length+')',()=>changePane(1),'button secondary')+btn('See reports',()=>go(4))+'</div>':'<div class="two-col">'+deliveries(3,true)+panel('Today',grid(stat('Sales',amt(day.sales))+stat('Expenses',amt(day.spend))+stat('Estimated profit',amt(day.profit))+stat('Delivered orders',day.orders.length)),btn('Reports',()=>go(4)))+'</div>')}
function render(){actions=[];if(['viewer','delivery'].includes(accessLevel))return limitedHome();let brand='<div class="brand"><span class="brand-mark">A</span><div><strong>ASHA KITCHEN</strong><small>A Taste of Home</small></div></div>',nav=fullView?pages.map((n,i)=>'<button class="nav-item '+(i===page?'active':'')+'" title="'+n+'"'+act(()=>go(i))+'>'+icon(i)+'<span>'+n+'</span></button>').join(''):simpleNav()
$('root').innerHTML='<div class="app '+(compact?'compact ':'')+(hide?'hidden-money':'')+'"><aside class="sidebar">'+brand+'<nav>'+nav+'</nav><div class="side-foot">'+btn('Collapse',()=>{compact=!compact;render()},'nav-item',15)+'<a class="nav-item" target="_top" href="#" data-logout>Sign out</a></div></aside><main class="main"><header class="topbar"><div class="mobile-brand">'+brand+'</div><div class="desktop-crumb">ASHA KITCHEN <span>/</span>'+(page?pages[page]:fullView?'Overview':'Home')+'</div><div class="top-actions">'+btn(document.documentElement.dataset.theme==='dark'?'Light mode':'Dark mode',changeTheme,'toggle-mode')+btn('Settings',()=>go(10),'button secondary')+btn(fullView?'Simple home':'Full dashboard',switchView,'button')+'</div></header><div class="page-content">'+(page?section():homeScreen())+'</div></main><nav class="bottom-nav">'+['Home','Orders','Add','Analytics','More'].map((n,i)=>'<button class="'+(i===2?'quick-center':page===[0,1,-1,4,-2][i]?'selected':'')+'"'+act([()=>go(0),()=>go(1),quick,()=>go(4),more][i])+'>'+icon([0,1,11,4,14][i])+'<span>'+n+'</span></button>').join('')+'</nav></div>'
if($('query'))$('query').oninput=e=>{q=e.target.value.toLowerCase();$('records').innerHTML=listing()}
if($('filter'))$('filter').onchange=e=>{filter=e.target.value;$('records').innerHTML=listing()}}
function section(){let add=[null,()=>editor(),()=>editor('expense'),canFiles?receipt:null,rangeBtn,()=>food(),()=>person(),()=>payment(),null,()=>goal(),null][page],label=['','New order','Add expense','Upload receipt','','Add dish','Add customer','Record payment','','New goal'][page],head='<div class="page-heading"><h1>'+pages[page]+'</h1><div class="inline">'+(page===4?rangeBtn():add?btn(label,add,'button',11):'')+([1,3].includes(page)?btn('Quotation',()=>editor('quote')):'')+'</div></div>'
if(page===4)return head+analytics()
if(page===10)return head+panel('Account',row(roleNames[accessLevel],session?.user?.email||'','',btn('Change password',passwordForm))+(accessLevel==='owner'?row('Users and access','Add users, choose roles or block access.','',btn('Manage users',manageUsers,'button',6)):''))+panel('Business profile',row('Home screen',fullView?'Full dashboard':'Simple home','',btn(fullView?'Use simple home':'Use full dashboard',switchView))+row(D.settings.name,D.settings.address+' · '+D.settings.phone,'',accessLevel==='owner'?btn('Edit',settings):'')+row('Theme',localStorage.getItem('asha-mode')||'Light','',['Light','Dark','System'].map(t=>btn(t,()=>{theme(t);render()})).join(''))+row('Financial privacy',hide?'Hidden':'Visible','',btn('Toggle',()=>{hide=!hide;render()}))+(accessLevel==='owner'&&V===0?row('Move laptop records','Available before the first cloud save','',btn('Import',importBook)):'')+row('Data backup','Includes records and file references. Download attachments separately.','',btn('Export JSON',()=>download(JSON.stringify(D,null,2),'asha-'+today()+'.json')))+'<a href="#" data-logout target="_top" class="button secondary">Sign out</a>')
let opts=page===1?['All',...statuses,'Quotation']:page===5?['All',...new Set(D.menu.map(m=>m.category))]:page===3?['All','Invoices','Quotations','Uploads']:null
return head+(page===7?grid(stat('Collected',amt(sum(D.orders,paid)))+stat('Outstanding',amt(sum(D.orders,due)))):'')+'<div class="filters"><div class="search"><input id="query" placeholder="Search '+pages[page].toLowerCase()+'" value="'+esc(q)+'"></div>'+(opts?sel('Filter','filter',opts,filter):'')+([1,2].includes(page)?rangeBtn():'')+'</div><div id="records">'+listing()+'</div>'}
function listing(){let match=x=>JSON.stringify(x).toLowerCase().includes(q),[a,b]=dates(),orders=D.orders.filter(match),list=''
if(page===1)list=orders.filter(o=>o.date>=a&&o.date<=b&&(filter==='All'||filter===o.status)).map(o=>row(o.name||'Walk-in',o.number+' · '+o.status+' · '+(o.delivery||o.date)+' '+o.time+'\n'+o.lines.map(l=>l.name+' × '+l.qty).join(', ')+'\nBalance '+rs(due(o))+' · Linked costs '+rs(sum(D.expenses.filter(e=>e.order===o.id),e=>e.total)),amt(o.total),deliveryButton(o)+btn('Open',()=>invoice(o))+btn('Edit',()=>editor(o.status==='Quotation'?'quote':'order',o))+btn('Duplicate',()=>editor('order',o,true))+deleteButton(o))).join('')
if(page===2)list=D.expenses.filter(match).filter(e=>e.date>=a&&e.date<=b).map(e=>row(e.name||'Purchase',e.date+' · '+e.method+'\n'+e.lines.map(l=>l.name+' × '+l.qty+' '+l.unit).join(', '),amt(e.total),btn('Edit',()=>editor('expense',e))+btn('Delete',()=>dialog('Delete this expense?',esc(e.name)+' '+rs(e.total),()=>commit(d=>d.expenses=d.expenses.filter(x=>x.id!==e.id)),'Confirm deletion')))).join('')
if(page===3)list=D.files.filter(match).filter(()=>['All','Uploads'].includes(filter)).map(f=>row(f.name,f.date+' · '+f.category,amt(f.total),btn('Open file',()=>openReceipt(f)))).join('')+orders.filter(o=>!['Draft','Cancelled'].includes(o.status)&&(filter==='All'||filter===(o.status==='Quotation'?'Quotations':'Invoices'))).map(o=>row(o.number,o.date+' · '+o.name+' · '+o.status,amt(o.total),btn('Preview',()=>invoice(o)))).join('')
if(page===5)return '<div class="menu-grid">'+D.menu.filter(match).filter(m=>filter==='All'||filter===m.category).map(m=>'<article class="menu-card"><div class="inline spread"><span class="badge">'+esc(m.category)+'</span>'+btn(m.fav?'★':'☆',()=>commit(d=>{d.menu.find(x=>x.id===m.id).fav=!m.fav}).catch(e=>alert(e.message)))+'</div><h3>'+esc(m.name)+'</h3><p>'+esc(m.description)+'</p><div class="price">'+(m.price?amt(m.price):'Custom')+' <small>/ '+esc(m.unit)+'</small></div><div class="inline spread"><small>'+(m.off?'Unavailable':'Available')+'</small>'+btn('Edit',()=>food(m))+'</div></article>').join('')+'</div>'
if(page===6)list=D.customers.filter(match).map(c=>{let os=D.orders.filter(o=>o.customer===c.id);return row(c.name,c.phone+' · '+c.address+'\n'+os.length+' orders · Balance '+rs(sum(os,due)),amt(sum(os.filter(o=>o.status==='Delivered'),net)),btn('Edit',()=>person(c))+(os.length?btn('Reorder',()=>editor('order',os[0],true)):''))}).join('')
if(page===7)return panel('Unpaid orders',orders.filter(due).map(o=>row(o.number,o.name,amt(due(o)),btn('Collect',()=>payment(o)))).join('')||empty('No outstanding balances'))+panel('Payment history',orders.flatMap(o=>o.payments.map(x=>row(o.name||o.number,x.date+' · '+x.method+' · '+o.number,amt(x.amount),btn('Bill',()=>invoice(o))))).join('')||empty('No payments recorded'))
if(page===8)list=D.menu.filter(match).map(m=>{let cost=recipeCost(m),margin=m.price?100*(1-cost/m.price):0;return row(m.name,cost==null?'Add a recipe or preparation cost':'Cost '+rs(cost)+' · Profit '+rs(m.price-cost)+' · '+margin.toFixed(1)+'%\nSuggested price '+rs(Math.ceil(cost/(1-D.settings.margin/100)))+(margin<D.settings.margin?' · Below target':''),amt(m.price),btn('Recipe',()=>recipe(m)))}).join('')
if(page===9)list=D.goals.filter(match).map(g=>row(g.name,g.date+' · '+rs(Math.max(0,g.target-g.current))+' remaining',amt(g.current)+' / '+amt(g.target),btn('Update',()=>goal(g)))+'<div class="progress"><i style="width:'+Math.min(100,g.current/g.target*100)+'%"></i></div>').join('')
return panel(page===1||page===2?a+' – '+b:pages[page],list||empty('No matching records'))}
function upsert(d,k,o){let n=d[k].findIndex(x=>x.id===o.id);if(n<0)d[k].unshift(o);else d[k][n]=o}
function food(m={}){dialog('Food item',formgrid(field('Name','name',m.name,'text','required')+field('Category','category',m.category||'Custom','text','required')+field('Price ₹','price',(m.price||0)/100,'number','required')+sel('Unit','unit',units,m.unit)+field('Preparation cost ₹','cost',m.cost==null?'':m.cost/100,'number')+sel('Availability','availability',['Available','Unavailable'],m.off?'Unavailable':'Available'))+field('Description','description',m.description)+(m.history||[]).map(h=>row(h.date,'Previous price',amt(h.price))).join(''),x=>commit(d=>upsert(d,'menu',{...m,...x,id:m.id||uid(),price:p(x.price),cost:x.cost?p(x.cost):null,off:x.availability==='Unavailable',history:m.id&&m.price!==p(x.price)?[{price:m.price,date:today()},...(m.history||[])]:m.history})))}
function goal(g={}){dialog('Business goal',field('Name','name',g.name,'text','required')+field('Target ₹','target',g.target/100||'','number','required')+field('Current ₹','current',g.current/100||0,'number')+field('Target date','date',g.date,'date'),x=>{if(!p(x.target))throw Error('Enter a target above zero');return commit(d=>upsert(d,'goals',{...x,id:g.id||uid(),target:p(x.target),current:p(x.current)}))})}
function person(c={}){dialog('Customer',field('Name','name',c.name,'text','required')+field('Phone','phone',c.phone,'tel')+field('Address','address',c.address)+field('Notes','notes',c.notes),x=>commit(d=>upsert(d,'customers',{...c,...x,id:c.id||uid()})))}
function settings(){let s=D.settings;dialog('Business settings',field('Business name','name','ASHA KITCHEN','text','readonly')+field('Contact','phone',s.phone)+field('Address','address',s.address)+field('Invoice footer','footer',s.footer)+field('Tax %','tax',s.tax,'number','max="100"')+field('Target margin %','margin',s.margin,'number','max="99"'),x=>commit(d=>d.settings={...x,tax:+x.tax,margin:+x.margin}))}
function last(name,unit){return D.expenses.slice().sort((a,b)=>b.date.localeCompare(a.date)).flatMap(e=>e.lines).find(l=>l.name===name&&l.unit===unit)?.price}
function recipeCost(m){if(!m.recipe)return m.cost;let n=m.recipe.over;for(let l of m.recipe.lines){let price=last(l.name,l.unit);if(price==null)return null;n+=Math.round(price*l.qty)}return n}
function recipe(m){let mats=D.materials;dialog('Recipe · '+m.name,'<p class="muted">Enter amounts per '+esc(m.unit)+'. Costs use the latest matching purchase prices.</p>'+field('Labour, packaging and gas ₹','over',(m.recipe?.over||0)/100,'number')+formgrid(mats.map((l,i)=>field(l.name+' ('+l.unit+')','i'+i,m.recipe?.lines.find(x=>x.name===l.name)?.qty||'','number')).join('')),x=>commit(d=>d.menu.find(a=>a.id===m.id).recipe={over:p(x.over),lines:mats.map((l,i)=>({...l,qty:+x['i'+i]})).filter(l=>l.qty>0)}))}
function editor(kind='order',o={},dup=false){let exp=kind==='expense',quote=kind==='quote',lines=structuredClone(o.lines||[]),payments=dup?[]:o.payments||[],catalog=exp?D.materials:D.menu.filter(m=>!m.off).sort((a,b)=>Number(!!b.fav)-Number(!!a.fav)),total=0,tax=0,subtotal=0,extras=0,discount=0
let extra=field('Date','date',dup?today():o.date||today(),'date','required')+(exp?sel('Link to order','order',[['','None'],...D.orders.filter(active).map(x=>[x.id,x.number+' '+x.name])],o.order)+sel('Paid by','method',methods,o.method):field('Phone','phone',o.phone,'tel')+field('Address','address',o.address)+field('Delivery time','time',o.time,'time')+sel('Order from','source',sources,o.source||'Direct customer'))+field('Notes','notes',o.notes)
let header=formgrid(field(exp?'Shop name (optional)':'Customer name (optional)','name',o.name)+(exp?'':field(quote?'Event date':'Delivery date','delivery',dup?'':o.delivery,'date')))
let charges=exp?'':optionsGroup('Delivery, packing and discount',formgrid(['Packing','Delivery fee','Extra charges','Discount'].map((k,i)=>field(k+' ₹','fee'+i,(o.fees?.[i]||0)/100,'number')).join('')))
let pay=exp&&!canFiles?'':exp?'<label class="field"><span>Attach a receipt (optional)</span><input id="photo" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"></label>':quote?formgrid(field('Guests','guests',o.guests,'number')+field('Valid until','valid',o.valid,'date')):sel('Order status','status',statuses,dup?'Confirmed':o.status||'Confirmed')+'<p class="muted">Choose Delivered when the customer has received the food.</p>'+formgrid(field('Money received now ₹','advance','','number','placeholder="0"')+sel('Paid by','method',methods,'UPI'))+btn('Paid in full',()=>{$('advance').value=Math.max(0,total-sum(payments,x=>Math.max(0,x.amount)))/100;calc()})
dialog(exp?'Add expense':quote?'Make a quotation':o.id&&!dup?'Edit order':'New order','<section class="edit-stage">'+header+'<h3 class="form-title">'+(exp?'What did you buy?':'Choose dishes')+'</h3><input id="find" placeholder="Search '+(exp?'ingredients':'dishes')+'"><div class="food-grid" id="catalog"></div><div class="inline"><input id="custom" placeholder="Other item name">'+btn('Add item',()=>{let name=$('custom').value.trim();if(name){add({name,unit:'Kg',price:0});$('custom').value=''}else $('custom').focus()})+'</div></section><section class="edit-stage"><div id="lines"></div></section><section class="edit-stage"><p class="muted" id="recap"></p>'+charges+pay+optionsGroup(exp?'Date, payment and order details':'Phone, address and other details',formgrid(extra))+'</section>',async x=>{
if(exp)lines.forEach((l,i)=>{l.name=$('itemName'+i).value.trim();l.unit=$('unit'+i).value.trim();if(!l.name||!l.unit)throw Error('Enter an item name and unit.');delete x['itemName'+i];x['unit'+i]=l.unit})
calc();if(!lines.length||lines.some(l=>l.qty<=0||l.price<=0))throw Error('Choose an item and enter its quantity and price.')
let id=dup?uid():o.id||uid(),obj={...x,id,lines,total},attachment
if(exp){let f=$('photo')?.files[0];if(f)attachment=await upload(f,x.name||f.name,x.date,total,id)}
else {let status=quote?'Quotation':x.status,advance=p(x.advance),fees=[0,1,2,3].map(i=>p(x['fee'+i]));if(discount>subtotal+extras)throw Error('Discount exceeds the bill.');if(advance&&['Cancelled','Draft'].includes(status))throw Error('Select a confirmed or delivered status first.');if(sum(payments,a=>Math.max(0,a.amount))+advance>total)throw Error('Payments exceed the total.');if(status==='Draft'&&payments.length)throw Error('A paid order cannot become a draft.');obj={...obj,fees,tax,subtotal,discount,extras,status,taxRate:o.taxRate??D.settings.tax,number:!dup&&o.number||'ASHA-'+today().slice(0,4)+'-'+String(lastBill(D)+1).padStart(4,'0'),payments:advance?[...payments,{amount:advance,method:x.method,date:today()}]:payments}}
await commit(d=>{if(exp){if(attachment)d.files.unshift(attachment);for(let l of lines)if(!d.materials.some(m=>m.name===l.name&&m.unit===l.unit))d.materials.push({name:l.name,unit:l.unit,category:'Other'})}
else if(x.phone||x.name){let c=d.customers.find(c=>x.phone?c.phone===x.phone:c.name===x.name&&!c.phone);obj.customer=c?.id||uid();upsert(d,'customers',{...c,id:obj.customer,name:x.name||c?.name||'',phone:x.phone,address:x.address||c?.address||''})}
upsert(d,exp?'expenses':'orders',obj)})
if(!exp&&obj.status!=='Draft')invoice(obj)
},exp?'Save expense':quote?'Save quotation':'Save and view bill')
function calc(){subtotal=sum(lines,l=>Math.round(l.qty*l.price));extras=exp?0:sum([0,1,2],i=>p($('fee'+i).value));discount=exp?0:p($('fee3').value);let base=Math.max(0,subtotal+extras-discount);tax=exp?0:Math.round(base*(o.taxRate??D.settings.tax)/100);total=base+tax;$('total').textContent=(mobileScreen.matches?lines.length+' items · ':'')+'Total '+rs(total)+(exp||quote?'':' · Due '+rs(Math.max(0,total-sum(payments,x=>Math.max(0,x.amount))-p($('advance').value))))}
function add(m){let l=lines.find(l=>l.name===m.name&&l.unit===m.unit);if(l)l.qty++;else lines.push({name:m.name,unit:m.unit,price:exp?last(m.name,m.unit)||0:m.price,qty:1,category:m.category||'Custom'});draw();tiles()}
function draw(){$('lines').innerHTML=lines.length?'<h3 class="form-title">Selected items</h3>'+(exp?'<p class="muted">Type any item name and unit, like Country eggs and Tray.</p><datalist id="expenseUnits">'+[...new Set([...units.filter(u=>u!=='Custom'),'Tray','Dozen','Packet','Box',...D.materials.map(m=>m.unit).filter(Boolean)])].map(u=>'<option value="'+esc(u)+'"></option>').join('')+'</datalist>':'')+lines.map((l,i)=>'<div class="bill-item">'+(exp?'<div style="grid-column:1/-1">'+field('Item name','itemName'+i,l.name,'text','required maxlength="120"')+'</div>':'')+'<strong>'+(exp?'Total':esc(l.name))+' · <span id="line'+i+'">'+rs(Math.round(l.price*l.qty))+'</span></strong>'+'<div class="stepbox">'+field('Quantity','qty'+i,l.qty,'number','required')+'<div>'+[-1,1].map(n=>btn(n<0?'−':'+',()=>{l.qty=Math.max(0,Math.round((+l.qty+n*(l.unit==='Kg'||l.unit==='Litre'?0.5:1))*100)/100);draw();tiles()})).join('')+'</div></div>'+(exp?field('Unit','unit'+i,l.unit,'text','list="expenseUnits" placeholder="Tray" required maxlength="40"'):sel('Unit','unit'+i,units,l.unit))+field('Price ₹','price'+i,l.price/100,'number','required')+btn('Remove',()=>{lines.splice(i,1);draw();tiles()})+(exp?field('Line total ₹','lt'+i,Math.round(l.price*l.qty)/100,'number'):'')+'</div>').join(''):'<p class="muted">Tap an item above to add it here.</p>';lines.forEach((l,i)=>{if(exp){$('itemName'+i).oninput=e=>{l.name=e.target.value};for(const k of ['itemName','unit']){$(k+i).onfocus=e=>e.target.select();$(k+i).onchange=tiles}}for(let key of ['qty','unit','price',...(exp?['lt']:[])])$(key+i).oninput=()=>{l.qty=+$('qty'+i).value;l.unit=$('unit'+i).value;if(key==='lt'&&l.qty)$('price'+i).value=Math.round(p($('lt'+i).value)/l.qty)/100;l.price=p($('price'+i).value);let n=Math.round(l.price*l.qty);if(exp&&key!=='lt')$('lt'+i).value=n/100;$('line'+i).textContent=rs(n);calc()}});calc()}
function tiles(){$('catalog').innerHTML=catalog.filter(m=>(m.name+' '+m.category).toLowerCase().includes($('find').value.toLowerCase())).map(m=>btn(m.name+' · '+(exp?m.unit:rs(m.price)+'/'+m.unit),()=>add(m),lines.some(l=>l.name===m.name&&l.unit===m.unit)?'food-card chosen':'food-card',11)).join('')||'<p class="muted">No match. Enter the item below.</p>'}
$('find').oninput=tiles;if(!exp)$('phone').oninput=()=>{let c=D.customers.find(c=>c.phone&&c.phone===$('phone').value);if(c){$('name').value=c.name;$('address').value=c.address}}
$('entry').oninput=calc;$('entry').onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();if(e.target.id==='custom')e.target.nextElementSibling.click()}};tiles();draw();setupSteps(lines,exp,quote)}
function invoice(o){let s=D.settings,quote=o.status==='Quotation',name=quote?'Quotation':o.status==='Cancelled'?'Cancelled order':'Invoice',text=s.name+' · '+name+' '+o.number+'\n'+o.lines.map(l=>l.name+' × '+l.qty+' '+l.unit+' = '+rs(Math.round(l.qty*l.price))).join('\n')+'\nTotal '+rs(o.total)+(quote?'':' · Due '+rs(due(o)))+'\n'+s.footer
dialog(name,'<div class="invoice-preview"><h1>'+esc(s.name)+'</h1><p>A Taste of Home · '+esc(s.phone)+'<br>'+esc(s.address)+'</p><h3>'+name+' '+esc(o.number)+'</h3><p>'+esc(o.date)+' · '+esc(o.name||'Walk-in')+' · '+esc(o.phone)+'<br>'+esc(o.address)+'<br>'+esc(o.delivery)+' '+esc(o.time)+(quote?'<br>Guests '+esc(o.guests)+' · Valid until '+esc(o.valid):'')+'</p><table><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Total</th></tr>'+o.lines.map(l=>'<tr><td>'+esc(l.name)+'</td><td>'+esc(l.qty)+' '+esc(l.unit)+'</td><td>'+rs(l.price)+'</td><td>'+rs(Math.round(l.price*l.qty))+'</td></tr>').join('')+'</table><p>Subtotal '+rs(o.subtotal)+' · Packaging '+rs(o.fees[0])+' · Delivery '+rs(o.fees[1])+' · Additional '+rs(o.fees[2])+'<br>Discount '+rs(o.discount)+' · Tax '+rs(o.tax)+'</p><h2>Total '+rs(o.total)+'</h2>'+(quote?'':'<p>Net paid '+rs(paid(o))+' · Refunded '+rs(refunds(o))+' · Balance '+rs(due(o))+'</p>')+'<p>'+esc(s.footer)+'</p></div><div class="inline wrap no-print">'+(accessLevel==='viewer'?'':deliveryButton(o))+btn('Print / Save PDF',()=>window.print(),'button')+btn('WhatsApp',()=>window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener'))+(accessLevel==='viewer'?'':quote?btn('Convert to order',()=>editor('order',{...o,status:'Confirmed'})):btn('Payment / refund',()=>payment(o)))+deleteButton(o)+'</div>')}
function payment(o){let os=D.orders.filter(x=>!['Draft','Quotation'].includes(x.status));if(!os.length)return dialog('Payments',empty('Save an order first')+btn('New order',()=>editor(),'button'));dialog('Record payment',sel('Order','oid',os.map(x=>[x.id,x.number+' · '+x.name+' · Due '+rs(due(x))]),o?.id)+sel('Type','kind',['Payment','Refund'])+field('Amount ₹','value',o?due(o)/100:'','number','required')+sel('Method','method',methods,'UPI')+field('Date','date',today(),'date','required'),x=>commit(d=>{let a=d.orders.find(a=>a.id===x.oid),n=p(x.value),refund=x.kind==='Refund';if(!n||n>(refund?paid(a):due(a)))throw Error('Amount exceeds the available balance or is zero.');a.payments.push({date:x.date,method:x.method,amount:refund?-n:n})}))}
async function upload(f,name,date,total,link='',category='Purchase bill'){if(!f||f.size>10485760)throw Error('Choose a file up to 10 MB');let {id}=await api('/file',f,f.type);return {id,name,date,total,link,category}}
function receipt(){dialog('Upload document',field('Title / supplier','name','','text','required')+sel('Category','category',['Purchase bill','Expense receipt','Payment receipt','Invoice','Quotation'])+field('Date','date',today(),'date','required')+field('Amount ₹','amount','','number')+sel('Link to','link',[['','None'],...D.orders.map(o=>[o.id,o.number]),...D.expenses.map(e=>[e.id,e.name+' '+e.date])])+'<input required type="file" name="file" accept="image/jpeg,image/png,image/webp,application/pdf">',async x=>{let f=await upload(x.file,x.name,x.date,p(x.amount),x.link,x.category);await commit(d=>d.files.unshift(f))})}
function download(s,name){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function analytics(){let m=summary(dates()),group=(xs,k,v)=>{let a=new Map;xs.forEach(x=>a.set(x[k],(a.get(x[k])||0)+v(x)));return [...a].sort((a,b)=>b[1]-a[1]).map(([name,n])=>row(name,'',amt(n))).join('')||empty('No records in this period')},csv=()=>{let rows=[['Date','Type','Party','Amount INR'],...m.orders.map(o=>[o.date,'Delivered sale',o.name,net(o)/100]),...m.costs.map(o=>[o.date,'Expense',o.name,-o.total/100])];download('\ufeff'+rows.map(r=>r.map(v=>'"'+(typeof v==='string'&&/^[=+@-]/.test(v)?"'":'')+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'ASHA-'+dates()[0]+'.csv')}
return grid(stat('Sales',amt(m.sales))+stat('Expenses',amt(m.spend))+stat('Estimated profit',amt(m.profit))+stat('Average order',amt(m.orders.length?Math.round(m.sales/m.orders.length):0))+stat('Cash received',amt(m.cash))+stat('Cash surplus',amt(m.cash-m.spend)))+chart()+'<div class="two-col">'+panel('Dish sales before discounts',group(m.orders.flatMap(o=>o.lines),'name',l=>Math.round(l.qty*l.price)))+panel('Expense categories',group(m.costs.flatMap(o=>o.lines),'category',l=>Math.round(l.qty*l.price)))+panel('Sales by source',group(m.orders,'source',net))+panel('Reports',row(dates().join(' – '),'Sales and purchases','',btn('CSV',csv)+btn('Print / PDF',()=>print())))+'</div>'}
if(typeof matchMedia==='function')matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{if(localStorage.getItem('asha-mode')==='System'){theme('System');if(D&&!$('entry'))render()}})
let accessLevel='blocked',canFiles=false,viewerPage='Orders'
const roleNames={blocked:'Blocked',delivery:'Delivery only',viewer:'View only',manager:'Manager',owner:'Owner'}
const roleHelp={blocked:'No access to business records.',delivery:'See waiting deliveries, names, addresses and phone numbers. Mark orders delivered. No prices or reports.',viewer:'Read all business and customer records, including financial reports. No changes.',manager:'Read and edit orders, payments, expenses, customers, menu, recipes and goals. Can delete expenses. Cannot manage users or business settings.'}
const teamCall=(op,args={})=>request('/rest/v1/rpc/kitchen_team',{method:'POST',body:JSON.stringify({op,args})})
function memberList(users,notice=''){
 dialog('Manage users',(notice?'<p class="notice">'+esc(notice)+'</p>':'')+btn('Add user',newMember,'button',11)+'<p class="muted">Only you can change access. Choose a user below.</p>'+
 (users.map(u=>row(u.email,(u.confirmed?roleNames[u.level]:'Email not confirmed')+(u.receipts?' · Receipts allowed':''),'',u.confirmed?btn('Change access',()=>editMember(u)):'')).join('')||empty('No other accounts yet')))
}
async function manageUsers(){if(accessLevel!=='owner')return
 const g=generation
 dialog('Manage users','<p>Loading accounts…</p>')
 const node=$('entry')
 try{let users=await teamCall('list');if(g===generation&&node===$('entry'))memberList(users)}
 catch(e){if(node===$('entry'))$('err').textContent=e.message}
}
function newMember(){
 dialog('Add user','<p>Create a separate login. The account stays blocked until you choose access. No email will be sent.</p>'+field('Email address','staffEmail','','email','autocomplete="off" required')+field('Initial password','staffPass','','password','autocomplete="new-password" minlength="12" maxlength="64" required')+'<p class="muted">Use 12–64 characters. Share privately. The user can change it after signing in.</p>'+btn('Back to users',manageUsers),async x=>{
 const email=x.staffEmail.trim().toLowerCase()
 await request('/functions/v1/create-kitchen-user',{method:'POST',body:JSON.stringify({email,password:x.staffPass})})
 $('staffPass').value=''
 const list=await teamCall('list')
 let u=list.find(a=>a.email.toLowerCase()===email)
 if(u?.confirmed)editMember(u);else memberList(list,'Account created. Check its status below.')
 },'Create login')
}
function editMember(u){
 dialog('Change access','<strong style="overflow-wrap:anywhere">'+esc(u.email)+'</strong>'+sel('What can this person do?','staffRole',['blocked','delivery','viewer','manager'].map(k=>[k,roleNames[k]]),u.level)+'<p id="scope" class="muted"></p><div id="docChoice"><label class="check-row"><input name="docs" type="checkbox" '+(u.receipts?'checked':'')+'><span id="docText">Allow receipt access</span></label></div>'+btn('Back to users',manageUsers),async x=>{
 const receipts=['viewer','manager'].includes(x.staffRole)&&x.docs==='on'
 const users=await teamCall('grant',{id:u.id,email:u.email,level:x.staffRole,receipts})
 memberList(users,'Access saved for '+u.email+' · '+roleNames[x.staffRole])
 },'Save access')
 function describe(){const v=$('staffRole').value;$('scope').textContent=roleHelp[v];$('docChoice').hidden=!['viewer','manager'].includes(v);$('docText').textContent=v==='manager'?'View and upload receipts':'View receipts'}
 $('staffRole').onchange=describe;describe()
}
function passwordForm(){dialog('Change password',field('New password','newpw','','password','autocomplete="new-password" minlength="12" maxlength="64" required')+field('Confirm password','repeatpw','','password','autocomplete="new-password" required'),async x=>{
 if(x.newpw!==x.repeatpw)throw Error('Passwords do not match.')
 await request('/auth/v1/user',{method:'PUT',body:JSON.stringify({password:x.newpw})})
 closeForm();alert('Password updated.')
 },'Save password')}
function limitedHome(){
 const delivery=accessLevel==='delivery'
 const tabs=['Orders','Expenses','Reports','Menu','Customers','Payments','Goals',...(canFiles?['Receipts']:[])]
 let body=''
 if(delivery){
 body=panel('Orders to deliver',deliveryQueue().map(o=>row(o.name||o.number,[o.number,o.delivery||o.date,o.time,o.phone,o.address].filter(Boolean).join(' · '),'',btn('Mark delivered',()=>dialog('Confirm delivery',row(o.name||o.number,o.number+' · '+(o.address||'')),async()=>{
 const revision=await teamCall('deliver',{id:o.id,version:V})
 V=revision;D.orders=D.orders.filter(a=>a.id!==o.id);closeForm();render()
 },'Mark delivered'),'button'))).join('')||empty('No deliveries waiting'))
 }else{
 if(!tabs.includes(viewerPage))viewerPage='Orders'
 let items=''
 if(viewerPage==='Orders')items=D.orders.map(o=>row(o.name||o.number,o.number+' · '+o.status+' · '+o.date,amt(o.total),btn('View bill',()=>invoice(o)))).join('')
 if(viewerPage==='Expenses')items=D.expenses.map(e=>row(e.name||'Purchase',e.date,amt(e.total))).join('')
 if(viewerPage==='Reports')items=rangeBtn()+analytics()
 if(viewerPage==='Customers')items=D.customers.map(c=>row(c.name,c.phone+' · '+c.address)).join('')
 if(viewerPage==='Menu')items=D.menu.map(m=>row(m.name,m.unit,amt(m.price))).join('')
 if(viewerPage==='Payments')items=D.orders.flatMap(o=>o.payments.map(p=>row(o.number,p.date+' · '+p.method,amt(p.amount)))).join('')
 if(viewerPage==='Goals')items=D.goals.map(g=>row(g.name,g.date,amt(g.current)+' / '+amt(g.target))).join('')
 if(viewerPage==='Receipts')items=D.files.map(f=>row(f.name,f.date,'',btn('Open',()=>openReceipt(f)))).join('')
 body=sel('View section','viewerPage',tabs,viewerPage)+panel(viewerPage,items||empty('No records'))
 }
 $('root').innerHTML='<main class="page-content" style="max-width:960px"><div class="page-heading"><div><h1>ASHA KITCHEN</h1><p>'+roleNames[accessLevel]+'</p></div><div class="inline wrap">'+btn('Change password',passwordForm)+btn('Sign out',logout)+'</div></div>'+body+'</main>'
 if(!delivery)$('viewerPage').onchange=e=>{viewerPage=e.target.value;render()}
}

login()
