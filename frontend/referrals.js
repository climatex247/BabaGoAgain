'use strict';

document.addEventListener('DOMContentLoaded', async () => {
  const linkInput = document.getElementById('referralLink');
  const copyButton = document.getElementById('copyReferral');
  const shareButton = document.getElementById('shareReferral');
  const status = document.getElementById('status');
  const qrContainer = document.getElementById('referralQr');
  const downloadQrButton = document.getElementById('downloadReferralQr');

  function show(message, error = false) {
    status.textContent = message;
    status.style.color = error ? '#b91c1c' : '#166534';
  }

  try {
    const response = await fetch('/api/referrals/me', {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success || !result.data?.referralCode) {
      if (response.status === 401) {
        location.href = '/login?next=%2Freferrals';
        return;
      }
      throw new Error(result.message || 'Could not load your referral details.');
    }

    const data = result.data;
    const url = new URL('/register', window.location.origin);
    url.searchParams.set('ref', data.referralCode);
    linkInput.value = url.toString();
    copyButton.disabled = false;
    shareButton.disabled = false;
    if (typeof QRCode === 'undefined') {
      const fallback = document.createElement('img');
      fallback.alt = 'Referral QR code';
      fallback.width = 220; fallback.height = 220;
      fallback.src = 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=' + encodeURIComponent(url.toString());
      fallback.onerror = () => show('Your referral link is ready, but the QR image service could not load. Use Copy link to invite members.', true);
      qrContainer.replaceChildren(fallback);
      downloadQrButton.disabled = false;
    } else {
      qrContainer.replaceChildren();
      new QRCode(qrContainer, {
        text: url.toString(), width: 220, height: 220,
        colorDark: '#111827', colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H
      });
      downloadQrButton.disabled = false;
    }

    document.getElementById('directReferrals').textContent = Number(data.directReferrals || 0);
    document.getElementById('verifiedDirectReferrals').textContent = Number(data.verifiedDirectReferrals || 0);
    document.getElementById('matrixChildren').textContent = Number(data.matrixChildren || 0);
    document.getElementById('matrixPosition').textContent =
      data.matrixPosition ? String(data.matrixPosition).toUpperCase() : 'Root / Not placed';
    document.getElementById('sponsor').textContent =
      'Invited by: ' + (data.sponsorName || 'No sponsor recorded');
    document.getElementById('matrixParent').textContent =
      'Matrix parent: ' + (data.matrixParentName || 'Not applicable');

    const progressPanel = document.createElement('section');
    progressPanel.className = 'community-card';
    progressPanel.innerHTML = '<h3>Referral rewards</h3><p id="qualifiedReferralCount">Loading qualified referrals…</p><p id="referralCashReward"></p><p id="referralBonusStatus"></p>';
    document.querySelector('main')?.prepend(progressPanel);
    try {
      const progressResponse = await fetch('/api/referrals/progress', {credentials:'same-origin',headers:{Accept:'application/json'},cache:'no-store'});
      const progressResult = await progressResponse.json().catch(()=>({}));
      if (!progressResponse.ok || !progressResult.success) throw new Error(progressResult.message || 'Could not load reward progress.');
      const progress = progressResult.data;
      progressPanel.querySelector('#qualifiedReferralCount').textContent = progress.qualifiedCount + ' qualified referrals out of 20 for the airtime and data milestone.';
      progressPanel.querySelector('#referralCashReward').textContent = 'Withdrawable referral earnings: ₦' + Number(progress.amountNaira || 0).toLocaleString('en-NG');
      progressPanel.querySelector('#referralBonusStatus').textContent = progress.bonusUnlocked ? 'Airtime and data bonuses unlocked. Delivery status will appear when a top-up provider is connected.' : 'At 20 qualified referrals, you unlock ₦2,000 airtime and ₦2,000 data.';
    } catch (error) {
      const p = document.createElement('p'); p.textContent = error.message; progressPanel.append(p);
    }

    const invitedList = document.getElementById('invitedMembers');
    if (invitedList) {
      try {
        const invitedResponse = await fetch('/api/referrals/friends', {
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
          cache: 'no-store'
        });
        const invitedResult = await invitedResponse.json().catch(() => ({}));
        if (!invitedResponse.ok || !invitedResult.success) {
          throw new Error(invitedResult.message || 'Could not load invited members.');
        }
        invitedList.replaceChildren();
        if (!invitedResult.data.length) {
          invitedList.textContent = 'No one has registered through your link yet. Share your link to invite people.';
        } else {
          invitedResult.data.forEach(member => {
            const item = document.createElement('div');
            item.className = 'invited-member';
            const details = document.createElement('div');
            const name = document.createElement('strong');
            name.textContent = member.name || 'BabaGoAgain member';
            const joined = document.createElement('small');
            joined.textContent = member.joinedAt
              ? 'Joined ' + new Date(member.joinedAt).toLocaleDateString()
              : 'Registration date unavailable';
            details.append(name, joined);
            const state = document.createElement('span');
            state.className = 'invited-status';
            state.textContent = member.qualified
              ? 'Qualified · ₦500 earned'
              : (Number(member.emailVerified) === 1 && member.accountStatus === 'active'
                ? 'Verified · Activities remaining: ' + (member.missing || []).join(', ')
                : 'Pending verification');
            item.append(details, state);
            invitedList.append(item);
          });
        }
      } catch (error) {
        invitedList.textContent = error.message || 'Could not load invited members.';
      }
    }
  } catch (error) {
    show(error.message || 'Could not load referral information.', true);
  }

  downloadQrButton.addEventListener('click', () => {
    const image = qrContainer.querySelector('img');
    const canvas = qrContainer.querySelector('canvas');
    const source = canvas?.toDataURL('image/png') || image?.src;
    if (!source) { show('QR code is not ready yet.', true); return; }
    const link = document.createElement('a');
    link.href = source;
    link.download = 'baba-go-again-referral-qr.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
    show('Your referral QR code has been downloaded.');
  });

  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(linkInput.value);
      show('Referral link copied. You can now share it.');
    } catch {
      linkInput.focus();
      linkInput.select();
      show('Select and copy the referral link above.');
    }
  });

  shareButton.addEventListener('click', async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Join Baba Go Again', text: 'Join Baba Go Again using my invitation link:', url: linkInput.value });
      } else {
        await navigator.clipboard.writeText(linkInput.value);
        show('Referral link copied. Paste it into your message.');
      }
    } catch (error) {
      if (error.name !== 'AbortError') show('Sharing was not completed. You can copy the link instead.', true);
    }
  });
});