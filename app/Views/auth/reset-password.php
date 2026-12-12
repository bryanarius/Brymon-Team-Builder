<?php

declare(strict_types=1);

$pageTitle = $pageTitle ?? 'Reset Password';

require dirname(__DIR__) . '/layouts/header.php';

$errors = $errors ?? [];
$invalid = $invalid ?? false;
$token = $token ?? null;
?>


<main class="auth-page" id="main-content">
    <div class="container auth-layout">
        <section class="auth-card" aria-labelledby="auth-title">
            <div class="auth-card-header">
                <span class="auth-card-badge">ACCOUNT RECOVERY</span>

                <h1 id="auth-title">Reset Password</h1>

                <p>Enter and confirm your new password.</p>
            </div>

            <?php if ($invalid === true): ?>
                <div class="auth-alert" role="alert">
                    This reset link is invalid or has expired.
                </div>

                <a href="/forgot-password" class="auth-submit" style="display:block; text-align:center; text-decoration:none;">
                    Request a New Link
                </a>
            <?php else: ?>
                <?php if (isset($errors['reset'])): ?>
                    <div class="auth-alert" role="alert">
                        <?= htmlspecialchars(
                            $errors['reset'],
                            ENT_QUOTES,
                            'UTF-8'
                        ) ?>
                    </div>
                <?php endif; ?>

                <form
                    method="POST"
                    action="/reset-password/<?= htmlspecialchars(
                        (string) $token,
                        ENT_QUOTES,
                        'UTF-8'
                    ) ?>"
                    class="auth-form"
                    data-submit-lock
                    data-submit-label="Updating…"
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
                        <label for="password">New password</label>

                        <div class="password-field">
                            <input
                                type="password"
                                id="password"
                                data-password-input
                                aria-describedby="password-hint"
                                name="password"
                                placeholder="At least 8 characters"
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
                            Confirm new password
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

                    <button type="submit" class="auth-submit">
                        Reset Password
                    </button>
                </form>
            <?php endif; ?>

            <div class="auth-divider">
                <span>Remembered it?</span>
            </div>

            <p class="auth-switch">
                <a href="/login">Back to sign in</a>
            </p>

            <a href="/" class="auth-home-link">
                Return to homepage
            </a>
        </section>

        <?php
        $authPanel = [
            'title' => 'Choose a new password.',
            'lead' => 'Pick a new password to get back into your Brymon account.',
        ];

        require __DIR__ . '/_panel.php';
        ?>
    </div>
</main>

<?php
$pageScripts = ['/js/password-field.js'];
require dirname(__DIR__) . '/layouts/footer.php';
?>
