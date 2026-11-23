import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    DollarSign,
    History,
    Pencil,
    Trash2,
    Truck,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
    EquipmentFormDialog,
    type Equipment,
} from '@/components/equipment/equipment-dialogs';
import { ChangeBadge, RiskBadge } from '@/components/ui/trend-badge';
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
import { currency } from '@/lib/format';
import { destroy, index as equipmentIndex } from '@/routes/equipment';
import {
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

export default function EquipmentShow({ equipment }: { equipment: Equipment }) {
    const [dialog, setDialog] = useState<
        { type: 'edit' } | null
    >(null);
    const [workingHours, setWorkingHours] = useState(
        String(equipment.annual_working_hours ?? 2000),
    );

    const chartData = useMemo(() => {
        return [...equipment.rate_history].reverse().map((entry) => ({
            date: entry.effective_date,
            rate: entry.rate,
        }));
    }, [equipment.rate_history]);

    const costBreakdown = useMemo(() => {
        const hours = Math.max(1, Number(workingHours) || 2000);
        const operating = equipment.operating_cost_per_hour ?? 0;

        const ownership =
            equipment.ownership_type === 'rented'
                ? (equipment.rental_rate ?? 0)
                : equipment.depreciation
                  ? equipment.depreciation.annual_depreciation / hours
                  : 0;

        return {
            ownershipCostPerHour: ownership,
            operatingCostPerHour: operating,
            totalPerHour: ownership + operating,
        };
    }, [equipment, workingHours]);

    const confirmDelete = () => {
        if (window.confirm(`Remove "${equipment.name}" from the fleet?`)) {
            router.delete(destroy.url(equipment.id));
        }
    };

    const isRented = equipment.ownership_type === 'rented';

    return (
        <>
            <Head title={equipment.name} />

            <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-3">
                        <Button variant="ghost" size="icon" asChild className="-ml-2 shrink-0">
                            <Link href={equipmentIndex.url()} title="Back to equipment">
                                <ArrowLeft className="size-4" />
                            </Link>
                        </Button>

                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                {equipment.code && (
                                    <span className="rounded-md border bg-accent/60 px-2 py-0.5 font-mono text-sm font-semibold text-amber-600 dark:text-amber-400">
                                        {equipment.code}
                                    </span>
                                )}
                                <h1 className="text-2xl font-semibold tracking-tight">
                                    {equipment.name}
                                </h1>
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                <RiskBadge risk={equipment.risk_level} />
                                <span
                                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                        isRented
                                            ? 'border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                                            : 'border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400'
                                    }`}
                                >
                                    <Truck className="size-2.5" />
                                    {isRented ? 'Rented' : 'Owned'}
                                </span>
                                {equipment.category && (
                                    <span className="rounded border bg-accent/60 px-2 py-0.5">
                                        {equipment.category}
                                    </span>
                                )}
                                <Badge variant="outline">per {equipment.uom}</Badge>
                                <span
                                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                        equipment.status === 'active'
                                            ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                            : 'border-slate-500/30 bg-slate-500/10 text-slate-500 dark:text-slate-300'
                                    }`}
                                >
                                    {equipment.status === 'active' ? 'Active' : 'Inactive'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            onClick={() => setDialog({ type: 'edit' })}
                            className="bg-amber-500 text-slate-950 hover:bg-amber-400"
                        >
                            <Pencil className="size-4" />
                            Edit
                        </Button>
                        <Button variant="destructive" onClick={confirmDelete}>
                            <Trash2 className="size-4" />
                            Delete
                        </Button>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                {isRented ? 'Current Rental Rate' : 'Current Book Value'}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="font-mono text-2xl font-semibold">
                                {isRented
                                    ? `${currency(equipment.rental_rate ?? 0)}`
                                    : equipment.depreciation
                                      ? currency(equipment.depreciation.book_value)
                                      : '—'}
                                <span className="ml-1 text-sm font-normal text-muted-foreground">
                                    {isRented ? `/ ${equipment.uom}` : ''}
                                </span>
                            </span>
                            <DollarSign className="size-5 text-muted-foreground dark:text-amber-400" />
                        </CardContent>
                    </Card>

                    <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                {isRented ? 'Last Rate Change' : 'Accumulated Depreciation'}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            {isRented ? (
                                <ChangeBadge pct={equipment.change_pct} />
                            ) : (
                                <span className="font-mono text-2xl font-semibold">
                                    {equipment.depreciation
                                        ? currency(equipment.depreciation.accumulated_depreciation)
                                        : '—'}
                                </span>
                            )}
                            <History className="size-5 text-muted-foreground dark:text-emerald-400" />
                        </CardContent>
                    </Card>

                    <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Operating Cost
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="font-mono text-2xl font-semibold">
                                {currency(equipment.operating_cost_per_hour)}
                                <span className="ml-1 text-sm font-normal text-muted-foreground">
                                    / hr
                                </span>
                            </span>
                            <Calendar className="size-5 text-muted-foreground dark:text-amber-400" />
                        </CardContent>
                    </Card>

                    <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Plant Rate
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="font-mono text-2xl font-semibold text-amber-600 dark:text-amber-400">
                                {currency(costBreakdown.totalPerHour)}
                                <span className="ml-1 text-sm font-normal text-muted-foreground">
                                    / hr
                                </span>
                            </span>
                            <Truck className="size-5 text-muted-foreground dark:text-emerald-400" />
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                    <div className="space-y-6 lg:col-span-3">
                        <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                            <CardHeader>
                                <CardTitle>Plant Rate Calculator</CardTitle>
                                <CardDescription>
                                    Ownership cost + operating cost = hourly rate for BOQ pricing
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-accent/40 px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium">
                                                {isRented
                                                    ? 'Rental Rate'
                                                    : 'Ownership (Depreciation)'}
                                            </span>
                                            {!isRented && (
                                                <div className="flex items-center gap-1.5">
                                                    <Input
                                                        type="number"
                                                        min="1"
                                                        max="8760"
                                                        value={workingHours}
                                                        onChange={(event) =>
                                                            setWorkingHours(event.target.value)
                                                        }
                                                        className="h-8 w-24 font-mono text-xs"
                                                    />
                                                    <span className="text-xs text-muted-foreground">
                                                        hrs/yr
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                        <span className="font-mono font-semibold">
                                            {currency(costBreakdown.ownershipCostPerHour)}
                                            <span className="ml-1 text-xs text-muted-foreground">
                                                / hr
                                            </span>
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 rounded-md border bg-accent/40 px-4 py-3">
                                        <span className="text-sm font-medium">Fuel</span>
                                        <span className="font-mono">
                                            {currency(equipment.fuel_rate_per_hour ?? 0)} / hr
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 rounded-md border bg-accent/40 px-4 py-3">
                                        <span className="text-sm font-medium">Maintenance</span>
                                        <span className="font-mono">
                                            {currency(equipment.maintenance_rate_per_hour ?? 0)} / hr
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3">
                                        <span className="text-sm font-semibold">
                                            Total Plant Rate
                                        </span>
                                        <span className="font-mono text-lg font-bold text-amber-600 dark:text-amber-400">
                                            {currency(costBreakdown.totalPerHour)} / hr
                                        </span>
                                    </div>

                                    <p className="text-xs text-muted-foreground">
                                        {isRented
                                            ? `Combines the ${equipment.uom.toLowerCase()} rental rate with running costs.`
                                            : `Annual straight-line depreciation ÷ ${Math.max(1, Number(workingHours) || 2000).toLocaleString()} working hours, plus running costs.`}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        {!isRented && equipment.depreciation && (
                            <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                                <CardHeader>
                                    <CardTitle>Depreciation Schedule (Straight-Line)</CardTitle>
                                    <CardDescription>
                                        Purchase cost {currency(equipment.purchase_cost ?? 0)} ·
                                        residual {currency(equipment.salvage_value)} ·{' '}
                                        {equipment.useful_life_years} years
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="px-0 sm:px-6">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b text-left text-muted-foreground">
                                                    <th className="px-4 py-2 font-medium sm:px-6">
                                                        Year
                                                    </th>
                                                    <th className="px-4 py-2 text-right font-medium">
                                                        Annual Depreciation
                                                    </th>
                                                    <th className="px-4 py-2 text-right font-medium">
                                                        Accumulated
                                                    </th>
                                                    <th className="px-4 py-2 text-right font-medium">
                                                        Book Value
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y">
                                                {equipment.depreciation.schedule.map((row) => (
                                                    <tr
                                                        key={row.year}
                                                        className="hover:bg-accent/50"
                                                    >
                                                        <td className="px-4 py-2 sm:px-6">
                                                            Year {row.year}
                                                        </td>
                                                        <td className="px-4 py-2 text-right font-mono">
                                                            {currency(row.annual_depreciation)}
                                                        </td>
                                                        <td className="px-4 py-2 text-right font-mono text-muted-foreground">
                                                            {currency(
                                                                row.accumulated_depreciation,
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-2 text-right font-mono font-semibold">
                                                            {currency(row.book_value)}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    <div className="space-y-6 lg:col-span-2">
                        <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                            <CardHeader>
                                <CardTitle>Specifications</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3 text-sm">
                                <SpecRow
                                    label="Brand / Model"
                                    value={equipment.brand_model ?? '—'}
                                />
                                <SpecRow
                                    label="Serial Number"
                                    value={equipment.serial_number ?? '—'}
                                />
                                <SpecRow
                                    label="Registration / Plate"
                                    value={equipment.plate_number ?? '—'}
                                />
                                <SpecRow
                                    label={isRented ? 'Lessor / Supplier' : 'Purchase Date'}
                                    value={
                                        isRented
                                            ? (equipment.lessor ?? '—')
                                            : (equipment.purchase_date ?? '—')
                                    }
                                />
                                <SpecRow
                                    label={isRented ? 'Pricing Basis' : 'Useful Life'}
                                    value={
                                        isRented
                                            ? `Per ${equipment.uom}`
                                            : `${equipment.useful_life_years ?? '—'} years`
                                    }
                                />
                            </CardContent>
                        </Card>

                        {isRented ? (
                            <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                                <CardHeader>
                                    <CardTitle>Price Trend</CardTitle>
                                    <CardDescription>
                                        Rental rate over time, oldest to newest
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {chartData.length === 0 ? (
                                        <p className="py-10 text-center text-sm text-muted-foreground">
                                            No rate history recorded yet.
                                        </p>
                                    ) : (
                                        <div className="h-64 w-full">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <LineChart data={chartData}>
                                                    <CartesianGrid
                                                        strokeDasharray="3 3"
                                                        className="stroke-slate-300 dark:stroke-slate-700"
                                                    />
                                                    <XAxis
                                                        dataKey="date"
                                                        tick={{ fontSize: 12 }}
                                                        className="text-muted-foreground"
                                                    />
                                                    <YAxis
                                                        width={80}
                                                        tick={{ fontSize: 12 }}
                                                        domain={['auto', 'auto']}
                                                        tickFormatter={(value: number) =>
                                                            `$${value}`
                                                        }
                                                        className="text-muted-foreground"
                                                    />
                                                    <Tooltip
                                                        formatter={(value) => [
                                                            currency(Number(value ?? 0)),
                                                            'Rate',
                                                        ]}
                                                        labelFormatter={(label) =>
                                                            `Effective ${String(label)}`
                                                        }
                                                    />
                                                    <Line
                                                        type="monotone"
                                                        dataKey="rate"
                                                        stroke="#f59e0b"
                                                        strokeWidth={2}
                                                        dot={{ r: 3, fill: '#f59e0b' }}
                                                        activeDot={{ r: 5 }}
                                                    />
                                                </LineChart>
                                            </ResponsiveContainer>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ) : (
                            equipment.depreciation && (
                                <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                                    <CardHeader>
                                        <CardTitle>Depreciation Summary</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-3 text-sm">
                                        <SpecRow
                                            label="Purchase Cost"
                                            value={currency(equipment.purchase_cost ?? 0)}
                                        />
                                        <SpecRow
                                            label="Residual Value"
                                            value={currency(equipment.salvage_value)}
                                        />
                                        <SpecRow
                                            label="Annual Depreciation"
                                            value={currency(
                                                equipment.depreciation.annual_depreciation,
                                            )}
                                        />
                                        <SpecRow
                                            label="Book Value Today"
                                            value={currency(
                                                equipment.depreciation.book_value,
                                            )}
                                        />
                                        <SpecRow
                                            label="Ownership Cost / hr"
                                            value={currency(
                                                equipment.depreciation
                                                    .ownership_cost_per_hour ?? 0,
                                            )}
                                        />
                                    </CardContent>
                                </Card>
                            )
                        )}

                        {isRented && (
                            <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                                <CardHeader>
                                    <CardTitle>Rate History</CardTitle>
                                    <CardDescription>
                                        {equipment.rate_history.length} recorded rate{' '}
                                        {equipment.rate_history.length === 1 ? 'entry' : 'entries'}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {equipment.rate_history.length === 0 ? (
                                        <p className="py-8 text-center text-sm text-muted-foreground">
                                            No rate history recorded yet.
                                        </p>
                                    ) : (
                                        <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                                            {equipment.rate_history.map((entry) => (
                                                <div
                                                    key={entry.id}
                                                    className="flex flex-col gap-1 rounded-md border bg-accent/40 px-4 py-3"
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="font-mono font-semibold">
                                                            {entry.rate !== null
                                                                ? currency(entry.rate)
                                                                : '—'}
                                                        </span>
                                                        {entry.change_pct !== null && (
                                                            <ChangeBadge
                                                                pct={entry.change_pct}
                                                            />
                                                        )}
                                                    </div>
                                                    {(entry.fuel_rate_per_hour !== null ||
                                                        entry.maintenance_rate_per_hour !== null) && (
                                                        <p className="text-xs text-muted-foreground">
                                                            Fuel{' '}
                                                            {currency(
                                                                entry.fuel_rate_per_hour ?? 0,
                                                            )}
                                                            /hr · Maint.{' '}
                                                            {currency(
                                                                entry.maintenance_rate_per_hour ?? 0,
                                                            )}
                                                            /hr
                                                        </p>
                                                    )}
                                                    <p className="text-sm text-muted-foreground">
                                                        {entry.reason}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        Effective {entry.effective_date}
                                                        {entry.recorded_by
                                                            ? ` · ${entry.recorded_by}`
                                                            : ''}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>

            {dialog?.type === 'edit' && (
                <EquipmentFormDialog equipment={equipment} onClose={() => setDialog(null)} />
            )}
        </>
    );
}

function SpecRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">{label}</span>
            <span className="text-right font-medium">{value}</span>
        </div>
    );
}
