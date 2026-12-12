<?php

declare(strict_types=1);

$pageTitle = $pageTitle ?? 'Login';

require dirname(__DIR__) . '/layouts/header.php';

$errors = $errors ?? [];
$old = $old ?? [];
$notice = $notice ?? null;
$unverified = $unverified ?? false;
?>


<main class="auth-page" id="main-content">
    <div class="container auth-layout">
        <section class="auth-card" aria-labelledby="auth-title">
            <div class="auth-card-header">
                <span class="auth-card-badge">TRAINER ACCESS</span>

                <h1 id="auth-title">Sign In</h1>

                <p>Enter your account details to continue.</p>
            </div>

            <?php if ($notice !== null): ?>
                <div class="auth-alert auth-alert--success" role="status">
                    <?= htmlspecialchars(
                        $notice,
                        ENT_QUOTES,
                        'UTF-8'
                    ) ?>
                </div>
            <?php endif; ?>

            <?php if (isset($errors['login'])): ?>
                <div class="auth-alert" role="alert">
                    <?= htmlspecialchars(
                        $errors['login'],
                        ENT_QUOTES,
                        'UTF-8'
                    ) ?>

                    <?php if ($unverified === true): ?>
                        <a href="/resend-verification">
                            Resend verification email
                        </a>
                    <?php endif; ?>
                </div>
            <?php endif; ?>

            <form
                method="POST"
                action="/login"
                class="auth-form"
                data-submit-lock
                data-submit-label="Signing in…"
            >

                <input
                    type="hidden"
                    name="csrf_token"
                    value="<?= htmlspecialchars(
                        \App\Core\Csrf::token(),
                        ENT_QUOTES,
                        'UTF-8'
                    ) ?>"
                >

                <div class="form-group">
                    <label for="email">Email address</label>

                    <input
                        type="email"
                        id="email"
                        name="email"
                        value="<?= htmlspecialchars(
                            $old['email'] ?? '',
                            ENT_QUOTES,
                            'UTF-8'
                        ) ?>"
                        placeholder="trainer@example.com"
                        autocomplete="email"
                        class="<?= isset($errors['email'])
                            ? 'input-error'
                            : '' ?>"
                    >

                    <?php if (isset($errors['email'])): ?>
                        <p class="form-error">
                            <?= htmlspecialchars(
                                $errors['email'],
                                ENT_QUOTES,
                                'UTF-8'
                            ) ?>
                        </p>
                    <?php endif; ?>
                </div>

                <div class="form-group">
                    <label for="password">Password</label>

                    <div class="password-field">
                        <input
                            type="password"
                            id="password"
                            name="password"
                            placeholder="Enter your password"
                            autocomplete="current-password"
                            class="<?= isset($errors['password'])
                                ? 'input-error'
                                : '' ?>"
                        >

                        <button type="button" class="password-toggle" data-password-toggle aria-controls="password" aria-pressed="false" hidden><span data-password-toggle-label>Show</span><span class="visually-hidden"> password</span></button>
                    </div>

                    <?php if (isset($errors['password'])): ?>
                        <p class="form-error">
                            <?= htmlspecialchars(
                                $errors['password'],
                                ENT_QUOTES,
                                'UTF-8'
                            ) ?>
                        </p>
                    <?php endif; ?>
                </div>

                <a href="/forgot-password" class="auth-home-link">
                    Forgot your password?
                </a>

                <button type="submit" class="auth-submit">
                    Sign In
                </button>
            </form>

            <div class="auth-divider">
                <span>New trainer?</span>
            </div>

            <p class="auth-switch">
                Don’t have an account?
                <a href="/register">Create one</a>
            </p>

            <a href="/" class="auth-home-link">
                Return to homepage
            </a>
        </section>

        <?php
        $authPanel = [
            'title' => 'Welcome back, trainer.',
            'lead' => 'Your teams are right where you left them.',
            'points' => [
                'Your saved teams, with their analysis',
                'Your feed, likes, and bookmarks',
                'New followers and likes in Notifications',
            ],
            'showcase' => true,
        ];

        require __DIR__ . '/_panel.php';
        ?>
    </div>
</main>

<?php
$pageScripts = ['/js/password-field.js'];
require dirname(__DIR__) . '/layouts/footer.php';
?>