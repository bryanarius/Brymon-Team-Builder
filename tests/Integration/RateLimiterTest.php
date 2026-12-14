<?php

declare(strict_types=1);

use App\Core\Database;
use App\Core\RateLimiter;
use PHPUnit\Framework\TestCase;

/**
 * RateLimiter against the real rate_limit_hits table. Old attempts are
 * inserted with backdated timestamps instead of waiting.
 */
final class RateLimiterTest extends TestCase
{
    private PDO $db;

    private RateLimiter $limiter;

    protected function setUp(): void
    {
        $this->db = Database::connection();
        $this->db->exec('TRUNCATE TABLE rate_limit_hits RESTART IDENTITY');

        $this->limiter = new RateLimiter($this->db);
    }

    protected function tearDown(): void
    {
        $this->db->exec('TRUNCATE TABLE rate_limit_hits RESTART IDENTITY');
    }

    private function hits(string $action, string $key, int $count): void
    {
        for ($i = 0; $i < $count; $i++) {
            $this->limiter->hit($action, $key);
        }
    }

    /** Makes every hit so far $seconds older. */
    private function age(int $seconds): void
    {
        $this->db->exec(
            "UPDATE rate_limit_hits SET created_at = created_at - INTERVAL '{$seconds} seconds'"
        );
    }

    public function testAllowedUntilTheLimitIsReached(): void
    {
        $this->hits('login-email', 'ash@example.com', 4);

        $this->assertSame(0, $this->limiter->secondsUntilAllowed('login-email', 'ash@example.com', 5, 900));

        $this->hits('login-email', 'ash@example.com', 1);

        $wait = $this->limiter->secondsUntilAllowed('login-email', 'ash@example.com', 5, 900);

        $this->assertGreaterThan(890, $wait);
        $this->assertLessThanOrEqual(900, $wait);
    }

    public function testTheLimitLiftsAsTheOldestAttemptAgesOut(): void
    {
        $this->hits('login-email', 'ash@example.com', 5);
        $this->age(600);

        // Ten minutes into a fifteen-minute window: five left.
        $wait = $this->limiter->secondsUntilAllowed('login-email', 'ash@example.com', 5, 900);

        $this->assertGreaterThan(290, $wait);
        $this->assertLessThanOrEqual(300, $wait);

        $this->age(301);

        $this->assertSame(0, $this->limiter->secondsUntilAllowed('login-email', 'ash@example.com', 5, 900));
    }

    public function testOnlyTheMostRecentAttemptsDecideTheWait(): void
    {
        // Five old attempts, then five fresh ones: the wait runs from the
        // oldest of the last five, not the oldest of all ten.
        $this->hits('login-email', 'ash@example.com', 5);
        $this->age(800);
        $this->hits('login-email', 'ash@example.com', 5);

        $wait = $this->limiter->secondsUntilAllowed('login-email', 'ash@example.com', 5, 900);

        $this->assertGreaterThan(890, $wait);
    }

    public function testKeysAndActionsAreCountedSeparately(): void
    {
        $this->hits('login-email', 'ash@example.com', 5);

        $this->assertSame(0, $this->limiter->secondsUntilAllowed('login-email', 'misty@example.com', 5, 900));
        $this->assertSame(0, $this->limiter->secondsUntilAllowed('reset-email', 'ash@example.com', 5, 900));
    }

    public function testClearForgetsAKeysAttempts(): void
    {
        $this->hits('login-email', 'ash@example.com', 5);
        $this->hits('login-email', 'misty@example.com', 5);

        $this->limiter->clear('login-email', 'ash@example.com');

        $this->assertSame(0, $this->limiter->secondsUntilAllowed('login-email', 'ash@example.com', 5, 900));
        $this->assertGreaterThan(0, $this->limiter->secondsUntilAllowed('login-email', 'misty@example.com', 5, 900));
    }

    public function testDeleteExpiredRemovesOnlyRowsOlderThanADay(): void
    {
        $this->hits('login-email', 'old@example.com', 2);
        $this->age(86400 + 60);
        $this->hits('login-email', 'new@example.com', 1);

        $this->limiter->deleteExpired();

        $this->assertSame(1, (int) $this->db->query('SELECT COUNT(*) FROM rate_limit_hits')->fetchColumn());
    }

    public function testEmailAndIpAddressesAreNeverStoredInPlainText(): void
    {
        $this->limiter->hit('login-email', 'ash@example.com');
        $this->limiter->hit('login-ip', '203.0.113.7');

        $stored = $this->db->query('SELECT key_hash FROM rate_limit_hits')->fetchAll(PDO::FETCH_COLUMN);

        foreach ($stored as $keyHash) {
            $this->assertMatchesRegularExpression('/^[0-9a-f]{64}$/', $keyHash);
        }
    }

    public function testDescribeWaitRoundsUpToWholeMinutes(): void
    {
        $this->assertSame('in 1 minute', RateLimiter::describeWait(5));
        $this->assertSame('in 1 minute', RateLimiter::describeWait(60));
        $this->assertSame('in 2 minutes', RateLimiter::describeWait(61));
        $this->assertSame('in 15 minutes', RateLimiter::describeWait(900));
    }
}
