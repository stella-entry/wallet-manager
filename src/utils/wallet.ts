import * as bip39 from 'bip39';
import { HDKey } from '@scure/bip32';
import { ethers } from 'ethers';
import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import * as nacl from 'tweetnacl';
import { derivePath } from 'ed25519-hd-key';
import { DerivedWallet, Chain } from '../types';
import Config from '../../config.json';

/**
 * Generate a new BIP39 mnemonic seed
 */
export function generateMnemonic(): string {
  return bip39.generateMnemonic(256); // 24 words
}

/**
 * Validate a mnemonic phrase
 */
export function validateMnemonic(mnemonic: string): boolean {
  return bip39.validateMnemonic(mnemonic);
}

/**
 * Convert mnemonic to seed buffer
 */
export function mnemonicToSeed(mnemonic: string): Buffer {
  return bip39.mnemonicToSeedSync(mnemonic);
}

/**
 * Derive Ethereum addresses from mnemonic
 * Path: m/44'/60'/0'/0/x
 */
export function deriveEthereumAddresses(
  mnemonic: string,
  count: number = Config.defaultCount,
  startIndex: number = 0
): DerivedWallet[] {
  const seed = mnemonicToSeed(mnemonic);
  const hdKey = HDKey.fromMasterSeed(seed);
  const wallets: DerivedWallet[] = [];

  for (let i = startIndex; i < startIndex + count; i++) {
    const path = `m/44'/60'/0'/0/${i}`;
    const childKey = hdKey.derive(path);
    
    if (!childKey.privateKey) {
      throw new Error(`Failed to derive private key at path ${path}`);
    }

    // Convert Uint8Array to hex string for ethers
    const privateKeyHex = '0x' + Buffer.from(childKey.privateKey).toString('hex');
    const wallet = new ethers.Wallet(privateKeyHex);
    
    wallets.push({
      chain: 'ethereum',
      address: wallet.address,
      derivationPath: path,
      index: i,
      privateKey: wallet.privateKey
    });
  }

  return wallets;
}

/**
 * Derive Solana addresses from mnemonic
 * Path: m/44'/501'/x'/0'
 */
export function deriveSolanaAddresses(
  mnemonic: string,
  count: number = Config.defaultCount,
  startIndex: number = 0
): DerivedWallet[] {
  const seed = mnemonicToSeed(mnemonic);
  const wallets: DerivedWallet[] = [];

  for (let i = startIndex; i < startIndex + count; i++) {
    const path = `m/44'/501'/${i}'/0'`;
    const derivedSeed = derivePath(path, seed.toString('hex')).key;
    const keypair = nacl.sign.keyPair.fromSeed(derivedSeed);
    
    // Use proper Solana address encoding
    const address = new PublicKey(keypair.publicKey).toBase58();
    
    wallets.push({
      chain: 'solana',
      address: address,
      derivationPath: path,
      index: i,
      privateKey: Buffer.from(keypair.secretKey).toString('hex')
    });
  }

  return wallets;
}

/**
 * Derive addresses for all supported chains
 */
export async function deriveAllAddresses(
  mnemonic: string,
  count: number = Config.defaultCount,
  startIndex: number = 0
): Promise<DerivedWallet[]> {
  const ethereum = deriveEthereumAddresses(mnemonic, count, startIndex);
  const solana = deriveSolanaAddresses(mnemonic, count, startIndex);
  
  return [...ethereum, ...solana];
}

/**
 * Import a single private key for Ethereum
 */
export function importEthereumPrivateKey(privateKey: string): { address: string; privateKey: string } {
  // Remove 0x prefix if present
  const cleanKey = privateKey.startsWith('0x') ? privateKey.slice(2) : privateKey;
  
  // Pad with leading zeros if needed (64 characters)
  const paddedKey = cleanKey.padStart(64, '0');
  
  const wallet = new ethers.Wallet(`0x${paddedKey}`);
  return {
    address: wallet.address,
    privateKey: wallet.privateKey
  };
}

/**
 * Import a single private key for Solana
 */
export function importSolanaPrivateKey(privateKey: string): { address: string; privateKey: string } {
  // Handle different key formats
  let secretKey: Uint8Array;
  
  if (privateKey.startsWith('[')) {
    // Array format: [1,2,3,...]
    secretKey = new Uint8Array(JSON.parse(privateKey));
  } else {
    // Hex format
    secretKey = Uint8Array.from(Buffer.from(privateKey, 'hex'));
  }
  
  const keypair = Keypair.fromSecretKey(secretKey);
  
  return {
    address: keypair.publicKey.toBase58(),
    privateKey: Buffer.from(keypair.secretKey).toString('hex')
  };
}

/**
 * Get Ethereum balance
 */
export async function getEthereumBalance(address: string): Promise<string> {
  try {
    const provider = new ethers.JsonRpcProvider(Config.rpcUrls.ethereum);
    const balance = await provider.getBalance(address);
    return ethers.formatEther(balance);
  } catch (error) {
    return '0';
  }
}

/**
 * Get Solana balance
 */
export async function getSolanaBalance(address: string): Promise<string> {
  try {
    const connection = new Connection(Config.rpcUrls.solana, 'confirmed');
    const publicKey = new PublicKey(address);
    const balance = await connection.getBalance(publicKey);
    return (balance / 1e9).toString(); // Convert lamports to SOL
  } catch (error) {
    return '0';
  }
}
