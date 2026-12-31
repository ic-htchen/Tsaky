import {initializeApp} from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js';
import {getFirestore,collection,doc,setDoc,deleteDoc,onSnapshot} from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyB-qxuT58hCjopibjkEes0yPGvceZM-yVw",
  authDomain: "tasky-b04ac.firebaseapp.com",
  projectId: "tasky-b04ac",
  storageBucket: "tasky-b04ac.firebasestorage.app",
  messagingSenderId: "842200450083",
  appId: "1:842200450083:web:a5c41803fd67a14b7f9d96"
};

const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const col=()=>collection(db,'users',auth.currentUser.uid,'items');
const fail=e=>alert('雲端操作失敗：'+(e.code||e.message));
const put=x=>setDoc(doc(col(),x.id),x).catch(fail);
const remove=id=>deleteDoc(doc(col(),id)).catch(fail);
const date=v=>typeof v=='string'&&/^\d{4}-\d\d-\d\d$/.test(v)?v:'';
const str=(v,n)=>typeof v=='string'?v.slice(0,n):'';
function clean(x){if(!x||!/^[\w-]{1,40}$/.test(x.id)||!str(x.t,500))return null;
 return {id:x.id,t:str(x.t,500),p:str(x.p,100)||'雜事',d:date(x.d),n:str(x.n,1000),done:date(x.done),tm:/^\d\d:\d\d$/.test(x.tm)?x.tm:'',...(['待交付','待驗收','請款中','已付款'].includes(x.s)&&{a:Math.max(0,+x.a||0),c:str(x.c,200),s:x.s})}}
const KEY='todo-ctrl-v1',$=id=>document.getElementById(id);
const iso=(x=new Date())=>new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10);
let items=[],filter='全部',stop=null;
const left=x=>x.d?Math.round((new Date(x.d)-new Date(iso()))/864e5):null;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const upd=(x,ch)=>{put({...x,...ch});render()};
const STAGES=['待交付','待驗收','請款中','已付款'],money=v=>'NT$ '+(+v||0).toLocaleString();
function renderPay(){
 const list=items.filter(x=>x.s).sort((a,b)=>(a.d||'9999').localeCompare(b.d||'9999')),sum=f=>money(list.filter(f).reduce((t,x)=>t+(+x.a||0),0));
 const tiles=el('div','tiles');for(const [label,v,cls] of [['付款總額',sum(x=>true),''],['已付款',sum(x=>x.done),''],['本月待付',sum(x=>!x.done&&x.d.startsWith(iso().slice(0,7))),'soon'],['逾期未付',sum(x=>!x.done&&x.d&&left(x)<0),'late']]){
  const b=el('div','tile money '+cls);b.append(el('b','',v),el('span','',label));tiles.append(b)}
 const table=el('table'),head=el('tr');head.append(...['預定日','期別／事項','專案','金額','付款條件','狀態'].map(h=>el('th','',h)));table.append(head);
 for(const x of list){const tr=el('tr',x.done?'paid':x.d&&left(x)<0?'late':''),pick=el('select'),td=el('td');
  pick.append(...STAGES.map(v=>new Option(v)));pick.value=x.s;pick.setAttribute('aria-label',x.t+'付款狀態');
  pick.onchange=()=>upd(x,{s:pick.value,done:pick.value=='已付款'?iso():''});td.append(pick);
  tr.append(...[x.d||'未定',x.t,x.p,money(x.a),x.c||''].map(v=>el('td','',v)),td);table.append(tr)}
 const wrap=el('div','panel scroll');wrap.append(list.length?table:el('p','','還沒有付款排程。上方類型選「付款」即可新增。'));
 $('pay').replaceChildren(tiles,wrap)}
function tab(p){$('pay').hidden=!p;$('todo').hidden=p;$('tab1').className=p?'':'on';$('tab2').className=p?'on':''}
$('tab1').onclick=()=>tab(false);$('tab2').onclick=()=>tab(true);
$('k').onchange=()=>{$('a').hidden=$('c').hidden=$('k').value!='pay'};
function render(){
 const open=items.filter(x=>!x.done),n=f=>open.filter(x=>x.d&&f(left(x))).length;
 const tile=(label,num,cls)=>{const b=el('div','tile '+cls);b.append(el('b','',num),el('span','',label));return b};
 const tiles=el('div','tiles'),panel=el('div','panel');
 tiles.append(tile('已逾期',n(v=>v<0),'late'),tile('今天到期',n(v=>v==0),'soon'),tile('7 天內',n(v=>v>0&&v<=7),''),tile('未完成',open.length,''));
 for(const p of new Set(items.map(x=>x.p))){const all=items.filter(x=>x.p==p),k=all.filter(x=>x.done).length,line=el('div','proj'),bar=el('progress');
  bar.max=all.length;bar.value=k;bar.setAttribute('aria-label',p+'完成進度');line.append(el('span','',p),bar,el('span','',`${k} / ${all.length}`));panel.append(line)}
 $('sum').replaceChildren(tiles,...(items.length?[panel]:[]));
 const ps=[...new Set(items.map(x=>x.p))];
 $('pl').replaceChildren(...ps.map(p=>new Option(p)));
 $('filter').replaceChildren(...['全部',...ps].map(p=>{const b=el('button',p==filter?'on':'',p);b.onclick=()=>{filter=p;render()};return b}));
 const show=items.filter(x=>filter=='全部'||x.p==filter).sort((a,b)=>((a.d||'9999')+(a.tm||'')).localeCompare((b.d||'9999')+(b.tm||'')));
 const groups=[['已逾期',x=>!x.done&&x.d&&left(x)<0],['今天',x=>!x.done&&left(x)===0],['7 天內',x=>!x.done&&left(x)>0&&left(x)<=7],['之後',x=>!x.done&&left(x)>7],['沒有期限',x=>!x.done&&!x.d],['已完成',x=>x.done]];
 $('list').replaceChildren();
 for(const [name,f] of groups){const g=show.filter(f);if(!g.length)continue;
  const box=name=='已完成'?el('details'):el('section');box.append(el(name=='已完成'?'summary':'h2','',`${name}（${g.length}）`));
  for(const x of g){const v=left(x),r=el('div','row'+(x.done?' done':'')),c=el('input');r.dataset.id=x.id;c.type='checkbox';c.checked=!!x.done;c.setAttribute('aria-label','完成');
   c.onchange=()=>upd(x,{done:c.checked?iso():'',...(x.s&&{s:c.checked?'已付款':'請款中'})});
   const days=el('span','days'+(x.done?'':v===null?'':v<0?' late':v<=7?' soon':''),x.done?'完成':v===null?'未定':v<0?`逾 ${-v} 天`:v==0?'今天':`剩 ${v} 天`);
   const nm=el('span','name',x.t);nm.append(el('small','',`${x.p}　${x.done?'完成於 '+x.done:x.d+(x.tm?' '+x.tm:'')}`));
   if(x.n&&!x.done)nm.append(el('small','soon','進行中：'+x.n));
   if(x.s)nm.append(el('small','',`付款 ${money(x.a)}　${x.s}`));
   const del=el('button','','刪除');
   nm.tabIndex=0;nm.title='點一下編輯';nm.style.cursor='pointer';
   nm.onclick=()=>editRow(x,r);nm.onkeydown=ev=>{if(ev.key=='Enter'){ev.preventDefault();editRow(x,r)}};
   del.onclick=()=>{if(del.textContent=='刪除'){del.textContent='確定刪除';return}remove(x.id);render()};
   r.append(c,days,nm,del);box.append(r)}
  $('list').append(box)}
 renderPay();
}
function editRow(x,r){
 if(document.querySelector('.editing'))render(),r=document.querySelector(`[data-id="${x.id}"]`);
 const f=(v,label,type)=>{const i=el('input');i.type=type||'text';i.value=v||'';i.placeholder=label;i.setAttribute('aria-label',label);return i};
 const t=f(x.t,'事項'),pj=f(x.p,'專案'),d=f(x.d,'期限','date'),note=f(x.n,'做到哪、下一步'),tm=f(x.tm,'時間','time'),am=f(x.a,'金額','number'),cd=f(x.c,'付款條件'),ok=el('button','main','儲存'),no=el('button','','取消');
 pj.setAttribute('list','pl');t.style.flex=note.style.flex='1 1 100%';
 const keep=()=>{if(!t.value.trim()){t.focus();return}put({...x,t:t.value.trim(),p:pj.value.trim()||'雜事',d:d.value,n:note.value.trim(),tm:tm.value,...(x.s&&{a:+am.value||0,c:cd.value.trim()})});render()};
 ok.onclick=keep;no.onclick=render;
 r.className='row editing';r.style.flexWrap='wrap';r.replaceChildren(t,pj,d,tm,note,...(x.s?[am,cd]:[]),ok,no);
 r.onkeydown=ev=>{if(ev.isComposing||ev.keyCode==229)return;if(ev.key=='Escape')render();else if(ev.key=='Enter'&&ev.target.tagName=='INPUT'){ev.preventDefault();keep()}};
 t.focus()}
function add(){const t=$('t').value.trim();if(!t){$('t').focus();return}
 const data={t,p:$('p').value.trim()||'雜事',d:$('d').value,n:$('n').value.trim(),tm:$('tm').value,...($('k').value=='pay'&&{a:+$('a').value||0,c:$('c').value.trim(),s:'待交付'})};
 put({id:'i'+Date.now(),done:'',...data});
 $('t').value=$('d').value=$('n').value=$('tm').value=$('a').value=$('c').value='';render()}
$('add').onclick=add;$('t').onkeydown=e=>{if(e.key=='Enter'&&!e.isComposing&&e.keyCode!=229)add()};
function down(name,text,type){const a=el('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
$('from').value=iso().slice(0,8)+'01';$('to').value=iso();
$('all').onclick=()=>{const q=s=>'"'+String(s).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
 const rows=[...items].sort((a,b)=>(a.d||'9999').localeCompare(b.d||'9999')).map(x=>[x.done?'已完成':x.n?'進行中':'未完成',x.p,x.t,x.d,x.tm||'',x.done,x.n||'',x.a??'',x.c||'',x.s||'']);
 down('Tasky全部項目.csv','\ufeff'+[['狀態','專案','事項','期限','時間','完成日','進度說明','金額','付款條件','付款狀態'],...rows].map(r=>r.map(q).join(',')).join('\r\n'),'text/csv')};
$('csv').onclick=()=>{const q=s=>'"'+String(s).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
 const rows=items.filter(x=>x.done?x.done>=$('from').value&&x.done<=$('to').value:x.n).sort((a,b)=>(a.done||'9999').localeCompare(b.done||'9999'));
 if(!rows.length)return alert('沒有可匯出的事項');
 down('工作報告.csv','\ufeff'+[['狀態','完成日','專案','事項','期限','進度說明'],...rows.map(x=>[x.done?'已完成':'進行中',x.done,x.p,x.t,x.d,x.n||''])].map(r=>r.map(q).join(',')).join('\r\n'),'text/csv')};
setInterval(()=>{if(auth.currentUser&&!document.querySelector('.editing'))render()},6e5);

$('in').onclick=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>$('msg').textContent='登入失敗：'+e.code);
$('out').onclick=()=>signOut(auth);
onAuthStateChanged(auth,user=>{
 if(stop)stop();stop=null;items=[];filter='全部';$('list').replaceChildren();$('filter').replaceChildren();$('pl').replaceChildren();$('sum').textContent='';
 $('t').value=$('p').value=$('d').value=$('n').value='';
 $('in').hidden=!!user;$('app').hidden=true;$('msg').textContent='';
 if(user)stop=onSnapshot(col(),snap=>{$('app').hidden=false;items=snap.docs.map(d=>clean(d.data())).filter(Boolean);$('imp').hidden=false;if(!document.querySelector('.editing'))render()},
  e=>{$('msg').textContent=e.code=='permission-denied'?'這個帳號沒有使用權限':'讀取失敗：'+e.code;signOut(auth).then(()=>$('msg').textContent='這個帳號沒有使用權限，或資料庫規則尚未設定')});
});

$('file').onchange=async e=>{try{const f=e.target.files[0];if(f.size>1e6)throw 0;const a=JSON.parse(await f.text());
 if(!Array.isArray(a)||a.length>500)throw 0;const list=a.map(clean);if(list.includes(null))throw 0;list.forEach(put);render()}
 catch(_){alert('這不是有效的清單檔')}finally{e.target.value=''}};
