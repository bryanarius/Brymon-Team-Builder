<?php

declare(strict_types=1);

$pageTitle = $pageTitle ?? 'Verify Email';

require dirname(__DIR__) . '/layouts/header.php';

$status = $status ?? 'invalid';
?>


<main class="auth-page" id="main-content">
    <div class="container auth-layout">
        <section class="auth-card" aria-labelledby="auth-title">
            <div class="auth-card-header">
                <span class="auth-card-badge">TRAINER ACCESS</span>

                <h1 id="auth-title">
                    <?= $status === 'expired'
                        ? 'Link Expired'
                        : 'Link Invalid' ?>
                </h1>

                <p>
                    <?php if ($status === 'expired'): ?>
                        This verification link has expired.
                    <?php else: ?>
                        This verification link is invalid or has
                        already been used.
                    <?php endif; ?>
                </p>
            </div>

            <div class="auth-alert" role="alert">
                <?php if ($status === 'expired'): ?>
                    This link has expired, but you can request a new
                    one below.
                <?php else: ?>
                    If you already verified your email, you can sign
                    in below. Otherwise, request a new link.
                <?php endif; ?>
            </div>

            <a href="/resend-verification" class="auth-submit" style="display:block; text-align:center; text-decoration:none;">
                Get a New Link
            </a>

            <a href="/login" class="auth-home-link">
                Go to Sign In
            </a>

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
            'title' => 'Email verification',
            'lead' => 'Confirming your email address keeps your Brymon account secure.',
        ];

        require __DIR__ . '/_panel.php';
        ?>
    </div>
</main>

<?php require dirname(__DIR__) . '/layouts/footer.php'; ?>
