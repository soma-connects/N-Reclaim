'use client';

import React, { useState, useEffect } from 'react';
import { StatCard } from './StatCard';
import { ActionButton } from './ActionButton';
import { fetchRentData, type RentData } from '@/lib/solana';
import { RefreshCw, Wallet } from 'lucide-react';

export default function Dashboard() {
    const [data, setData] = useState<RentData | null>(null);
    const [loading, setLoading] = useState(false);
    const [reclaiming, setReclaiming] = useState(false);
    const [walletAddress, setWalletAddress] = useState('');
    const [message, setMessage] = useState('');

    const handleFetch = async () => {
        if (!walletAddress) return;
        setLoading(true);
        setMessage('');
        try {
            const result = await fetchRentData(walletAddress);
            setData(result);
            if (result.reclaimableCount > 0) {
                setMessage(`Found ${result.reclaimableCount} reclaimable accounts!`);
            } else {
                setMessage('No reclaimable rent found.');
            }
        } catch (e) {
            console.error("Failed to fetch rent data", e);
            setMessage('Error fetching data.');
        } finally {
            setLoading(false);
        }
    };

    const handleReclaim = async () => {
        if (!data || data.reclaimableCount === 0 || !walletAddress) return;

        setReclaiming(true);
        setMessage('Processing reclaim transaction(s)...');

        try {
            // Import dynamically to avoid server-only module issues if checking types strictly, 
            // but standard import usually works with 'use server' in Next.js 14/15.
            // We'll trust the bundler.
            const { reclaimRentAction } = await import('@/app/actions');

            const result = await reclaimRentAction(walletAddress);

            if (result.success) {
                setMessage(result.message || 'Reclaim successful!');
                // Refresh data
                await handleFetch();
            } else {
                setMessage(`Error: ${result.message}`);
            }
        } catch (error) {
            console.error("Reclaim failed", error);
            setMessage("An unexpected error occurred during reclaim.");
        } finally {
            setReclaiming(false);
        }
    };

    return (
        <div className="w-full max-w-5xl mx-auto space-y-8">
            {/* Header / Input Section */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800">
                <div className="flex items-center gap-4 w-full md:w-auto flex-1">
                    <div className="p-3 bg-zinc-800 rounded-xl">
                        <Wallet className="w-6 h-6 text-teal-400" />
                    </div>
                    <input
                        type="text"
                        placeholder="Enter Solana Wallet Address"
                        className="bg-transparent border-none outline-none text-lg w-full text-white placeholder:text-zinc-600"
                        value={walletAddress}
                        onChange={(e) => setWalletAddress(e.target.value)}
                    />
                </div>
                <ActionButton onClick={handleFetch} isLoading={loading} disabled={!walletAddress || reclaiming}>
                    <RefreshCw className="w-4 h-4" />
                    Scan Account
                </ActionButton>
            </div>

            {/* Message Bar */}
            {message && (
                <div className={`p-4 rounded-xl text-center font-medium ${message.includes('Error') ? 'bg-red-900/20 text-red-400' : 'bg-teal-900/20 text-teal-400'}`}>
                    {message}
                </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <StatCard
                    title="Total Rent Locked"
                    value={data ? `${data.locked.toFixed(4)} SOL` : '---'}
                    subValue={data ? `Across ${data.accountCount} accounts` : 'Ready to scan'}
                />
                <StatCard
                    title="Reclaimable Rent"
                    value={data ? `${data.reclaimable.toFixed(4)} SOL` : '---'}
                    type="highlight"
                    subValue={data ? `From ${data.reclaimableCount} empty accounts` : 'Calculated from empty ATAs'}
                />
            </div>

            {/* Action Area */}
            <div className="p-8 rounded-3xl bg-gradient-to-br from-zinc-900 to-black border border-zinc-800 text-center space-y-4">
                <h3 className="text-2xl font-bold text-white">Ready to Reclaim?</h3>
                <p className="text-zinc-400 max-w-md mx-auto">
                    We found {data ? data.reclaimableCount : 0} accounts that can be safely closed to recover your rent.
                </p>
                <ActionButton
                    variant="primary"
                    className="mx-auto px-8"
                    disabled={!data || data.reclaimable <= 0 || reclaiming}
                    onClick={handleReclaim}
                    isLoading={reclaiming}
                >
                    {reclaiming ? 'Reclaiming...' : `Reclaim ${data ? data.reclaimable.toFixed(4) : 0} SOL`}
                </ActionButton>
            </div>
        </div>
    );
}
