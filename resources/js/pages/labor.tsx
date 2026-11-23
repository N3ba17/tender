import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    DollarSign,
    Eye,
    History,
    Plus,
    Search,
    Sliders,
    Users,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
    ChangeBadge,
    currency,
    LaborFormDialog,
    RiskBadge,
} from '@/components/labor/labor-dialogs';
import type { Labor } from '@/components/labor/labor-dialogs';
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
import { show as laborShow } from '@/routes/labor';

export default function LaborIndex({ labor }: { labor: Labor[] }) {
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('All Categories');
    const [status, setStatus] = useState('all');
    const [dialog, setDialog] = useState<
        | { type: 'create' }
        | { type: 'edit'; labor: Labor }
        | { type: 'history'; labor: Labor }
        | null
    >(null);

    const categories = useMemo(
        () => [
            'All Categories',
            ...[
                ...new Set(labor.map((item) => item.category).filter((category): category is string => category !== null)),
            ].sort(),
        ],
        [labor],
    );

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();

        return labor.filter((item) => {
            const matchesCategory = category === 'All Categories' || item.category === category;
            const matchesStatus =
                status === 'all' ||
                (status === 'active' && item.status === 'active') ||
                (status === 'inactive' && item.status === 'inactive');
            const matchesSearch =
                !q ||
                item.name.toLowerCase().includes(q) ||
                (item.code ?? '').toLowerCase().includes(q);

            return matchesCategory && matchesStatus && matchesSearch;
        });
    }, [labor, search, category, status]);

    const highRisk = useMemo(
        () => labor.filter((item) => item.risk_level === 'High').length,
        [labor],
    );

    const adjusted = useMemo(
        () => labor.filter((item) => item.change_pct !== null).length,
        [labor],
    );

    return (
        <>
            <Head title="Labor" />

            <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Labor</h1>
                        <p className="text-sm text-muted-foreground">
                            Labor rate master list with full rate-change history
                        </p>
                    </div>

                    <Button
                        onClick={() => setDialog({ type: 'create' })}
                        className="bg-amber-500 text-slate-950 shadow-sm hover:bg-amber-400"
                    >
                        <Plus className="size-4" />
                        Add Labor Role
                    </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Roles
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="text-2xl font-semibold">{labor.length}</span>
                            <Users className="size-5 text-muted-foreground dark:text-amber-400" />
                        </CardContent>
                    </Card>

                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                High Volatility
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
                                Rate Revisions
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between">
                            <span className="text-2xl font-semibold">
                                {labor.reduce((total, item) => total + item.rate_history.length, 0)}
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
                            <span className="text-2xl font-semibold">{adjusted}</span>
                            <DollarSign className="size-5 text-muted-foreground dark:text-amber-400" />
                        </CardContent>
                    </Card>
                </div>

                <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                    <CardHeader>
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <CardTitle>Labor Rate List</CardTitle>

                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                <div className="relative w-full sm:w-72">
                                    <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        type="search"
                                        value={search}
                                        onChange={(event) => setSearch(event.target.value)}
                                        placeholder="Search name, code..."
                                        className="pl-9"
                                    />
                                </div>

                                <select
                                    value={category}
                                    onChange={(event) => setCategory(event.target.value)}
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
                                    onChange={(event) => setStatus(event.target.value)}
                                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs sm:w-32"
                                >
                                    <option value="all">All statuses</option>
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>
                            </div>

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setDialog({ type: 'bulk' })}
                            >
                                <Sliders className="size-4 text-emerald-600 dark:text-emerald-400" />
                                Bulk Adjustment
                            </Button>
                        </div>
                    </CardHeader>

                    <CardContent className="px-0 sm:px-6">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-left text-muted-foreground">
                                        <th className="px-4 py-3 font-medium sm:px-6">Code</th>
                                        <th className="px-4 py-3 font-medium">Role</th>
                                        <th className="px-4 py-3 font-medium">Category</th>
                                        <th className="px-4 py-3 font-medium">Basis</th>
                                        <th className="px-4 py-3 text-right font-medium">
                                            Current Rate
                                        </th>
                                        <th className="px-4 py-3 text-center font-medium">
                                            Rate Trend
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
                                                No labor roles match your filters.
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
                                                    <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                                                        <RiskBadge risk={item.risk_level} />
                                                        <Badge variant="outline">
                                                            {item.status === 'active'
                                                                ? 'Active'
                                                                : 'Inactive'}
                                                        </Badge>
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

                                                <td className="px-4 py-3 text-muted-foreground">
                                                    <Badge variant="outline">per {item.uom}</Badge>
                                                </td>

                                                <td className="px-4 py-3 text-right">
                                                    <div className="font-mono font-semibold">
                                                        {currency(item.current_rate)}
                                                        <span className="ml-1 text-xs font-normal text-muted-foreground">
                                                            / {item.uom.toLowerCase()}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3 text-center">
                                                    <ChangeBadge pct={item.change_pct} />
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
                                                                    labor: item,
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
                                                            <Link href={laborShow.url(item.id)}>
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
                <LaborFormDialog
                    labor={dialog.type === 'edit' ? dialog.labor : null}
                    categories={categories.filter((option) => option !== 'All Categories')}
                    onClose={() => setDialog(null)}
                />
            )}

            {dialog?.type === 'history' && (
                <HistoryDialog labor={dialog.labor} onClose={() => setDialog(null)} />
            )}
        </>
    );
}

function HistoryDialog({ labor, onClose }: { labor: Labor; onClose: () => void }) {
    const history = labor.rate_history;

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Rate History</DialogTitle>
                    <DialogDescription>
                        {labor.name} — {history.length} recorded rate{' '}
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
                                        {currency(entry.rate)}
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
