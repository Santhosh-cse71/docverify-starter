# DocVerify — Smart Contract & Document Verification Platform

Starter foundation for a React + Node.js + MongoDB + Solidity application.

## Prerequisites
- Node.js 20+
- MongoDB (local or Atlas)
- MetaMask browser extension
- Hardhat / Solidity toolchain (for the blockchain phase)

## Start the frontend
```bash
cd frontend
npm install
npm run dev
```

## Start the backend
```bash
cd backend
cp .env.example .env
# Configure MONGODB_URI and JWT_SECRET
npm install
npm run dev
```

Frontend: http://localhost:5173  
Backend health check: http://localhost:5000/api/health

The frontend proxies `/api` requests to the backend in development, and the dashboard
shows live uploaded documents and the API connection state. Use **Upload Document** to
browse for files or drag and drop them. PDF, Office, text, CSV, and image files up to
20 MB each are accepted (up to 5 per upload). The backend stores files under
`backend/uploads/` and returns their SHA-256 fingerprints; this local upload storage
is excluded from version control.

## Important security notes
- Document totals and fingerprint counts reflect uploaded files. Verification and blockchain actions are not implemented yet.
- Never store document contents on a public blockchain. Store files in controlled storage and anchor only a SHA-256 digest plus minimal metadata on-chain.
- A matching SHA-256 hash proves byte-for-byte integrity relative to the stored reference; it does not prove that the document's claims are truthful.
- Digital signature verification is a separate feature from hashing. A hash alone is not a digital signature.
- Do not expose private keys or wallet seed phrases to the application.
