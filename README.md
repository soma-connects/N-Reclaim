# N-Reclaim: Automated Rent-Reclaim Bot for Kora Operators

**A specialized tool for Kora Operators to identify, monitor, and reclaim "Rent-Locked" SOL from inactive sponsored accounts.**

![Reclaim Dashboard](public/dashboard-preview.png)

## 🏆 Superteam Nigeria Bounty Submission
This project addresses the operational gap where Kora Operators sponsor account creations but lose capital to "Rent" when those accounts become inactive.

## 📖 The "Rent" Problem in Kora
When a Kora node sponsors a transaction to create a Token Account (ATA) or other state on Solana, it pays a "Rent Exemption" fee (approx 0.002 SOL per account). This SOL is locked in the account to keep it alive on-chain.

**The Issue:** Over time, thousands of users churn, leaving behind thousands of empty, unused Token Accounts. The Operator's capital remains locked in these "Zombie Accounts" forever unless actively reclaimed.

**The Solution (N-Reclaim):**
N-Reclaim automates the cleanup process:
1.  **Scans** the Operator's Treasury (or sponsored wallets) for Authority.
2.  **Identifies** "Safe-to-Close" accounts:
    *   Balance is exactly `0` (Empty).
    *   Close Authority matches the Operator/Bot.
3.  **Reclaims** the Rent: Closes the account and routes the locked SOL back to the Treasury.

## 🚀 Features
*   **Safety First Logic**: Strictly verifies account balance is `0` and Close Authority is held before attempting closure.
*   **Dual Mode**:
    *   **Visual Dashboard**: A Next.js UI for operators to visualize locked rent and trigger manual reclaims.
    *   **Automated Bot**: A standalone TypeScript script (`reclaim_bot.ts`) designed to run as a cron-job service for background cleanup.
*   **Live Monitoring**: Tracks total "Rent Locked" vs "Reclaimable Rent".

## 🛠️ Tech Stack
*   **Solana Web3.js**: RPC interactions and account parsing.
*   **Next.js 15**: Modern interactive Dashboard.
*   **TypeScript**: Type-safe logic for critical financial transactions.

## ⚙️ Installation & Usage

### Prerequisites
*   Node.js v18+
*   Solana CLI (optional, for keypair management)

### 1. Clone & Install
```bash
git clone https://github.com/your-repo/N-Reclaim.git
cd N-Reclaim
npm install
```

### 2. Configure Environment
Create a `.env` file based on `.env.example`:
```ini
# Solana Network (Devnet/Mainnet)
NEXT_PUBLIC_RPC_URL=https://api.devnet.solana.com

# The Treasury Public Key to scan (The Kora Operator Wallet)
TREASURY_PUBKEY=YourWalletAddress...

# Path to the Keypair that has "Close Authority" over the accounts
# (Usually the same as the Treasury, required for Server-Side actions)
KEYPAIR_PATH=C:\Users\...\id.json
```

### 3. Run the Dashboard
```bash
npm run dev
```
Visit `http://localhost:3000` to visualize your locked rent.

### 4. Run the Automated Bot (CLI)
For background automation, you can run the bot script directly. This is ideal for Cron jobs (e.g., run every 24 hours).
```bash
npx ts-node src/reclaim_bot.ts
```

### 🧪 Local Development & Testing
To ensure the safety of Operator funds, this project was developed using a local Solana cluster:
1. Started local blockchain: `solana-test-validator`
2. Generated local test data: `node src/dataset_setup.js`
3. Verified zero-balance logic before deploying to Devnet.

## 🏆 Proof of Work (Audit & Verification)
To verify the technical implementation, judges can audit the following on-chain activity:

* **Operator Treasury (Devnet)**: [`HdPMcUXyhc2dm7idEB6epSnuqMYukCBWWN2M22WwRnap`](https://solscan.io/account/HdPMcUXyhc2dm7idEB6epSnuqMYukCBWWN2M22WwRnap?cluster=devnet)
* **Verified Live Demo**: [https://lucky-sunburst-3f7c87.netlify.app/](https://lucky-sunburst-3f7c87.netlify.app/)
* **On-Chain Reclaim Event**:
    * **Action**: Account Closure & Rent Recovery.
    * **Evidence**: Look for `CloseAccount` instructions in the Treasury transaction history.
    * **Result**: 0.00203928 SOL successfully routed back to the Treasury per account closed.

## 🔒 Safety & Audit
The bot enforces strict checks to prevent accidental loss of user funds:
1.  **Non-Zero Check**: If `tokenAmount.uiAmount > 0`, the account is skipped.
2.  **Authority Check**: If the Bot's keypair is not the `CloseAuthority`, it cannot (and will not try to) close the account.
3.  **Atomic Transactions**: Each reclaim is an atomic Solana instruction.

## 📄 License
Open Source (MIT)
