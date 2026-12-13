<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\Controller;
use App\Models\Team;

/**
 * The dashboard: four sections, each a sideways-scrolling grid of team
 * cards two rows tall. Each starts with FEED_LIMIT teams; scrolling to its
 * end loads MORE_LIMIT more from more() (see dashboard-rows.js).
 */
final class DashboardController extends Controller
{
    // Two screens of the two-row grid on desktop (4 across).
    private const FEED_LIMIT = 16;

    private const MORE_LIMIT = 24;

    // Deep enough for anyone scrolling by hand, without unbounded OFFSETs.
    private const MAX_OFFSET = 1000;

    // The rows, in page order. Only these names are accepted from the URL.
    private const SECTIONS = ['following', 'bookmarked', 'popular', 'recent'];

    public function index(): void
    {
        Auth::requireLogin();

        $userId = (int) $_SESSION['user_id'];
        $teamModel = new Team();

        $rows = [];
        $hasMore = [];

        foreach (self::SECTIONS as $section) {
            // One extra team says whether there are more, without a COUNT.
            $teams = self::sectionTeams($teamModel, $section, $userId, self::FEED_LIMIT + 1, 0);

            $rows[$section] = array_slice($teams, 0, self::FEED_LIMIT);
            $hasMore[$section] = count($teams) > self::FEED_LIMIT;
        }

        $this->view('dashboard/index', [
            'pageTitle' => 'Dashboard',
            'username' => Auth::username() ?? 'Trainer',
            'followingTeams' => $rows['following'],
            'bookmarkedTeams' => $rows['bookmarked'],
            'popularTeams' => $rows['popular'],
            'recentTeams' => $rows['recent'],
            'hasMore' => $hasMore,
        ] + self::teamCardViewerState($userId, ...array_values($rows)));
    }

    /**
     * GET /dashboard/sections/{section}?offset=N: the next MORE_LIMIT cards
     * of one row, as <li> elements for dashboard-rows.js to append.
     * X-Has-More says whether to ask again.
     */
    public function more(string $section): void
    {
        Auth::requireLogin();

        header('Content-Type: text/html; charset=UTF-8');
        header('Cache-Control: no-store');

        if (!in_array($section, self::SECTIONS, true)) {
            http_response_code(404);

            return;
        }

        $offset = filter_var($_GET['offset'] ?? null, FILTER_VALIDATE_INT, [
            'options' => ['min_range' => 0, 'max_range' => self::MAX_OFFSET],
        ]);

        if ($offset === false) {
            http_response_code(400);

            return;
        }

        // Always the signed-in user: bookmarks are private.
        $userId = (int) $_SESSION['user_id'];

        $teams = self::sectionTeams(new Team(), $section, $userId, self::MORE_LIMIT + 1, $offset);
        $hasMore = count($teams) > self::MORE_LIMIT
            && $offset + self::MORE_LIMIT < self::MAX_OFFSET;
        $teams = array_slice($teams, 0, self::MORE_LIMIT);

        header('X-Has-More: ' . ($hasMore ? '1' : '0'));

        $this->view('dashboard/cards', [
            'teams' => $teams,
        ] + self::teamCardViewerState($userId, $teams));
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private static function sectionTeams(
        Team $teamModel,
        string $section,
        int $userId,
        int $limit,
        int $offset
    ): array {
        return match ($section) {
            'following' => $teamModel->findPublicFromFollowedBy($userId, $limit, $offset),
            'bookmarked' => $teamModel->findPublicBookmarkedBy($userId, $limit, $offset),
            'popular' => $teamModel->findPopularPublic($limit, $offset),
            'recent' => $teamModel->findRecentPublic($limit, $offset),
        };
    }
}
