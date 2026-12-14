FROM composer:2 AS composer

WORKDIR /app

COPY composer.json composer.lock* ./

RUN composer install \
    --no-dev \
    --no-interaction \
    --prefer-dist \
    --optimize-autoloader

# Compile the React + TypeScript islands into public/build.
# Node is only needed here; the final image stays PHP-only.
FROM node:22-alpine AS assets

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --no-audit --no-fund

COPY tsconfig.json vite.config.mts ./
COPY resources ./resources

RUN npm run build

# Keep this on the same PHP version as local development. Production on 8.3
# with 8.5 locally once let a query pass every test and fail only in
# production (PDO's SQL parsing changed in 8.4).
#
# Apache with PHP built in (mod_php), not `php -S`: the built-in server
# handles one request at a time. Config lives in docker/apache.conf.
FROM php:8.5-apache

# Install PostgreSQL PDO driver
RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq-dev \
    && docker-php-ext-install pdo_pgsql \
    && rm -rf /var/lib/apt/lists/*

# Our site replaces the image's default one on port 80. ports.conf is
# emptied because docker/apache.conf sets the port from $PORT.
RUN a2enmod rewrite headers \
    && a2dissite 000-default \
    && echo "" > /etc/apache2/ports.conf

COPY docker/apache.conf /etc/apache2/sites-enabled/brymon.conf
COPY docker/php.ini /usr/local/etc/php/conf.d/zz-brymon.ini

WORKDIR /app

COPY . .
COPY --from=composer /app/vendor ./vendor
COPY --from=assets /app/public/build ./public/build

# Render sets PORT; 10000 is its default.
ENV PORT=10000
EXPOSE 10000

# The image's default command already runs Apache in the foreground:
# apache2-foreground.
