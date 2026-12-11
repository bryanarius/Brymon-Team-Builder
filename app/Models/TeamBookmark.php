<?php

declare(strict_types=1);

namespace App\Models;

use App\Core\Database;
use PDO;

/**
 * Bookmarks on other trainers' public teams. The list itself comes from
 * Team::findPublicBookmarkedBy(), so it renders like the dashboard feed.
 */
final class TeamBookmark
{
    private PDO $database;

    public function __construct()
    {
        $this->database = Database::connection();
    }

    /**
     * Bookmark a team, if it's someone else's public team. The rule is in
     * the query itself, like the user_id scoping elsewhere, so no caller
     * can skip it.
     *
     * @return bool whether the team is now bookmarked (false: not allowed)
     */
    public function bookmark(int $userId, int $teamId): bool
    {
        $statement = $this->database->prepare(
            '
            INSERT INTO team_bookmarks (user_id, team_id)
            SELECT :user_id, teams.id
            FROM teams
            WHERE teams.id = :team_id
            AND teams.is_public = TRUE
            AND teams.user_id <> :user_id
            ON CONFLICT (user_id, team_id) DO NOTHING
            '
        );

        $statement->execute([
            'user_id' => $userId,
            'team_id' => $teamId,
        ]);

        return $this->isBookmarkedBy($userId, $teamId);
    }

    /**
     * Always allowed, even once the team is private, so you can tidy up.
     */
    public function unbookmark(int $userId, int $teamId): void
    {
        $statement = $this->database->prepare(
            '
            DELETE FROM team_bookmarks
            WHERE user_id = :user_id
            AND team_id = :team_id
            '
        );

        $statement->execute([
            'user_id' => $userId,
            'team_id' => $teamId,
        ]);
    }

    public function countForTeam(int $teamId): int
    {
        $statement = $this->database->prepare(
            '
            SELECT COUNT(*)
            FROM team_bookmarks
            WHERE team_id = :team_id
            '
        );

        $statement->execute([
            'team_id' => $teamId,
        ]);

        return (int) $statement->fetchColumn();
    }

    /**
     * Of $teamIds, the ones $userId has bookmarked: one query for a whole
     * page of team cards, however many there are.
     *
     * @param list<int> $teamIds
     *
     * @return list<int>
     */
    public function findBookmarkedTeamIds(int $userId, array $teamIds): array
    {
        if ($teamIds === []) {
            return [];
        }

        $statement = $this->database->prepare(
            '
            SELECT team_id
            FROM team_bookmarks
            WHERE user_id = :user_id
            AND team_id = ANY(:team_ids::int[])
            '
        );

        $statement->execute([
            'user_id' => $userId,
            // A PostgreSQL array literal of whole numbers, e.g. {3,8,21}.
            'team_ids' => '{' . implode(',', array_map('intval', $teamIds)) . '}',
        ]);

        return array_map('intval', $statement->fetchAll(PDO::FETCH_COLUMN));
    }

    public function isBookmarkedBy(int $userId, int $teamId): bool
    {
        $statement = $this->database->prepare(
            '
            SELECT 1
            FROM team_bookmarks
            WHERE user_id = :user_id
            AND team_id = :team_id
            LIMIT 1
            '
        );

        $statement->execute([
            'user_id' => $userId,
            'team_id' => $teamId,
        ]);

        return $statement->fetchColumn() !== false;
    }
}
