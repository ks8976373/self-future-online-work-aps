import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { getDatabase, ref, get, set, update, push, onValue, query, orderByChild, equalTo, runTransaction } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-database.js';
import { firebaseConfig } from './firebase-config.js';

const app=initializeApp(firebaseConfig), auth=getAuth(app), db=getDatabase(app);
const $=id=>document.getElementById(id);
let user=null, profile={}, jobs={}, submissions={}, wallet={}, isAdmin=false, active='jobs';
let listeners=[], submissionUnsub=null, withdrawUnsub=null;
const money=n=>'৳'+Number(n||0).toLocaleString('bn-BD');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusText={pending:'অপেক্ষমাণ',approved:'অনুমোদিত',rejected:'বাতিল',processing:'প্রক্রিয়াধীন',paid:'পরিশোধিত'};
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2600)}
function msg(s){$('authMsg').textContent=s}
function clearListeners(){listeners.forEach(fn=>fn());listeners=[];if(submissionUnsub)submissionUnsub();if(withdrawUnsub)withdrawUnsub();submissionUnsub=null;withdrawUnsub=null;}
function watch(path,cb,q=null){const r=q||ref(db,path);listeners.push(onValue(r,s=>cb(s.val())));}
$('register').onclick=async()=>{try{
 const email=$('email').value.trim(), password=$('password').value;
 if(!email||password.length<6){msg('ইমেইল এবং কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।');return}
 const cred=await createUserWithEmailAndPassword(auth,email,password);
 await set(ref(db,'users/'+cred.user.uid),{email:cred.user.email,name:'',phone:'',createdAt:Date.now()});
 msg('অ্যাকাউন্ট তৈরি হয়েছে। স্বাগতম!');
 }catch(e){msg(friendly(e))}};
$('login').onclick=async()=>{try{await signInWithEmailAndPassword(auth,$('email').value.trim(),$('password').value);msg('লগইন সফল।')}catch(e){msg(friendly(e))}};
$('logout').onclick=()=>signOut(auth);
function friendly(e){const m=e?.code||e?.message||'সমস্যা হয়েছে';return ({'auth/invalid-credential':'ইমেইল বা পাসওয়ার্ড সঠিক নয়।','auth/email-already-in-use':'এই ইমেইলে অ্যাকাউন্ট আছে।','auth/weak-password':'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।','auth/invalid-email':'সঠিক ইমেইল দিন।','auth/network-request-failed':'ইন্টারনেট সংযোগ পরীক্ষা করুন।','PERMISSION_DENIED':'Firebase Database Rules অনুমতি দেয়নি।'}[m]||m)}
onAuthStateChanged(auth,async u=>{
 clearListeners();user=u;profile={};jobs={};submissions={};wallet={};isAdmin=false;
 $('auth').hidden=!!u;$('app').hidden=!u;if(!u)return;
 watch('users/'+u.uid,v=>{profile=v||{};render()});
 watch('jobs',v=>{jobs=v||{};render()});
 watch('wallets/'+u.uid,v=>{wallet=v||{};$('balance').textContent=money(wallet.balance);$('earned').textContent=money(wallet.totalEarned);render()});
 watch('admins/'+u.uid,v=>{isAdmin=v===true;$('adminTab').hidden=!isAdmin;if(submissionUnsub)submissionUnsub();const sr=isAdmin?ref(db,'submissions'):ref(db,'submissions/'+u.uid);submissionUnsub=onValue(sr,s=>{submissions=s.val()||{};render()});render()});
});
document.querySelectorAll('nav button[data-tab]').forEach(b=>b.onclick=()=>{active=b.dataset.tab;document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x===b));render()});
function flattenSubs(){if(isAdmin){const a=[];for(const [uid,records] of Object.entries(submissions||{}))for(const [jobId,s] of Object.entries(records||{}))a.push({uid,jobId,...s});return a}
 return Object.entries(submissions||{}).map(([jobId,s])=>({uid:user.uid,jobId,...s}))}
function render(){
 if(!user)return;const c=$('content');const my=flattenSubs();
 if(active==='jobs'){
 c.innerHTML='<h2>উপলব্ধ কাজ</h2>'+Object.entries(jobs).filter(([id,j])=>j.active!==false).map(([id,j])=>`<article><h3>${esc(j.title)}</h3><p>${esc(j.description)}</p><p class="reward">আয়: ${money(j.reward)}</p><button data-apply="${esc(id)}">আবেদন করুন</button></article>`).join('')||'<p>এখন কোনো কাজ প্রকাশিত হয়নি।</p>';
 c.querySelectorAll('[data-apply]').forEach(b=>b.onclick=()=>apply(b.dataset.apply));
 }else if(active==='myjobs'){
 c.innerHTML='<h2>আমার আবেদন</h2>'+my.map(s=>`<article><b>${esc(jobs[s.jobId]?.title||'কাজ')}</b><p>অবস্থা: ${esc(statusText[s.status]||s.status||'pending')}</p><small>${new Date(s.createdAt||Date.now()).toLocaleString('bn-BD')}</small></article>`).join('')||'<p>আপনি এখনো আবেদন করেননি।</p>';
 }else if(active==='wallet'){
 c.innerHTML=`<h2>ওয়ালেট</h2><div class="stats"><div class="stat"><small>বর্তমান ব্যালেন্স</small><strong>${money(wallet.balance)}</strong></div><div class="stat"><small>মোট অনুমোদিত আয়</small><strong>${money(wallet.totalEarned)}</strong></div></div><article><h3>উত্তোলনের আবেদন</h3><input id="amount" type="number" min="1" step="1" placeholder="টাকার পরিমাণ"><select id="method"><option>bKash</option><option>Nagad</option><option>Rocket</option></select><input id="number" inputmode="numeric" placeholder="মোবাইল নম্বর"><button id="withdraw">আবেদন পাঠান</button><p>উত্তোলন অ্যাডমিন যাচাইয়ের পর ম্যানুয়ালি সম্পন্ন হবে।</p></article><h3>উত্তোলন আবেদন</h3><div id="withdrawList">লোড হচ্ছে…</div>`;
 if(withdrawUnsub)withdrawUnsub();withdrawUnsub=onValue(query(ref(db,'withdrawals'),orderByChild('uid'),equalTo(user.uid)),s=>{const a=Object.values(s.val()||{});const box=$('withdrawList');if(box)box.innerHTML=a.map(x=>`<article>${money(x.amount)} · ${esc(x.method)} · ${esc(statusText[x.status]||x.status)}</article>`).join('')||'কোনো আবেদন নেই'});
 $('withdraw').onclick=async()=>{try{const amount=Number($('amount').value),number=$('number').value.trim();
 if(!Number.isInteger(amount)||amount<1||amount>Number(wallet.balance||0)||number.length<8){toast('পরিমাণ, পর্যাপ্ত ব্যালেন্স ও সঠিক নম্বর দিন');return}
 const key=push(ref(db,'withdrawals')).key;
 await set(ref(db,'withdrawals/'+key),{uid:user.uid,amount,method:$('method').value,number,status:'pending',createdAt:Date.now()});
 toast('উত্তোলন আবেদন জমা হয়েছে');render();
 }catch(e){toast(friendly(e))}};
 }else if(active==='profile'){
 c.innerHTML=`<h2>প্রোফাইল</h2><p>ইমেইল: ${esc(user.email)}</p><input id="name" placeholder="নাম" value="${esc(profile.name)}"><input id="phone" inputmode="tel" placeholder="মোবাইল" value="${esc(profile.phone)}"><button id="saveProfile">সংরক্ষণ</button>`;
 $('saveProfile').onclick=async()=>{try{await update(ref(db,'users/'+user.uid),{name:$('name').value.trim(),phone:$('phone').value.trim()});toast('প্রোফাইল সংরক্ষিত')}catch(e){toast(friendly(e))}};
 }else if(active==='admin'&&isAdmin){
 c.innerHTML='<h2>অ্যাডমিন প্যানেল</h2><article><h3>নতুন কাজ প্রকাশ</h3><input id="jobTitle" placeholder="কাজের শিরোনাম"><textarea id="jobDesc" placeholder="বিবরণ"></textarea><input id="jobReward" type="number" min="0" step="1" placeholder="পুরস্কার (৳)"><button id="addJob">কাজ প্রকাশ করুন</button></article><h3>আবেদন যাচাই</h3>'+my.filter(s=>s.status==='pending').map(s=>`<article><p>UID: ${esc(s.uid)} · ${esc(jobs[s.jobId]?.title||s.jobId)}</p><button data-approve="${esc(s.uid+'/'+s.jobId)}">অনুমোদন</button><button data-reject="${esc(s.uid+'/'+s.jobId)}" class="secondary">বাতিল</button></article>`).join('')+'<h3>উত্তোলন যাচাই</h3><div id="adminWithdrawals">লোড হচ্ছে…</div>';
 $('addJob').onclick=async()=>{const title=$('jobTitle').value.trim(),description=$('jobDesc').value.trim(),reward=Number($('jobReward').value);if(!title||!description||!Number.isFinite(reward)||reward<0){toast('সব তথ্য সঠিকভাবে দিন');return}try{await push(ref(db,'jobs'),{title,description,reward,active:true,createdAt:Date.now(),createdBy:user.uid});toast('কাজ প্রকাশিত')}catch(e){toast(friendly(e))}};
 c.querySelectorAll('[data-approve]').forEach(b=>b.onclick=()=>approve(b.dataset.approve));
 c.querySelectorAll('[data-reject]').forEach(b=>b.onclick=()=>review(b.dataset.reject,'rejected'));
 if(withdrawUnsub)withdrawUnsub();withdrawUnsub=onValue(ref(db,'withdrawals'),s=>{const arr=Object.entries(s.val()||{}).filter(([id,w])=>w.status==='pending');const box=$('adminWithdrawals');if(!box)return;box.innerHTML=arr.map(([id,w])=>`<article>${esc(w.uid)} · ${money(w.amount)} · ${esc(w.method)} · ${esc(w.number)} <button data-pay="${esc(id)}">পরিশোধিত করুন</button><button data-wreject="${esc(id)}" class="secondary">বাতিল</button></article>`).join('')||'pending আবেদন নেই';box.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>processWithdraw(b.dataset.pay));box.querySelectorAll('[data-wreject]').forEach(b=>b.onclick=()=>reviewWithdrawal(b.dataset.wreject,'rejected'))});
 }
}
async function apply(jobId){
 if(!jobs[jobId]){toast('কাজটি আর পাওয়া যাচ্ছে না');return}
 try{const r=ref(db,'submissions/'+user.uid+'/'+jobId);
 const res=await runTransaction(r,current=>current===null?{uid:user.uid,jobId,status:'pending',createdAt:Date.now()}:undefined);
 toast(res.committed?'আবেদন জমা হয়েছে':'এই কাজে আগে আবেদন করেছেন');
 }catch(e){toast(friendly(e))}
}
async function review(path,status){try{await update(ref(db,'submissions/'+path),{status,reviewedAt:Date.now(),reviewedBy:user.uid});toast('আবেদন আপডেট হয়েছে')}catch(e){toast(friendly(e))}}
async function approve(path){
 const [uid,jobId]=path.split('/'), job=jobs[jobId];if(!job){toast('কাজ পাওয়া যায়নি');return}
 try{
 const subRef=ref(db,'submissions/'+uid+'/'+jobId);
 const lock=await runTransaction(subRef,current=>current&&current.status==='pending'?{...current,status:'processing',reviewedAt:Date.now(),reviewedBy:user.uid}:undefined);
 if(!lock.committed){toast('আবেদন ইতিমধ্যে প্রক্রিয়াকৃত');return}
 const wRef=ref(db,'wallets/'+uid);
 const credit=await runTransaction(wRef,w=>{w=w||{balance:0,totalEarned:0};w.creditedJobs=w.creditedJobs||{};if(w.creditedJobs[jobId])return;w.balance=Number(w.balance||0)+Number(job.reward||0);w.totalEarned=Number(w.totalEarned||0)+Number(job.reward||0);w.creditedJobs[jobId]=true;return w});
 if(!credit.committed){await update(subRef,{status:'rejected',note:'Credit already processed'});toast('এই কাজের আয় আগে যোগ হয়েছে');return}
 await set(ref(db,'transactions/'+uid+'/earning_'+jobId),{amount:Number(job.reward||0),type:'earning',jobId,createdAt:Date.now(),approvedBy:user.uid});
 await update(subRef,{status:'approved',reviewedAt:Date.now()});toast('অনুমোদিত; আয় যোগ হয়েছে');
 }catch(e){toast('ত্রুটি: '+friendly(e))}
}
async function reviewWithdrawal(id,status){try{const rr=ref(db,'withdrawals/'+id);const tx=await runTransaction(rr,w=>w&&w.status==='pending'?{...w,status,reviewedAt:Date.now(),reviewedBy:user.uid}:undefined);toast(tx.committed?'আবেদন বাতিল হয়েছে':'আবেদনটি ইতিমধ্যে পরিবর্তিত')}catch(e){toast(friendly(e))}}
async function processWithdraw(id){
 try{
 const wRef=ref(db,'withdrawals/'+id);
 const claim=await runTransaction(wRef,w=>w&&w.status==='pending'?{...w,status:'processing',reviewedAt:Date.now(),reviewedBy:user.uid}:undefined);
 if(!claim.committed){toast('আবেদনটি ইতিমধ্যে প্রক্রিয়াধীন');return}
 const uid=claim.snapshot.val().uid,amount=Number(claim.snapshot.val().amount);
 const walletRef=ref(db,'wallets/'+uid);
 const debit=await runTransaction(walletRef,w=>{w=w||{balance:0,totalEarned:0};w.processedWithdrawals=w.processedWithdrawals||{};if(w.processedWithdrawals[id])return;if(Number(w.balance||0)<amount)return;w.balance=Number(w.balance)-amount;w.processedWithdrawals[id]=true;return w});
 if(!debit.committed){await update(wRef,{status:'rejected',reviewedAt:Date.now(),note:'Insufficient balance'});toast('ব্যালেন্স অপর্যাপ্ত; আবেদন বাতিল');return}
 await update(wRef,{status:'paid',reviewedAt:Date.now(),reviewedBy:user.uid});await set(ref(db,'transactions/'+uid+'/withdrawal_'+id),{amount,type:'withdrawal',withdrawalId:id,createdAt:Date.now(),approvedBy:user.uid});toast('উত্তোলন নিষ্পত্তি হিসেবে রেকর্ড হয়েছে');
 }catch(e){toast('ত্রুটি: '+friendly(e))}
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('./service-worker.js').catch(()=>{});
