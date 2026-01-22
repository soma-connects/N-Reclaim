'use server';

import { Connection, Keypair, PublicKey, Transaction, sendAndConfirmTransaction } from '@solana/web3.js';
import { createCloseAccountInstruction, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import * as fs from 'fs';

export async function reclaimRentAction(walletAddress: string) {
    try {
        console.log(`Starting reclaim process for ${walletAddress}...`);

        // 1. Load Keypair (Signer)
        const keypairPath = process.env.KEYPAIR_PATH;
        if (!keypairPath || !fs.existsSync(keypairPath)) {
            throw new Error("Server Keypair not found. Check .env KEYPAIR_PATH.");
        }
        const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
        const signer = Keypair.fromSecretKey(new Uint8Array(keypairData));

        if (signer.publicKey.toBase58() !== walletAddress) {
            // In a real app, you might allow a "Treasury" to close accounts if it has authority.
            // For this test, we assume the Server Keypair IS the Wallet being cleaned.
            console.warn("Warning: Server Keypair does not match target wallet. Proceeding only if Keypair is Close Authority.");
        }

        // 2. Connect
        const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || "https://api.devnet.solana.com";
        const connection = new Connection(rpcUrl, "confirmed");

        // 3. Find Empty Accounts
        // We reuse the logic from solana.ts loosely here to be self-contained in the action
        const accounts = await connection.getParsedTokenAccountsByOwner(new PublicKey(walletAddress), {
            programId: TOKEN_PROGRAM_ID,
        });

        const accountsToClose: PublicKey[] = [];

        for (const { pubkey, account } of accounts.value) {
            const parsedInfo = account.data.parsed.info;
            const tokenAmount = parsedInfo.tokenAmount;

            // Check if balance is 0
            if (tokenAmount.uiAmount === 0 || tokenAmount.amount === '0') {
                accountsToClose.push(pubkey);
            }
        }

        console.log(`Found ${accountsToClose.length} empty accounts to close.`);

        if (accountsToClose.length === 0) {
            return { success: true, message: "No empty accounts found to reclaim.", reclaimedCount: 0 };
        }

        // 4. Close Accounts (Batching transactions if needed, but simple loop for now)
        // Closing accounts one by one or in small batches is safer for transaction size limits.
        let reclaimedCount = 0;
        let errors = 0;

        for (const ata of accountsToClose) {
            try {
                const tx = new Transaction().add(
                    createCloseAccountInstruction(
                        ata,                   // Account to close
                        signer.publicKey,      // Destination for rent (User/Signer)
                        signer.publicKey       // Authority (User/Signer)
                    )
                );

                const sig = await sendAndConfirmTransaction(connection, tx, [signer]);
                console.log(`Closed ${ata.toBase58()} - Sig: ${sig}`);
                reclaimedCount++;
            } catch (err) {
                console.error(`Failed to close ${ata.toBase58()}:`, err);
                errors++;
            }
        }

        return {
            success: true,
            message: `Successfully closed ${reclaimedCount} accounts. ${errors > 0 ? `(${errors} failures)` : ''}`,
            reclaimedCount
        };

    } catch (error: any) {
        console.error("Reclaim Action Error:", error);
        return { success: false, message: error.message || "Failed to reclaim rent." };
    }
}
