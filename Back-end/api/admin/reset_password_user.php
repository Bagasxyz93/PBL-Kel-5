<?php

declare(strict_types=1);

require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/koneksi.php';

header("Content-Type: application/json; charset=UTF-8");

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Metode request tidak diizinkan."
    ]);
    exit;
}

// Cek sesi atau bearer token admin (sesuaikan dengan tab_auth.php jika diperlukan)
$sessionRole = $_SESSION["role"] ?? $_SESSION["user_role"] ?? null;
$sessionUserId = $_SESSION["user_id"] ?? $_SESSION["id"] ?? null;

$authHeader = $_SERVER["HTTP_AUTHORIZATION"] ?? $_SERVER["REDIRECT_HTTP_AUTHORIZATION"] ?? "";
$hasBearerToken = preg_match('/^Bearer\s+\S+/i', trim((string) $authHeader)) === 1;

if (!$hasBearerToken && (!$sessionUserId || strtolower((string) $sessionRole) !== "admin")) {
    http_response_code(403);
    echo json_encode([
        "success" => false,
        "message" => "Akses ditolak. Hanya admin yang dapat mereset password pengguna."
    ]);
    exit;
}

$rawInput = file_get_contents("php://input");
$payload = json_decode($rawInput ?: "", true);
if (!is_array($payload) || empty($payload)) {
    $payload = $_POST;
}

$userId = isset($payload["user_id"]) ? (int) $payload["user_id"] : 0;
$newPassword = isset($payload["password_baru"]) ? (string) $payload["password_baru"] : "";

if ($userId <= 0) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "ID pengguna tidak valid."
    ]);
    exit;
}

if (strlen($newPassword) < 8) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Password baru minimal 8 karakter."
    ]);
    exit;
}

try {
    $db = $pdo ?? $conn ?? null;
    if (!$db) {
        throw new RuntimeException("Koneksi database tidak tersedia.");
    }

    $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);

    if ($db instanceof PDO) {
        $cekStmt = $db->prepare("SELECT id, nama, username, role FROM users WHERE id = :id LIMIT 1");
        $cekStmt->execute([":id" => $userId]);
        $targetUser = $cekStmt->fetch(PDO::FETCH_ASSOC);

        if (!$targetUser) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "Pengguna tidak ditemukan."
            ]);
            exit;
        }

        $updateStmt = $db->prepare("
            UPDATE users
            SET password = :password, updated_at = CURRENT_TIMESTAMP
            WHERE id = :id
        ");
        $updateStmt->execute([
            ":password" => $hashedPassword,
            ":id" => $userId
        ]);
    } else {
        $cekRes = pg_query_params($db, "SELECT id, nama, username, role FROM users WHERE id = $1 LIMIT 1", [$userId]);
        $targetUser = $cekRes ? pg_fetch_assoc($cekRes) : null;

        if (!$targetUser) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "Pengguna tidak ditemukan."
            ]);
            exit;
        }

        $updRes = pg_query_params(
            $db,
            "UPDATE users SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
            [$hashedPassword, $userId]
        );
        if (!$updRes) {
            throw new RuntimeException("Gagal memperbarui password di database.");
        }
    }

    echo json_encode([
        "success" => true,
        "message" => "Password untuk {$targetUser['nama']} ({$targetUser['username']}) berhasil direset.",
        "data" => [
            "user_id" => (int) $targetUser["id"],
            "username" => $targetUser["username"],
            "role" => $targetUser["role"]
        ]
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Terjadi kesalahan saat mereset password."
    ]);
}