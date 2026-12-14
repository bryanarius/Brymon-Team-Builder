<?php

declare(strict_types=1);

namespace App\Core;

/**
 * The visitor's IP address, for rate limiting.
 *
 * In production requests pass through Cloudflare, then Render's proxy, so
 * REMOTE_ADDR is a proxy's address: the same for everyone. Cloudflare puts
 * the visitor's address in CF-Connecting-IP, replacing any value the
 * visitor sent, so it's used when present. Locally there's no proxy and
 * REMOTE_ADDR is the visitor.
 *
 * Known limit: a request sent straight to Render's own address, skipping
 * Cloudflare, can set CF-Connecting-IP to anything. That only gets around
 * the per-IP limits; the per-account limits don't depend on the IP.
 */
final class ClientIp
{
    public static function get(): string
    {
        $cloudflareIp = $_SERVER['HTTP_CF_CONNECTING_IP'] ?? null;

        if (is_string($cloudflareIp) && filter_var($cloudflareIp, FILTER_VALIDATE_IP) !== false) {
            return $cloudflareIp;
        }

        $remoteAddress = $_SERVER['REMOTE_ADDR'] ?? null;

        return is_string($remoteAddress) && $remoteAddress !== ''
            ? $remoteAddress
            : 'unknown';
    }
}
