<?php

declare(strict_types=1);

/**
 * The side panel on the account pages (sign in, sign up, password reset,
 * email verification). It comes after the form in the page, so phones and
 * screen readers reach the form first; on wide screens CSS puts it on the
 * left.
 *
 * Expects in scope:
 *   $authPanel = [
 *       'title' => string,
 *       'lead' => string,
 *       'points' => list<string>,  optional, ticked list
 *       'showcase' => bool,         optional, a team card of floating sprites
 *   ]
 */

$authPanelPoints = $authPanel['points'] ?? [];
$authPanelShowcase = $authPanel['showcase'] ?? false;

// A sample team, as Pokémon HOME renders, for the sign in and sign up pages.
$authShowcaseTeam = ['garchomp', 'dragapult', 'gholdengo', 'greattusk', 'kingambit', 'corviknight'];
?>
<aside class="auth-panel">
    <h2><?= htmlspecialchars($authPanel['title'], ENT_QUOTES, 'UTF-8') ?></h2>

    <p class="auth-panel-lead"><?= htmlspecialchars($authPanel['lead'], ENT_QUOTES, 'UTF-8') ?></p>

    <?php if ($authPanelPoints !== []): ?>
        <ul class="auth-panel-points">
            <?php foreach ($authPanelPoints as $point): ?>
                <li><?= htmlspecialchars($point, ENT_QUOTES, 'UTF-8') ?></li>
            <?php endforeach; ?>
        </ul>
    <?php endif; ?>

    <?php if ($authPanelShowcase): ?>
        <div class="auth-showcase" aria-hidden="true">
            <div class="auth-showcase-sprites">
                <?php foreach ($authShowcaseTeam as $index => $spriteId): ?>
                    <img
                        src="https://play.pokemonshowdown.com/sprites/home-centered/<?= $spriteId ?>.png"
                        alt=""
                        width="72"
                        height="72"
                        style="animation-delay: -<?= $index * 0.6 ?>s"
                    >
                <?php endforeach; ?>
            </div>

            <div class="auth-showcase-footer">
                <span><strong>Steel Core Balance</strong> · 6 Pokémon</span>
                <span class="auth-showcase-counts">
                    <i class="fa-solid fa-heart"></i> 42
                    <i class="fa-solid fa-bookmark"></i> 13
                </span>
            </div>
        </div>
    <?php endif; ?>
</aside>
