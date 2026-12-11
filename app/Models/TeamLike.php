<?php

declare(strict_types=1);

namespace App\Models;

use App\Core\Database;
use PDO;

final class TeamLike
{
    private PDO $database;

    public function __construct()
    {
        $this->database = Database::connection();
    }

    public function like(int $userId, int $teamId): void
    {
        $statement = $this->database->prepare(
            '
            INSERT INTO team_likes (user_id, team_id)
            VALUES (:user_id, :team_id)
            ON CONFLICT (user_id, team_id) DO NOTHING
            '
        );

        $statement->execute([
            'user_id' => $userId,
            'team_id' => $teamId,
        ]);
    }

    public function unlike(int $userId, int $teamId): void
    {
        $statement = $this->database->prepare(
            '
            DELETE FROM team_likes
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
            FROM team_likes
            WHERE team_id = :team_id
            '
        );

        $statement->execute([
            'team_id' => $teamId,
        ]);

        return (int) $statement->fetchColumn();
    }

    /**
     * Of $teamIds, the ones $userId has liked: one query for a whole page
     * of team cards, however many there are.
     *
     * @param list<int> $teamIds
     *
     * @return list<int>
     */
    public function findLikedTeamIds(int $userId, array $teamIds): array
    {
        if ($teamIds === []) {
            return [];
        }

        $statement = $this->database->prepare(
            '
            SELECT team_id
            FROM team_likes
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

    public function isLikedBy(int $userId, int $teamId): bool
    {
        $statement = $this->database->prepare(
            '
            SELECT 1
            FROM team_likes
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
