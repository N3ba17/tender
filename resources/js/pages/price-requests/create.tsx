import React, { useState, useMemo } from 'react';
import { router } from '@inertiajs/react';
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
    const [createdReferenceNumber, setCreatedReferenceNumber] = useState<string | null>(null);

    const allResources = useMemo(() => {
        const m = materialsState.map((x) => ({ ...x, resource_type: 'material' as const }));
        const l = laborState.map((x) => ({ ...x, resource_type: 'labor' as const }));
        const e = equipmentState.map((x) => ({ ...x, resource_type: 'equipment' as const }));
        return [...m, ...l, ...e];
    }, [materialsState, laborState, equipmentState]);

    const categories = useMemo(() => {
        const catSet = new Set<string>();
        allResources.forEach((r) => r.category && catSet.add(r.category));
        return Array.from(catSet);
    }, [allResources]);

    const filteredResources = useMemo(() => {
        return allResources.filter((r) => {
            const matchesTab = activeTab === 'all' || r.resource_type === activeTab;
            const matchesCat = categoryFilter === 'all' || r.category === categoryFilter;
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
        () => new Set(selected.map((s) => `${s.resource_type}-${s.resource_id}`)),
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
        const percentChange = totalCurrent > 0 ? (netImpact / totalCurrent) * 100 : 0;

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

    const updateItem = (index: number, field: 'proposed_price' | 'reason', value: string) => {
        setSelected((prev) =>
            prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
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
                    const flash = (page.props as Record<string, unknown>).flash as Record<string, unknown> | undefined;
                    const ref = flash?.created_reference_number as string | undefined;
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
        <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased p-4 md:p-8">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Top Header Navigation */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => router.visit('/price-requests')}
                            className="p-2.5 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                    Drafting Phase
                                </span>
                            </div>
                            <h1 className="text-2xl font-bold text-white tracking-tight mt-1">
                                Price Adjustment Workstation
                            </h1>
                        </div>
                    </div>

                    {/* Action Bar */}
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setSelected([])}
                            disabled={selected.length === 0}
                            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Clear Draft
                        </button>

                        <button
                            onClick={() => setShowBulkModal(true)}
                            disabled={selected.length === 0}
                            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-xs font-semibold text-indigo-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                        >
                            <Percent className="w-3.5 h-3.5 text-indigo-400" />
                            Bulk % Adjust
                        </button>

                        <button
                            onClick={handleSubmit}
                            disabled={selected.length === 0 || isSubmitting}
                            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            {isSubmitting ? (
                                <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <Send className="w-4 h-4" />
                            )}
                            Submit Request
                        </button>
                    </div>
                </div>

                {/* Financial Summary Dashboard Banner */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 backdrop-blur-sm">
                        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                            Total Items Selected
                        </p>
                        <div className="flex items-baseline justify-between mt-2">
                            <h3 className="text-2xl font-bold text-white">{metrics.totalItems}</h3>
                            <span className="text-xs text-slate-400 bg-slate-800 px-2 py-1 rounded-md">
                                {metrics.increasedCount} increases / {metrics.decreasedCount} cuts
                            </span>
                        </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 backdrop-blur-sm">
                        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                            Baseline Cost Sum
                        </p>
                        <div className="flex items-baseline justify-between mt-2">
                            <h3 className="text-2xl font-bold text-slate-300">
                                {formatCurrency(metrics.totalCurrent)}
                            </h3>
                            <span className="text-xs text-slate-500">Current Rates</span>
                        </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 backdrop-blur-sm">
                        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                            Proposed Cost Sum
                        </p>
                        <div className="flex items-baseline justify-between mt-2">
                            <h3 className="text-2xl font-bold text-amber-400">
                                {formatCurrency(metrics.totalProposed)}
                            </h3>
                            <span className="text-xs text-slate-400">Target Rates</span>
                        </div>
                    </div>

                    <div
                        className={`p-4 rounded-2xl border backdrop-blur-sm transition-all ${
                            metrics.netImpact > 0
                                ? 'bg-rose-950/20 border-rose-500/30'
                                : metrics.netImpact < 0
                                  ? 'bg-emerald-950/20 border-emerald-500/30'
                                  : 'bg-slate-900/80 border-slate-800/80'
                        }`}
                    >
                        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                            Net Variance Impact
                        </p>
                        <div className="flex items-baseline justify-between mt-2">
                            <h3
                                className={`text-2xl font-bold ${
                                    metrics.netImpact > 0
                                        ? 'text-rose-400'
                                        : metrics.netImpact < 0
                                          ? 'text-emerald-400'
                                          : 'text-slate-200'
                                }`}
                            >
                                {metrics.netImpact > 0 ? '+' : ''}
                                {formatCurrency(metrics.netImpact)}
                            </h3>
                            <div
                                className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
                                    metrics.percentChange > 0
                                        ? 'bg-rose-500/20 text-rose-300'
                                        : metrics.percentChange < 0
                                          ? 'bg-emerald-500/20 text-emerald-300'
                                          : 'bg-slate-800 text-slate-400'
                                }`}
                            >
                                {metrics.percentChange > 0 ? (
                                    <ArrowUpRight className="w-3 h-3" />
                                ) : metrics.percentChange < 0 ? (
                                    <ArrowDownRight className="w-3 h-3" />
                                ) : null}
                                {metrics.percentChange > 0 ? '+' : ''}
                                {metrics.percentChange.toFixed(1)}%
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Split Interface */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* LEFT PANEL: Catalog Selection */}
                    <div className="lg:col-span-5 flex flex-col gap-4">
                        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4">
                            {/* Panel Title */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Layers className="w-4 h-4 text-amber-400" />
                                    <h2 className="font-semibold text-slate-200 text-sm">
                                        Resource Catalog
                                    </h2>
                                </div>
                                <span className="text-xs text-slate-500 bg-slate-800 px-2 py-0.5 rounded-full font-mono">
                                    {filteredResources.length} items
                                </span>
                            </div>

                            {/* Resource Type Tabs */}
                            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800/80">
                                {[
                                    { key: 'all', label: 'All' },
                                    { key: 'material', label: 'Mat', icon: Package, color: 'text-amber-400' },
                                    { key: 'labor', label: 'Labor', icon: Users, color: 'text-sky-400' },
                                    { key: 'equipment', label: 'Eqp', icon: Wrench, color: 'text-emerald-400' },
                                ].map((tab) => (
                                    <button
                                        key={tab.key}
                                        onClick={() => setActiveTab(tab.key)}
                                        className={`py-1.5 text-xs font-medium rounded-lg transition-all ${
                                            activeTab === tab.key
                                                ? 'bg-slate-800 text-white shadow-sm'
                                                : 'text-slate-400 hover:text-slate-200'
                                        }`}
                                    >
                                        {tab.icon ? (
                                            <span className="flex items-center justify-center gap-1.5">
                                                <tab.icon className={`w-3 h-3 ${tab.color}`} />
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
                                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                                    <input
                                        type="text"
                                        placeholder="Search by name or code..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50 transition-colors"
                                    />
                                    {search && (
                                        <button
                                            onClick={() => setSearch('')}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>

                                <select
                                    value={categoryFilter}
                                    onChange={(e) => setCategoryFilter(e.target.value)}
                                    className="bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 px-3 py-2 focus:outline-none focus:border-amber-500/50"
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
                            <div className="max-h-[520px] overflow-y-auto space-y-2 pr-1">
                                {filteredResources.length === 0 ? (
                                    <div className="py-12 text-center border border-dashed border-slate-800 rounded-xl">
                                        <Filter className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                                        <p className="text-xs text-slate-400 font-medium">
                                            No resources match your query
                                        </p>
                                        <p className="text-[11px] text-slate-600 mt-1">
                                            Try resetting search or category filters
                                        </p>
                                    </div>
                                ) : (
                                    filteredResources.map((item) => {
                                        const key = `${item.resource_type}-${item.id}`;
                                        const isAdded = selectedKeys.has(key);

                                        return (
                                            <div
                                                key={key}
                                                className={`group relative p-3 rounded-xl border transition-all ${
                                                    isAdded
                                                        ? 'bg-slate-900/40 border-slate-800/50 opacity-60'
                                                        : 'bg-slate-950 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60'
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="space-y-1">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono text-[10px] text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                                                                {item.code}
                                                            </span>
                                                            <span className="text-[10px] text-slate-400 capitalize px-1.5 py-0.5 rounded bg-slate-800/50">
                                                                {item.category || item.resource_type}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs font-semibold text-slate-200 group-hover:text-amber-300 transition-colors">
                                                            {item.name}
                                                        </p>
                                                        <p className="text-[11px] text-slate-400">
                                                            Current:{' '}
                                                            <span className="font-semibold text-slate-200">
                                                                {formatCurrency(item.current_price)}
                                                            </span>{' '}
                                                            / {item.uom}
                                                        </p>
                                                    </div>

                                                    <button
                                                        onClick={() => addItem(item)}
                                                        disabled={isAdded}
                                                        className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${
                                                            isAdded
                                                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                                                : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                                        }`}
                                                    >
                                                        {isAdded ? (
                                                            <>
                                                                <Check className="w-3.5 h-3.5" /> Added
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Plus className="w-3.5 h-3.5" /> Add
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
                    <div className="lg:col-span-7 flex flex-col gap-4">
                        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4">
                            {/* Panel Header */}
                            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                                <div>
                                    <h2 className="font-semibold text-slate-200 text-sm flex items-center gap-2">
                                        <Sparkles className="w-4 h-4 text-amber-400" />
                                        Proposed Changes Workstation
                                    </h2>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                        Adjust rate values and provide required justifications
                                    </p>
                                </div>
                                <span className="text-xs font-bold text-slate-300 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                                    {selected.length} items queued
                                </span>
                            </div>

                            {/* Empty Basket */}
                            {selected.length === 0 ? (
                                <div className="py-20 text-center border-2 border-dashed border-slate-800/80 rounded-2xl bg-slate-950/40">
                                    <Package className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                                    <h4 className="text-sm font-semibold text-slate-300">
                                        Your adjustment request is empty
                                    </h4>
                                    <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                                        Browse the resource catalog on the left and click "+ Add" to
                                        begin crafting price changes.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4 max-h-[520px] overflow-y-auto pr-1">
                                    {selected.map((item, index) => {
                                        const proposed = parseFloat(item.proposed_price) || 0;
                                        const delta = proposed - item.current_price;
                                        const pct =
                                            item.current_price > 0
                                                ? (delta / item.current_price) * 100
                                                : 0;
                                        const isEscalation = delta > 0;
                                        const isReduction = delta < 0;

                                        return (
                                            <div
                                                key={`${item.resource_type}-${item.resource_id}`}
                                                className="p-4 rounded-xl border border-slate-800 bg-slate-950/80 hover:border-slate-700 transition-all space-y-3"
                                            >
                                                {/* Item Header */}
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono text-[10px] text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                                                                {item.code}
                                                            </span>
                                                            <span className="text-[10px] uppercase tracking-wider font-semibold text-amber-400/90">
                                                                {item.resource_type}
                                                            </span>
                                                        </div>
                                                        <h4 className="text-sm font-semibold text-slate-100 mt-1">
                                                            {item.name}
                                                        </h4>
                                                    </div>

                                                    <button
                                                        onClick={() => removeItem(index)}
                                                        className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                                                        title="Remove from request"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>

                                                {/* Price Comparison & Inputs */}
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                                    <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                                                        <span className="text-[10px] text-slate-500 font-medium uppercase">
                                                            Current Unit Price
                                                        </span>
                                                        <div className="flex items-baseline justify-between mt-1">
                                                            <span className="text-sm font-bold text-slate-300">
                                                                {formatCurrency(item.current_price)}
                                                            </span>
                                                            <span className="text-[11px] text-slate-500">
                                                                per {item.uom}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 focus-within:border-amber-500/50 transition-colors">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-[10px] text-slate-400 font-medium uppercase">
                                                                Proposed Unit Price
                                                            </span>
                                                            <span
                                                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                                                    isEscalation
                                                                        ? 'bg-rose-500/20 text-rose-300'
                                                                        : isReduction
                                                                          ? 'bg-emerald-500/20 text-emerald-300'
                                                                          : 'bg-slate-800 text-slate-400'
                                                                }`}
                                                            >
                                                                {isEscalation ? '+' : ''}
                                                                {pct.toFixed(1)}%
                                                            </span>
                                                        </div>
                                                        <div className="relative mt-1">
                                                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">
                                                                $
                                                            </span>
                                                            <input
                                                                type="number"
                                                                step="0.01"
                                                                min="0"
                                                                value={item.proposed_price}
                                                                onChange={(e) =>
                                                                    updateItem(
                                                                        index,
                                                                        'proposed_price',
                                                                        e.target.value,
                                                                    )
                                                                }
                                                                className="w-full pl-6 pr-2 py-1 bg-slate-950 border border-slate-800 rounded-md text-sm font-mono text-amber-300 focus:outline-none"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Reason Input & Preset Chips */}
                                                <div className="space-y-1.5 pt-1">
                                                    <div className="flex items-center justify-between">
                                                        <label className="text-[11px] font-medium text-slate-400">
                                                            Justification / Reason{' '}
                                                            <span className="text-rose-400">*</span>
                                                        </label>
                                                    </div>

                                                    <input
                                                        type="text"
                                                        value={item.reason}
                                                        onChange={(e) =>
                                                            updateItem(index, 'reason', e.target.value)
                                                        }
                                                        placeholder="Provide rationale for price variance..."
                                                        className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500/50"
                                                    />

                                                    <div className="flex flex-wrap gap-1 pt-1">
                                                        {REASON_PRESETS.slice(0, 4).map((preset) => (
                                                            <button
                                                                key={preset}
                                                                type="button"
                                                                onClick={() =>
                                                                    applyPresetReason(index, preset)
                                                                }
                                                                className="text-[10px] px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition-colors"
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
                        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4">
                            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                                Executive Summary & Operational Notes
                            </h3>
                            <textarea
                                rows={2}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Add any overall comments, supplier quotes, or reference numbers for approvers..."
                                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500/50"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* BULK ADJUSTMENT MODAL */}
            {showBulkModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <h3 className="font-bold text-slate-100 text-base flex items-center gap-2">
                                <Percent className="w-4 h-4 text-indigo-400" />
                                Apply Bulk Rate Adjustment
                            </h3>
                            <button
                                onClick={() => setShowBulkModal(false)}
                                className="text-slate-500 hover:text-slate-300"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <p className="text-xs text-slate-400">
                            Apply a uniform percentage change across all{' '}
                            <strong className="text-white">{selected.length} items</strong> currently
                            in your draft request.
                        </p>

                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-slate-300">
                                Adjustment Percentage (%)
                            </label>
                            <div className="relative">
                                <input
                                    type="number"
                                    step="0.5"
                                    value={bulkPercent}
                                    onChange={(e) => setBulkPercent(e.target.value)}
                                    placeholder="e.g. 5 or -3.5"
                                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm font-mono text-indigo-300 focus:outline-none focus:border-indigo-500"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                                    %
                                </span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                                Tip: Enter positive numbers for rate inflation (e.g. 5.0) or negative
                                for discount cuts (e.g. -2.5).
                            </p>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                onClick={() => setShowBulkModal(false)}
                                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => applyBulkPercentage(bulkPercent)}
                                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-indigo-400 hover:bg-indigo-300 transition-colors"
                            >
                                Apply to {selected.length} Items
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* SUBMIT SUCCESS DIALOG */}
            {submitSuccess && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 text-center shadow-2xl relative">
                        <button
                            onClick={() => {
                                setSubmitSuccess(false);
                                setSelected([]);
                            }}
                            className="absolute top-4 right-4 text-slate-500 hover:text-slate-300 transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="w-12 h-12 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-500/30">
                            <CheckCircle2 className="w-7 h-7" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Price Request Submitted!</h3>
                            <p className="text-xs text-slate-400 mt-1">
                                Your price modification request containing{' '}
                                <strong className="text-amber-400">{selected.length} items</strong>{' '}
                                has been routed to commercial management for approval.
                            </p>
                        </div>
                        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 text-xs font-mono text-slate-400">
                            Reference ID: {createdReferenceNumber ?? '------'}
                        </div>
                        <button
                            onClick={() => {
                                setSubmitSuccess(false);
                                setSelected([]);
                            }}
                            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors"
                        >
                            Create Another Request
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
