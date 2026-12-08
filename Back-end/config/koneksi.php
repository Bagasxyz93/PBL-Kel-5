<?php

function loadEnvIfExists(string $path): void
{
    if (!is_file($path) || !is_readable($path)) {
        return;
    }

    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) {
        return;
    }

    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#')) {
            continue;
        }

        [$key, $value] = array_pad(explode('=', $trimmed, 2), 2, '');
        $key = trim($key);
        $value = trim($value);

        if (
            (str_starts_with($value, '"') && str_ends_with($value, '"')) ||
            (str_starts_with($value, "'") && str_ends_with($value, "'"))
        ) {
            $value = substr($value, 1, -1);
        }

        if ($key !== '' && getenv($key) === false && !array_key_exists($key, $_ENV)) {
            putenv("$key=$value");
            $_ENV[$key] = $value;
            $_SERVER[$key] = $value;
        }
    }
}

loadEnvIfExists(__DIR__ . '/../../.env');
loadEnvIfExists(__DIR__ . '/../.env');

function envValue(string $key, string $default = ''): string
{
    $val = getenv($key);
    if ($val !== false && $val !== '') {
        return (string) $val;
    }
    if (isset($_ENV[$key]) && $_ENV[$key] !== '') {
        return (string) $_ENV[$key];
    }
    return $default;
}

$host = envValue('DB_HOST');
$port = envValue('DB_PORT');
$dbname = envValue('DB_NAME');
$username = envValue('DB_USER');
$password = envValue('DB_PASS');
$sslmode = envValue('DB_SSLMODE');

if ($host === '' || $port === '' || $dbname === '' || $username === '') {
    die("Konfigurasi database di .env belum lengkap.");
}

$dsn = "pgsql:host=$host;port=$port;dbname=$dbname";
if ($sslmode !== '') {
    $dsn .= ";sslmode=$sslmode";
}

try {
    $pdo = new PDO(
        $dsn,
        $username,
        $password
    );

    $pdo->setAttribute(
        PDO::ATTR_ERRMODE,
        PDO::ERRMODE_EXCEPTION
    );
} catch (PDOException $e) {
    die("Koneksi database gagal: " . $e->getMessage());
}