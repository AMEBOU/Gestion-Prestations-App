const $=id=>document.getElementById(id);
const STATUS_DONE='R\u00e9alis\u00e9e',STATUS_CANCEL='Annul\u00e9e';
let orders=JSON.parse(localStorage.getItem('prestations.orders')||'[]');
let members=JSON.parse(localStorage.getItem('prestations.members')||'["Administrateur","Collaborateur 1","Collaborateur 2"]');
let deferredInstall=null;
const money=n=>new Intl.NumberFormat('fr-FR').format(Number(n)||0)+' FCFA';
const dateFmt=s=>s?new Date(s+'T00:00:00').toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric'}):'?';
const dateTimeFmt=s=>s?new Date(s).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}):'?';
const today=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const save=()=>localStorage.setItem('prestations.orders',JSON.stringify(orders));
function normalizeStatus(s){const v=String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();if(v.includes('realis'))return STATUS_DONE;if(v.includes('annul'))return STATUS_CANCEL;return 'En attente';}
orders=orders.map(o=>({...o,status:normalizeStatus(o.status),createdAt:o.createdAt||o.created||new Date().toISOString()}));save();
$('today').textContent=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
function page(p){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===p));document.querySelectorAll('.nav').forEach(x=>x.classList.toggle('active',x.dataset.page===p));$('pageTitle').textContent=({dashboard:'Tableau de bord',orders:'Commandes',calendar:'Planning',team:'\u00c9quipe',settings:'Param\u00e8tres'})[p];}
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>page(b.dataset.page));
document.querySelectorAll('[data-goto]').forEach(b=>b.onclick=()=>page(b.dataset.goto));
function openForm(o){$('orderForm').reset();$('editId').value=o?.id||'';$('modalTitle').textContent=o?'Modifier la commande':'Enregistrer une commande';$('client').value=o?.client||'';$('option').value=o?.option||'';$('date').value=o?.date||'';$('time').value=o?.time||'';$('place').value=o?.place||'';$('language').value=o?.language||'';$('amount').value=o?.amount||'';$('phone').value=o?.phone||'';$('detail').value=o?.detail||'';$('gifts').value=o?.gifts||'';$('status').value=o?.status||'En attente';$('modal').classList.add('show');}
function closeForm(){$('modal').classList.remove('show');}
['close','cancel'].forEach(id=>$(id).onclick=closeForm);
['addTop','addOrders','addCalendar'].forEach(id=>$(id).onclick=()=>openForm());
$('orderForm').onsubmit=e=>{e.preventDefault();const id=$('editId').value||crypto.randomUUID();const old=orders.find(x=>x.id===id);const o={id,client:$('client').value.trim(),option:$('option').value.trim(),date:$('date').value,time:$('time').value,place:$('place').value.trim(),language:$('language').value.trim(),amount:Number($('amount').value)||0,phone:$('phone').value.trim(),detail:$('detail').value.trim(),gifts:$('gifts').value.trim(),status:normalizeStatus($('status').value),createdAt:old?.createdAt||new Date().toISOString(),alert:old?.alert||'En attente'};orders=orders.filter(x=>x.id!==id);orders.push(o);save();closeForm();render();toast(old?'Commande mise \u00e0 jour':'Commande enregistr\u00e9e');};
function render(){
 const active=orders.filter(o=>o.status!==STATUS_CANCEL);
 $('sToday').textContent=active.filter(o=>o.date===today()).length;
 const tomorrow=new Date(Date.now()+86400000);const tomorrowKey=new Date(tomorrow.getTime()-tomorrow.getTimezoneOffset()*60000).toISOString().slice(0,10);
 $('sTomorrow').textContent=active.filter(o=>o.date===tomorrowKey).length;
 $('sPending').textContent=orders.filter(o=>o.status==='En attente').length;
 $('sDone').textContent=orders.filter(o=>o.status===STATUS_DONE).length;
 $('sAmount').textContent=money(active.reduce((s,o)=>s+o.amount,0));$('sCount').textContent=orders.length;
 const sorted=[...orders].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 $('upcoming').className=sorted.length?'upcoming':'empty';
 $('upcoming').innerHTML=sorted.filter(o=>o.status==='En attente'&&o.date>=today()).slice(0,5).map(item).join('')||'Aucune prestation \u00e0 venir.';
 const q=($('search').value||'').toLowerCase(),f=normalizeFilter($('filter').value);
 const list=sorted.filter(o=>(!f||o.status===f)&&[o.client,o.option,o.place].join(' ').toLowerCase().includes(q));
 $('ordersBody').innerHTML=list.map(o=>'<tr><td><b>'+esc(o.client)+'</b><small>'+esc(o.phone||'')+'</small></td><td>'+esc(o.option)+'</td><td>'+dateFmt(o.date)+'<small>'+esc(o.time)+'</small></td><td>'+dateTimeFmt(o.createdAt)+'</td><td>'+esc(o.place||'?')+'</td><td><b>'+money(o.amount)+'</b></td><td><span class="tag '+(o.status===STATUS_DONE?'done':o.status===STATUS_CANCEL?'cancelled':'pending')+'">'+esc(o.status)+'</span></td><td><button class="actionbtn" data-edit="'+o.id+'">Modifier</button><button class="actionbtn danger" data-del="'+o.id+'">Supprimer</button></td></tr>').join('');
 $('ordersEmpty').style.display=list.length?'none':'block';
 $('calendarList').className=sorted.length?'calendarlist':'empty';$('calendarList').innerHTML=sorted.map(item).join('')||'Aucune prestation \u00e0 venir.';
 document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openForm(orders.find(o=>o.id===b.dataset.edit)));
 document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('Voulez-vous supprimer d\u00e9finitivement cette commande ?')){orders=orders.filter(o=>o.id!==b.dataset.del);save();render();}});
}
function normalizeFilter(s){if(!s)return '';return normalizeStatus(s);}
function item(o){return '<div class="eventrow"><div class="datebox"><b>'+new Date(o.date+'T00:00:00').getDate()+'</b><small>'+new Date(o.date+'T00:00:00').toLocaleDateString('fr-FR',{month:'short'})+'</small></div><div class="eventinfo"><b>'+esc(o.client)+'</b><span>'+esc(o.option)+' - '+esc(o.time)+' - '+esc(o.place||'Lieu \u00e0 pr\u00e9ciser')+'</span></div><span class="tag '+(o.status===STATUS_DONE?'done':o.status===STATUS_CANCEL?'cancelled':'pending')+'">'+esc(o.status)+'</span><button class="actionbtn" data-edit="'+o.id+'">Modifier</button></div>';}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function toast(s){$('toast').textContent=s;$('toast').classList.add('visible');setTimeout(()=>$('toast').classList.remove('visible'),2400);}
$('search').oninput=render;$('filter').onchange=render;
function renderTeam(){$('teamList').innerHTML=members.map((m,i)=>'<div class="member"><div><b>'+esc(m)+'</b><small>'+(i===0?'Administrateur':'Collaborateur - acc\u00e8s \u00e0 configurer')+'</small></div></div>').join('');}
$('addMember').onclick=()=>{const n=prompt('Nom du collaborateur :');if(n?.trim()){members.push(n.trim());localStorage.setItem('prestations.members',JSON.stringify(members));renderTeam();}};
$('export').onclick=()=>{const blob=new Blob([JSON.stringify({orders,members,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='sauvegarde-vvs-gestion-planning.json';a.click();URL.revokeObjectURL(a.href);};
$('importFile').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d.orders))throw Error();orders=d.orders.map(o=>({...o,status:normalizeStatus(o.status),createdAt:o.createdAt||o.created||new Date().toISOString()}));members=d.members||members;save();localStorage.setItem('prestations.members',JSON.stringify(members));render();renderTeam();toast('Sauvegarde restaur\u00e9e');}catch{alert('Le fichier de sauvegarde est invalide.');}};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;});
$('install').onclick=async()=>{if(deferredInstall){deferredInstall.prompt();deferredInstall=null;}else alert('Sur iPhone : ouvrez le menu Partager puis choisissez ? Sur l?ecran d?accueil ?. Sur Android : ouvrez le menu du navigateur puis choisissez \u00ab Installer l\u2019application \u00bb.');};
async function requestAlerts(){if(!('Notification'in window)){alert('Ce navigateur ne prend pas en charge les notifications.');return;}const p=await Notification.requestPermission();if(p==='granted'){toast('Alertes activ\u00e9es sur cet appareil');checkAlerts();}else alert('Autorisation refus\u00e9e. Activez les notifications dans les r\u00e9glages du navigateur.');}
$('enableAlerts').onclick=requestAlerts;
function checkAlerts(){if(!('Notification'in window)||Notification.permission!=='granted')return;const now=Date.now();orders.forEach(o=>{if(o.status!=='En attente'||!o.date||!o.time)return;const start=new Date(o.date+'T'+o.time+':00+00:00').getTime();const due=start-86400000;const key='prestations.alert.'+o.id;if(now>=due&&now<start&&!localStorage.getItem(key)){const title='Rappel : prestation dans 24 heures';const body=o.client+' - '+o.option+' - '+o.time;try{if(navigator.serviceWorker?.controller){navigator.serviceWorker.ready.then(reg=>reg.showNotification(title,{body,tag:key}));}else new Notification(title,{body});localStorage.setItem(key,new Date().toISOString());o.alert='OK';save();}catch(err){console.error('Notification non envoy\u00e9e',err);}}});}
render();renderTeam();if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));checkAlerts();setInterval(checkAlerts,60000);
