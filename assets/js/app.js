/**
 * AuraHR — Shared UI Shell, RBAC Route Guard, Global Search, Modals & Toasts
 */
(function (window, document) {
  'use strict';

  function getBasePath() {
    if (document.body && document.body.dataset.base) {
      return document.body.dataset.base;
    }
    const p = window.location.pathname.replace(/\\/g, '/');
    return p.includes('/pages/') ? '..' : '.';
  }

  function formatRupiah(num) {
    const n = Number(num) || 0;
    return 'Rp ' + n.toLocaleString('id-ID');
  }

  function formatCompactRupiah(num) {
    const n = Number(num) || 0;
    if (n >= 1000000000) {
      return 'Rp ' + (n / 1000000000).toFixed(2).replace('.', ',') + ' M';
    }
    if (n >= 1000000) {
      return 'Rp ' + (n / 1000000).toFixed(1).replace('.', ',') + ' Jt';
    }
    return formatRupiah(n);
  }

  function formatDateIndo(iso) {
    if (!iso) return '-';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const parts = String(iso).split('-');
    if (parts.length !== 3) return iso;
    return `${parseInt(parts[2], 10)} ${months[parseInt(parts[1], 10) - 1]} ${parts[0]}`;
  }

  function initials(name) {
    return String(name || 'AU')
      .replace(/,.*/, '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(w => w[0] || '')
      .join('')
      .toUpperCase();
  }

  function resolveAssetUrl(url) {
    if (!url) return '';
    const s = String(url);
    if (/^(data:|https?:|blob:|\/|\.)/i.test(s)) return s;
    return `${getBasePath()}/${s}`;
  }

  function avatarHtml(name, avatarUrl, extraStyle = '') {
    const src = resolveAssetUrl(avatarUrl);
    if (src) {
      return `<div class="avatar" style="${extraStyle}"><img src="${src}" alt="${String(name || 'Avatar').replace(/"/g, '&quot;')}" /></div>`;
    }
    return `<div class="avatar" style="${extraStyle}">${initials(name)}</div>`;
  }

  function cropSquareAvatarDataUrl(sourceImgOrVideo, size = 256) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const sw = sourceImgOrVideo.videoWidth || sourceImgOrVideo.naturalWidth || sourceImgOrVideo.width || size;
    const sh = sourceImgOrVideo.videoHeight || sourceImgOrVideo.naturalHeight || sourceImgOrVideo.height || size;
    const side = Math.min(sw, sh);
    const sx = Math.max(0, (sw - side) / 2);
    const sy = Math.max(0, (sh - side) / 2);
    ctx.drawImage(sourceImgOrVideo, sx, sy, side, side, 0, 0, size, size);
    return canvas.toDataURL('image/jpeg', 0.86);
  }

  function contractBadge(contract) {
    const map = {
      'Tetap': 'badge--active',
      'Kontrak': 'badge--info',
      'Probation': 'badge--warning',
      'Nonaktif': 'badge--danger'
    };
    return `<span class="badge ${map[contract] || 'badge--info'}">${contract}</span>`;
  }

  function roleBadge(role) {
    if (role === 'SUPER_ADMIN') return '<span class="badge badge--role-admin">Super Admin</span>';
    if (role === 'HR') return '<span class="badge badge--role-hr">HR Management</span>';
    return '<span class="badge badge--role-ess">Karyawan</span>';
  }

  /* ---------------- TOAST NOTIFICATION ---------------- */
  function showToast(message, tone = 'success') {
    let stack = document.getElementById('auraToastStack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'auraToastStack';
      stack.className = 'toast-stack';
      document.body.appendChild(stack);
    }
    const item = document.createElement('div');
    item.className = `toast toast--${tone}`;
    item.innerHTML = `<span>${message}</span>`;
    stack.appendChild(item);
    setTimeout(() => {
      item.style.opacity = '0';
      item.style.transform = 'translateX(20px)';
      item.style.transition = 'all 0.2s ease';
      setTimeout(() => item.remove(), 220);
    }, 3200);
  }

  const ICONS = {
    close: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    camera: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    upload: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    user: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    lock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    send: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
    copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    calendar: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    slip: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>'
  };

  /* ---------------- REUSABLE MODAL DIALOG ---------------- */
  function openModal({ title, bodyHtml, confirmText = 'Konfirmasi', cancelText = 'Batal', confirmClass = 'btn--primary', onConfirm, hideFooter = false }) {
    let overlay = document.getElementById('auraModalOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'auraModalOverlay';
      overlay.className = 'modal-overlay';
      document.body.appendChild(overlay);
    }

    overlay.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true">
        <div class="modal-card__head">
          <h3 class="modal-card__title">${title}</h3>
          <button type="button" class="btn btn--icon" data-modal-close aria-label="Tutup">${ICONS.close}</button>
        </div>
        <div class="modal-card__body">${bodyHtml}</div>
        ${hideFooter ? '' : `
          <div class="modal-card__foot">
            <button type="button" class="btn btn--glass" data-modal-close>${cancelText}</button>
            <button type="button" class="btn ${confirmClass}" id="auraModalConfirmBtn">${confirmText}</button>
          </div>
        `}
      </div>
    `;

    requestAnimationFrame(() => overlay.classList.add('is-open'));

    const close = () => overlay.classList.remove('is-open');
    overlay.querySelectorAll('[data-modal-close]').forEach(btn => btn.addEventListener('click', close));
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });

    const confirmBtn = overlay.querySelector('#auraModalConfirmBtn');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        if (typeof onConfirm === 'function') {
          const shouldClose = onConfirm(close);
          if (shouldClose !== false) close();
        } else {
          close();
        }
      });
    }
  }

  /* ---------------- RBAC ROUTE GUARD & SHELL HYDRATION ---------------- */
  function initShell() {
    if (!window.AuraStore) return;
    const base = getBasePath();
    const pagePrefix = base === '.' ? './pages' : '.';
    const rootPrefix = base === '.' ? '.' : '..';
    const activePage = document.body.dataset.page || '';

    // Login page does not need app shell hydration
    if (activePage === 'login') return;

    let session = window.AuraStore.getSession();

    // Dukungan URL khusus import Figma (?figma_preview=SUPER_ADMIN|HR|KARYAWAN) tanpa membuka akses publik biasa
    if (!session) {
      const urlParams = new URLSearchParams(window.location.search);
      const previewRole = (urlParams.get('figma_preview') || '').toUpperCase();
      if (['SUPER_ADMIN', 'HR', 'KARYAWAN'].includes(previewRole)) {
        session = window.AuraStore.switchRoleQuick(previewRole);
      } else if (activePage === 'layout') {
        session = {
          id: 'ACC-02',
          nip: 'AUR-0021',
          name: 'Siti Rahmawati, S.Psi',
          email: 'siti.rahma@aurahr.id',
          role: 'HR',
          title: 'Senior HR Specialist'
        };
      } else {
        window.location.href = `${rootPrefix}/index.html`;
        return;
      }
    }

    // Strict RBAC route protection
    if (session.role === 'KARYAWAN' && ['dashboard', 'data-master', 'form', 'laporan', 'rbac'].includes(activePage)) {
      window.location.href = `${pagePrefix}/portal-karyawan.html`;
      return;
    }
    if (session.role === 'HR' && activePage === 'rbac') {
      window.location.href = `${pagePrefix}/dashboard.html`;
      return;
    }

    const metrics = window.AuraStore.getMetrics();

    // Populate Sidebar Menu Dynamically by Role
    const navContainer = document.getElementById('sidebarNavContainer');
    if (navContainer) {
      if (session.role === 'KARYAWAN') {
        navContainer.innerHTML = `
          <div>
            <p class="sidebar__group-label">Layanan Mandiri</p>
            <ul class="sidebar__menu">
              <li>
                <button type="button" class="sidebar__link ${activePage === 'ess' ? 'is-active' : ''}" data-ess-view="home" style="width:100%;text-align:left;">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>
                  <span>Beranda &amp; Presensi</span>
                </button>
              </li>
              <li>
                <button type="button" class="sidebar__link" data-ess-view="leave" style="width:100%;text-align:left;">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  <span>Pengajuan Cuti &amp; Izin</span>
                </button>
              </li>
              <li>
                <button type="button" class="sidebar__link" data-ess-action="payslip" style="width:100%;text-align:left;">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                  <span>Slip Gaji Digital</span>
                </button>
              </li>
            </ul>
          </div>
        `;
      } else {
        navContainer.innerHTML = `
          <div>
            <p class="sidebar__group-label">Utama</p>
            <ul class="sidebar__menu">
              <li>
                <a href="${pagePrefix}/dashboard.html" class="sidebar__link ${activePage === 'dashboard' ? 'is-active' : ''}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>
                  <span>Dashboard SDM</span>
                  ${metrics.pendingLeaves > 0 ? `<span class="sidebar__badge">${metrics.pendingLeaves}</span>` : ''}
                </a>
              </li>
            </ul>
          </div>
          <div>
            <p class="sidebar__group-label">Kepegawaian</p>
            <ul class="sidebar__menu">
              <li>
                <a href="${pagePrefix}/data-master.html" class="sidebar__link ${activePage === 'data-master' ? 'is-active' : ''}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  <span>Data Master Karyawan</span>
                </a>
              </li>
              <li>
                <a href="${pagePrefix}/form.html" class="sidebar__link ${activePage === 'form' ? 'is-active' : ''}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
                  <span>Tambah / Edit Pegawai</span>
                </a>
              </li>
              <li>
                <a href="${pagePrefix}/laporan.html" class="sidebar__link ${activePage === 'laporan' ? 'is-active' : ''}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                  <span>Laporan &amp; Payroll</span>
                </a>
              </li>
            </ul>
          </div>
          ${session.role === 'SUPER_ADMIN' ? `
            <div>
              <p class="sidebar__group-label">Administrasi Sistem</p>
              <ul class="sidebar__menu">
                <li>
                  <a href="${pagePrefix}/manajemen-role.html" class="sidebar__link ${activePage === 'rbac' ? 'is-active' : ''}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                    <span>Manajemen Role &amp; Divisi</span>
                    ${metrics.pendingOtps > 0 ? `<span class="sidebar__badge" id="sidebarOtpBadge" style="background:#EF4444;color:#FFFFFF;">${metrics.pendingOtps}</span>` : `<span class="sidebar__badge" id="sidebarOtpBadge" style="display:none;background:#EF4444;color:#FFFFFF;">0</span>`}
                  </a>
                </li>
              </ul>
            </div>
          ` : ''}
        `;
      }
    }

    // Populate User Profile Pill & Bind Self-Profile Editor Modal
    const prof = (window.AuraStore.getOwnProfile && window.AuraStore.getOwnProfile()) || session;
    const nameEl = document.getElementById('topbarUserName');
    const roleEl = document.getElementById('topbarUserRole');
    const avatarEl = document.getElementById('topbarUserAvatar');
    const notifBadge = document.getElementById('topbarNotifCount');
    const userPillEl = avatarEl ? avatarEl.closest('.user-pill') : document.querySelector('.user-pill');

    if (nameEl) nameEl.textContent = prof.name || session.name;
    if (roleEl) {
      const rLabel = session.role === 'SUPER_ADMIN' ? 'Super Admin' : (session.role === 'HR' ? 'HR Management' : 'Karyawan');
      roleEl.textContent = rLabel;
    }
    if (avatarEl) {
      const avSrc = resolveAssetUrl(prof.avatar || session.avatar);
      if (avSrc) {
        avatarEl.innerHTML = `<img src="${avSrc}" alt="Foto Profil" />`;
      } else {
        avatarEl.textContent = initials(prof.name || session.name);
      }
    }
    if (userPillEl && !userPillEl.dataset.boundProfileModal) {
      userPillEl.dataset.boundProfileModal = '1';
      userPillEl.setAttribute('title', 'Klik untuk mengedit profil, nomor HP, & foto profil Anda');
      userPillEl.setAttribute('role', 'button');
      userPillEl.setAttribute('tabindex', '0');
      userPillEl.addEventListener('click', openSelfProfileModal);
      userPillEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openSelfProfileModal();
        }
      });
    }
    if (notifBadge) {
      const totalNotif = session.role === 'SUPER_ADMIN' ? (metrics.pendingLeaves + (metrics.pendingOtps || 0)) : metrics.pendingLeaves;
      notifBadge.textContent = totalNotif;
      notifBadge.style.display = totalNotif > 0 ? 'grid' : 'none';
    }

    // Sidebar Toggle (Desktop Collapse + Mobile Off-Canvas Drawer)
    const toggleBtn = document.getElementById('sidebarToggleBtn');
    const backdrop = document.getElementById('sidebarBackdrop');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (window.innerWidth <= 920) {
          document.body.classList.toggle('sidebar-mobile-open');
          if (backdrop) backdrop.classList.toggle('is-visible', document.body.classList.contains('sidebar-mobile-open'));
        } else {
          document.body.classList.toggle('sidebar-collapsed');
        }
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', () => {
        document.body.classList.remove('sidebar-mobile-open');
        backdrop.classList.remove('is-visible');
      });
    }

    // Notification Button Modal (Leave Requests + Super Admin OTP Requests)
    const notifBtn = document.getElementById('topbarNotifBtn');
    if (notifBtn && !notifBtn.dataset.boundNotif) {
      notifBtn.dataset.boundNotif = '1';
      notifBtn.addEventListener('click', () => {
        window.AuraStore.syncFromServerAsync().then(() => {
          const curSession = window.AuraStore.getSession() || session;
          const pendingLeaves = window.AuraStore.getLeaveRequests().filter(l => l.status === 'Pending');
          const pendingOtps = curSession.role === 'SUPER_ADMIN'
            ? window.AuraStore.getOtpRequests().filter(o => o.status === 'Pending')
            : [];

          let htmlParts = [];

          if (curSession.role === 'SUPER_ADMIN' && pendingOtps.length > 0) {
            htmlParts.push(`
              <div style="margin-bottom:14px;">
                <div style="font-size:0.74rem;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#DC2626;margin-bottom:8px;">
                  Permintaan OTP Reset Sandi (${pendingOtps.length})
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${pendingOtps.map(o => `
                    <div style="padding:12px;border-radius:12px;background:#FEF2F2;border:1px solid #FECACA;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                      <div>
                        <div style="font-weight:700;">${o.name} <span class="mono" style="font-size:0.74rem;color:var(--text-secondary);">(${o.nip})</span></div>
                        <div style="font-size:0.76rem;color:var(--text-secondary);">WA: <strong class="mono">${o.phone}</strong> • Kode: <strong class="mono" style="color:var(--color-primary);">${o.code}</strong></div>
                      </div>
                      <button type="button" class="btn btn--sm btn--success" data-quick-wa-otp="${o.id}">${ICONS.send} Kirim WA</button>
                    </div>
                  `).join('')}
                </div>
              </div>
            `);
          }

          if (pendingLeaves.length > 0) {
            htmlParts.push(`
              <div>
                <div style="font-size:0.74rem;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-secondary);margin-bottom:8px;">
                  Pengajuan Cuti Menunggu Persetujuan (${pendingLeaves.length})
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${pendingLeaves.map(p => `
                    <div style="padding:11px 12px;border-radius:12px;background:#F8FAFC;border:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;gap:10px;">
                      <div>
                        <div style="font-weight:700;">${p.employeeName} <span class="mono" style="font-size:0.75rem;color:var(--text-secondary);">(${p.nip})</span></div>
                        <div style="font-size:0.78rem;color:var(--text-secondary);">${p.type} • ${formatDateIndo(p.startDate)} – ${formatDateIndo(p.endDate)} (${p.days} hari)</div>
                      </div>
                      <span class="badge badge--warning">Pending</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            `);
          }

          const listHtml = htmlParts.length === 0
            ? '<p style="color:var(--text-secondary);">Belum ada notifikasi baru.</p>'
            : htmlParts.join('');

          const goOtpPage = curSession.role === 'SUPER_ADMIN' && pendingOtps.length > 0;
          openModal({
            title: `Notifikasi (${pendingOtps.length + pendingLeaves.length})`,
            bodyHtml: listHtml,
            confirmText: goOtpPage ? 'Buka Manajemen OTP' : 'Buka Dashboard',
            onConfirm: () => {
              window.location.href = goOtpPage ? `${pagePrefix}/manajemen-role.html` : `${pagePrefix}/dashboard.html`;
            }
          });

          document.querySelectorAll('[data-quick-wa-otp]').forEach(btn => {
            btn.addEventListener('click', () => {
              const otpItem = window.AuraStore.approveOtpRequest(btn.dataset.quickWaOtp);
              if (otpItem) {
                const waUrl = window.AuraStore.buildWhatsAppOtpUrl(otpItem.phone, otpItem.name, otpItem.nip, otpItem.code);
                window.open(waUrl, '_blank', 'noopener');
                showToast(`Membuka WhatsApp untuk mengirim OTP ke ${otpItem.name}!`, 'success');
                initShell();
              }
            });
          });
        });
      });

      // Live background sync untuk lencana notifikasi Super Admin
      if (session.role === 'SUPER_ADMIN' && !window.__auraAdminPollStarted) {
        window.__auraAdminPollStarted = true;
        setInterval(() => {
          window.AuraStore.syncFromServerAsync().then(() => {
            const m = window.AuraStore.getMetrics();
            const nb = document.getElementById('topbarNotifCount');
            const sb = document.getElementById('sidebarOtpBadge');
            const tot = m.pendingLeaves + (m.pendingOtps || 0);
            if (nb) {
              nb.textContent = tot;
              nb.style.display = tot > 0 ? 'grid' : 'none';
            }
            if (sb) {
              sb.textContent = m.pendingOtps || 0;
              sb.style.display = (m.pendingOtps || 0) > 0 ? 'inline-flex' : 'none';
            }
          });
        }, 4000);
      }
    }

    // Hydrate Dynamic Payroll Cutoff Widget (tanggal 25 setiap bulan)
    document.querySelectorAll('.cutoff-widget').forEach(widget => {
      const labelEl = widget.querySelector('.cutoff-widget__label');
      const dateEl = widget.querySelector('.cutoff-widget__date');
      const fillEl = widget.querySelector('.cutoff-widget__fill');
      if (!labelEl || !dateEl || !/cutoff/i.test(labelEl.textContent)) return;

      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      let targetCutoff = new Date(today.getFullYear(), today.getMonth(), 25);
      let prevCutoff = new Date(today.getFullYear(), today.getMonth() - 1, 25);
      if (today > targetCutoff) {
        prevCutoff = targetCutoff;
        targetCutoff = new Date(today.getFullYear(), today.getMonth() + 1, 25);
      }

      const msPerDay = 1000 * 60 * 60 * 24;
      const daysLeft = Math.round((targetCutoff - today) / msPerDay);
      const cycleDays = Math.max(1, Math.round((targetCutoff - prevCutoff) / msPerDay));
      const elapsedDays = cycleDays - daysLeft;
      const pct = Math.min(100, Math.max(10, Math.round((elapsedDays / cycleDays) * 100)));

      const dateText = `${targetCutoff.getDate()} ${months[targetCutoff.getMonth()]} ${targetCutoff.getFullYear()}`;
      const countdownText = daysLeft === 0 ? 'Hari Ini!' : `${daysLeft} Hari Lagi`;

      labelEl.textContent = 'Batas Cutoff Gaji';
      dateEl.textContent = `${dateText} • ${countdownText}`;
      if (fillEl) {
        fillEl.style.width = `${pct}%`;
      }
      widget.setAttribute(
        'title',
        `Batas tutup buku absensi & cuti periode ini (${dateText}). Klik untuk buka Laporan & Payroll.`
      );

      const kpiCutoffBadge = document.getElementById('kpiCutoffBadge');
      if (kpiCutoffBadge) {
        kpiCutoffBadge.textContent = `On Track • Cutoff ${targetCutoff.getDate()} ${months[targetCutoff.getMonth()]}`;
      }
    });

    // Logout Buttons
    document.querySelectorAll('[data-action="logout"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        window.AuraStore.logout();
        window.location.href = `${rootPrefix}/index.html`;
      });
    });

    // Global Quick Search (Ctrl+K)
    const searchInput = document.getElementById('globalSearchInput');
    const searchDropdown = document.getElementById('globalSearchDropdown');
    if (searchInput && searchDropdown) {
      document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          searchInput.focus();
        }
      });

      searchInput.addEventListener('input', () => {
        const q = searchInput.value.trim().toLowerCase();
        if (!q) {
          searchDropdown.classList.remove('is-open');
          return;
        }
        const matches = window.AuraStore.getEmployees().filter(emp =>
          emp.name.toLowerCase().includes(q) ||
          emp.nip.toLowerCase().includes(q) ||
          emp.dept.toLowerCase().includes(q)
        ).slice(0, 5);

        if (matches.length === 0) {
          searchDropdown.innerHTML = `<div style="padding:12px;color:var(--text-secondary);font-size:0.8rem;">Tidak ditemukan pegawai untuk "${searchInput.value}"</div>`;
        } else {
          searchDropdown.innerHTML = matches.map(m => `
            <a href="${pagePrefix}/data-master.html?q=${encodeURIComponent(m.nip)}" class="search-result-item">
              <div>
                <div style="font-weight:700;font-size:0.82rem;">${m.name}</div>
                <div style="font-size:0.73rem;color:var(--text-secondary);">${m.position} • ${m.dept}</div>
              </div>
              <span class="mono" style="font-size:0.74rem;color:var(--color-primary);font-weight:700;">${m.nip}</span>
            </a>
          `).join('');
        }
        searchDropdown.classList.add('is-open');
      });

      document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !searchDropdown.contains(e.target)) {
          searchDropdown.classList.remove('is-open');
        }
      });
    }
  }

  /* ---------------- SELF-PROFILE & AVATAR MODAL (ALL 3 ROLES) ---------------- */
  function openSelfProfileModal() {
    if (!window.AuraStore || !window.AuraStore.getOwnProfile) return;
    const prof = window.AuraStore.getOwnProfile();
    if (!prof) return;

    const canEditPosition = prof.role === 'SUPER_ADMIN' || prof.role === 'HR';
    let activeModalTab = 'profile'; // 'profile' | 'security'
    let stagedAvatar = undefined; // undefined = tidak berubah, string = foto baru
    let stagedRemoveAvatar = false;
    let oldPwdVerified = false;
    let camStream = null;

    function stopProfileCam() {
      if (camStream) {
        camStream.getTracks().forEach(t => t.stop());
        camStream = null;
      }
    }

    const ICON_EYE_OPEN = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
    const ICON_EYE_OFF = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

    const initSrc = resolveAssetUrl(prof.avatar);
    const previewInner = initSrc
      ? `<img src="${initSrc}" alt="Foto Profil" style="width:100%;height:100%;object-fit:cover;display:block;" />`
      : initials(prof.name);

    openModal({
      title: 'Profil & Akun Saya',
      confirmText: 'Simpan Profil',
      bodyHtml: `
        <div>
          <div class="profile-tabs" role="tablist">
            <button type="button" class="profile-tabs__btn is-active" data-prof-tab="profile" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;">${ICONS.user} Data Profil &amp; Foto</button>
            <button type="button" class="profile-tabs__btn" data-prof-tab="security" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;">${ICONS.lock} Ubah Kata Sandi</button>
          </div>

          <!-- PANEL TAB 1: DATA PROFIL & FOTO -->
          <div id="profPanelInfo" style="display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;align-items:center;gap:15px;padding:13px 15px;border-radius:14px;background:linear-gradient(135deg, rgba(79,70,229,0.07), rgba(14,165,233,0.07));border:1px solid rgba(79,70,229,0.18);flex-wrap:wrap;">
              <div id="selfProfAvatarPreview" class="avatar" style="width:70px;height:70px;font-size:1.3rem;border:3px solid #FFFFFF;box-shadow:0 6px 18px rgba(79,70,229,0.22);">
                ${previewInner}
              </div>
              <div style="flex:1;min-width:185px;">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                  ${roleBadge(prof.role)}
                  <span class="mono" style="font-size:0.75rem;font-weight:700;color:var(--color-primary);">${prof.nip}</span>
                </div>
                <p style="font-size:0.74rem;color:var(--text-secondary);margin-bottom:8px;">Unggah gambar atau ambil foto kamera untuk foto profil.</p>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <label class="btn btn--sm btn--primary" style="cursor:pointer;">
                    ${ICONS.upload} Pilih Foto
                    <input type="file" id="selfProfFileInput" accept="image/*" style="display:none;" />
                  </label>
                  <button type="button" class="btn btn--sm btn--glass" id="selfProfCamBtn">${ICONS.camera} Kamera</button>
                  <button type="button" class="btn btn--sm btn--glass" id="selfProfRemovePhotoBtn" style="color:var(--status-danger);${prof.avatar ? '' : 'display:none;'}">Hapus Foto</button>
                </div>
              </div>
            </div>

            <div id="selfProfCamBox" style="display:none;padding:10px;border-radius:12px;background:#0F172A;text-align:center;">
              <video id="selfProfVideo" autoplay playsinline muted style="width:100%;max-height:200px;border-radius:10px;object-fit:cover;transform:scaleX(-1);"></video>
              <div style="display:flex;justify-content:center;gap:8px;margin-top:8px;">
                <button type="button" class="btn btn--sm btn--success" id="selfProfSnapBtn">${ICONS.camera} Ambil Foto</button>
                <button type="button" class="btn btn--sm btn--glass" style="background:rgba(255,255,255,0.15);color:#FFF;" id="selfProfCancelCamBtn">Tutup Kamera</button>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(195px,1fr));gap:12px;">
              <div class="form-group">
                <label class="form-label" for="selfProfName">Nama Lengkap <span class="req">*</span></label>
                <input type="text" id="selfProfName" class="form-control" value="${String(prof.name).replace(/"/g, '&quot;')}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="selfProfPhone">Nomor HP / WhatsApp <span class="req">*</span></label>
                <input type="tel" id="selfProfPhone" class="form-control mono" value="${String(prof.phone || '').replace(/"/g, '&quot;')}" placeholder="0812-xxxx-xxxx" />
              </div>
              <div class="form-group">
                <label class="form-label" for="selfProfEmail">Email Login / Kantor <span class="req">*</span></label>
                <input type="email" id="selfProfEmail" class="form-control" value="${String(prof.email).replace(/"/g, '&quot;')}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="selfProfGender">Jenis Kelamin</label>
                <select id="selfProfGender" class="form-control">
                  <option value="Laki-laki" ${prof.gender === 'Laki-laki' ? 'selected' : ''}>Laki-laki</option>
                  <option value="Perempuan" ${prof.gender === 'Perempuan' ? 'selected' : ''}>Perempuan</option>
                </select>
              </div>
            </div>

            ${canEditPosition ? `
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(195px,1fr));gap:12px;">
                <div class="form-group">
                  <label class="form-label" for="selfProfPosition">Jabatan</label>
                  <input type="text" id="selfProfPosition" class="form-control" value="${String(prof.position || '').replace(/"/g, '&quot;')}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Departemen</label>
                  <input type="text" class="form-control" value="${String(prof.dept || '-').replace(/"/g, '&quot;')}" disabled />
                </div>
              </div>
            ` : `
              <div style="padding:10px 13px;border-radius:11px;background:#F8FAFC;border:1px solid var(--border-subtle);font-size:0.76rem;color:var(--text-secondary);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                <span>Jabatan &amp; Divisi: <strong style="color:var(--text-primary);">${prof.position || 'Karyawan'} • ${prof.dept}</strong></span>
                <span class="badge badge--info">Dikelola HR</span>
              </div>
            `}
          </div>

          <!-- PANEL TAB 2: UBAH KATA SANDI (2 LANGKAH) -->
          <div id="profPanelSecurity" style="display:none;flex-direction:column;gap:14px;">
            <div id="pwdStep1Card" style="padding:16px;border-radius:14px;background:rgba(248,250,252,0.95);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div>
                  <div style="font-size:0.84rem;font-weight:800;color:var(--text-primary);">Verifikasi Kata Sandi Lama</div>
                  <div style="font-size:0.74rem;color:var(--text-secondary);margin-top:2px;">Masukkan sandi saat ini untuk membuka pengaturan sandi baru.</div>
                </div>
                <span class="badge badge--info">Langkah 1 / 2</span>
              </div>

              <div class="form-group" style="margin:0;">
                <label class="form-label" for="selfProfOldPwd">Kata Sandi Saat Ini <span class="req">*</span></label>
                <div class="pwd-field">
                  <input type="password" id="selfProfOldPwd" class="form-control mono" placeholder="Masukkan kata sandi lama..." autocomplete="current-password" />
                  <button type="button" class="pwd-field__toggle" id="selfProfToggleOldPwd" aria-label="Lihat Kata Sandi" title="Lihat Kata Sandi">${ICON_EYE_OPEN}</button>
                </div>
                <div id="selfProfOldPwdMsg" style="display:none;font-size:0.75rem;font-weight:600;margin-top:6px;"></div>
              </div>

              <button type="button" class="btn btn--primary" id="selfProfVerifyOldBtn" style="width:100%;justify-content:center;">
                Verifikasi Kata Sandi →
              </button>
            </div>

            <div id="pwdStep2Card" style="display:none;flex-direction:column;gap:13px;padding:16px;border-radius:14px;background:linear-gradient(135deg, rgba(16,185,129,0.05), rgba(79,70,229,0.05));border:1px solid rgba(16,185,129,0.32);">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-bottom:10px;border-bottom:1px dashed rgba(16,185,129,0.35);">
                <div style="display:flex;align-items:center;gap:8px;">
                  <span class="badge badge--active">Terverifikasi</span>
                  <span style="font-size:0.75rem;font-weight:700;color:var(--text-secondary);">Langkah 2 / 2</span>
                </div>
                <button type="button" id="selfProfResetStepBtn" style="font-size:0.73rem;font-weight:700;color:var(--color-primary);">← Ulangi</button>
              </div>

              <div class="form-group" style="margin:0;">
                <label class="form-label" for="selfProfNewPwd">Kata Sandi Baru <span class="req">*</span></label>
                <div class="pwd-field">
                  <input type="password" id="selfProfNewPwd" class="form-control mono" placeholder="Minimal 4 karakter..." autocomplete="new-password" disabled />
                  <button type="button" class="pwd-field__toggle" id="selfProfToggleNewPwd" aria-label="Lihat Kata Sandi" title="Lihat Kata Sandi">${ICON_EYE_OPEN}</button>
                </div>
              </div>

              <div class="form-group" style="margin:0;">
                <label class="form-label" for="selfProfConfirmPwd">Konfirmasi Kata Sandi Baru <span class="req">*</span></label>
                <div class="pwd-field">
                  <input type="password" id="selfProfConfirmPwd" class="form-control mono" placeholder="Ketik ulang kata sandi baru..." autocomplete="new-password" disabled />
                  <button type="button" class="pwd-field__toggle" id="selfProfToggleConfirmPwd" aria-label="Lihat Kata Sandi" title="Lihat Kata Sandi">${ICON_EYE_OPEN}</button>
                </div>
                <div id="selfProfMatchHint" style="display:none;font-size:0.74rem;font-weight:700;margin-top:5px;"></div>
              </div>
            </div>
          </div>

          <div id="selfProfErrBox" style="display:none;margin-top:12px;padding:9px 12px;border-radius:9px;background:var(--status-danger-bg);color:#B91C1C;font-size:0.78rem;font-weight:600;"></div>
        </div>
      `,
      onConfirm: (closeModal) => {
        const errBox = document.getElementById('selfProfErrBox');
        errBox.style.display = 'none';

        const name = document.getElementById('selfProfName').value.trim();
        const phone = document.getElementById('selfProfPhone').value.trim();
        const email = document.getElementById('selfProfEmail').value.trim();
        const gender = document.getElementById('selfProfGender').value;
        const posEl = document.getElementById('selfProfPosition');
        const position = posEl ? posEl.value.trim() : prof.position;
        const oldPassword = document.getElementById('selfProfOldPwd').value;
        const newPassword = document.getElementById('selfProfNewPwd').value.trim();
        const confirmPassword = document.getElementById('selfProfConfirmPwd').value.trim();

        if (activeModalTab === 'security') {
          if (!oldPwdVerified || oldPassword !== String(prof.currentPassword || 'password123')) {
            handleVerifyOldPassword();
            return false;
          }
          if (newPassword.length < 4) {
            errBox.textContent = 'Kata sandi baru minimal 4 karakter.';
            errBox.style.display = 'block';
            return false;
          }
          if (newPassword !== confirmPassword) {
            errBox.textContent = 'Konfirmasi kata sandi baru belum sama.';
            errBox.style.display = 'block';
            return false;
          }
        } else {
          if (name.length < 3) {
            errBox.textContent = 'Nama lengkap minimal 3 karakter.';
            errBox.style.display = 'block';
            return false;
          }
          if (phone.replace(/\D+/g, '').length < 9) {
            errBox.textContent = 'Nomor HP / WhatsApp minimal 9 digit angka.';
            errBox.style.display = 'block';
            return false;
          }
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            errBox.textContent = 'Masukkan alamat email kantor/login yang valid.';
            errBox.style.display = 'block';
            return false;
          }
        }

        const updatePayload = {
          name: name.length >= 3 ? name : prof.name,
          phone: phone.replace(/\D+/g, '').length >= 9 ? phone : prof.phone,
          email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : prof.email,
          gender,
          position,
          oldPassword: (oldPwdVerified && newPassword.length >= 4 && newPassword === confirmPassword) ? oldPassword : '',
          newPassword: (oldPwdVerified && newPassword.length >= 4 && newPassword === confirmPassword) ? newPassword : '',
          removeAvatar: stagedRemoveAvatar
        };
        if (stagedAvatar !== undefined) {
          updatePayload.avatar = stagedAvatar;
        }

        stopProfileCam();
        window.AuraStore.updateOwnProfile(updatePayload).then(res => {
          if (!res || !res.ok) {
            errBox.textContent = (res && res.message) || 'Gagal memperbarui profil.';
            errBox.style.display = 'block';
            return;
          }
          closeModal();
          initShell();
          window.dispatchEvent(new CustomEvent('aurahr:profile-updated', { detail: res.profile }));
          showToast(
            updatePayload.newPassword
              ? 'Kata sandi baru Anda berhasil disimpan!'
              : 'Profil & foto akun Anda berhasil diperbarui!',
            'success'
          );
        });
        return false;
      }
    });

    const overlay = document.getElementById('auraModalOverlay');
    const confirmFooterBtn = document.getElementById('auraModalConfirmBtn');
    if (overlay) {
      overlay.querySelectorAll('[data-modal-close]').forEach(b => b.addEventListener('click', stopProfileCam));
    }

    // Tab Switcher Logic
    const panelInfo = document.getElementById('profPanelInfo');
    const panelSecurity = document.getElementById('profPanelSecurity');
    const errBoxEl = document.getElementById('selfProfErrBox');

    function updateFooterConfirmLabel() {
      if (!confirmFooterBtn) return;
      if (activeModalTab === 'security') {
        confirmFooterBtn.textContent = oldPwdVerified ? 'Simpan Sandi Baru' : 'Verifikasi Sandi';
      } else {
        confirmFooterBtn.textContent = 'Simpan Profil';
      }
    }

    document.querySelectorAll('[data-prof-tab]').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        activeModalTab = tabBtn.dataset.profTab;
        document.querySelectorAll('[data-prof-tab]').forEach(b => b.classList.toggle('is-active', b === tabBtn));
        if (errBoxEl) errBoxEl.style.display = 'none';
        if (activeModalTab === 'security') {
          stopProfileCam();
          if (panelInfo) panelInfo.style.display = 'none';
          if (panelSecurity) panelSecurity.style.display = 'flex';
        } else {
          if (panelInfo) panelInfo.style.display = 'flex';
          if (panelSecurity) panelSecurity.style.display = 'none';
        }
        updateFooterConfirmLabel();
      });
    });

    const previewEl = document.getElementById('selfProfAvatarPreview');
    const fileInput = document.getElementById('selfProfFileInput');
    const removeBtn = document.getElementById('selfProfRemovePhotoBtn');
    const camBtn = document.getElementById('selfProfCamBtn');
    const camBox = document.getElementById('selfProfCamBox');
    const videoEl = document.getElementById('selfProfVideo');
    const snapBtn = document.getElementById('selfProfSnapBtn');
    const cancelCamBtn = document.getElementById('selfProfCancelCamBtn');

    function applyStagedPreview(dataUrl) {
      stagedAvatar = dataUrl;
      stagedRemoveAvatar = false;
      if (previewEl) {
        previewEl.innerHTML = `<img src="${dataUrl}" alt="Foto Profil Baru" style="width:100%;height:100%;object-fit:cover;display:block;" />`;
      }
      if (removeBtn) removeBtn.style.display = 'inline-flex';
    }

    if (fileInput) {
      fileInput.addEventListener('change', () => {
        const f = fileInput.files && fileInput.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = new Image();
          img.onload = () => {
            stopProfileCam();
            if (camBox) camBox.style.display = 'none';
            applyStagedPreview(cropSquareAvatarDataUrl(img, 256));
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(f);
      });
    }

    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        stopProfileCam();
        if (camBox) camBox.style.display = 'none';
        stagedAvatar = undefined;
        stagedRemoveAvatar = true;
        const curName = document.getElementById('selfProfName')?.value || prof.name;
        if (previewEl) previewEl.textContent = initials(curName);
        removeBtn.style.display = 'none';
      });
    }

    if (camBtn && camBox && videoEl) {
      camBtn.addEventListener('click', () => {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          showToast('Browser tidak mendukung akses kamera langsung, silakan gunakan tombol Pilih Foto.', 'warning');
          return;
        }
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 480, height: 480 }, audio: false })
          .then(stream => {
            stopProfileCam();
            camStream = stream;
            videoEl.srcObject = stream;
            camBox.style.display = 'block';
          })
          .catch(() => {
            showToast('Izin kamera ditolak atau kamera sedang digunakan aplikasi lain.', 'warning');
          });
      });
    }

    if (snapBtn && videoEl) {
      snapBtn.addEventListener('click', () => {
        if (!videoEl.videoWidth) return;
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        const sw = videoEl.videoWidth;
        const sh = videoEl.videoHeight;
        const side = Math.min(sw, sh);
        const sx = Math.max(0, (sw - side) / 2);
        const sy = Math.max(0, (sh - side) / 2);
        ctx.translate(256, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(videoEl, sx, sy, side, side, 0, 0, 256, 256);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
        stopProfileCam();
        if (camBox) camBox.style.display = 'none';
        applyStagedPreview(dataUrl);
      });
    }

    if (cancelCamBtn) {
      cancelCamBtn.addEventListener('click', () => {
        stopProfileCam();
        if (camBox) camBox.style.display = 'none';
      });
    }

    // Event Listeners: 2-Step Clean Password Verification & Match Indicator
    const step1Card = document.getElementById('pwdStep1Card');
    const step2Card = document.getElementById('pwdStep2Card');
    const oldPwdInput = document.getElementById('selfProfOldPwd');
    const verifyOldBtn = document.getElementById('selfProfVerifyOldBtn');
    const resetStepBtn = document.getElementById('selfProfResetStepBtn');
    const oldPwdMsg = document.getElementById('selfProfOldPwdMsg');
    const newPwdInput = document.getElementById('selfProfNewPwd');
    const confirmPwdInput = document.getElementById('selfProfConfirmPwd');
    const matchHint = document.getElementById('selfProfMatchHint');

    function handleVerifyOldPassword() {
      if (!oldPwdInput) return;
      const enteredOld = oldPwdInput.value;
      const actualPwd = String(prof.currentPassword || 'password123');
      if (!enteredOld) {
        oldPwdVerified = false;
        if (oldPwdMsg) {
          oldPwdMsg.textContent = 'Masukkan kata sandi saat ini terlebih dahulu.';
          oldPwdMsg.style.color = '#DC2626';
          oldPwdMsg.style.display = 'block';
        }
        oldPwdInput.focus();
        return;
      }
      if (enteredOld === actualPwd) {
        oldPwdVerified = true;
        if (oldPwdMsg) oldPwdMsg.style.display = 'none';
        if (step1Card) step1Card.style.display = 'none';
        if (step2Card) step2Card.style.display = 'flex';
        if (newPwdInput) {
          newPwdInput.disabled = false;
          newPwdInput.focus();
        }
        if (confirmPwdInput) confirmPwdInput.disabled = false;
        updateFooterConfirmLabel();
      } else {
        oldPwdVerified = false;
        if (oldPwdMsg) {
          oldPwdMsg.textContent = 'Kata sandi saat ini tidak sesuai.';
          oldPwdMsg.style.color = '#DC2626';
          oldPwdMsg.style.display = 'block';
        }
        oldPwdInput.focus();
      }
    }

    function updateMatchIndicator() {
      if (!matchHint || !newPwdInput || !confirmPwdInput) return;
      const np = newPwdInput.value;
      const cp = confirmPwdInput.value;
      if (!cp) {
        matchHint.style.display = 'none';
        return;
      }
      matchHint.style.display = 'block';
      if (np.length >= 4 && np === cp) {
        matchHint.textContent = 'Kata sandi cocok.';
        matchHint.style.color = '#059669';
      } else if (np !== cp) {
        matchHint.textContent = 'Konfirmasi kata sandi belum sama.';
        matchHint.style.color = '#DC2626';
      } else {
        matchHint.textContent = 'Minimal 4 karakter.';
        matchHint.style.color = '#D97706';
      }
    }

    if (verifyOldBtn) verifyOldBtn.addEventListener('click', handleVerifyOldPassword);
    if (oldPwdInput) {
      oldPwdInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleVerifyOldPassword();
        }
      });
    }
    if (resetStepBtn) {
      resetStepBtn.addEventListener('click', () => {
        oldPwdVerified = false;
        if (oldPwdInput) oldPwdInput.value = '';
        if (newPwdInput) { newPwdInput.value = ''; newPwdInput.disabled = true; }
        if (confirmPwdInput) { confirmPwdInput.value = ''; confirmPwdInput.disabled = true; }
        if (matchHint) matchHint.style.display = 'none';
        if (step2Card) step2Card.style.display = 'none';
        if (step1Card) step1Card.style.display = 'flex';
        updateFooterConfirmLabel();
        if (oldPwdInput) oldPwdInput.focus();
      });
    }
    if (newPwdInput) newPwdInput.addEventListener('input', updateMatchIndicator);
    if (confirmPwdInput) confirmPwdInput.addEventListener('input', updateMatchIndicator);

    function bindPwdToggle(btnId, inputEl) {
      const btn = document.getElementById(btnId);
      if (!btn || !inputEl) return;
      btn.addEventListener('click', () => {
        const isPwd = inputEl.type === 'password';
        inputEl.type = isPwd ? 'text' : 'password';
        btn.innerHTML = isPwd ? ICON_EYE_OFF : ICON_EYE_OPEN;
        btn.setAttribute('title', isPwd ? 'Sembunyikan Kata Sandi' : 'Lihat Kata Sandi');
      });
    }
    bindPwdToggle('selfProfToggleOldPwd', oldPwdInput);
    bindPwdToggle('selfProfToggleNewPwd', newPwdInput);
    bindPwdToggle('selfProfToggleConfirmPwd', confirmPwdInput);
  }

  document.addEventListener('DOMContentLoaded', initShell);

  window.AuraApp = {
    ICONS,
    getBasePath,
    resolveAssetUrl,
    formatRupiah,
    formatCompactRupiah,
    formatDateIndo,
    initials,
    avatarHtml,
    contractBadge,
    roleBadge,
    showToast,
    openModal,
    openSelfProfileModal,
    initShell
  };
})(window, document);
