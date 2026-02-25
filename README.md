# Wallet Manager CLI

Multi-chain HD wallet manager with secure 1Password integration.

## Features

- 🔐 **HD Wallet**: Generate or import BIP39 mnemonics (12/24 words)
- 🔑 **Multi-chain**: Support for Ethereum/EVM and Solana
- 🛡️ **Secure Storage**: Private keys stored ONLY in 1Password
- 📋 **Local Metadata**: Only addresses stored locally (no sensitive data)
- 📊 **Balance Checking**: Query on-chain balances for all wallets
- 📤 **Export**: Export addresses in CSV or JSON format

## Installation

```bash
cd <project-dir>
npm install
npm run build
npm link  # Optional: make available globally
```

## Prerequisites

1. **1Password CLI**: Install from https://1password.com/downloads/command-line/
   ```bash
   # macOS
   brew install 1password-cli
   
   # Sign in
   op signin
   ```

2. **Node.js**: v18 or higher required

## Commands

### `init` - Initialize Wallet

Generate a new HD wallet or import an existing mnemonic.

```bash
wallet-manager init
```

This will:
- Generate a new 24-word mnemonic (or import existing)
- Store the master seed securely in 1Password
- Derive addresses for Ethereum and Solana
- Store private keys in 1Password
- Save addresses locally

### `derive` - Derive More Addresses

Derive additional addresses from the existing master seed.

```bash
wallet-manager derive              # Default: 100 addresses per chain
wallet-manager derive --count 50   # Custom count
wallet-manager derive -c 200       # Shorthand
```

### `import` - Import HD Wallet

Import an existing HD wallet from mnemonic.

```bash
wallet-manager import "word1 word2 ... word24"
```

### `import-key` - Import Single Private Key

Import a single private key with a label.

```bash
wallet-manager import-key --label "My Wallet"
# Or with private key directly:
wallet-manager import-key "0x..." --label "Cold Wallet"
```

### `list` - List Wallets

View all wallet addresses.

```bash
wallet-manager list
wallet-manager list --chain ethereum
wallet-manager list --chain solana
```

### `balance` - Check Balances

Query on-chain balances for all wallets.

```bash
wallet-manager balance
wallet-manager balance --chain ethereum
wallet-manager balance --chain solana
```

Note: Only non-zero balances are displayed. Limited to 20 wallets per chain to avoid rate limits.

### `export` - Export Wallets

Export wallet addresses to CSV or JSON.

```bash
wallet-manager export              # CSV format (default)
wallet-manager export --format json
wallet-manager export -f json -c ethereum
```

## Configuration

Edit `config.json` to customize:

```json
{
  "defaultCount": 100,
  "chains": ["solana", "ethereum"],
  "onePassword": {
    "vault": "Personal",
    "itemPrefix": "Wallet"
  },
  "rpcUrls": {
    "solana": "https://api.mainnet-beta.solana.com",
    "ethereum": "https://eth.llamarpc.com"
  }
}
```

### ⚠️ RPC Endpoints

The default RPC URLs are public endpoints with rate limits. **For production use, please configure private RPC endpoints** to avoid rate limiting and improve reliability.

**Recommended private RPC providers:**
- **Solana**: [Helius](https://helius.dev/), [Triton](https://triton.one/), [GenesysGo](https://www.genesysgo.com/)
- **Ethereum**: [Alchemy](https://www.alchemy.com/), [Infura](https://infura.io/), [QuickNode](https://www.quicknode.com/)

## Derivation Paths

| Chain   | Path Pattern          |
|---------|----------------------|
| Ethereum| `m/44'/60'/0'/0/x`   |
| Solana  | `m/44'/501'/x'/0'`   |

## Security

### ✅ What's Secure

- **Private keys**: Stored ONLY in 1Password (never on disk)
- **Master seed**: Stored ONLY in 1Password
- **Local database**: Contains only addresses and labels
- **No logging**: Sensitive data never logged

### ⚠️ Important Notes

1. **Backup your mnemonic!** Write it down on paper and store it securely.
2. **1Password access**: Requires active 1Password CLI session (`op signin`)
3. **Local data**: The local database at `~/.wallet-manager/wallets.json` only contains addresses
4. **Export files**: Never contain private keys - only addresses

### 🔒 Security Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     1Password Vault                         │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  Wallet-MasterSeed                                      ││
│  │    seed: "word1 word2 ... word24"                       ││
│  ├─────────────────────────────────────────────────────────┤│
│  │  Wallet-ethereum-0x1234567890...                        ││
│  │    private_key: "0x..."                                 ││
│  │    notes: "Address: 0x..., Chain: ethereum, Path: ..."  ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│            Local Storage (~/.wallet-manager/)               │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  wallets.json                                           ││
│  │    [                                                    ││
│  │      {                                                  ││
│  │        "chain": "ethereum",                             ││
│  │        "address": "0x...",                              ││
│  │        "derivationPath": "m/44'/60'/0'/0/0",           ││
│  │        "label": null                                    ││
│  │      }                                                  ││
│  │    ]                                                    ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
```

## Development

```bash
# Run in development mode
npm run dev init

# Build
npm run build

# Run compiled version
npm start
```

## Troubleshooting

### 1Password CLI not found
```bash
# Install 1Password CLI
brew install 1password-cli

# Verify installation
op --version
```

### Not signed in to 1Password
```bash
op signin
```

### No wallets found
```bash
# Initialize first
wallet-manager init
```

## License

MIT

