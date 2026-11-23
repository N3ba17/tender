import { Form } from '@inertiajs/react';
import MaterialController from '@/actions/App/Http/Controllers/MaterialController';
import { Button } from '@/components/ui/button';
import { CreatableSelect } from '@/components/ui/creatable-select';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ChangeBadge, RiskBadge } from '@/components/ui/trend-badge';
import { currency } from '@/lib/format';

export type MaterialPrice = {
    id: number;
    price: number;
    previous_price: number | null;
    change_pct: number | null;
    effective_date: string;
    reason: string;
    recorded_by?: string;
};

export type Material = {
    id: number;
    name: string;
    code: string;
    category: string | null;
    supplier: string | null;
    lead_time_days: number | null;
    uom: string;
    current_price: number;
    status: 'active' | 'inactive';
    change_pct: number | null;
    risk_level: 'Low' | 'Medium' | 'High';
    price_history: MaterialPrice[];
};

export const UOMS = [
    'm³',
    'm²',
    'm',
    'kg',
    'Tonne',
    'pcs',
    'Litre',
    'Bag',
    'Roll',
    'Gallon',
    'Nr',
    'Lump Sum',
];

export { ChangeBadge, RiskBadge, currency };

export function MaterialFormDialog({
    material,
    categories,
    onClose,
}: {
    material: Material | null;
    categories: string[];
    onClose: () => void;
}) {
    const isEditing = material !== null;

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {isEditing ? 'Edit Material' : 'Add Material'}
                    </DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? 'Update the material details below.'
                            : 'Add a new raw material. Its initial price is recorded as the first history entry.'}
                    </DialogDescription>
                </DialogHeader>

                <Form
                    {...(isEditing
                        ? MaterialController.update.form(material.id)
                        : MaterialController.store.form())}
                    onSuccess={onClose}
                    className="space-y-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="name">Name</Label>
                                <Input
                                    id="name"
                                    name="name"
                                    defaultValue={material?.name ?? ''}
                                    required
                                    placeholder="e.g. Ready-Mix Concrete Grade C30/37"
                                />
                                {errors.name && (
                                    <p className="text-sm text-destructive">
                                        {errors.name}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <CreatableSelect
                                    id="category"
                                    name="category"
                                    label="Category"
                                    options={categories}
                                    defaultValue={material?.category ?? ''}
                                    placeholder="Select a category"
                                    error={errors.category}
                                />

                                <div className="grid gap-2">
                                    <Label htmlFor="uom">
                                        Unit of Measurement (UOM)
                                    </Label>
                                    <input type="hidden" name="uom" value={material?.uom ?? 'm³'} />
                                    <Select
                                        defaultValue={material?.uom ?? 'm³'}
                                        onValueChange={(value) => {
                                            const hidden = document.querySelector('input[name="uom"][type="hidden"]') as HTMLInputElement | null;

                                            if (hidden) {
                                                hidden.value = value;
                                            }
                                        }}
                                    >
                                        <SelectTrigger
                                            id="uom"
                                            className={errors.uom ? 'border-destructive' : ''}
                                        >
                                            <SelectValue placeholder="Select a unit" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {UOMS.map((uom) => (
                                                <SelectItem key={uom} value={uom}>
                                                    {uom}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.uom && (
                                        <p className="text-sm text-destructive">
                                            {errors.uom}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="supplier">Supplier</Label>
                                    <Input
                                        id="supplier"
                                        name="supplier"
                                        defaultValue={material?.supplier ?? ''}
                                        placeholder="e.g. Cemex Building Supplies"
                                    />
                                    {errors.supplier && (
                                        <p className="text-sm text-destructive">
                                            {errors.supplier}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="lead_time_days">
                                        Lead Time (days)
                                    </Label>
                                    <Input
                                        id="lead_time_days"
                                        name="lead_time_days"
                                        type="number"
                                        min="0"
                                        defaultValue={
                                            material?.lead_time_days ?? ''
                                        }
                                        placeholder="e.g. 7"
                                    />
                                    {errors.lead_time_days && (
                                        <p className="text-sm text-destructive">
                                            {errors.lead_time_days}
                                        </p>
                                    )}
                                </div>

                                {isEditing ? (
                                    <div className="grid gap-2">
                                        <Label htmlFor="status">Status</Label>
                                        <input type="hidden" name="status" value={material.status} />
                                        <Select
                                            defaultValue={material.status}
                                            onValueChange={(value) => {
                                                const hidden = document.querySelector('input[name="status"][type="hidden"]') as HTMLInputElement | null;

                                                if (hidden) {
                                                    hidden.value = value;
                                                }
                                            }}
                                        >
                                            <SelectTrigger
                                                id="status"
                                                className={errors.status ? 'border-destructive' : ''}
                                            >
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="active">Active</SelectItem>
                                                <SelectItem value="inactive">Inactive</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        {errors.status && (
                                            <p className="text-sm text-destructive">
                                                {errors.status}
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <div className="grid gap-2">
                                        <Label htmlFor="current_price">
                                            Initial Price
                                        </Label>
                                        <Input
                                            id="current_price"
                                            name="current_price"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            defaultValue=""
                                            required
                                            placeholder="0.00"
                                        />
                                        {errors.current_price && (
                                            <p className="text-sm text-destructive">
                                                {errors.current_price}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>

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
                                    disabled={processing}
                                    className="bg-amber-500 text-slate-950 hover:bg-amber-400"
                                >
                                    {isEditing
                                        ? 'Save Changes'
                                        : 'Create Material'}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}


