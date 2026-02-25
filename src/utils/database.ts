import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import path from 'path';
import { homedir } from 'os';
import { WalletEntry, Chain } from '../types';
import { existsSync, mkdirSync } from 'fs';

const DB_DIR = path.join(homedir(), '.wallet-manager');
const DB_PATH = path.join(DB_DIR, 'wallets.json');

interface DatabaseSchema {
  wallets: WalletEntry[];
  nextId: number;
}

let db: Low<DatabaseSchema> | null = null;

async function getDatabase(): Promise<Low<DatabaseSchema>> {
  if (!db) {
    if (!existsSync(DB_DIR)) {
      mkdirSync(DB_DIR, { recursive: true });
    }
    
    const adapter = new JSONFile<DatabaseSchema>(DB_PATH);
    db = new Low<DatabaseSchema>(adapter, {
      wallets: [],
      nextId: 1
    });
    
    await db.read();
  }
  return db;
}

export async function addWallet(
  chain: Chain,
  address: string,
  derivationPath: string | null,
  index: number | null,
  label: string | null,
  type: 'hd' | 'imported'
): Promise<void> {
  const db = await getDatabase();
  
  // Check if address already exists
  const existing = db.data.wallets.find(w => w.address === address);
  if (existing) return;
  
  db.data.wallets.push({
    id: db.data.nextId++,
    chain,
    address,
    derivationPath: derivationPath || undefined,
    index: index ?? undefined,
    label: label || undefined,
    type,
    createdAt: new Date().toISOString()
  });
  
  await db.write();
}

export async function getWallets(chain?: Chain): Promise<WalletEntry[]> {
  const db = await getDatabase();
  
  let wallets = db.data.wallets;
  if (chain) {
    wallets = wallets.filter(w => w.chain === chain);
  }
  
  return wallets.sort((a, b) => {
    if (a.chain !== b.chain) return a.chain.localeCompare(b.chain);
    return (a.index ?? 0) - (b.index ?? 0);
  });
}

export async function getWalletByAddress(address: string): Promise<WalletEntry | null> {
  const db = await getDatabase();
  return db.data.wallets.find(w => w.address === address) || null;
}

export async function updateWalletLabel(id: number, label: string): Promise<void> {
  const db = await getDatabase();
  const wallet = db.data.wallets.find(w => w.id === id);
  if (wallet) {
    wallet.label = label;
    await db.write();
  }
}

export async function deleteWallet(id: number): Promise<void> {
  const db = await getDatabase();
  db.data.wallets = db.data.wallets.filter(w => w.id !== id);
  await db.write();
}

export async function getWalletCount(chain?: Chain): Promise<number> {
  const db = await getDatabase();
  let wallets = db.data.wallets;
  if (chain) {
    wallets = wallets.filter(w => w.chain === chain);
  }
  return wallets.length;
}
