<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Database\Connection;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Throwable;

#[Signature('db:import-sqlite {--source= : Path of the SQLite database file to read from} {--target=mysql : Connection name to import into} {--force : Import even when target tables already contain rows}')]
#[Description('Copy all domain data from a local SQLite database into another connection (e.g. MySQL).')]
class ImportSqliteData extends Command
{
    /**
     * Runtime and system tables that must never be copied across.
     *
     * @var list<string>
     */
    private const SKIP_TABLES = [
        'migrations',
        'sqlite_sequence',
        'password_reset_tokens',
        'sessions',
        'cache',
        'cache_locks',
        'jobs',
        'job_batches',
        'failed_jobs',
    ];

    /**
     * Import order for tables that reference each other; unknown tables are
     * appended alphabetically so the command keeps working as schema grows.
     *
     * @var list<string>
     */
    private const TABLE_ORDER = [
        'users',
        'materials',
        'material_prices',
        'equipment',
        'equipment_rates',
        'labor',
        'labor_rates',
        'productions',
        'production_resources',
        'price_adjustment_requests',
        'price_adjustment_items',
    ];

    /**
     * Rows copied per batch.
     */
    private const CHUNK_SIZE = 500;

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $sourcePath = $this->option('source') ?: database_path('database.sqlite');
        $targetName = (string) $this->option('target');

        if (! is_file($sourcePath)) {
            $this->error("SQLite source file not found: {$sourcePath}");

            return self::FAILURE;
        }

        if (! Config::has("database.connections.{$targetName}")) {
            $this->error("Target connection [{$targetName}] is not defined in config/database.php.");

            return self::FAILURE;
        }

        $source = $this->sourceConnection($sourcePath);
        $target = DB::connection($targetName);

        $tables = $this->tablesToImport($source);

        if ($tables === []) {
            $this->error('No importable tables found in the source database.');

            return self::FAILURE;
        }

        if ($abort = $this->guardTargetIsUsable($target, $tables)) {
            $this->error($abort);

            return self::FAILURE;
        }

        $this->disableForeignKeyChecks($target);

        try {
            foreach ($tables as $table) {
                $this->info("Importing {$table} ...");
                $this->importTable($source, $target, $table);
            }
        } catch (Throwable $exception) {
            $this->error("Import failed: {$exception->getMessage()}");

            return self::FAILURE;
        } finally {
            $this->enableForeignKeyChecks($target);
        }

        $this->newLine();
        $this->info('Done. Verify row counts against the source before going live.');

        return self::SUCCESS;
    }

    /**
     * Register a throwaway SQLite connection for the source file so the
     * import never depends on the application's own connection config.
     */
    private function sourceConnection(string $sourcePath): Connection
    {
        Config::set('database.connections.sqlite_import', [
            'driver' => 'sqlite',
            'database' => $sourcePath,
            'prefix' => '',
            'foreign_key_constraints' => false,
            'busy_timeout' => null,
            'journal_mode' => null,
            'synchronous' => null,
            'transaction_mode' => 'DEFERRED',
        ]);

        DB::purge('sqlite_import');

        return DB::connection('sqlite_import');
    }

    /**
     * Source tables minus runtime tables, ordered by foreign-key dependency.
     *
     * @return list<string>
     */
    private function tablesToImport(Connection $source): array
    {
        $tables = array_values(array_diff(
            $source->getSchemaBuilder()->getTableListing(schemaQualified: false),
            self::SKIP_TABLES,
        ));

        usort($tables, function (string $left, string $right): int {
            $leftOrder = array_search($left, self::TABLE_ORDER, true);
            $rightOrder = array_search($right, self::TABLE_ORDER, true);

            return ($leftOrder === false ? PHP_INT_MAX : $leftOrder)
                <=> ($rightOrder === false ? PHP_INT_MAX : $rightOrder)
                ?: strcmp($left, $right);
        });

        return $tables;
    }

    /**
     * Refuse to touch a target that still holds rows (unless --force) or is
     * missing tables, which means migrations have not run there yet.
     *
     * @param  list<string>  $tables
     */
    private function guardTargetIsUsable(Connection $target, array $tables): ?string
    {
        $missing = array_filter(
            $tables,
            fn (string $table): bool => ! Schema::connection($target->getName())->hasTable($table),
        );

        if ($missing !== []) {
            return 'Target is missing table(s): '.implode(', ', $missing)
                .'. Run php artisan migrate on the target connection first.';
        }

        if ($this->option('force')) {
            return null;
        }

        $populated = array_values(array_filter(
            $tables,
            fn (string $table): bool => $target->table($table)->count() > 0,
        ));

        if ($populated !== []) {
            return 'Target already contains data in: '.implode(', ', $populated)
                .'. Re-run with --force to import anyway (primary keys must not collide).';
        }

        return null;
    }

    /**
     * Copy one table in id order, preserving primary keys so foreign-key
     * references between tables stay intact.
     */
    private function importTable(Connection $source, Connection $target, string $table): void
    {
        $imported = 0;

        $target->transaction(function () use ($source, $target, $table, &$imported): void {
            $source->table($table)
                ->orderBy('id')
                ->chunk(self::CHUNK_SIZE, function ($rows) use ($target, $table, &$imported): void {
                    $target->table($table)->insert($rows->map(fn ($row): array => (array) $row)->all());
                    $imported += $rows->count();
                });
        });

        $this->line("  {$imported} row(s)");
    }

    private function disableForeignKeyChecks(Connection $target): void
    {
        if (in_array($target->getDriverName(), ['mysql', 'mariadb'], true)) {
            $target->statement('SET FOREIGN_KEY_CHECKS=0');
        }
    }

    private function enableForeignKeyChecks(Connection $target): void
    {
        if (in_array($target->getDriverName(), ['mysql', 'mariadb'], true)) {
            $target->statement('SET FOREIGN_KEY_CHECKS=1');
        }
    }
}
