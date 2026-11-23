import { Head, Link } from '@inertiajs/react';
import {
    Eye,
    History,
    Plus,
    Search,
    Truck,
    Wrench,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
    EquipmentFormDialog,
    type Equipment,
} from '@/components/equipment/equipment-dialogs';
import { ChangeBadge, RiskBadge } from '@/components/ui/trend-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { currency } from '@/lib/format';
import { show as equipmentShow } from '@/routes/equipment';

export default function EquipmentIndex({ equipment }: { equipment: Equipment[] }) {
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('All Categories');
    const [ownership, setOwnership] = useState('all');
    const [status, setStatus] = useState('all');
    const [dialog, setDialog] = useState<
        | { type: 'create' }
        | { type: 'edit'; equipment: Equipment }
        | { type: 'history'; equipment: Equipment }
        | null
    >(null);

    const categories = useMemo(
        () => [
            'All Categories',
            ...[...new Set(equipment.map((item) => item.category).filter((c): c is string => c !== null))].sort(),
        ],
        [equipment],
    );

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();

        return equipment.filter((item) => {
            const matchesCategory = category === 'All Categories' || item.category === category;
            const matchesOwnership =
                ownership === 'all' || item.ownership_type === ownership;
            const matchesStatus =
                status === 'all' ||
                (status === 'active' && item.status === 'active') ||
                (status === 'inactive' && item.status === 'inactive');
            const matchesSearch =
                !q ||
                item.name.toLowerCase().includes(q) ||
                (item.code ?? '').toLowerCase().includes(q) ||
                (item.brand_model ?? '').toLowerCase().includes(q) ||
                (item.lessor ?? '').toLowerCase().includes(q);

            return matchesCategory && matchesOwnership && matchesStatus && matchesSearch;
        });
    }, [equipment, search, category, ownership, status]);

    const counts = useMemo(
        () => ({
            rented: equipment.filter((item) => item.ownership_type === 'rented').length,
            owned: equipment.filter((item) => item.ownership_type === 'owned').length,
            highRisk: equipment.filter((item) => item.risk_level === 'High').length,
        }),
        [equipment],
    );

    const OwnershipBadge = ({ type }: { type: Equipment['ownership_type'] }) => (
        <span
            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                type === 'rented'
                    ? 'border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                    : 'border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400'
            }`}
        >
            <Truck className="size-2.5" />
            {type === 'rented' ? 'Rented' : 'Owned'}
        </span>
    );

    return (
        <>
            <Head title="Equipment" />

            <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Equipment</h1>
                        <p className="text-sm text-muted-foreground">
                            Plant fleet with rental rate tracking and depreciation for owned units
                        </p>
                    </div>

                    <Button
                        onClick={() => setDialog({ type: 'create' })}
                        className="bg-amber-500 text-slate-950 shadow-sm hover:bg-amber-400"
                    >
                        <Plus className="size-4" />
                        Add Equipment
                    </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Units
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="text-2xl font-semibold">{equipment.length}</span>
                            <Wrench className="size-5 text-muted-foreground dark:text-amber-400" />
                        </CardContent>
                    </Card>

                    <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Rented
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="text-2xl font-semibold text-blue-600 dark:text-blue-400">
                                {counts.rented}
                            </span>
                            <Truck className="size-5 text-blue-600 dark:text-blue-400" />
                        </CardContent>
                    </Card>

                    <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Owned
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="text-2xl font-semibold text-violet-600 dark:text-violet-400">
                                {counts.owned}
                            </span>
                            <Wrench className="size-5 text-violet-600 dark:text-violet-400" />
                        </CardContent>
                    </Card>

                    <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                High Volatility
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="text-2xl font-semibold text-amber-600 dark:text-amber-400">
                                {counts.highRisk}
                            </span>
                            <RiskBadge risk="High" />
                        </CardContent>
                    </Card>
                </div>

                <Card className="dark:bg-slate-800/60 dark:border-slate-700">
                    <CardHeader>
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <CardTitle>Equipment Fleet</CardTitle>

                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                <div className="relative w-full sm:w-64">
                                    <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        type="search"
                                        value={search}
                                        onChange={(event) => setSearch(event.target.value)}
                                        placeholder="Search name, code, brand..."
                                        className="pl-9"
                                    />
                                </div>

                                <select
                                    value={category}
                                    onChange={(event) => setCategory(event.target.value)}
                                    className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs sm:w-44"
                                >
                                    {categories.map((option) => (
                                        <option key={option} value={option}>
                                            {option}
                                        </option>
                                    ))}
                                </select>

                                <select
                                    value={ownership}
                                    onChange={(event) => setOwnership(event.target.value)}
                                    className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs sm:w-32"
                                >
                                    <option value="all">All ownership</option>
                                    <option value="rented">Rented</option>
                                    <option value="owned">Owned</option>
                                </select>

                                <select
                                    value={status}
                                    onChange={(event) => setStatus(event.target.value)}
                                    className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs sm:w-32"
                                >
                                    <option value="all">All statuses</option>
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="px-0 sm:px-6">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-left text-muted-foreground">
                                        <th className="px-4 py-3 font-medium sm:px-6">Code</th>
                                        <th className="px-4 py-3 font-medium">Name & Details</th>
                                        <th className="px-4 py-3 font-medium">Category</th>
                                        <th className="px-4 py-3 font-medium">Type</th>
                                        <th className="px-4 py-3 text-right font-medium">
                                            Current Rate
                                        </th>
                                        <th className="px-4 py-3 text-center font-medium">
                                            Price Trend
                                        </th>
                                        <th className="px-4 py-3 text-right font-medium">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {filtered.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-4 py-10 text-center text-muted-foreground"
                                            >
                                                No equipment match your filters.
                                            </td>
                                        </tr>
                                    ) : (
                                        filtered.map((item) => (
                                            <tr key={item.id} className="hover:bg-accent/50">
                                                <td className="px-4 py-3 font-mono text-sm font-semibold text-amber-600 sm:px-6 dark:text-amber-400">
                                                    {item.code ?? '—'}
                                                </td>

                                                <td className="px-4 py-3">
                                                    <div className="font-medium">{item.name}</div>
                                                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                                                        <RiskBadge risk={item.risk_level} />
                                                        {item.brand_model && (
                                                            <span>{item.brand_model}</span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3">
                                                    {item.category ? (
                                                        <span className="rounded border bg-accent/60 px-2 py-0.5 text-[11px]">
                                                            {item.category}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted-foreground">
                                                            —
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-4 py-3">
                                                    <div className="flex flex-col items-start gap-1">
                                                        <OwnershipBadge type={item.ownership_type} />
                                                        <Badge variant="outline">
                                                            per {item.uom}
                                                        </Badge>
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3 text-right">
                                                    {item.ownership_type === 'rented' ? (
                                                        <>
                                                            <div className="font-mono font-semibold">
                                                                {currency(item.rental_rate ?? 0)}
                                                            </div>
                                                            <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                                                                {item.lessor && (
                                                                    <>
                                                                        <Truck className="size-3" />
                                                                        <span className="max-w-[130px] truncate">
                                                                            {item.lessor}
                                                                        </span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <div className="font-mono font-semibold">
                                                                {item.depreciation
                                                                    ? currency(
                                                                          item.depreciation
                                                                              .book_value,
                                                                      )
                                                                    : '—'}
                                                            </div>
                                                            <div className="text-xs text-muted-foreground">
                                                                book value
                                                            </div>
                                                        </>
                                                    )}
                                                </td>

                                                <td className="px-4 py-3 text-center">
                                                    {item.ownership_type === 'rented' ? (
                                                        <ChangeBadge pct={item.change_pct} />
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 rounded border border-slate-600/50 bg-slate-500/10 px-2 py-0.5 font-mono text-[11px] text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                                                            Depreciating
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="Rate history"
                                                            onClick={() =>
                                                                setDialog({
                                                                    type: 'history',
                                                                    equipment: item,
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
                                                            <Link href={equipmentShow.url(item.id)}>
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
                <EquipmentFormDialog
                    equipment={dialog.type === 'edit' ? dialog.equipment : null}
                    onClose={() => setDialog(null)}
                />
            )}

            {dialog?.type === 'history' && (
                <RateHistoryDialog equipment={dialog.equipment} onClose={() => setDialog(null)} />
            )}
        </>
    );
}

function RateHistoryDialog({
    equipment,
    onClose,
}: {
    equipment: Equipment;
    onClose: () => void;
}) {
    const history = equipment.rate_history;

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Rate History</DialogTitle>
                    <DialogDescription>
                        {equipment.name} — {history.length} recorded rate{' '}
                        {history.length === 1 ? 'entry' : 'entries'}
                    </DialogDescription>
                </DialogHeader>

                <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
                    {history.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            No rate history recorded yet.
                        </p>
                    ) : (
                        history.map((entry) => (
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
                                    {entry.previous_rate !== null && (
                                        <span className="font-mono text-xs text-muted-foreground">
                                            <span className="line-through">
                                                {currency(entry.previous_rate)}
                                            </span>
                                            {' → '}
                                            <span className="font-semibold text-foreground">
                                                {currency(entry.rate)}
                                            </span>
                                        </span>
                                    )}
                                    {entry.change_pct !== null && (
                                        <ChangeBadge pct={entry.change_pct} />
                                    )}
                                </div>
                                {(entry.fuel_rate_per_hour !== null ||
                                    entry.maintenance_rate_per_hour !== null) && (
                                    <p className="text-xs text-muted-foreground">
                                        Fuel {currency(entry.fuel_rate_per_hour ?? 0)}/hr · Maint.{' '}
                                        {currency(entry.maintenance_rate_per_hour ?? 0)}/hr
                                    </p>
                                )}
                                <p className="text-sm text-muted-foreground">{entry.reason}</p>
                                <p className="text-xs text-muted-foreground">
                                    Effective {entry.effective_date}
                                    {entry.recorded_by ? ` · ${entry.recorded_by}` : ''}
                                </p>
                            </div>
                        ))
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
