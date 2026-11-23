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
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    ChangeBadge,
    currency,
    MaterialFormDialog,
    RiskBadge,
} from '@/components/materials/material-dialogs';
import type { Material } from '@/components/materials/material-dialogs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { destroy, index as materialsIndex } from '@/routes/materials';

export default function MaterialShow({ material }: { material: Material }) {
    const [dialog, setDialog] = useState<
        { type: 'edit' } | null
    >(null);

    const chartData = useMemo(() => {
        return [...material.price_history].reverse().map((entry) => ({
            date: entry.effective_date,
            price: entry.price,
        }));
    }, [material.price_history]);

    const overallChange = useMemo(() => {
        const history = material.price_history;

        if (history.length < 2) {
            return null;
        }

        const oldest = history[history.length - 1].price;
        const latest = history[0].price;

        return oldest > 0 ? ((latest - oldest) / oldest) * 100 : null;
    }, [material.price_history]);

    const confirmDelete = () => {
        if (
            window.confirm(`Remove "${material.name}" from the material list?`)
        ) {
            router.delete(destroy.url(material.id));
        }
    };

    return (
        <>
            <Head title={material.name} />

            <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-3">
                        <Button
                            variant="ghost"
                            size="icon"
                            asChild
                            className="-ml-2 shrink-0"
                        >
                            <Link
                                href={materialsIndex.url()}
                                title="Back to materials"
                            >
                                <ArrowLeft className="size-4" />
                            </Link>
                        </Button>

                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                {material.code && (
                                    <span className="rounded-md border bg-accent/60 px-2 py-0.5 font-mono text-sm font-semibold text-amber-600 dark:text-amber-400">
                                        {material.code}
                                    </span>
                                )}
                                <h1 className="text-2xl font-semibold tracking-tight">
                                    {material.name}
                                </h1>
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                <RiskBadge risk={material.risk_level} />
                                {material.category && (
                                    <span className="rounded border bg-accent/60 px-2 py-0.5">
                                        {material.category}
                                    </span>
                                )}
                                <Badge variant="outline">{material.uom}</Badge>
                                <span
                                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                        material.status === 'active'
                                            ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                            : 'border-slate-500/30 bg-slate-500/10 text-slate-500 dark:text-slate-300'
                                    }`}
                                >
                                    {material.status === 'active'
                                        ? 'Active'
                                        : 'Inactive'}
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
                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Current Price
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="font-mono text-2xl font-semibold">
                                {currency(material.current_price)}
                                <span className="ml-1 text-sm font-normal text-muted-foreground">
                                    / {material.uom}
                                </span>
                            </span>
                            <DollarSign className="size-5 text-muted-foreground dark:text-amber-400" />
                        </CardContent>
                    </Card>

                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Last Price Change
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <ChangeBadge pct={material.change_pct} />
                            <History className="size-5 text-muted-foreground dark:text-emerald-400" />
                        </CardContent>
                    </Card>

                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Overall Trend
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <ChangeBadge pct={overallChange} />
                            <Calendar className="size-5 text-muted-foreground dark:text-amber-400" />
                        </CardContent>
                    </Card>

                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Details
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-1 text-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <Truck className="size-4 shrink-0" />
                                <span className="truncate">
                                    {material.supplier ?? 'No supplier set'}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <Calendar className="size-4 shrink-0" />
                                <span>
                                    Lead time:{' '}
                                    {material.lead_time_days !== null
                                        ? `${material.lead_time_days} days`
                                        : '—'}
                                </span>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                    <Card className="lg:col-span-3 dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle>Price Trend</CardTitle>
                            <CardDescription>
                                Unit price per {material.uom} over time, oldest
                                to newest
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {chartData.length === 0 ? (
                                <p className="py-10 text-center text-sm text-muted-foreground">
                                    No price history recorded yet.
                                </p>
                            ) : (
                                <div className="h-72 w-full">
                                    <ResponsiveContainer
                                        width="100%"
                                        height="100%"
                                    >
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
                                                tickFormatter={(
                                                    value: number,
                                                ) => `$${value}`}
                                                className="text-muted-foreground"
                                            />
                                            <Tooltip
                                                formatter={(value) => [
                                                    currency(
                                                        Number(value ?? 0),
                                                    ),
                                                    'Price',
                                                ]}
                                                labelFormatter={(label) =>
                                                    `Effective ${String(label)}`
                                                }
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="price"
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

                    <Card className="lg:col-span-2 dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle>Price History</CardTitle>
                            <CardDescription>
                                {material.price_history.length} recorded price{' '}
                                {material.price_history.length === 1
                                    ? 'entry'
                                    : 'entries'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {material.price_history.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    No price history recorded yet.
                                </p>
                            ) : (
                                <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                                    {material.price_history.map((entry) => (
                                        <div
                                            key={entry.id}
                                            className="flex flex-col gap-1 rounded-md border bg-accent/40 px-4 py-3"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-mono font-semibold">
                                                    {currency(entry.price)}
                                                </span>
                                                {entry.change_pct !== null && (
                                                    <ChangeBadge
                                                        pct={entry.change_pct}
                                                    />
                                                )}
                                            </div>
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
                </div>
            </div>

            {dialog?.type === 'edit' && (
                <MaterialFormDialog
                    material={material}
                    categories={material.category ? [material.category] : []}
                    onClose={() => setDialog(null)}
                />
            )}
        </>
    );
}
