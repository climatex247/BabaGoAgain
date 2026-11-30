'use strict';

const form = document.getElementById('profileForm');
const statusBox = document.getElementById('status');
const saveButton = document.getElementById('save');

function message(text, error = false) {
  statusBox.textContent = text;
  statusBox.style.color = error ? '#b91c1c' : '#166534';
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    if (response.status === 401 || response.status === 403) {
      location.href = '/login.html';
    }
    throw new Error(data.message || 'Request failed.');
  }
  return data;
}

async function loadProfile() {
  try {
    const { data: p } = await api('/api/member-profile');
    const avatar=document.getElementById('profilePhotoPreview');
    if(avatar){if(p.profilePhotoUrl){avatar.src=p.profilePhotoUrl;avatar.hidden=false;}else{avatar.removeAttribute('src');avatar.hidden=true;}}
    ['name', 'phone', 'address', 'preferredLanguage'].forEach(key => {
      document.getElementById(key).value =
        p[key] || (key === 'preferredLanguage' ? 'English' : '');
    });

    ['stateName', 'lgaName', 'wardName', 'pollingUnitId'].forEach(key => {
      document.getElementById(key).textContent = p[key] || 'Not provided';
    });

    document.getElementById('roles').textContent =
      Array.isArray(p.roles) && p.roles.length ? p.roles.join(', ') : 'Member';

    document.getElementById('joinedAt').textContent =
      p.joinedAt ? new Date(p.joinedAt).toLocaleDateString() : '—';
  } catch (error) {
    message(error.message, true);
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  saveButton.disabled = true;
  message('Saving profile…');

  try {
    const payload = Object.fromEntries(new FormData(form).entries());
    const result = await api('/api/member-profile', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    message(result.message || 'Profile saved.');
  } catch (error) {
    message(error.message, true);
  } finally {
    saveButton.disabled = false;
  }
});

const photoInput=document.getElementById('profilePhotoFile');
if(photoInput)photoInput.addEventListener('change',async()=>{
 const file=photoInput.files&&photoInput.files[0];if(!file)return;
 const status=document.getElementById('photoUploadStatus');
 const allowed=['image/jpeg','image/png','image/webp'];
 if(!allowed.includes(file.type)){status.textContent='Choose a JPG, PNG or WebP image.';photoInput.value='';return;}
 if(file.size>5*1024*1024){status.textContent='The photo must be 5 MB or smaller.';photoInput.value='';return;}
 const button=document.getElementById('uploadProfilePhoto');button.disabled=true;status.textContent='Preparing secure upload…';
 try{
  const auth=await api('/api/profile-photo/upload-auth',{method:'POST',body:JSON.stringify({mimeType:file.type})});
  const form=new FormData();form.append('file',file,file.name);form.append('title','BabaGoAgain member profile photo');form.append('description','Member profile photo');form.append('privacy','1');form.append('option_download','1');
  const uploadedResponse=await fetch('/api/profile-photo/upload-file',{method:'POST',credentials:'same-origin',headers:{'X-BGA-Upload-Token':auth.data.token},body:form});
  const uploaded=await uploadedResponse.json();if(!uploadedResponse.ok||!uploaded.success||!uploaded.id)throw Error(uploaded.message||'Image upload failed.');
  status.textContent='Verifying and saving profile photo…';
  const done=await api('/api/profile-photo/upload-complete',{method:'POST',body:JSON.stringify({token:auth.data.token,fileId:uploaded.id})});
  const img=document.getElementById('profilePhotoPreview');img.src=done.data.photoUrl;img.hidden=false;status.textContent=done.message||'Profile photo updated.';
 }catch(error){status.textContent=error.message||'Could not update profile photo.';}
 finally{button.disabled=false;photoInput.value='';}
});
loadProfile();
