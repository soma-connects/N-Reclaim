import Dashboard from '@/components/Dashboard';

export default function Home() {
    return (
        <div className="flex min-h-screen flex-col items-center py-24 px-4 bg-black selection:bg-teal-500/30">
            <div className="w-full max-w-5xl mb-12 text-center space-y-4">
                <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white to-zinc-500">
                    Rent Reclaim
                </h1>
                <p className="text-zinc-400 text-lg">
                    Recover SOL from unused Token Accounts and clean up your wallet.
                </p>
            </div>

            <Dashboard />
        </div>
    );
}
