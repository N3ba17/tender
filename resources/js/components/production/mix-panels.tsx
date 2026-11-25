import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    Calculator,
    CheckCircle2,
    Printer,
    Stamp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
    ROLE_LABELS,
    computeBatchCount,
    computeBatchQuantities,
    computeMixAnalysis,
} from '@/components/production/production-core';
import type {
    MixSpec,
    Production,
} from '@/components/production/production-core';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { currency } from '@/lib/format';
import { approve as productionApprove } from '@/routes/productions';

/**
 * Proportions report, batch scaling calculator and spec compliance
 * warnings for a mix design. All numbers come from computeMixAnalysis(),
 * which mirrors App\Support\MixDesign.
 */
export function MixReport({ production }: { production: Production }) {
    const [volume, setVolume] = useState(
        production.batch_volume !== null
            ? String(production.batch_volume)
            : String(production.quantity || 1),
    );

    const spec: MixSpec = useMemo(
        () => ({
            grade: production.grade,
            target_strength_mpa: production.target_strength_mpa,
            wc_ratio: production.wc_ratio,
            max_wc_ratio: production.max_wc_ratio,
            density_kg_m3: production.density_kg_m3,
            batch_volume: production.batch_volume,
            quantity: production.quantity,
            uom: production.uom,
        }),
        [production],
    );

    const analysis = useMemo(
        () => computeMixAnalysis(production.lines, spec),
        [production.lines, spec],
    );

    const volumeValue = parseFloat(volume) || 0;
    const batchCount = computeBatchCount(spec, volumeValue);
    const batchLines = computeBatchQuantities(
        analysis.constituents,
        volumeValue,
    );

    const byRole = useMemo(() => {
        const groups = new Map<
            string,
            { label: string; lines: typeof analysis.constituents }
        >();

        analysis.constituents.forEach((line) => {
            const role = line.role ?? 'other';
            const existing = groups.get(role) ?? {
                label: ROLE_LABELS[line.role ?? 'other'] ?? ROLE_LABELS.other,
                lines: [],
            };
            existing.lines.push(line);
            groups.set(role, existing);
        });

        return Array.from(groups.entries());
    }, [analysis]);

    const approve = () => {
        if (window.confirm(`Designate mix design "${production.code}"?`)) {
            router.post(productionApprove.url(production.id));
        }
    };

    return (
        <div className="grid gap-6 lg:grid-cols-3">
            {/* Proportions report */}
            <div className="flex flex-col gap-4 lg:col-span-2">
                <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                    <CardHeader className="flex flex-row items-start justify-between gap-2">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                                Mix Proportions
                                {production.grade && (
                                    <Badge variant="outline">
                                        {production.grade}
                                    </Badge>
                                )}
                            </CardTitle>
                            <CardDescription>
                                Absolute quantity per {production.uom} with the
                                derived proportion of the total entered
                                quantity.
                            </CardDescription>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            type="button"
                            onClick={() => window.print()}
                        >
                            <Printer className="size-4" />
                            Print
                        </Button>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {analysis.constituents.length === 0 ? (
                            <p className="py-8 text-center text-sm text-muted-foreground">
                                No material constituents yet. Add materials and
                                tag each with a role to see proportions.
                            </p>
                        ) : (
                            <>
                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse text-sm">
                                        <thead>
                                            <tr className="border-b text-left text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                                <th className="py-2 pr-3">
                                                    Role
                                                </th>
                                                <th className="py-2 pr-3">
                                                    Material
                                                </th>
                                                <th className="py-2 pr-3 text-right">
                                                    Qty / {production.uom}
                                                </th>
                                                <th className="py-2 pr-3 text-right">
                                                    %
                                                </th>
                                                <th className="py-2 text-right">
                                                    Cost
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {byRole.map(([role, group]) =>
                                                group.lines.map(
                                                    (line, index) => (
                                                        <tr
                                                            key={`${role}-${line.id}-${index}`}
                                                        >
                                                            <td className="py-2 pr-3 align-top">
                                                                {index ===
                                                                    0 && (
                                                                    <span className="text-xs font-semibold text-muted-foreground">
                                                                        {
                                                                            group.label
                                                                        }
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td className="py-2 pr-3">
                                                                <span className="block font-medium">
                                                                    {line.name}
                                                                </span>
                                                                <span className="block font-mono text-xs text-muted-foreground">
                                                                    {line.code ??
                                                                        '—'}
                                                                    {line.uom
                                                                        ? ` · ${line.uom}`
                                                                        : ''}
                                                                </span>
                                                            </td>
                                                            <td className="py-2 pr-3 text-right font-mono">
                                                                {line.quantity_per_unit.toFixed(
                                                                    2,
                                                                )}
                                                            </td>
                                                            <td className="py-2 pr-3 text-right">
                                                                <div className="flex items-center justify-end gap-2">
                                                                    <span className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-muted sm:block">
                                                                        <span
                                                                            className="block h-full rounded-full bg-violet-500"
                                                                            style={{
                                                                                width: `${Math.min(line.pct, 100)}%`,
                                                                            }}
                                                                        />
                                                                    </span>
                                                                    <span className="w-14 text-right font-mono text-xs font-semibold">
                                                                        {line.pct.toFixed(
                                                                            2,
                                                                        )}
                                                                        %
                                                                    </span>
                                                                </div>
                                                            </td>
                                                            <td className="py-2 text-right font-mono">
                                                                {currency(
                                                                    line.line_cost_per_unit,
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ),
                                                ),
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="grid gap-3 border-t pt-3 sm:grid-cols-3">
                                    <ReportStat
                                        label="Total mass"
                                        value={`${analysis.total_mass_kg.toFixed(0)} kg`}
                                    />
                                    <ReportStat
                                        label="Computed w/c"
                                        value={
                                            analysis.computed_wc_ratio !== null
                                                ? analysis.computed_wc_ratio.toFixed(
                                                      3,
                                                  )
                                                : '—'
                                        }
                                    />
                                    <ReportStat
                                        label="Constituents"
                                        value={String(
                                            analysis.constituents.length,
                                        )}
                                    />
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>

                {/* Batch scaling calculator */}
                <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Calculator className="size-4 text-violet-500" />
                            Batch Scaling Calculator
                        </CardTitle>
                        <CardDescription>
                            Scale every constituent to a required volume.
                            {production.batch_volume
                                ? ` Design batch volume: ${production.batch_volume} m³.`
                                : ' Set a design batch volume to count whole batches.'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex flex-wrap items-end gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="batch-volume">
                                    Required volume (m³)
                                </Label>
                                <Input
                                    id="batch-volume"
                                    type="number"
                                    step="0.001"
                                    min="0"
                                    value={volume}
                                    onChange={(event) =>
                                        setVolume(event.target.value)
                                    }
                                    className="w-40"
                                />
                            </div>
                            <div className="rounded-md bg-muted/40 px-3 py-2">
                                <p className="text-xs text-muted-foreground">
                                    Whole batches
                                </p>
                                <p className="font-mono text-lg font-semibold">
                                    {batchCount !== null ? batchCount : '—'}
                                </p>
                            </div>
                        </div>

                        {batchLines.length === 0 ? (
                            <p className="py-6 text-center text-sm text-muted-foreground">
                                No constituents to scale yet.
                            </p>
                        ) : (
                            <div className="grid gap-2 sm:grid-cols-2">
                                {batchLines.map((line) => (
                                    <div
                                        key={`${line.id}-${line.name}`}
                                        className="flex items-center justify-between rounded-md bg-muted/40 px-3 py-2"
                                    >
                                        <span className="truncate text-sm">
                                            {line.name}
                                            <span className="ml-2 text-xs text-muted-foreground">
                                                {line.role_label}
                                            </span>
                                        </span>
                                        <span className="shrink-0 font-mono text-sm font-semibold">
                                            {line.batch_quantity.toFixed(3)}{' '}
                                            <span className="text-xs font-normal text-muted-foreground">
                                                {line.uom ?? ''}
                                            </span>
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Warnings + designation */}
            <div className="flex flex-col gap-4">
                <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <AlertTriangle className="size-4 text-amber-500" />
                            Spec Compliance
                        </CardTitle>
                        <CardDescription>
                            Live checks against the design specification.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {analysis.warnings.length === 0 ? (
                            <p className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="size-4" />
                                All checks passed.
                            </p>
                        ) : (
                            analysis.warnings.map((warning) => (
                                <div
                                    key={warning.code}
                                    className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2"
                                >
                                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                                    <div>
                                        <p className="text-xs font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-400">
                                            {warning.code.replaceAll('_', ' ')}
                                        </p>
                                        <p className="text-sm text-slate-700 dark:text-slate-300">
                                            {warning.message}
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>

                <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Stamp className="size-4 text-violet-500" />
                            Designation
                        </CardTitle>
                        <CardDescription>
                            Records who designated this mix and when.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {production.approved_at ? (
                            <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                                <p className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                                    <CheckCircle2 className="size-4" />
                                    Designated
                                </p>
                                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                                    {production.approved_by_name ?? 'Unknown'} ·{' '}
                                    {production.approved_at}
                                </p>
                            </div>
                        ) : (
                            <>
                                <p className="text-sm text-muted-foreground">
                                    Not yet designated.
                                </p>
                                <Button
                                    type="button"
                                    onClick={approve}
                                    className="w-full bg-violet-600 text-white hover:bg-violet-500"
                                >
                                    <Stamp className="size-4" />
                                    Designate Mix Design
                                </Button>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

function ReportStat({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-md bg-muted/40 px-3 py-2">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="font-mono text-sm font-semibold">{value}</p>
        </div>
    );
}
