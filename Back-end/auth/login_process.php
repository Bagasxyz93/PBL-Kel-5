<?php

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/koneksi.php';
require_once __DIR__ . '/../config/tab_auth.php';

$origins = (!empty($allowedOrigins) && is_array($allowedOrigins))
    ? $allowedOrigins
    : ['http://localhost:5173', 'http://127.0.0.1:5173'];

$frontendUrl = '';

if (!empty($_SERVER['HTTP_ORIGIN'])) {
    $origin = rtrim($_SERVER['HTTP_ORIGIN'], '/');
    if (in_array($origin, $origins, true)) {
        $frontendUrl = $origin;
    }
}

if ($frontendUrl === '' && !empty($_SERVER['HTTP_REFERER'])) {
    $parsed = parse_url($_SERVER['HTTP_REFERER']);
    if (!empty($parsed['scheme']) && !empty($parsed['host'])) {
        $refererOrigin = $parsed['scheme'] . '://' . $parsed['host']
            . (!empty($parsed['port']) ? ':' . $parsed['port'] : '');
        if (in_array($refererOrigin, $origins, true)) {
            $frontendUrl = $refererOrigin;
        }
    }
}

if ($frontendUrl === '') {
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost:5173';
    $fallbackUrl = $scheme . '://' . $host;
    $frontendUrl = in_array($fallbackUrl, $origins, true) ? $fallbackUrl : $origins[0];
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