/**
 * AuraHR — Multi-Role HRMS Client-Side Data Store (localStorage Persistence)
 * Supports 3 Connected Roles: SUPER_ADMIN, HR, and KARYAWAN (ESS)
 */
(function (window) {
  'use strict';

  const STORAGE_KEY = 'aurahr_hrms_db_v1';
  const SESSION_KEY = 'aurahr_active_session_v1';

  function getApiUrl() {
    const proto = window.location.protocol;
    const host = window.location.hostname;
    if (proto !== 'http:' && proto !== 'https:') return null;
    if (host.endsWith('github.io') || host.endsWith('vercel.app')) return null;
    const path = window.location.pathname.replace(/\\/g, '/');
    return path.includes('/pages/') ? '../api/sync.php' : './api/sync.php';
  }

  let remoteEnabled = false;
  let memoryCache = null;

  function fetchInitialFromPhp() {
    const url = getApiUrl();
    if (!url) return null;
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', url + '?t=' + Date.now(), false);
      xhr.send(null);
      if (xhr.status === 200 && xhr.getResponseHeader('Content-Type')?.includes('application/json')) {
        const res = JSON.parse(xhr.responseText);
        if (res && res.ok && res.db) {
          remoteEnabled = true;
          return res.db;
        }
      }
    } catch (e) { /* Fallback to localStorage */ }
    return null;
  }

  function pushToPhp(action, payload) {
    if (!remoteEnabled) return;
    const url = getApiUrl();
    if (!url) return;
    try {
      const bodyStr = JSON.stringify({ action, payload });
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr,
        keepalive: bodyStr.length < 55000
      }).catch(() => {});
    } catch (e) { /* ignore */ }
  }

  const SEED_DATA = {
    departments: [
      { id: 'ENG', code: 'ENG', name: 'Engineering & Product', head: 'Arya Pratama, S.Kom', quota: 12, defaultPosition: 'Software Engineer', defaultSalary: 13500000, defaultAllowance: 2500000 },
      { id: 'SLS', code: 'SLS', name: 'Sales & Marketing', head: 'Clarissa Tanuwijaya', quota: 10, defaultPosition: 'Account Executive', defaultSalary: 10500000, defaultAllowance: 2200000 },
      { id: 'OPS', code: 'OPS', name: 'Operations & Logistik', head: 'Dimas Aditya Putra', quota: 8, defaultPosition: 'Operations Coordinator', defaultSalary: 9000000, defaultAllowance: 1500000 },
      { id: 'FIN', code: 'FIN', name: 'Finance & Legal', head: 'Linda Kusuma, C.A.', quota: 6, defaultPosition: 'Financial Analyst', defaultSalary: 12500000, defaultAllowance: 2300000 },
      { id: 'HRD', code: 'HRD', name: 'HR & General Affairs', head: 'Siti Rahmawati, S.Psi', quota: 6, defaultPosition: 'HR Operations Specialist', defaultSalary: 10000000, defaultAllowance: 1800000 }
    ],
    employees: [
      {
        id: 'EMP-001', nip: 'AUR-0001', name: 'Arya Pratama, S.Kom', email: 'arya.pratama@aurahr.id',
        phone: '0812-8800-1001', gender: 'Laki-laki', dept: 'Engineering & Product', position: 'Chief Technology Officer',
        contract: 'Tetap', active: true, joinDate: '2021-03-15', baseSalary: 28500000, allowance: 6500000, attendanceRate: 98
      },
      {
        id: 'EMP-002', nip: 'AUR-0021', name: 'Siti Rahmawati, S.Psi', email: 'siti.rahma@aurahr.id',
        phone: '0812-8800-1021', gender: 'Perempuan', dept: 'HR & General Affairs', position: 'Senior HR Specialist',
        contract: 'Tetap', active: true, joinDate: '2022-01-10', baseSalary: 14500000, allowance: 3000000, attendanceRate: 97
      },
      {
        id: 'EMP-003', nip: 'AUR-0108', name: 'Budi Santoso, S.T.', email: 'budi.santoso@aurahr.id',
        phone: '0813-9100-0108', gender: 'Laki-laki', dept: 'Engineering & Product', position: 'Senior Frontend Engineer',
        contract: 'Tetap', active: true, joinDate: '2022-06-12', baseSalary: 14000000, allowance: 2500000, attendanceRate: 100
      },
      {
        id: 'EMP-004', nip: 'AUR-0115', name: 'Nadia Kusuma Putri', email: 'nadia.putri@aurahr.id',
        phone: '0812-7744-0115', gender: 'Perempuan', dept: 'Engineering & Product', position: 'Lead UI/UX Designer',
        contract: 'Tetap', active: true, joinDate: '2023-03-04', baseSalary: 13500000, allowance: 2200000, attendanceRate: 96
      },
      {
        id: 'EMP-005', nip: 'AUR-0142', name: 'Rizky Pratama Wijaya', email: 'rizky.wijaya@aurahr.id',
        phone: '0857-2200-0142', gender: 'Laki-laki', dept: 'Sales & Marketing', position: 'Account Executive',
        contract: 'Kontrak', active: true, joinDate: '2024-07-19', baseSalary: 9500000, allowance: 2000000, attendanceRate: 93
      },
      {
        id: 'EMP-006', nip: 'AUR-0156', name: 'Dewi Anggraini, S.H.', email: 'dewi.anggraini@aurahr.id',
        phone: '0811-9400-0156', gender: 'Perempuan', dept: 'HR & General Affairs', position: 'People Operations Staff',
        contract: 'Tetap', active: true, joinDate: '2023-08-22', baseSalary: 9800000, allowance: 1700000, attendanceRate: 95
      },
      {
        id: 'EMP-007', nip: 'AUR-0189', name: 'Fajar Nugroho, S.E.', email: 'fajar.nugroho@aurahr.id',
        phone: '0812-6611-0189', gender: 'Laki-laki', dept: 'Finance & Legal', position: 'Senior Financial Analyst',
        contract: 'Tetap', active: true, joinDate: '2022-08-15', baseSalary: 12500000, allowance: 2300000, attendanceRate: 97
      },
      {
        id: 'EMP-008', nip: 'AUR-0210', name: 'Dimas Aditya Putra', email: 'dimas.putra@aurahr.id',
        phone: '0819-3300-0210', gender: 'Laki-laki', dept: 'Operations & Logistik', position: 'Supply Chain Coordinator',
        contract: 'Probation', active: true, joinDate: '2026-09-01', baseSalary: 8500000, allowance: 1500000, attendanceRate: 92
      },
      {
        id: 'EMP-009', nip: 'AUR-0234', name: 'Clarissa Tanuwijaya', email: 'clarissa.tan@aurahr.id',
        phone: '0812-5588-0234', gender: 'Perempuan', dept: 'Sales & Marketing', position: 'Digital Marketing Lead',
        contract: 'Tetap', active: true, joinDate: '2021-11-10', baseSalary: 15000000, allowance: 3200000, attendanceRate: 96
      },
      {
        id: 'EMP-010', nip: 'AUR-0267', name: 'Hendra Gunawan', email: 'hendra.gunawan@aurahr.id',
        phone: '0813-4411-0267', gender: 'Laki-laki', dept: 'Engineering & Product', position: 'Backend Engineer',
        contract: 'Kontrak', active: true, joinDate: '2024-05-14', baseSalary: 12000000, allowance: 2000000, attendanceRate: 94
      },
      {
        id: 'EMP-011', nip: 'AUR-0288', name: 'Linda Kusuma, C.A.', email: 'linda.kusuma@aurahr.id',
        phone: '0811-3009-0288', gender: 'Perempuan', dept: 'Finance & Legal', position: 'Finance & Tax Lead',
        contract: 'Tetap', active: true, joinDate: '2021-09-01', baseSalary: 17500000, allowance: 3500000, attendanceRate: 99
      },
      {
        id: 'EMP-012', nip: 'AUR-0305', name: 'Bagas Mahendra', email: 'bagas.mahendra@aurahr.id',
        phone: '0856-7712-0305', gender: 'Laki-laki', dept: 'Operations & Logistik', position: 'Fleet & Warehouse Specialist',
        contract: 'Nonaktif', active: false, joinDate: '2023-02-10', baseSalary: 8200000, allowance: 1200000, attendanceRate: 85
      }
    ],
    leaveRequests: [
      {
        id: 'LV-101', nip: 'AUR-0108', employeeName: 'Budi Santoso, S.T.', dept: 'Engineering & Product',
        type: 'Cuti Tahunan', startDate: '2026-12-07', endDate: '2026-12-09', days: 3,
        reason: 'Acara pernikahan adik kandung di Bandung', status: 'Pending', createdDate: '2026-12-03'
      },
      {
        id: 'LV-102', nip: 'AUR-0115', employeeName: 'Nadia Kusuma Putri', dept: 'Engineering & Product',
        type: 'Izin Sakit', startDate: '2026-12-04', endDate: '2026-12-05', days: 2,
        reason: 'Kontrol kesehatan & surat rujukan dokter terlampir', status: 'Pending', createdDate: '2026-12-03'
      },
      {
        id: 'LV-103', nip: 'AUR-0142', employeeName: 'Rizky Pratama Wijaya', dept: 'Sales & Marketing',
        type: 'Cuti Tahunan', startDate: '2026-12-10', endDate: '2026-12-11', days: 2,
        reason: 'Keperluan administrasi keluarga', status: 'Pending', createdDate: '2026-12-03'
      },
      {
        id: 'LV-100', nip: 'AUR-0108', employeeName: 'Budi Santoso, S.T.', dept: 'Engineering & Product',
        type: 'Cuti Tahunan', startDate: '2026-10-14', endDate: '2026-10-16', days: 3,
        reason: 'Liburan keluarga kuartal III', status: 'Approved', createdDate: '2026-10-10'
      },
      {
        id: 'LV-099', nip: 'AUR-0189', employeeName: 'Fajar Nugroho, S.E.', dept: 'Finance & Legal',
        type: 'Cuti Khusus', startDate: '2026-11-04', endDate: '2026-11-05', days: 2,
        reason: 'Pendampingan persalinan istri', status: 'Approved', createdDate: '2026-11-01'
      }
    ],
    essAttendances: [
      { id: 'ATT-01', nip: 'AUR-0108', employeeName: 'Budi Santoso, S.T.', dept: 'Engineering & Product', date: '2026-12-02', checkIn: '07:55:10 WIB', checkOut: '17:06:22 WIB', mode: 'WFO - Kantor Pusat Jakarta', status: 'Hadir Tepat Waktu', gps: '-6.2249, 106.8096 • SCBD Jakarta (32m)', note: 'Pengembangan antarmuka modul portal karyawan', photo: null, photoOut: null },
      { id: 'ATT-09', nip: 'AUR-0108', employeeName: 'Budi Santoso, S.T.', dept: 'Engineering & Product', date: '2026-12-01', checkIn: '07:56:00 WIB', checkOut: '17:08:00 WIB', mode: 'WFO - Kantor Pusat Jakarta', status: 'Hadir Tepat Waktu', gps: '-6.2249, 106.8096 • SCBD Jakarta (34m)', note: 'Integrasi modul dashboard & API presensi', photo: null, photoOut: null },
      { id: 'ATT-10', nip: 'AUR-0108', employeeName: 'Budi Santoso, S.T.', dept: 'Engineering & Product', date: '2026-11-30', checkIn: '07:52:00 WIB', checkOut: '17:05:00 WIB', mode: 'WFO - Kantor Pusat Jakarta', status: 'Hadir Tepat Waktu', gps: '-6.2249, 106.8096 • SCBD Jakarta (41m)', note: 'Optimasi komponen tabel Data Master', photo: null, photoOut: null }
    ],
    accounts: [
      { id: 'ACC-01', nip: 'AUR-0001', name: 'Arya Pratama, S.Kom', email: 'arya.pratama@aurahr.id', password: 'password123', role: 'SUPER_ADMIN', lastLogin: 'Hari ini, 08:10 WIB', active: true },
      { id: 'ACC-02', nip: 'AUR-0021', name: 'Siti Rahmawati, S.Psi', email: 'siti.rahma@aurahr.id', password: 'password123', role: 'HR', lastLogin: 'Hari ini, 07:58 WIB', active: true },
      { id: 'ACC-03', nip: 'AUR-0156', name: 'Dewi Anggraini, S.H.', email: 'dewi.anggraini@aurahr.id', password: 'password123', role: 'HR', lastLogin: 'Kemarin, 17:12 WIB', active: true },
      { id: 'ACC-04', nip: 'AUR-0108', name: 'Budi Santoso, S.T.', email: 'budi.santoso@aurahr.id', password: 'password123', role: 'KARYAWAN', lastLogin: 'Hari ini, 07:56 WIB', active: true },
      { id: 'ACC-05', nip: 'AUR-0115', name: 'Nadia Kusuma Putri', email: 'nadia.putri@aurahr.id', password: 'password123', role: 'KARYAWAN', lastLogin: 'Hari ini, 08:04 WIB', active: true },
      { id: 'ACC-06', nip: 'AUR-0142', name: 'Rizky Pratama Wijaya', email: 'rizky.wijaya@aurahr.id', password: 'password123', role: 'KARYAWAN', lastLogin: 'Belum pernah login', active: true },
      { id: 'ACC-07', nip: 'AUR-0189', name: 'Fajar Nugroho, S.E.', email: 'fajar.nugroho@aurahr.id', password: 'password123', role: 'KARYAWAN', lastLogin: 'Belum pernah login', active: true },
      { id: 'ACC-08', nip: 'AUR-0210', name: 'Dimas Aditya Putra', email: 'dimas.putra@aurahr.id', password: 'password123', role: 'KARYAWAN', lastLogin: 'Belum pernah login', active: true },
      { id: 'ACC-09', nip: 'AUR-0234', name: 'Clarissa Tanuwijaya', email: 'clarissa.tan@aurahr.id', password: 'password123', role: 'KARYAWAN', lastLogin: 'Belum pernah login', active: true },
      { id: 'ACC-10', nip: 'AUR-0267', name: 'Hendra Gunawan', email: 'hendra.gunawan@aurahr.id', password: 'password123', role: 'KARYAWAN', lastLogin: 'Belum pernah login', active: true },
      { id: 'ACC-11', nip: 'AUR-0288', name: 'Linda Kusuma, C.A.', email: 'linda.kusuma@aurahr.id', password: 'password123', role: 'KARYAWAN', lastLogin: 'Belum pernah login', active: true },
      { id: 'ACC-12', nip: 'AUR-0305', name: 'Bagas Mahendra', email: 'bagas.mahendra@aurahr.id', password: 'password123', role: 'KARYAWAN', lastLogin: '12 Okt 2026', active: false }
    ],
    otpRequests: [],
    holidays: [
      { id: 'HL-01', title: 'Hari Raya Natal & Cuti Bersama', startDate: '2026-12-25', endDate: '2026-12-26', category: 'Libur Nasional', description: 'Operasional kantor diliburkan sesuai ketetapan SKB 3 Menteri.' },
      { id: 'HL-02', title: 'Libur Tahun Baru Masehi 2027', startDate: '2027-01-01', endDate: '2027-01-01', category: 'Libur Nasional', description: 'Libur resmi pergantian tahun baru bagi seluruh divisi.' },
      { id: 'HL-03', title: 'Libur Hari Raya Idul Fitri 1448 H', startDate: '2027-03-19', endDate: '2027-03-23', category: 'Cuti Bersama', description: 'Libur Nasional & Cuti Bersama Idul Fitri tanpa memotong kuota cuti tahunan.' }
    ]
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function formatLocalIsoDate(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function loadDB() {
    if (memoryCache) return memoryCache;

    const remoteDb = fetchInitialFromPhp();
    if (remoteDb) {
      remoteDb.otpRequests = remoteDb.otpRequests || [];
      remoteDb.holidays = remoteDb.holidays || [];
      memoryCache = remoteDb;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteDb)); } catch (e) { /* ignore */ }
      return memoryCache;
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = clone(SEED_DATA);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        memoryCache = initial;
        return memoryCache;
      }
      const parsed = JSON.parse(raw);
      parsed.otpRequests = parsed.otpRequests || [];
      parsed.holidays = parsed.holidays || clone(SEED_DATA.holidays);
      let repaired = false;
      if (Array.isArray(parsed.employees)) {
        parsed.accounts = Array.isArray(parsed.accounts) ? parsed.accounts : [];
        parsed.employees.forEach((e, idx) => {
          if (!e.id) {
            e.id = 'EMP-FIX-' + String(e.nip || idx).replace(/\W+/g, '');
            repaired = true;
          }
          if (!e._accSynced) {
            const hasAcc = parsed.accounts.some(a =>
              String(a.nip || '').toUpperCase() === String(e.nip || '').toUpperCase() ||
              String(a.email || '').toLowerCase() === String(e.email || '').toLowerCase()
            );
            if (!hasAcc && e.nip && e.email) {
              parsed.accounts.push({
                id: 'ACC-' + String(e.nip).replace(/\W+/g, ''),
                nip: e.nip,
                name: e.name,
                email: e.email,
                password: 'password123',
                role: 'KARYAWAN',
                lastLogin: 'Belum pernah login',
                active: e.active !== false
              });
            }
            e._accSynced = true;
            repaired = true;
          }
        });
      }
      memoryCache = parsed;
      if (repaired) saveDB(parsed);
      return memoryCache;
    } catch (e) {
      memoryCache = clone(SEED_DATA);
      return memoryCache;
    }
  }

  function saveDB(db) {
    memoryCache = db;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  const AuraStore = {
    getDB() {
      return loadDB();
    },

    resetDemoData() {
      const fresh = clone(SEED_DATA);
      saveDB(fresh);
      return fresh;
    },

    /* ---------------- AUTH & MULTI-ROLE SESSION ---------------- */
    getSession() {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) { /* ignore */ }
      return null;
    },

    login(identifier, password) {
      const db = loadDB();
      const q = (identifier || '').trim().toLowerCase();
      const acc = db.accounts.find(a =>
        a.email.toLowerCase() === q ||
        a.nip.toLowerCase() === q ||
        a.name.toLowerCase() === q
      );

      if (!acc) {
        return { ok: false, message: 'Email atau NIP tidak terdaftar dalam sistem.' };
      }
      if (!acc.active) {
        return { ok: false, message: 'Akun Anda sedang dinonaktifkan oleh Super Admin.' };
      }
      if (!password || acc.password !== password) {
        return { ok: false, message: 'Kata sandi yang Anda masukkan salah.' };
      }

      const emp = db.employees.find(e => e.nip === acc.nip);
      const session = {
        id: acc.id,
        nip: acc.nip,
        name: emp ? emp.name : acc.name,
        email: acc.email,
        role: acc.role,
        title: emp ? emp.position : (acc.role === 'SUPER_ADMIN' ? 'System Administrator' : 'Staff'),
        avatar: acc.avatar || (emp ? emp.avatar : null) || null
      };
      acc.lastLogin = 'Baru saja';
      saveDB(db);
      pushToPhp('updateLastLogin', { id: acc.id });
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return { ok: true, session };
    },

    switchRoleQuick(role) {
      const db = loadDB();
      const acc = db.accounts.find(a => a.role === role && a.active) || db.accounts[0];
      const emp = db.employees.find(e => e.nip === acc.nip);
      const session = {
        id: acc.id,
        nip: acc.nip,
        name: emp ? emp.name : acc.name,
        email: acc.email,
        role: acc.role,
        title: emp ? emp.position : acc.role,
        avatar: acc.avatar || (emp ? emp.avatar : null) || null
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return session;
    },

    getOwnProfile() {
      const db = loadDB();
      const sess = this.getSession();
      if (!sess) return null;
      const acc = (db.accounts || []).find(a => a.id === sess.id || a.nip === sess.nip) || {};
      const emp = (db.employees || []).find(e => e.nip === (acc.nip || sess.nip)) || null;
      return {
        userId: acc.id || sess.id,
        nip: acc.nip || sess.nip,
        name: (emp && emp.name) || acc.name || sess.name || '',
        email: acc.email || (emp && emp.email) || sess.email || '',
        phone: (emp && emp.phone) || acc.phone || '',
        gender: (emp && emp.gender) || 'Laki-laki',
        dept: (emp && emp.dept) || acc.dept || '-',
        position: (emp && emp.position) || acc.position || sess.title || '',
        contract: (emp && emp.contract) || 'Tetap',
        role: acc.role || sess.role,
        avatar: acc.avatar || (emp && emp.avatar) || sess.avatar || null,
        hasEmployeeRecord: Boolean(emp),
        currentPassword: acc.password || 'password123'
      };
    },

    updateOwnProfile(payload) {
      const db = loadDB();
      const sess = this.getSession();
      if (!sess) return Promise.resolve({ ok: false, message: 'Sesi login tidak ditemukan.' });

      const acc = (db.accounts || []).find(a => a.id === sess.id || a.nip === sess.nip);
      const emp = (db.employees || []).find(e => e.nip === (acc ? acc.nip : sess.nip));
      const nip = (acc && acc.nip) || sess.nip;
      const userId = (acc && acc.id) || sess.id;

      const cleanName = String(payload.name || '').trim();
      const cleanEmail = String(payload.email || '').trim();
      const cleanPhone = String(payload.phone || '').trim();
      const cleanGender = payload.gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki';
      const cleanPos = String(payload.position || '').trim();
      const oldPassword = String(payload.oldPassword || '');
      const newPassword = String(payload.newPassword || '').trim();

      if (cleanName.length < 3) {
        return Promise.resolve({ ok: false, message: 'Nama lengkap minimal 3 karakter.' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return Promise.resolve({ ok: false, message: 'Format email tidak valid.' });
      }
      const dupEmail = (db.accounts || []).some(a =>
        a.id !== userId && a.nip !== nip && String(a.email || '').toLowerCase() === cleanEmail.toLowerCase()
      );
      if (dupEmail) {
        return Promise.resolve({ ok: false, message: 'Email tersebut sudah dipakai akun lain.' });
      }
      if (newPassword) {
        const currentStoredPwd = acc ? String(acc.password || 'password123') : 'password123';
        if (!oldPassword || oldPassword !== currentStoredPwd) {
          return Promise.resolve({ ok: false, message: 'Kata sandi lama tidak sesuai.' });
        }
        if (newPassword.length < 4) {
          return Promise.resolve({ ok: false, message: 'Kata sandi baru minimal 4 karakter.' });
        }
      }

      const removeAvatar = Boolean(payload.removeAvatar);
      const hasNewAvatar = Object.prototype.hasOwnProperty.call(payload, 'avatar');
      let nextAvatar = (acc && acc.avatar) || (emp && emp.avatar) || sess.avatar || null;
      if (removeAvatar) {
        nextAvatar = null;
      } else if (hasNewAvatar) {
        nextAvatar = payload.avatar || null;
      }

      if (acc) {
        acc.name = cleanName;
        acc.email = cleanEmail;
        acc.phone = cleanPhone;
        acc.avatar = nextAvatar;
        if (cleanPos) acc.position = cleanPos;
        if (newPassword) acc.password = newPassword;
      }
      if (emp) {
        emp.name = cleanName;
        emp.email = cleanEmail;
        emp.phone = cleanPhone;
        emp.gender = cleanGender;
        emp.avatar = nextAvatar;
        if (cleanPos && (sess.role === 'SUPER_ADMIN' || sess.role === 'HR')) {
          emp.position = cleanPos;
        }
      }

      // Sinkronkan nama pada riwayat cuti & presensi agar tampilan konsisten
      (db.leaveRequests || []).forEach(l => {
        if (l.nip === nip) l.employeeName = cleanName;
      });
      (db.essAttendances || []).forEach(a => {
        if (a.nip === nip) a.employeeName = cleanName;
      });

      const updatedSession = Object.assign({}, sess, {
        name: cleanName,
        email: cleanEmail,
        title: (emp && emp.position) || cleanPos || sess.title,
        avatar: nextAvatar
      });
      localStorage.setItem(SESSION_KEY, JSON.stringify(updatedSession));
      saveDB(db);

      const url = getApiUrl();
      if (!remoteEnabled || !url) {
        return Promise.resolve({ ok: true, profile: this.getOwnProfile() });
      }

      const phpPayload = {
        userId,
        nip,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        gender: cleanGender,
        position: (sess.role === 'SUPER_ADMIN' || sess.role === 'HR') ? cleanPos : '',
        oldPassword,
        newPassword,
        removeAvatar
      };
      if (hasNewAvatar) phpPayload.avatar = payload.avatar;

      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateOwnProfile', payload: phpPayload })
      })
        .then(r => r.json())
        .then(res => {
          if (res && res.ok === false) {
            return { ok: false, message: res.error || 'Gagal menyimpan profil ke server.' };
          }
          if (res && (hasNewAvatar || removeAvatar)) {
            const finalAvatar = res.avatar || null;
            if (acc) acc.avatar = finalAvatar;
            if (emp) emp.avatar = finalAvatar;
            updatedSession.avatar = finalAvatar;
            localStorage.setItem(SESSION_KEY, JSON.stringify(updatedSession));
            saveDB(db);
          }
          return { ok: true, profile: this.getOwnProfile() };
        })
        .catch(() => ({ ok: true, profile: this.getOwnProfile() }));
    },

    logout() {
      localStorage.removeItem(SESSION_KEY);
    },

    /* ---------------- EMPLOYEES CRUD ---------------- */
    getEmployees() {
      return loadDB().employees;
    },

    getEmployeeById(id) {
      return loadDB().employees.find(e => e.id === id) || null;
    },

    generateNextNip() {
      const db = loadDB();
      let maxNum = 305;
      [...db.employees, ...db.accounts].forEach(item => {
        const m = String(item.nip || '').match(/(\d+)/);
        if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
      });
      return 'AUR-' + String(maxNum + 1).padStart(4, '0');
    },

    saveEmployee(payload) {
      const db = loadDB();
      if (payload.id) {
        const idx = db.employees.findIndex(e => e.id === payload.id);
        if (idx !== -1) {
          const oldNip = db.employees[idx].nip;
          const oldEmail = db.employees[idx].email;
          db.employees[idx] = Object.assign({}, db.employees[idx], payload, { _accSynced: true });
          const acc = (db.accounts || []).find(a =>
            a.nip === oldNip || String(a.email || '').toLowerCase() === String(oldEmail || '').toLowerCase()
          );
          if (acc) {
            acc.nip = db.employees[idx].nip;
            acc.name = db.employees[idx].name;
            acc.email = db.employees[idx].email;
            acc.active = db.employees[idx].active !== false;
            if (Object.prototype.hasOwnProperty.call(payload, 'avatar')) {
              acc.avatar = payload.avatar;
            }
          }
          saveDB(db);
          const syncBody = Object.assign({}, db.employees[idx]);
          if (payload.removeAvatar) syncBody.removeAvatar = true;
          pushToPhp('saveEmployee', syncBody);
          return { mode: 'edit', employee: db.employees[idx] };
        }
      }
      const cleanPayload = Object.assign({}, payload);
      delete cleanPayload.id;
      const uid = Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 4);
      const newEmp = Object.assign({
        id: 'EMP-' + uid.toUpperCase(),
        attendanceRate: 100
      }, cleanPayload);
      db.employees.unshift(newEmp);

      // Otomatis buatkan akun Portal Karyawan (ESS) jika email belum terdaftar
      const existsAcc = db.accounts.some(a => a.email.toLowerCase() === newEmp.email.toLowerCase());
      if (!existsAcc) {
        db.accounts.push({
          id: 'ACC-' + uid.toUpperCase(),
          nip: newEmp.nip,
          name: newEmp.name,
          email: newEmp.email,
          password: 'password123',
          role: 'KARYAWAN',
          lastLogin: 'Belum pernah login',
          active: newEmp.active !== false
        });
      }

      saveDB(db);
      pushToPhp('saveEmployee', newEmp);
      return { mode: 'create', employee: newEmp };
    },

    deleteEmployee(id) {
      const db = loadDB();
      const target = db.employees.find(e => e.id === id);
      if (target && Array.isArray(db.accounts)) {
        db.accounts = db.accounts.filter(a => a.nip !== target.nip);
      }
      db.employees = db.employees.filter(e => e.id !== id);
      saveDB(db);
      pushToPhp('deleteEmployee', { id });
    },

    /* ---------------- LEAVE REQUESTS (ESS <-> HR SYNC) ---------------- */
    getLeaveRequests() {
      return loadDB().leaveRequests;
    },

    submitLeaveRequest(req) {
      const db = loadDB();
      const start = new Date(req.startDate);
      const end = new Date(req.endDate);
      const diffDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
      const item = {
        id: 'LV-' + Math.floor(100 + Math.random() * 900),
        nip: req.nip,
        employeeName: req.employeeName,
        dept: req.dept,
        type: req.type,
        startDate: req.startDate,
        endDate: req.endDate,
        days: diffDays,
        reason: req.reason,
        status: 'Pending',
        createdDate: formatLocalIsoDate(new Date())
      };
      db.leaveRequests.unshift(item);
      saveDB(db);
      pushToPhp('submitLeave', item);
      return item;
    },

    updateLeaveStatus(id, status) {
      const db = loadDB();
      const item = db.leaveRequests.find(l => l.id === id);
      if (item) {
        item.status = status;
        saveDB(db);
        pushToPhp('updateLeaveStatus', { id, status });
      }
      return item;
    },

    /* ---------------- ESS ATTENDANCE ---------------- */
    getEssAttendances(nip) {
      return loadDB().essAttendances.filter(a => !nip || a.nip === nip);
    },

    toggleCheckInOut(nip, modeText, extra = {}) {
      const db = loadDB();
      const emp = db.employees.find(e => e.nip === nip);
      const now = new Date();
      const timeStr = now.toTimeString().slice(0, 8) + ' WIB';
      const todayIso = formatLocalIsoDate(now);
      let todayRec = db.essAttendances.find(a => a.nip === nip && !a.checkOut);
      if (todayRec) {
        todayRec.checkOut = timeStr;
        if (extra.note) todayRec.note = extra.note;
        if (extra.photo) todayRec.photoOut = extra.photo;
        if (extra.gps) todayRec.gps = extra.gps;
        if (emp) {
          todayRec.employeeName = emp.name;
          todayRec.dept = emp.dept;
        }
        saveDB(db);
        pushToPhp('toggleCheckInOut', { action: 'checkout', nip, record: todayRec });
        return { action: 'checkout', record: todayRec };
      }
      // Deteksi otomatis Hadir Tepat Waktu vs Terlambat (toleransi shift 08:15 WIB)
      const totalMinutes = now.getHours() * 60 + now.getMinutes();
      const autoStatus = extra.status || (totalMinutes <= (8 * 60 + 15) ? 'Hadir Tepat Waktu' : 'Terlambat');
      const newRec = {
        id: 'ATT-' + Date.now().toString().slice(-4),
        nip,
        employeeName: emp ? emp.name : nip,
        dept: emp ? emp.dept : '-',
        date: todayIso,
        checkIn: timeStr,
        checkOut: null,
        mode: modeText || 'WFO - Kantor Pusat Jakarta',
        status: autoStatus,
        gps: extra.gps || '-6.2249, 106.8096 • SCBD Jakarta (38m)',
        note: extra.note || '',
        photo: extra.photo || null,
        photoOut: null
      };
      db.essAttendances.unshift(newRec);
      saveDB(db);
      pushToPhp('toggleCheckInOut', { action: 'checkin', nip, record: newRec });
      return { action: 'checkin', record: newRec };
    },

    /* ---------------- SUPER ADMIN RBAC & DEPARTMENTS ---------------- */
    getAccounts() {
      const db = loadDB();
      const empByNip = new Map((db.employees || []).map(e => [String(e.nip || '').toUpperCase(), e]));
      const roleOrder = { SUPER_ADMIN: 0, HR: 1, KARYAWAN: 2 };
      return (db.accounts || []).map(acc => {
        const emp = empByNip.get(String(acc.nip || '').toUpperCase());
        return Object.assign({}, acc, {
          name: (emp && emp.name) || acc.name,
          dept: acc.dept && acc.dept !== '-' ? acc.dept : (emp ? emp.dept : '-'),
          position: acc.position || (emp ? emp.position : ''),
          phone: acc.phone || (emp ? emp.phone : ''),
          avatar: acc.avatar || (emp ? emp.avatar : null) || null
        });
      }).sort((a, b) => {
        const ra = roleOrder[a.role] ?? 9;
        const rb = roleOrder[b.role] ?? 9;
        if (ra !== rb) return ra - rb;
        return String(a.nip || '').localeCompare(String(b.nip || ''));
      });
    },

    updateAccountRole(accId, newRole) {
      const db = loadDB();
      const acc = db.accounts.find(a => a.id === accId);
      if (acc) {
        acc.role = newRole;
        saveDB(db);
        pushToPhp('updateAccountRole', { id: accId, role: newRole });
      }
      return acc;
    },

    toggleAccountActive(accId) {
      const db = loadDB();
      const acc = db.accounts.find(a => a.id === accId);
      if (acc) {
        acc.active = !acc.active;
        const emp = (db.employees || []).find(e => String(e.nip || '').toUpperCase() === String(acc.nip || '').toUpperCase());
        if (emp) {
          emp.active = acc.active;
          if (!acc.active) {
            emp.contract = 'Nonaktif';
          } else if (emp.contract === 'Nonaktif') {
            emp.contract = 'Tetap';
          }
        }
        saveDB(db);
        pushToPhp('toggleAccountActive', { id: accId, active: acc.active });
      }
      return acc;
    },

    addAccount(payload) {
      const db = loadDB();
      const nipUpper = String(payload.nip || '').trim().toUpperCase();
      const emailLower = String(payload.email || '').trim().toLowerCase();
      if (db.accounts.some(a => a.nip.toUpperCase() === nipUpper)) {
        return { ok: false, message: `NIP ${nipUpper} sudah digunakan oleh akun lain.` };
      }
      if (db.accounts.some(a => a.email.toLowerCase() === emailLower)) {
        return { ok: false, message: `Email ${payload.email} sudah terdaftar.` };
      }
      const uid = Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 4);
      const acc = {
        id: 'ACC-' + uid.toUpperCase(),
        nip: nipUpper,
        name: payload.name,
        email: payload.email.trim(),
        password: payload.password || 'password123',
        role: payload.role,
        lastLogin: 'Belum pernah login',
        active: true
      };
      db.accounts.unshift(acc);
      saveDB(db);
      pushToPhp('addAccount', acc);
      return { ok: true, account: acc };
    },

    deleteAccount(accId) {
      const db = loadDB();
      db.accounts = db.accounts.filter(a => a.id !== accId);
      saveDB(db);
      pushToPhp('deleteAccount', { id: accId });
    },

    deleteDepartment(deptId) {
      const db = loadDB();
      const target = db.departments.find(d => d.id === deptId);
      if (!target) return { ok: false, message: 'Departemen tidak ditemukan.' };
      const empCount = (db.employees || []).filter(e => e.dept === target.name).length;
      if (empCount > 0) {
        return {
          ok: false,
          message: `Departemen "${target.name}" masih menaungi ${empCount} pegawai terdaftar. Pindahkan atau hapus pegawai terlebih dahulu.`
        };
      }
      db.departments = db.departments.filter(d => d.id !== deptId);
      saveDB(db);
      pushToPhp('deleteDepartment', { id: deptId });
      return { ok: true, dept: target };
    },

    /* ---------------- COMPANY HOLIDAYS & ANNOUNCEMENTS (SUPER ADMIN) ---------------- */
    getHolidays() {
      const db = loadDB();
      return (db.holidays || []).slice().sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
    },

    addHoliday(payload) {
      const db = loadDB();
      db.holidays = db.holidays || [];
      const item = {
        id: 'HL-' + Date.now().toString(36).slice(-4).toUpperCase(),
        title: String(payload.title || '').trim(),
        startDate: payload.startDate,
        endDate: payload.endDate || payload.startDate,
        category: payload.category || 'Libur Nasional',
        description: String(payload.description || '').trim()
      };
      db.holidays.push(item);
      db.holidays.sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
      saveDB(db);
      pushToPhp('addHoliday', item);
      return item;
    },

    deleteHoliday(id) {
      const db = loadDB();
      db.holidays = (db.holidays || []).filter(h => h.id !== id);
      saveDB(db);
      pushToPhp('deleteHoliday', { id });
    },

    resetAccountPassword(accId, newPassword) {
      const db = loadDB();
      const acc = db.accounts.find(a => a.id === accId);
      if (acc) {
        acc.password = String(newPassword || 'password123').trim();
        saveDB(db);
        pushToPhp('resetAccountPassword', { id: accId, password: acc.password });
      }
      return acc;
    },

    /* ---------------- SUPER ADMIN <-> WHATSAPP OTP RESET ---------------- */
    syncFromServerAsync() {
      const url = getApiUrl();
      if (!url) {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) memoryCache = JSON.parse(raw);
        } catch (e) { /* ignore */ }
        return Promise.resolve(loadDB());
      }
      return fetch(url + '?t=' + Date.now())
        .then(r => r.json())
        .then(res => {
          if (res && res.ok && res.db) {
            remoteEnabled = true;
            res.db.otpRequests = res.db.otpRequests || [];
            res.db.holidays = res.db.holidays || [];
            memoryCache = res.db;
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(res.db)); } catch (e) { /* ignore */ }
          }
          return loadDB();
        })
        .catch(() => loadDB());
    },

    checkOtpStatusAsync(otpId) {
      const url = getApiUrl();
      if (!url) {
        return this.syncFromServerAsync().then(db => (db.otpRequests || []).find(o => o.id === otpId) || null);
      }
      return fetch(url + '?checkOtp=' + encodeURIComponent(otpId) + '&t=' + Date.now())
        .then(r => r.json())
        .then(res => (res && res.ok ? res.otp : null))
        .catch(() => {
          const db = loadDB();
          return (db.otpRequests || []).find(o => o.id === otpId) || null;
        });
    },

    getOtpRequests() {
      const db = loadDB();
      const statusWeight = { Pending: 0, Sent: 1, Completed: 2, Rejected: 3 };
      return (db.otpRequests || []).slice().sort((a, b) => {
        const wa = statusWeight[a.status] ?? 9;
        const wb = statusWeight[b.status] ?? 9;
        if (wa !== wb) return wa - wb;
        const ta = Number(a.createdTs || 0);
        const tb = Number(b.createdTs || 0);
        if (ta && tb && ta !== tb) return tb - ta;
        return 0;
      });
    },

    createOtpRequest({ userId, nip, name, email, phone }) {
      const db = loadDB();
      db.otpRequests = (db.otpRequests || []).map(o => {
        if (o.userId === userId && (o.status === 'Pending' || o.status === 'Sent')) {
          return Object.assign({}, o, { status: 'Rejected' });
        }
        return o;
      });
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const now = new Date();
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const reqItem = {
        id: 'OTP-' + Date.now().toString(36).slice(-5).toUpperCase(),
        userId,
        nip: nip || '-',
        name: name || email,
        email: email || '-',
        phone: String(phone || '').trim(),
        code,
        status: 'Pending',
        createdTs: now.getTime(),
        requestedAt: `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`
      };
      db.otpRequests.unshift(reqItem);
      saveDB(db);
      pushToPhp('createOtpRequest', reqItem);
      return reqItem;
    },

    approveOtpRequest(otpId, updatedPhone) {
      const db = loadDB();
      const item = (db.otpRequests || []).find(o => o.id === otpId);
      if (item) {
        item.status = 'Sent';
        if (updatedPhone) item.phone = String(updatedPhone).trim();
        saveDB(db);
        pushToPhp('approveOtpRequest', { id: otpId, phone: item.phone });
      }
      return item;
    },

    rejectOtpRequest(otpId) {
      const db = loadDB();
      const item = (db.otpRequests || []).find(o => o.id === otpId);
      if (item) {
        item.status = 'Rejected';
        saveDB(db);
        pushToPhp('rejectOtpRequest', { id: otpId });
      }
      return item;
    },

    completeOtpReset(otpId, userId, newPassword) {
      const db = loadDB();
      const cleanPwd = String(newPassword || 'password123').trim();
      const acc = db.accounts.find(a => a.id === userId);
      if (acc) acc.password = cleanPwd;
      const item = (db.otpRequests || []).find(o => o.id === otpId);
      if (item) item.status = 'Completed';
      saveDB(db);
      pushToPhp('completeOtpReset', { otpId, userId, password: cleanPwd });
      return acc;
    },

    buildWhatsAppOtpUrl(phone, userName, nip, otpCode) {
      let digits = String(phone || '').replace(/\D+/g, '');
      if (digits.startsWith('0')) digits = '62' + digits.slice(1);
      else if (digits.startsWith('8')) digits = '62' + digits;
      const msg = [
        '*[AuraHR Security — Kode OTP Reset Sandi]*',
        '',
        `Halo *${userName}* (${nip}),`,
        'Permintaan reset kata sandi akun AuraHR Anda telah disetujui oleh Super Admin.',
        '',
        `🔑 Kode OTP Anda: *${otpCode}*`,
        '',
        'Silakan masukkan 6 digit kode OTP di atas pada halaman Login AuraHR untuk membuat kata sandi baru. Jangan berikan kode ini kepada pihak lain.'
      ].join('\n');
      return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
    },

    addDepartment(payload) {
      const db = loadDB();
      const code = String(payload.code || '').trim().toUpperCase();
      if (db.departments.some(d => d.id.toUpperCase() === code || d.name.toLowerCase() === String(payload.name || '').trim().toLowerCase())) {
        return { ok: false, message: 'Kode atau nama departemen sudah terdaftar.' };
      }
      const dept = {
        id: code,
        code,
        name: String(payload.name || '').trim(),
        head: String(payload.head || '').trim(),
        quota: Number(payload.quota) || 10,
        defaultPosition: String(payload.defaultPosition || 'Staff').trim() || 'Staff',
        defaultSalary: Number(payload.defaultSalary) || 10000000,
        defaultAllowance: Number(payload.defaultAllowance) >= 0 ? Number(payload.defaultAllowance) : 2000000
      };
      db.departments.push(dept);
      saveDB(db);
      pushToPhp('addDepartment', dept);
      return { ok: true, dept };
    },

    getDepartmentsWithCounts() {
      const db = loadDB();
      return db.departments.map(d => {
        const emps = db.employees.filter(e => e.dept === d.name && e.active && e.contract !== 'Nonaktif');
        const totalBase = emps.reduce((s, e) => s + Number(e.baseSalary || 0), 0);
        const totalAllow = emps.reduce((s, e) => s + Number(e.allowance || 0), 0);
        const avgAtt = emps.length
          ? (emps.reduce((s, e) => s + Number(e.attendanceRate !== undefined ? e.attendanceRate : 0), 0) / emps.length).toFixed(1)
          : '0.0';
        const deduction = Math.round((totalBase + totalAllow) * 0.05);
        return Object.assign({
          defaultPosition: 'Staff',
          defaultSalary: 10000000,
          defaultAllowance: 2000000
        }, d, {
          headcount: emps.length,
          avgAttendance: Number(avgAtt),
          totalBase,
          totalAllow,
          deduction,
          netPayroll: totalBase + totalAllow - deduction
        });
      });
    },

    updateDepartment(deptId, payload) {
      const db = loadDB();
      const d = db.departments.find(x => x.id === deptId);
      if (!d) return { ok: false, message: 'Departemen tidak ditemukan.' };
      if (payload.name !== undefined) {
        const cleanName = String(payload.name).trim();
        if (!cleanName) return { ok: false, message: 'Nama departemen wajib diisi.' };
        if (db.departments.some(x => x.id !== deptId && x.name.toLowerCase() === cleanName.toLowerCase())) {
          return { ok: false, message: `Nama departemen "${cleanName}" sudah digunakan.` };
        }
        const oldName = d.name;
        if (oldName !== cleanName) {
          d.name = cleanName;
          (db.employees || []).forEach(e => {
            if (e.dept === oldName) e.dept = cleanName;
          });
          (db.leaveRequests || []).forEach(l => {
            if (l.dept === oldName) l.dept = cleanName;
          });
          (db.essAttendances || []).forEach(a => {
            if (a.dept === oldName) a.dept = cleanName;
          });
        }
      }
      if (payload.head !== undefined) d.head = String(payload.head).trim() || d.head;
      if (payload.quota !== undefined) d.quota = Number(payload.quota) || d.quota;
      if (payload.defaultPosition !== undefined) d.defaultPosition = String(payload.defaultPosition).trim() || 'Staff';
      if (payload.defaultSalary !== undefined) d.defaultSalary = Number(payload.defaultSalary) || 10000000;
      if (payload.defaultAllowance !== undefined) d.defaultAllowance = Number(payload.defaultAllowance) >= 0 ? Number(payload.defaultAllowance) : 0;
      saveDB(db);
      pushToPhp('updateDepartment', d);
      return { ok: true, dept: d };
    },

    updateDepartmentQuota(deptId, newQuota) {
      return this.updateDepartment(deptId, { quota: newQuota });
    },

    /* ---------------- DASHBOARD SUMMARY METRICS & REAL ATTENDANCE ANALYTICS ---------------- */
    getMetrics() {
      const db = loadDB();
      const activeEmps = db.employees.filter(e => e.active && e.contract !== 'Nonaktif');
      const activeNips = new Set(activeEmps.map(e => e.nip));
      const todayIso = formatLocalIsoDate(new Date());

      // Hitung karyawan aktif yang benar-benar sudah Check-In hari ini
      const todayPresentSet = new Set(
        (db.essAttendances || [])
          .filter(a => a.date === todayIso && (!activeNips.size || activeNips.has(a.nip)))
          .map(a => a.nip)
      );
      const todayPresentCount = todayPresentSet.size;
      const todayRate = activeEmps.length
        ? ((todayPresentCount / activeEmps.length) * 100).toFixed(1).replace(/\.0$/, '')
        : '0';

      const pendingLeaves = db.leaveRequests.filter(l => l.status === 'Pending').length;
      const pendingOtps = (db.otpRequests || []).filter(o => o.status === 'Pending').length;
      const totalPayroll = activeEmps.reduce((s, e) => {
        const gross = Number(e.baseSalary || 0) + Number(e.allowance || 0);
        return s + Math.round(gross * 0.95);
      }, 0);
      return {
        activeCount: activeEmps.length,
        totalCount: db.employees.length,
        todayPresentCount,
        avgAttendance: todayRate,
        pendingLeaves,
        pendingOtps,
        totalPayroll
      };
    },

    getAttendanceAnalytics(rangeMode = 'daily7') {
      const db = loadDB();
      const activeEmps = db.employees.filter(e => e.active && e.contract !== 'Nonaktif');
      const denom = Math.max(1, activeEmps.length);
      const logs = db.essAttendances || [];
      const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const now = new Date();

      if (rangeMode === 'monthly') {
        const labels = [];
        const rates = [];
        const details = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          labels.push(`${monthsShort[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`);
          // Hitung unik pasangan (nip + tanggal) pada bulan tersebut dibanding kapasitas kerja (denom * 22 hari kerja)
          const uniqueEmpDays = new Set(
            logs.filter(a => String(a.date || '').startsWith(ym)).map(a => `${a.nip}|${a.date}`)
          ).size;
          const targetCapacity = denom * 22;
          const pct = Number(Math.min(100, (uniqueEmpDays / targetCapacity) * 100).toFixed(1));
          rates.push(pct);
          details.push(`${uniqueEmpDays} dari ${targetCapacity} hari-orang (${ logs.filter(a => String(a.date || '').startsWith(ym)).length } log)`);
        }
        return { labels, rates, details, activeCount: activeEmps.length };
      }

      // Default: 7 Hari Terakhir (Real-Time per tanggal dari tabel attendances)
      const labels = [];
      const rates = [];
      const details = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const iso = formatLocalIsoDate(d);
        const lbl = i === 0 ? `Hari Ini (${d.getDate()} ${monthsShort[d.getMonth()]})` : `${d.getDate()} ${monthsShort[d.getMonth()]}`;
        labels.push(lbl);
        const presentNips = new Set(logs.filter(a => a.date === iso).map(a => a.nip));
        const count = presentNips.size;
        const pct = Number(Math.min(100, (count / denom) * 100).toFixed(1));
        rates.push(pct);
        details.push(`${count} dari ${activeEmps.length} karyawan hadir`);
      }
      return { labels, rates, details, activeCount: activeEmps.length };
    }
  };

  window.AuraStore = AuraStore;
})(window);
