<?php

$allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost',
    'http://127.0.0.1',
    'http://100.122.72.0',
    'https://si-in.web.id',
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$isTryCloudflare = (bool) preg_match('#^https://[a-zA-Z0-9-]+\.trycloudflare\.com$#', $origin);

if ($origin !== '' && (in_array($origin, $allowedOrigins, true) || $isTryCloudflare)) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
} elseif (empty($origin)) {
    // Fallback saat diakses langsung (misalnya via curl atau origin kosong)
    header('Access-Control-Allow-Origin: http://100.122.72.0');
}

header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}
