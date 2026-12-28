# syntax=docker/dockerfile:1

FROM dunglas/frankenphp:1-php8.5 AS base
RUN install-php-extensions pdo_pgsql intl zip gd exif
WORKDIR /app

# Tools for local work, CI and the project threads. See scripts/php.sh.
FROM base AS dev
RUN apt-get update && apt-get install -y --no-install-recommends git unzip && rm -rf /var/lib/apt/lists/*
RUN cp "$PHP_INI_DIR/php.ini-development" "$PHP_INI_DIR/php.ini" \
    && echo 'memory_limit = 1G' > "$PHP_INI_DIR/conf.d/zz-dev.ini"
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
ENTRYPOINT []
CMD ["php", "-v"]

FROM base AS vendor
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --no-progress
COPY . .
RUN composer dump-autoload --no-dev --classmap-authoritative --no-interaction

# Vercel builds this last stage.
FROM base AS production
RUN cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY php.ini "$PHP_INI_DIR/conf.d/zz-app.ini"
COPY Caddyfile /etc/frankenphp/Caddyfile
COPY --from=vendor --chown=www-data:www-data /app /app
# config:cache is left out on purpose: the variables do not exist during the build.
RUN php artisan package:discover --ansi \
    && php artisan event:cache \
    && php artisan view:cache \
    && php artisan route:cache \
    && setcap CAP_NET_BIND_SERVICE=+eip /usr/local/bin/frankenphp \
    && chown -R www-data:www-data /app/storage /app/bootstrap/cache /config/caddy /data/caddy
USER www-data
# One JSON line per entry: Vercel splits logs by line.
ENV LOG_CHANNEL=stderr LOG_STDERR_FORMATTER=Monolog\\Formatter\\JsonFormatter PORT=80
EXPOSE 80
CMD ["frankenphp", "run", "--config", "/etc/frankenphp/Caddyfile"]
