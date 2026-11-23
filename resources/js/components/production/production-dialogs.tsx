import { useForm } from '@inertiajs/react';
import React, { useState } from 'react';
import ProductionController from '@/actions/App/Http/Controllers/ProductionController';
import { ProductionBuilder } from '@/components/production/production-builder';
import type { BuilderLine } from '@/components/production/production-builder';
import { PRODUCTION_UOMS } from '@/components/production/production-core';
import type {
    LadderPcts,
    PickerItem,
} from '@/components/production/production-core';
import { Button } from '@/components/ui/button';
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

export type {
    Ladder,
    LadderInput,
    LadderPcts,
    PickerItem,
    Production,
    ProductionLine,
} from '@/components/production/production-core';

export {
    PRODUCTION_UOMS,
    computeLadder,
} from '@/components/production/production-core';

export function CreateProductionDialog({
    onClose,
    materials,
    labor,
    equipment,
    subProductions,
}: {
    onClose: () => void;
    materials: PickerItem[];
    labor: PickerItem[];
    equipment: PickerItem[];
    subProductions: PickerItem[];
}) {
    const [lines, setLines] = useState<BuilderLine[]>([]);

    const form = useForm({
        name: '',
        description: '',
        uom: 'm³',
        quantity: '1',
        status: 'draft',
        job_overhead_pct: '10',
        company_overhead_pct: '10',
        contingency_pct: '5',
        profit_pct: '10',
    });

    const submit = (event: React.FormEvent) => {
        event.preventDefault();

        form.transform((data) => ({
            ...data,
            resources: lines.map((line) => ({
                resource_type: line.resource_type,
                resource_id: line.resource_id,
                quantity_per_unit: line.quantity_per_unit,
                utilization_factor:
                    line.resource_type === 'labor'
                        ? (line.utilization_factor ?? 1)
                        : null,
                no_of_labor:
                    line.resource_type === 'labor'
                        ? (line.no_of_labor ?? 1)
                        : null,
                waste_pct:
                    line.resource_type === 'material' ||
                    line.resource_type === 'production'
                        ? line.waste_pct
                        : 0,
            })),
        }));

        form.post(ProductionController.store.url(), {
            onSuccess: onClose,
        });
    };

    const pcts: LadderPcts = {
        job_overhead_pct: parseFloat(form.data.job_overhead_pct) || 0,
        company_overhead_pct: parseFloat(form.data.company_overhead_pct) || 0,
        contingency_pct: parseFloat(form.data.contingency_pct) || 0,
        profit_pct: parseFloat(form.data.profit_pct) || 0,
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Create Production Item</DialogTitle>
                    <DialogDescription>
                        Define the work item, add materials, labor and
                        equipment, and the cost is calculated live using their
                        latest rates.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-6">
                    <div className="grid gap-2">
                        <Label htmlFor="name">Item Name</Label>
                        <Input
                            id="name"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            required
                            placeholder="e.g. Cast 200mm RC raft slab"
                        />
                        {form.errors.name && (
                            <p className="text-sm text-destructive">
                                {form.errors.name}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="description">
                            Description / Assumptions
                        </Label>
                        <textarea
                            id="description"
                            rows={2}
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData('description', event.target.value)
                            }
                            placeholder="Scope notes, waste assumptions, delivery constraints…"
                            className="flex min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50"
                        />
                        {form.errors.description && (
                            <p className="text-sm text-destructive">
                                {form.errors.description}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="grid gap-2">
                            <Label htmlFor="uom">Unit of Measure</Label>
                            <select
                                id="uom"
                                value={form.data.uom}
                                onChange={(event) =>
                                    form.setData('uom', event.target.value)
                                }
                                className="h-9 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50"
                            >
                                {PRODUCTION_UOMS.map((uom) => (
                                    <option key={uom} value={uom}>
                                        {uom}
                                    </option>
                                ))}
                            </select>
                            {form.errors.uom && (
                                <p className="text-sm text-destructive">
                                    {form.errors.uom}
                                </p>
                            )}
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="quantity">Quantity</Label>
                            <Input
                                id="quantity"
                                type="number"
                                step="0.01"
                                min="0"
                                value={form.data.quantity}
                                onChange={(event) =>
                                    form.setData('quantity', event.target.value)
                                }
                                required
                            />
                            {form.errors.quantity && (
                                <p className="text-sm text-destructive">
                                    {form.errors.quantity}
                                </p>
                            )}
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="status">Status</Label>
                            <select
                                id="status"
                                value={form.data.status}
                                onChange={(event) =>
                                    form.setData('status', event.target.value)
                                }
                                className="h-9 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50"
                            >
                                <option value="draft">Draft</option>
                                <option value="finalized">Finalized</option>
                            </select>
                            {form.errors.status && (
                                <p className="text-sm text-destructive">
                                    {form.errors.status}
                                </p>
                            )}
                        </div>
                    </div>

                    <ProductionBuilder
                        lines={lines}
                        setLines={setLines}
                        materials={materials}
                        labor={labor}
                        equipment={equipment}
                        subProductions={subProductions}
                        pcts={pcts}
                        onPctChange={(field, value) =>
                            form.setData(field, value)
                        }
                        quantity={form.data.quantity}
                        onQuantityChange={(value) =>
                            form.setData('quantity', value)
                        }
                        uom={form.data.uom}
                    />

                    {form.errors.resources && (
                        <p className="text-sm text-destructive">
                            {form.errors.resources}
                        </p>
                    )}

                    <DialogFooter className="gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="bg-amber-500 text-slate-950 hover:bg-amber-400"
                        >
                            Create Item
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export { ChangeBadge, RiskBadge } from '@/components/ui/trend-badge';
export { currency } from '@/lib/format';
