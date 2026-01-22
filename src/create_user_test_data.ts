import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import { createMint, createAssociatedTokenAccount } from '@solana/spl-token';
import * as fs from 'fs';

async function main() {
    // 1. Load User Keypair
    const keypairPath = 'C:\\Users\\user\\.config\\solana\\id.json';
    const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
    const userWallet = Keypair.fromSecretKey(new Uint8Array(keypairData));

    console.log("User Public Key:", userWallet.publicKey.toBase58());

    // 2. Connect to Devnet
    const connection = new Connection("https://api.devnet.solana.com", "confirmed");

    // 3. Create 3 Empty Token Accounts
    for (let i = 0; i < 3; i++) {
        console.log(`\nCreating Test Token Account #${i + 1}...`);

        // Create a new Mint (we are the payer and authority)
        // This costs some SOL (rent for mint account)
        const mint = await createMint(
            connection,
            userWallet,           // Payer
            userWallet.publicKey, // Mint Authority
            null,                 // Freeze Authority
            9                     // Decimals
        );
        console.log("  Mint Created:", mint.toBase58());

        // Create ATA for this mint owned by User
        // This costs some SOL (rent for token account) ~0.002 SOL
        const ata = await createAssociatedTokenAccount(
            connection,
            userWallet,           // Payer
            mint,                 // Mint
            userWallet.publicKey  // Owner
        );
        console.log("  ATA Created:", ata.toBase58());
        console.log("  (Balance is 0 by default)");
    }

    console.log("\nSuccess! Created 3 empty token accounts.");
}

main().catch(err => {
    console.error(err);
    process.exit(1);
});
