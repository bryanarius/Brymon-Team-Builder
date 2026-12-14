<?php

declare(strict_types=1);

use App\Core\Auth;
use PHPUnit\Framework\TestCase;

final class AuthActiveIdTest extends TestCase
{
    protected function setUp(): void
    {
        $_SESSION = [];
    }

    protected function tearDown(): void
    {
        $_SESSION = [];
    }

    public function testGuestHasNoActiveId(): void
    {
        $this->assertNull(Auth::activeId());
    }

    public function testActiveSessionReturnsTheUserIdAndRefreshesActivity(): void
    {
        $_SESSION = [
            'user_id' => 7,
            'login_time' => time() - 60,
            'last_activity' => time() - 60,
        ];

        $this->assertSame(7, Auth::activeId());
        $this->assertGreaterThanOrEqual(time() - 1, $_SESSION['last_activity']);
    }

    public function testIdleSessionCountsAsGuest(): void
    {
        $_SESSION = [
            'user_id' => 7,
            'login_time' => time() - 2 * 60 * 60,
            'last_activity' => time() - 2 * 60 * 60,
        ];

        $this->assertNull(Auth::activeId());
    }

    public function testSessionPastTheAbsoluteLimitCountsAsGuest(): void
    {
        $_SESSION = [
            'user_id' => 7,
            'login_time' => time() - 9 * 60 * 60,
            'last_activity' => time(),
        ];

        $this->assertNull(Auth::activeId());
    }

    /*
     * The limits themselves: 60 minutes idle and 8 hours since sign-in
     * both count as expired, a little under each doesn't. (A margin of a
     * minute keeps the "under" cases from flaking if the clock ticks
     * mid-test.)
     */

    public function testSixtyMinutesIdleIsExpired(): void
    {
        $_SESSION = [
            'user_id' => 7,
            'login_time' => time() - 60 * 60,
            'last_activity' => time() - 60 * 60,
        ];

        $this->assertNull(Auth::activeId());
    }

    public function testFiftyNineMinutesIdleIsStillSignedIn(): void
    {
        $_SESSION = [
            'user_id' => 7,
            'login_time' => time() - 59 * 60,
            'last_activity' => time() - 59 * 60,
        ];

        $this->assertSame(7, Auth::activeId());
    }

    public function testEightHoursAfterSignInIsExpiredEvenWhenActive(): void
    {
        $_SESSION = [
            'user_id' => 7,
            'login_time' => time() - 8 * 60 * 60,
            'last_activity' => time(),
        ];

        $this->assertNull(Auth::activeId());
    }

    public function testJustUnderEightHoursIsStillSignedIn(): void
    {
        $_SESSION = [
            'user_id' => 7,
            'login_time' => time() - (8 * 60 - 1) * 60,
            'last_activity' => time(),
        ];

        $this->assertSame(7, Auth::activeId());
    }

    public function testStayingActiveDoesNotExtendTheEightHourLimit(): void
    {
        $_SESSION = [
            'user_id' => 7,
            'login_time' => time() - (8 * 60 - 1) * 60,
            'last_activity' => time(),
        ];

        Auth::activeId();

        // Activity moved last_activity, but never login_time.
        $this->assertLessThanOrEqual(time() - (8 * 60 - 1) * 60, $_SESSION['login_time']);
    }

    public function testASessionFromBeforeTimeoutsExistedStartsItsClocksNow(): void
    {
        // Signed in before login_time/last_activity were tracked: kept
        // signed in, with both clocks starting now, not signed out.
        $_SESSION = ['user_id' => 7];

        $this->assertSame(7, Auth::activeId());
        $this->assertGreaterThanOrEqual(time() - 1, $_SESSION['login_time']);
        $this->assertGreaterThanOrEqual(time() - 1, $_SESSION['last_activity']);
    }
}
