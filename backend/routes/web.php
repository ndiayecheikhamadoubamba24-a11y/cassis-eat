<?php

use App\Http\Controllers\Web\PaiementPageController;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => response()->json(['application' => 'Cassis Eats API', 'statut' => 'ok']));

Route::get('/paiement/test/{reference}', [PaiementPageController::class, 'test'])->name('paiement.test')->middleware('signed');
Route::post('/paiement/test/{reference}', [PaiementPageController::class, 'testValider'])->name('paiement.test.valider')
    ->middleware('signed')->withoutMiddleware(\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class);
Route::get('/paiement/retour', [PaiementPageController::class, 'retour'])->name('paiement.retour');
