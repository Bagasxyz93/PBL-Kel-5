<?php

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/koneksi.php';
require_once __DIR__ . '/../config/tab_auth.php';

$origins = (!empty($allowedOrigins) && is_array($allowedOrigins))
    ? $allowedOrigins
    : ['http://localhost:5173', 'http://127.0.0.1:5173', 'https://si-in.web.id'];

$isAllowedOrigin = static function (string $url) use ($origins): bool {
    return in_array($url, $origins, true) || (bool) preg_match('#^https://[a-zA-Z0-9-]+\.trycloudflare\.com$#', $url);
};
$frontendUrl = '';
if (!empty($_SERVER['HTTP_ORIGIN']) && $isAllowedOrigin(rtrim($_SERVER['HTTP_ORIGIN'], '/'))) {
    $frontendUrl = rtrim($_SERVER['HTTP_ORIGIN'], '/');
}
if ($frontendUrl === '' && !empty($_SERVER['HTTP_REFERER'])) {
    $u = parse_url($_SERVER['HTTP_REFERER']);
    if (!empty($u['scheme']) && !empty($u['host'])) {
        $ref = $u['scheme'] . '://' . $u['host'] . (!empty($u['port']) ? ':' . $u['port'] : '');
        if ($isAllowedOrigin($ref)) $frontendUrl = $ref;
    }
}
if ($frontendUrl === '') {
    $fwdProto = $_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '';
    $scheme = $fwdProto !== '' ? strtolower(trim(explode(',', $fwdProto)[0])) : ((!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http');
    $fwdHost = $_SERVER['HTTP_X_FORWARDED_HOST'] ?? '';
    $host = $fwdHost !== '' ? trim(explode(',', $fwdHost)[0]) : ($_SERVER['HTTP_HOST'] ?? 'localhost:5173');
    $fallbackUrl = $scheme . '://' . $host;
    $frontendUrl = $isAllowedOrigin($fallbackUrl) ? $fallbackUrl : $origins[0];
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header("Location: {$frontendUrl}/login.php");
    exit;
}

$username = trim($_POST['username'] ?? '');
$password = $_POST['password'] ?? '';

if ($username === '' || $password === '') {
    header("Location: {$frontendUrl}/?error=empty");
    exit;
}

try {
    $stmt = $pdo->prepare("
        SELECT id, nama, username, password, role
        FROM users
        WHERE username = :username
    ");

    $stmt->execute([':username' => $username]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user || !password_verify($password, $user['password'])) {
        header("Location: {$frontendUrl}/?error=invalid");
        exit;
    }

    $token = buatTokenTab($user);

    $tujuan = '';

    switch ($user['role']) {
        case 'admin':
            $tujuan = '/pages/Admin/Dashboard.html';
            break;

        case 'mentor':
            $tujuan = '/pages/Mentor/Dashboard.html';
            break;

        case 'peserta':
            $tujuan = '/pages/Siswa/Dashboard.html';
            break;

        default:
            header("Location: {$frontendUrl}/?error=role");
            exit;
    }

    // Token, nama, dan role dikirim ke halaman tujuan untuk disimpan per tab.
    header(
        "Location: {$frontendUrl}/auth-redirect.html"
        . "#token=" . urlencode($token)
        . "&tujuan=" . urlencode($tujuan)
        . "&nama=" . urlencode($user['nama'])
        . "&role=" . urlencode($user['role'])
    );

    exit;

} catch (PDOException $e) {
    error_log($e->getMessage());
    die("Terjadi kesalahan database.");
}