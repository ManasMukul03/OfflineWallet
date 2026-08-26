# Offline Wallet

A payment system that works with **no network connection on either device**.

Value is held on the phone as **cryptographically signed tokens**. Two people
pay each other by scanning QR codes - no server, no internet, no Bluetooth.
The money is settled later, when the receiver next comes online.

Demonstrated end to end with **both phones in airplane mode**: request, verify,
pay and accept all completed offline, then settled correctly on sync.

---

## The problem

Digital payments assume connectivity. In a queue with no signal, on a train,
during an outage, or anywhere the network simply is not there, UPI-style
systems stop working entirely - because the *server* decides whether a payment
is valid.

This project moves that decision onto the device. The phone can prove a payment
is genuine on its own, using public-key cryptography, and the server catches up
afterwards.

---

## How a payment works

```
   RECEIVER (B)                              SENDER (A)
   -----------                               ----------
1. Request Payment
   {requestId, receiverId, amount}
        |
        |  ---------- QR ---------->  2. Scan request
        |                                 verify amount can be paid exactly
        |                                 select tokens (knapsack DP)
        |                                 build + hash proof
        |                                 delete spent tokens locally
        |
3. Scan proof  <-------- QR ----------
   verify EVERY token signature (ECDSA)
   verify proof hash, amount, expiry
   store as PENDING
        |
        |   ...... later, when online ......
        |
4. POST /api/v1/sync
   server re-verifies everything
   atomic settlement, money moves
```

Two scans, because a QR code only travels one way - screen to camera. The scan
performed by the receiver **is** the delivery: until B scans, B has nothing.

**No money moves at scan time.** What crosses the QR is unforgeable proof of a
promise. The balance changes in the database only at step 4.

---

## Security model

**Tokens are signed by the server, verified by the phone.**

Each token is `{tokenId, ownerUserId, amount, expiresAt}` signed with
**ECDSA P-256** over a SHA-256 digest. The app holds the public key and verifies
offline with `@noble/curves`. Forging a token requires the private key.

**Why P-256 and not RSA-2048:** signature size. A QR code holds 2953 bytes at
error-correction level L. P-256 in IEEE-P1363 form is a fixed **64 bytes**
against roughly 256 for RSA, which is what makes it possible to fit **9 tokens**
in a single payment QR instead of two or three.

**The proof envelope** is `{senderId, receiverId, amount, requestId, timestamp,
tokens}` plus a SHA-256 hash of exactly that structure. Field order is part of
the contract - the server re-hashes the same shape and compares, so any edit to
any field invalidates it.

**What the receiver checks, entirely offline:**

- structure is a payment proof
- it is addressed to *this* user
- sender is not the receiver
- this `requestId` has not been seen before
- the proof hash matches its contents
- the tokens sum to exactly the claimed amount
- no token has expired
- **every token signature is genuine**

---

## Double spending

Offline verification cannot prevent it. Between paying B and syncing, A could
hand the same tokens to C - both proofs verify offline, because both really are
signed by A over tokens A really owned.

The server resolves it at settlement:

- `TokenLedger` records the authoritative owner and status of every token
- a token moves `ISSUED -> PENDING_SETTLEMENT -> SPENT`
- the first proof to settle wins; the second is rejected `DOUBLE_SPEND`
- settlement runs inside a **MongoDB multi-document transaction**, so a payment
  either fully completes or fully rolls back

A `requestId` plus a SHA-256 **fingerprint** of the proof makes sync idempotent:
re-sending a settled proof returns `DUPLICATE` rather than paying twice, and the
same id arriving with different contents is flagged `CONFLICT / DATA_MISMATCH`.

---

## Money safety

Every balance change is conservative - the system total never moves. Verified
against a live database across honest payments, replays, tampered amounts,
wrong-owner proofs, forged signatures and expired tokens.

**Reserve** converts online balance into offline tokens atomically:
`availableBalance` decreases, `reservedOfflineBalance` increases, and the tokens
plus their ledger entries are written in the same transaction. Money can never
exist in both states at once.

**Expiry.** Tokens die 24 hours after issue. A background sweep marks them
`EXPIRED` and returns the reserved money to `availableBalance`, so unspent
value is never stranded. The status filter is applied inside the transaction,
making the sweep idempotent and safe against a settlement landing at the same
moment. A token whose money was released can never also be spent.

**Crash recovery.** A transaction interrupted mid-settlement is left `PENDING`
or `PROCESSING`. The same sweep retries anything untouched for five minutes, so
recovery never depends on someone noticing. Because settlement is transactional,
an interrupted payment rolls back cleanly and is safe to redo.

---

## Exact-amount payments

There is no change-making - a payment must be composed exactly. Tokens are
minted in denominations of 500/200/100/50/20/10/5, so every amount is a
multiple of 5.

Choosing which tokens to send is a **0/1 knapsack** solved with dynamic
programming: `best[s]` is the fewest tokens summing to `s`, iterating items
outer and sums descending so each token is used at most once, with backpointers
to reconstruct the set. Fewest tokens means smallest QR. If no exact
combination exists, the payment is refused rather than overpaying.

---

## Stack

**Backend** - Node.js, Express 5, MongoDB (Mongoose), JWT auth (15-minute
access / 7-day refresh with rotation, refresh tokens stored hashed), bcrypt.

**App** - React Native (Expo Router, TypeScript), `expo-camera` for QR,
AsyncStorage for on-device tokens and proofs, `@noble/curves` for on-device
ECDSA verification, `expo-crypto` for SHA-256.

---

## API

| Method | Route | Notes |
|---|---|---|
| POST | `/api/v1/users/signup` | email verification required |
| POST | `/api/v1/users/login` | returns access + refresh tokens |
| POST | `/api/v1/users/refresh` | rotates the refresh token |
| POST | `/api/v1/users/logout` | clears all refresh tokens |
| GET | `/api/v1/users/verify/:token` | |
| POST | `/api/v1/users/resend-verification` | |
| POST | `/api/v1/users/forgot-password` | 6-digit code, hashed, 10-min expiry |
| POST | `/api/v1/users/reset-password` | rate limited to 5 attempts |
| GET | `/api/v1/wallet` | balances + live token value |
| POST | `/api/v1/wallet/reserve` | mints offline tokens |
| POST | `/api/v1/sync` | upload proofs, per-proof results |
| POST | `/api/v1/reconcile` | admin only - batch settlement sweep |
| GET | `/api/v1/ledger/my-history` | settled payments, grouped |
| GET | `/api/v1/ledger/token/:tokenId/owner` | current owner |
| GET | `/api/v1/ledger/token/:tokenId/history` | full token history |

Sync returns a result per proof: `SETTLED`, `DUPLICATE`, `CONFLICT`, or
`REJECTED` with a reason (`DOUBLE_SPEND`, `INVALID_OWNER`, `AMOUNT_MISMATCH`,
`TOKEN_EXPIRED`, `NOT_YOUR_PAYMENT`, `INVALID_SIGNATURE`). Nothing is deleted
on the device - a rejected payment stays visible with its reason.

---

## Running it

**Backend**

```bash
npm install
node generateKeys.js        # creates the ECDSA P-256 keypair
npm run dev
```

`.env`:

```
PORT=5000
MONGO_URI=<mongodb connection string>
ACCESS_SECRET=<random string>
REFRESH_SECRET=<random string>
EMAIL_USER=<sender address>
BREVO_API_KEY=<email api key>
APP_BASE_URL=http://<your-lan-ip>:5000
```

In production the keys are supplied as `PRIVATE_KEY` / `PUBLIC_KEY`
environment variables instead of `.pem` files.

**App**

```bash
cd offline-wallet-app
npm install
npx expo start -c
```

The API base URL resolves automatically from the Expo dev server host. For a
standalone build, set `EXPO_PUBLIC_API_URL` to the deployed backend.

The public key compiled into the app lives in `src/utils/verifyToken.ts` and
must match the server keypair, or every token reads as invalid.

---

## Design decisions

**The receiver settles, not the sender.** The receiver holds the proof, so the
receiver uploads it. They are the party who wants the money and therefore the
one with a reason to come online. If the sender held it, the payee would be
waiting on someone who has already spent their tokens.

**Tokens are one-shot.** A token is consumed at settlement and the receiver is
credited in their balance rather than inheriting the token. This keeps
ownership unambiguous and replay detection simple.

**No change-making.** Supporting change would mean minting new signed tokens
offline, which requires the private key on the device - the one thing that must
never happen.

**Expired tokens stay visible.** The wallet marks them expired and excludes
them from the spendable total rather than deleting them, so the user can see
what happened to their money.

**Two scans, not one.** A QR code is a one-way channel, so a two-way protocol
needs two of them. NFC or Bluetooth would collapse this to a single tap, at the
cost of pairing complexity and worse device support.
