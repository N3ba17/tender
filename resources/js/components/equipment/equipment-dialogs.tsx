import { Form } from '@inertiajs/react';
import { useState } from 'react';
import EquipmentController from '@/actions/App/Http/Controllers/EquipmentController';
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

export type EquipmentRate = {
    id: number;
    rate: number | null;
    previous_rate: number | null;
    change_pct: number | null;
    fuel_rate_per_hour: number | null;
    maintenance_rate_per_hour: number | null;
    effective_date: string;
    reason: string;
    recorded_by?: string;
};

export type DepreciationScheduleRow = {
    year: number;
    annual_depreciation: number;
    accumulated_depreciation: number;
    book_value: number;
};

export type Depreciation = {
    annual_depreciation: number;
    accumulated_depreciation: number;
    book_value: number;
    ownership_cost_per_hour: number | null;
    schedule: DepreciationScheduleRow[];
};

export type Equipment = {
    id: number;
    name: string;
    code: string;
    category: string | null;
    brand_model: string | null;
    serial_number: string | null;
    plate_number: string | null;
    ownership_type: 'rented' | 'owned';
    uom: string;
    status: 'active' | 'inactive';
    rental_rate: number | null;
    lessor: string | null;
    purchase_cost: number | null;
    purchase_date: string | null;
    salvage_value: number;
    useful_life_years: number | null;
    annual_working_hours: number;
    fuel_rate_per_hour: number | null;
    maintenance_rate_per_hour: number | null;
    operating_cost_per_hour: number;
    depreciation: Depreciation | null;
    ownership_cost_per_hour: number | null;
    total_rate_per_hour: number | null;
    change_pct: number | null;
    risk_level: 'Low' | 'Medium' | 'High';
    rate_history: EquipmentRate[];
};

export const EQUIPMENT_BASIS = ['Hour', 'Day', 'Week', 'Month'];

export const EQUIPMENT_CATEGORIES = [
    'Earthmoving',
    'Lifting & Cranes',
    'Concrete & Paving',
    'Compaction',
    'Transport & Haulage',
    'Power & Tools',
];

export function EquipmentFormDialog({
    equipment,
    onClose,
}: {
    equipment: Equipment | null;
    onClose: () => void;
}) {
    const isEditing = equipment !== null;
    const [ownershipType, setOwnershipType] = useState<Equipment['ownership_type']>(
        equipment?.ownership_type ?? 'rented',
    );

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Equipment' : 'Add Equipment'}</DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? 'Update the equipment details below. Rates and operating costs are changed via "Adjust Rate & Costs".'
                            : 'Add a new piece of plant. A rental unit starts with an initial rate entry.'}
                    </DialogDescription>
                </DialogHeader>

                <Form
                    {...(isEditing
                        ? EquipmentController.update.form(equipment.id)
                        : EquipmentController.store.form())}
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
                                    defaultValue={equipment?.name ?? ''}
                                    required
                                    placeholder="e.g. 50-Tonne Tower Crane"
                                />
                                {errors.name && (
                                    <p className="text-sm text-destructive">{errors.name}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <CreatableSelect
                                    id="category"
                                    name="category"
                                    label="Category"
                                    options={EQUIPMENT_CATEGORIES}
                                    defaultValue={equipment?.category ?? ''}
                                    placeholder="Select a category"
                                    error={errors.category}
                                />

                                <div className="grid gap-2">
                                    <Label htmlFor="brand_model">Brand / Model</Label>
                                    <Input
                                        id="brand_model"
                                        name="brand_model"
                                        defaultValue={equipment?.brand_model ?? ''}
                                        placeholder="e.g. Liebherr 130 EC-B"
                                    />
                                    {errors.brand_model && (
                                        <p className="text-sm text-destructive">
                                            {errors.brand_model}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="serial_number">Serial Number</Label>
                                    <Input
                                        id="serial_number"
                                        name="serial_number"
                                        defaultValue={equipment?.serial_number ?? ''}
                                        placeholder="e.g. SN-2849-A7"
                                    />
                                    {errors.serial_number && (
                                        <p className="text-sm text-destructive">
                                            {errors.serial_number}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="plate_number">Registration / Plate</Label>
                                    <Input
                                        id="plate_number"
                                        name="plate_number"
                                        defaultValue={equipment?.plate_number ?? ''}
                                        placeholder="e.g. 284-EPX-01"
                                    />
                                    {errors.plate_number && (
                                        <p className="text-sm text-destructive">
                                            {errors.plate_number}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="ownership_type">Ownership</Label>
                                    <input type="hidden" name="ownership_type" value={ownershipType} />
                                    <Select
                                        value={ownershipType}
                                        onValueChange={(value) => {
                                            setOwnershipType(value as Equipment['ownership_type']);

                                            const hidden = document.querySelector('input[name="ownership_type"][type="hidden"]') as HTMLInputElement | null;

                                            if (hidden) {
                                                hidden.value = value;
                                            }
                                        }}
                                    >
                                        <SelectTrigger
                                            id="ownership_type"
                                            className={errors.ownership_type ? 'border-destructive' : ''}
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="rented">Rented</SelectItem>
                                            <SelectItem value="owned">Owned</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {errors.ownership_type && (
                                        <p className="text-sm text-destructive">
                                            {errors.ownership_type}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="uom">Pricing Basis</Label>
                                    <input type="hidden" name="uom" value={equipment?.uom ?? 'Hour'} />
                                    <Select
                                        defaultValue={equipment?.uom ?? 'Hour'}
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
                                            {EQUIPMENT_BASIS.map((basis) => (
                                                <SelectItem key={basis} value={basis}>
                                                    Per {basis}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.uom && (
                                        <p className="text-sm text-destructive">{errors.uom}</p>
                                    )}
                                </div>
                            </div>

                            {isEditing && (
                                <div className="grid gap-2">
                                    <Label htmlFor="status">Status</Label>
                                    <input type="hidden" name="status" value={equipment.status} />
                                    <Select
                                        defaultValue={equipment.status}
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
                            )}

                            {ownershipType === 'rented' ? (
                                <div className="grid grid-cols-1 gap-4 rounded-md border bg-accent/40 p-4 sm:grid-cols-2">
                                    <div className="col-span-full">
                                        <p className="text-sm font-semibold">Rental Details</p>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="rental_rate">Rental Rate</Label>
                                        <Input
                                            id="rental_rate"
                                            name="rental_rate"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            required
                                            defaultValue={equipment?.rental_rate ?? ''}
                                            placeholder="0.00"
                                        />
                                        {errors.rental_rate && (
                                            <p className="text-sm text-destructive">
                                                {errors.rental_rate}
                                            </p>
                                        )}
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="lessor">Lessor / Supplier</Label>
                                        <Input
                                            id="lessor"
                                            name="lessor"
                                            defaultValue={equipment?.lessor ?? ''}
                                            placeholder="e.g. Liebherr Plant Hire Co."
                                        />
                                        {errors.lessor && (
                                            <p className="text-sm text-destructive">
                                                {errors.lessor}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-4 rounded-md border bg-accent/40 p-4 sm:grid-cols-2">
                                    <div className="col-span-full">
                                        <p className="text-sm font-semibold">
                                            Ownership & Depreciation (Straight-Line)
                                        </p>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="purchase_cost">Purchase Cost</Label>
                                        <Input
                                            id="purchase_cost"
                                            name="purchase_cost"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            required
                                            defaultValue={equipment?.purchase_cost ?? ''}
                                            placeholder="0.00"
                                        />
                                        {errors.purchase_cost && (
                                            <p className="text-sm text-destructive">
                                                {errors.purchase_cost}
                                            </p>
                                        )}
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="purchase_date">Purchase Date</Label>
                                        <Input
                                            id="purchase_date"
                                            name="purchase_date"
                                            type="date"
                                            required
                                            defaultValue={equipment?.purchase_date ?? ''}
                                        />
                                        {errors.purchase_date && (
                                            <p className="text-sm text-destructive">
                                                {errors.purchase_date}
                                            </p>
                                        )}
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="salvage_value">Residual Value</Label>
                                        <Input
                                            id="salvage_value"
                                            name="salvage_value"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            defaultValue={equipment?.salvage_value ?? '0'}
                                            placeholder="0.00"
                                        />
                                        {errors.salvage_value && (
                                            <p className="text-sm text-destructive">
                                                {errors.salvage_value}
                                            </p>
                                        )}
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="useful_life_years">Useful Life (years)</Label>
                                        <Input
                                            id="useful_life_years"
                                            name="useful_life_years"
                                            type="number"
                                            min="1"
                                            max="100"
                                            required
                                            defaultValue={equipment?.useful_life_years ?? ''}
                                            placeholder="e.g. 10"
                                        />
                                        {errors.useful_life_years && (
                                            <p className="text-sm text-destructive">
                                                {errors.useful_life_years}
                                            </p>
                                        )}
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="annual_working_hours">
                                            Working Hours / Year
                                        </Label>
                                        <Input
                                            id="annual_working_hours"
                                            name="annual_working_hours"
                                            type="number"
                                            min="1"
                                            max="8760"
                                            defaultValue={equipment?.annual_working_hours ?? 2000}
                                        />
                                        {errors.annual_working_hours && (
                                            <p className="text-sm text-destructive">
                                                {errors.annual_working_hours}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}

                            <DialogFooter className="gap-2">
                                <Button type="button" variant="outline" onClick={onClose}>
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="bg-amber-500 text-slate-950 hover:bg-amber-400"
                                >
                                    {isEditing ? 'Save Changes' : 'Create Equipment'}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}


