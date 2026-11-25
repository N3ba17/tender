<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Administrator Account
    |--------------------------------------------------------------------------
    |
    | Values consumed by Database\Seeders\AdminSeeder to create or update the
    | administrator account. Set them in .env and run the seeder before
    | caching the configuration (php artisan optimize), since env-backed
    | config values are frozen once the configuration is cached.
    |
    */

    'name' => env('ADMIN_NAME'),

    'email' => env('ADMIN_EMAIL'),

    'password' => env('ADMIN_PASSWORD'),

];
