<?php

declare(strict_types=1);

/**
 * Shared public-team card.
 *
 * Expects $team in scope (id, user_id, name, pokemon, pokemon_count,
 * like_count, bookmark_count, and username when $showOwner is true). Set
 * $showOwner = false to hide the "by <trainer>" line (e.g. on that
 * trainer's own profile page).
 *
 * The like and bookmark buttons use Controller::teamCardViewerState():
 * $teamCardViewerId, $likedTeamIds, $bookmarkedTeamIds. team-card-actions.js
 * makes them work.
 *
 * @var array<string, mixed> $team
 */

$showOwner = $showOwner ?? true;
?>
<li class="team-card">
    <a class="team-card-link" href="/p/<?= (int) $team['id'] ?>">
        <div class="team-card-sprites">
            <?php foreach ($team['pokemon'] ?? [] as $cardPokemon): ?>
                <img
                    class="team-card-sprite"
                    loading="lazy"
                    width="48"
                    height="48"
                    src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/<?=
                        (int) $cardPokemon['pokemon_api_id']
                    ?>.png"
                    alt="<?= htmlspecialchars(
                        \App\Core\PokemonName::display(
                            (string) ($cardPokemon['pokemon_name'] ?? '')
                        ),
                        ENT_QUOTES,
                        'UTF-8'
                    ) ?>"
                >
            <?php endforeach; ?>
        </div>

        <h3 class="team-card-name"><?= htmlspecialchars(
            (string) $team['name'],
            ENT_QUOTES,
            'UTF-8'
        ) ?></h3>
    </a>

    <?php if ($showOwner && !empty($team['username'])): ?>
        <?php
        $ownerLabel = trim((string) ($team['display_name'] ?? ''));
        $ownerLabel = $ownerLabel !== ''
            ? $ownerLabel
            : (string) $team['username'];
        ?>
        <p class="team-card-owner">
            <span>by</span>

            <?php
            $avatarId = $team['avatar_pokemon_id'] ?? null;
            $avatarName = $ownerLabel;
            $avatarModifier = 'card';
            require dirname(__DIR__) . '/partials/avatar.php';
            ?>

            <a
                class="team-card-author"
                href="/u/<?= rawurlencode((string) $team['username']) ?>"
            ><?= htmlspecialchars($ownerLabel, ENT_QUOTES, 'UTF-8') ?></a>
        </p>
    <?php endif; ?>

    <?php
    // Filled in by team-card-types.js from PokéAPI's type lists. The box
    // keeps its height while they load, so the cards don't jump.
    $cardPokemonIds = array_map(
        static fn (array $cardPokemon): int => (int) $cardPokemon['pokemon_api_id'],
        $team['pokemon'] ?? []
    );
    ?>
    <div class="team-card-types-box">
        <ul
            class="team-card-types"
            data-team-card-types="<?= htmlspecialchars(json_encode($cardPokemonIds, JSON_THROW_ON_ERROR), ENT_QUOTES, 'UTF-8') ?>"
            aria-label="Types on <?= htmlspecialchars((string) $team['name'], ENT_QUOTES, 'UTF-8') ?>"
            hidden
        ></ul>
    </div>

    <div class="team-card-footer">
        <p class="team-card-meta"><?= (int) $team['pokemon_count'] ?> Pokémon</p>

        <div class="team-card-actions">
            <?php
            // Signed in: like any card; bookmark other trainers' teams
            // (your own are in Saved Teams). Otherwise just the counts.
            $cardTeamId = (int) $team['id'];
            $cardViewerId = $teamCardViewerId ?? null;
            $cardIsOwn = $cardViewerId !== null && (int) ($team['user_id'] ?? 0) === $cardViewerId;

            $cardActions = [
                [
                    'action' => 'like',
                    'icon' => 'fa-heart',
                    'verb' => 'Like',
                    'noun' => 'like',
                    'count' => (int) ($team['like_count'] ?? 0),
                    'active' => in_array($cardTeamId, $likedTeamIds ?? [], true),
                    'clickable' => $cardViewerId !== null,
                ],
                [
                    'action' => 'bookmark',
                    'icon' => 'fa-bookmark',
                    'verb' => 'Bookmark',
                    'noun' => 'bookmark',
                    'count' => (int) ($team['bookmark_count'] ?? 0),
                    'active' => in_array($cardTeamId, $bookmarkedTeamIds ?? [], true),
                    'clickable' => $cardViewerId !== null && !$cardIsOwn,
                ],
            ];
            ?>

            <?php foreach ($cardActions as $cardAction): ?>
                <?php
                $cardCountLabel = $cardAction['count'] . ' ' . $cardAction['noun']
                    . ($cardAction['count'] === 1 ? '' : 's');
                $cardIconStyle = $cardAction['active'] ? 'fa-solid' : 'fa-regular';
                ?>
                <?php if ($cardAction['clickable']): ?>
                    <button
                        type="button"
                        class="team-card-action team-card-action--<?= $cardAction['action'] ?><?= $cardAction['active'] ? ' is-active' : '' ?>"
                        data-team-card-action="<?= $cardAction['action'] ?>"
                        data-team-id="<?= $cardTeamId ?>"
                        aria-pressed="<?= $cardAction['active'] ? 'true' : 'false' ?>"
                    >
                        <i class="<?= $cardIconStyle ?> <?= $cardAction['icon'] ?>" aria-hidden="true"></i>
                        <span class="visually-hidden"><?= $cardAction['verb'] ?> <?= htmlspecialchars((string) $team['name'], ENT_QUOTES, 'UTF-8') ?>,</span>
                        <span data-team-card-count><?= $cardAction['count'] ?></span>
                        <span class="visually-hidden" data-team-card-noun><?= $cardAction['count'] === 1 ? $cardAction['noun'] : $cardAction['noun'] . 's' ?></span>
                    </button>
                <?php else: ?>
                    <span class="team-card-action team-card-action--<?= $cardAction['action'] ?> is-static" title="<?= htmlspecialchars($cardCountLabel, ENT_QUOTES, 'UTF-8') ?>">
                        <i class="<?= $cardIconStyle ?> <?= $cardAction['icon'] ?>" aria-hidden="true"></i>
                        <span aria-hidden="true"><?= $cardAction['count'] ?></span>
                        <span class="visually-hidden"><?= htmlspecialchars($cardCountLabel, ENT_QUOTES, 'UTF-8') ?></span>
                    </span>
                <?php endif; ?>
            <?php endforeach; ?>
        </div>
    </div>
</li>
