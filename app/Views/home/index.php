<?php

declare(strict_types=1);

$pageTitle = $pageTitle ?? 'Brymon Team Builder';

require dirname(__DIR__) . '/layouts/header.php';
?>

<main id="main-content">
    <!-- Hero -->
    <section class="home-hero">
        <div class="container home-hero-container">
            <div class="home-hero-content">
                <p class="home-hero-eyebrow">
                    Build • Analyze • Share
                </p>

                <h1>
                    Build Your Ultimate
                    <span>Pokémon Team</span>
                </h1>

                <p class="home-hero-description">
                    Assemble a competitive six-Pokémon team, break down its
                    weaknesses and coverage, see what's popular in the
                    meta, calculate damage, and share what you build with
                    other trainers.
                </p>

                <div class="home-hero-actions">
                    <a
                        class="button button-primary"
                        href="/teambuilder"
                    >
                        Start Building
                    </a>

                    <a
                        class="button button-secondary"
                        href="/pokedex"
                    >
                        Browse the Pokédex
                    </a>
                </div>
            </div>

            <?php // This month's meta team, animated by React (resources/ts/landing). ?>
            <div class="home-hero-visual">
                <div id="landing-hero-root" class="landing-hero-root"></div>

                <script type="application/json" id="landing-hero-data"><?= json_encode(
                    $heroMeta ?? null,
                    JSON_THROW_ON_ERROR | JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE
                ) ?></script>
            </div>
        </div>
    </section>

    <!-- Paste from Showdown -->
    <section class="home-import-demo" aria-labelledby="import-demo-heading">
        <div class="container home-import-demo-container">
            <div class="home-import-demo-copy">
                <p class="home-section-eyebrow">Showdown import</p>

                <h2 id="import-demo-heading">
                    Paste a team. Get the analysis in a second.
                </h2>

                <p>
                    Copy a team from Pokémon Showdown and paste it into the
                    builder. Brymon fills in every set and shows where the
                    team is weak before you've played a game.
                </p>

                <ul class="home-import-demo-points">
                    <li>Nicknames, gender, alternate forms, and Hidden Power types</li>
                    <li>Moves a Pokémon can't learn are left out and named</li>
                    <li>Export back to Showdown in one click</li>
                </ul>

                <a class="button button-primary" href="/teambuilder">
                    Import your team
                </a>
            </div>

            <?php // Animated by React (resources/ts/landing/ShowdownDemo.tsx). ?>
            <div id="landing-showdown-root" class="landing-showdown-root"></div>
        </div>
    </section>

    <!-- Features -->
    <section
        class="home-features"
        aria-labelledby="features-heading"
    >
        <div class="container">
            <h2
                class="visually-hidden"
                id="features-heading"
            >
                Brymon features
            </h2>

            <?php
            /*
             * Spotlight rows: text here, so it shows at once (and without
             * JavaScript); each visual is a small React island
             * (resources/ts/landing/FeatureVisuals.tsx) that plays when
             * scrolled into view. data-reveal fades the text in as well.
             */
            $featureRows = [
                [
                    'visual' => 'analysis',
                    'eyebrow' => 'Team analysis',
                    'title' => 'See every weakness before your opponent does.',
                    'text' => 'An 18-type defensive chart, shared weaknesses with what would cover them, move coverage, and role balance, for every team you build.',
                    'link' => ['href' => '/teambuilder', 'label' => 'Analyze a team'],
                ],
                [
                    'visual' => 'calc',
                    'eyebrow' => 'Damage calculator',
                    'title' => 'Know the KO before you click.',
                    'text' => 'Damage ranges and KO chances from the same engine as Pokémon Showdown, with weather, terrain, screens, boosts, and Tera. Load any Pokémon straight from your saved teams.',
                    'link' => ['href' => '/calc', 'label' => 'Open the calculator'],
                ],
                [
                    'visual' => 'meta',
                    'eyebrow' => 'Meta usage stats',
                    'title' => "Build from what's winning right now.",
                    'text' => 'The most-used Pokémon in every Smogon format, refreshed monthly, with the moves, items, and spreads players actually run.',
                    'link' => ['href' => '/meta', 'label' => 'See the meta'],
                ],
                [
                    'visual' => 'social',
                    'eyebrow' => 'Share and discover',
                    'title' => 'Share teams. Find trainers worth following.',
                    'text' => "Make a team public with one link. Like and bookmark other trainers' teams, follow them, and get notified when someone likes yours.",
                    'link' => ['href' => '/trainers', 'label' => 'Find trainers'],
                ],
            ];
            ?>

            <div class="feature-rows">
                <?php foreach ($featureRows as $index => $row): ?>
                    <article class="feature-row<?= $index % 2 === 1 ? ' feature-row--reverse' : '' ?>">
                        <div class="feature-row-copy" data-reveal>
                            <p class="home-section-eyebrow"><?= htmlspecialchars($row['eyebrow'], ENT_QUOTES, 'UTF-8') ?></p>
                            <h3><?= htmlspecialchars($row['title'], ENT_QUOTES, 'UTF-8') ?></h3>
                            <p><?= htmlspecialchars($row['text'], ENT_QUOTES, 'UTF-8') ?></p>
                            <a class="feature-row-link" href="<?= $row['link']['href'] ?>">
                                <?= htmlspecialchars($row['link']['label'], ENT_QUOTES, 'UTF-8') ?>
                                <span aria-hidden="true">→</span>
                            </a>
                        </div>

                        <div class="feature-row-visual" data-landing-visual="<?= $row['visual'] ?>"></div>
                    </article>
                <?php endforeach; ?>
            </div>

            <p class="home-section-eyebrow home-feature-grid-heading" data-reveal>And the rest of the toolkit</p>

            <div class="home-feature-grid home-feature-grid--four" data-reveal>
                <article class="home-feature-card">
                    <span
                        class="home-feature-icon"
                        aria-hidden="true"
                    >
                        <svg viewBox="0 0 24 24">
                            <path
                                d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
                            />
                            <circle cx="9" cy="7" r="4" />
                            <path d="M19 8v6" />
                            <path d="M22 11h-6" />
                        </svg>
                    </span>

                    <div>
                        <h3>Team Builder</h3>

                        <p>
                            Search any Pokémon and configure full sets,
                            with one-click Popular Sets suggestions from
                            competitive usage data.
                        </p>
                    </div>
                </article>
                <article class="home-feature-card">
                    <span
                        class="home-feature-icon"
                        aria-hidden="true"
                    >
                        <svg viewBox="0 0 24 24">
                            <path
                                d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"
                            />
                            <path
                                d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"
                            />
                        </svg>
                    </span>

                    <div>
                        <h3>Pokédex</h3>

                        <p>
                            Browse 1,000+ Pokémon with type, generation,
                            and region filters, evolution lines, and a full
                            Mega Evolution gallery.
                        </p>
                    </div>
                </article>
                <article class="home-feature-card">
                    <span
                        class="home-feature-icon"
                        aria-hidden="true"
                    >
                        <svg viewBox="0 0 24 24">
                            <path
                                d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
                            />
                            <circle cx="9" cy="7" r="4" />
                            <path d="m16 11 2 2 4-4" />
                        </svg>
                    </span>

                    <div>
                        <h3>Follow Trainers</h3>

                        <p>
                            Follow other trainers, get their new teams in
                            your feed, and customize your profile with a
                            display name, bio, and Pokémon avatar.
                        </p>
                    </div>
                </article>
                <article class="home-feature-card">
                    <span
                        class="home-feature-icon"
                        aria-hidden="true"
                    >
                        <svg viewBox="0 0 24 24">
                            <path
                                d="m12 3 1.9 5.8L20 10.5l-5 3.6 1.9 5.9L12 16.4 7.1 20l1.9-5.9-5-3.6 6.1-1.7z"
                            />
                        </svg>
                    </span>

                    <div>
                        <h3>Regional Forms &amp; Megas</h3>

                        <p>
                            Build with Alolan, Galarian, Hisuian, and
                            Paldean forms, plus every Mega Evolution with its
                            Mega Stone equipped automatically.
                        </p>
                    </div>
                </article>
            </div>
        </div>
    </section>

    <!-- How It Works -->
    <?php if (!empty($popularTeams)): ?>
        <!-- Popular with trainers: real public teams, as the dashboard's cards. -->
        <section class="landing-popular" aria-labelledby="popular-heading">
            <div class="container">
                <div class="landing-popular-header" data-reveal>
                    <div>
                        <p class="home-section-eyebrow">Community</p>
                        <h2 id="popular-heading">Popular with trainers</h2>
                        <p>The most-liked public teams on Brymon right now.</p>
                    </div>

                    <?php if (\App\Core\Auth::check()): ?>
                        <a class="feature-row-link" href="/dashboard">
                            More on your dashboard <span aria-hidden="true">→</span>
                        </a>
                    <?php else: ?>
                        <a class="feature-row-link" href="/register">
                            Join to like and bookmark teams <span aria-hidden="true">→</span>
                        </a>
                    <?php endif; ?>
                </div>

                <?php // The cards come in one after another (data-reveal on the list). ?>
                <ul class="team-card-list landing-popular-list" data-reveal>
                    <?php $showOwner = true; ?>
                    <?php foreach ($popularTeams as $team): ?>
                        <?php require dirname(__DIR__) . '/teams/_card.php'; ?>
                    <?php endforeach; ?>
                </ul>
            </div>
        </section>

        <?php if (\App\Core\Auth::check()): ?>
            <?php // For the like and bookmark buttons (team-card-actions.js). ?>
            <script>
                window.BRYMON_CSRF_TOKEN = <?= json_encode(
                    \App\Core\Csrf::token(),
                    JSON_THROW_ON_ERROR
                ) ?>;
            </script>
        <?php endif; ?>
    <?php endif; ?>

    <section class="how-it-works">
        <div class="container">
            <div class="section-heading">
                <p class="eyebrow">
                    How It Works
                </p>

                <h2>
                    Build. Analyze.
                    <span>Share.</span>
                </h2>

                <p>
                    From a blank slate to a team the whole community
                    can see.
                </p>
            </div>

            <div class="steps-grid">
                <article class="step-card">
                    <span
                        class="step-icon"
                        aria-hidden="true"
                    >
                        <svg viewBox="0 0 24 24">
                            <circle cx="11" cy="11" r="7"></circle>
                            <path d="m20 20-4-4"></path>
                            <path d="M11 8v6"></path>
                            <path d="M8 11h6"></path>
                        </svg>
                    </span>

                    <div class="step-content">
                        <span class="step-label">Step 1</span>

                        <h3>Build your team</h3>

                        <p>
                            Search the National Dex and configure every set
                            detail: ability, item, four moves, EVs, IVs,
                            and nature.
                        </p>
                    </div>
                </article>

                <article class="step-card">
                    <span
                        class="step-icon"
                        aria-hidden="true"
                    >
                        <svg viewBox="0 0 24 24">
                            <path d="M4 6h16"></path>
                            <path d="M4 12h16"></path>
                            <path d="M4 18h16"></path>
                            <circle cx="8" cy="6" r="1"></circle>
                            <circle cx="14" cy="12" r="1"></circle>
                            <circle cx="10" cy="18" r="1"></circle>
                        </svg>
                    </span>

                    <div class="step-content">
                        <span class="step-label">Step 2</span>

                        <h3>Check the analysis</h3>

                        <p>
                            Review shared weaknesses with resistance
                            suggestions, type coverage, and team role
                            balance, then adjust.
                        </p>
                    </div>
                </article>

                <article class="step-card">
                    <span
                        class="step-icon"
                        aria-hidden="true"
                    >
                        <svg viewBox="0 0 24 24">
                            <circle cx="18" cy="5" r="3"></circle>
                            <circle cx="6" cy="12" r="3"></circle>
                            <circle cx="18" cy="19" r="3"></circle>
                            <path d="m8.6 13.5 6.8 4"></path>
                            <path d="m15.4 6.5-6.8 4"></path>
                        </svg>
                    </span>

                    <div class="step-content">
                        <span class="step-label">Step 3</span>

                        <h3>Share and discover</h3>

                        <p>
                            Publish your team with a link, like and follow
                            other trainers, and keep up with new teams from
                            your dashboard.
                        </p>
                    </div>
                </article>
            </div>
        </div>
    </section>

    <!-- Product Status -->
    <section
        class="project-status"
        id="project-status"
    >
        <div class="container">
            <div class="status-banner status-banner--launch">
                <span
                    class="status-indicator"
                    aria-hidden="true"
                ></span>

                <strong>
                    Version 2.1
                </strong>

                <span>
                    New from player feedback: regional forms, Mega
                    Evolutions, a defensive coverage chart, meta usage
                    stats, and a damage calculator.
                </span>
            </div>

            <p class="eyebrow">
                Product Status
            </p>

            <h2>
                Built, tested, and production-ready
            </h2>

            <div class="status-grid">
                <article class="status-card">
                    <span class="status-label status-complete">
                        Complete
                    </span>

                    <h3>Team Builder &amp; Analysis</h3>

                    <p>
                        Full competitive set editing plus type coverage,
                        weakness resistance, and role-balance analysis.
                    </p>
                </article>

                <article class="status-card">
                    <span class="status-label status-complete">
                        Complete
                    </span>

                    <h3>Pokédex</h3>

                    <p>
                        Every Pokémon with type, generation, and region
                        filters, evolution chains, and a full Mega
                        Evolution gallery.
                    </p>
                </article>

                <article class="status-card">
                    <span class="status-label status-complete">
                        Complete
                    </span>

                    <h3>Public Teams &amp; Social</h3>

                    <p>
                        Shareable team pages, likes, trainer profiles,
                        following, and a personalized dashboard feed.
                    </p>
                </article>

                <article class="status-card">
                    <span class="status-label status-complete">
                        Complete
                    </span>

                    <h3>Regional Forms &amp; Megas</h3>

                    <p>
                        Regional forms and Mega Evolutions in the builder,
                        analysis, and Showdown import and export.
                    </p>
                </article>

                <article class="status-card">
                    <span class="status-label status-complete">
                        Complete
                    </span>

                    <h3>Competitive Tools</h3>

                    <p>
                        Smogon usage stats, Popular Sets suggestions, and
                        a Showdown-accurate damage calculator.
                    </p>
                </article>

                <article class="status-card">
                    <span class="status-label status-complete">
                        Complete
                    </span>

                    <h3>Production Ready</h3>

                    <p>
                        CSRF protection, server-side validation, email
                        verification, and 100+ automated tests.
                    </p>
                </article>
            </div>
        </div>
    </section>
</main>

<?php require dirname(__DIR__) . '/layouts/footer.php'; ?>
