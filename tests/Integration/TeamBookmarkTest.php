<?php

declare(strict_types=1);

use App\Core\Database;
use App\Models\Team;
use App\Models\TeamBookmark;
use PHPUnit\Framework\TestCase;

final class TeamBookmarkTest extends TestCase
{
    private PDO $db;

    private TeamBookmark $bookmarks;

    private int $ownerId;
    private int $readerId;
    private int $publicTeamId;

    protected function setUp(): void
    {
        $this->db = Database::connection();

        $this->cleanDatabase();

        $this->bookmarks = new TeamBookmark();
        $this->ownerId = $this->createUser('owner');
        $this->readerId = $this->createUser('reader');
        $this->publicTeamId = $this->createTeam($this->ownerId, 'Rain Team', true);
    }

    protected function tearDown(): void
    {
        $this->cleanDatabase();
    }

    public function testBookmarkingSomeoneElsesPublicTeam(): void
    {
        $this->assertTrue($this->bookmarks->bookmark($this->readerId, $this->publicTeamId));
        $this->assertTrue($this->bookmarks->isBookmarkedBy($this->readerId, $this->publicTeamId));

        $team = (new Team())->findPublicBookmarkedBy($this->readerId, 10)[0];

        // Shaped like the dashboard feed, so it can use the same cards.
        $this->assertSame($this->publicTeamId, (int) $team['id']);
        $this->assertSame('Rain Team', $team['name']);
        $this->assertSame('owner', $team['username']);
        $this->assertArrayHasKey('pokemon', $team);
        $this->assertArrayHasKey('like_count', $team);
    }

    public function testBookmarkingTwiceKeepsOneBookmark(): void
    {
        $this->bookmarks->bookmark($this->readerId, $this->publicTeamId);
        $this->assertTrue($this->bookmarks->bookmark($this->readerId, $this->publicTeamId));

        $this->assertSame(1, $this->rowCount());
    }

    public function testPrivateTeamsCantBeBookmarked(): void
    {
        $privateTeamId = $this->createTeam($this->ownerId, 'Secret Team', false);

        $this->assertFalse($this->bookmarks->bookmark($this->readerId, $privateTeamId));
        $this->assertSame(0, $this->rowCount());
    }

    public function testYourOwnTeamsCantBeBookmarked(): void
    {
        // They're already in your Saved Teams.
        $this->assertFalse($this->bookmarks->bookmark($this->ownerId, $this->publicTeamId));
        $this->assertSame(0, $this->rowCount());
    }

    public function testMissingTeamsCantBeBookmarked(): void
    {
        $this->assertFalse($this->bookmarks->bookmark($this->readerId, 999999));
    }

    public function testUnbookmarkRemovesIt(): void
    {
        $this->bookmarks->bookmark($this->readerId, $this->publicTeamId);
        $this->bookmarks->unbookmark($this->readerId, $this->publicTeamId);

        $this->assertFalse($this->bookmarks->isBookmarkedBy($this->readerId, $this->publicTeamId));
        $this->assertSame([], (new Team())->findPublicBookmarkedBy($this->readerId, 10));
    }

    public function testATeamMadePrivateDropsOutAndComesBack(): void
    {
        $this->bookmarks->bookmark($this->readerId, $this->publicTeamId);

        $this->setPublic($this->publicTeamId, false);
        $this->assertSame([], (new Team())->findPublicBookmarkedBy($this->readerId, 10));

        // The bookmark is kept, and it can still be removed.
        $this->assertTrue($this->bookmarks->isBookmarkedBy($this->readerId, $this->publicTeamId));

        $this->setPublic($this->publicTeamId, true);
        $this->assertCount(1, (new Team())->findPublicBookmarkedBy($this->readerId, 10));
    }

    public function testNewestBookmarksComeFirstAndPageWithoutRepeats(): void
    {
        $names = [];

        foreach (['A', 'B', 'C', 'D', 'E'] as $letter) {
            $teamId = $this->createTeam($this->ownerId, "Team {$letter}", true);
            $this->bookmarks->bookmark($this->readerId, $teamId);
            $names[] = "Team {$letter}";
        }

        $teams = new Team();
        $pages = array_merge(
            array_column($teams->findPublicBookmarkedBy($this->readerId, 2, 0), 'name'),
            array_column($teams->findPublicBookmarkedBy($this->readerId, 2, 2), 'name'),
            array_column($teams->findPublicBookmarkedBy($this->readerId, 2, 4), 'name'),
        );

        $this->assertSame(array_reverse($names), $pages);
    }

    public function testEachTrainerOnlySeesTheirOwnBookmarks(): void
    {
        $otherReaderId = $this->createUser('other-reader');

        $this->bookmarks->bookmark($this->readerId, $this->publicTeamId);

        $this->assertSame([], (new Team())->findPublicBookmarkedBy($otherReaderId, 10));
        $this->assertFalse($this->bookmarks->isBookmarkedBy($otherReaderId, $this->publicTeamId));
    }

    public function testDeletingTheTeamRemovesItsBookmarks(): void
    {
        $this->bookmarks->bookmark($this->readerId, $this->publicTeamId);

        $this->db
            ->prepare('DELETE FROM teams WHERE id = :id')
            ->execute(['id' => $this->publicTeamId]);

        $this->assertSame(0, $this->rowCount());
    }

    private function rowCount(): int
    {
        return (int) $this->db
            ->query('SELECT COUNT(*) FROM team_bookmarks')
            ->fetchColumn();
    }

    private function setPublic(int $teamId, bool $isPublic): void
    {
        $this->db
            ->prepare('UPDATE teams SET is_public = :is_public WHERE id = :id')
            ->execute(['is_public' => (int) $isPublic, 'id' => $teamId]);
    }

    private function createUser(string $username): int
    {
        $statement = $this->db->prepare(
            '
            INSERT INTO users (username, email, password_hash)
            VALUES (:username, :email, :password_hash)
            RETURNING id
            '
        );

        $statement->execute([
            'username' => $username,
            'email' => $username . '@example.com',
            'password_hash' => password_hash('test-password', PASSWORD_DEFAULT),
        ]);

        return (int) $statement->fetchColumn();
    }

    private function createTeam(int $userId, string $name, bool $isPublic): int
    {
        $statement = $this->db->prepare(
            '
            INSERT INTO teams (user_id, name, notes, is_public)
            VALUES (:user_id, :name, NULL, :is_public)
            RETURNING id
            '
        );

        $statement->execute([
            'user_id' => $userId,
            'name' => $name,
            'is_public' => (int) $isPublic,
        ]);

        return (int) $statement->fetchColumn();
    }

    private function cleanDatabase(): void
    {
        $this->db->exec(
            'TRUNCATE TABLE
                team_bookmarks,
                recent_searches,
                follows,
                team_likes,
                team_pokemon,
                teams,
                users
             RESTART IDENTITY CASCADE'
        );
    }
}
