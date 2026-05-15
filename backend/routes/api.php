<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CompteBancaireController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

Route::group([
    'middleware' => 'api',
    'prefix' => 'auth'
], function ($router) {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::post('logout', [AuthController::class, 'logout']);
    Route::post('refresh', [AuthController::class, 'refresh']);
    Route::post('me', [AuthController::class, 'me']);
});

Route::middleware('auth:api')->group(function () {
    // Comptes bancaires CRUD
    Route::apiResource('comptes', CompteBancaireController::class);
    // Find account by number (for user transfers)
    Route::get('comptes/find/{numero}', [CompteBancaireController::class, 'findByNumero']);

    // Transactions
    Route::get('transactions', [TransactionController::class, 'index']);
    Route::post('transactions/deposit', [TransactionController::class, 'deposit']);
    Route::post('transactions/withdraw', [TransactionController::class, 'withdraw']);
    Route::post('transactions/transfer', [TransactionController::class, 'transfer']);

    // Admin - User management
    Route::get('users', [UserController::class, 'index']);
    Route::delete('users/{id}', [UserController::class, 'destroy']);
    Route::patch('users/{id}/toggle-admin', [UserController::class, 'toggleAdmin']);
});
