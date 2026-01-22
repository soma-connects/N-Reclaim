# N-Reclaim: Deep Dive Content Outline

**Format**: Video Walkthrough (Recommended) or Technical Article
**Goal**: Explain the problem, the solution, and show the bot in action.

## 1. The Problem: "The Silent Rent Leak" (1 min)
*   **Hook**: "Did you know your Kora Node might be leaking SOL every day?"
*   **Explanation**: Explain Solana Rent. When you sponsor an account, you lock ~0.002 SOL.
*   **Scale**: "1,000 inactive accounts = 2 SOL locked ($300+)."
*   **Visual**: Show a diagram of "Sponsor -> Creates Account (Rent Locked) -> User Churns -> Rent Stuck".

## 2. The Solution: N-Reclaim (1 min)
*   **Introduction**: "N-Reclaim is an automated bot designed specifically for Kora Operators."
*   **Core Logic**:
    1.  Scans the Treasury.
    2.  Finds "Zombie Accounts" (Balance 0, Old).
    3.  Checks Authority (Safe to close?).
    4.  Reclaims the Rent.

## 3. Demo: The Dashboard (2 min)
*   **Setup**: Show the `.env` file (RPC URL, Treasury Key).
*   **Scan**: Click "Scan Account" on the Dashboard.
*   **Reveal**: "Look, we found 50 inactive accounts holding 0.1 SOL."
*   **Action**: Click "Reclaim". Show the loading spinner.
*   **Result**: Show the "Success" message and the SOL returning to the wallet balance.

## 4. Demo: The Automation Bot (1 min)
*   **Transition**: "For really large operators, you don't want to click a button manually."
*   **CLI**: Show the terminal.
*   **Command**: Run `npx ts-node src/reclaim_bot.ts`.
*   **Logs**: Highlight the logs: "Scanning... Found 12 accounts... Reclaiming... Done."
*   **Cron**: "You can run this script once a day on your server."

## 5. Safety Features (30s)
*   **Non-Zero Check**: "We never close an account with tokens in it."
*   **Authority Check**: "We only touch accounts we own."

## 6. Conclusion
*   "N-Reclaim turns a manual headache into automated profit recovery."
*   "Open Source, simple to deploy, and safe."
*   **Call to Action**: "Check out the GitHub repo!"
