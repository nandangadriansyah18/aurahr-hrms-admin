<?php
/**
 * AuraHR Enterprise HRMS — PHP REST API Endpoint (MySQL <-> Client-Side Store)
 * Mendukung GET (muat seluruh state dari MySQL) dan POST (mutasi CRUD real-time).
 */
declare(strict_types=1);

require_once __DIR__ . '/config.php';

function jsonOut(array $data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function formatLastLogin(?string $dt): string {
    if (!$dt) return 'Belum pernah login';
    $ts = strtotime($dt);
    if ($ts === false) return $dt;
    return date('d M Y, H:i', $ts) . ' WIB';
}

function resolveDeptId(PDO $pdo, string $deptName): string {
    $stmt = $pdo->prepare('SELECT id_dept FROM departments WHERE nama_dept = ? OR id_dept = ? LIMIT 1');
    $stmt->execute([$deptName, $deptName]);
    $row = $stmt->fetch();
    if ($row) return $row['id_dept'];
    $fallback = $pdo->query('SELECT id_dept FROM departments LIMIT 1')->fetch();
    return $fallback ? $fallback['id_dept'] : 'ENG';
}

function resolvePositionId(PDO $pdo, string $posName, string $deptId, float $allowance): string {
    $stmt = $pdo->prepare('SELECT id_jabatan FROM positions WHERE nama_jabatan = ? LIMIT 1');
    $stmt->execute([$posName]);
    $row = $stmt->fetch();
    if ($row) return $row['id_jabatan'];

    $idJab = 'POS-' . strtoupper(substr(md5($posName . microtime()), 0, 6));
    $ins = $pdo->prepare('INSERT INTO positions (id_jabatan, id_dept, nama_jabatan, grade_level, tunjangan_jabatan) VALUES (?, ?, ?, ?, ?)');
    $ins->execute([$idJab, $deptId, $posName, 'Staff', $allowance]);
    return $idJab;
}

/**
 * Simpan foto selfie base64 menjadi file fisik .jpg di folder uploads/presensi/
 * sekaligus mengembalikan path relatifnya untuk disimpan ke database MySQL.
 */
function saveAttendancePhoto(?string $dataOrPath, string $attId, string $suffix): ?string {
    if (!$dataOrPath) return null;
    if (strpos($dataOrPath, 'data:image/') === 0) {
        $parts = explode(',', $dataOrPath, 2);
        if (count($parts) === 2) {
            $bin = base64_decode($parts[1], true);
            if ($bin !== false) {
                $dir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'presensi';
                if (!is_dir($dir)) {
                    @mkdir($dir, 0777, true);
                }
                $safeId = preg_replace('/[^A-Za-z0-9_-]/', '', $attId) ?: ('ATT-' . time());
                $filename = $safeId . '_' . $suffix . '.jpg';
                $fullPath = $dir . DIRECTORY_SEPARATOR . $filename;
                if (@file_put_contents($fullPath, $bin) !== false) {
                    return 'uploads/presensi/' . $filename;
                }
            }
        }
    }
    return $dataOrPath;
}

/**
 * Simpan foto profil base64 menjadi file fisik .jpg di folder uploads/profil/
 * atau hapus file lama jika foto dihapus.
 */
function saveProfilePhoto(?string $dataOrPath, string $nip, bool $remove = false): ?string {
    $dir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'profil';
    if (!is_dir($dir)) {
        @mkdir($dir, 0777, true);
    }
    $safeNip = preg_replace('/[^A-Za-z0-9_-]/', '', $nip) ?: ('USER-' . time());
    $filename = 'PROF_' . $safeNip . '.jpg';
    $fullPath = $dir . DIRECTORY_SEPARATOR . $filename;

    if ($remove) {
        if (is_file($fullPath)) {
            @unlink($fullPath);
        }
        return null;
    }
    if (!$dataOrPath) return null;
    if (strpos($dataOrPath, 'data:image/') === 0) {
        $parts = explode(',', $dataOrPath, 2);
        if (count($parts) === 2) {
            $bin = base64_decode($parts[1], true);
            if ($bin !== false && @file_put_contents($fullPath, $bin) !== false) {
                return 'uploads/profil/' . $filename . '?t=' . time();
            }
        }
    }
    return $dataOrPath;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// Auto-migrate kolom tambahan presensi & tabel otp_requests (Super Admin WA OTP) jika belum ada
try {
    $pdo->exec("ALTER TABLE attendances ADD COLUMN IF NOT EXISTS koordinat_gps VARCHAR(140) DEFAULT '-6.2249, 106.8096 • SCBD Jakarta (38m)'");
    $pdo->exec("ALTER TABLE attendances ADD COLUMN IF NOT EXISTS catatan_kerja VARCHAR(255) DEFAULT NULL");
    $pdo->exec("ALTER TABLE attendances ADD COLUMN IF NOT EXISTS foto_bukti LONGTEXT DEFAULT NULL");
    $pdo->exec("ALTER TABLE attendances ADD COLUMN IF NOT EXISTS foto_keluar LONGTEXT DEFAULT NULL");
    $pdo->exec("ALTER TABLE employees ADD COLUMN IF NOT EXISTS foto_profil LONGTEXT DEFAULT NULL");
    $pdo->exec("ALTER TABLE user_accounts ADD COLUMN IF NOT EXISTS nama_akun VARCHAR(120) DEFAULT NULL");
    $pdo->exec("ALTER TABLE user_accounts ADD COLUMN IF NOT EXISTS no_telepon VARCHAR(30) DEFAULT NULL");
    $pdo->exec("ALTER TABLE user_accounts ADD COLUMN IF NOT EXISTS foto_profil LONGTEXT DEFAULT NULL");
    $pdo->exec("ALTER TABLE departments ADD COLUMN IF NOT EXISTS jabatan_standar VARCHAR(100) NOT NULL DEFAULT 'Staff'");
    $pdo->exec("ALTER TABLE departments ADD COLUMN IF NOT EXISTS gaji_standar DECIMAL(12,2) NOT NULL DEFAULT 10000000.00");
    $pdo->exec("ALTER TABLE departments ADD COLUMN IF NOT EXISTS tunjangan_standar DECIMAL(12,2) NOT NULL DEFAULT 2000000.00");
    $pdo->exec("ALTER TABLE employees ADD COLUMN IF NOT EXISTS akun_tersinkron TINYINT(1) NOT NULL DEFAULT 0");

    // Inisialisasi standar gaji, tunjangan, & jabatan awal untuk 5 departemen bawaan jika masih nilai default awal
    $unseededDeptComp = $pdo->query("SELECT id_dept FROM departments WHERE id_dept = 'ENG' AND jabatan_standar = 'Staff' LIMIT 1")->fetch();
    if ($unseededDeptComp) {
        $seedComp = $pdo->prepare("UPDATE departments SET jabatan_standar = ?, gaji_standar = ?, tunjangan_standar = ? WHERE id_dept = ?");
        $seedComp->execute(['Software Engineer',        13500000, 2500000, 'ENG']);
        $seedComp->execute(['Financial Analyst',        12500000, 2300000, 'FIN']);
        $seedComp->execute(['Account Executive',        10500000, 2200000, 'SLS']);
        $seedComp->execute(['HR Operations Specialist', 10000000, 1800000, 'HRD']);
        $seedComp->execute(['Operations Coordinator',    9000000, 1500000, 'OPS']);
    }
    $pdo->exec("ALTER TABLE employees ADD COLUMN IF NOT EXISTS status_akun_sinkron TINYINT(1) NOT NULL DEFAULT 0");

    // Pastikan seluruh karyawan di tabel employees otomatis memiliki akun login (satu kali sinkronisasi tanpa menimpa role yang sudah diatur)
    $unsyncedEmps = $pdo->query("SELECT id_karyawan, nip, email, status_aktif FROM employees WHERE akun_tersinkron = 0 ORDER BY nip ASC")->fetchAll();
    if ($unsyncedEmps) {
        $chkAccStmt = $pdo->prepare("SELECT id_user FROM user_accounts WHERE id_karyawan = ? OR nip = ? OR email_login = ? LIMIT 1");
        $insAccStmt = $pdo->prepare("INSERT INTO user_accounts (id_user, id_karyawan, nip, email_login, password_hash, role_akses, status_akun) VALUES (?, ?, ?, ?, 'password123', 'KARYAWAN', ?)");
        $linkAccStmt = $pdo->prepare("UPDATE user_accounts SET id_karyawan = COALESCE(id_karyawan, ?), status_akun = ? WHERE nip = ? OR email_login = ?");
        $markEmpStmt = $pdo->prepare("UPDATE employees SET akun_tersinkron = 1, status_akun_sinkron = 1 WHERE id_karyawan = ?");
        foreach ($unsyncedEmps as $ue) {
            $chkAccStmt->execute([$ue['id_karyawan'], $ue['nip'], $ue['email']]);
            if (!$chkAccStmt->fetch()) {
                $accSuffix = preg_replace('/[^A-Za-z0-9]/', '', (string)$ue['nip']) ?: strtoupper(substr(uniqid(), -5));
                $newAccId = 'ACC-' . substr($accSuffix, -10);
                $insAccStmt->execute([$newAccId, $ue['id_karyawan'], $ue['nip'], $ue['email'], (int)$ue['status_aktif']]);
            } else {
                $linkAccStmt->execute([$ue['id_karyawan'], (int)$ue['status_aktif'], $ue['nip'], $ue['email']]);
            }
            $markEmpStmt->execute([$ue['id_karyawan']]);
        }
    }

    // Pastikan status_akun pada user_accounts konsisten 100% dengan status_aktif pada employees
    $unsyncedStatus = $pdo->query("SELECT id_karyawan FROM employees WHERE status_akun_sinkron = 0 LIMIT 1")->fetch();
    if ($unsyncedStatus) {
        $pdo->exec("
            UPDATE user_accounts u
            JOIN employees e ON u.id_karyawan = e.id_karyawan OR u.nip = e.nip
            SET u.id_karyawan = e.id_karyawan,
                u.status_akun = CASE WHEN e.status_kontrak = 'Nonaktif' OR e.status_aktif = 0 THEN 0 ELSE 1 END
        ");
        $pdo->exec("UPDATE employees SET status_akun_sinkron = 1");
    }
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS otp_requests (
            id_otp VARCHAR(24) NOT NULL PRIMARY KEY,
            id_user VARCHAR(20) NOT NULL,
            nip VARCHAR(20) NOT NULL,
            nama_user VARCHAR(120) NOT NULL,
            email_user VARCHAR(120) NOT NULL,
            no_wa VARCHAR(30) NOT NULL,
            kode_otp VARCHAR(10) NOT NULL,
            status_otp ENUM('Pending', 'Sent', 'Completed', 'Rejected') NOT NULL DEFAULT 'Pending',
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    $holidayTableExisted = (bool)$pdo->query("SHOW TABLES LIKE 'company_holidays'")->fetch();
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS company_holidays (
            id_libur VARCHAR(24) NOT NULL PRIMARY KEY,
            judul VARCHAR(140) NOT NULL,
            tgl_mulai DATE NOT NULL,
            tgl_selesai DATE NOT NULL,
            kategori ENUM('Libur Nasional', 'Cuti Bersama', 'Pengumuman Kantor') NOT NULL DEFAULT 'Libur Nasional',
            keterangan VARCHAR(255) DEFAULT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    if (!$holidayTableExisted) {
        $seedHol = $pdo->prepare("INSERT INTO company_holidays (id_libur, judul, tgl_mulai, tgl_selesai, kategori, keterangan) VALUES (?, ?, ?, ?, ?, ?)");
        $seedHol->execute(['HL-01', 'Hari Raya Natal & Cuti Bersama', '2026-12-25', '2026-12-26', 'Libur Nasional', 'Operasional kantor diliburkan sesuai ketetapan SKB 3 Menteri.']);
        $seedHol->execute(['HL-02', 'Libur Tahun Baru Masehi 2027', '2027-01-01', '2027-01-01', 'Libur Nasional', 'Libur resmi pergantian tahun baru bagi seluruh divisi.']);
        $seedHol->execute(['HL-03', 'Libur Hari Raya Idul Fitri 1448 H', '2027-03-19', '2027-03-23', 'Cuti Bersama', 'Libur Nasional & Cuti Bersama Idul Fitri tanpa memotong kuota cuti tahunan.']);
    }
} catch (Throwable $ignore) {
    // Abaikan jika sudah ada
}

if ($method === 'GET') {
    if (!empty($_GET['checkOtp'])) {
        $chkStmt = $pdo->prepare('SELECT id_otp AS id, id_user AS userId, nip, nama_user AS name, email_user AS email, no_wa AS phone, kode_otp AS code, status_otp AS status, created_at AS createdAt FROM otp_requests WHERE id_otp = ? LIMIT 1');
        $chkStmt->execute([(string)$_GET['checkOtp']]);
        $otpRow = $chkStmt->fetch();
        jsonOut(['ok' => true, 'otp' => $otpRow ?: null]);
    }
    $depts = $pdo->query('SELECT id_dept AS id, kode_dept AS code, nama_dept AS name, kepala_divisi AS head, kuota_formasi AS quota, jabatan_standar AS defaultPosition, gaji_standar AS defaultSalary, tunjangan_standar AS defaultAllowance FROM departments ORDER BY nama_dept ASC')->fetchAll();
    foreach ($depts as &$d) {
        $d['quota'] = (int)$d['quota'];
        $d['defaultSalary'] = (float)$d['defaultSalary'];
        $d['defaultAllowance'] = (float)$d['defaultAllowance'];
    }

    $empSql = "
        SELECT
            e.id_karyawan AS id,
            e.nip,
            e.nama_lengkap AS name,
            e.email,
            e.no_telepon AS phone,
            e.jenis_kelamin AS gender,
            d.nama_dept AS dept,
            p.nama_jabatan AS position,
            e.status_kontrak AS contract,
            e.status_aktif AS active,
            e.tanggal_masuk AS joinDate,
            e.gaji_pokok AS baseSalary,
            e.tunjangan AS allowance,
            e.foto_profil AS avatar
        FROM employees e
        LEFT JOIN departments d ON e.id_dept = d.id_dept
        LEFT JOIN positions p ON e.id_jabatan = p.id_jabatan
        ORDER BY e.created_at DESC, e.nip ASC
    ";
    $employees = $pdo->query($empSql)->fetchAll();
    // Hitung jumlah hari hadir unik per karyawan pada bulan berjalan untuk persentase kehadiran riil
    $curMonthPrefix = date('Y-m') . '%';
    $attCountStmt = $pdo->prepare('SELECT id_karyawan, COUNT(DISTINCT tanggal) AS hadir_hari FROM attendances WHERE tanggal LIKE ? GROUP BY id_karyawan');
    $attCountStmt->execute([$curMonthPrefix]);
    $attCountMap = [];
    foreach ($attCountStmt->fetchAll() as $r) {
        $attCountMap[$r['id_karyawan']] = (int)$r['hadir_hari'];
    }

    foreach ($employees as &$e) {
        $e['active'] = ((int)$e['active']) === 1;
        $e['baseSalary'] = (float)$e['baseSalary'];
        $e['allowance'] = (float)$e['allowance'];
        $e['avatar'] = $e['avatar'] ?: null;
        $daysPresent = $attCountMap[$e['id']] ?? 0;
        $e['daysPresentMonth'] = $daysPresent;
        $e['attendanceRate'] = min(100, (int)round(($daysPresent / 22) * 100));
    }

    $leaveSql = "
        SELECT
            l.id_cuti AS id,
            e.nip,
            e.nama_lengkap AS employeeName,
            d.nama_dept AS dept,
            l.jenis_cuti AS type,
            l.tgl_mulai AS startDate,
            l.tgl_selesai AS endDate,
            l.jumlah_hari AS days,
            l.alasan AS reason,
            l.status_approval AS status,
            DATE(l.created_at) AS createdDate
        FROM leave_requests l
        JOIN employees e ON l.id_karyawan = e.id_karyawan
        LEFT JOIN departments d ON e.id_dept = d.id_dept
        ORDER BY l.created_at DESC, l.id_cuti DESC
    ";
    $leaveRequests = $pdo->query($leaveSql)->fetchAll();
    foreach ($leaveRequests as &$l) {
        $l['days'] = (int)$l['days'];
    }

    $attSql = "
        SELECT
            a.id_absensi AS id,
            e.nip,
            e.nama_lengkap AS employeeName,
            d.nama_dept AS dept,
            a.tanggal AS date,
            a.jam_masuk AS checkInRaw,
            a.jam_keluar AS checkOutRaw,
            a.mode_kerja AS mode,
            a.status_hadir AS status,
            a.koordinat_gps AS gps,
            a.catatan_kerja AS note,
            a.foto_bukti AS photo,
            a.foto_keluar AS photoOut
        FROM attendances a
        JOIN employees e ON a.id_karyawan = e.id_karyawan
        LEFT JOIN departments d ON e.id_dept = d.id_dept
        ORDER BY a.tanggal DESC, a.jam_masuk DESC
    ";
    $attRows = $pdo->query($attSql)->fetchAll();
    $essAttendances = array_map(static function ($a) {
        return [
            'id'           => $a['id'],
            'nip'          => $a['nip'],
            'employeeName' => $a['employeeName'],
            'dept'         => $a['dept'] ?? '-',
            'date'         => $a['date'],
            'checkIn'      => $a['checkInRaw'] ? ($a['checkInRaw'] . ' WIB') : null,
            'checkOut'     => $a['checkOutRaw'] ? ($a['checkOutRaw'] . ' WIB') : null,
            'mode'         => $a['mode'],
            'status'       => $a['status'],
            'gps'          => $a['gps'] ?: '-6.2249, 106.8096 • SCBD Jakarta (38m)',
            'note'         => $a['note'] ?: '',
            'photo'        => $a['photo'] ?: null,
            'photoOut'     => $a['photoOut'] ?: null,
        ];
    }, $attRows);

    $accSql = "
        SELECT
            u.id_user AS id,
            u.nip,
            COALESCE(e.nama_lengkap, u.nama_akun, u.email_login) AS name,
            u.email_login AS email,
            u.password_hash AS password,
            u.role_akses AS role,
            u.login_terakhir AS lastLoginRaw,
            u.status_akun AS active,
            COALESCE(d.nama_dept, '-') AS dept,
            COALESCE(p.nama_jabatan, '') AS position,
            COALESCE(e.no_telepon, u.no_telepon, '') AS phone,
            COALESCE(u.foto_profil, e.foto_profil) AS avatar
        FROM user_accounts u
        LEFT JOIN employees e ON u.id_karyawan = e.id_karyawan OR u.nip = e.nip
        LEFT JOIN departments d ON e.id_dept = d.id_dept
        LEFT JOIN positions p ON e.id_jabatan = p.id_jabatan
        ORDER BY
            FIELD(u.role_akses, 'SUPER_ADMIN', 'HR', 'KARYAWAN'),
            u.nip ASC
    ";
    $accRows = $pdo->query($accSql)->fetchAll();
    $accounts = array_map(static function ($u) {
        return [
            'id'        => $u['id'],
            'nip'       => $u['nip'],
            'name'      => $u['name'],
            'email'     => $u['email'],
            'password'  => $u['password'],
            'role'      => $u['role'],
            'lastLogin' => formatLastLogin($u['lastLoginRaw']),
            'active'    => ((int)$u['active']) === 1,
            'dept'      => $u['dept'],
            'position'  => $u['position'],
            'phone'     => $u['phone'],
            'avatar'    => $u['avatar'] ?: null,
        ];
    }, $accRows);

    $otpRows = $pdo->query("
        SELECT
            id_otp AS id,
            id_user AS userId,
            nip,
            nama_user AS name,
            email_user AS email,
            no_wa AS phone,
            kode_otp AS code,
            status_otp AS status,
            UNIX_TIMESTAMP(created_at) * 1000 AS createdTs,
            DATE_FORMAT(created_at, '%d %b %Y, %H:%i WIB') AS requestedAt
        FROM otp_requests
        ORDER BY
            CASE
                WHEN status_otp = 'Pending' THEN 0
                WHEN status_otp = 'Sent' THEN 1
                ELSE 2
            END ASC,
            created_at DESC,
            id_otp DESC
        LIMIT 100
    ")->fetchAll();

    $holidayRows = $pdo->query("
        SELECT
            id_libur AS id,
            judul AS title,
            tgl_mulai AS startDate,
            tgl_selesai AS endDate,
            kategori AS category,
            COALESCE(keterangan, '') AS description
        FROM company_holidays
        ORDER BY tgl_mulai ASC
    ")->fetchAll();

    jsonOut([
        'ok' => true,
        'db' => [
            'departments'    => $depts,
            'employees'      => $employees,
            'leaveRequests'  => $leaveRequests,
            'essAttendances' => $essAttendances,
            'accounts'       => $accounts,
            'otpRequests'    => $otpRows,
            'holidays'       => $holidayRows,
        ],
    ]);
}

if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    $body = json_decode($raw ?: '{}', true);
    $action = $body['action'] ?? '';
    $p = $body['payload'] ?? [];

    try {
        switch ($action) {
            case 'saveEmployee': {
                $deptId = resolveDeptId($pdo, (string)($p['dept'] ?? 'ENG'));
                $posId = resolvePositionId($pdo, (string)($p['position'] ?? 'Staff'), $deptId, (float)($p['allowance'] ?? 0));
                $empId = (string)($p['id'] ?? '');
                $activeInt = !empty($p['active']) ? 1 : 0;

                $exists = false;
                if ($empId !== '') {
                    $chk = $pdo->prepare('SELECT id_karyawan FROM employees WHERE id_karyawan = ?');
                    $chk->execute([$empId]);
                    $exists = (bool)$chk->fetch();
                }

                $hasAvatarKey = array_key_exists('avatar', $p);
                $removeAvatar = !empty($p['removeAvatar']);
                $savedEmpAvatar = ($hasAvatarKey || $removeAvatar)
                    ? saveProfilePhoto($p['avatar'] ?? null, (string)($p['nip'] ?? $empId), $removeAvatar)
                    : null;

                if ($exists) {
                    $upd = $pdo->prepare('
                        UPDATE employees
                        SET nip = ?, nama_lengkap = ?, email = ?, no_telepon = ?, jenis_kelamin = ?,
                            tanggal_masuk = ?, status_kontrak = ?, status_aktif = ?, gaji_pokok = ?,
                            tunjangan = ?, id_dept = ?, id_jabatan = ?, akun_tersinkron = 1
                        WHERE id_karyawan = ?
                    ');
                    $upd->execute([
                        $p['nip'], $p['name'], $p['email'], $p['phone'] ?? '',
                        $p['gender'] ?? 'Laki-laki', $p['joinDate'], $p['contract'] ?? 'Tetap',
                        $activeInt, (float)$p['baseSalary'], (float)($p['allowance'] ?? 0),
                        $deptId, $posId, $empId
                    ]);
                    $updAcc = $pdo->prepare('UPDATE user_accounts SET nip = ?, nama_akun = ?, email_login = ?, no_telepon = ?, status_akun = ? WHERE id_karyawan = ?');
                    $updAcc->execute([$p['nip'], $p['name'], $p['email'], $p['phone'] ?? '', $activeInt, $empId]);
                    if ($hasAvatarKey || $removeAvatar) {
                        $pdo->prepare('UPDATE employees SET foto_profil = ? WHERE id_karyawan = ?')->execute([$savedEmpAvatar, $empId]);
                        $pdo->prepare('UPDATE user_accounts SET foto_profil = ? WHERE id_karyawan = ? OR nip = ?')->execute([$savedEmpAvatar, $empId, $p['nip']]);
                    }
                } else {
                    if ($empId === '') $empId = 'EMP-' . strtoupper(substr(uniqid(), -6));
                    $ins = $pdo->prepare('
                        INSERT INTO employees
                        (id_karyawan, nip, nama_lengkap, email, no_telepon, jenis_kelamin, tanggal_masuk,
                         status_kontrak, status_aktif, gaji_pokok, tunjangan, id_dept, id_jabatan, foto_profil, akun_tersinkron)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
                    ');
                    $ins->execute([
                        $empId, $p['nip'], $p['name'], $p['email'], $p['phone'] ?? '',
                        $p['gender'] ?? 'Laki-laki', $p['joinDate'], $p['contract'] ?? 'Tetap',
                        $activeInt, (float)$p['baseSalary'], (float)($p['allowance'] ?? 0),
                        $deptId, $posId, $savedEmpAvatar
                    ]);

                    // Auto-create ESS account if email/nip doesn't exist
                    $chkAcc = $pdo->prepare('SELECT id_user FROM user_accounts WHERE email_login = ? OR nip = ?');
                    $chkAcc->execute([$p['email'], $p['nip']]);
                    if (!$chkAcc->fetch()) {
                        $accId = 'ACC-' . strtoupper(substr(uniqid(), -5));
                        $insAcc = $pdo->prepare('INSERT INTO user_accounts (id_user, id_karyawan, nip, nama_akun, email_login, no_telepon, password_hash, role_akses, status_akun, foto_profil) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
                        $insAcc->execute([$accId, $empId, $p['nip'], $p['name'], $p['email'], $p['phone'] ?? '', 'password123', 'KARYAWAN', $activeInt, $savedEmpAvatar]);
                    }
                }
                jsonOut(['ok' => true, 'id' => $empId]);
            }

            case 'deleteEmployee': {
                $delAcc = $pdo->prepare('DELETE FROM user_accounts WHERE id_karyawan = ?');
                $delAcc->execute([$p['id'] ?? '']);
                $stmt = $pdo->prepare('DELETE FROM employees WHERE id_karyawan = ?');
                $stmt->execute([$p['id'] ?? '']);
                jsonOut(['ok' => true]);
            }

            case 'submitLeave': {
                $empStmt = $pdo->prepare('SELECT id_karyawan FROM employees WHERE nip = ? LIMIT 1');
                $empStmt->execute([$p['nip'] ?? '']);
                $emp = $empStmt->fetch();
                if (!$emp) jsonOut(['ok' => false, 'error' => 'Pegawai tidak ditemukan'], 404);

                $idCuti = (string)($p['id'] ?? ('LV-' . rand(100, 999)));
                $ins = $pdo->prepare('
                    INSERT INTO leave_requests (id_cuti, id_karyawan, jenis_cuti, tgl_mulai, tgl_selesai, jumlah_hari, alasan, status_approval)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ');
                $ins->execute([
                    $idCuti, $emp['id_karyawan'], $p['type'] ?? 'Cuti Tahunan',
                    $p['startDate'], $p['endDate'], (int)($p['days'] ?? 1),
                    $p['reason'] ?? '-', 'Pending'
                ]);
                jsonOut(['ok' => true, 'id' => $idCuti]);
            }

            case 'updateLeaveStatus': {
                $stmt = $pdo->prepare('UPDATE leave_requests SET status_approval = ? WHERE id_cuti = ?');
                $stmt->execute([$p['status'] ?? 'Pending', $p['id'] ?? '']);
                jsonOut(['ok' => true]);
            }

            case 'toggleCheckInOut': {
                $empStmt = $pdo->prepare('SELECT id_karyawan FROM employees WHERE nip = ? LIMIT 1');
                $empStmt->execute([$p['nip'] ?? '']);
                $emp = $empStmt->fetch();
                if (!$emp) jsonOut(['ok' => false, 'error' => 'Pegawai tidak ditemukan'], 404);

                $rec = $p['record'] ?? [];
                $attId = (string)($rec['id'] ?? ('ATT-' . rand(1000, 9999)));
                $checkInTime = str_replace(' WIB', '', (string)($rec['checkIn'] ?? date('H:i:s')));
                $checkOutTime = !empty($rec['checkOut']) ? str_replace(' WIB', '', (string)$rec['checkOut']) : null;

                if (($p['action'] ?? '') === 'checkout' && $attId !== '') {
                    $savedOutPhoto = saveAttendancePhoto($rec['photoOut'] ?? ($rec['photo'] ?? null), $attId, 'pulang');
                    $upd = $pdo->prepare('UPDATE attendances SET jam_keluar = ?, catatan_kerja = COALESCE(NULLIF(?, \'\'), catatan_kerja), foto_keluar = COALESCE(?, foto_keluar) WHERE id_absensi = ?');
                    $upd->execute([$checkOutTime, (string)($rec['note'] ?? ''), $savedOutPhoto, $attId]);
                    jsonOut(['ok' => true, 'photoOut' => $savedOutPhoto]);
                } else {
                    $savedInPhoto = saveAttendancePhoto($rec['photo'] ?? null, $attId, 'masuk');
                    $statusHadir = in_array(($rec['status'] ?? ''), ['Hadir Tepat Waktu', 'Terlambat', 'Izin', 'Alpha'], true)
                        ? $rec['status']
                        : 'Hadir Tepat Waktu';
                    $ins = $pdo->prepare('
                        INSERT INTO attendances (id_absensi, id_karyawan, tanggal, jam_masuk, jam_keluar, mode_kerja, status_hadir, koordinat_gps, catatan_kerja, foto_bukti)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ');
                    $ins->execute([
                        $attId,
                        $emp['id_karyawan'],
                        $rec['date'] ?? date('Y-m-d'),
                        $checkInTime,
                        $checkOutTime,
                        $rec['mode'] ?? 'WFO - Kantor Pusat Jakarta',
                        $statusHadir,
                        $rec['gps'] ?? '-6.2249, 106.8096 • SCBD Jakarta (38m)',
                        $rec['note'] ?? '',
                        $savedInPhoto
                    ]);
                    jsonOut(['ok' => true, 'photo' => $savedInPhoto]);
                }
            }

            case 'addAccount': {
                $empStmt = $pdo->prepare('SELECT id_karyawan FROM employees WHERE nip = ? OR email = ? LIMIT 1');
                $empStmt->execute([$p['nip'] ?? '', $p['email'] ?? '']);
                $emp = $empStmt->fetch();

                $ins = $pdo->prepare('
                    INSERT INTO user_accounts (id_user, id_karyawan, nip, email_login, password_hash, role_akses, status_akun)
                    VALUES (?, ?, ?, ?, ?, ?, 1)
                ');
                $ins->execute([
                    $p['id'],
                    $emp ? $emp['id_karyawan'] : null,
                    $p['nip'],
                    $p['email'],
                    $p['password'] ?? 'password123',
                    $p['role'] ?? 'KARYAWAN'
                ]);
                jsonOut(['ok' => true]);
            }

            case 'updateAccountRole': {
                $stmt = $pdo->prepare('UPDATE user_accounts SET role_akses = ? WHERE id_user = ?');
                $stmt->execute([$p['role'] ?? 'KARYAWAN', $p['id'] ?? '']);
                jsonOut(['ok' => true]);
            }

            case 'toggleAccountActive': {
                $newStatus = !empty($p['active']) ? 1 : 0;
                $accId = (string)($p['id'] ?? '');
                $stmt = $pdo->prepare('UPDATE user_accounts SET status_akun = ? WHERE id_user = ?');
                $stmt->execute([$newStatus, $accId]);

                // Sinkronkan juga status_aktif & status_kontrak di tabel employees agar konsisten di seluruh modul
                $accRowStmt = $pdo->prepare('SELECT id_karyawan, nip FROM user_accounts WHERE id_user = ? LIMIT 1');
                $accRowStmt->execute([$accId]);
                $accRow = $accRowStmt->fetch();
                if ($accRow) {
                    if ($newStatus === 0) {
                        $updEmp = $pdo->prepare("UPDATE employees SET status_aktif = 0, status_kontrak = 'Nonaktif' WHERE id_karyawan = ? OR nip = ?");
                        $updEmp->execute([$accRow['id_karyawan'] ?? '', $accRow['nip'] ?? '']);
                    } else {
                        $updEmp = $pdo->prepare("UPDATE employees SET status_aktif = 1, status_kontrak = CASE WHEN status_kontrak = 'Nonaktif' THEN 'Tetap' ELSE status_kontrak END WHERE id_karyawan = ? OR nip = ?");
                        $updEmp->execute([$accRow['id_karyawan'] ?? '', $accRow['nip'] ?? '']);
                    }
                }
                jsonOut(['ok' => true]);
            }

            case 'resetAccountPassword': {
                $stmt = $pdo->prepare('UPDATE user_accounts SET password_hash = ? WHERE id_user = ?');
                $stmt->execute([$p['password'] ?? 'password123', $p['id'] ?? '']);
                jsonOut(['ok' => true]);
            }

            case 'createOtpRequest': {
                $userId = (string)($p['userId'] ?? '');
                // Tandai permintaan OTP sebelumnya yang belum selesai sebagai kedaluwarsa/digantikan agar riwayat tetap tersimpan
                if ($userId !== '') {
                    $expOld = $pdo->prepare("UPDATE otp_requests SET status_otp = 'Rejected' WHERE id_user = ? AND status_otp IN ('Pending', 'Sent')");
                    $expOld->execute([$userId]);
                }
                $ins = $pdo->prepare("
                    INSERT INTO otp_requests (id_otp, id_user, nip, nama_user, email_user, no_wa, kode_otp, status_otp)
                    VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')
                ");
                $ins->execute([
                    $p['id'],
                    $userId,
                    $p['nip'] ?? '-',
                    $p['name'] ?? '-',
                    $p['email'] ?? '-',
                    $p['phone'] ?? '',
                    $p['code'] ?? '123456'
                ]);
                jsonOut(['ok' => true]);
            }

            case 'approveOtpRequest': {
                $stmt = $pdo->prepare("UPDATE otp_requests SET status_otp = 'Sent', no_wa = COALESCE(NULLIF(?, ''), no_wa) WHERE id_otp = ?");
                $stmt->execute([(string)($p['phone'] ?? ''), $p['id'] ?? '']);
                jsonOut(['ok' => true]);
            }

            case 'rejectOtpRequest': {
                $stmt = $pdo->prepare("UPDATE otp_requests SET status_otp = 'Rejected' WHERE id_otp = ?");
                $stmt->execute([$p['id'] ?? '']);
                jsonOut(['ok' => true]);
            }

            case 'completeOtpReset': {
                $updUser = $pdo->prepare('UPDATE user_accounts SET password_hash = ? WHERE id_user = ?');
                $updUser->execute([$p['password'] ?? 'password123', $p['userId'] ?? '']);
                $updOtp = $pdo->prepare("UPDATE otp_requests SET status_otp = 'Completed' WHERE id_otp = ?");
                $updOtp->execute([$p['otpId'] ?? '']);
                jsonOut(['ok' => true]);
            }

            case 'deleteAccount': {
                $stmt = $pdo->prepare('DELETE FROM user_accounts WHERE id_user = ?');
                $stmt->execute([$p['id'] ?? '']);
                jsonOut(['ok' => true]);
            }

            case 'updateLastLogin': {
                $stmt = $pdo->prepare('UPDATE user_accounts SET login_terakhir = NOW() WHERE id_user = ?');
                $stmt->execute([$p['id'] ?? '']);
                jsonOut(['ok' => true]);
            }

            case 'addDepartment': {
                $code = strtoupper(trim((string)($p['code'] ?? '')));
                $defPos = trim((string)($p['defaultPosition'] ?? 'Staff')) ?: 'Staff';
                $defSal = (float)($p['defaultSalary'] ?? 10000000);
                $defAllow = (float)($p['defaultAllowance'] ?? 2000000);

                $ins = $pdo->prepare('INSERT INTO departments (id_dept, kode_dept, nama_dept, kepala_divisi, kuota_formasi, jabatan_standar, gaji_standar, tunjangan_standar) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
                $ins->execute([
                    $code, $code, $p['name'], $p['head'], (int)($p['quota'] ?? 10),
                    $defPos, $defSal, $defAllow
                ]);
                resolvePositionId($pdo, $defPos, $code, $defAllow);
                jsonOut(['ok' => true]);
            }

            case 'updateDepartmentQuota':
            case 'updateDepartment': {
                $deptId = (string)($p['id'] ?? '');
                if (isset($p['defaultSalary']) || isset($p['head']) || isset($p['name'])) {
                    $newName = trim((string)($p['name'] ?? ''));
                    if ($newName !== '') {
                        $dupDept = $pdo->prepare('SELECT id_dept FROM departments WHERE LOWER(nama_dept) = LOWER(?) AND id_dept != ? LIMIT 1');
                        $dupDept->execute([$newName, $deptId]);
                        if ($dupDept->fetch()) {
                            jsonOut(['ok' => false, 'error' => 'Nama departemen tersebut sudah dipakai divisi lain.'], 409);
                        }
                    }
                    $stmt = $pdo->prepare('
                        UPDATE departments
                        SET nama_dept = COALESCE(NULLIF(?, \'\'), nama_dept),
                            kepala_divisi = COALESCE(NULLIF(?, \'\'), kepala_divisi),
                            kuota_formasi = ?,
                            jabatan_standar = COALESCE(NULLIF(?, \'\'), jabatan_standar),
                            gaji_standar = ?,
                            tunjangan_standar = ?
                        WHERE id_dept = ?
                    ');
                    $stmt->execute([
                        $newName,
                        trim((string)($p['head'] ?? '')),
                        (int)($p['quota'] ?? 10),
                        trim((string)($p['defaultPosition'] ?? '')),
                        (float)($p['defaultSalary'] ?? 10000000),
                        (float)($p['defaultAllowance'] ?? 2000000),
                        $deptId
                    ]);
                } else {
                    $stmt = $pdo->prepare('UPDATE departments SET kuota_formasi = ? WHERE id_dept = ?');
                    $stmt->execute([(int)($p['quota'] ?? 10), $deptId]);
                }
                jsonOut(['ok' => true]);
            }

            case 'deleteDepartment': {
                $deptId = (string)($p['id'] ?? '');
                $cntStmt = $pdo->prepare('SELECT COUNT(*) FROM employees WHERE id_dept = ?');
                $cntStmt->execute([$deptId]);
                if ((int)$cntStmt->fetchColumn() > 0) {
                    jsonOut(['ok' => false, 'error' => 'Departemen masih memiliki pegawai terdaftar. Pindahkan atau hapus pegawai terlebih dahulu.'], 409);
                }
                $pdo->prepare('DELETE FROM positions WHERE id_dept = ?')->execute([$deptId]);
                $stmt = $pdo->prepare('DELETE FROM departments WHERE id_dept = ?');
                $stmt->execute([$deptId]);
                jsonOut(['ok' => true]);
            }

            case 'addHoliday': {
                $kat = in_array(($p['category'] ?? ''), ['Libur Nasional', 'Cuti Bersama', 'Pengumuman Kantor'], true)
                    ? $p['category']
                    : 'Libur Nasional';
                $ins = $pdo->prepare('INSERT INTO company_holidays (id_libur, judul, tgl_mulai, tgl_selesai, kategori, keterangan) VALUES (?, ?, ?, ?, ?, ?)');
                $ins->execute([
                    $p['id'] ?? ('HL-' . rand(100, 999)),
                    $p['title'] ?? 'Hari Libur Perusahaan',
                    $p['startDate'] ?? date('Y-m-d'),
                    $p['endDate'] ?? ($p['startDate'] ?? date('Y-m-d')),
                    $kat,
                    $p['description'] ?? ''
                ]);
                jsonOut(['ok' => true]);
            }

            case 'deleteHoliday': {
                $stmt = $pdo->prepare('DELETE FROM company_holidays WHERE id_libur = ?');
                $stmt->execute([$p['id'] ?? '']);
                jsonOut(['ok' => true]);
            }

            case 'updateOwnProfile': {
                $userId = (string)($p['userId'] ?? '');
                $nip = (string)($p['nip'] ?? '');
                $name = trim((string)($p['name'] ?? ''));
                $email = trim((string)($p['email'] ?? ''));
                $phone = trim((string)($p['phone'] ?? ''));
                $gender = in_array(($p['gender'] ?? ''), ['Laki-laki', 'Perempuan'], true) ? $p['gender'] : 'Laki-laki';
                $position = trim((string)($p['position'] ?? ''));
                $oldPassword = (string)($p['oldPassword'] ?? '');
                $newPassword = trim((string)($p['newPassword'] ?? ''));
                $removeAvatar = !empty($p['removeAvatar']);
                $avatarChanged = array_key_exists('avatar', $p) || $removeAvatar;

                if ($newPassword !== '') {
                    $pwdChk = $pdo->prepare('SELECT password_hash FROM user_accounts WHERE id_user = ? OR nip = ? LIMIT 1');
                    $pwdChk->execute([$userId, $nip]);
                    $pwdRow = $pwdChk->fetch();
                    if (!$pwdRow || (string)$pwdRow['password_hash'] !== $oldPassword) {
                        jsonOut(['ok' => false, 'error' => 'Kata sandi lama tidak sesuai. Silakan periksa kembali.'], 403);
                    }
                }

                if ($email !== '') {
                    $dupStmt = $pdo->prepare('SELECT id_user FROM user_accounts WHERE LOWER(email_login) = LOWER(?) AND id_user != ? AND nip != ? LIMIT 1');
                    $dupStmt->execute([$email, $userId, $nip]);
                    if ($dupStmt->fetch()) {
                        jsonOut(['ok' => false, 'error' => 'Email tersebut sudah digunakan oleh akun lain.'], 409);
                    }
                }

                $savedAvatar = null;
                if ($avatarChanged) {
                    $savedAvatar = saveProfilePhoto($p['avatar'] ?? null, $nip ?: $userId, $removeAvatar);
                }

                // Update user_accounts
                if ($avatarChanged) {
                    $updAcc = $pdo->prepare('UPDATE user_accounts SET nama_akun = ?, email_login = ?, no_telepon = ?, foto_profil = ? WHERE id_user = ? OR nip = ?');
                    $updAcc->execute([$name, $email, $phone, $savedAvatar, $userId, $nip]);
                } else {
                    $updAcc = $pdo->prepare('UPDATE user_accounts SET nama_akun = ?, email_login = ?, no_telepon = ? WHERE id_user = ? OR nip = ?');
                    $updAcc->execute([$name, $email, $phone, $userId, $nip]);
                }

                if ($newPassword !== '') {
                    $updPwd = $pdo->prepare('UPDATE user_accounts SET password_hash = ? WHERE id_user = ? OR nip = ?');
                    $updPwd->execute([$newPassword, $userId, $nip]);
                }

                // Update employees jika terhubung dengan data kepegawaian
                $empStmt = $pdo->prepare('SELECT id_karyawan, id_dept, tunjangan FROM employees WHERE nip = ? LIMIT 1');
                $empStmt->execute([$nip]);
                $empRow = $empStmt->fetch();
                if ($empRow) {
                    if ($position !== '') {
                        $posId = resolvePositionId($pdo, $position, (string)$empRow['id_dept'], (float)$empRow['tunjangan']);
                        $updPos = $pdo->prepare('UPDATE employees SET id_jabatan = ? WHERE id_karyawan = ?');
                        $updPos->execute([$posId, $empRow['id_karyawan']]);
                    }
                    if ($avatarChanged) {
                        $updEmp = $pdo->prepare('UPDATE employees SET nama_lengkap = ?, email = ?, no_telepon = ?, jenis_kelamin = ?, foto_profil = ? WHERE id_karyawan = ?');
                        $updEmp->execute([$name, $email, $phone, $gender, $savedAvatar, $empRow['id_karyawan']]);
                    } else {
                        $updEmp = $pdo->prepare('UPDATE employees SET nama_lengkap = ?, email = ?, no_telepon = ?, jenis_kelamin = ? WHERE id_karyawan = ?');
                        $updEmp->execute([$name, $email, $phone, $gender, $empRow['id_karyawan']]);
                    }
                }

                jsonOut(['ok' => true, 'avatar' => $savedAvatar]);
            }

            default:
                jsonOut(['ok' => false, 'error' => 'Action tidak dikenal: ' . $action], 400);
        }
    } catch (Throwable $e) {
        jsonOut(['ok' => false, 'error' => $e->getMessage()], 500);
    }
}

jsonOut(['ok' => false, 'error' => 'Method not allowed'], 405);
