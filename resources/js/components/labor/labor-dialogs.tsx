import { Form } from '@inertiajs/react';
import LaborController from '@/actions/App/Http/Controllers/LaborController';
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

export type LaborRate = {
    id: number;
    rate: number;
    previous_rate: number | null;
    change_pct: number | null;
    effective_date: string;
    reason: string;
    recorded_by?: string;
};

export type Labor = {
    id: number;
    name: string;
    code: string;
    category: string | null;
    uom: string;
    current_rate: number;
    status: 'active' | 'inactive';
    change_pct: number | null;
    risk_level: 'Low' | 'Medium' | 'High';
    rate_history: LaborRate[];
};

export const LABOR_UOMS = ['Hour', 'Day', 'Week', 'Month'];

export const LABOR_CATEGORIES = [
    'Masonry & Plastering',
    'Concrete & Formwork',
    'Steel Fixing & Welding',
    'Carpentry & Formwork',
    'MEP & Electrical',
    'Painting & Finishes',
    'General Labor',
];

export { ChangeBadge, RiskBadge, currency };

export function LaborFormDialog({
    labor,
    categories,
    onClose,
}: {
    labor: Labor | null;
    categories: string[];
    onClose: () => void;
}) {
    const isEditing = labor !== null;

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {isEditing ? 'Edit Labor Role' : 'Add Labor Role'}
                    </DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? 'Update the labor role details below.'
                            : 'Add a new trade role. Its initial rate is recorded as the first history entry.'}
                    </DialogDescription>
                </DialogHeader>

                <Form
                    {...(isEditing
                        ? LaborController.update.form(labor.id)
                        : LaborController.store.form())}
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
                                    defaultValue={labor?.name ?? ''}
                                    required
                                    placeholder="e.g. Skilled Masonry & Bricklaying Gang"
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
                                    label="Trade Category"
                                    options={categories}
                                    defaultValue={labor?.category ?? ''}
                                    placeholder="Select a category"
                                    error={errors.category}
                                />

                                <div className="grid gap-2">
                                    <Label htmlFor="uom">Pricing Basis</Label>
                                    <input type="hidden" name="uom" value={labor?.uom ?? 'Hour'} />
                                    <Select
                                        defaultValue={labor?.uom ?? 'Hour'}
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
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {LABOR_UOMS.map((uom) => (
                                                <SelectItem key={uom} value={uom}>
                                                    Per {uom}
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

                                {isEditing ? (
                                    <div className="grid gap-2">
                                        <Label htmlFor="status">Status</Label>
                                        <input type="hidden" name="status" value={labor.status} />
                                        <Select
                                            defaultValue={labor.status}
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
                                        <Label htmlFor="current_rate">
                                            Initial Rate ({labor?.uom ?? 'Hour'})
                                        </Label>
                                        <Input
                                            id="current_rate"
                                            name="current_rate"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            defaultValue=""
                                            required
                                            placeholder="0.00"
                                        />
                                        {errors.current_rate && (
                                            <p className="text-sm text-destructive">
                                                {errors.current_rate}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>

                            <DialogFooter className="gap-2">
                                <Button type="button" variant="outline" onClick={onClose}>
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="bg-amber-500 text-slate-950 hover:bg-amber-400"
                                >
                                    {isEditing ? 'Save Changes' : 'Create Labor Role'}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}


