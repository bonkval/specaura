<?php

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => response()->view('app')->header(
    'Permissions-Policy', 'camera=(self "http://127.0.0.1:5174"), microphone=()'
))->name('studio');

$clinic = function (Request $request) {
    $headers = array_intersect_key($request->headers->all(), array_flip(['origin', 'content-type', 'paymongo-signature']));
    if ($token = $request->cookie('spec_session')) {
        if (is_string($token) && preg_match('/^[a-f0-9]{64}$/D', $token)) {
            $headers['cookie'] = 'spec_session='.$token;
        }
    }

    try {
        $upstream = Http::withoutRedirecting()->timeout(20)->withHeaders($headers)
            ->send($request->method(), 'http://127.0.0.1:3100/'.$request->route()->uri(), [
                'body' => $request->getContent(),
            ]);
    } catch (ConnectionException) {
        return response()->json(['message' => 'Clinic unavailable'], 503);
    }

    $result = response($upstream->body(), $upstream->status(), [
        'Content-Type' => 'application/json',
        'Cache-Control' => 'no-store',
    ]);
    foreach ($upstream->toPsrResponse()->getHeader('Set-Cookie') as $cookie) {
        if (str_starts_with($cookie, 'spec_session=')) {
            $result->headers->set('Set-Cookie', $cookie, false);
        }
    }
    return $result;
};

Route::get('/api/catalog', $clinic);
Route::post('/api/command', $clinic);
Route::post('/api/webhook', $clinic);
