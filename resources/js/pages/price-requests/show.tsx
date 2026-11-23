import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Package, Users, Wrench } from 'lucide-react';
import React from 'react';
import { currency } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type RequestItem = {
    id: number;
    resource_type: string;
    resource_id: number;
    current_price: number;
    proposed_price: number;
    reason: string;
    resource_name: string;
    resource_code: string;
    resource_uom: string;
};

type Request = {
    id: number;
    reference_number: string;
    status: string;
    notes: string | null;
    submitted_by: string;
    created_at: string;
    reviewed_by: string | null;
    reviewed_at: string | null;
    review_notes: string | null;
    items: RequestItem[];
};

const statusStyles: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
    approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
    rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

const typeIcons: Record<string, typeof Package> = {
    material: Package,
    labor: Users,
    equipment: Wrench,
};

export default function PriceRequestShow({
    request: priceRequest,
}: {
    request: Request;
}) {
    function handleDelete() {
        router.delete(`/price-requests/${priceRequest.id}`);
    }

    return (
        <>
            <Head title={priceRequest.reference_number} />

            <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="icon" asChild>
                            <a href="/price-requests">
                                <ArrowLeft className="size-4" />
                            </a>
                        </Button>
                        <div>
                            <h1 className="text-2xl font-semibold tracking-tight font-mono">
                                {priceRequest.reference_number}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Submitted by {priceRequest.submitted_by} on {priceRequest.created_at}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge className={statusStyles[priceRequest.status] ?? ''}>
                            {priceRequest.status}
                        </Badge>
                        {priceRequest.status === 'pending' && (
                            <Button variant="destructive" size="sm" onClick={handleDelete}>
                                Delete
                            </Button>
                        )}
                    </div>
                </div>

                {priceRequest.notes && (
                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Notes
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm">{priceRequest.notes}</p>
                        </CardContent>
                    </Card>
                )}

                {priceRequest.reviewed_by && (
                    <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Review
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-1">
                            <p className="text-sm">
                                Reviewed by <span className="font-medium">{priceRequest.reviewed_by}</span> on{' '}
                                {priceRequest.reviewed_at}
                            </p>
                            {priceRequest.review_notes && (
                                <p className="text-sm text-muted-foreground">
                                    {priceRequest.review_notes}
                                </p>
                            )}
                        </CardContent>
                    </Card>
                )}

                <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                    <CardHeader>
                        <CardTitle className="text-sm font-medium">
                            Items ({priceRequest.items.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 dark:border-slate-700">
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                                            Type
                                        </th>
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                                            Code
                                        </th>
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                                            Name
                                        </th>
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                                            UoM
                                        </th>
                                        <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                                            Current Price
                                        </th>
                                        <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                                            Proposed Price
                                        </th>
                                        <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                                            Change
                                        </th>
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                                            Reason
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {priceRequest.items.map((item) => {
                                        const TypeIcon = typeIcons[item.resource_type] ?? Package;
                                        const change =
                                            item.current_price > 0
                                                ? ((item.proposed_price - item.current_price) /
                                                      item.current_price) *
                                                  100
                                                : 0;

                                        return (
                                            <tr
                                                key={item.id}
                                                className="border-b border-slate-100 dark:border-slate-800"
                                            >
                                                <td className="px-4 py-3">
                                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase">
                                                        <TypeIcon className="size-3" />
                                                        {item.resource_type}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                                                    {item.resource_code}
                                                </td>
                                                <td className="px-4 py-3 font-medium">
                                                    {item.resource_name}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">
                                                    {item.resource_uom}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    {currency(item.current_price)}
                                                </td>
                                                <td className="px-4 py-3 text-right font-medium">
                                                    {currency(item.proposed_price)}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <span
                                                        className={
                                                            change > 0
                                                                ? 'text-emerald-600'
                                                                : change < 0
                                                                  ? 'text-red-600'
                                                                  : 'text-muted-foreground'
                                                        }
                                                    >
                                                        {change > 0 ? '+' : ''}
                                                        {change.toFixed(1)}%
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground max-w-[200px] truncate">
                                                    {item.reason}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
