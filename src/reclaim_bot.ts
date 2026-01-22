import { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL, Transaction, sendAndConfirmTransaction } from '@solana/web3.js';
import { createCloseAccountInstruction, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import * as fs from 'fs';
import * as dotenv from 'dotenv';
import path from 'path';

import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from project root
dotenv.config({ path: path.join(__dirname, '../.env') });

async function main() {
    console.log("🤖 Kora Rent Reclaim Bot Starting...");
    console.log(new Date().toISOString());

    // 1. Configuration
    const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || "https://api.devnet.solana.com";
    const keypairPath = process.env.KEYPAIR_PATH;
    const treasuryPubkeyStr = process.env.TREASURY_PUBKEY;

    if (!keypairPath || !treasuryPubkeyStr) {
        console.error("❌ Error: Missing configuration. Check .env for KEYPAIR_PATH and TREASURY_PUBKEY.");
        process.exit(1);
    }

    const connection = new Connection(rpcUrl, "confirmed");
    const treasuryPubkey = new PublicKey(treasuryPubkeyStr);

    console.log(`🌍 Network: ${rpcUrl}`);
    console.log(`🏦 Treasury To Scan: ${treasuryPubkey.toBase58()}`);

    // 2. Load Operator Identity (Signer)
    if (!fs.existsSync(keypairPath)) {
        console.error(`❌ Error: Keypair file not found at ${keypairPath}`);
        process.exit(1);
    }
    const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
    const operator = Keypair.fromSecretKey(new Uint8Array(keypairData));
    console.log(`🔑 Operator/Bot Identity: ${operator.publicKey.toBase58()}`);

    // Initial Balance Check
    const preBalance = await connection.getBalance(operator.publicKey);
    console.log(`💰 Current Bot Balance: ${preBalance / LAMPORTS_PER_SOL} SOL`);

    // 3. Scan for Accounts
    console.log("🔍 Scanning for Token Accounts...");
    const accounts = await connection.getParsedTokenAccountsByOwner(treasuryPubkey, {
        programId: TOKEN_PROGRAM_ID,
    });

    console.log(`✅ Found ${accounts.value.length} total token accounts.`);

    const reclaimableAccounts: PublicKey[] = [];

    for (const { pubkey, account } of accounts.value) {
        const parsedInfo = account.data.parsed.info;
        const tokenAmount = parsedInfo.tokenAmount;

        // Check 1: Balance is ZERO
        const isBalanceZero = tokenAmount.uiAmount === 0 || tokenAmount.amount === '0';

        // Check 2: Close Authority is the Bot/Operator
        // Note: parsed accounts don't always expose CloseAuthority clearly in the top level JSON without detailed check,
        // but often if we own it, we can close it. For safety, we try.
        // In a strictly Kora setup, Kora sets a delegate or close auth.
        // For this general bot, we assume if we found it in our list and it's empty, we should try.

        if (isBalanceZero) {
            reclaimableAccounts.push(pubkey);
        }
    }

    console.log(`♻️  Identified ${reclaimableAccounts.length} empty accounts eligible for reclaim.`);

    if (reclaimableAccounts.length === 0) {
        console.log("😴 No accounts to reclaim. Exiting.");
        return;
    }

    // 4. Batch Close Accounts
    // To be safe and avoid hitting transaction limits, we process one by one or small batches.
    let reclaims = 0;
    let errors = 0;

    for (const ata of reclaimableAccounts) {
        try {
            console.log(`Running Reclaim on: ${ata.toBase58()}...`);
            const tx = new Transaction().add(
                createCloseAccountInstruction(
                    ata,                   // Account to close
                    operator.publicKey,    // Destination for rent (Bot Wallet)
                    operator.publicKey     // Authority (Bot Wallet)
                )
            );

            const sig = await sendAndConfirmTransaction(connection, tx, [operator], {
                skipPreflight: false,
                preflightCommitment: "confirmed"
            });
            console.log(`   ✅ Success! Tx: ${sig}`);
            reclaims++;
        } catch (error: any) {
            console.error(`   ❌ Failed: ${error.message}`);
            errors++;
        }
    }

    // 5. Final Report
    const postBalance = await connection.getBalance(operator.publicKey);
    const profit = (postBalance - preBalance) / LAMPORTS_PER_SOL;

    console.log(`\n🎉 Reclaim Sweep Complete.`);
    console.log(`   Accounts Closed: ${reclaims}`);
    console.log(`   Errors: ${errors}`);
    console.log(`   Rent Recovered: +${profit.toFixed(5)} SOL`);
    console.log(`   New Balance: ${(postBalance / LAMPORTS_PER_SOL).toFixed(5)} SOL`);
}

main().catch(err => {
    console.error(err);
    process.exit(1);
});
