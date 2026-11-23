import { Head, Link, router } from '@inertiajs/react';
import { FileText, Plus, Eye, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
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

type Request = {
    id: number;
    reference_number: string;
    status: string;
    notes: string | null;
    items_count: number;
    submitted_by: string;
    created_at: string;
    reviewed_at: string | null;
};

type Counts = {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
};

const statusStyles: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
    approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
    rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

export default function PriceRequestsIndex({
    requests,
    counts,
}: {
    requests: Request[];
    counts: Counts;
}) {
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [deleteId, setDeleteId] = useState<number | null>(null);

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();

        return requests.filter((r) => {
            const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
            const matchesSearch =
                !q ||
                r.reference_number.toLowerCase().includes(q) ||
                r.submitted_by.toLowerCase().includes(q) ||
                (r.notes ?? '').toLowerCase().includes(q);

            return matchesStatus && matchesSearch;
        });
    }, [requests, search, statusFilter]);

    function handleDelete() {
        if (!deleteId) return;

        router.delete(`/price-requests/${deleteId}`, {
            onSuccess: () => setDeleteId(null),
        });
    }

    return (
        <>
            <Head title="Price Requests" />

            <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Price Adjustment Requests
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Submit and track price change requests for materials, labor, and equipment
                        </p>
                    </div>

                    <Button
                        asChild
                        className="bg-amber-500 text-slate-950 shadow-sm hover:bg-amber-400"
                    >
                        <Link href="/price-requests/create">
                            <Plus className="size-4" />
                            New Request
                        </Link>
                    </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Requests
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <span className="text-2xl font-semibold">{counts.total}</span>
                        </CardContent>
                    </Card>
                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Pending
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <span className="text-2xl font-semibold text-amber-600">{counts.pending}</span>
                        </CardContent>
                    </Card>
                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Approved
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <span className="text-2xl font-semibold text-emerald-600">{counts.approved}</span>
                        </CardContent>
                    </Card>
                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Rejected
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <span className="text-2xl font-semibold text-red-600">{counts.rejected}</span>
                        </CardContent>
                    </Card>
                </div>

                <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                    <CardHeader>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <FileText className="size-5" />
                                Requests
                            </CardTitle>
                            <div className="flex items-center gap-2">
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                                >
                                    <option value="all">All Status</option>
                                    <option value="pending">Pending</option>
                                    <option value="approved">Approved</option>
                                    <option value="rejected">Rejected</option>
                                </select>
                                <Input
                                    placeholder="Search requests..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="w-64"
                                />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 dark:border-slate-700">
                                        <th className="w-[140px] px-4 py-3 text-left font-medium text-muted-foreground">
                                            Reference
                                        </th>
                                        <th className="w-[110px] px-4 py-3 text-left font-medium text-muted-foreground">
                                            Status
                                        </th>
                                        <th className="w-[80px] px-4 py-3 text-center font-medium text-muted-foreground">
                                            Items
                                        </th>
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                                            Submitted By
                                        </th>
                                        <th className="w-[120px] px-4 py-3 text-left font-medium text-muted-foreground">
                                            Date
                                        </th>
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                                            Notes
                                        </th>
                                        <th className="w-[100px] px-4 py-3 text-right font-medium text-muted-foreground">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-4 py-12 text-center text-muted-foreground"
                                            >
                                                No requests found.
                                            </td>
                                        </tr>
                                    ) : (
                                        filtered.map((request) => (
                                            <tr
                                                key={request.id}
                                                className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                                            >
                                                <td className="px-4 py-3 font-mono text-xs font-medium">
                                                    {request.reference_number}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Badge
                                                        className={
                                                            statusStyles[request.status] ?? ''
                                                        }
                                                    >
                                                        {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3 text-center text-muted-foreground">
                                                    {request.items_count}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {request.submitted_by}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground text-xs">
                                                    {request.created_at}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground text-xs max-w-[200px] truncate">
                                                    {request.notes ?? '—'}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="View details"
                                                            asChild
                                                        >
                                                            <Link href={`/price-requests/${request.id}`}>
                                                                <Eye className="size-4" />
                                                            </Link>
                                                        </Button>
                                                        {request.status === 'pending' && (
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                title="Delete request"
                                                                onClick={() => setDeleteId(request.id)}
                                                            >
                                                                <Trash2 className="size-4 text-red-500" />
                                                            </Button>
                                                        )}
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

            <Dialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Request</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete this request? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteId(null)}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDelete}>
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
