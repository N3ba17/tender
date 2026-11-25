import { Layers, Package, Trash2, Users, Wrench } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
    CONSTITUENT_ROLES,
    COST_GROUP_LABELS,
    COST_GROUP_ORDER,
    ROLE_LABELS,
    computeLadder,
    computeLineCost,
    computeMaterialPcts,
    round2,
} from '@/components/production/production-core';
import type {
    ConstituentRole,
    LadderPcts,
    PickerItem,
    ProductionLine,
    ProductionType,
} from '@/components/production/production-core';
import { ResourcePickerDialog } from '@/components/production/resource-picker';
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

export type BuilderLine = ProductionLine & { key: string };

const TYPE_META: Record<
    'material' | 'labor' | 'equipment' | 'production',
    { label: string; icon: typeof Package; accent: string }
> = {
    material: {
        label: 'Mat',
        icon: Package,
        accent: 'text-amber-600 dark:text-amber-400',
    },
    labor: {
        label: 'Lab',
        icon: Users,
        accent: 'text-blue-600 dark:text-blue-400',
    },
    equipment: {
        label: 'Eqp',
        icon: Wrench,
        accent: 'text-emerald-600 dark:text-emerald-400',
    },
    production: {
        label: 'Sub',
        icon: Layers,
        accent: 'text-violet-600 dark:text-violet-400',
    },
};

export function ProductionBuilder({
    lines,
    setLines,
    materials,
    labor,
    equipment,
    subProductions,
    pcts,
    onPctChange,
    quantity,
    onQuantityChange,
    uom,
    type = 'product',
}: {
    lines: BuilderLine[];
    setLines: React.Dispatch<React.SetStateAction<BuilderLine[]>>;
    materials: PickerItem[];
    labor: PickerItem[];
    equipment: PickerItem[];
    subProductions: PickerItem[];
    pcts: LadderPcts;
    onPctChange: (field: keyof LadderPcts, value: string) => void;
    quantity: string;
    onQuantityChange: (value: string) => void;
    uom: string;
    type?: ProductionType;
}) {
    const [picker, setPicker] = useState<
        'material' | 'labor' | 'equipment' | 'production' | null
    >(null);

    const isMix = type === 'mix_design';

    const ladder = useMemo(
        () => computeLadder(lines, pcts, parseFloat(quantity) || 0),
        [lines, pcts, quantity],
    );

    const pctByLine = useMemo(
        () => (isMix ? computeMaterialPcts(lines) : new Map<number, number>()),
        [lines, isMix],
    );

    const quantityValue = parseFloat(quantity) || 0;
    const perUnit = (value: number) =>
        quantityValue > 0 ? round2(value / quantityValue) : 0;

    const addFromPicker =
        (type: 'material' | 'labor' | 'equipment' | 'production') =>
        (item: PickerItem) => {
            setLines((prev) => [
                ...prev,
                {
                    key: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    id: 0,
                    resource_type: type,
                    resource_id: item.id,
                    code: item.code,
                    name: item.name,
                    uom: item.uom,
                    quantity_per_unit: 1,
                    utilization_factor: type === 'labor' ? 1 : null,
                    no_of_labor: type === 'labor' ? 1 : null,
                    rate: item.rate ?? 0,
                    waste_pct: type === 'material' ? 5 : 0,
                    constituent_role: null,
                    line_cost_per_unit: 0,
                    latest_rate: item.rate,
                    rate_stale: false,
                },
            ]);
            setPicker(null);
        };

    const updateLine = (
        key: string,
        field:
            | 'quantity_per_unit'
            | 'waste_pct'
            | 'utilization_factor'
            | 'no_of_labor'
            | 'constituent_role',
        value: string,
    ) => {
        if (field === 'constituent_role') {
            setLines((prev) =>
                prev.map((line) =>
                    line.key === key
                        ? {
                              ...line,
                              constituent_role:
                                  value === ''
                                      ? null
                                      : (value as ConstituentRole),
                          }
                        : line,
                ),
            );

            return;
        }

        setLines((prev) =>
            prev.map((line) => {
                const parsed = parseFloat(value) || 0;

                if (field === 'no_of_labor') {
                    return line.key === key
                        ? {
                              ...line,
                              no_of_labor: Math.min(
                                  Math.max(Math.round(parsed), 0),
                                  999,
                              ),
                          }
                        : line;
                }

                return line.key === key
                    ? { ...line, [field]: Math.max(parsed, 0) }
                    : line;
            }),
        );
    };

    const removeLine = (key: string) => {
        setLines((prev) => prev.filter((line) => line.key !== key));
    };

    const pctEntries: { key: keyof LadderPcts; label: string }[] = [
        { key: 'job_overhead_pct', label: 'Job Overhead' },
        { key: 'company_overhead_pct', label: 'Company Overhead' },
        { key: 'contingency_pct', label: 'Contingency' },
        { key: 'profit_pct', label: 'Profit' },
    ];

    return (
        <>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-4 lg:col-span-2">
                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader className="flex flex-row items-start justify-between gap-2">
                            <div>
                                <CardTitle>Resource Basket</CardTitle>
                                <CardDescription>
                                    Add materials, labor, equipment, or
                                    sub-productions. Their latest rates are used
                                    to build the composite rate.
                                </CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-4">
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    variant="outline"
                                    type="button"
                                    onClick={() => setPicker('material')}
                                >
                                    <Package className="size-4 text-amber-600 dark:text-amber-400" />
                                    Add Material
                                </Button>
                                <Button
                                    variant="outline"
                                    type="button"
                                    onClick={() => setPicker('labor')}
                                >
                                    <Users className="size-4 text-blue-600 dark:text-blue-400" />
                                    Add Labor
                                </Button>
                                <Button
                                    variant="outline"
                                    type="button"
                                    onClick={() => setPicker('equipment')}
                                >
                                    <Wrench className="size-4 text-emerald-600 dark:text-emerald-400" />
                                    Add Equipment
                                </Button>
                                <Button
                                    variant="outline"
                                    type="button"
                                    onClick={() => setPicker('production')}
                                >
                                    <Layers className="size-4 text-violet-600 dark:text-violet-400" />
                                    Add Production
                                </Button>
                            </div>

                            {lines.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    No resources yet. Add at least one item to
                                    start building your composite rate.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {lines.map((line, lineIndex) => {
                                        const meta =
                                            TYPE_META[line.resource_type];
                                        const lineCost = computeLineCost(line);
                                        const Icon = meta.icon;

                                        return (
                                            <div
                                                key={line.key}
                                                className="rounded-md border bg-accent/40 px-3 py-2.5"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <Icon
                                                        className={`size-4 shrink-0 ${meta.accent}`}
                                                    />
                                                    <span className="w-16 shrink-0 font-mono text-xs text-muted-foreground">
                                                        {line.code ??
                                                            meta.label}
                                                    </span>
                                                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                                                        {line.name}
                                                    </span>
                                                    <span className="w-20 shrink-0 text-right font-mono text-sm font-semibold">
                                                        {currency(lineCost)}
                                                    </span>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        type="button"
                                                        onClick={() =>
                                                            removeLine(line.key)
                                                        }
                                                        className="h-7 w-7 shrink-0"
                                                        aria-label={`Remove ${line.name}`}
                                                    >
                                                        <Trash2 className="size-3.5 text-red-600 dark:text-red-400" />
                                                    </Button>
                                                </div>

                                                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 pl-7">
                                                    {line.resource_type ===
                                                        'labor' && (
                                                        <div className="flex items-center gap-2">
                                                            <Label className="text-xs text-muted-foreground">
                                                                No. of labor
                                                            </Label>
                                                            <Input
                                                                type="number"
                                                                step="1"
                                                                min="0"
                                                                max="999"
                                                                value={
                                                                    line.no_of_labor ??
                                                                    1
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    updateLine(
                                                                        line.key,
                                                                        'no_of_labor',
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="h-7 w-16 text-xs"
                                                            />
                                                        </div>
                                                    )}

                                                    <div className="flex items-center gap-2">
                                                        <Label className="text-xs text-muted-foreground">
                                                            Qty/unit
                                                        </Label>
                                                        <Input
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            value={
                                                                line.quantity_per_unit
                                                            }
                                                            onChange={(event) =>
                                                                updateLine(
                                                                    line.key,
                                                                    'quantity_per_unit',
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            className="h-7 w-24 text-xs"
                                                        />
                                                        <span className="text-xs text-muted-foreground">
                                                            {line.uom ?? ''}
                                                        </span>
                                                    </div>

                                                    {line.resource_type ===
                                                        'labor' && (
                                                        <div className="flex items-center gap-2">
                                                            <Label className="text-xs text-muted-foreground">
                                                                Utilization
                                                            </Label>
                                                            <Input
                                                                type="number"
                                                                step="0.05"
                                                                min="0"
                                                                value={
                                                                    line.utilization_factor ??
                                                                    1
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    updateLine(
                                                                        line.key,
                                                                        'utilization_factor',
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="h-7 w-20 text-xs"
                                                            />
                                                        </div>
                                                    )}

                                                    <div className="flex items-center gap-2">
                                                        <Label className="text-xs text-muted-foreground">
                                                            Rate
                                                        </Label>
                                                        <span className="h-7 rounded-md border border-transparent bg-muted/40 px-2 py-1 font-mono text-xs">
                                                            {currency(
                                                                line.rate,
                                                            )}
                                                            {line.uom
                                                                ? ` / ${line.uom}`
                                                                : ''}
                                                        </span>
                                                    </div>

                                                    {(line.resource_type ===
                                                        'material' ||
                                                        line.resource_type ===
                                                            'production') && (
                                                        <div className="flex items-center gap-2">
                                                            <Label className="text-xs text-muted-foreground">
                                                                Waste
                                                            </Label>
                                                            <Input
                                                                type="number"
                                                                step="0.1"
                                                                min="0"
                                                                max="100"
                                                                value={
                                                                    line.waste_pct
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    updateLine(
                                                                        line.key,
                                                                        'waste_pct',
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="h-7 w-16 text-xs"
                                                            />
                                                            <span className="text-xs text-muted-foreground">
                                                                %
                                                            </span>
                                                        </div>
                                                    )}

                                                    {isMix &&
                                                        line.resource_type ===
                                                            'material' && (
                                                            <>
                                                                <div className="flex items-center gap-2">
                                                                    <Label className="text-xs text-muted-foreground">
                                                                        Role
                                                                    </Label>
                                                                    <select
                                                                        value={
                                                                            line.constituent_role ??
                                                                            ''
                                                                        }
                                                                        onChange={(
                                                                            event,
                                                                        ) =>
                                                                            updateLine(
                                                                                line.key,
                                                                                'constituent_role',
                                                                                event
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                        className="h-7 rounded-md border border-input bg-transparent px-2 py-1 text-xs shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50"
                                                                    >
                                                                        <option value="">
                                                                            —
                                                                        </option>
                                                                        {CONSTITUENT_ROLES.map(
                                                                            (
                                                                                role,
                                                                            ) => (
                                                                                <option
                                                                                    key={
                                                                                        role
                                                                                    }
                                                                                    value={
                                                                                        role
                                                                                    }
                                                                                >
                                                                                    {
                                                                                        ROLE_LABELS[
                                                                                            role
                                                                                        ]
                                                                                    }
                                                                                </option>
                                                                            ),
                                                                        )}
                                                                    </select>
                                                                </div>

                                                                <div className="flex items-center gap-2">
                                                                    <Label className="text-xs text-muted-foreground">
                                                                        Share
                                                                    </Label>
                                                                    <span className="h-7 rounded-md border border-transparent bg-muted/40 px-2 py-1 font-mono text-xs">
                                                                        {(
                                                                            pctByLine.get(
                                                                                lineIndex,
                                                                            ) ??
                                                                            0
                                                                        ).toFixed(
                                                                            2,
                                                                        )}
                                                                        %
                                                                    </span>
                                                                </div>
                                                            </>
                                                        )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {lines.length > 0 && (
                                <div className="mt-4 space-y-3">
                                    <div className="space-y-2 border-t pt-3 dark:border-slate-700">
                                        <div className="flex items-center justify-between">
                                            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                                Subtotal by group
                                            </p>
                                            <span className="font-mono text-sm font-semibold">
                                                {currency(ladder.direct_cost)}
                                            </span>
                                        </div>
                                        <div className="grid gap-2 sm:grid-cols-2">
                                            {COST_GROUP_ORDER.map((key) => (
                                                <div
                                                    key={key}
                                                    className="flex items-center justify-between rounded-md bg-muted/40 px-3 py-2"
                                                >
                                                    <span className="text-xs text-muted-foreground">
                                                        {COST_GROUP_LABELS[key]}
                                                    </span>
                                                    <span className="font-mono text-sm font-semibold">
                                                        {currency(
                                                            ladder.groups[key],
                                                        )}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-2 border-t pt-3 dark:border-slate-700">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                                Cost per {uom} (subtotal ÷ Qty)
                                            </p>
                                            <div className="flex items-center gap-1">
                                                <Label
                                                    htmlFor="builder-quantity"
                                                    className="text-xs text-muted-foreground"
                                                >
                                                    Qty
                                                </Label>
                                                <Input
                                                    id="builder-quantity"
                                                    type="number"
                                                    step="0.01"
                                                    min="0"
                                                    value={quantity}
                                                    onChange={(event) =>
                                                        onQuantityChange(
                                                            event.target.value,
                                                        )
                                                    }
                                                    className="h-8 w-24 text-right text-sm"
                                                />
                                                <span className="text-xs text-muted-foreground">
                                                    {uom}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="grid gap-2 sm:grid-cols-2">
                                            {COST_GROUP_ORDER.map((key) => (
                                                <div
                                                    key={key}
                                                    className="flex items-center justify-between rounded-md bg-muted/40 px-3 py-2"
                                                >
                                                    <span className="text-xs text-muted-foreground">
                                                        {COST_GROUP_LABELS[key]}
                                                    </span>
                                                    <span className="font-mono text-sm font-semibold">
                                                        {currency(
                                                            key === 'production'
                                                                ? ladder.groups[
                                                                      key
                                                                  ]
                                                                : perUnit(
                                                                      ladder
                                                                          .groups[
                                                                          key
                                                                      ],
                                                                  ),
                                                        )}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="flex items-center justify-between border-t pt-2 dark:border-slate-700">
                                            <span className="text-sm font-medium">
                                                Subtotal per {uom}
                                            </span>
                                            <span className="font-mono text-sm font-semibold">
                                                {currency(ladder.unit_rate)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <div className="flex flex-col gap-4">
                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle>Overhead & Profit</CardTitle>
                            <CardDescription>
                                Percentages compound on the running subtotal.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {pctEntries.map(({ key, label }) => (
                                <div
                                    key={key}
                                    className="flex items-center justify-between gap-2"
                                >
                                    <Label className="text-sm text-muted-foreground">
                                        {label}
                                    </Label>
                                    <div className="flex items-center gap-1">
                                        <Input
                                            type="number"
                                            step="0.1"
                                            min="0"
                                            max="100"
                                            value={String(pcts[key])}
                                            onChange={(event) =>
                                                onPctChange(
                                                    key,
                                                    event.target.value,
                                                )
                                            }
                                            className="h-8 w-20 text-right text-sm"
                                        />
                                        <span className="text-sm text-muted-foreground">
                                            %
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Cost Breakdown (per {uom})
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-1.5 text-sm">
                            <LadderRow
                                label="Subtotal (all groups)"
                                value={ladder.direct_cost}
                                strong
                            />
                            <LadderRow
                                label={`Unit Rate (÷ Qty ${quantityValue})`}
                                value={ladder.unit_rate}
                            />
                            <LadderRow
                                label={`Job overhead (${pcts.job_overhead_pct}%)`}
                                value={ladder.job_overhead_amount}
                            />
                            <LadderRow
                                label={`Company overhead (${pcts.company_overhead_pct}%)`}
                                value={ladder.company_overhead_amount}
                            />
                            <LadderRow
                                label={`Contingency (${pcts.contingency_pct}%)`}
                                value={ladder.contingency_amount}
                            />
                            <LadderRow
                                label={`Profit (${pcts.profit_pct}% markup)`}
                                value={ladder.profit_amount}
                            />
                            <div className="!mt-3 flex items-center justify-between border-t pt-2 dark:border-slate-700">
                                <div className="flex flex-col gap-0.5">
                                    <span className="font-semibold">
                                        Total (per {uom})
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        = Unit Rate + Margin
                                    </span>
                                </div>
                                <span className="font-mono text-lg font-semibold text-amber-600 dark:text-amber-400">
                                    {currency(ladder.unit_cost)}
                                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                                        / {uom}
                                    </span>
                                </span>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    label="Direct Cost"
                    value={currency(ladder.direct_cost)}
                />
                <StatCard
                    label="Unit Rate"
                    value={currency(ladder.unit_rate)}
                />
                <StatCard
                    label="Margin"
                    value={`${ladder.margin_pct.toFixed(1)}%`}
                    sub={`${currency(ladder.margin_amount)} OH, contingency & profit`}
                />
                <StatCard
                    label="Total Cost"
                    value={currency(ladder.unit_cost)}
                    sub="= Unit Rate + Margin"
                    accent
                />
            </div>

            {picker && (
                <ResourcePickerDialog
                    type={picker}
                    items={
                        picker === 'material'
                            ? materials
                            : picker === 'labor'
                              ? labor
                              : picker === 'equipment'
                                ? equipment
                                : subProductions
                    }
                    onPick={addFromPicker(picker)}
                    onClose={() => setPicker(null)}
                />
            )}
        </>
    );
}

function LadderRow({
    label,
    value,
    strong = false,
}: {
    label: string;
    value: number;
    strong?: boolean;
}) {
    return (
        <div className="flex items-center justify-between">
            <span className={strong ? 'font-medium' : 'text-muted-foreground'}>
                {label}
            </span>
            <span className={`font-mono ${strong ? 'font-semibold' : ''}`}>
                {currency(value)}
            </span>
        </div>
    );
}

function StatCard({
    label,
    value,
    sub,
    accent = false,
}: {
    label: string;
    value: string;
    sub?: string;
    accent?: boolean;
}) {
    return (
        <Card className="dark:border-slate-700 dark:bg-slate-800/60">
            <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">
                    {label}
                </CardTitle>
            </CardHeader>
            <CardContent>
                <span
                    className={`font-mono text-2xl font-semibold ${
                        accent ? 'text-amber-600 dark:text-amber-400' : ''
                    }`}
                >
                    {value}
                </span>
                {sub && (
                    <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
                )}
            </CardContent>
        </Card>
    );
}
