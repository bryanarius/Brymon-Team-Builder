<?php

declare(strict_types=1);

$pageTitle = $pageTitle ?? 'Register';

require dirname(__DIR__) . '/layouts/header.php';

$errors = $errors ?? [];
$old = $old ?? [];
?>


<main class="auth-page" id="main-content">
    <div class="container auth-layout">
        <section class="auth-card auth-card--register" aria-labelledby="auth-title">
            <div class="auth-card-header">
                <span class="auth-card-badge">CREATE TRAINER PROFILE</span>

                <h1 id="auth-title">Sign Up</h1>

                <p>Create your account to begin building.</p>
            </div>

            <?php if (isset($errors['register'])): ?>
                <div class="auth-alert" role="alert">
                    <?= htmlspecialchars(
                        $errors['register'],
                        ENT_QUOTES,
                        'UTF-8'
                    ) ?>
                </div>
            <?php endif; ?>

            <form
                method="POST"
                action="/register"
                class="auth-form"
                data-submit-lock
                data-submit-label="Creating account…"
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
                    <label for="username">Username</label>

                    <input
                        type="text"
                        id="username"
                        name="username"
                        value="<?= htmlspecialchars(
                            $old['username'] ?? '',
                            ENT_QUOTES,
                            'UTF-8'
                        ) ?>"
                        placeholder="Choose a trainer name"
                        autocomplete="username"
                        class="<?= isset($errors['username'])
                            ? 'input-error'
                            : '' ?>"
                    >

                    <?php if (isset($errors['username'])): ?>
                        <p class="form-error">
                            <?= htmlspecialchars(
                                $errors['username'],
                                ENT_QUOTES,
                                'UTF-8'
                            ) ?>
                        </p>
                    <?php endif; ?>
                </div>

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

                <div class="form-row">
                    <div class="form-group">
                        <label for="password">Password</label>

                        <div class="password-field">
                            <input
                                type="password"
                                id="password"
                                data-password-input
                                aria-describedby="password-hint"
                                name="password"
                                placeholder="Create a password"
                                autocomplete="new-password"
                                class="<?= isset($errors['password'])
                                    ? 'input-error'
                                    : '' ?>"
                            >

                            <button type="button" class="password-toggle" data-password-toggle aria-controls="password" aria-pressed="false" hidden><span data-password-toggle-label>Show</span><span class="visually-hidden"> password</span></button>
                        </div>

                        <p class="password-hint" id="password-hint" data-password-hint="length">At least 8 characters</p>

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

                    <div class="form-group">
                        <label for="password_confirmation">
                            Confirm password
                        </label>

                        <div class="password-field">
                            <input
                                type="password"
                                id="password_confirmation"
                                data-password-confirmation
                                aria-describedby="password-match-hint"
                                name="password_confirmation"
                                placeholder="Repeat password"
                                autocomplete="new-password"
                                class="<?= isset(
                                    $errors['password_confirmation']
                                )
                                    ? 'input-error'
                                    : '' ?>"
                            >

                            <button type="button" class="password-toggle" data-password-toggle aria-controls="password_confirmation" aria-pressed="false" hidden><span data-password-toggle-label>Show</span><span class="visually-hidden"> password</span></button>
                        </div>

                        <p class="password-hint" id="password-match-hint" data-password-hint="match" hidden></p>

                        <?php if (
                            isset($errors['password_confirmation'])
                        ): ?>
                            <p class="form-error">
                                <?= htmlspecialchars(
                                    $errors['password_confirmation'],
                                    ENT_QUOTES,
                                    'UTF-8'
                                ) ?>
                            </p>
                        <?php endif; ?>
                    </div>
                </div>

                <button type="submit" class="auth-submit">
                    Create Account
                </button>
            </form>

            <div class="auth-divider">
                <span>Already registered?</span>
            </div>

            <p class="auth-switch">
                Already have an account?
                <a href="/login">Sign in</a>
            </p>

            <a href="/" class="auth-home-link">
                Return to homepage
            </a>
        </section>

        <?php
        $authPanel = [
            'title' => 'Free, and takes a minute.',
            'lead' => 'Make an account to keep everything you build.',
            'points' => [
                'Save as many teams as you want',
                'Share teams with a link, and collect likes',
                'Follow trainers and bookmark their teams',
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