<?php

use App\Models\User;
use Database\Seeders\AdminSeeder;
use Illuminate\Support\Facades\Hash;

test('creates the administrator from configured values', function (): void {
    config([
        'admin.name' => 'Site Admin',
        'admin.email' => 'admin@example.com',
        'admin.password' => 'correct-horse-battery',
    ]);

    (new AdminSeeder)->run();

    $admin = User::where('email', 'admin@example.com')->firstOrFail();

    expect($admin->name)->toBe('Site Admin')
        ->and($admin->role)->toBe('admin')
        ->and(Hash::check('correct-horse-battery', $admin->password))->toBeTrue();
});

test('is idempotent and never resets an existing password', function (): void {
    config([
        'admin.name' => 'Site Admin',
        'admin.email' => 'admin@example.com',
        'admin.password' => 'first-password',
    ]);

    (new AdminSeeder)->run();

    config([
        'admin.name' => 'Renamed Admin',
        'admin.password' => 'second-password',
    ]);

    (new AdminSeeder)->run();

    $admin = User::where('email', 'admin@example.com')->firstOrFail();

    expect(User::where('email', 'admin@example.com')->count())->toBe(1)
        ->and($admin->name)->toBe('Renamed Admin')
        ->and($admin->role)->toBe('admin')
        ->and(Hash::check('first-password', $admin->password))->toBeTrue()
        ->and(Hash::check('second-password', $admin->password))->toBeFalse();
});

test('promotes an existing account without requiring a password', function (): void {
    $existing = User::factory()->create([
        'name' => 'Plain User',
        'role' => 'user',
    ]);

    config([
        'admin.name' => 'Promoted User',
        'admin.email' => $existing->email,
        'admin.password' => null,
    ]);

    (new AdminSeeder)->run();

    $promoted = $existing->fresh();

    expect($promoted->name)->toBe('Promoted User')
        ->and($promoted->role)->toBe('admin')
        ->and(Hash::check('password', $promoted->password))->toBeTrue();
});

test('fails loudly when the name or email configuration is missing', function (): void {
    config([
        'admin.name' => null,
        'admin.email' => null,
        'admin.password' => null,
    ]);

    expect(fn (): mixed => (new AdminSeeder)->run())
        ->toThrow(RuntimeException::class, 'ADMIN_NAME');
});

test('requires a password when the administrator account does not exist yet', function (): void {
    config([
        'admin.name' => 'Site Admin',
        'admin.email' => 'admin@example.com',
        'admin.password' => null,
    ]);

    expect(fn (): mixed => (new AdminSeeder)->run())
        ->toThrow(RuntimeException::class, 'ADMIN_PASSWORD');

    expect(User::where('email', 'admin@example.com')->exists())->toBeFalse();
});
