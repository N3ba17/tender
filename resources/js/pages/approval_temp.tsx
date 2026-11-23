import React, { useState, useMemo } from 'react';
import {
    ArrowLeft,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Clock,
    DollarSign,
    TrendingUp,
    TrendingDown,
    ShieldAlert,
    Check,
    X,
    Filter,
    Search,
    FileText,
    User,
    Calendar,
    ChevronRight,
    MessageSquare,
    Layers,
    Package,
    Users,
    Wrench,
    SlidersHorizontal,
    Edit3,
    History,
    Printer,
    Download,
    Send,
    HelpCircle,
    BadgeAlert,
    ArrowUpRight,
    ArrowDownRight,
    RefreshCw
} from 'lucide-react';

const MOCK_REQUEST_DATA = {
    id: 'PR-2026-8941',
    title: 'Q3 Material & Labor Rate Escalation Adjustment',
    submittedBy: {
        name: 'Sarah Jenkins',
        role: 'Senior Commercial Lead',
        avatar: 'SJ',
        department: 'Procurement & Cost Control'
    },
    submittedAt: '2026-08-26 14:32',
    effectiveDate: '2026-09-01',
    priority: 'high', // 'normal' | 'high' | 'urgent'
    status: 'Pending Commercial Review',
    generalNotes: 'Due to severe supply chain delays at the regional seaport and recent collective bargaining wage indexation, several key materials and skilled labor rates require immediate adjustment to maintain project momentum on Site B.',
    items: [
        {
            id: 'item-1',
            resource_type: 'material',
            code: 'MAT-CEM-01',
            name: 'Portland Cement (50kg)',
            category: 'Concrete & Masonry',
            uom: 'Bag',
            current_price: 12.50,
            proposed_price: 14.80,
            reason: 'Supplier Price Escalation - Port Freight Tariff (+18.4%)',
            status: 'pending', // 'pending' | 'approved' | 'rejected' | 'modified'
            approved_price: 14.80,
            approver_comment: ''
        },
        {
            id: 'item-2',
            resource_type: 'material',
            code: 'MAT-STE-04',
            name: 'Structural Rebar 12mm Grade 60',
            category: 'Metals & Steel',
            uom: 'Ton',
            current_price: 840.00,
            proposed_price: 920.00,
            reason: 'Market Inflation Adjustment & Raw Billet Surcharge',
            status: 'pending',
            approved_price: 920.00,
            approver_comment: ''
        },
        {
            id: 'item-3',
            resource_type: 'labor',
            code: 'LBR-ENG-01',
            name: 'Senior Structural Engineer',
            category: 'Engineering & Supervision',
            uom: 'Hour',
            current_price: 75.00,
            proposed_price: 82.50,
            reason: 'Contract Rate Indexation per Q3 Union Alignment',
            status: 'pending',
            approved_price: 82.50,
            approver_comment: ''
        },
        {
            id: 'item-4',
            resource_type: 'labor',
            code: 'LBR-WLD-02',
            name: 'Certified Master Welder',
            category: 'Skilled Trade',
            uom: 'Hour',
            current_price: 48.00,
            proposed_price: 54.00,
            reason: 'Shortage of certified high-pressure welders on site',
            status: 'pending',
            approved_price: 54.00,
            approver_comment: ''
        },
        {
            id: 'item-5',
            resource_type: 'equipment',
            code: 'EQP-EXC-01',
            name: 'CAT 320 Hydraulic Excavator',
            category: 'Earthmoving',
            uom: 'Day',
            current_price: 650.00,
            proposed_price: 620.00,
            reason: 'Negotiated Volume Discount for Extended Trenching Phase',
            status: 'pending',
            approved_price: 620.00,
            approver_comment: ''
        }
    ],
    timeline: [
        { date: '2026-08-26 14:32', title: 'Request Drafted & Submitted', user: 'Sarah Jenkins', role: 'Commercial Lead', note: 'Created initial proposal with 5 line items.' },
        { date: '2026-08-26 15:10', title: 'Automated Compliance Check Passed', user: 'System Bot', role: 'Audit Engine', note: 'All items matched active procurement catalog codes.' },
        { date: '2026-08-26 16:00', title: 'Routed to Commercial Director', user: 'System Bot', role: 'Workflow', note: 'Assigned to Marcus Vance for final approval.' }
    ]
};

// Helper format currency
const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
    }).format(val || 0);
};

export default function PriceRequestApprove() {
    const [request, setRequest] = useState(MOCK_REQUEST_DATA);
    const [items, setItems] = useState(MOCK_REQUEST_DATA.items);
    const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTab, setSelectedTab] = useState('items'); // 'items' | 'timeline' | 'notes'

    // Counter offer edit state
    const [editingItemId, setEditingItemId] = useState(null);
    const [customPriceInput, setCustomPriceInput] = useState('');

    // Global Action Modals
    const [activeModal, setActiveModal] = useState(null); // 'approve_all' | 'reject_all' | 'request_info' | null
    const [managerGlobalNote, setManagerGlobalNote] = useState('');
    const [rejectionReason, setRejectionReason] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [decisionSubmitted, setDecisionSubmitted] = useState(false);

    const metrics = useMemo(() => {
        let totalCurrent = 0;
        let totalProposed = 0;
        let totalApproved = 0;
        let flaggedCount = 0;

        items.forEach((item) => {
            const curr = item.current_price || 0;
            const prop = item.proposed_price || 0;
            const appr = item.status === 'approved' || item.status === 'modified' ? (item.approved_price || prop) : (item.status === 'rejected' ? curr : prop);

            totalCurrent += curr;
            totalProposed += prop;
            totalApproved += appr;

            // Flag items with escalation over 15%
            const pct = curr > 0 ? ((prop - curr) / curr) * 100 : 0;
            if (pct > 15) flaggedCount++;
        });

            const netProposedImpact = totalProposed - totalCurrent;
            const netProposedPct = totalCurrent > 0 ? (netProposedImpact / totalCurrent) * 100 : 0;

            const netApprovedImpact = totalApproved - totalCurrent;
            const netApprovedPct = totalCurrent > 0 ? (netApprovedImpact / totalCurrent) * 100 : 0;

            const approvedCount = items.filter(i => i.status === 'approved' || i.status === 'modified').length;
            const rejectedCount = items.filter(i => i.status === 'rejected').length;
            const pendingCount = items.filter(i => i.status === 'pending').length;

            return {
                totalCurrent,
                totalProposed,
                totalApproved,
                netProposedImpact,
                netProposedPct,
                netApprovedImpact,
                netApprovedPct,
                flaggedCount,
                approvedCount,
                rejectedCount,
                pendingCount,
                totalItems: items.length
            };
    }, [items]);

    const filteredItems = useMemo(() => {
        return items.filter((item) => {
            const matchesStatus =
            filterStatus === 'all' ||
            (filterStatus === 'pending' && item.status === 'pending') ||
            (filterStatus === 'approved' && (item.status === 'approved' || item.status === 'modified')) ||
            (filterStatus === 'rejected' && item.status === 'rejected');

            const q = searchQuery.toLowerCase().trim();
            const matchesQuery =
            !q ||
            item.name.toLowerCase().includes(q) ||
            item.code.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q);

            return matchesStatus && matchesQuery;
        });
    }, [items, filterStatus, searchQuery]);

    const setItemStatus = (itemId, status, customPrice = null) => {
        setItems(prev => prev.map(item => {
            if (item.id === itemId) {
                return {
                    ...item,
                    status,
                    approved_price: customPrice !== null ? parseFloat(customPrice) : (status === 'approved' ? item.proposed_price : item.current_price)
                };
            }
            return item;
        }));
        setEditingItemId(null);
    };

    const handleBatchAction = (actionType) => {
        if (actionType === 'approve_all') {
            setItems(prev => prev.map(item => ({
                ...item,
                status: 'approved',
                approved_price: item.proposed_price
            })));
        } else if (actionType === 'reject_all') {
            setItems(prev => prev.map(item => ({
                ...item,
                status: 'rejected',
                approved_price: item.current_price
            })));
        }
    };

    const submitFinalDecision = () => {
        setIsProcessing(true);
        setTimeout(() => {
            setIsProcessing(false);
            setDecisionSubmitted(true);
            setActiveModal(null);
        }, 1200);
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased p-4 md:p-8">
        <div className="max-w-7xl mx-auto space-y-6">

        {}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div className="flex items-start gap-4">
        <button className="p-2.5 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors mt-1">
        <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
        <div className="flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-1.5">
        <Clock className="w-3.5 h-3.5" />
        {request.status}
        </span>
        <span className="text-xs text-slate-500 font-mono bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
        {request.id}
        </span>
        {request.priority === 'urgent' && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 uppercase">
            Urgent Review
            </span>
        )}
        {request.priority === 'high' && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase">
            High Priority
            </span>
        )}
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight mt-1">
        {request.title}
        </h1>
        <p className="text-xs text-slate-400 mt-1 flex items-center gap-4 flex-wrap">
        <span className="flex items-center gap-1.5">
        <User className="w-3.5 h-3.5 text-slate-500" />
        Submitted by <strong className="text-slate-200">{request.submittedBy.name}</strong> ({request.submittedBy.role})
        </span>
        <span className="flex items-center gap-1.5">
        <Calendar className="w-3.5 h-3.5 text-slate-500" />
        Effective: <strong className="text-amber-400">{request.effectiveDate}</strong>
        </span>
        </p>
        </div>
        </div>

        {/* Quick Decision Trigger Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
        <button
        onClick={() => setActiveModal('request_info')}
        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-300 transition-all"
        >
        <MessageSquare className="w-4 h-4 text-sky-400" />
        Request Clarification
        </button>

        <button
        onClick={() => {
            handleBatchAction('reject_all');
            setActiveModal('reject_all');
        }}
        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-semibold text-rose-300 transition-all"
        >
        <XCircle className="w-4 h-4 text-rose-400" />
        Reject Request
        </button>

        <button
        onClick={() => {
            handleBatchAction('approve_all');
            setActiveModal('approve_all');
        }}
        className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition-all"
        >
        <CheckCircle2 className="w-4 h-4" />
        Approve All ({metrics.totalItems} Items)
        </button>
        </div>
        </div>

        {}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        {/* Item Review Progress */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 backdrop-blur-sm">
        <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Item Decisions</p>
        <Layers className="w-4 h-4 text-slate-500" />
        </div>
        <div className="flex items-baseline justify-between mt-2">
        <h3 className="text-2xl font-bold text-white">
        {metrics.approvedCount + metrics.rejectedCount} <span className="text-xs text-slate-500 font-normal">/ {metrics.totalItems} Reviewed</span>
        </h3>
        <div className="flex gap-1 text-[11px] font-semibold">
        <span className="text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">{metrics.approvedCount} Appr</span>
        {metrics.rejectedCount > 0 && <span className="text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded">{metrics.rejectedCount} Rej</span>}
        </div>
        </div>
        </div>

        {/* Baseline Budget Sum */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 backdrop-blur-sm">
        <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Baseline Cost Sum</p>
        <DollarSign className="w-4 h-4 text-slate-500" />
        </div>
        <div className="flex items-baseline justify-between mt-2">
        <h3 className="text-2xl font-bold text-slate-300">{formatCurrency(metrics.totalCurrent)}</h3>
        <span className="text-xs text-slate-500">Active Rates</span>
        </div>
        </div>

        {/* Requested Target Sum */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 backdrop-blur-sm">
        <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Requested Budget</p>
        <TrendingUp className="w-4 h-4 text-amber-400" />
        </div>
        <div className="flex items-baseline justify-between mt-2">
        <h3 className="text-2xl font-bold text-amber-400">{formatCurrency(metrics.totalProposed)}</h3>
        <span className="text-xs text-amber-500/90 font-mono">+{metrics.netProposedPct.toFixed(1)}%</span>
        </div>
        </div>

        {/* Net Impact Variance */}
        <div className={`p-4 rounded-2xl border backdrop-blur-sm transition-all ${
            metrics.netApprovedImpact > 0
            ? 'bg-rose-950/20 border-rose-500/30'
    : metrics.netApprovedImpact < 0
    ? 'bg-emerald-950/20 border-emerald-500/30'
    : 'bg-slate-900/80 border-slate-800/80'
        }`}>
        <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Approved Net Variance</p>
        <ShieldAlert className="w-4 h-4 text-rose-400" />
        </div>
        <div className="flex items-baseline justify-between mt-2">
        <h3 className={`text-2xl font-bold ${
            metrics.netApprovedImpact > 0 ? 'text-rose-400' : metrics.netApprovedImpact < 0 ? 'text-emerald-400' : 'text-slate-200'
        }`}>
        {metrics.netApprovedImpact > 0 ? '+' : ''}{formatCurrency(metrics.netApprovedImpact)}
        </h3>
        <div className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
            metrics.netApprovedPct > 0 ? 'bg-rose-500/20 text-rose-300' : metrics.netApprovedPct < 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
        }`}>
        {metrics.netApprovedPct > 0 ? <ArrowUpRight className="w-3 h-3" /> : metrics.netApprovedPct < 0 ? <ArrowDownRight className="w-3 h-3" /> : null}
        {metrics.netApprovedPct > 0 ? '+' : ''}{metrics.netApprovedPct.toFixed(1)}%
        </div>
        </div>
        </div>

        </div>

        {/* Audit Threshold Warning Banner if items > 15% increase */}
        {metrics.flaggedCount > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
            <BadgeAlert className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
            <h4 className="text-xs font-bold text-amber-200">High Variance Threshold Alert</h4>
            <p className="text-[11px] text-amber-300/80 mt-0.5">
            {metrics.flaggedCount} item(s) in this request exceed the standard 15% price increase cap. Requires explicit commercial justification.
            </p>
            </div>
            </div>
            <button
            onClick={() => setFilterStatus('all')}
            className="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-medium rounded-lg border border-amber-500/40 transition-colors shrink-0"
            >
            Review Flagged Items
            </button>
            </div>
        )}

        {}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2">
        <FileText className="w-4 h-4 text-amber-400" />
        <h2 className="text-sm font-semibold text-slate-200">Submitter Note & Executive Summary</h2>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
        <button
        onClick={() => setSelectedTab('items')}
        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            selectedTab === 'items' ? 'bg-slate-800 text-white shadow' : 'text-slate-400 hover:text-slate-200'
        }`}
        >
        Line Items ({items.length})
        </button>
        <button
        onClick={() => setSelectedTab('timeline')}
        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            selectedTab === 'timeline' ? 'bg-slate-800 text-white shadow' : 'text-slate-400 hover:text-slate-200'
        }`}
        >
        Audit History & Route
        </button>
        </div>
        </div>

        {/* Notes Box */}
        <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl text-xs text-slate-300 leading-relaxed">
        <p><strong className="text-slate-200">Rationale from Procurement Team:</strong> "{request.generalNotes}"</p>
        </div>
        </div>

        {}
        {selectedTab === 'items' && (
            <div className="space-y-4">

            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/80 p-3 rounded-2xl border border-slate-800">

            {/* Filter Status Buttons */}
            <div className="flex items-center gap-1 w-full sm:w-auto">
            <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                filterStatus === 'all' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
            >
            All Items ({items.length})
            </button>
            <button
            onClick={() => setFilterStatus('pending')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                filterStatus === 'pending' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'text-slate-400 hover:text-slate-200'
            }`}
            >
            Pending ({metrics.pendingCount})
            </button>
            <button
            onClick={() => setFilterStatus('approved')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                filterStatus === 'approved' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'
            }`}
            >
            Approved ({metrics.approvedCount})
            </button>
            <button
            onClick={() => setFilterStatus('rejected')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                filterStatus === 'rejected' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'text-slate-400 hover:text-slate-200'
            }`}
            >
            Rejected ({metrics.rejectedCount})
            </button>
            </div>

            {/* Search box */}
            <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
            type="text"
            placeholder="Filter request items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
            />
            </div>
            </div>

            {/* Line Item Review Cards */}
            <div className="space-y-3">
            {filteredItems.length === 0 ? (
                <div className="py-12 text-center bg-slate-900/40 border border-dashed border-slate-800 rounded-2xl">
                <Filter className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-400">No items match your selected filter.</p>
                </div>
            ) : (
                filteredItems.map((item) => {
                    const proposed = item.proposed_price;
                    const delta = proposed - item.current_price;
                    const pct = item.current_price > 0 ? (delta / item.current_price) * 100 : 0;
                    const isHighVariance = pct > 15;

                    return (
                        <div
                        key={item.id}
                        className={`p-4 rounded-2xl border transition-all space-y-3 ${
                            item.status === 'approved'
                            ? 'bg-slate-900/60 border-emerald-500/30'
                            : item.status === 'modified'
                            ? 'bg-slate-900/60 border-sky-500/30'
                            : item.status === 'rejected'
                            ? 'bg-slate-900/40 border-rose-500/30 opacity-75'
                            : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                        }`}
                        >
                        {/* Item Header & Status Badge */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                        <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                        {item.code}
                        </span>
                        <span className="text-[10px] uppercase font-bold text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                        {item.resource_type}
                        </span>
                        <h3 className="text-sm font-semibold text-white">
                        {item.name}
                        </h3>
                        </div>

                        <div className="flex items-center gap-2">
                        {isHighVariance && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-amber-400" />
                            High Escalation (+{pct.toFixed(1)}%)
                            </span>
                        )}

                        {item.status === 'approved' && (
                            <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20 flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Approved Rate
                            </span>
                        )}

                        {item.status === 'modified' && (
                            <span className="text-xs font-bold text-sky-400 bg-sky-500/10 px-2.5 py-1 rounded-lg border border-sky-500/20 flex items-center gap-1">
                            <Edit3 className="w-3.5 h-3.5" /> Counter-Approved (${item.approved_price.toFixed(2)})
                            </span>
                        )}

                        {item.status === 'rejected' && (
                            <span className="text-xs font-bold text-rose-400 bg-rose-500/10 px-2.5 py-1 rounded-lg border border-rose-500/20 flex items-center gap-1">
                            <X className="w-3.5 h-3.5" /> Rejected (Maintained Rate)
                            </span>
                        )}
                        </div>
                        </div>

                        {/* Price Analysis Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

                        {/* Current Baseline */}
                        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <span className="text-[10px] text-slate-500 font-medium uppercase">Active Baseline Rate</span>
                        <div className="flex items-baseline justify-between mt-1">
                        <span className="text-base font-bold text-slate-300">{formatCurrency(item.current_price)}</span>
                        <span className="text-xs text-slate-500">per {item.uom}</span>
                        </div>
                        </div>

                        {/* Proposed Target Rate */}
                        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="flex justify-between items-center">
                        <span className="text-[10px] text-amber-400/90 font-medium uppercase">Requested Rate</span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            delta > 0 ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
                        }`}>
                        {delta > 0 ? '+' : ''}{pct.toFixed(1)}%
                        </span>
                        </div>
                        <div className="flex items-baseline justify-between mt-1">
                        <span className="text-base font-bold text-amber-400">{formatCurrency(item.proposed_price)}</span>
                        <span className="text-xs text-slate-500">per {item.uom}</span>
                        </div>
                        </div>

                        {/* Item Approver Decision Toolbar */}
                        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between">
                        <span className="text-[10px] text-slate-400 font-medium uppercase">Line Decision</span>

                        {editingItemId === item.id ? (
                            <div className="flex items-center gap-1 mt-1">
                            <div className="relative flex-1">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 text-xs">$</span>
                            <input
                            type="number"
                            step="0.01"
                            value={customPriceInput}
                            onChange={(e) => setCustomPriceInput(e.target.value)}
                            placeholder="Counter rate"
                            className="w-full pl-5 pr-1 py-1 bg-slate-900 border border-slate-700 rounded text-xs text-amber-300 font-mono"
                            />
                            </div>
                            <button
                            onClick={() => setItemStatus(item.id, 'modified', customPriceInput)}
                            className="px-2 py-1 bg-sky-500 text-slate-950 font-bold text-xs rounded hover:bg-sky-400"
                            >
                            Set
                            </button>
                            <button
                            onClick={() => setEditingItemId(null)}
                            className="p-1 text-slate-500 hover:text-white"
                            >
                            <X className="w-3.5 h-3.5" />
                            </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-1.5 mt-1">
                            <button
                            onClick={() => setItemStatus(item.id, 'approved')}
                            className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold transition-all ${
                                item.status === 'approved'
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            }`}
                            >
                            Approve
                            </button>

                            <button
                            onClick={() => {
                                setEditingItemId(item.id);
                                setCustomPriceInput(item.proposed_price.toString());
                            }}
                            className="px-2 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                            title="Counter-offer rate ceiling"
                            >
                            Counter
                            </button>

                            <button
                            onClick={() => setItemStatus(item.id, 'rejected')}
                            className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold transition-all ${
                                item.status === 'rejected'
                                ? 'bg-rose-500 text-slate-950'
                                : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            }`}
                            >
                            Reject
                            </button>
                            </div>
                        )}
                        </div>

                        </div>

                        {/* Submitter Reason display */}
                        <div className="text-xs text-slate-400 pt-1 flex items-start gap-1.5">
                        <span className="font-semibold text-slate-300">Justification:</span>
                        <span className="italic">{item.reason}</span>
                        </div>
                        </div>
                    );
                })
            )}
            </div>

            </div>
        )}

        {}
        {selectedTab === 'timeline' && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-6">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <History className="w-4 h-4 text-amber-400" />
            Workflow Audit Trail & Routing Chain
            </h3>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
            {request.timeline.map((event, idx) => (
                <div key={idx} className="relative group">
                <div className="absolute -left-6 top-0 w-5 h-5 rounded-full bg-slate-900 border-2 border-amber-400 flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                </div>
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between">
                <h4 className="font-semibold text-slate-200">{event.title}</h4>
                <span className="text-[11px] text-slate-500 font-mono">{event.date}</span>
                </div>
                <p className="text-slate-400">Actor: <strong className="text-slate-300">{event.user}</strong> ({event.role})</p>
                <p className="text-slate-500 pt-1 border-t border-slate-900">{event.note}</p>
                </div>
                </div>
            ))}
            </div>
            </div>
        )}

        </div>

        {}
        {activeModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-bold text-slate-100 text-base flex items-center gap-2">
            {activeModal === 'approve_all' && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
            {activeModal === 'reject_all' && <XCircle className="w-5 h-5 text-rose-400" />}
            {activeModal === 'request_info' && <MessageSquare className="w-5 h-5 text-sky-400" />}

            {activeModal === 'approve_all' && 'Confirm Request Approval'}
            {activeModal === 'reject_all' && 'Confirm Request Rejection'}
            {activeModal === 'request_info' && 'Request Clarification from Submitter'}
            </h3>
            <button onClick={() => setActiveModal(null)} className="text-slate-500 hover:text-white">
            <X className="w-5 h-5" />
            </button>
            </div>

            {/* Modal Body Info */}
            {activeModal === 'approve_all' && (
                <div className="space-y-3">
                <p className="text-xs text-slate-300">
                You are approving <strong className="text-white">{metrics.approvedCount} items</strong> with a net financial impact of <strong className="text-rose-400">+{formatCurrency(metrics.netApprovedImpact)} (+{metrics.netApprovedPct.toFixed(1)}%)</strong>.
                </p>
                <div className="space-y-1">
                <label className="text-xs text-slate-400">Executive Approval Remarks (Optional)</label>
                <textarea
                rows={3}
                value={managerGlobalNote}
                onChange={(e) => setManagerGlobalNote(e.target.value)}
                placeholder="Add signed approval comments for procurement logs..."
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                />
                </div>
                </div>
            )}

            {activeModal === 'reject_all' && (
                <div className="space-y-3">
                <p className="text-xs text-slate-300">
                This will reject the requested price escalations and maintain current rate baselines across selected items.
                </p>
                <div className="space-y-1">
                <label className="text-xs text-slate-400">Mandatory Rejection Rationale <span className="text-rose-400">*</span></label>
                <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain commercial reasons for rejecting this rate request..."
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-rose-500"
                />
                </div>
                </div>
            )}

            {activeModal === 'request_info' && (
                <div className="space-y-3">
                <p className="text-xs text-slate-300">
                Send this request back to <strong className="text-white">{request.submittedBy.name}</strong> for further supporting documentation or quote attachments.
                </p>
                <div className="space-y-1">
                <label className="text-xs text-slate-400">Required Information Details</label>
                <textarea
                rows={3}
                value={managerGlobalNote}
                onChange={(e) => setManagerGlobalNote(e.target.value)}
                placeholder="Specify what additional quotes or supplier letters are needed..."
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                />
                </div>
                </div>
            )}

            {/* Modal Buttons */}
            <div className="flex justify-end gap-2 pt-2">
            <button
            onClick={() => setActiveModal(null)}
            className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800 transition-colors"
            >
            Cancel
            </button>
            <button
            onClick={submitFinalDecision}
            disabled={isProcessing}
            className={`px-5 py-2 rounded-xl text-xs font-bold text-slate-950 flex items-center gap-2 transition-all ${
                activeModal === 'approve_all'
                ? 'bg-emerald-400 hover:bg-emerald-300'
                : activeModal === 'reject_all'
                ? 'bg-rose-400 hover:bg-rose-300 text-white'
                : 'bg-sky-400 hover:bg-sky-300'
            }`}
            >
            {isProcessing ? (
                <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
            ) : (
                <Send className="w-3.5 h-3.5" />
            )}
            Confirm & Submit Decision
            </button>
            </div>
            </div>
            </div>
        )}

        {/* Success Overlay Dialog */}
        {decisionSubmitted && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 text-center shadow-2xl">
            <div className="w-12 h-12 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-500/30">
            <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
            <h3 className="text-lg font-bold text-white">Decision Recorded & Signed</h3>
            <p className="text-xs text-slate-400 mt-1">
            Price Request <strong className="text-amber-400">{request.id}</strong> decision has been logged into the procurement ledger and notified to submitter.
            </p>
            </div>
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono text-slate-400">
            Approved Net Variance: {formatCurrency(metrics.netApprovedImpact)}
            </div>
            <button
            onClick={() => setDecisionSubmitted(false)}
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors"
            >
            Return to Dashboard
            </button>
            </div>
            </div>
        )}

        </div>
    );
}
