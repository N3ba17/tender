export type ProductionLine = {
    id: number;
    resource_type: 'material' | 'labor' | 'equipment' | 'production';
    resource_id: number | null;
    code: string | null;
    name: string;
    uom: string | null;
    quantity_per_unit: number;
    utilization_factor: number | null;
    no_of_labor: number | null;
    rate: number;
    waste_pct: number;
    constituent_role: ConstituentRole | null;
    line_cost_per_unit: number;
    latest_rate: number | null;
    rate_stale: boolean;
};

export type ProductionType = 'product' | 'mix_design';

export type ConstituentRole =
    | 'cement'
    | 'water'
    | 'fine_aggregate'
    | 'coarse_aggregate'
    | 'admixture'
    | 'other';

export type MixWarning = { code: string; message: string };

export type MixConstituent = {
    id: number;
    role: ConstituentRole | null;
    role_label: string;
    resource_id: number | null;
    code: string | null;
    name: string;
    uom: string | null;
    quantity_per_unit: number;
    pct: number;
    rate: number;
    line_cost_per_unit: number;
};

/** Spec fields the mix analysis reads — mirrors the productions columns. */
export type MixSpec = {
    grade: string | null;
    target_strength_mpa: number | null;
    wc_ratio: number | null;
    max_wc_ratio: number | null;
    density_kg_m3: number | null;
    batch_volume: number | null;
    quantity: number;
    uom: string;
};

export type MixAnalysis = {
    constituents: MixConstituent[];
    total_mass_kg: number;
    computed_wc_ratio: number | null;
    warnings: MixWarning[];
};

export type Production = {
    id: number;
    code: string;
    type: ProductionType;
    name: string;
    description: string | null;
    uom: string;
    status: 'draft' | 'finalized';
    firm_name: string | null;
    grade: string | null;
    cement_type: string | null;
    cement_brand_material_id: number | null;
    cement_brand: string | null;
    trial_no: number | null;
    designation_year: number | null;
    approved_by: number | null;
    approved_by_name: string | null;
    approved_at: string | null;
    target_strength_mpa: number | null;
    slump_mm: number | null;
    wc_ratio: number | null;
    max_wc_ratio: number | null;
    density_kg_m3: number | null;
    batch_volume: number | null;
    created_at: string | null;
    updated_at: string | null;
    lines: ProductionLine[];
    mix: MixAnalysis | null;
    direct_cost: number;
    job_overhead_pct: number;
    job_overhead_amount: number;
    company_overhead_pct: number;
    company_overhead_amount: number;
    contingency_pct: number;
    contingency_amount: number;
    profit_pct: number;
    profit_amount: number;
    margin_pct: number;
    unit_rate: number;
    unit_cost: number;
    quantity: number;
    total_cost: number;
};

export type PickerItem = {
    id: number;
    code: string;
    name: string;
    uom: string;
    rate: number | null;
    type?: ProductionType;
};

export type LadderInput = {
    resource_type: 'material' | 'labor' | 'equipment' | 'production';
    resource_id: number | null;
    quantity_per_unit: number;
    utilization_factor: number | null;
    no_of_labor: number | null;
    rate: number;
    waste_pct: number;
};

export type LadderPcts = {
    job_overhead_pct: number;
    company_overhead_pct: number;
    contingency_pct: number;
    profit_pct: number;
};

export type CostGroupKey = 'material' | 'labor' | 'equipment' | 'production';

export type CostGroups = Record<CostGroupKey, number>;

export type Ladder = {
    direct_cost: number;
    direct_cost_per_unit: number;
    groups: CostGroups;
    job_overhead_amount: number;
    company_overhead_amount: number;
    contingency_amount: number;
    profit_amount: number;
    margin_amount: number;
    margin_pct: number;
    unit_rate: number;
    unit_cost: number;
    total_cost: number;
};

export const COST_GROUP_LABELS: Record<CostGroupKey, string> = {
    material: 'Material',
    labor: 'Labor',
    equipment: 'Equipment',
    production: 'Sub-production',
};

export const COST_GROUP_ORDER: CostGroupKey[] = [
    'material',
    'labor',
    'equipment',
    'production',
];

export const PRODUCTION_UOMS = [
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
    'Item',
    'Lump Sum',
];

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * Cost of one line per unit of output.
 *
 * Labor: no_of_labor × quantity_per_unit (rate-periods per unit) ×
 * utilization_factor × rate — no implicit hours-per-day multiplier, and
 * labor never carries a waste allowance. Mirrors
 * ProductionResource::lineCostPerUnit().
 */
export function computeLineCost(line: LadderInput): number {
    if (line.resource_type === 'labor') {
        const headcount = line.no_of_labor ?? 1;
        const periods = line.quantity_per_unit || 0;
        const utilization = line.utilization_factor ?? 1;

        return round2(headcount * periods * utilization * (line.rate || 0));
    }

    const base = (line.quantity_per_unit || 0) * (line.rate || 0);
    const factor = 1 + (line.waste_pct || 0) / 100;

    return round2(base * factor);
}

/**
 * Direct cost summed per resource type — mirrors the `groups` key returned
 * by ProductionCosting::breakdown().
 */
export function computeCostGroups(lines: LadderInput[]): CostGroups {
    const groups: CostGroups = {
        material: 0,
        labor: 0,
        equipment: 0,
        production: 0,
    };

    for (const line of lines) {
        groups[line.resource_type] = round2(
            groups[line.resource_type] + computeLineCost(line),
        );
    }

    return groups;
}

export function computeLadder(
    lines: LadderInput[],
    pcts: LadderPcts,
    quantity: number,
): Ladder {
    const directCost = round2(
        lines.reduce((sum, line) => sum + computeLineCost(line), 0),
    );
    const groups = computeCostGroups(lines);

    // Sub-production lines are already per-unit rates (the child's own
    // unit rate) — only the batch lines go through the ÷ Qty step.
    const others = round2(directCost - groups.production);
    const directPerUnit =
        (quantity > 0 ? others / quantity : others) + groups.production;

    const jobOverhead = round2(directPerUnit * (pcts.job_overhead_pct / 100));
    const afterJob = directPerUnit + jobOverhead;
    const companyOverhead = round2(
        afterJob * (pcts.company_overhead_pct / 100),
    );
    const afterCompany = afterJob + companyOverhead;
    const contingency = round2(afterCompany * (pcts.contingency_pct / 100));
    const afterContingency = afterCompany + contingency;
    const profit = round2(afterContingency * (pcts.profit_pct / 100));

    const unitRate = round2(directPerUnit);
    const marginAmount = round2(
        jobOverhead + companyOverhead + contingency + profit,
    );
    const unitCost = round2(unitRate + marginAmount);
    const marginPct =
        unitRate > 0 ? round2((marginAmount / unitRate) * 100) : 0;

    return {
        direct_cost: directCost,
        direct_cost_per_unit: unitRate,
        groups,
        job_overhead_amount: jobOverhead,
        company_overhead_amount: companyOverhead,
        contingency_amount: contingency,
        profit_amount: profit,
        margin_amount: marginAmount,
        margin_pct: marginPct,
        unit_rate: unitRate,
        unit_cost: unitCost,
        total_cost: round2((directPerUnit + marginAmount) * quantity),
    };
}

export const CONSTITUENT_ROLES: ConstituentRole[] = [
    'cement',
    'water',
    'fine_aggregate',
    'coarse_aggregate',
    'admixture',
    'other',
];

/** Mirrors Production::CEMENT_TYPES. */
export const CEMENT_TYPES = ['OPC', 'PPC', 'SRC', 'SLAG', 'other'];

/** Display order — mirrors MixDesign::ROLE_ORDER. */
const ROLE_ORDER: ConstituentRole[] = [
    'cement',
    'water',
    'fine_aggregate',
    'coarse_aggregate',
    'admixture',
    'other',
];

/** Mirrors MixDesign::ROLE_LABELS. */
export const ROLE_LABELS: Record<ConstituentRole, string> = {
    cement: 'Cement',
    water: 'Water',
    fine_aggregate: 'Fine Aggregate',
    coarse_aggregate: 'Coarse Aggregate',
    admixture: 'Admixture',
    other: 'Other',
};

/**
 * Sort rank for a role; unknown/null roles sort last, matching the PHP
 * ROLE_ORDER search used by MixDesign::constituents().
 */
function roleRank(role: ConstituentRole | null): number {
    const index = role === null ? -1 : ROLE_ORDER.indexOf(role);

    return index === -1 ? ROLE_ORDER.length : index;
}

function gradeStrength(grade: string | null): number | null {
    if (!grade) {
        return null;
    }

    const match = grade.match(/(\d+(?:\.\d+)?)/);

    return match ? parseFloat(match[1]) : null;
}

/**
 * Derived proportion of each material line: qty ÷ Σ material qty × 100,
 * keyed by the line's index in `lines`. Mirrors MixDesign::constituents().
 * Shared by the builder's live % column and the report so there is only
 * one implementation of the formula.
 */
export function computeMaterialPcts(
    lines: ProductionLine[],
): Map<number, number> {
    const total = lines.reduce(
        (sum, line) =>
            line.resource_type === 'material'
                ? sum + (line.quantity_per_unit || 0)
                : sum,
        0,
    );

    const pcts = new Map<number, number>();

    lines.forEach((line, index) => {
        if (line.resource_type === 'material') {
            pcts.set(
                index,
                total > 0 ? round2((line.quantity_per_unit / total) * 100) : 0,
            );
        }
    });

    return pcts;
}

/**
 * Material lines with their derived proportion of the total entered
 * quantity — mirrors MixDesign::constituents().
 */
export function computeConstituents(lines: ProductionLine[]): MixConstituent[] {
    const pcts = computeMaterialPcts(lines);

    return (
        lines
            .map((line, index) => ({ line, index }))
            .filter(({ line }) => line.resource_type === 'material')
            .map(({ line, index }) => ({
                id: line.id,
                role: line.constituent_role,
                role_label:
                    ROLE_LABELS[line.constituent_role ?? 'other'] ??
                    ROLE_LABELS.other,
                resource_id: line.resource_id,
                code: line.code,
                name: line.name,
                uom: line.uom,
                quantity_per_unit: line.quantity_per_unit,
                pct: pcts.get(index) ?? 0,
                rate: line.rate,
                line_cost_per_unit: line.line_cost_per_unit,
                __order: index,
            }))
            .sort(
                (a, b) =>
                    roleRank(a.role) - roleRank(b.role) ||
                    a.__order - b.__order,
            )
            // eslint-disable-next-line @typescript-eslint/no-unused-vars -- __order is only a sort key
            .map(({ __order, ...constituent }) => constituent)
    );
}

/**
 * Mix analysis — MUST mirror App\Support\MixDesign exactly, the same way
 * computeLadder() mirrors ProductionCosting::breakdown(). Cost comes from
 * the existing computeLadder(); this only adds proportions and warnings.
 */
export function computeMixAnalysis(
    lines: ProductionLine[],
    spec: MixSpec,
): MixAnalysis {
    const constituents = computeConstituents(lines);

    const totalMassKg = round2(
        constituents.reduce((sum, line) => {
            if (line.uom === 'kg') {
                return sum + line.quantity_per_unit;
            }

            if (line.uom === 'Tonne') {
                return sum + line.quantity_per_unit * 1000;
            }

            return sum;
        }, 0),
    );

    const water = constituents.find((line) => line.role === 'water');
    const cement = constituents.find((line) => line.role === 'cement');
    const computedWcRatio =
        water && cement && cement.quantity_per_unit > 0
            ? round3(water.quantity_per_unit / cement.quantity_per_unit)
            : null;

    return {
        constituents,
        total_mass_kg: totalMassKg,
        computed_wc_ratio: computedWcRatio,
        warnings: computeMixWarnings(
            spec,
            constituents,
            totalMassKg,
            computedWcRatio,
        ),
    };
}

function computeMixWarnings(
    spec: MixSpec,
    constituents: MixConstituent[],
    totalMassKg: number,
    computedWcRatio: number | null,
): MixWarning[] {
    const warnings: MixWarning[] = [];

    if (constituents.length === 0) {
        warnings.push({
            code: 'no_materials',
            message: 'No material constituents have been added yet.',
        });
    }

    if (spec.quantity <= 0) {
        warnings.push({
            code: 'zero_quantity',
            message: 'Batch quantity is zero, so proportions cannot be scaled.',
        });
    }

    if (spec.uom === 'm³') {
        const density = spec.density_kg_m3;

        if (density !== null && density > 0 && totalMassKg > 0) {
            const deviation = (Math.abs(totalMassKg - density) / density) * 100;

            if (deviation > 3) {
                warnings.push({
                    code: 'mass_density_mismatch',
                    message: `Constituent mass ${totalMassKg.toFixed(0)} kg deviates ${deviation.toFixed(1)}% from the specified density ${density.toFixed(0)} kg/m³ (tolerance ±3%).`,
                });
            }
        }
    }

    const maxWc = spec.max_wc_ratio;

    if (computedWcRatio !== null && maxWc !== null && computedWcRatio > maxWc) {
        warnings.push({
            code: 'wc_over_max',
            message: `Computed water/cement ratio ${computedWcRatio.toFixed(3)} exceeds the specified maximum of ${maxWc.toFixed(3)}.`,
        });
    }

    const gradeStrengthMpa = gradeStrength(spec.grade);

    if (
        gradeStrengthMpa !== null &&
        spec.target_strength_mpa !== null &&
        spec.target_strength_mpa < gradeStrengthMpa
    ) {
        warnings.push({
            code: 'strength_below_grade',
            message: `Target strength ${spec.target_strength_mpa.toFixed(1)} MPa is below the ${spec.grade} requirement of ${gradeStrengthMpa.toFixed(0)} MPa.`,
        });
    }

    if (
        spec.grade !== null &&
        (spec.target_strength_mpa === null || spec.wc_ratio === null)
    ) {
        warnings.push({
            code: 'spec_incomplete',
            message:
                'Grade is set but target strength or design water/cement ratio is missing.',
        });
    }

    return warnings;
}

/**
 * Per-constituent quantities for a required volume.
 * Mirrors MixDesign::batchQuantities().
 */
export function computeBatchQuantities(
    constituents: MixConstituent[],
    volume: number,
): Array<MixConstituent & { batch_quantity: number }> {
    return constituents.map((line) => ({
        ...line,
        batch_quantity: round3(line.quantity_per_unit * volume),
    }));
}

/**
 * Whole batches required for the volume. Mirrors MixDesign::batchCount().
 */
export function computeBatchCount(
    spec: MixSpec,
    volume: number,
): number | null {
    const batchVolume = spec.batch_volume;

    if (batchVolume === null || batchVolume <= 0 || volume <= 0) {
        return null;
    }

    return Math.ceil(volume / batchVolume);
}

const round3 = (value: number) => Math.round(value * 1000) / 1000;

export { round2 };
