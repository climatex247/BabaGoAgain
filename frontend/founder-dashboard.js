(()=>{const $=id=>document.getElementById(id);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));async function load(){try{const r=await fetch('/api/founder-dashboard/summary',{credentials:'same-origin'});const d=await r.json();if(r.status===401){location.href='/login';return}if(!r.ok||!d.success)throw Error(d.message||'Founder access is required.');const x=d.data;$('founderWelcome').textContent='Welcome, '+x.founderName+'. This is your private application control centre.';for(const [id,key] of [['members','totalMembers'],['verified','verifiedMembers'],['referrals','totalReferrals'],['admins','administrators'],['media','pendingMedia'],['profiles','pendingProfiles'],['reports','pendingReports'],['unverified','unverifiedMembers']])$(id).textContent=Number(x[key]||0).toLocaleString();$('founderStatus').textContent='Founder access confirmed. Live application statistics loaded.';$('audit').innerHTML=x.recentAudit.length?x.recentAudit.map(a=>'<div class="founder-audit"><strong>'+esc(a.action)+'</strong> · '+esc(a.actorName)+'<br><small>'+esc(a.details)+' · '+esc(new Date(a.createdAt).toLocaleString())+'</small></div>').join(''):'No administration activity recorded yet.'}catch(e){$('founderStatus').textContent=e.message;$('audit').textContent='Founder data could not be loaded.'}}
async function loadMembers(){
try{
 $('memberRegisterStatus').textContent='Loading all registered members…';
 $('memberRegisterRows').innerHTML='<tr><td colspan="9">Loading registered members…</td></tr>';
 let offset=0,total=0,html='';
 while(true){
  const r=await fetch('/api/founder-dashboard/members?limit=250&offset='+offset,{credentials:'same-origin'});
  const d=await r.json();
  if(!r.ok||!d.success)throw Error(d.message||'Could not load member register.');
  const rows=d.data||[];
  html+=rows.map(m=>'<tr><td>'+esc(m.name)+'</td><td>'+esc(m.phone)+'</td><td>'+esc(m.email)+'</td><td>'+esc(m.state)+'</td><td>'+esc(m.localGovernment)+'</td><td>'+esc(m.ward)+'</td><td>'+esc(m.pollingUnit||'Not provided')+'</td><td>'+esc(m.status==='active'&&Number(m.emailVerified)===1?'Verified':'Pending')+'</td><td><button type="button" data-view-member="'+esc(m.id)+'">View</button></td></tr>').join('');
  total+=rows.length;
  if(!d.meta?.hasMore||!rows.length)break;
  offset+=rows.length;
 }
 $('memberRegisterRows').innerHTML=html||'<tr><td colspan="9">No registered members yet.</td></tr>';
 $('memberRegisterStatus').textContent='Showing all '+total.toLocaleString()+' registered member(s).';
}catch(e){$('memberRegisterStatus').textContent=e.message;$('memberRegisterRows').innerHTML='<tr><td colspan="9">Could not load member records.</td></tr>'}
}
$('memberRegisterRows').addEventListener('click',async e=>{
 const button=e.target.closest('[data-view-member]');if(!button)return;
 button.disabled=true;
 try{
  const r=await fetch('/api/founder-dashboard/members/'+encodeURIComponent(button.dataset.viewMember),{credentials:'same-origin'});
  const d=await r.json();if(!r.ok||!d.success)throw Error(d.message||'Could not load member information.');
  const m=d.data;if(m.profilePhotoUrl){$('memberDetailContent').innerHTML='<img src="'+esc(m.profilePhotoUrl)+'" alt="Member profile photo" style="width:110px;height:110px;object-fit:cover;border-radius:50%">';}else{$('memberDetailContent').innerHTML='';}const fields=[['Full name',m.name],['Email',m.email],['Phone',m.phone],['Address',m.address],['State',m.state],['Local Government',m.localGovernment],['Ward',m.ward],['Polling Unit',m.pollingUnit],['Status',m.status],['Email verified',Number(m.emailVerified)===1?'Yes':'No'],['Preferred language',m.preferredLanguage],['Roles',(m.roles||[]).join(', ')],['Joined',m.joinedAt?new Date(m.joinedAt).toLocaleString():'—']];
  $('memberDetailContent').innerHTML+=fields.map(([label,value])=>'<p><strong>'+esc(label)+':</strong> '+esc(value||'Not provided')+'</p>').join('');
  $('memberDetailDialog').showModal();
 }catch(err){$('memberRegisterStatus').textContent=err.message}
 finally{button.disabled=false}
});
$('closeMemberDetail').addEventListener('click',()=>$('memberDetailDialog').close());
loadMembers();
load()})();