import { Head, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Package,
    Users,
    Wrench,
    Search,
    Plus,
    Trash2,
    Sparkles,
    CheckCircle2,
    Filter,
    Check,
    Layers,
    Percent,
    X,
    ArrowUpRight,
    ArrowDownRight,
    RotateCcw,
    Send,
} from 'lucide-react';
import React, { useState, useMemo } from 'react';

type ResourceItem = {
    id: number;
    name: string;
    code: string;
    category: string | null;
    uom: string;
    current_price: number;
};

type SelectedItem = {
    resource_type: 'material' | 'labor' | 'equipment';
    resource_id: number;
    name: string;
    code: string;
    uom: string;
    category: string | null;
    current_price: number;
    proposed_price: string;
    reason: string;
};

const REASON_PRESETS = [
    'Supplier Price Escalation',
    'Market Inflation Adjustment',
    'Specification Upgrade',
    'Emergency Procurement',
    'Fuel / Logistics Surcharge',
    'Contract Rate Indexation',
];

const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
    }).format(val || 0);

export default function PriceRequestCreate({
    materials,
    labor,
    equipment,
}: {
    materials: ResourceItem[];
    labor: ResourceItem[];
    equipment: ResourceItem[];
}) {
    const [materialsState] = useState(materials);
    const [laborState] = useState(labor);
    const [equipmentState] = useState(equipment);

    const [activeTab, setActiveTab] = useState('all');
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');

    const [selected, setSelected] = useState<SelectedItem[]>([]);
    const [notes, setNotes] = useState('');

    const [showBulkModal, setShowBulkModal] = useState(false);
    const [bulkPercent, setBulkPercent] = useState('5');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);
    const [createdReferenceNumber, setCreatedReferenceNumber] = useState<
        string | null
    >(null);

    const allResources = useMemo(() => {
        const m = materialsState.map((x) => ({
            ...x,
            resource_type: 'material' as const,
        }));
        const l = laborState.map((x) => ({
            ...x,
            resource_type: 'labor' as const,
        }));
        const e = equipmentState.map((x) => ({
            ...x,
            resource_type: 'equipment' as const,
        }));
        return [...m, ...l, ...e];
    }, [materialsState, laborState, equipmentState]);

    const categories = useMemo(() => {
        const catSet = new Set<string>();
        allResources.forEach((r) => r.category && catSet.add(r.category));
        return Array.from(catSet);
    }, [allResources]);

    const filteredResources = useMemo(() => {
        return allResources.filter((r) => {
            const matchesTab =
                activeTab === 'all' || r.resource_type === activeTab;
            const matchesCat =
                categoryFilter === 'all' || r.category === categoryFilter;
            const q = search.toLowerCase().trim();
            const matchesSearch =
                !q ||
                r.name.toLowerCase().includes(q) ||
                r.code.toLowerCase().includes(q) ||
                (r.category && r.category.toLowerCase().includes(q));

            return matchesTab && matchesCat && matchesSearch;
        });
    }, [allResources, activeTab, categoryFilter, search]);

    const selectedKeys = useMemo(
        () =>
            new Set(selected.map((s) => `${s.resource_type}-${s.resource_id}`)),
        [selected],
    );

    const metrics = useMemo(() => {
        let totalCurrent = 0;
        let totalProposed = 0;
        let increasedCount = 0;
        let decreasedCount = 0;

        selected.forEach((item) => {
            const curr = item.current_price || 0;
            const prop = parseFloat(item.proposed_price) || 0;
            totalCurrent += curr;
            totalProposed += prop;
            if (prop > curr) increasedCount++;
            if (prop < curr) decreasedCount++;
        });

        const netImpact = totalProposed - totalCurrent;
        const percentChange =
            totalCurrent > 0 ? (netImpact / totalCurrent) * 100 : 0;

        return {
            totalCurrent,
            totalProposed,
            netImpact,
            percentChange,
            increasedCount,
            decreasedCount,
            totalItems: selected.length,
        };
    }, [selected]);

    const addItem = (item: (typeof allResources)[number]) => {
        const key = `${item.resource_type}-${item.id}`;
        if (selectedKeys.has(key)) return;

        setSelected((prev) => [
            ...prev,
            {
                resource_type: item.resource_type,
                resource_id: item.id,
                name: item.name,
                code: item.code,
                uom: item.uom,
                category: item.category,
                current_price: item.current_price,
                proposed_price: item.current_price.toFixed(2),
                reason: '',
            },
        ]);
    };

    const removeItem = (index: number) => {
        setSelected((prev) => prev.filter((_, i) => i !== index));
    };

    const updateItem = (
        index: number,
        field: 'proposed_price' | 'reason',
        value: string,
    ) => {
        setSelected((prev) =>
            prev.map((item, i) =>
                i === index ? { ...item, [field]: value } : item,
            ),
        );
    };

    const applyBulkPercentage = (percentageStr: string) => {
        const pct = parseFloat(percentageStr);
        if (isNaN(pct)) return;

        setSelected((prev) =>
            prev.map((item) => {
                const newPrice = item.current_price * (1 + pct / 100);
                return {
                    ...item,
                    proposed_price: newPrice.toFixed(2),
                    reason: item.reason || `Bulk adjustment (+${pct}%)`,
                };
            }),
        );
        setShowBulkModal(false);
    };

    const applyPresetReason = (index: number, preset: string) => {
        updateItem(index, 'reason', preset);
    };

    const handleSubmit = () => {
        if (selected.length === 0) return;

        setIsSubmitting(true);

        router.post(
            '/price-requests',
            {
                notes,
                items: selected.map((s) => ({
                    resource_type: s.resource_type,
                    resource_id: s.resource_id,
                    proposed_price: parseFloat(s.proposed_price),
                    reason: s.reason,
                })),
            },
            {
                onSuccess: (page) => {
                    const flash = (page.props as Record<string, unknown>)
                        .flash as Record<string, unknown> | undefined;
                    const ref = flash?.created_reference_number as
                        string | undefined;
                    setCreatedReferenceNumber(ref ?? null);
                    setIsSubmitting(false);
                    setSubmitSuccess(true);
                },
                onError: () => {
                    setIsSubmitting(false);
                },
            },
        );
    };

    return (
        <>
            <Head title="New Price Request" />

            <div className="mx-auto max-w-7xl space-y-6">
                {/* Top Header Navigation */}
                <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 md:flex-row md:items-center">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => router.visit('/price-requests')}
                            className="rounded-xl border bg-background p-2.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                        >
                            <ArrowLeft className="h-5 w-5" />
                        </button>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                                    Drafting Phase
                                </span>
                            </div>
                            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                                Price Adjustment Workstation
                            </h1>
                        </div>
                    </div>

                    {/* Action Bar */}
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setSelected([])}
                            disabled={selected.length === 0}
                            className="flex items-center gap-2 rounded-xl border bg-background px-3.5 py-2 text-xs font-semibold text-muted-foreground transition-all hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Clear Draft
                        </button>

                        <button
                            onClick={() => setShowBulkModal(true)}
                            disabled={selected.length === 0}
                            className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-600 transition-all hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-40 dark:text-amber-400"
                        >
                            <Percent className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
                            Bulk % Adjust
                        </button>

                        <button
                            onClick={handleSubmit}
                            disabled={selected.length === 0 || isSubmitting}
                            className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2 text-sm font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isSubmitting ? (
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
                            ) : (
                                <Send className="h-4 w-4" />
                            )}
                            Submit Request
                        </button>
                    </div>
                </div>

                {/* Financial Summary Dashboard Banner */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border bg-card p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/60">
                        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            Total Items Selected
                        </p>
                        <div className="mt-2 flex items-baseline justify-between">
                            <h3 className="text-2xl font-bold text-foreground">
                                {metrics.totalItems}
                            </h3>
                            <span className="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
                                {metrics.increasedCount} increases /{' '}
                                {metrics.decreasedCount} cuts
                            </span>
                        </div>
                    </div>

                    <div className="rounded-2xl border bg-card p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/60">
                        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            Baseline Cost Sum
                        </p>
                        <div className="mt-2 flex items-baseline justify-between">
                            <h3 className="text-2xl font-bold text-foreground">
                                {formatCurrency(metrics.totalCurrent)}
                            </h3>
                            <span className="text-xs text-muted-foreground">
                                Current Rates
                            </span>
                        </div>
                    </div>

                    <div className="rounded-2xl border bg-card p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/60">
                        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            Proposed Cost Sum
                        </p>
                        <div className="mt-2 flex items-baseline justify-between">
                            <h3 className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                                {formatCurrency(metrics.totalProposed)}
                            </h3>
                            <span className="text-xs text-muted-foreground">
                                Target Rates
                            </span>
                        </div>
                    </div>

                    <div
                        className={`rounded-2xl border p-4 shadow-sm transition-all ${
                            metrics.netImpact > 0
                                ? 'border-rose-300 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-950/20'
                                : metrics.netImpact < 0
                                  ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-950/20'
                                  : 'bg-card dark:border-slate-700 dark:bg-slate-800/60'
                        }`}
                    >
                        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                            Net Variance Impact
                        </p>
                        <div className="mt-2 flex items-baseline justify-between">
                            <h3
                                className={`text-2xl font-bold ${
                                    metrics.netImpact > 0
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : metrics.netImpact < 0
                                          ? 'text-emerald-600 dark:text-emerald-400'
                                          : 'text-foreground'
                                }`}
                            >
                                {metrics.netImpact > 0 ? '+' : ''}
                                {formatCurrency(metrics.netImpact)}
                            </h3>
                            <div
                                className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
                                    metrics.percentChange > 0
                                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                                        : metrics.percentChange < 0
                                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                                          : 'bg-muted text-muted-foreground'
                                }`}
                            >
                                {metrics.percentChange > 0 ? (
                                    <ArrowUpRight className="h-3 w-3" />
                                ) : metrics.percentChange < 0 ? (
                                    <ArrowDownRight className="h-3 w-3" />
                                ) : null}
                                {metrics.percentChange > 0 ? '+' : ''}
                                {metrics.percentChange.toFixed(1)}%
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Split Interface */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* LEFT PANEL: Catalog Selection */}
                    <div className="flex flex-col gap-4 lg:col-span-5">
                        <div className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/60">
                            {/* Panel Title */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Layers className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Resource Catalog
                                    </h2>
                                </div>
                                <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                                    {filteredResources.length} items
                                </span>
                            </div>

                            {/* Resource Type Tabs */}
                            <div className="grid grid-cols-4 gap-1 rounded-xl border bg-muted p-1">
                                {[
                                    { key: 'all', label: 'All' },
                                    {
                                        key: 'material',
                                        label: 'Mat',
                                        icon: Package,
                                        color: 'text-amber-600 dark:text-amber-400',
                                    },
                                    {
                                        key: 'labor',
                                        label: 'Labor',
                                        icon: Users,
                                        color: 'text-sky-600 dark:text-sky-400',
                                    },
                                    {
                                        key: 'equipment',
                                        label: 'Eqp',
                                        icon: Wrench,
                                        color: 'text-emerald-600 dark:text-emerald-400',
                                    },
                                ].map((tab) => (
                                    <button
                                        key={tab.key}
                                        onClick={() => setActiveTab(tab.key)}
                                        className={`rounded-lg py-1.5 text-xs font-medium transition-all ${
                                            activeTab === tab.key
                                                ? 'bg-background text-foreground shadow-sm'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {tab.icon ? (
                                            <span className="flex items-center justify-center gap-1.5">
                                                <tab.icon
                                                    className={`h-3 w-3 ${tab.color}`}
                                                />
                                                {tab.label}
                                            </span>
                                        ) : (
                                            tab.label
                                        )}
                                    </button>
                                ))}
                            </div>

                            {/* Search & Category Filter */}
                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        type="text"
                                        placeholder="Search by name or code..."
                                        value={search}
                                        onChange={(e) =>
                                            setSearch(e.target.value)
                                        }
                                        className="w-full rounded-xl border bg-background py-2 pr-9 pl-9 text-xs text-foreground transition-colors placeholder:text-muted-foreground focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                                    />
                                    {search && (
                                        <button
                                            onClick={() => setSearch('')}
                                            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>

                                <select
                                    value={categoryFilter}
                                    onChange={(e) =>
                                        setCategoryFilter(e.target.value)
                                    }
                                    className="rounded-xl border bg-background px-3 py-2 text-xs text-foreground focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                                >
                                    <option value="all">All Categories</option>
                                    {categories.map((c) => (
                                        <option key={c} value={c}>
                                            {c}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Scrollable Resource List */}
                            <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
                                {filteredResources.length === 0 ? (
                                    <div className="rounded-xl border border-dashed py-12 text-center">
                                        <Filter className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" />
                                        <p className="text-xs font-medium text-muted-foreground">
                                            No resources match your query
                                        </p>
                                        <p className="mt-1 text-[11px] text-muted-foreground/70">
                                            Try resetting search or category
                                            filters
                                        </p>
                                    </div>
                                ) : (
                                    filteredResources.map((item) => {
                                        const key = `${item.resource_type}-${item.id}`;
                                        const isAdded = selectedKeys.has(key);

                                        return (
                                            <div
                                                key={key}
                                                className={`group relative rounded-xl border p-3 transition-all ${
                                                    isAdded
                                                        ? 'border-border bg-muted/30 opacity-60'
                                                        : 'border-border bg-background hover:border-amber-500/40 hover:bg-muted/40'
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="space-y-1">
                                                        <div className="flex items-center gap-2">
                                                            <span className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                                                {item.code}
                                                            </span>
                                                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground capitalize">
                                                                {item.category ||
                                                                    item.resource_type}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs font-semibold text-foreground transition-colors group-hover:text-amber-600 dark:group-hover:text-amber-400">
                                                            {item.name}
                                                        </p>
                                                        <p className="text-[11px] text-muted-foreground">
                                                            Current:{' '}
                                                            <span className="font-semibold text-foreground">
                                                                {formatCurrency(
                                                                    item.current_price,
                                                                )}
                                                            </span>{' '}
                                                            / {item.uom}
                                                        </p>
                                                    </div>

                                                    <button
                                                        onClick={() =>
                                                            addItem(item)
                                                        }
                                                        disabled={isAdded}
                                                        className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                                                            isAdded
                                                                ? 'cursor-not-allowed bg-muted text-muted-foreground'
                                                                : 'border border-amber-500/30 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-400'
                                                        }`}
                                                    >
                                                        {isAdded ? (
                                                            <>
                                                                <Check className="h-3.5 w-3.5" />{' '}
                                                                Added
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Plus className="h-3.5 w-3.5" />{' '}
                                                                Add
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT PANEL: Proposed Adjustments */}
                    <div className="flex flex-col gap-4 lg:col-span-7">
                        <div className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/60">
                            {/* Panel Header */}
                            <div className="flex items-center justify-between border-b border-border pb-3">
                                <div>
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <Sparkles className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                                        Proposed Changes Workstation
                                    </h2>
                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                        Adjust rate values and provide required
                                        justifications
                                    </p>
                                </div>
                                <span className="rounded-full border bg-muted px-3 py-1 text-xs font-bold text-foreground">
                                    {selected.length} items queued
                                </span>
                            </div>

                            {/* Empty Basket */}
                            {selected.length === 0 ? (
                                <div className="rounded-2xl border-2 border-dashed bg-muted/30 py-20 text-center">
                                    <Package className="mx-auto mb-3 h-12 w-12 text-muted-foreground/60" />
                                    <h4 className="text-sm font-semibold text-foreground">
                                        Your adjustment request is empty
                                    </h4>
                                    <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                                        Browse the resource catalog on the left
                                        and click "+ Add" to begin crafting
                                        price changes.
                                    </p>
                                </div>
                            ) : (
                                <div className="max-h-[520px] space-y-4 overflow-y-auto pr-1">
                                    {selected.map((item, index) => {
                                        const proposed =
                                            parseFloat(item.proposed_price) ||
                                            0;
                                        const delta =
                                            proposed - item.current_price;
                                        const pct =
                                            item.current_price > 0
                                                ? (delta / item.current_price) *
                                                  100
                                                : 0;
                                        const isEscalation = delta > 0;
                                        const isReduction = delta < 0;

                                        return (
                                            <div
                                                key={`${item.resource_type}-${item.resource_id}`}
                                                className="space-y-3 rounded-xl border bg-background p-4 transition-all hover:border-amber-500/40"
                                            >
                                                {/* Item Header */}
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                                                {item.code}
                                                            </span>
                                                            <span className="text-[10px] font-semibold tracking-wider text-amber-600 uppercase dark:text-amber-400">
                                                                {
                                                                    item.resource_type
                                                                }
                                                            </span>
                                                        </div>
                                                        <h4 className="mt-1 text-sm font-semibold text-foreground">
                                                            {item.name}
                                                        </h4>
                                                    </div>

                                                    <button
                                                        onClick={() =>
                                                            removeItem(index)
                                                        }
                                                        className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                                                        title="Remove from request"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>

                                                {/* Price Comparison & Inputs */}
                                                <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                                                    <div className="rounded-lg border bg-muted/50 p-2.5">
                                                        <span className="text-[10px] font-medium text-muted-foreground uppercase">
                                                            Current Unit Price
                                                        </span>
                                                        <div className="mt-1 flex items-baseline justify-between">
                                                            <span className="text-sm font-bold text-foreground">
                                                                {formatCurrency(
                                                                    item.current_price,
                                                                )}
                                                            </span>
                                                            <span className="text-[11px] text-muted-foreground">
                                                                per {item.uom}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="rounded-lg border bg-background p-2.5 transition-colors focus-within:border-amber-500/50">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-[10px] font-medium text-muted-foreground uppercase">
                                                                Proposed Unit
                                                                Price
                                                            </span>
                                                            <span
                                                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                                                    isEscalation
                                                                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                                                                        : isReduction
                                                                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                                                                          : 'bg-muted text-muted-foreground'
                                                                }`}
                                                            >
                                                                {isEscalation
                                                                    ? '+'
                                                                    : ''}
                                                                {pct.toFixed(1)}
                                                                %
                                                            </span>
                                                        </div>
                                                        <div className="relative mt-1">
                                                            <span className="absolute top-1/2 left-2.5 -translate-y-1/2 text-xs text-muted-foreground">
                                                                $
                                                            </span>
                                                            <input
                                                                type="number"
                                                                step="0.01"
                                                                min="0"
                                                                value={
                                                                    item.proposed_price
                                                                }
                                                                onChange={(e) =>
                                                                    updateItem(
                                                                        index,
                                                                        'proposed_price',
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="w-full rounded-md border bg-background py-1 pr-2 pl-6 font-mono text-sm text-amber-600 focus:ring-2 focus:ring-amber-500/20 focus:outline-none dark:text-amber-300"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Reason Input & Preset Chips */}
                                                <div className="space-y-1.5 pt-1">
                                                    <div className="flex items-center justify-between">
                                                        <label className="text-[11px] font-medium text-muted-foreground">
                                                            Justification /
                                                            Reason{' '}
                                                            <span className="text-rose-600 dark:text-rose-400">
                                                                *
                                                            </span>
                                                        </label>
                                                    </div>

                                                    <input
                                                        type="text"
                                                        value={item.reason}
                                                        onChange={(e) =>
                                                            updateItem(
                                                                index,
                                                                'reason',
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="Provide rationale for price variance..."
                                                        className="w-full rounded-lg border bg-background px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                                                    />

                                                    <div className="flex flex-wrap gap-1 pt-1">
                                                        {REASON_PRESETS.slice(
                                                            0,
                                                            4,
                                                        ).map((preset) => (
                                                            <button
                                                                key={preset}
                                                                type="button"
                                                                onClick={() =>
                                                                    applyPresetReason(
                                                                        index,
                                                                        preset,
                                                                    )
                                                                }
                                                                className="rounded border bg-muted px-2 py-0.5 text-[10px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                                                            >
                                                                + {preset}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Notes */}
                        <div className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/60">
                            <h3 className="text-xs font-semibold tracking-wider text-foreground uppercase">
                                Executive Summary & Operational Notes
                            </h3>
                            <textarea
                                rows={2}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Add any overall comments, supplier quotes, or reference numbers for approvers..."
                                className="w-full rounded-xl border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* BULK ADJUSTMENT MODAL */}
            {showBulkModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md space-y-4 rounded-2xl border bg-background p-6 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
                                <Percent className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                                Apply Bulk Rate Adjustment
                            </h3>
                            <button
                                onClick={() => setShowBulkModal(false)}
                                className="text-muted-foreground hover:text-foreground"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <p className="text-xs text-muted-foreground">
                            Apply a uniform percentage change across all{' '}
                            <strong className="text-foreground">
                                {selected.length} items
                            </strong>{' '}
                            currently in your draft request.
                        </p>

                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-foreground">
                                Adjustment Percentage (%)
                            </label>
                            <div className="relative">
                                <input
                                    type="number"
                                    step="0.5"
                                    value={bulkPercent}
                                    onChange={(e) =>
                                        setBulkPercent(e.target.value)
                                    }
                                    placeholder="e.g. 5 or -3.5"
                                    className="w-full rounded-xl border bg-background px-3 py-2 font-mono text-sm text-foreground focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                                />
                                <span className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">
                                    %
                                </span>
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Tip: Enter positive numbers for rate inflation
                                (e.g. 5.0) or negative for discount cuts (e.g.
                                -2.5).
                            </p>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                onClick={() => setShowBulkModal(false)}
                                className="rounded-xl bg-muted px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => applyBulkPercentage(bulkPercent)}
                                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400"
                            >
                                Apply to {selected.length} Items
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* SUBMIT SUCCESS DIALOG */}
            {submitSuccess && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
                    <div className="relative w-full max-w-md space-y-4 rounded-2xl border bg-background p-6 text-center shadow-2xl">
                        <button
                            onClick={() => {
                                setSubmitSuccess(false);
                                setSelected([]);
                            }}
                            className="absolute top-4 right-4 text-muted-foreground transition-colors hover:text-foreground"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-7 w-7" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-foreground">
                                Price Request Submitted!
                            </h3>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Your price modification request containing{' '}
                                <strong className="text-amber-600 dark:text-amber-400">
                                    {selected.length} items
                                </strong>{' '}
                                has been routed to commercial management for
                                approval.
                            </p>
                        </div>
                        <div className="rounded-xl border bg-muted p-3 font-mono text-xs text-muted-foreground">
                            Reference ID: {createdReferenceNumber ?? '------'}
                        </div>
                        <button
                            onClick={() => {
                                setSubmitSuccess(false);
                                setSelected([]);
                            }}
                            className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400"
                        >
                            Create Another Request
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
