<?php

declare(strict_types=1);

use App\Core\Router;
use PHPUnit\Framework\TestCase;

/**
 * The hand-rolled router (app/Core/Router.php): matching paths and
 * methods, {param} segments, and the 404 for everything else.
 */
final class RouterTest extends TestCase
{
    private Router $router;

    /** @var list<array{string, list<string>}> handler name => arguments, in call order */
    private array $calls = [];

    protected function setUp(): void
    {
        $_SERVER['SCRIPT_NAME'] = '/index.php';
        RouterTestController::$calls = [];

        $this->router = new Router();
    }

    protected function tearDown(): void
    {
        http_response_code(200);
    }

    private function handler(string $name): Closure
    {
        return function (string ...$arguments) use ($name): void {
            $this->calls[] = [$name, $arguments];
        };
    }

    /**
     * Dispatches and returns what was echoed (the 404 page, if nothing
     * matched).
     */
    private function dispatch(string $method, string $uri): string
    {
        ob_start();

        try {
            $this->router->dispatch($method, $uri);
        } finally {
            $output = (string) ob_get_clean();
        }

        return $output;
    }

    public function testMatchesAnExactPath(): void
    {
        $this->router->get('/dashboard', $this->handler('dashboard'));

        $this->dispatch('GET', '/dashboard');

        $this->assertSame([['dashboard', []]], $this->calls);
    }

    public function testPassesPathParametersInOrder(): void
    {
        $this->router->get('/u/{username}/teams/{id}', $this->handler('team'));

        $this->dispatch('GET', '/u/ash/teams/42');

        $this->assertSame([['team', ['ash', '42']]], $this->calls);
    }

    public function testDecodesPercentEncodedParameters(): void
    {
        $this->router->get('/u/{username}', $this->handler('profile'));

        $this->dispatch('GET', '/u/pok%C3%A9fan');

        $this->assertSame([['profile', ['pokéfan']]], $this->calls);
    }

    public function testAPlusInThePathIsAPlusNotASpace(): void
    {
        $this->router->get('/u/{username}', $this->handler('profile'));

        $this->dispatch('GET', '/u/ash+ketchum');
        $this->dispatch('GET', '/u/ash%20ketchum');

        $this->assertSame(
            [['profile', ['ash+ketchum']], ['profile', ['ash ketchum']]],
            $this->calls
        );
    }

    public function testAParameterIsOnePathSegment(): void
    {
        $this->router->get('/teams/{id}', $this->handler('show'));

        $output = $this->dispatch('GET', '/teams/54/edit');

        $this->assertSame([], $this->calls);
        $this->assertSame(404, http_response_code());
        $this->assertStringContainsString('404', $output);
    }

    public function testTheFirstMatchingRouteWins(): void
    {
        // As in routes/web.php: a fixed path registered before a {param}
        // one that would also match it.
        $this->router->get('/trainers/results', $this->handler('results'));
        $this->router->get('/trainers/{username}', $this->handler('profile'));

        $this->dispatch('GET', '/trainers/results');

        $this->assertSame([['results', []]], $this->calls);
    }

    public function testGetAndPostRoutesAreSeparate(): void
    {
        $this->router->get('/login', $this->handler('form'));
        $this->router->post('/login', $this->handler('submit'));

        $this->dispatch('POST', '/login');
        $this->dispatch('GET', '/login');

        $this->assertSame([['submit', []], ['form', []]], $this->calls);
    }

    public function testAMethodWithNoRouteIsNotFound(): void
    {
        // e.g. a GET to a POST-only action, like /logout.
        $this->router->post('/logout', $this->handler('logout'));

        $this->dispatch('GET', '/logout');

        $this->assertSame([], $this->calls);
        $this->assertSame(404, http_response_code());
    }

    public function testIgnoresTheQueryStringAndTrailingSlashes(): void
    {
        $this->router->get('/trainers', $this->handler('trainers'));
        $this->router->get('/', $this->handler('home'));

        $this->dispatch('GET', '/trainers/?q=ash&page=2');
        $this->dispatch('GET', '/');
        $this->dispatch('GET', '');

        $this->assertSame(
            [['trainers', []], ['home', []], ['home', []]],
            $this->calls
        );
    }

    public function testPathsMustMatchWhollyNotJustAPrefix(): void
    {
        $this->router->get('/teams', $this->handler('teams'));

        $this->dispatch('GET', '/teams-and-more');
        $this->dispatch('GET', '/old/teams');

        $this->assertSame([], $this->calls);
    }

    public function testAnUnmatchedRouteRendersTheNotFoundPage(): void
    {
        $output = $this->dispatch('GET', '/no-such-page');

        $this->assertSame(404, http_response_code());
        $this->assertStringContainsString('This page wandered off.', $output);
    }

    public function testControllerRoutesCallTheActionOnANewController(): void
    {
        $this->router->get('/teams/{id}', [RouterTestController::class, 'show']);

        $this->dispatch('GET', '/teams/7');

        $this->assertSame([['show', ['7']]], RouterTestController::$calls);
    }

    public function testAppInASubfolderStripsTheFolderFromThePath(): void
    {
        // Served from /brymon/index.php instead of the domain root.
        $_SERVER['SCRIPT_NAME'] = '/brymon/index.php';
        $this->router->get('/dashboard', $this->handler('dashboard'));

        $this->dispatch('GET', '/brymon/dashboard');

        $this->assertSame([['dashboard', []]], $this->calls);
    }
}

final class RouterTestController
{
    /** @var list<array{string, list<string>}> */
    public static array $calls = [];

    public function show(string $id): void
    {
        self::$calls[] = ['show', [$id]];
    }
}
