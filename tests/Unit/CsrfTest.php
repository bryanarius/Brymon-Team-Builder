<?php

declare(strict_types=1);

use App\Core\Csrf;
use PHPUnit\Framework\TestCase;

/**
 * CSRF tokens (app/Core/Csrf.php): one random token per session, checked
 * on every state-changing POST, replaced at sign-in.
 */
final class CsrfTest extends TestCase
{
    protected function setUp(): void
    {
        $_SESSION = [];
    }

    protected function tearDown(): void
    {
        $_SESSION = [];
    }

    public function testATokenIs32RandomBytesInHex(): void
    {
        $this->assertMatchesRegularExpression('/^[0-9a-f]{64}$/', Csrf::token());
    }

    public function testTheTokenStaysTheSameForTheSession(): void
    {
        // Several forms on one page, or several tabs, share one token.
        $this->assertSame(Csrf::token(), Csrf::token());
    }

    public function testEachSessionGetsItsOwnToken(): void
    {
        $first = Csrf::token();

        $_SESSION = [];

        $this->assertNotSame($first, Csrf::token());
    }

    public function testTheSessionsTokenIsAccepted(): void
    {
        $this->assertTrue(Csrf::validate(Csrf::token()));
    }

    public function testAWrongTokenIsRejected(): void
    {
        $token = Csrf::token();

        $this->assertFalse(Csrf::validate(str_repeat('0', 64)));
        // Off by one character.
        $this->assertFalse(Csrf::validate(substr($token, 0, -1) . ($token[-1] === 'a' ? 'b' : 'a')));
        // Only part of it.
        $this->assertFalse(Csrf::validate(substr($token, 0, 32)));
    }

    public function testAMissingOrEmptyTokenIsRejected(): void
    {
        Csrf::token();

        $this->assertFalse(Csrf::validate(null));
        $this->assertFalse(Csrf::validate(''));
    }

    public function testNothingIsAcceptedBeforeTheSessionHasAToken(): void
    {
        // A forged POST from a browser that never loaded a form here.
        $this->assertFalse(Csrf::validate(''));
        $this->assertFalse(Csrf::validate(str_repeat('a', 64)));
    }

    public function testRegeneratingReplacesTheToken(): void
    {
        // Done at sign-in, so a token seen before signing in is useless after.
        $before = Csrf::token();

        Csrf::regenerate();

        $this->assertNotSame($before, Csrf::token());
        $this->assertFalse(Csrf::validate($before));
        $this->assertTrue(Csrf::validate(Csrf::token()));
    }

    public function testAnEmptySessionTokenNeverMatchesAnEmptySubmission(): void
    {
        // hash_equals('', '') is true, so this is the one case where an
        // empty token would get through without its own check.
        $_SESSION['csrf_token'] = '';

        $this->assertFalse(Csrf::validate(''));
    }

    public function testATamperedSessionValueIsNeverAccepted(): void
    {
        $_SESSION['csrf_token'] = ['not', 'a', 'string'];

        $this->assertFalse(Csrf::validate('not'));
        // token() replaces it with a real one.
        $this->assertMatchesRegularExpression('/^[0-9a-f]{64}$/', Csrf::token());
    }
}
