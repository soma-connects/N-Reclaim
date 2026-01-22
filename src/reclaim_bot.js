const { Connection, PublicKey, LAMPORTS_PER_SOL } = require('@solana/web3.js');
const { closeAccount, getAccount } = require('@solana/spl-token');
const { loadState, getKeypairFromSecret } = require('./setup_env');

async function main() {
    console.log("Starting Reclaim Bot (JS)...");

    // 1. Load State
    const state = loadState();
    const treasury = getKeypairFromSecret(state.treasurySecret);
    const ataAddress = new PublicKey(state.ataAddress);
    console.log(`Target ATA: ${ataAddress.toBase58()}`);
    console.log(`Treasury (Bot): ${treasury.publicKey.toBase58()}`);

    const connection = new Connection("https://api.devnet.solana.com", "confirmed");

    // 2. Verify ATA State
    console.log("Verifying ATA state...");
    try {
        const ataAccount = await getAccount(connection, ataAddress);
        console.log(`Current Balance: ${ataAccount.amount}`);
        if (ataAccount.amount > BigInt(0)) {
            console.log("ATA is not empty! Aborting.");
            return;
        }

        // 3. Record Balances
        const preBalance = await connection.getBalance(treasury.publicKey);
        console.log(`Treasury Pre-Balance: ${preBalance / LAMPORTS_PER_SOL} SOL`);

        // 4. Close Account
        console.log("Closing account...");
        // closeAccount(connection, payer, account, destination, authority)
        const tx = await closeAccount(
            connection,
            treasury, // Payer
            ataAddress, // Account to close
            treasury.publicKey, // Destination for rent
            treasury // Authority
        );
        console.log(`Transaction Signature: ${tx}`);

        // 5. Verify Result
        await connection.confirmTransaction(tx, "confirmed");
        const postBalance = await connection.getBalance(treasury.publicKey);
        console.log(`Treasury Post-Balance: ${postBalance / LAMPORTS_PER_SOL} SOL`);

        const rentReclaimed = postBalance - preBalance;
        console.log(`Rent Reclaimed: ${rentReclaimed / LAMPORTS_PER_SOL} SOL (~${rentReclaimed} lamports)`);

        console.log("SUCCESS: Account closed and rent reclaimed.");

    } catch (e) {
        if (e.message.includes("TokenAccountNotFoundError") || e.message.includes("does not exist")) {
            console.log("Account already closed!");
        } else {
            console.error("Error closing account:", e);
        }
    }
}

main().catch(err => {
    console.error(err);
    process.exit(1);
});
