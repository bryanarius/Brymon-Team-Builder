<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\Controller;
use App\Core\UsageStats;
use App\Models\Team;

final class PageController extends Controller
{
    // Two rows of four on a laptop.
    private const POPULAR_TEAM_COUNT = 8;

    // Shown in the hero when there are no cached usage stats yet.
    private const SHOWCASE_TEAM = [
        'Garchomp',
        'Dragapult',
        'Gholdengo',
        'Great Tusk',
        'Kingambit',
        'Corviknight',
    ];

    public function home(): void
    {
        // The most-liked public teams, as the dashboard's cards. Signed-in
        // visitors can like and bookmark them here too.
        $popularTeams = (new Team())->findPopularPublic(self::POPULAR_TEAM_COUNT);

        $this->view('home/index', [
            'pageTitle' => 'Brymon Team Builder',
            'heroMeta' => self::heroMeta(),
            'popularTeams' => $popularTeams,
            'viteEntries' => ['resources/ts/landing/main.tsx'],
        ] + self::teamCardViewerState(Auth::activeId(), $popularTeams));
    }

    /**
     * The hero's six Pokémon: this month's most-used in OU, with each one's
     * usage, top item, and top Tera type. Read from the usage stats cache
     * only, so the home page never waits on a download; a fixed showcase
     * team if nothing is cached.
     *
     * @return array{live: bool, formatName: string, battles: int, pokemon: list<array{name: string, usage: ?float, item: ?string, teraType: ?string, moves: list<array{name: string, share: float}>}>}
     */
    private static function heroMeta(): array
    {
        try {
            $stats = UsageStats::fromConfig()->cachedForFormat('gen9ou');
        } catch (\Throwable $exception) {
            error_log('Home hero: usage stats cache unreadable: ' . $exception->getMessage());
            $stats = null;
        }

        if ($stats === null || count($stats['pokemon'] ?? []) < 6) {
            return [
                'live' => false,
                'formatName' => 'OU',
                'battles' => 0,
                'pokemon' => array_map(
                    static fn (string $name): array => [
                        'name' => $name,
                        'usage' => null,
                        'item' => null,
                        'teraType' => null,
                        'moves' => [],
                    ],
                    self::SHOWCASE_TEAM
                ),
            ];
        }

        return [
            'live' => true,
            'formatName' => (string) ($stats['formatName'] ?? 'OU'),
            'battles' => (int) ($stats['battles'] ?? 0),
            'pokemon' => array_map(
                static fn (array $entry): array => [
                    'name' => (string) $entry['name'],
                    'usage' => (float) $entry['usage'],
                    'item' => $entry['items'][0]['name'] ?? null,
                    'teraType' => $entry['teraTypes'][0]['name'] ?? null,
                    // For the Meta Usage Stats row further down the page.
                    'moves' => array_map(
                        static fn (array $move): array => [
                            'name' => (string) $move['name'],
                            'share' => (float) $move['share'],
                        ],
                        array_slice($entry['moves'] ?? [], 0, 4)
                    ),
                ],
                array_slice($stats['pokemon'], 0, 6)
            ),
        ];
    }

    public function about(): void
    {
        $this->view('about/index', [
            'pageTitle' => 'About Brymon',
        ]);
    }

    public function pokedex(): void
    {
        $this->view('pokedex/index', [
            'pageTitle' => 'Pokédex',
        ]);
    }

    public function meta(): void
    {
        $this->view('meta/index', [
            'pageTitle' => 'Meta',
            'formats' => UsageStats::FORMATS,
        ]);
    }

    public function calc(): void
    {
        // Saved teams are private, so an expired session counts as a guest.
        $userId = Auth::activeId();

        $this->view('calc/index', [
            'pageTitle' => 'Damage Calculator',
            // null for guests, who get a sign-in prompt instead.
            'savedTeams' => $userId === null
                ? null
                : array_map(
                    [self::class, 'toCalcTeam'],
                    (new Team())->findAllWithSetsByUserId($userId)
                ),
            // The React calculator, compiled by Vite (see vite.config.mts).
            // Bundles @smogon/calc, so only this page loads the library.
            'viteEntries' => ['resources/ts/calc/main.tsx'],
        ]);
    }

    /**
     * A saved team in the shape the calculator reads (SavedTeam in
     * resources/ts/calc/SidePanel.tsx): the team
     * builder's set format, with stats keyed hp / attack / specialAttack...
     *
     * @param array{id: int, name: string, pokemon: list<array<string, mixed>>} $team
     */
    private static function toCalcTeam(array $team): array
    {
        $stats = [
            'hp' => 'hp',
            'attack' => 'attack',
            'defense' => 'defense',
            'specialAttack' => 'special_attack',
            'specialDefense' => 'special_defense',
            'speed' => 'speed',
        ];

        return [
            'id' => $team['id'],
            'name' => $team['name'],
            'pokemon' => array_map(
                static fn (array $pokemon): array => [
                    'slot' => (int) $pokemon['slot_number'],
                    'nickname' => $pokemon['nickname'] ?? '',
                    'name' => (string) $pokemon['pokemon_name'],
                    'ability' => $pokemon['ability'] ?? '',
                    'item' => $pokemon['item'] ?? '',
                    'nature' => $pokemon['nature'] ?? '',
                    'moves' => [
                        $pokemon['move_1'] ?? '',
                        $pokemon['move_2'] ?? '',
                        $pokemon['move_3'] ?? '',
                        $pokemon['move_4'] ?? '',
                    ],
                    'evs' => array_map(
                        static fn (string $column): int =>
                            (int) ($pokemon["{$column}_ev"] ?? 0),
                        $stats
                    ),
                    'ivs' => array_map(
                        static fn (string $column): int =>
                            (int) ($pokemon["{$column}_iv"] ?? 31),
                        $stats
                    ),
                ],
                $team['pokemon']
            ),
        ];
    }
}