<?php

use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

beforeEach(function (): void {
    $this->sourcePath = tempnam(sys_get_temp_dir(), 'tender_src_');
    $this->targetPath = tempnam(sys_get_temp_dir(), 'tender_dst_');

    Config::set('database.connections.import_source_test', [
        'driver' => 'sqlite',
        'database' => $this->sourcePath,
        'prefix' => '',
        'foreign_key_constraints' => false,
    ]);

    Config::set('database.connections.import_target_test', [
        'driver' => 'sqlite',
        'database' => $this->targetPath,
        'prefix' => '',
        'foreign_key_constraints' => true,
    ]);

    createSourceData();
    createTargetSchema();
});

afterEach(function (): void {
    DB::purge('import_source_test');
    DB::purge('import_target_test');

    @unlink($this->sourcePath);
    @unlink($this->targetPath);
});

test('copies domain tables with ids intact and skips runtime tables', function (): void {
    $this->artisan('db:import-sqlite', [
        '--source' => $this->sourcePath,
        '--target' => 'import_target_test',
    ])->assertSuccessful();

    $target = DB::connection('import_target_test');

    expect($target->table('users')->orderBy('id')->pluck('id')->all())->toEqual([1, 7])
        ->and($target->table('users')->orderBy('id')->pluck('email')->all())
        ->toEqual(['ada@example.com', 'grace@example.com'])
        ->and($target->table('materials')->count())->toBe(1)
        ->and($target->table('sessions')->count())->toBe(0);
});

test('refuses a populated target unless force is given', function (): void {
    DB::connection('import_target_test')->table('users')->insert([
        'id' => 99,
        'name' => 'Existing',
        'email' => 'existing@example.com',
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $this->artisan('db:import-sqlite', [
        '--source' => $this->sourcePath,
        '--target' => 'import_target_test',
    ])->assertFailed();

    expect(DB::connection('import_target_test')->table('users')->count())->toBe(1)
        ->and(DB::connection('import_target_test')->table('materials')->count())->toBe(0);

    $this->artisan('db:import-sqlite', [
        '--source' => $this->sourcePath,
        '--target' => 'import_target_test',
        '--force' => true,
    ])->assertSuccessful();

    expect(DB::connection('import_target_test')->table('users')->count())->toBe(3)
        ->and(DB::connection('import_target_test')->table('materials')->count())->toBe(1);
});

test('fails when the source file does not exist', function (): void {
    $this->artisan('db:import-sqlite', [
        '--source' => sys_get_temp_dir().'/definitely_missing.sqlite',
        '--target' => 'import_target_test',
    ])->assertFailed();
});

test('fails when the target connection is not configured', function (): void {
    $this->artisan('db:import-sqlite', [
        '--source' => $this->sourcePath,
        '--target' => 'no_such_connection',
    ])->assertFailed();
});

/**
 * Build a throwaway SQLite source holding two related domain tables and one
 * runtime table that must not be copied.
 */
function createSourceData(): void
{
    Schema::connection('import_source_test')->create('users', function ($table): void {
        $table->id();
        $table->string('name');
        $table->string('email');
        $table->timestamps();
    });

    Schema::connection('import_source_test')->create('materials', function ($table): void {
        $table->id();
        $table->foreignId('user_id')->constrained('users');
        $table->string('name');
        $table->timestamps();
    });

    Schema::connection('import_source_test')->create('sessions', function ($table): void {
        $table->string('id')->primary();
        $table->unsignedBigInteger('user_id')->nullable();
    });

    DB::connection('import_source_test')->table('users')->insert([
        ['id' => 1, 'name' => 'Ada', 'email' => 'ada@example.com', 'created_at' => now(), 'updated_at' => now()],
        ['id' => 7, 'name' => 'Grace', 'email' => 'grace@example.com', 'created_at' => now(), 'updated_at' => now()],
    ]);

    DB::connection('import_source_test')->table('materials')->insert([
        ['id' => 3, 'user_id' => 7, 'name' => 'Cement', 'created_at' => now(), 'updated_at' => now()],
    ]);

    DB::connection('import_source_test')->table('sessions')->insert([
        'id' => 'session-key',
        'user_id' => 1,
    ]);
}

/**
 * Mirror the source schema on the (initially empty) target so the command's
 * table-existence guard passes.
 */
function createTargetSchema(): void
{
    Schema::connection('import_target_test')->create('users', function ($table): void {
        $table->id();
        $table->string('name');
        $table->string('email');
        $table->timestamps();
    });

    Schema::connection('import_target_test')->create('materials', function ($table): void {
        $table->id();
        $table->foreignId('user_id')->constrained('users');
        $table->string('name');
        $table->timestamps();
    });

    Schema::connection('import_target_test')->create('sessions', function ($table): void {
        $table->string('id')->primary();
        $table->unsignedBigInteger('user_id')->nullable();
    });
}
