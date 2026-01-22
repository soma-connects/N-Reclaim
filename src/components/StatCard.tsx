import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface StatCardProps {
    title: string;
    value: string | number;
    subValue?: string;
    className?: string;
    type?: 'default' | 'highlight';
}

export function StatCard({ title, value, subValue, className, type = 'default' }: StatCardProps) {
    return (
        <div
            className={cn(
                "p-6 rounded-2xl border transition-all duration-300 hover:shadow-lg hover:shadow-teal-500/10",
                type === 'highlight'
                    ? "bg-zinc-900/50 border-teal-500/30"
                    : "bg-zinc-900 border-zinc-800",
                className
            )}
        >
            <h2 className="text-sm uppercase tracking-wider text-zinc-500 font-medium mb-3">
                {title}
            </h2>
            <div className="space-y-1">
                <p className={cn(
                    "text-4xl font-mono tracking-tight",
                    type === 'highlight' ? "text-teal-400" : "text-white"
                )}>
                    {value}
                </p>
                {subValue && (
                    <p className="text-sm text-zinc-400">
                        {subValue}
                    </p>
                )}
            </div>
        </div>
    );
}
