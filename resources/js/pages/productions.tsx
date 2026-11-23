import { Head, Link } from '@inertiajs/react';
import {
    Eye,
    FileCheck2,
    FilePenLine,
    Package,
    Plus,
    Search,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    SlidersHorizontal,
    Layers,
    TrendingUp,
    CheckCircle2,
    Clock,
    FileSpreadsheet
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
    CreateProductionDialog,
    currency,
} from '@/components/production/production-dialogs';
import type { PickerItem, Production } from '@/components/production/production-dialogs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { show as productionShow } from '@/routes/productions';

export default function ProductionsIndex({
    productions,
    materials,
    labor,
    equipment,
    subProductions,
}: {
    productions: Production[];
    materials: PickerItem[];
    labor: PickerItem[];
    equipment: PickerItem[];
    subProductions: PickerItem[];
}) {
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    // Sorting state
    const [sortField, setSortField] = useState('name');
    const [sortDirection, setSortDirection] = useState('asc');

    // Handle sort toggle
    const handleSort = (field) => {
        if (sortField === field) {
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    };

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();

        const result = productions.filter((item) => {
            const matchesStatus =
            status === 'all' ||
            (status === 'draft' && item.status === 'draft') ||
            (status === 'finalized' && item.status === 'finalized');
            const matchesSearch =
            !q ||
            item.name.toLowerCase().includes(q) ||
            item.code.toLowerCase().includes(q);

            return matchesStatus && matchesSearch;
        });

        // Sort items
        return result.sort((a, b) => {
            let aVal = a[sortField];
            let bVal = b[sortField];

            if (typeof aVal === 'string') {
                aVal = aVal.toLowerCase();
                bVal = bVal.toLowerCase();
            }

            if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
            if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
            return 0;
        });
    }, [productions, search, status, sortField, sortDirection]);

    const draftCount = useMemo(
        () => productions.filter((item) => item.status === 'draft').length,
                               [productions],
    );
    const finalizedCount = useMemo(
        () => productions.filter((item) => item.status === 'finalized').length,
                                   [productions],
    );
    const combinedTotal = useMemo(
        () => productions.reduce((sum, item) => sum + item.total_cost, 0),
                                  [productions],
    );

    const averageMargin = useMemo(() => {
        if (productions.length === 0) return 0;
        const totalMargin = productions.reduce((sum, item) => sum + (item.margin_pct || 0), 0);
        return totalMargin / productions.length;
    }, [productions]);

    return (
        <>
        <Head title="Production Build-ups" />

        <div className="flex flex-col gap-8 pb-12">
        {/* Header Section */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 sm:p-8 backdrop-blur-xl">
        <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none dark:bg-amber-500/5" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
        <div className="flex items-center gap-2">
        <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
        <span className="text-xs font-semibold tracking-wider uppercase text-amber-600 dark:text-amber-400">
        Estimation & Estimating Hub
        </span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
        Production Rate Build-ups
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
        Construct precise composite rates combining dynamic materials, specialized labor, heavy equipment, and sub-productions with automated margin calculations.
        </p>
        </div>

        <Button
        onClick={() => setIsCreateOpen(true)}
        size="lg"
        className="bg-amber-500 text-slate-950 font-semibold shadow-md hover:bg-amber-400 transition-all active:scale-95 duration-200 gap-2 shrink-0"
        >
        <Plus className="size-5" />
        Add Production Item
        </Button>
        </div>
        </div>

        {/* KPI Metrics Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="group relative overflow-hidden border-slate-200/80 bg-white/80 shadow-xs transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900/55 backdrop-blur-xs">
        <div className="absolute top-0 left-0 h-1 w-full bg-slate-400 dark:bg-slate-600" />
        <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-semibold tracking-wide uppercase text-slate-500 dark:text-slate-400">
        Total Build-ups
        </CardTitle>
        <div className="rounded-xl bg-slate-100 p-2 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 transition-transform group-hover:scale-110">
        <Package className="size-4" />
        </div>
        </CardHeader>
        <CardContent>
        <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
        {productions.length}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
        <Layers className="size-3 text-amber-500" /> Active rate matrices
        </p>
        </CardContent>
        </Card>

        <Card className="group relative overflow-hidden border-slate-200/80 bg-white/80 shadow-xs transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900/55 backdrop-blur-xs">
        <div className="absolute top-0 left-0 h-1 w-full bg-amber-500" />
        <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-semibold tracking-wide uppercase text-slate-500 dark:text-slate-400">
        Draft Items
        </CardTitle>
        <div className="rounded-xl bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400 transition-transform group-hover:scale-110">
        <Clock className="size-4" />
        </div>
        </CardHeader>
        <CardContent>
        <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{draftCount}</div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
        Pending final review
        </p>
        </CardContent>
        </Card>

        <Card className="group relative overflow-hidden border-slate-200/80 bg-white/80 shadow-xs transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900/55 backdrop-blur-xs">
        <div className="absolute top-0 left-0 h-1 w-full bg-emerald-500" />
        <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-semibold tracking-wide uppercase text-slate-500 dark:text-slate-400">
        Finalized Rates
        </CardTitle>
        <div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400 transition-transform group-hover:scale-110">
        <CheckCircle2 className="size-4" />
        </div>
        </CardHeader>
        <CardContent>
        <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{finalizedCount}</div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
        Approved for estimation
        </p>
        </CardContent>
        </Card>

        <Card className="group relative overflow-hidden border-slate-200/80 bg-white/80 shadow-xs transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900/55 backdrop-blur-xs">
        <div className="absolute top-0 left-0 h-1 w-full bg-blue-500" />
        <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-semibold tracking-wide uppercase text-slate-500 dark:text-slate-400">
        Combined Value
        </CardTitle>
        <div className="rounded-xl bg-blue-500/10 p-2 text-blue-600 dark:text-blue-400 transition-transform group-hover:scale-110">
        <TrendingUp className="size-4" />
        </div>
        </CardHeader>
        <CardContent>
        <div className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 truncate">
        {currency(combinedTotal)}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
        Avg. Margin: <span className="font-semibold text-emerald-600 dark:text-emerald-400">{averageMargin.toFixed(1)}%</span>
        </p>
        </CardContent>
        </Card>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center justify-between bg-white/60 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs backdrop-blur-xs">
        <div className="flex flex-1 items-center gap-3">
        <div className="relative flex-1 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" />
        <Input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search by item name or code reference…"
        className="pl-9 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 h-10 shadow-2xs"
        />
        </div>
        {search && (
            <Button
            variant="ghost"
            size="sm"
            onClick={() => setSearch('')}
            className="text-xs text-slate-500 h-10"
            >
            Clear
            </Button>
        )}
        </div>

        <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
        <SlidersHorizontal className="size-3.5" />
        <span>Filter Status:</span>
        </div>
        <select
        value={status}
        onChange={(event) => setStatus(event.target.value)}
        className="h-10 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 shadow-2xs outline-none focus-visible:border-amber-500 focus-visible:ring-2 focus-visible:ring-amber-500/20 cursor-pointer"
        >
        <option value="all">All Statuses ({productions.length})</option>
        <option value="draft">Draft ({draftCount})</option>
        <option value="finalized">Finalized ({finalizedCount})</option>
        </select>
        </div>
        </div>

        {/* Modern Data Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
        <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
        <thead>
        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 text-left text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
        <th className="px-5 py-4 cursor-pointer hover:text-amber-600 dark:hover:text-amber-400 transition-colors" onClick={() => handleSort('name')}>
        <div className="flex items-center gap-1.5">
        Item & Code Reference
        {sortField === 'name' ? (
            sortDirection === 'asc' ? <ArrowUp className="size-3.5 text-amber-500" /> : <ArrowDown className="size-3.5 text-amber-500" />
        ) : (
            <ArrowUpDown className="size-3.5 opacity-40" />
        )}
        </div>
        </th>
        <th className="px-5 py-4 cursor-pointer hover:text-amber-600 dark:hover:text-amber-400 transition-colors" onClick={() => handleSort('unit_rate')}>
        <div className="flex items-center gap-1.5">
        Unit Rate
        {sortField === 'unit_rate' ? (
            sortDirection === 'asc' ? <ArrowUp className="size-3.5 text-amber-500" /> : <ArrowDown className="size-3.5 text-amber-500" />
        ) : (
            <ArrowUpDown className="size-3.5 opacity-40" />
        )}
        </div>
        </th>
        <th className="px-5 py-4 cursor-pointer hover:text-amber-600 dark:hover:text-amber-400 transition-colors" onClick={() => handleSort('quantity')}>
        <div className="flex items-center gap-1.5">
        Qty & UOM
        {sortField === 'quantity' ? (
            sortDirection === 'asc' ? <ArrowUp className="size-3.5 text-amber-500" /> : <ArrowDown className="size-3.5 text-amber-500" />
        ) : (
            <ArrowUpDown className="size-3.5 opacity-40" />
        )}
        </div>
        </th>
        <th className="px-5 py-4 cursor-pointer hover:text-amber-600 dark:hover:text-amber-400 transition-colors" onClick={() => handleSort('total_cost')}>
        <div className="flex items-center gap-1.5">
        Total Cost
        {sortField === 'total_cost' ? (
            sortDirection === 'asc' ? <ArrowUp className="size-3.5 text-amber-500" /> : <ArrowDown className="size-3.5 text-amber-500" />
        ) : (
            <ArrowUpDown className="size-3.5 opacity-40" />
        )}
        </div>
        </th>
        <th className="px-5 py-4 cursor-pointer hover:text-amber-600 dark:hover:text-amber-400 transition-colors" onClick={() => handleSort('margin_pct')}>
        <div className="flex items-center gap-1.5">
        Margin
        {sortField === 'margin_pct' ? (
            sortDirection === 'asc' ? <ArrowUp className="size-3.5 text-amber-500" /> : <ArrowDown className="size-3.5 text-amber-500" />
        ) : (
            <ArrowUpDown className="size-3.5 opacity-40" />
        )}
        </div>
        </th>
        <th className="px-5 py-4 cursor-pointer hover:text-amber-600 dark:hover:text-amber-400 transition-colors" onClick={() => handleSort('status')}>
        <div className="flex items-center gap-1.5">
        Status
        {sortField === 'status' ? (
            sortDirection === 'asc' ? <ArrowUp className="size-3.5 text-amber-500" /> : <ArrowDown className="size-3.5 text-amber-500" />
        ) : (
            <ArrowUpDown className="size-3.5 opacity-40" />
        )}
        </div>
        </th>
        <th className="px-5 py-4 text-right font-medium">Actions</th>
        </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
        {filtered.length === 0 ? (
            <tr>
            <td
            colSpan={7}
            className="px-5 py-16 text-center"
            >
            <div className="mx-auto flex max-w-sm flex-col items-center justify-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            <FileSpreadsheet className="size-6" />
            </div>
            <div className="space-y-1">
            <p className="font-semibold text-slate-800 dark:text-slate-200">No production items found</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
            {search || status !== 'all'
                ? "Try adjusting your search query or status filter criteria."
                : "Get started by creating your first composite rate build-up."}
                </p>
                </div>
                {(!search && status === 'all') && (
                    <Button
                    onClick={() => setIsCreateOpen(true)}
                    size="sm"
                    className="mt-2 bg-amber-500 text-slate-950 font-medium hover:bg-amber-400"
                    >
                    <Plus className="size-4 mr-1.5" />
                    Create Build-up
                    </Button>
                )}
                </div>
                </td>
                </tr>
        ) : (
            filtered.map((item, index) => (
                <tr
                key={item.id}
                className="group transition-colors hover:bg-slate-50/75 dark:hover:bg-slate-800/30"
                >
                <td className="px-5 py-4">
                <div className="flex flex-col gap-0.5">
                <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md w-fit">
                {item.code}
                </span>
                <span className="font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {item.name}
                </span>
                </div>
                </td>
                <td className="px-5 py-4 font-mono text-slate-700 dark:text-slate-300">
                <div className="font-medium">
                {currency(item.unit_rate)}
                <span className="ml-1 text-xs text-slate-400 dark:text-slate-500 font-normal">
                / {item.uom}
                </span>
                </div>
                </td>
                <td className="px-5 py-4 text-slate-700 dark:text-slate-300">
                <span className="font-medium">{item.quantity.toLocaleString()}</span>
                <span className="ml-1 text-xs text-slate-400 dark:text-slate-500">{item.uom}</span>
                </td>
                <td className="px-5 py-4 font-mono font-bold text-slate-900 dark:text-slate-100">
                {currency(item.total_cost)}
                </td>
                <td className="px-5 py-4">
                <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {item.margin_pct.toFixed(1)}%
                </div>
                </td>
                <td className="px-5 py-4">
                <StatusBadge status={item.status} />
                </td>
                <td className="px-5 py-4 text-right">
                <Button
                variant="ghost"
                size="sm"
                asChild
                className="opacity-80 group-hover:opacity-100 transition-opacity hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400"
                >
                <Link href={productionShow.url(item.id)}>
                <Eye className="size-4 mr-1" />
                View Details
                </Link>
                </Button>
                </td>
                </tr>
            ))
        )}
        </tbody>
        </table>
        </div>

        {/* Table Footer info */}
        <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
        <span>Showing <strong>{filtered.length}</strong> of <strong>{productions.length}</strong> production rate build-ups</span>
        <span>Laravel Inertia Engine Connected</span>
        </div>
        </div>
        </div>

        {/* Create Dialog Modal */}
        {isCreateOpen && (
            <CreateProductionDialog
            onClose={() => setIsCreateOpen(false)}
            materials={materials}
            labor={labor}
            equipment={equipment}
            subProductions={subProductions}
            />
        )}
        </>
    );
}

function StatusBadge({ status }: { status: string }) {
    const isFinalized = status === 'finalized';
    return (
        <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
            isFinalized
            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
            : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20'
        }`}
        >
        <span className={`size-1.5 rounded-full ${isFinalized ? 'bg-emerald-500' : 'bg-amber-500'}`} />
        {isFinalized ? 'Finalized' : 'Draft'}
        </span>
    );
}
