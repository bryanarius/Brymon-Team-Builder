<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Controller;
use App\Core\UsageStats;

final class UsageStatsController extends Controller
{
    public function show(string $format): void
    {
        header('Content-Type: application/json; charset=UTF-8');

        if (!UsageStats::isSupported($format)) {
            $this->sendJson([
                'message' => 'Unknown format.',
                'formats' => array_keys(UsageStats::FORMATS),
            ], 404);

            return;
        }

        $usageStats = UsageStats::fromConfig();

        try {
            $stats = $usageStats->forFormat($format);
        } catch (\RuntimeException) {
            $this->sendJson([
                'message' =>
                    'Usage stats are temporarily unavailable. Please try again later.',
            ], 503);

            return;
        }

        // ?top=6: just the most-used few, e.g. for the home page's hero.
        $top = filter_var($_GET['top'] ?? null, FILTER_VALIDATE_INT, [
            'options' => ['min_range' => 1, 'max_range' => 100],
        ]);

        if ($top !== false && $top !== null) {
            $stats = UsageStats::top($stats, $top);
        }

        // The stats change monthly; let browsers reuse a response for an hour.
        header('Cache-Control: public, max-age=3600');

        $this->sendJson($stats, 200);
    }
}
