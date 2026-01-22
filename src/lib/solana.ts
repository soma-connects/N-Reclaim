import { Connection, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";

// Use environment variable or fallback to Devnet
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || "https://api.devnet.solana.com";

export interface RentData {
    locked: number; // in SOL
    reclaimable: number; // in SOL
    accountCount: number;
    reclaimableCount: number;
}

export async function fetchRentData(walletAddress: string): Promise<RentData> {
    try {
        const connection = new Connection(RPC_URL, 'confirmed');
        const pubKey = new PublicKey(walletAddress);

        // Fetch parsed token accounts
        const accounts = await connection.getParsedTokenAccountsByOwner(pubKey, {
            programId: TOKEN_PROGRAM_ID,
        });

        let totalRentLocked = 0;
        let totalReclaimable = 0;
        let reclaimableCount = 0;

        // Calculate rent for each account
        // We can't get exact rent exempt reserve from parsed info directly always, 
        // but the 'lamports' field in the account info represents the total SOL in the account.
        // For a token account, this entire balance is "Rent Locked".
        // If the token balance is 0, then this entire balance is potentially "Reclaimable".

        for (const { account, pubkey } of accounts.value) {
            const lamports = account.lamports;
            const solValue = lamports / LAMPORTS_PER_SOL;

            totalRentLocked += solValue;

            const parsedInfo = account.data.parsed.info;
            const tokenAmount = parsedInfo.tokenAmount;

            // Check if balance is 0
            if (tokenAmount.uiAmount === 0 || tokenAmount.amount === '0') {
                totalReclaimable += solValue;
                reclaimableCount++;
            }
        }

        return {
            locked: totalRentLocked,
            reclaimable: totalReclaimable,
            accountCount: accounts.value.length,
            reclaimableCount,
        };
    } catch (error) {
        console.error("Error fetching rent data:", error);
        throw error;
    }
}
