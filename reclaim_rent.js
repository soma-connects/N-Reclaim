const { Connection, PublicKey, Transaction, Keypair, sendAndConfirmTransaction } = require('@solana/web3.js');
const { TOKEN_PROGRAM_ID, createCloseAccountInstruction } = require('@solana/spl-token');
require('dotenv').config();
const fs = require('fs');

// --- Configuration ---
const RPC_URL = process.env.RPC_URL;
const TREASURY_PUBKEY_STR = process.env.TREASURY_PUBKEY;
const KEYPAIR_PATH = process.env.KEYPAIR_PATH;
const DRY_RUN = true; // Set to false to actually execute transactions

async function main() {
    console.log("--- Starting Reclaim Rent Script ---");
    if (DRY_RUN) console.log("--- DRY RUN MODE: No transactions will be sent ---");

    if (!RPC_URL || !TREASURY_PUBKEY_STR || !KEYPAIR_PATH) {
        console.error("Error: Missing configuration. Check .env file.");
        process.exit(1);
    }

    // 1. Setup Connection and Wallet
    const connection = new Connection(RPC_URL, 'confirmed');
    const treasuryPubkey = new PublicKey(TREASURY_PUBKEY_STR);
    
    let keypair;
    try {
        const secretKey = Uint8Array.from(JSON.parse(fs.readFileSync(KEYPAIR_PATH, 'utf-8')));
        keypair = Keypair.fromSecretKey(secretKey);
    } catch (err) {
        console.error(`Error loading keypair from ${KEYPAIR_PATH}:`, err.message);
        process.exit(1);
    }

    console.log(`Treasury Address: ${treasuryPubkey.toBase58()}`);
    console.log(`Signer Address: ${keypair.publicKey.toBase58()}`);

    // 2. Fetch all Token Accounts owned by the Treasury
    console.log("Fetching token accounts...");
    const accounts = await connection.getParsedTokenAccountsByOwner(treasuryPubkey, {
        programId: TOKEN_PROGRAM_ID,
    });

    console.log(`Found ${accounts.value.length} total token accounts.`);

    // 3. Filter for Empty Accounts with Correct Close Authority
    const accountsToClose = accounts.value.filter(accountInfo => {
        const parsedInfo = accountInfo.account.data.parsed.info;
        const tokenAmount = parsedInfo.tokenAmount;
        const closeAuthority = parsedInfo.closeAuthority; // might be null/undefined

        const isZeroBalance = tokenAmount.uiAmount === 0;
        
        // Determine effective close authority
        // If explicitly set, it must match treasury.
        // If not set, the owner (treasury) is the close authority.
        const effectiveCloseAuth = closeAuthority || parsedInfo.owner;
        const isTreasuryAuthority = effectiveCloseAuth === TREASURY_PUBKEY_STR;

        return isZeroBalance && isTreasuryAuthority;
    });

    console.log(`Found ${accountsToClose.length} empty accounts to close.`);

    if (accountsToClose.length === 0) {
        console.log("No accounts to close. Exiting.");
        return;
    }

    // 4. Batch and Execute
    const BATCH_SIZE = 5; // Conservative batch size
    const totalBatches = Math.ceil(accountsToClose.length / BATCH_SIZE);

    for (let i = 0; i < totalBatches; i++) {
        const batch = accountsToClose.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE);
        const transaction = new Transaction();

        console.log(`Processing batch ${i + 1}/${totalBatches} (${batch.length} accounts)...`);

        batch.forEach(acc => {
            const pubkey = new PublicKey(acc.pubkey);
            console.log(`  - Queueing close for: ${pubkey.toBase58()}`);
            
            // Add Close Instruction
            // createCloseAccountInstruction(account, destination, authority, multiSigners, programId)
            transaction.add(
                createCloseAccountInstruction(
                    pubkey,
                    treasuryPubkey, // Destination for rent SOL
                    treasuryPubkey, // Authority (signer)
                    [],
                    TOKEN_PROGRAM_ID
                )
            );
        });

        if (!DRY_RUN) {
            try {
                const signature = await sendAndConfirmTransaction(connection, transaction, [keypair]);
                console.log(`  Batch ${i + 1} Success! Tx: ${signature}`);
            } catch (err) {
                console.error(`  Batch ${i + 1} Failed:`, err);
            }
        } else {
            console.log(`  [DRY RUN] Would send transaction with ${batch.length} close instructions.`);
        }
    }

    console.log("--- Script Finished ---");
}

main().catch(err => {
    console.error("Unhandled error:", err);
});
