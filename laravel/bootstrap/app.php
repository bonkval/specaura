<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

// Nest owns authentication and checks the origin and body of every command.
// Keep the clinic cookie opaque and avoid a second, independent PHP session.
$app = Application::configure(basePath: dirname(__DIR__))
    ->withRouting(using: function () {
        require __DIR__.'/../routes/web.php';
    })
    ->withMiddleware(fn (Middleware $middleware) => $middleware->use([]))
    ->withExceptions(function (Exceptions $exceptions) {})
    ->create();

return $app->usePublicPath(dirname(__DIR__, 2).'/public');
