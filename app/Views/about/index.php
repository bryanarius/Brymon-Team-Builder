<?php

declare(strict_types=1);

$pageTitle = $pageTitle ?? 'About Brymon';

require dirname(__DIR__) . '/layouts/header.php';

/*
 * Your story, in your own words: one string per paragraph. The section
 * only shows once there's something here, so nothing half-written goes
 * live.
 */
$storyParagraphs = [];

$featureGroups = [
    [
        'icon' => 'fa-hammer',
        'title' => 'Build',
        'items' => [
            'Every Pokémon, with full sets: ability, item, nature, moves, EVs, and IVs',
            'Regional forms and Mega Evolutions, with the Mega Stone equipped for you',
            'Popular Sets from this month\'s usage stats, one click each',
            'Showdown import and export; moves a Pokémon can\'t learn are named, not saved',
        ],
        'link' => ['href' => '/teambuilder', 'label' => 'Open the team builder'],
    ],
    [
        'icon' => 'fa-chart-simple',
        'title' => 'Analyze',
        'items' => [
            'A defensive chart across all 18 types, abilities included',
            'Shared weaknesses, with types that would cover them',
            'Move coverage and role balance',
            'A damage calculator with the same engine as Pokémon Showdown',
            'The meta: the most-used Pokémon in each format, and what they run',
        ],
        'link' => ['href' => '/meta', 'label' => 'See the meta'],
    ],
    [
        'icon' => 'fa-users',
        'title' => 'Share',
        'items' => [
            'Public teams with a link anyone can open',
            'Likes and bookmarks, right from a team\'s card',
            'Follow trainers, and see their new teams in your feed',
            'Notifications when someone follows you or likes your team',
            'Trainer search, with your recent searches',
        ],
        'link' => ['href' => '/trainers', 'label' => 'Find trainers'],
    ],
];

$credits = [
    [
        'name' => 'PokéAPI',
        'href' => 'https://pokeapi.co/',
        'text' => 'Species, types, abilities, moves, items, stats, and sprites.',
    ],
    [
        'name' => 'Smogon',
        'href' => 'https://www.smogon.com/stats/',
        'text' => 'Monthly usage stats from Pokémon Showdown battles, via pkmn.github.io.',
    ],
    [
        'name' => '@smogon/calc',
        'href' => 'https://github.com/smogon/damage-calc',
        'text' => 'The damage engine behind Pokémon Showdown\'s calculator.',
    ],
    [
        'name' => 'Pokémon Showdown',
        'href' => 'https://pokemonshowdown.com/',
        'text' => 'The team format for import and export, and the sprites on the home page.',
    ],
];

$techGroups = [
    'Backend' => ['PHP 8, with a hand-written MVC (no framework)', 'PostgreSQL through PDO', 'Sessions, CSRF protection, rate limiting, and validation written from scratch'],
    'Frontend' => ['Server-rendered HTML and CSS', 'Vanilla JavaScript', 'React and TypeScript islands, built with Vite', 'Motion for animation'],
    'Testing' => ['PHPUnit, with integration tests on PostgreSQL', 'Vitest and React Testing Library', 'Node\'s test runner', 'Playwright end-to-end', 'GitHub Actions on every push'],
    'Deployment' => ['Docker, serving with Apache', 'Render', 'Resend for email'],
];

$releases = [
    [
        'name' => 'Version 1',
        'when' => 'Summer 2026',
        'text' => 'The team builder, team analysis, saved teams, and Showdown import and export, on a custom PHP framework.',
    ],
    [
        'name' => 'Version 2',
        'when' => 'September 2026',
        'text' => 'Accounts with email verification, the Pokédex, public teams, likes, follows, profiles, and the dashboard feed.',
    ],
    [
        'name' => 'Version 2.1',
        'when' => 'November 2026',
        'text' => 'What players asked for: regional forms, Mega Evolutions, the defensive chart, meta usage stats, and the damage calculator.',
    ],
    [
        'name' => 'Version 3',
        'when' => 'December 2026',
        'text' => 'React islands for the calculator, analysis, and home page; bug reports and suggestions; follower lists, notifications, trainer search, bookmarks, and a dashboard that loads more as you scroll. Then hardening: rate limiting, security headers, stricter validation, and tests running on every push.',
        'current' => true,
    ],
];

$escape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
?>

<main class="about-page" id="main-content">

    <!-- Hero -->
    <section class="about-hero">
        <div class="container about-hero-grid">
            <div class="about-hero-copy">
                <p class="home-section-eyebrow">About Brymon</p>

                <h1>Built for Pokémon trainers.</h1>

                <p class="about-hero-lead">
                    Brymon is a free team builder for Pokémon battles: build a
                    team, see where it's weak, check it against the meta, and
                    share it with other trainers.
                </p>
            </div>

            <?php // Pokémon HOME renders from Showdown, like the home page's hero. ?>
            <div
                class="about-hero-team"
                role="img"
                aria-label="Bulbasaur, Pikachu, Charmander, and Squirtle"
            >
                <?php foreach (['bulbasaur', 'pikachu', 'charmander', 'squirtle'] as $index => $spriteId): ?>
                    <img
                        class="about-hero-sprite about-hero-sprite--<?= $index + 1 ?>"
                        src="https://play.pokemonshowdown.com/sprites/home-centered/<?= $spriteId ?>.png"
                        alt=""
                        width="160"
                        height="160"
                        draggable="false"
                    >
                <?php endforeach; ?>
            </div>
        </div>
    </section>

    <?php if ($storyParagraphs !== []): ?>
        <!-- Why I built it -->
        <section class="about-section about-story" aria-labelledby="story-heading">
            <div class="container about-narrow" data-reveal>
                <p class="home-section-eyebrow">Why I built it</p>
                <h2 id="story-heading">From the developer</h2>

                <?php foreach ($storyParagraphs as $paragraph): ?>
                    <p><?= $escape($paragraph) ?></p>
                <?php endforeach; ?>

                <p class="about-story-signature">Bryan</p>
            </div>
        </section>
    <?php endif; ?>

    <!-- What you can do -->
    <section class="about-section" aria-labelledby="features-heading">
        <div class="container">
            <div class="about-section-header" data-reveal>
                <p class="home-section-eyebrow">What you can do</p>
                <h2 id="features-heading">Everything for a team, in one place.</h2>
            </div>

            <div class="about-feature-grid">
                <?php foreach ($featureGroups as $group): ?>
                    <article class="about-feature-card" data-reveal>
                        <span class="about-feature-icon" aria-hidden="true">
                            <i class="fa-solid <?= $group['icon'] ?>"></i>
                        </span>

                        <h3><?= $escape($group['title']) ?></h3>

                        <ul>
                            <?php foreach ($group['items'] as $item): ?>
                                <li><?= $escape($item) ?></li>
                            <?php endforeach; ?>
                        </ul>

                        <a class="feature-row-link" href="<?= $group['link']['href'] ?>">
                            <?= $escape($group['link']['label']) ?>
                            <span aria-hidden="true">→</span>
                        </a>
                    </article>
                <?php endforeach; ?>
            </div>
        </div>
    </section>

    <!-- Built with players -->
    <section class="about-section about-feedback">
        <div class="container about-feedback-card" data-reveal>
            <span class="about-feature-icon" aria-hidden="true">
                <i class="fa-solid fa-comments"></i>
            </span>

            <div>
                <h2>Built with player feedback</h2>
                <p>
                    Regional forms, Mega Evolutions, the defensive chart, meta
                    stats, and the damage calculator were all asked for by
                    players. Found a bug, or want something added?
                </p>
            </div>

            <a class="button button-primary" href="/feedback">Send feedback</a>
        </div>
    </section>

    <!-- Credits -->
    <section class="about-section" aria-labelledby="credits-heading">
        <div class="container">
            <div class="about-section-header" data-reveal>
                <p class="home-section-eyebrow">Credits</p>
                <h2 id="credits-heading">Made possible by the community.</h2>
            </div>

            <ul class="about-credits" data-reveal>
                <?php foreach ($credits as $credit): ?>
                    <li class="about-credit">
                        <a href="<?= $escape($credit['href']) ?>" target="_blank" rel="noopener noreferrer">
                            <?= $escape($credit['name']) ?>
                            <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
                            <span class="visually-hidden">(opens in a new tab)</span>
                        </a>
                        <p><?= $escape($credit['text']) ?></p>
                    </li>
                <?php endforeach; ?>
            </ul>

            <p class="about-disclaimer" data-reveal>
                Brymon is a fan project. It isn't affiliated with or endorsed
                by Nintendo, Game Freak, Creatures, or The Pokémon Company.
                Pokémon and its names and images are trademarks of their
                respective owners.
            </p>
        </div>
    </section>

    <!-- How it's built -->
    <section class="about-section about-built" aria-labelledby="built-heading">
        <div class="container">
            <div class="about-section-header about-section-header--split" data-reveal>
                <div>
                    <p class="home-section-eyebrow">How it's built</p>
                    <h2 id="built-heading">A hand-built full-stack app.</h2>
                    <p>
                        No framework on the backend: routing, sessions, and
                        security are written by hand. React is used only where
                        a page has a lot going on, one page at a time.
                    </p>
                </div>

                <a
                    class="button button-secondary about-code-link"
                    href="https://github.com/bryanarius/Brymon-Team-Builder"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    <i class="fa-brands fa-github" aria-hidden="true"></i>
                    View the code on GitHub
                    <span class="visually-hidden">(opens in a new tab)</span>
                </a>
            </div>

            <div class="about-tech-grid" data-reveal>
                <?php foreach ($techGroups as $groupName => $items): ?>
                    <div class="about-tech-group">
                        <h3><?= $escape($groupName) ?></h3>
                        <ul>
                            <?php foreach ($items as $item): ?>
                                <li><?= $escape($item) ?></li>
                            <?php endforeach; ?>
                        </ul>
                    </div>
                <?php endforeach; ?>
            </div>
        </div>
    </section>

    <!-- Releases -->
    <section class="about-section" aria-labelledby="releases-heading">
        <div class="container about-narrow">
            <div class="about-section-header" data-reveal>
                <p class="home-section-eyebrow">Releases</p>
                <h2 id="releases-heading">How Brymon got here.</h2>
            </div>

            <ol class="about-timeline">
                <?php foreach ($releases as $release): ?>
                    <li class="about-release<?= !empty($release['current']) ? ' is-current' : '' ?>" data-reveal>
                        <p class="about-release-when"><?= $escape($release['when']) ?></p>
                        <h3><?= $escape($release['name']) ?></h3>
                        <p><?= $escape($release['text']) ?></p>
                    </li>
                <?php endforeach; ?>
            </ol>

            <div class="about-next" data-reveal>
                <h3>What's next</h3>
                <p>
                    Brymon is complete and in maintenance: bug fixes, and
                    keeping its Pokémon data and usage stats current.
                    Found a bug? <a href="/feedback">Send a report</a>.
                </p>
            </div>
        </div>
    </section>

</main>

<?php require dirname(__DIR__) . '/layouts/footer.php'; ?>
