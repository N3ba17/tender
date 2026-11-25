import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import React from 'react';
import {
    MixRegisterFields,
    MixSpecFields,
} from '@/components/production/mix-fields';
import type {
    MixFieldKey,
    MixFieldValues,
} from '@/components/production/mix-fields';
import { MixReport } from '@/components/production/mix-panels';
import { ProductionBuilder } from '@/components/production/production-builder';
import type { BuilderLine } from '@/components/production/production-builder';
import { PRODUCTION_UOMS } from '@/components/production/production-dialogs';
import type {
    PickerItem,
    Production,
} from '@/components/production/production-dialogs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { index as productionsIndex } from '@/routes/productions';
import { destroy, update } from '@/routes/productions';

export default function ProductionShow({
    production,
    materials,
    labor,
    equipment,
    subProductions,
}: {
    production: Production;
    materials: PickerItem[];
    labor: PickerItem[];
    equipment: PickerItem[];
    subProductions: PickerItem[];
}) {
    return (
        <>
            <Head title={production.name} />
            <Editor
                key={production.updated_at ?? production.id}
                production={production}
                materials={materials}
                labor={labor}
                equipment={equipment}
                subProductions={subProductions}
            />
        </>
    );
}

function Editor({
    production,
    materials,
    labor,
    equipment,
    subProductions,
}: {
    production: Production;
    materials: PickerItem[];
    labor: PickerItem[];
    equipment: PickerItem[];
    subProductions: PickerItem[];
}) {
    const [lines, setLines] = React.useState<BuilderLine[]>(
        production.lines.map((line) => ({ ...line, key: `line-${line.id}` })),
    );

    const isMix = production.type === 'mix_design';

    const form = useForm({
        name: production.name,
        description: production.description ?? '',
        uom: production.uom,
        quantity: String(production.quantity),
        status: production.status,
        job_overhead_pct: String(production.job_overhead_pct),
        company_overhead_pct: String(production.company_overhead_pct),
        contingency_pct: String(production.contingency_pct),
        profit_pct: String(production.profit_pct),
        firm_name: production.firm_name ?? '',
        grade: production.grade ?? '',
        cement_type: production.cement_type ?? 'OPC',
        cement_brand_material_id:
            production.cement_brand_material_id !== null
                ? String(production.cement_brand_material_id)
                : '',
        trial_no:
            production.trial_no !== null ? String(production.trial_no) : '',
        designation_year:
            production.designation_year !== null
                ? String(production.designation_year)
                : '',
        target_strength_mpa:
            production.target_strength_mpa !== null
                ? String(production.target_strength_mpa)
                : '',
        slump_mm:
            production.slump_mm !== null ? String(production.slump_mm) : '',
        wc_ratio:
            production.wc_ratio !== null ? String(production.wc_ratio) : '',
        max_wc_ratio:
            production.max_wc_ratio !== null
                ? String(production.max_wc_ratio)
                : '',
        density_kg_m3:
            production.density_kg_m3 !== null
                ? String(production.density_kg_m3)
                : '',
        batch_volume:
            production.batch_volume !== null
                ? String(production.batch_volume)
                : '',
    });

    const mixValues: MixFieldValues = {
        firm_name: form.data.firm_name,
        grade: form.data.grade,
        cement_type: form.data.cement_type,
        cement_brand_material_id: form.data.cement_brand_material_id,
        trial_no: form.data.trial_no,
        designation_year: form.data.designation_year,
        target_strength_mpa: form.data.target_strength_mpa,
        slump_mm: form.data.slump_mm,
        wc_ratio: form.data.wc_ratio,
        max_wc_ratio: form.data.max_wc_ratio,
        density_kg_m3: form.data.density_kg_m3,
        batch_volume: form.data.batch_volume,
    };

    const setMixValue = (key: MixFieldKey, value: string) =>
        form.setData(key, value);

    const errors = form.errors as Record<string, string | undefined>;

    const submit = (event: React.FormEvent) => {
        event.preventDefault();

        const nullable = (value: string) =>
            value === '' ? null : Number(value);

        form.transform((data) => ({
            ...data,
            firm_name: isMix ? data.firm_name : null,
            grade: isMix ? data.grade : null,
            cement_type: isMix ? data.cement_type : null,
            cement_brand_material_id: isMix
                ? nullable(data.cement_brand_material_id)
                : null,
            trial_no: isMix ? nullable(data.trial_no) : null,
            designation_year: isMix ? nullable(data.designation_year) : null,
            target_strength_mpa: isMix
                ? nullable(data.target_strength_mpa)
                : null,
            slump_mm: isMix ? nullable(data.slump_mm) : null,
            wc_ratio: isMix ? nullable(data.wc_ratio) : null,
            max_wc_ratio: isMix ? nullable(data.max_wc_ratio) : null,
            density_kg_m3: isMix ? nullable(data.density_kg_m3) : null,
            batch_volume: isMix ? nullable(data.batch_volume) : null,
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
                constituent_role:
                    line.resource_type === 'material'
                        ? line.constituent_role
                        : null,
            })),
        }));

        form.put(update.url(production.id));
    };

    const confirmDelete = () => {
        if (window.confirm(`Remove "${production.name}"?`)) {
            router.delete(destroy.url(production.id));
        }
    };

    const pcts = {
        job_overhead_pct: parseFloat(form.data.job_overhead_pct) || 0,
        company_overhead_pct: parseFloat(form.data.company_overhead_pct) || 0,
        contingency_pct: parseFloat(form.data.contingency_pct) || 0,
        profit_pct: parseFloat(form.data.profit_pct) || 0,
    };

    return (
        <form onSubmit={submit} className="flex flex-col gap-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex items-start gap-3">
                    <Button
                        variant="ghost"
                        size="icon"
                        asChild
                        className="-ml-2 shrink-0"
                    >
                        <Link
                            href={productionsIndex.url()}
                            title="Back to production"
                        >
                            <ArrowLeft className="size-4" />
                        </Link>
                    </Button>

                    <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md border bg-accent/60 px-2 py-0.5 font-mono text-sm font-semibold text-amber-600 dark:text-amber-400">
                                {production.code}
                            </span>
                            <Input
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                className="w-72 font-semibold"
                                aria-label="Item name"
                            />
                            <Badge variant="outline">
                                {form.data.status === 'finalized'
                                    ? 'Finalized'
                                    : 'Draft'}
                            </Badge>
                            <Badge
                                variant="outline"
                                className={
                                    production.type === 'mix_design'
                                        ? 'border-violet-500/40 text-violet-600 dark:text-violet-400'
                                        : ''
                                }
                            >
                                {production.type === 'mix_design'
                                    ? 'Mix Design'
                                    : 'Product'}
                            </Badge>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <select
                                value={form.data.uom}
                                onChange={(event) =>
                                    form.setData('uom', event.target.value)
                                }
                                className="h-9 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50"
                            >
                                {PRODUCTION_UOMS.map((uom) => (
                                    <option key={uom} value={uom}>
                                        Per {uom}
                                    </option>
                                ))}
                            </select>

                            <div className="flex items-center gap-2">
                                <Label
                                    htmlFor="quantity"
                                    className="text-sm text-muted-foreground"
                                >
                                    Qty
                                </Label>
                                <Input
                                    id="quantity"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={form.data.quantity}
                                    onChange={(event) =>
                                        form.setData(
                                            'quantity',
                                            event.target.value,
                                        )
                                    }
                                    className="w-28"
                                />
                            </div>

                            <select
                                value={form.data.status}
                                onChange={(event) =>
                                    form.setData(
                                        'status',
                                        event.target.value as
                                            'draft' | 'finalized',
                                    )
                                }
                                className="h-9 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50"
                            >
                                <option value="draft">Draft</option>
                                <option value="finalized">Finalized</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        variant="outline"
                        type="button"
                        onClick={confirmDelete}
                    >
                        <Trash2 className="size-4 text-red-600 dark:text-red-400" />
                        Delete
                    </Button>
                    <Button
                        type="submit"
                        disabled={form.processing}
                        className="bg-amber-500 text-slate-950 hover:bg-amber-400"
                    >
                        <Save className="size-4" />
                        Save Production
                    </Button>
                </div>
            </div>

            <div className="grid gap-2">
                <Label htmlFor="description">Description / Assumptions</Label>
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
            </div>

            {isMix && (
                <>
                    <MixRegisterFields
                        values={mixValues}
                        onChange={setMixValue}
                        errors={errors}
                        materials={materials}
                    />
                    <MixSpecFields
                        values={mixValues}
                        onChange={setMixValue}
                        errors={errors}
                    />
                </>
            )}

            <ProductionBuilder
                lines={lines}
                setLines={setLines}
                materials={materials}
                labor={labor}
                equipment={equipment}
                subProductions={subProductions}
                pcts={pcts}
                onPctChange={(field, value) => form.setData(field, value)}
                quantity={form.data.quantity}
                onQuantityChange={(value) => form.setData('quantity', value)}
                uom={form.data.uom}
                type={production.type}
            />

            {errors.resources && (
                <p className="text-sm text-destructive">{errors.resources}</p>
            )}

            {isMix && <MixReport production={{ ...production, lines }} />}
        </form>
    );
}
