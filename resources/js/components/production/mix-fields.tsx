import React from 'react';
import { CEMENT_TYPES } from '@/components/production/production-core';
import type { PickerItem } from '@/components/production/production-core';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/**
 * The mix-design register columns and spec fields, shared by the create
 * dialog and the show editor so the two forms never drift apart.
 *
 * Every value is a string (Inertia useForm convention) and is converted to
 * a number or null on submit.
 */
export type MixFieldKey =
    | 'firm_name'
    | 'grade'
    | 'cement_type'
    | 'cement_brand_material_id'
    | 'trial_no'
    | 'designation_year'
    | 'target_strength_mpa'
    | 'slump_mm'
    | 'wc_ratio'
    | 'max_wc_ratio'
    | 'density_kg_m3'
    | 'batch_volume';

export type MixFieldValues = Record<MixFieldKey, string>;

const REGISTER_FIELDS: {
    key: MixFieldKey;
    label: string;
    placeholder?: string;
    type?: 'text' | 'number';
    step?: string;
    min?: string;
    max?: string;
}[] = [
    {
        key: 'firm_name',
        label: 'Firm name / Batching name',
        placeholder: 'e.g. Blue Nile Batching Plant',
    },
    { key: 'grade', label: 'Class', placeholder: 'e.g. C30/37' },
    { key: 'trial_no', label: 'Trial No.', type: 'number', min: '1' },
    {
        key: 'designation_year',
        label: 'Designation Year',
        type: 'number',
        min: '1900',
        max: '2100',
    },
];

const SPEC_FIELDS: {
    key: MixFieldKey;
    label: string;
    unit?: string;
    step?: string;
    min?: string;
    max?: string;
}[] = [
    {
        key: 'target_strength_mpa',
        label: 'Target strength',
        unit: 'MPa',
        step: '0.1',
        min: '0',
    },
    {
        key: 'slump_mm',
        label: 'Target slump',
        unit: 'mm',
        step: '0.1',
        min: '0',
    },
    {
        key: 'wc_ratio',
        label: 'Design w/c ratio',
        step: '0.001',
        min: '0',
        max: '1',
    },
    {
        key: 'max_wc_ratio',
        label: 'Max w/c ratio',
        step: '0.001',
        min: '0',
        max: '1',
    },
    {
        key: 'density_kg_m3',
        label: 'Design density',
        unit: 'kg/m³',
        step: '0.01',
        min: '0',
    },
    {
        key: 'batch_volume',
        label: 'Batch volume',
        unit: 'm³',
        step: '0.001',
        min: '0',
    },
];

function FieldError({ message }: { message?: string }) {
    if (!message) {
        return null;
    }

    return <p className="text-sm text-destructive">{message}</p>;
}

export function MixRegisterFields({
    values,
    onChange,
    errors = {},
    materials,
}: {
    values: MixFieldValues;
    onChange: (key: MixFieldKey, value: string) => void;
    errors?: Record<string, string | undefined>;
    materials: PickerItem[];
}) {
    return (
        <div className="space-y-4 rounded-lg border border-violet-500/30 bg-violet-500/5 p-4">
            <div>
                <p className="text-xs font-semibold tracking-wider text-violet-600 uppercase dark:text-violet-400">
                    Mix design register
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                    All register fields are required for a mix design.
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                {REGISTER_FIELDS.map((field) => (
                    <div key={field.key} className="grid gap-2">
                        <Label htmlFor={`mix-${field.key}`}>
                            {field.label}
                        </Label>
                        <Input
                            id={`mix-${field.key}`}
                            type={field.type ?? 'text'}
                            step={field.step}
                            min={field.min}
                            max={field.max}
                            value={values[field.key]}
                            onChange={(event) =>
                                onChange(field.key, event.target.value)
                            }
                            placeholder={field.placeholder}
                        />
                        <FieldError message={errors[field.key]} />
                    </div>
                ))}

                <div className="grid gap-2">
                    <Label htmlFor="mix-cement_type">Cement type</Label>
                    <select
                        id="mix-cement_type"
                        value={values.cement_type}
                        onChange={(event) =>
                            onChange('cement_type', event.target.value)
                        }
                        className="h-9 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50"
                    >
                        {CEMENT_TYPES.map((type) => (
                            <option key={type} value={type}>
                                {type}
                            </option>
                        ))}
                    </select>
                    <FieldError message={errors.cement_type} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="mix-cement_brand">Cement brand</Label>
                    <select
                        id="mix-cement_brand"
                        value={values.cement_brand_material_id}
                        onChange={(event) =>
                            onChange(
                                'cement_brand_material_id',
                                event.target.value,
                            )
                        }
                        className="h-9 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50"
                    >
                        <option value="">Select a material…</option>
                        {materials.map((material) => (
                            <option
                                key={material.id}
                                value={String(material.id)}
                            >
                                {material.code} — {material.name}
                            </option>
                        ))}
                    </select>
                    <FieldError message={errors.cement_brand_material_id} />
                </div>
            </div>
        </div>
    );
}

export function MixSpecFields({
    values,
    onChange,
    errors = {},
}: {
    values: MixFieldValues;
    onChange: (key: MixFieldKey, value: string) => void;
    errors?: Record<string, string | undefined>;
}) {
    return (
        <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-700 dark:bg-slate-800/40">
            <div>
                <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    Design specification
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                    Used for compliance warnings and the batch calculator.
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
                {SPEC_FIELDS.map((field) => (
                    <div key={field.key} className="grid gap-2">
                        <Label htmlFor={`mix-${field.key}`}>
                            {field.label}
                            {field.unit && (
                                <span className="ml-1 text-muted-foreground">
                                    ({field.unit})
                                </span>
                            )}
                        </Label>
                        <Input
                            id={`mix-${field.key}`}
                            type="number"
                            step={field.step}
                            min={field.min}
                            max={field.max}
                            value={values[field.key]}
                            onChange={(event) =>
                                onChange(field.key, event.target.value)
                            }
                        />
                        <FieldError message={errors[field.key]} />
                    </div>
                ))}
            </div>
        </div>
    );
}
