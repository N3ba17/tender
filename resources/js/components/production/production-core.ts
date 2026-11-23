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
    line_cost_per_unit: number;
    latest_rate: number | null;
    rate_stale: boolean;
};

export type Production = {
    id: number;
    code: string;
    name: string;
    description: string | null;
    uom: string;
    status: 'draft' | 'finalized';
    created_at: string | null;
    updated_at: string | null;
    lines: ProductionLine[];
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

export { round2 };
