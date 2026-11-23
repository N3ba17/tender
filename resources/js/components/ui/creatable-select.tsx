import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

const OTHER_VALUE = '__other__';

export function CreatableSelect({
    name,
    label,
    options,
    defaultValue = '',
    placeholder = 'Select or type…',
    required,
    error,
    id,
}: {
    name: string;
    label: string;
    options: string[];
    defaultValue?: string;
    placeholder?: string;
    required?: boolean;
    error?: string;
    id?: string;
}) {
    const isCustom = defaultValue !== '' && !options.includes(defaultValue);
    const [mode, setMode] = useState<'select' | 'custom'>(isCustom ? 'custom' : 'select');
    const [selectedValue, setSelectedValue] = useState(isCustom ? '' : defaultValue);
    const [customValue, setCustomValue] = useState(isCustom ? defaultValue : '');

    const hiddenValue = mode === 'custom' ? customValue : selectedValue;

    return (
        <div className="grid gap-2">
            <Label htmlFor={id}>{label}</Label>
            <input type="hidden" name={name} value={hiddenValue} />
            {mode === 'select' ? (
                <Select
                    defaultValue={defaultValue || undefined}
                    onValueChange={(value) => {
                        if (value === OTHER_VALUE) {
                            setMode('custom');
                            setCustomValue('');
                        } else {
                            setSelectedValue(value);
                        }
                    }}
                >
                    <SelectTrigger
                        id={id}
                        className={cn('w-full', error && 'border-destructive')}
                    >
                        <SelectValue placeholder={placeholder} />
                    </SelectTrigger>
                    <SelectContent>
                        {options.map((option) => (
                            <SelectItem key={option} value={option}>
                                {option}
                            </SelectItem>
                        ))}
                        <SelectItem value={OTHER_VALUE}>Other (type below)</SelectItem>
                    </SelectContent>
                </Select>
            ) : (
                <div className="flex gap-2">
                    <Input
                        id={id}
                        name={name}
                        value={customValue}
                        onChange={(e) => setCustomValue(e.target.value)}
                        placeholder="Type a custom value"
                        required={required}
                        autoFocus
                        className="flex-1"
                    />
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            setMode('select');
                            setCustomValue('');
                        }}
                    >
                        Select
                    </Button>
                </div>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
    );
}
