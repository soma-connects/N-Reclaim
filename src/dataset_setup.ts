import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import { createMint, getOrCreateAssociatedTokenAccount, createAssociatedTokenAccount, setAuthority, AuthorityType, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { saveState, requestAirdrop } from './setup_env';

async function main() {
    // 1. Setup Connection
    const connection = new Connection("https://api.devnet.solana.com", "confirmed");

    // 2. Generate Wallets
    const victim = Keypair.generate();
    const treasury = Keypair.generate(); // Acts as the Bot/Treasury for this test

    console.log("Victim Public Key:", victim.publicKey.toBase58());
    console.log("Treasury Public Key:", treasury.publicKey.toBase58());

    // 3. Fund Victim (needed to pay for ATA creation) and Treasury (for fees)
    await requestAirdrop(connection, victim.publicKey, 1);
    await requestAirdrop(connection, treasury.publicKey, 1);

    // 4. Create a Dummy Mint (owned by Victim for simplicity)
    // We need a mint to have an ATA.
    console.log("Creating dummy mint...");
    const mint = await createMint(
        connection,
        victim,
        victim.publicKey,
        null,
        9
    );
    console.log("Mint Address:", mint.toBase58());

    // 5. Create an Empty ATA for the Victim
    // We use createAssociatedTokenAccount to ensure it's an ATA
    console.log("Creating empty ATA for Victim...");
    const ata = await createAssociatedTokenAccount(
        connection,
        victim,
        mint,
        victim.publicKey
    );
    console.log("ATA Address:", ata.toBase58());

    // 6. Set Close Authority to Treasury
    // This simulates the condition where the Bot (Treasury) has the right to close it.
    console.log("Setting CloseAuthority to Treasury...");
    await setAuthority(
        connection,
        victim, // Payer
        ata,
        victim, // Current Authority
        AuthorityType.CloseAccount,
        treasury.publicKey, // New Authority
        [victim],
        undefined,
        TOKEN_PROGRAM_ID
    );
    console.log("CloseAuthority set to Treasury.");

    // 7. Save State
    saveState({
        victimSecret: Array.from(victim.secretKey),
        treasurySecret: Array.from(treasury.secretKey),
        mintAddress: mint.toBase58(),
        ataAddress: ata.toBase58()
    });

    console.log("Setup complete. Ready for Reclaim Bot.");
}

main().catch(err => {
    console.error(err);
    process.exit(1);
});
