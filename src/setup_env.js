const { Keypair, Connection, LAMPORTS_PER_SOL } = require('@solana/web3.js');
const fs = require('fs');
const path = require('path');

const STATE_FILE = path.resolve(__dirname, '..', 'state.json');

function saveState(state) {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
    console.log(`State saved to ${STATE_FILE}`);
}

function loadState() {
    if (!fs.existsSync(STATE_FILE)) {
        throw new Error(`State file not found at ${STATE_FILE}`);
    }
    const data = fs.readFileSync(STATE_FILE, 'utf-8');
    const parsed = JSON.parse(data);
    return parsed;
}

function getKeypairFromSecret(secret) {
    return Keypair.fromSecretKey(Uint8Array.from(secret));
}

async function requestAirdrop(connection, address, amountSol = 2) {
    let retries = 5;
    while (retries > 0) {
        try {
            console.log(`Requesting airdrop of ${amountSol} SOL to ${address.toBase58()}...`);
            const signature = await connection.requestAirdrop(address, amountSol * LAMPORTS_PER_SOL);
            const latestBlockhash = await connection.getLatestBlockhash();
            await connection.confirmTransaction({
                signature,
                blockhash: latestBlockhash.blockhash,
                lastValidBlockHeight: latestBlockhash.lastValidBlockHeight
            });
            console.log(`Airdrop confirmed.`);
            return;
        } catch (e) {
            console.log(`Airdrop fail (${e.message}). Retrying in 3s... (${retries} left)`);
            retries--;
            await new Promise(r => setTimeout(r, 3000));
        }
    }
    throw new Error("Airdrop failed after retries.");
}

module.exports = {
    saveState,
    loadState,
    getKeypairFromSecret,
    requestAirdrop
};
