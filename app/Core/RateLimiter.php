<?php

declare(strict_types=1);

namespace App\Core;

use PDO;

/**
 * Counts attempts per key in a sliding time window, in PostgreSQL
 * (rate_limit_hits), so the limits hold across requests, sessions and
 * server restarts. A session-based limit would be useless here: an
 * attacker just doesn't send the cookie back.
 *
 * Keys are hashed with the action name, so the table never stores email or
 * IP addresses, and "login:a@b.com" and "reset:a@b.com" count separately.
 *
 * Checking and recording are separate (check, try, then hit): a login
 * only counts when it fails. Two requests at the same moment can both
 * pass the check, so a limit of 5 may let 6 through. That's fine for
 * slowing down guessing; it isn't a hard quota.
 */
final class RateLimiter
{
    // Delete expired rows on about 1 in this many hits.
    private const CLEANUP_ONE_IN = 50;

    private const KEEP_SECONDS = 86400;

    public function __construct(private readonly PDO $database)
    {
    }

    public static function fromConfig(): self
    {
        return new self(Database::connection());
    }

    /**
     * Seconds until another attempt is allowed, or 0 if it's allowed now.
     */
    public function secondsUntilAllowed(
        string $action,
        string $key,
        int $maxAttempts,
        int $windowSeconds
    ): int {
        // The limit lifts when the oldest of the last $maxAttempts hits ages
        // out of the window. Worked out entirely in the database, so the
        // database's and PHP's clocks never get compared.
        $statement = $this->database->prepare(
            '
            SELECT
                COUNT(*) AS hits,
                CEIL(EXTRACT(EPOCH FROM
                    MIN(created_at) + make_interval(secs => :window) - NOW()
                ))::bigint AS seconds_left
            FROM (
                SELECT created_at
                FROM rate_limit_hits
                WHERE key_hash = :key_hash
                AND created_at > NOW() - make_interval(secs => :window_again)
                ORDER BY created_at DESC
                LIMIT :max_attempts
            ) AS recent
            '
        );

        $statement->bindValue('key_hash', self::hash($action, $key));
        $statement->bindValue('window', $windowSeconds, PDO::PARAM_INT);
        $statement->bindValue('window_again', $windowSeconds, PDO::PARAM_INT);
        $statement->bindValue('max_attempts', $maxAttempts, PDO::PARAM_INT);
        $statement->execute();

        $row = $statement->fetch(PDO::FETCH_ASSOC);

        if ($row === false || (int) $row['hits'] < $maxAttempts) {
            return 0;
        }

        return max(1, (int) $row['seconds_left']);
    }

    public function hit(string $action, string $key): void
    {
        $statement = $this->database->prepare(
            'INSERT INTO rate_limit_hits (key_hash) VALUES (:key_hash)'
        );

        $statement->execute(['key_hash' => self::hash($action, $key)]);

        if (random_int(1, self::CLEANUP_ONE_IN) === 1) {
            $this->deleteExpired();
        }
    }

    /** Forget a key's hits, e.g. an account's failed logins once it signs in. */
    public function clear(string $action, string $key): void
    {
        $statement = $this->database->prepare(
            'DELETE FROM rate_limit_hits WHERE key_hash = :key_hash'
        );

        $statement->execute(['key_hash' => self::hash($action, $key)]);
    }

    public function deleteExpired(): void
    {
        $statement = $this->database->prepare(
            'DELETE FROM rate_limit_hits
             WHERE created_at < NOW() - make_interval(secs => :keep)'
        );

        $statement->bindValue('keep', self::KEEP_SECONDS, PDO::PARAM_INT);
        $statement->execute();
    }

    /** "in 12 minutes", "in 1 minute", for error messages. */
    public static function describeWait(int $seconds): string
    {
        $minutes = max(1, (int) ceil($seconds / 60));

        return $minutes === 1 ? 'in 1 minute' : "in {$minutes} minutes";
    }

    private static function hash(string $action, string $key): string
    {
        return hash('sha256', $action . "\0" . $key);
    }
}
