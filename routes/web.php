<?php

declare(strict_types=1);

use App\Controllers\AccountController;
use App\Controllers\AuthController;
use App\Controllers\DashboardController;
use App\Controllers\FeedbackController;
use App\Controllers\PageController;
use App\Controllers\NotificationController;
use App\Controllers\ProfileController;
use App\Controllers\RecentSearchController;
use App\Controllers\TeamController;
use App\Controllers\TrainerController;
use App\Controllers\UsageStatsController;

/*
|--------------------------------------------------------------------------
| Page Routes
|--------------------------------------------------------------------------
*/

$router->get('/', [PageController::class, 'home']);

$router->get('/about', [PageController::class, 'about']);

$router->get('/pokedex', [PageController::class, 'pokedex']);

$router->get('/meta', [PageController::class, 'meta']);

$router->get('/calc', [PageController::class, 'calc']);

/*
|--------------------------------------------------------------------------
| Feedback Routes (bug reports and suggestions, guests welcome)
|--------------------------------------------------------------------------
*/

$router->get('/feedback', [FeedbackController::class, 'show']);
$router->post('/feedback', [FeedbackController::class, 'store']);

/*
|--------------------------------------------------------------------------
| Authentication Routes
|--------------------------------------------------------------------------
*/

$router->get('/register', [AuthController::class, 'showRegister']);
$router->post('/register', [AuthController::class, 'register']);

$router->get('/login', [AuthController::class, 'showLogin']);
$router->post('/login',[AuthController::class, 'login']);

$router->post('/logout', [AuthController::class, 'logout']);

/*
|--------------------------------------------------------------------------
| Password Reset / Email Verification Routes
|--------------------------------------------------------------------------
*/

$router->get('/verify-email/{token}', [AuthController::class, 'verifyEmail']);

$router->get('/resend-verification', [AuthController::class, 'showResendVerification']);
$router->post('/resend-verification', [AuthController::class, 'resendVerification']);

$router->get('/forgot-password', [AuthController::class, 'showForgotPassword']);
$router->post('/forgot-password', [AuthController::class, 'forgotPassword']);

$router->get('/reset-password/{token}', [AuthController::class, 'showResetPassword']);
$router->post('/reset-password/{token}', [AuthController::class, 'resetPassword']);

/*
|--------------------------------------------------------------------------
| Account Routes
|--------------------------------------------------------------------------
*/

$router->get('/account', [AccountController::class, 'show']);
$router->post('/account/profile', [AccountController::class, 'updateProfile']);
$router->post('/account/username', [AccountController::class, 'updateUsername']);
$router->post('/account/password', [AccountController::class, 'updatePassword']);

/*
|--------------------------------------------------------------------------
| Dashboard Route
|--------------------------------------------------------------------------
*/

$router->get('/dashboard', [DashboardController::class, 'index']);
$router->get('/dashboard/sections/{section}', [DashboardController::class, 'more']);
$router->get('/notifications', [NotificationController::class, 'index']);

/*
|--------------------------------------------------------------------------
| Team Routes
|--------------------------------------------------------------------------
*/

$router->get('/teams', [TeamController::class, 'index']);
$router->get('/teambuilder', [TeamController::class, 'builder']);
$router->post('/teams', [TeamController::class, 'save']);
$router->get('/teams/{id}', [TeamController::class,'show',]);
$router->get('/teams/{id}/edit', [TeamController::class,'edit',]);
$router->post('/teams/{id}', [TeamController::class,'update',]);
$router->post('/teams/{id}/delete', [TeamController::class,'destroy',]);
$router->post('/teams/{id}/visibility', [TeamController::class, 'setVisibility']);
$router->post('/teams/{id}/like', [TeamController::class, 'like']);
$router->post('/teams/{id}/unlike', [TeamController::class, 'unlike']);
$router->post('/teams/{id}/bookmark', [TeamController::class, 'bookmark']);
$router->post('/teams/{id}/unbookmark', [TeamController::class, 'unbookmark']);

/*
|--------------------------------------------------------------------------
| Public Team Route (no authentication)
|--------------------------------------------------------------------------
*/

$router->get('/p/{id}', [TeamController::class, 'showPublic']);

/*
|--------------------------------------------------------------------------
| Profile Routes
|--------------------------------------------------------------------------
*/

$router->get('/trainers', [TrainerController::class, 'index']);
$router->get('/trainers/results', [TrainerController::class, 'results']);
$router->get('/u/{username}', [ProfileController::class, 'show']);
$router->get('/u/{username}/followers', [ProfileController::class, 'followers']);
$router->get('/u/{username}/following', [ProfileController::class, 'following']);
$router->post('/u/{username}/follow', [ProfileController::class, 'follow']);
$router->post('/u/{username}/unfollow', [ProfileController::class, 'unfollow']);

// Recent trainer searches (signed in, JSON, CSRF-checked).
$router->post('/u/{username}/recent-search', [RecentSearchController::class, 'record']);
$router->post('/u/{username}/recent-search/remove', [RecentSearchController::class, 'remove']);
$router->post('/recent-searches/clear', [RecentSearchController::class, 'clear']);

/*
|--------------------------------------------------------------------------
| Usage Stats API (public, read-only)
|--------------------------------------------------------------------------
*/

$router->get('/api/usage/{format}', [UsageStatsController::class, 'show']);
