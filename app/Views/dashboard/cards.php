<?php

declare(strict_types=1);

/**
 * More cards for one dashboard row, on their own (no layout), for
 * dashboard-rows.js to append. Rendered by DashboardController::more().
 *
 * @var array<int, array<string, mixed>> $teams
 */

$showOwner = true;

foreach ($teams ?? [] as $team) {
    require dirname(__DIR__) . '/teams/_card.php';
}
