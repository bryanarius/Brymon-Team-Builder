<?php

declare(strict_types=1);

namespace App\Models;

use App\Core\Database;
use PDO;
use Throwable;

final class Team
{
    private PDO $database;

    public function __construct()
    {
        $this->database = Database::connection();
    }

    public function findAllByUserId(int $userId): array
    {
        $statement = $this->database->prepare(
            '
            SELECT
                teams.id,
                teams.user_id,
                teams.name,
                teams.notes,
                teams.created_at,
                teams.updated_at,
                COUNT(team_pokemon.id)::int AS pokemon_count
            FROM teams
            LEFT JOIN team_pokemon
                ON team_pokemon.team_id = teams.id
            WHERE teams.user_id = :user_id
            GROUP BY teams.id
            ORDER BY teams.updated_at DESC
            '
        );

        $statement->execute([
            'user_id' => $userId,
        ]);

        $teams = $statement->fetchAll(PDO::FETCH_ASSOC);

        if ($teams === []) {
            return [];
        }

        $teamIds = array_map(
            static fn (array $team): int => (int) $team['id'],
            $teams
        );

        $pokemonByTeam = $this->findPokemonByTeamIds($teamIds);

        foreach ($teams as &$team) {
            $teamId = (int) $team['id'];

            $team['pokemon'] = $pokemonByTeam[$teamId] ?? [];
        }

        unset($team);

        return $teams;
    }

    /**
     * Every team the user owns, most recently updated first, with each
     * Pokémon's full set. Used by the damage calculator to load saved
     * Pokémon. Teams without Pokémon are left out.
     *
     * @return list<array{id: int, name: string, pokemon: list<array<string, mixed>>}>
     */
    public function findAllWithSetsByUserId(int $userId): array
    {
        $statement = $this->database->prepare(
            '
            SELECT
                teams.id AS team_id,
                teams.name AS team_name,
                team_pokemon.pokemon_name,
                team_pokemon.slot_number,
                team_pokemon.nickname,
                team_pokemon.ability,
                team_pokemon.item,
                team_pokemon.nature,
                team_pokemon.move_1,
                team_pokemon.move_2,
                team_pokemon.move_3,
                team_pokemon.move_4,
                team_pokemon.hp_ev,
                team_pokemon.attack_ev,
                team_pokemon.defense_ev,
                team_pokemon.special_attack_ev,
                team_pokemon.special_defense_ev,
                team_pokemon.speed_ev,
                team_pokemon.hp_iv,
                team_pokemon.attack_iv,
                team_pokemon.defense_iv,
                team_pokemon.special_attack_iv,
                team_pokemon.special_defense_iv,
                team_pokemon.speed_iv
            FROM teams
            INNER JOIN team_pokemon
                ON team_pokemon.team_id = teams.id
            WHERE teams.user_id = :user_id
            ORDER BY teams.updated_at DESC, teams.id, team_pokemon.slot_number
            '
        );

        $statement->execute([
            'user_id' => $userId,
        ]);

        $teams = [];

        foreach ($statement->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $teamId = (int) $row['team_id'];

            $teams[$teamId] ??= [
                'id' => $teamId,
                'name' => (string) $row['team_name'],
                'pokemon' => [],
            ];

            $teams[$teamId]['pokemon'][] = $row;
        }

        return array_values($teams);
    }

    public function findPublicByUserId(int $userId): array
    {
        $statement = $this->database->prepare(
            '
            SELECT
                teams.id,
                teams.user_id,
                teams.name,
                teams.notes,
                teams.created_at,
                teams.updated_at,
                COUNT(DISTINCT team_pokemon.id)::int AS pokemon_count,
                COUNT(DISTINCT team_likes.id)::int AS like_count,
                (
                    SELECT COUNT(*)
                    FROM team_bookmarks AS counted_bookmarks
                    WHERE counted_bookmarks.team_id = teams.id
                )::int AS bookmark_count
            FROM teams
            LEFT JOIN team_pokemon
                ON team_pokemon.team_id = teams.id
            LEFT JOIN team_likes
                ON team_likes.team_id = teams.id
            WHERE teams.user_id = :user_id
            AND teams.is_public = TRUE
            GROUP BY teams.id
            ORDER BY teams.updated_at DESC
            '
        );

        $statement->execute([
            'user_id' => $userId,
        ]);

        return $this->attachPokemon(
            $statement->fetchAll(PDO::FETCH_ASSOC)
        );
    }

    /**
     * Public teams, most liked first. $offset skips that many, for loading
     * more on the dashboard.
     *
     * @return array<int, array<string, mixed>>
     */
    public function findPopularPublic(int $limit, int $offset = 0): array
    {
        $statement = $this->database->prepare(
            '
            SELECT
                teams.id,
                teams.user_id,
                teams.name,
                teams.notes,
                teams.created_at,
                teams.updated_at,
                users.username,
                users.display_name,
                users.avatar_pokemon_id,
                COUNT(DISTINCT team_pokemon.id)::int AS pokemon_count,
                COUNT(DISTINCT team_likes.id)::int AS like_count,
                (
                    SELECT COUNT(*)
                    FROM team_bookmarks AS counted_bookmarks
                    WHERE counted_bookmarks.team_id = teams.id
                )::int AS bookmark_count
            FROM teams
            JOIN users
                ON users.id = teams.user_id
            LEFT JOIN team_pokemon
                ON team_pokemon.team_id = teams.id
            LEFT JOIN team_likes
                ON team_likes.team_id = teams.id
            WHERE teams.is_public = TRUE
            GROUP BY teams.id, users.username, users.display_name,
                users.avatar_pokemon_id
            -- id breaks ties, so pages never repeat or skip a team.
            ORDER BY like_count DESC, teams.updated_at DESC, teams.id DESC
            LIMIT :limit OFFSET :offset
            '
        );

        $statement->bindValue('limit', max(0, $limit), PDO::PARAM_INT);
        $statement->bindValue('offset', max(0, $offset), PDO::PARAM_INT);
        $statement->execute();

        return $this->attachPokemon(
            $statement->fetchAll(PDO::FETCH_ASSOC)
        );
    }

    /**
     * Public teams, newest first. $offset skips that many.
     *
     * @return array<int, array<string, mixed>>
     */
    public function findRecentPublic(int $limit, int $offset = 0): array
    {
        $statement = $this->database->prepare(
            '
            SELECT
                teams.id,
                teams.user_id,
                teams.name,
                teams.notes,
                teams.created_at,
                teams.updated_at,
                users.username,
                users.display_name,
                users.avatar_pokemon_id,
                COUNT(DISTINCT team_pokemon.id)::int AS pokemon_count,
                COUNT(DISTINCT team_likes.id)::int AS like_count,
                (
                    SELECT COUNT(*)
                    FROM team_bookmarks AS counted_bookmarks
                    WHERE counted_bookmarks.team_id = teams.id
                )::int AS bookmark_count
            FROM teams
            JOIN users
                ON users.id = teams.user_id
            LEFT JOIN team_pokemon
                ON team_pokemon.team_id = teams.id
            LEFT JOIN team_likes
                ON team_likes.team_id = teams.id
            WHERE teams.is_public = TRUE
            GROUP BY teams.id, users.username, users.display_name,
                users.avatar_pokemon_id
            ORDER BY teams.created_at DESC, teams.id DESC
            LIMIT :limit OFFSET :offset
            '
        );

        $statement->bindValue('limit', max(0, $limit), PDO::PARAM_INT);
        $statement->bindValue('offset', max(0, $offset), PDO::PARAM_INT);
        $statement->execute();

        return $this->attachPokemon(
            $statement->fetchAll(PDO::FETCH_ASSOC)
        );
    }

    /**
     * Public teams by trainers $userId follows, newest first. $offset skips
     * that many.
     *
     * @return array<int, array<string, mixed>>
     */
    public function findPublicFromFollowedBy(int $userId, int $limit, int $offset = 0): array
    {
        $statement = $this->database->prepare(
            '
            SELECT
                teams.id,
                teams.user_id,
                teams.name,
                teams.notes,
                teams.created_at,
                teams.updated_at,
                users.username,
                users.display_name,
                users.avatar_pokemon_id,
                COUNT(DISTINCT team_pokemon.id)::int AS pokemon_count,
                COUNT(DISTINCT team_likes.id)::int AS like_count,
                (
                    SELECT COUNT(*)
                    FROM team_bookmarks AS counted_bookmarks
                    WHERE counted_bookmarks.team_id = teams.id
                )::int AS bookmark_count
            FROM teams
            JOIN users
                ON users.id = teams.user_id
            LEFT JOIN team_pokemon
                ON team_pokemon.team_id = teams.id
            LEFT JOIN team_likes
                ON team_likes.team_id = teams.id
            WHERE teams.is_public = TRUE
            AND teams.user_id IN (
                SELECT followed_id
                FROM follows
                WHERE follower_id = :user_id
            )
            GROUP BY teams.id, users.username, users.display_name,
                users.avatar_pokemon_id
            ORDER BY teams.created_at DESC, teams.id DESC
            LIMIT :limit OFFSET :offset
            '
        );

        $statement->bindValue('user_id', $userId, PDO::PARAM_INT);
        $statement->bindValue('limit', max(0, $limit), PDO::PARAM_INT);
        $statement->bindValue('offset', max(0, $offset), PDO::PARAM_INT);
        $statement->execute();

        return $this->attachPokemon(
            $statement->fetchAll(PDO::FETCH_ASSOC)
        );
    }

    /**
     * Teams $userId bookmarked, newest bookmark first, shaped like the
     * dashboard feed. Only teams that are still public: one made private
     * drops out, and comes back if it's made public again.
     *
     * @return array<int, array<string, mixed>>
     */
    public function findPublicBookmarkedBy(int $userId, int $limit, int $offset = 0): array
    {
        $statement = $this->database->prepare(
            '
            SELECT
                teams.id,
                teams.user_id,
                teams.name,
                teams.notes,
                teams.created_at,
                teams.updated_at,
                users.username,
                users.display_name,
                users.avatar_pokemon_id,
                team_bookmarks.created_at AS bookmarked_at,
                COUNT(DISTINCT team_pokemon.id)::int AS pokemon_count,
                COUNT(DISTINCT team_likes.id)::int AS like_count,
                (
                    SELECT COUNT(*)
                    FROM team_bookmarks AS counted_bookmarks
                    WHERE counted_bookmarks.team_id = teams.id
                )::int AS bookmark_count
            FROM team_bookmarks
            JOIN teams
                ON teams.id = team_bookmarks.team_id
            JOIN users
                ON users.id = teams.user_id
            LEFT JOIN team_pokemon
                ON team_pokemon.team_id = teams.id
            LEFT JOIN team_likes
                ON team_likes.team_id = teams.id
            WHERE team_bookmarks.user_id = :user_id
            AND teams.is_public = TRUE
            GROUP BY teams.id, users.username, users.display_name,
                users.avatar_pokemon_id, team_bookmarks.id
            -- id breaks ties, so pages never repeat or skip a team.
            ORDER BY team_bookmarks.created_at DESC, team_bookmarks.id DESC
            LIMIT :limit OFFSET :offset
            '
        );

        $statement->bindValue('user_id', $userId, PDO::PARAM_INT);
        $statement->bindValue('limit', max(0, $limit), PDO::PARAM_INT);
        $statement->bindValue('offset', max(0, $offset), PDO::PARAM_INT);
        $statement->execute();

        return $this->attachPokemon(
            $statement->fetchAll(PDO::FETCH_ASSOC)
        );
    }

    /**
     * @param array<int, array<string, mixed>> $teams
     * @return array<int, array<string, mixed>>
     */
    private function attachPokemon(array $teams): array
    {
        if ($teams === []) {
            return [];
        }

        $teamIds = array_map(
            static fn (array $team): int => (int) $team['id'],
            $teams
        );

        $pokemonByTeam = $this->findPokemonByTeamIds($teamIds);

        foreach ($teams as &$team) {
            $team['pokemon'] = $pokemonByTeam[(int) $team['id']] ?? [];
        }

        unset($team);

        return $teams;
    }

    public function createWithPokemon(
        int $userId,
        string $name,
        ?string $notes,
        array $pokemon
    ): int {
        $this->database->beginTransaction();

        try {
            $teamId = $this->insertTeam(
                $userId,
                $name,
                $notes
            );

            foreach ($pokemon as $teamPokemon) {
                $this->insertTeamPokemon(
                    $teamId,
                    $teamPokemon
                );
            }

            $this->database->commit();

            return $teamId;
        } catch (Throwable $exception) {
            if ($this->database->inTransaction()) {
                $this->database->rollBack();
            }

            throw $exception;
        }
    }

    private function insertTeam(
        int $userId,
        string $name,
        ?string $notes
    ): int {
        $statement = $this->database->prepare(
            '
            INSERT INTO teams (
                user_id,
                name,
                notes
            )
            VALUES (
                :user_id,
                :name,
                :notes
            )
            RETURNING id
            '
        );

        $statement->execute([
            'user_id' => $userId,
            'name' => $name,
            'notes' => $notes,
        ]);

        return (int) $statement->fetchColumn();
    }

    private function insertTeamPokemon(
        int $teamId,
        array $pokemon
    ): void {
        $statement = $this->database->prepare(
            '
            INSERT INTO team_pokemon (
                team_id,
                pokemon_api_id,
                pokemon_name,
                slot_number,
                nickname,
                ability,
                item,
                nature,
                move_1,
                move_2,
                move_3,
                move_4,
                hp_ev,
                attack_ev,
                defense_ev,
                special_attack_ev,
                special_defense_ev,
                speed_ev,
                hp_iv,
                attack_iv,
                defense_iv,
                special_attack_iv,
                special_defense_iv,
                speed_iv
            )
            VALUES (
                :team_id,
                :pokemon_api_id,
                :pokemon_name,
                :slot_number,
                :nickname,
                :ability,
                :item,
                :nature,
                :move_1,
                :move_2,
                :move_3,
                :move_4,
                :hp_ev,
                :attack_ev,
                :defense_ev,
                :special_attack_ev,
                :special_defense_ev,
                :speed_ev,
                :hp_iv,
                :attack_iv,
                :defense_iv,
                :special_attack_iv,
                :special_defense_iv,
                :speed_iv
            )
            '
        );

        $statement->execute([
            'team_id' => $teamId,
            'pokemon_api_id' =>
                (int) $pokemon['pokemon_api_id'],
            'pokemon_name' =>
            $this->nullableString(
                $pokemon['pokemon_name'] ?? null
            ),
            'slot_number' =>
                (int) $pokemon['slot_number'],

            'nickname' =>
                $this->nullableString(
                    $pokemon['nickname'] ?? null
                ),
            'ability' =>
                $this->nullableString(
                    $pokemon['ability'] ?? null
                ),
            'item' =>
                $this->nullableString(
                    $pokemon['item'] ?? null
                ),
            'nature' =>
                $this->nullableString(
                    $pokemon['nature'] ?? null
                ),
            'move_1' =>
                $this->nullableString(
                    $pokemon['move_1'] ?? null
                ),
            'move_2' =>
                $this->nullableString(
                    $pokemon['move_2'] ?? null
                ),
            'move_3' =>
                $this->nullableString(
                    $pokemon['move_3'] ?? null
                ),
            'move_4' =>
                $this->nullableString(
                    $pokemon['move_4'] ?? null
                ),

            'hp_ev' =>
                (int) ($pokemon['hp_ev'] ?? 0),
            'attack_ev' =>
                (int) ($pokemon['attack_ev'] ?? 0),
            'defense_ev' =>
                (int) ($pokemon['defense_ev'] ?? 0),
            'special_attack_ev' =>
                (int) ($pokemon['special_attack_ev'] ?? 0),
            'special_defense_ev' =>
                (int) ($pokemon['special_defense_ev'] ?? 0),
            'speed_ev' =>
                (int) ($pokemon['speed_ev'] ?? 0),

            'hp_iv' =>
                (int) ($pokemon['hp_iv'] ?? 31),
            'attack_iv' =>
                (int) ($pokemon['attack_iv'] ?? 31),
            'defense_iv' =>
                (int) ($pokemon['defense_iv'] ?? 31),
            'special_attack_iv' =>
                (int) ($pokemon['special_attack_iv'] ?? 31),
            'special_defense_iv' =>
                (int) ($pokemon['special_defense_iv'] ?? 31),
            'speed_iv' =>
                (int) ($pokemon['speed_iv'] ?? 31),
        ]);
    }

    private function nullableString(mixed $value): ?string
    {
        if (!is_string($value)) {
            return null;
        }

        $value = trim($value);

        return $value === '' ? null : $value;
    }

    private function findPokemonByTeamIds(array $teamIds): array
    {
        if ($teamIds === []) {
            return [];
        }

        $placeholders = implode(
            ', ',
            array_fill(0, count($teamIds), '?')
        );

        $statement = $this->database->prepare(
            "
            SELECT
                id,
                team_id,
                pokemon_api_id,
                pokemon_name,
                slot_number,
                nickname
            FROM team_pokemon
            WHERE team_id IN ($placeholders)
            ORDER BY team_id, slot_number
            "
        );

        $statement->execute($teamIds);

        $rows = $statement->fetchAll(PDO::FETCH_ASSOC);

        $pokemonByTeam = [];

        foreach ($rows as $pokemon) {
            $teamId = (int) $pokemon['team_id'];

            $pokemonByTeam[$teamId][] = $pokemon;
        }

        return $pokemonByTeam;
    }

        public function findByIdAndUserId(
        int $teamId,
        int $userId
    ): ?array {
        $statement = $this->database->prepare(
            '
            SELECT
                id,
                user_id,
                name,
                notes,
                is_public,
                created_at,
                updated_at
            FROM teams
            WHERE id = :team_id
            AND user_id = :user_id
            LIMIT 1
            '
        );

        $statement->execute([
            'team_id' => $teamId,
            'user_id' => $userId,
        ]);

        $team = $statement->fetch(PDO::FETCH_ASSOC);

        if ($team === false) {
            return null;
        }

        $team['pokemon'] = $this->fetchTeamPokemonDetail($teamId);

        return $team;
    }

    public function findPublicById(int $teamId): ?array
    {
        $statement = $this->database->prepare(
            '
            SELECT
                teams.id,
                teams.user_id,
                teams.name,
                teams.notes,
                teams.is_public,
                teams.created_at,
                teams.updated_at,
                users.username,
                users.display_name,
                users.avatar_pokemon_id
            FROM teams
            JOIN users
                ON users.id = teams.user_id
            WHERE teams.id = :team_id
            AND teams.is_public = TRUE
            LIMIT 1
            '
        );

        $statement->execute([
            'team_id' => $teamId,
        ]);

        $team = $statement->fetch(PDO::FETCH_ASSOC);

        if ($team === false) {
            return null;
        }

        $team['pokemon'] = $this->fetchTeamPokemonDetail($teamId);

        return $team;
    }

    public function setVisibility(
        int $teamId,
        int $userId,
        bool $isPublic
    ): bool {
        $statement = $this->database->prepare(
            '
            UPDATE teams
            SET is_public = :is_public
            WHERE id = :team_id
            AND user_id = :user_id
            '
        );

        $statement->execute([
            'team_id' => $teamId,
            'user_id' => $userId,
            // PDO binds a PHP `false` as an empty string by default, which
            // Postgres' boolean type rejects; casting to int (0/1) is the
            // standard workaround.
            'is_public' => (int) $isPublic,
        ]);

        return $statement->rowCount() === 1;
    }

    public function isVisibleTo(int $teamId, int $userId): bool
    {
        $statement = $this->database->prepare(
            '
            SELECT 1
            FROM teams
            WHERE id = :team_id
            AND (is_public = TRUE OR user_id = :user_id)
            LIMIT 1
            '
        );

        $statement->execute([
            'team_id' => $teamId,
            'user_id' => $userId,
        ]);

        return $statement->fetchColumn() !== false;
    }

    private function fetchTeamPokemonDetail(int $teamId): array
    {
        $statement = $this->database->prepare(
            '
            SELECT
                id,
                team_id,
                pokemon_api_id,
                pokemon_name,
                slot_number,
                nickname,
                ability,
                item,
                nature,
                move_1,
                move_2,
                move_3,
                move_4,
                hp_ev,
                attack_ev,
                defense_ev,
                special_attack_ev,
                special_defense_ev,
                speed_ev,
                hp_iv,
                attack_iv,
                defense_iv,
                special_attack_iv,
                special_defense_iv,
                speed_iv
            FROM team_pokemon
            WHERE team_id = :team_id
            ORDER BY slot_number
            '
        );

        $statement->execute([
            'team_id' => $teamId,
        ]);

        return $statement->fetchAll(PDO::FETCH_ASSOC);
    }

    public function updateWithPokemon(
    int $teamId,
    int $userId,
    string $name,
    ?string $notes,
    array $pokemon
    ): bool {
        $this->database->beginTransaction();

        try {
            $statement = $this->database->prepare(
                '
                UPDATE teams
                SET
                    name = :name,
                    notes = :notes,
                    updated_at = NOW()
                WHERE id = :team_id
                AND user_id = :user_id
                '
            );

            $statement->execute([
                'team_id' => $teamId,
                'user_id' => $userId,
                'name' => $name,
                'notes' => $notes,
            ]);

            if ($statement->rowCount() === 0) {
                $this->database->rollBack();

                return false;
            }

            $deleteStatement = $this->database->prepare(
                '
                DELETE FROM team_pokemon
                WHERE team_id = :team_id
                '
            );

            $deleteStatement->execute([
                'team_id' => $teamId,
            ]);

            foreach ($pokemon as $teamPokemon) {
                $this->insertTeamPokemon(
                    $teamId,
                    $teamPokemon
                );
            }

            $this->database->commit();

            return true;
        } catch (\Throwable $exception) {
            if ($this->database->inTransaction()) {
                $this->database->rollBack();
            }

            throw $exception;
        }
    }

    public function deleteByIdAndUserId(
    int $teamId,
    int $userId
    ): bool {
        $statement = $this->database->prepare(
            '
            DELETE FROM teams
            WHERE id = :team_id
            AND user_id = :user_id
            '
        );

        $statement->execute([
            'team_id' => $teamId,
            'user_id' => $userId,
        ]);

        return $statement->rowCount() === 1;
    }
}