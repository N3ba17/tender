import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';

type RiskLevel = 'Low' | 'Medium' | 'High';

export function RiskBadge({ risk }: { risk: RiskLevel }) {
    const styles =
        risk === 'High'
            ? 'bg-red-500/10 text-red-500 border-red-500/20 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20'
            : risk === 'Medium'
              ? 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20'
              : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20';

    return (
        <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${styles}`}>
            <AlertTriangle className="size-2.5" />
            {risk} Risk
        </span>
    );
}

export function ChangeBadge({ pct }: { pct: number | null }) {
    if (pct === null || pct === 0) {
        return (
            <span className="inline-flex items-center gap-1 rounded border border-slate-600/50 bg-slate-500/10 px-2 py-0.5 font-mono text-[11px] text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                <span>➔ Stable</span>
            </span>
        );
    }

    if (pct > 0) {
        return (
            <span className="inline-flex items-center gap-1 rounded border border-red-500/20 bg-red-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-red-600 dark:text-red-400">
                <TrendingUp className="size-3" />
                +{pct.toFixed(2)}%
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1 rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <TrendingDown className="size-3" />
            {pct.toFixed(2)}%
        </span>
    );
}
