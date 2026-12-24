<?php

use Illuminate\Http\Request;

if (PHP_SAPI === 'cli-server') {
    $root = realpath(__DIR__.'/../public');
    $path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');
    $file = str_contains($path, "\0") ? false : realpath($root.$path);
    if ($file && str_starts_with($file, $root.DIRECTORY_SEPARATOR) && is_file($file)) {
        return false;
    }
}

require __DIR__.'/vendor/autoload.php';
$app = require __DIR__.'/bootstrap/app.php';
$app->handleRequest(Request::capture());
