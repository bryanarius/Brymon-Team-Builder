<?php

declare(strict_types=1);

$pageTitle = $pageTitle ?? 'Dashboard';

require dirname(__DIR__) . '/layouts/header.php';

$sections = [
    [
        'title' => 'From trainers you follow',
        'icon' => 'fa-user-group',
        'teams' => $followingTeams ?? [],
        'empty' => 'Follow some trainers to see their public teams here.',
    ],
    [
        // Newest first; only you see this section.
        'title' => 'Bookmarked teams',
        'icon' => 'fa-bookmark',
        'teams' => $bookmarkedTeams ?? [],
        'empty' => 'Tap the bookmark on any team to keep it here.',
    ],
    [
        'title' => 'Popular teams',
        'icon' => 'fa-fire',
        'teams' => $popularTeams ?? [],
        'empty' => 'No public teams yet. Make one of yours public to start.',
    ],
    [
        'title' => 'Recently shared',
        'icon' => 'fa-clock',
        'teams' => $recentTeams ?? [],
        'empty' => 'No public teams yet.',
    ],
];

$showOwner = true;
?>

<main class="dashboard page-glow" id="main-content">
    <div class="container">

        <header class="page-header">
            <div class="page-header-text">
                <p class="page-header-eyebrow">Your dashboard</p>

                <h1>Dashboard</h1>

                <p class="page-header-lead">
                    Welcome back, <?= htmlspecialchars((string) $username, ENT_QUOTES, 'UTF-8') ?>.
                    New teams from trainers you follow, your bookmarks, and
                    what's popular right now.
                </p>
            </div>

            <div class="page-header-actions">
                <a class="button button-primary" href="/teambuilder">Build a team</a>
                <a class="button button-secondary" href="/trainers">Find trainers</a>
            </div>
        </header>

        <?php foreach ($sections as $section): ?>
            <section class="dashboard-section">
                <h2 class="section-title">
                    <span class="section-title-icon" aria-hidden="true">
                        <i class="fa-solid <?= $section['icon'] ?>"></i>
                    </span>
                    <?= htmlspecialchars($section['title'], ENT_QUOTES, 'UTF-8') ?>
                </h2>

                <?php if ($section['teams'] === []): ?>
                    <p class="dashboard-empty"><?= htmlspecialchars(
                        $section['empty'],
                        ENT_QUOTES,
                        'UTF-8'
                    ) ?></p>
                <?php else: ?>
                    <ul class="team-card-list">
                        <?php foreach ($section['teams'] as $team): ?>
                            <?php require dirname(__DIR__)
                                . '/teams/_card.php'; ?>
                        <?php endforeach; ?>
                    </ul>
                <?php endif; ?>
            </section>
        <?php endforeach; ?>

    </div>
</main>

<?php // For the like and bookmark buttons on the cards (team-card-actions.js). ?>
<script>
    window.BRYMON_CSRF_TOKEN = <?= json_encode(
        \App\Core\Csrf::token(),
        JSON_THROW_ON_ERROR
    ) ?>;
</script>

<?php require dirname(__DIR__) . '/layouts/footer.php'; ?>
