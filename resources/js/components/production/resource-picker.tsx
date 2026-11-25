import { Package, Search, Users, Wrench, Layers } from 'lucide-react';
import React, { useState } from 'react';
import type { PickerItem } from '@/components/production/production-core';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { currency } from '@/lib/format';

const PICKER_META: Record<
    'material' | 'labor' | 'equipment' | 'production',
    { title: string; description: string; icon: typeof Package; accent: string }
> = {
    material: {
        title: 'Add Material',
        description:
            'Pick a material from the master list. Its latest price is used.',
        icon: Package,
        accent: 'text-amber-600 dark:text-amber-400',
    },
    labor: {
        title: 'Add Labor',
        description:
            'Pick a labor role from the master list. Its latest rate is used.',
        icon: Users,
        accent: 'text-blue-600 dark:text-blue-400',
    },
    equipment: {
        title: 'Add Equipment',
        description:
            'Pick equipment from the fleet. Rental or ownership cost is used.',
        icon: Wrench,
        accent: 'text-emerald-600 dark:text-emerald-400',
    },
    production: {
        title: 'Add Sub-Production',
        description:
            'Pick a previously created production. Its current unit rate is used.',
        icon: Layers,
        accent: 'text-violet-600 dark:text-violet-400',
    },
};

export function ResourcePickerDialog({
    type,
    items,
    onPick,
    onClose,
}: {
    type: 'material' | 'labor' | 'equipment' | 'production';
    items: PickerItem[];
    onPick: (item: PickerItem) => void;
    onClose: () => void;
}) {
    const [search, setSearch] = useState('');
    const meta = PICKER_META[type];
    const Icon = meta.icon;

    const q = search.toLowerCase().trim();
    const filtered = items.filter(
        (item) =>
            !q ||
            item.name.toLowerCase().includes(q) ||
            item.code.toLowerCase().includes(q),
    );

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[80vh] overflow-hidden sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Icon className={`size-5 ${meta.accent}`} />
                        {meta.title}
                    </DialogTitle>
                    <DialogDescription>{meta.description}</DialogDescription>
                </DialogHeader>

                <div className="relative">
                    <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search by name or code…"
                        className="pl-9"
                        autoFocus
                    />
                </div>

                <div className="-mx-6 flex-1 space-y-1 overflow-y-auto px-6 pb-2">
                    {filtered.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            No matching items.
                        </p>
                    ) : (
                        filtered.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => onPick(item)}
                                className="flex w-full items-center justify-between gap-3 rounded-md border bg-accent/40 px-3 py-2.5 text-left transition-colors hover:bg-accent"
                            >
                                <span className="min-w-0">
                                    <span className="block truncate text-sm font-medium">
                                        {item.name}
                                    </span>
                                    <span className="block font-mono text-xs text-muted-foreground">
                                        {item.code}
                                        {item.type === 'mix_design' && (
                                            <span className="ml-2 rounded bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-violet-600 uppercase dark:text-violet-400">
                                                Mix
                                            </span>
                                        )}
                                        {item.type === 'product' && (
                                            <span className="ml-2 rounded bg-slate-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 uppercase dark:text-slate-400">
                                                Product
                                            </span>
                                        )}
                                    </span>
                                </span>
                                <span className="shrink-0 text-right">
                                    <span className="block font-mono text-sm font-semibold">
                                        {item.rate !== null
                                            ? currency(item.rate)
                                            : '—'}
                                    </span>
                                    <span className="block text-xs text-muted-foreground">
                                        per {item.uom}
                                    </span>
                                </span>
                            </button>
                        ))
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
