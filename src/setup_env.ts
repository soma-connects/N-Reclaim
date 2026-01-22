import { Keypair, Connection, LAMPORTS_PER_SOL } from '@solana/web3.js';
import * as fs from 'fs';
import * as path from 'path';

export const STATE_FILE = path.resolve(__dirname, '..', 'state.json');

export interface TestState {
    victimSecret: number[];
    treasurySecret: number[];
    mintAddress?: string;
    ataAddress?: string;
}

export function saveState(state: TestState) {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
    console.log(`State saved to ${STATE_FILE}`);
}

export function loadState(): TestState {
    if (!fs.existsSync(STATE_FILE)) {
        throw new Error(`State file not found at ${STATE_FILE}`);
    }
    const data = fs.readFileSync(STATE_FILE, 'utf-8');
    const parsed = JSON.parse(data);

    // Convert arrays back to Uint8Array if needed (though Keypair.fromSecretKey takes Uint8Array)
    return parsed;
}

export function getKeypairFromSecret(secret: number[]): Keypair {
    return Keypair.fromSecretKey(Uint8Array.from(secret));
}

export async function requestAirdrop(connection: Connection, address: any, amountSol: number = 2) { // address is PublicKey
    try {
        const signature = await connection.requestAirdrop(address, amountSol * LAMPORTS_PER_SOL);
        const latestBlockhash = await connection.getLatestBlockhash();
        await connection.confirmTransaction({
            signature,
            blockhash: latestBlockhash.blockhash,
            lastValidBlockHeight: latestBlockhash.lastValidBlockHeight
        });
        console.log(`Airdropped ${amountSol} SOL to ${address.toBase58()}`);
    } catch (e) {
        console.error("Airdrop failed (might be rate limited):", e);
    }
}
