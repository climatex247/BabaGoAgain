(()=>{const $=id=>document.getElementById(id);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));async function load(){try{const r=await fetch('/api/founder-dashboard/summary',{credentials:'same-origin'});const d=await r.json();if(r.status===401){location.href='/login';return}if(!r.ok||!d.success)throw Error(d.message||'Founder access is required.');const x=d.data;$('founderWelcome').textContent='Welcome, '+x.founderName+'. This is your private application control centre.';for(const [id,key] of [['members','totalMembers'],['verified','verifiedMembers'],['referrals','totalReferrals'],['admins','administrators'],['media','pendingMedia'],['profiles','pendingProfiles'],['reports','pendingReports'],['unverified','unverifiedMembers']])$(id).textContent=Number(x[key]||0).toLocaleString();$('founderStatus').textContent='Founder access confirmed. Live application statistics loaded.';$('audit').innerHTML=x.recentAudit.length?x.recentAudit.map(a=>'<div class="founder-audit"><strong>'+esc(a.action)+'</strong> · '+esc(a.actorName)+'<br><small>'+esc(a.details)+' · '+esc(new Date(a.createdAt).toLocaleString())+'</small></div>').join(''):'No administration activity recorded yet.'}catch(e){$('founderStatus').textContent=e.message;$('audit').textContent='Founder data could not be loaded.'}}
async function loadMembers(q=''){
try{
 const r=await fetch('/api/founder-dashboard/members?q='+encodeURIComponent(q),{credentials:'same-origin'});
 const d=await r.json();
 if(!r.ok||!d.success)throw Error(d.message||'Could not load member register.');
 $('memberRegisterRows').innerHTML=d.data.length?d.data.map(m=>'<tr><td>'+esc(m.name)+'</td><td>'+esc(m.phone)+'</td><td>'+esc(m.email)+'</td><td>'+esc(m.state)+'</td><td>'+esc(m.localGovernment)+'</td><td>'+esc(m.ward)+'</td><td>'+esc(m.pollingUnit||'Not provided')+'</td><td>'+esc(m.status==='active'&&Number(m.emailVerified)===1?'Verified':'Pending')+'</td></tr>').join(''):'<tr><td colspan="8">No matching registered members.</td></tr>';
 $('memberRegisterStatus').textContent=d.data.length+' member record(s) shown (maximum 250).';
}catch(e){$('memberRegisterStatus').textContent=e.message;$('memberRegisterRows').innerHTML='<tr><td colspan="8">Could not load member records.</td></tr>'}
}
let searchTimer;
$('memberSearch').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>loadMembers($('memberSearch').value.trim()),250)});
loadMembers();
load()})();