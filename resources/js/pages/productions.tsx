import { Head, router } from '@inertiajs/react';
import {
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
    FileSpreadsheet,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
    CreateProductionDialog,
    currency,
} from '@/components/production/production-dialogs';
import type {
    PickerItem,
    Production,
} from '@/components/production/production-dialogs';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    index as productionsIndex,
    show as productionShow,
} from '@/routes/productions';

type IndexType = 'all' | 'product' | 'mix_design';

const TABS: { key: IndexType; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'product', label: 'Products' },
    { key: 'mix_design', label: 'Mix Designs' },
];

/** The mix design register — exactly these seven columns. */
const REGISTER_COLUMNS: { key: string; label: string; numeric?: boolean }[] = [
    { key: 'firm_name', label: 'Firm name / Batching name' },
    { key: 'grade', label: 'Class' },
    { key: 'cement_type', label: 'Cement type' },
    { key: 'cement_brand', label: 'Cement brand' },
    { key: 'trial_no', label: 'Trial No.', numeric: true },
    { key: 'designation_year', label: 'Designation Year', numeric: true },
    { key: 'code', label: 'Mix Design ID' },
];

const normalize = (value: unknown): string | number =>
    value === null || value === undefined
        ? ''
        : typeof value === 'string'
          ? value.toLowerCase()
          : (value as string | number);

export default function ProductionsIndex({
    productions,
    type = 'all',
    materials,
    labor,
    equipment,
    subProductions,
}: {
    productions: Production[];
    type?: IndexType;
    materials: PickerItem[];
    labor: PickerItem[];
    equipment: PickerItem[];
    subProductions: PickerItem[];
}) {
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    const [sortField, setSortField] = useState('name');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

    const isRegister = type === 'mix_design';

    const handleSort = (field: string) => {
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
                item.code.toLowerCase().includes(q) ||
                (item.firm_name ?? '').toLowerCase().includes(q);

            return matchesStatus && matchesSearch;
        });

        return result.sort((a, b) => {
            const aVal = normalize(
                (a as unknown as Record<string, unknown>)[sortField],
            );
            const bVal = normalize(
                (b as unknown as Record<string, unknown>)[sortField],
            );

            if (typeof aVal === 'number' && typeof bVal === 'number') {
                return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
            }

            if (aVal < bVal) {
                return sortDirection === 'asc' ? -1 : 1;
            }

            if (aVal > bVal) {
                return sortDirection === 'asc' ? 1 : -1;
            }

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
        () => productions.reduce((sum, item) => sum + item.unit_cost, 0),
        [productions],
    );

    const averageMargin = useMemo(() => {
        if (productions.length === 0) {
            return 0;
        }

        const totalMargin = productions.reduce(
            (sum, item) => sum + (item.margin_pct || 0),
            0,
        );

        return totalMargin / productions.length;
    }, [productions]);

    /** Whole row navigates; a click on a real link is left alone. */
    const navigate = (event: React.MouseEvent, production: Production) => {
        if ((event.target as HTMLElement).closest('a')) {
            return;
        }

        router.visit(productionShow.url(production.id));
    };

    const SortIcon = ({ field }: { field: string }) =>
        sortField === field ? (
            sortDirection === 'asc' ? (
                <ArrowUp className="size-3.5 text-amber-500" />
            ) : (
                <ArrowDown className="size-3.5 text-amber-500" />
            )
        ) : (
            <ArrowUpDown className="size-3.5 opacity-40" />
        );

    return (
        <>
            <Head
                title={
                    isRegister ? 'Mix Design Register' : 'Production Build-ups'
                }
            />

            <div className="flex flex-col gap-8 pb-12">
                {/* Header Section */}
                <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs backdrop-blur-xl sm:p-8 dark:border-slate-800 dark:bg-slate-900/60">
                    <div className="pointer-events-none absolute -top-10 -right-10 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl dark:bg-amber-500/5" />

                    <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <span className="flex h-2 w-2 animate-pulse rounded-full bg-amber-500" />
                                <span className="text-xs font-semibold tracking-wider text-amber-600 uppercase dark:text-amber-400">
                                    {isRegister
                                        ? 'Laboratory & Mix Register'
                                        : 'Estimation & Estimating Hub'}
                                </span>
                            </div>
                            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                                {isRegister
                                    ? 'Mix Design Register'
                                    : 'Production Rate Build-ups'}
                            </h1>
                            <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-400">
                                {isRegister
                                    ? 'Every designated concrete mix: firm, class, cement details, trial number and designation year, with live proportions and compliance checks.'
                                    : 'Construct precise composite rates combining dynamic materials, specialized labor, heavy equipment, and sub-productions with automated margin calculations.'}
                            </p>
                        </div>

                        <Button
                            onClick={() => setIsCreateOpen(true)}
                            size="lg"
                            className="shrink-0 gap-2 bg-amber-500 font-semibold text-slate-950 shadow-md transition-all duration-200 hover:bg-amber-400 active:scale-95"
                        >
                            <Plus className="size-5" />
                            {isRegister
                                ? 'Add Mix Design'
                                : 'Add Production Item'}
                        </Button>
                    </div>
                </div>

                {/* Type tabs */}
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white/60 p-2 shadow-2xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/40">
                    {TABS.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() =>
                                router.get(
                                    productionsIndex.url(),
                                    tab.key === 'all' ? {} : { type: tab.key },
                                )
                            }
                            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                                type === tab.key
                                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* KPI Metrics Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="group relative overflow-hidden border-slate-200/80 bg-white/80 shadow-xs backdrop-blur-xs transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900/55">
                        <div className="absolute top-0 left-0 h-1 w-full bg-slate-400 dark:bg-slate-600" />
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                                {isRegister ? 'Mix Designs' : 'Total Build-ups'}
                            </CardTitle>
                            <div className="rounded-xl bg-slate-100 p-2 text-slate-700 transition-transform group-hover:scale-110 dark:bg-slate-800/80 dark:text-slate-300">
                                <Package className="size-4" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                                {productions.length}
                            </div>
                            <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                                <Layers className="size-3 text-amber-500" />{' '}
                                {isRegister
                                    ? 'Designated mixes'
                                    : 'Active rate matrices'}
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="group relative overflow-hidden border-slate-200/80 bg-white/80 shadow-xs backdrop-blur-xs transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900/55">
                        <div className="absolute top-0 left-0 h-1 w-full bg-amber-500" />
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                                Draft Items
                            </CardTitle>
                            <div className="rounded-xl bg-amber-500/10 p-2 text-amber-600 transition-transform group-hover:scale-110 dark:text-amber-400">
                                <Clock className="size-4" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                                {draftCount}
                            </div>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                Pending final review
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="group relative overflow-hidden border-slate-200/80 bg-white/80 shadow-xs backdrop-blur-xs transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900/55">
                        <div className="absolute top-0 left-0 h-1 w-full bg-emerald-500" />
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                                {isRegister ? 'Designated' : 'Finalized Rates'}
                            </CardTitle>
                            <div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-600 transition-transform group-hover:scale-110 dark:text-emerald-400">
                                <CheckCircle2 className="size-4" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                                {finalizedCount}
                            </div>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {isRegister
                                    ? 'Approved for use'
                                    : 'Approved for estimation'}
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="group relative overflow-hidden border-slate-200/80 bg-white/80 shadow-xs backdrop-blur-xs transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900/55">
                        <div className="absolute top-0 left-0 h-1 w-full bg-blue-500" />
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                                Combined Value
                            </CardTitle>
                            <div className="rounded-xl bg-blue-500/10 p-2 text-blue-600 transition-transform group-hover:scale-110 dark:text-blue-400">
                                <TrendingUp className="size-4" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="truncate font-mono text-xl font-bold text-slate-900 dark:text-slate-100">
                                {currency(combinedTotal)}
                            </div>
                            <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                                Avg. Margin:{' '}
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                    {averageMargin.toFixed(1)}%
                                </span>
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Search & Filter Toolbar */}
                <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white/60 p-4 shadow-2xs backdrop-blur-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900/40">
                    <div className="flex flex-1 items-center gap-3">
                        <div className="relative max-w-md flex-1">
                            <Search className="pointer-events-none absolute top-3 left-3 size-4 text-slate-400" />
                            <Input
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder={
                                    isRegister
                                        ? 'Search by mix ID, firm name or class…'
                                        : 'Search by item name or code reference…'
                                }
                                className="h-10 border-slate-200 bg-white pl-9 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                            />
                        </div>
                        {search && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSearch('')}
                                className="h-10 text-xs text-slate-500"
                            >
                                Clear
                            </Button>
                        )}
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                            <SlidersHorizontal className="size-3.5" />
                            <span>Filter Status:</span>
                        </div>
                        <select
                            value={status}
                            onChange={(event) => setStatus(event.target.value)}
                            className="h-10 cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-2xs outline-none focus-visible:border-amber-500 focus-visible:ring-2 focus-visible:ring-amber-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <option value="all">
                                All Statuses ({productions.length})
                            </option>
                            <option value="draft">Draft ({draftCount})</option>
                            <option value="finalized">
                                Finalized ({finalizedCount})
                            </option>
                        </select>
                    </div>
                </div>

                {/* Data Table */}
                <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/80 text-left text-xs font-semibold tracking-wider text-slate-600 uppercase dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                                    {(isRegister
                                        ? REGISTER_COLUMNS
                                        : [
                                              {
                                                  key: 'name',
                                                  label: 'Item & Code Reference',
                                              },
                                              {
                                                  key: 'unit_rate',
                                                  label: 'Unit Rate',
                                                  numeric: true,
                                              },
                                              {
                                                  key: 'total_cost',
                                                  label: 'Total Cost',
                                                  numeric: true,
                                              },
                                              {
                                                  key: 'margin_pct',
                                                  label: 'Margin',
                                                  numeric: true,
                                              },
                                              {
                                                  key: 'status',
                                                  label: 'Status',
                                              },
                                          ]
                                    ).map((column) => (
                                        <th
                                            key={column.key}
                                            onClick={() =>
                                                handleSort(column.key)
                                            }
                                            className={`cursor-pointer px-5 py-4 transition-colors hover:text-amber-600 dark:hover:text-amber-400 ${
                                                column.numeric
                                                    ? 'text-right'
                                                    : ''
                                            }`}
                                        >
                                            <div
                                                className={`flex items-center gap-1.5 ${
                                                    column.numeric
                                                        ? 'justify-end'
                                                        : ''
                                                }`}
                                            >
                                                {column.label}
                                                <SortIcon field={column.key} />
                                            </div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                                {filtered.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={isRegister ? 7 : 5}
                                            className="px-5 py-16 text-center"
                                        >
                                            <div className="mx-auto flex max-w-sm flex-col items-center justify-center space-y-3">
                                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                                                    <FileSpreadsheet className="size-6" />
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                                                        {isRegister
                                                            ? 'No mix designs found'
                                                            : 'No production items found'}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {search ||
                                                        status !== 'all'
                                                            ? 'Try adjusting your search query or status filter criteria.'
                                                            : isRegister
                                                              ? 'Get started by recording your first mix design.'
                                                              : 'Get started by creating your first composite rate build-up.'}
                                                    </p>
                                                </div>
                                                {!search &&
                                                    status === 'all' && (
                                                        <Button
                                                            onClick={() =>
                                                                setIsCreateOpen(
                                                                    true,
                                                                )
                                                            }
                                                            size="sm"
                                                            className="mt-2 bg-amber-500 font-medium text-slate-950 hover:bg-amber-400"
                                                        >
                                                            <Plus className="mr-1.5 size-4" />
                                                            {isRegister
                                                                ? 'Create Mix Design'
                                                                : 'Create Build-up'}
                                                        </Button>
                                                    )}
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    filtered.map((item) =>
                                        isRegister ? (
                                            <RegisterRow
                                                key={item.id}
                                                item={item}
                                                onNavigate={navigate}
                                            />
                                        ) : (
                                            <ProductRow
                                                key={item.id}
                                                item={item}
                                                showTypeBadge={type === 'all'}
                                                onNavigate={navigate}
                                            />
                                        ),
                                    )
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/50 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/30 dark:text-slate-400">
                        <span>
                            Showing <strong>{filtered.length}</strong> of{' '}
                            <strong>{productions.length}</strong>{' '}
                            {isRegister
                                ? 'mix designs'
                                : 'production rate build-ups'}
                        </span>
                        <span>Laravel Inertia Engine Connected</span>
                    </div>
                </div>
            </div>

            {isCreateOpen && (
                <CreateProductionDialog
                    onClose={() => setIsCreateOpen(false)}
                    materials={materials}
                    labor={labor}
                    equipment={equipment}
                    subProductions={subProductions}
                    initialType={isRegister ? 'mix_design' : 'product'}
                />
            )}
        </>
    );
}

function RegisterRow({
    item,
    onNavigate,
}: {
    item: Production;
    onNavigate: (event: React.MouseEvent, item: Production) => void;
}) {
    const cells: { value: React.ReactNode; numeric?: boolean }[] = [
        { value: item.firm_name ?? '—' },
        { value: item.grade ?? '—' },
        { value: item.cement_type ?? '—' },
        { value: item.cement_brand ?? '—' },
        { value: item.trial_no ?? '—', numeric: true },
        { value: item.designation_year ?? '—', numeric: true },
        {
            value: (
                <span className="rounded-md bg-violet-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-violet-600 dark:text-violet-400">
                    {item.code}
                </span>
            ),
        },
    ];

    return (
        <tr
            onClick={(event) => onNavigate(event, item)}
            className="group cursor-pointer transition-colors hover:bg-slate-50/75 dark:hover:bg-slate-800/30"
            title={`Open ${item.code}`}
        >
            {cells.map((cell, index) => (
                <td
                    key={index}
                    className={`px-5 py-4 ${
                        cell.numeric
                            ? 'text-right font-mono text-slate-700 dark:text-slate-300'
                            : 'text-slate-700 dark:text-slate-300'
                    }`}
                >
                    {cell.value}
                </td>
            ))}
        </tr>
    );
}

function ProductRow({
    item,
    showTypeBadge,
    onNavigate,
}: {
    item: Production;
    showTypeBadge: boolean;
    onNavigate: (event: React.MouseEvent, item: Production) => void;
}) {
    return (
        <tr
            onClick={(event) => onNavigate(event, item)}
            className="group cursor-pointer transition-colors hover:bg-slate-50/75 dark:hover:bg-slate-800/30"
            title={`Open ${item.name}`}
        >
            <td className="px-5 py-4">
                <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                        <span className="w-fit rounded-md bg-amber-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-amber-600 dark:text-amber-400">
                            {item.code}
                        </span>
                        {showTypeBadge && (
                            <span
                                className={`w-fit rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                    item.type === 'mix_design'
                                        ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
                                        : 'bg-slate-500/10 text-slate-600 dark:text-slate-400'
                                }`}
                            >
                                {item.type === 'mix_design' ? 'Mix' : 'Product'}
                            </span>
                        )}
                    </div>
                    <span className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                        {item.name}
                    </span>
                </div>
            </td>
            <td className="px-5 py-4 text-right font-mono text-slate-700 dark:text-slate-300">
                <div className="font-medium">
                    {currency(item.unit_rate)}
                    <span className="ml-1 text-xs font-normal text-slate-400 dark:text-slate-500">
                        / {item.uom}
                    </span>
                </div>
            </td>
            <td className="px-5 py-4 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                {currency(item.unit_cost)}
            </td>
            <td className="px-5 py-4 text-right">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {item.margin_pct.toFixed(1)}%
                </span>
            </td>
            <td className="px-5 py-4">
                <StatusBadge status={item.status} />
            </td>
        </tr>
    );
}

function StatusBadge({ status }: { status: string }) {
    const isFinalized = status === 'finalized';

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium ${
                isFinalized
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
            }`}
        >
            <span
                className={`size-1.5 rounded-full ${
                    isFinalized ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
            />
            {isFinalized ? 'Finalized' : 'Draft'}
        </span>
    );
}
