import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    DollarSign,
    Eye,
    History,
    Package,
    Plus,
    Search,
    Sliders,
    Truck,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
    ChangeBadge,
    currency,
    MaterialFormDialog,
    RiskBadge,
} from '@/components/materials/material-dialogs';
import type { Material } from '@/components/materials/material-dialogs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { show as materialShow } from '@/routes/materials';

type AuditEntry = {
    id: number;
    material_id: number;
    material_name: string;
    code: string | null;
    uom: string;
    price: number;
    old_price: number | null;
    change_pct: number | null;
    effective_date: string;
    reason: string;
    recorded_by?: string;
};

export default function Materials({
    materials,
    auditLog,
}: {
    materials: Material[];
    auditLog: AuditEntry[];
}) {
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('All Categories');
    const [status, setStatus] = useState('all');
    const [dialog, setDialog] = useState<
        | { type: 'create' }
        | { type: 'edit'; material: Material }
        | { type: 'history'; material: Material }
        | { type: 'audit' }
        | null
    >(null);

    const categories = useMemo(
        () => [
            'All Categories',
            ...[
                ...new Set(
                    materials
                        .map((material) => material.category)
                        .filter(
                            (category): category is string => category !== null,
                        ),
                ),
            ].sort(),
        ],
        [materials],
    );

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();

        return materials.filter((material) => {
            const matchesCategory =
                category === 'All Categories' || material.category === category;
            const matchesStatus =
                status === 'all' ||
                (status === 'active' && material.status === 'active') ||
                (status === 'inactive' && material.status === 'inactive');
            const matchesSearch =
                !q ||
                material.name.toLowerCase().includes(q) ||
                (material.code ?? '').toLowerCase().includes(q) ||
                (material.supplier ?? '').toLowerCase().includes(q);

            return matchesCategory && matchesStatus && matchesSearch;
        });
    }, [materials, search, category, status]);

    const highRisk = useMemo(
        () =>
            materials.filter((material) => material.risk_level === 'High')
                .length,
        [materials],
    );

    return (
        <>
            <Head title="Materials" />

            <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Materials
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Raw material master list with full price-change
                            history
                        </p>
                    </div>

                    <Button
                        onClick={() => setDialog({ type: 'create' })}
                        className="bg-amber-500 text-slate-950 shadow-sm hover:bg-amber-400"
                    >
                        <Plus className="size-4" />
                        Add Material
                    </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Materials
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="text-2xl font-semibold">
                                {materials.length}
                            </span>
                            <Package className="size-5 text-muted-foreground dark:text-amber-400" />
                        </CardContent>
                    </Card>

                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                High Risk Materials
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="text-2xl font-semibold text-amber-600 dark:text-amber-400">
                                {highRisk}
                            </span>
                            <AlertTriangle className="size-5 text-amber-600 dark:text-amber-400" />
                        </CardContent>
                    </Card>

                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Price Revisions Logged
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="text-2xl font-semibold">
                                {auditLog.length}
                            </span>
                            <History className="size-5 text-muted-foreground dark:text-emerald-400" />
                        </CardContent>
                    </Card>

                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Recently Adjusted
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="text-2xl font-semibold">
                                {
                                    materials.filter(
                                        (material) =>
                                            material.change_pct !== null,
                                    ).length
                                }
                            </span>
                            <DollarSign className="size-5 text-muted-foreground dark:text-amber-400" />
                        </CardContent>
                    </Card>
                </div>

                <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                    <CardHeader>
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <CardTitle>Material List</CardTitle>

                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                <div className="relative w-full sm:w-72">
                                    <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        type="search"
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                        placeholder="Search name, code, supplier..."
                                        className="pl-9"
                                    />
                                </div>

                                <select
                                    value={category}
                                    onChange={(event) =>
                                        setCategory(event.target.value)
                                    }
                                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs sm:w-48"
                                >
                                    {categories.map((option) => (
                                        <option key={option} value={option}>
                                            {option}
                                        </option>
                                    ))}
                                </select>

                                <select
                                    value={status}
                                    onChange={(event) =>
                                        setStatus(event.target.value)
                                    }
                                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs sm:w-32"
                                >
                                    <option value="all">All statuses</option>
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>
                            </div>

                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setDialog({ type: 'audit' })}
                                >
                                    <History className="size-4 text-amber-600 dark:text-amber-400" />
                                    Price History Audit
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setDialog({ type: 'bulk' })}
                                >
                                    <Sliders className="size-4 text-emerald-600 dark:text-emerald-400" />
                                    Bulk Adjustment
                                </Button>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="px-0 sm:px-6">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-left text-muted-foreground">
                                        <th className="px-4 py-3 font-medium sm:px-6">
                                            Code
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Name & Details
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Category
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            UOM
                                        </th>
                                        <th className="px-4 py-3 text-right font-medium">
                                            Current Price
                                        </th>
                                        <th className="px-4 py-3 text-center font-medium">
                                            Price Trend
                                        </th>
                                        <th className="px-4 py-3 text-right font-medium">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {filtered.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-4 py-10 text-center text-muted-foreground"
                                            >
                                                No materials match your filters.
                                            </td>
                                        </tr>
                                    ) : (
                                        filtered.map((material) => (
                                            <tr
                                                key={material.id}
                                                className="hover:bg-accent/50"
                                            >
                                                <td className="px-4 py-3 font-mono text-sm font-semibold text-amber-600 sm:px-6 dark:text-amber-400">
                                                    {material.code ?? '—'}
                                                </td>

                                                <td className="px-4 py-3">
                                                    <div className="font-medium">
                                                        {material.name}
                                                    </div>
                                                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                                                        <RiskBadge
                                                            risk={
                                                                material.risk_level
                                                            }
                                                        />
                                                        {material.lead_time_days !==
                                                            null && (
                                                            <span>
                                                                Lead time:{' '}
                                                                {
                                                                    material.lead_time_days
                                                                }{' '}
                                                                days
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3">
                                                    {material.category ? (
                                                        <span className="rounded border bg-accent/60 px-2 py-0.5 text-[11px]">
                                                            {material.category}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted-foreground">
                                                            —
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-4 py-3 text-muted-foreground">
                                                    <Badge variant="outline">
                                                        {material.uom}
                                                    </Badge>
                                                </td>

                                                <td className="px-4 py-3 text-right">
                                                    <div className="font-mono font-semibold">
                                                        {currency(
                                                            material.current_price,
                                                        )}
                                                    </div>
                                                    <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                                                        {material.supplier && (
                                                            <>
                                                                <Truck className="size-3" />
                                                                <span className="max-w-[130px] truncate">
                                                                    {
                                                                        material.supplier
                                                                    }
                                                                </span>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3 text-center">
                                                    <ChangeBadge
                                                        pct={
                                                            material.change_pct
                                                        }
                                                    />
                                                </td>

                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="Price history"
                                                            onClick={() =>
                                                                setDialog({
                                                                    type: 'history',
                                                                    material,
                                                                })
                                                            }
                                                        >
                                                            <History className="size-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="View details"
                                                            asChild
                                                        >
                                                            <Link
                                                                href={materialShow.url(
                                                                    material.id,
                                                                )}
                                                            >
                                                                <Eye className="size-4" />
                                                            </Link>
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {(dialog?.type === 'create' || dialog?.type === 'edit') && (
                <MaterialFormDialog
                    material={dialog.type === 'edit' ? dialog.material : null}
                    categories={categories.filter(
                        (option) => option !== 'All Categories',
                    )}
                    onClose={() => setDialog(null)}
                />
            )}

            {dialog?.type === 'adjust' && (
                <AdjustPriceDialog
                    material={dialog.material}
                    onClose={() => setDialog(null)}
                />
            )}

            {dialog?.type === 'history' && (
                <HistoryDialog
                    material={dialog.material}
                    onClose={() => setDialog(null)}
                />
            )}

            {dialog?.type === 'audit' && (
                <AuditLogDialog
                    auditLog={auditLog}
                    materials={materials}
                    onClose={() => setDialog(null)}
                />
            )}
        </>
    );
}

function HistoryDialog({
    material,
    onClose,
}: {
    material: Material;
    onClose: () => void;
}) {
    const history = material.price_history;

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Price History</DialogTitle>
                    <DialogDescription>
                        {material.name} — {history.length} recorded price{' '}
                        {history.length === 1 ? 'entry' : 'entries'}
                    </DialogDescription>
                </DialogHeader>

                <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
                    {history.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            No price history recorded yet.
                        </p>
                    ) : (
                        history.map((entry) => (
                            <div
                                key={entry.id}
                                className="flex flex-col gap-1 rounded-md border bg-accent/40 px-4 py-3"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono font-semibold">
                                        {currency(entry.price)}
                                    </span>
                                    {entry.previous_price !== null && (
                                        <span className="font-mono text-xs text-muted-foreground">
                                            <span className="line-through">
                                                {currency(entry.previous_price)}
                                            </span>
                                            {' → '}
                                            <span className="font-semibold text-foreground">
                                                {currency(entry.price)}
                                            </span>
                                        </span>
                                    )}
                                    {entry.change_pct !== null && (
                                        <span
                                            className={`text-xs font-medium ${
                                                entry.change_pct > 0
                                                    ? 'text-red-600 dark:text-red-400'
                                                    : entry.change_pct < 0
                                                      ? 'text-emerald-600 dark:text-emerald-400'
                                                      : 'text-muted-foreground'
                                            }`}
                                        >
                                            {entry.change_pct > 0 ? '+' : ''}
                                            {entry.change_pct.toFixed(2)}%
                                        </span>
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
                        ))
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}

function AuditLogDialog({
    auditLog,
    materials,
    onClose,
}: {
    auditLog: AuditEntry[];
    materials: Material[];
    onClose: () => void;
}) {
    const [filter, setFilter] = useState('all');

    const filtered = useMemo(() => {
        if (filter === 'all') {
            return auditLog;
        }

        return auditLog.filter((entry) => entry.material_id === Number(filter));
    }, [auditLog, filter]);

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Rate Revision & Price Audit Trail</DialogTitle>
                    <DialogDescription>
                        All recorded price changes across the material list,
                        newest first.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex items-center gap-2">
                    <select
                        value={filter}
                        onChange={(event) => setFilter(event.target.value)}
                        className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                    >
                        <option value="all">All materials</option>
                        {materials.map((material) => (
                            <option key={material.id} value={material.id}>
                                {material.code ? `${material.code} · ` : ''}
                                {material.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
                    {filtered.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            No rate revisions logged yet.
                        </p>
                    ) : (
                        filtered.map((entry) => (
                            <div
                                key={entry.id}
                                className="flex flex-col gap-1 rounded-md border bg-accent/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="min-w-0 space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        {entry.code && (
                                            <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                                                {entry.code}
                                            </span>
                                        )}
                                        <span className="truncate text-sm font-semibold">
                                            {entry.material_name}
                                        </span>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        <span className="italic">
                                            {entry.reason}
                                        </span>
                                    </p>
                                    <p className="text-[11px] text-muted-foreground">
                                        {entry.recorded_by
                                            ? `Updated by ${entry.recorded_by} on `
                                            : 'Effective '}
                                        {entry.effective_date}
                                    </p>
                                </div>

                                <div className="shrink-0 text-left font-mono sm:text-right">
                                    <div className="text-xs text-muted-foreground">
                                        {entry.old_price !== null ? (
                                            <>
                                                <span className="line-through">
                                                    {currency(entry.old_price)}
                                                </span>
                                                {' → '}
                                            </>
                                        ) : null}
                                        <span className="text-sm font-bold text-foreground">
                                            {currency(entry.price)}
                                        </span>
                                    </div>
                                    {entry.change_pct !== null && (
                                        <span
                                            className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                                entry.change_pct >= 0
                                                    ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                                                    : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                            }`}
                                        >
                                            {entry.change_pct >= 0 ? '+' : ''}
                                            {entry.change_pct.toFixed(2)}%
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
