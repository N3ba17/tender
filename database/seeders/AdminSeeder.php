<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class AdminSeeder extends Seeder
{
    /**
     * Create or promote the administrator account from ADMIN_* env values.
     *
     * ADMIN_NAME and ADMIN_EMAIL are always required; ADMIN_PASSWORD is only
     * needed when the account does not exist yet. Existing accounts are
     * promoted (name and role synced) but their password is left untouched
     * so re-running the seeder never locks anyone out.
     *
     * Idempotent: re-running with the same email never creates a duplicate.
     */
    public function run(): void
    {
        $name = config('admin.name');
        $email = config('admin.email');
        $password = config('admin.password');

        if (! $name || ! $email) {
            throw new RuntimeException(
                'AdminSeeder requires ADMIN_NAME and ADMIN_EMAIL. '
                .'Set them in .env and run the seeder before "php artisan optimize".'
            );
        }

        $existing = User::query()->where('email', $email)->first();

        if ($existing !== null) {
            $existing->update([
                'name' => $name,
                'role' => 'admin',
            ]);

            return;
        }

        if (! $password) {
            throw new RuntimeException(
                'AdminSeeder requires ADMIN_PASSWORD to create a new administrator account.'
            );
        }

        User::create([
            'name' => $name,
            'email' => $email,
            'password' => Hash::make($password),
            'role' => 'admin',
        ]);
    }
}
