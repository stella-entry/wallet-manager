import { execSync } from 'child_process';
import path from 'path';
import { homedir } from 'os';
import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import Config from '../../config.json';

const OP_PATH = '/usr/local/bin/op';

interface OnePasswordItem {
  id: string;
  title: string;
  fields: {
    id: string;
    label: string;
    value: string;
  }[];
}

export function is1PasswordAvailable(): boolean {
  try {
    execSync(`${OP_PATH} --version`, { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

export function is1PasswordSignedIn(): { success: boolean; message: string } {
  try {
    const result = execSync(`${OP_PATH} whoami`, { 
      stdio: ['pipe', 'pipe', 'pipe'],
      encoding: 'utf-8'
    });
    
    if (result.includes('not signed in')) {
      return { success: false, message: 'Not signed in to 1Password CLI' };
    }
    
    return { success: true, message: 'Signed in to 1Password' };
  } catch (error: any) {
    return { success: false, message: error.message || '1Password CLI error' };
  }
}

export async function getMasterSeed(): Promise<string | null> {
  try {
    const itemName = `${Config.onePassword.itemPrefix}-MasterSeed`;
    const result = execSync(
      `${OP_PATH} item get "${itemName}" --vault "${Config.onePassword.vault}" --fields label=seed --reveal`,
      { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
    ).trim();
    return result || null;
  } catch (error) {
    return null;
  }
}

export async function storeMasterSeed(seed: string): Promise<void> {
  const itemName = `${Config.onePassword.itemPrefix}-MasterSeed`;
  try {
    // Create temporary JSON file to avoid exposing secrets in command line
    const tmpPath = path.join(tmpdir(), `wallet-manager-seed-${Date.now()}.json`);
    const itemTemplate = {
      title: itemName,
      category: 'password',
      fields: [
        { label: 'seed', value: seed }
      ]
    };
    
    await fs.writeFile(tmpPath, JSON.stringify(itemTemplate), { mode: 0o600 });
    
    try {
      execSync(
        `${OP_PATH} item create --vault "${Config.onePassword.vault}" "${tmpPath}"`,
        { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
      );
    } finally {
      await fs.unlink(tmpPath).catch(() => {});
    }
  } catch (error: any) {
    // If item exists, update it
    if (error.message?.includes('already exists')) {
      const tmpPath = path.join(tmpdir(), `wallet-manager-seed-${Date.now()}.json`);
      const itemTemplate = {
        title: itemName,
        fields: [
          { label: 'seed', value: seed }
        ]
      };
      
      await fs.writeFile(tmpPath, JSON.stringify(itemTemplate), { mode: 0o600 });
      
      try {
        execSync(
          `${OP_PATH} item edit "${itemName}" --vault "${Config.onePassword.vault}" "${tmpPath}"`,
          { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
        );
      } finally {
        await fs.unlink(tmpPath).catch(() => {});
      }
    } else {
      throw error;
    }
  }
}

export async function storePrivateKey(
  chain: string,
  address: string,
  privateKey: string,
  derivationPath?: string,
  label?: string
): Promise<void> {
  const itemName = `${Config.onePassword.itemPrefix}-${chain}-${address.substring(0, 10)}`;
  
  try {
    const notes = `Address: ${address}\nChain: ${chain}${derivationPath ? `\nPath: ${derivationPath}` : ''}`;
    
    // Create temporary JSON file to avoid exposing secrets in command line
    const tmpPath = path.join(tmpdir(), `wallet-manager-key-${Date.now()}.json`);
    const itemTemplate = {
      title: itemName,
      category: 'password',
      fields: [
        { label: 'private_key', value: privateKey }
      ],
      notes: notes,
      tags: [`Wallet`, chain]
    };
    
    await fs.writeFile(tmpPath, JSON.stringify(itemTemplate), { mode: 0o600 });
    
    try {
      execSync(
        `${OP_PATH} item create --vault "${Config.onePassword.vault}" "${tmpPath}"`,
        { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
      );
    } finally {
      await fs.unlink(tmpPath).catch(() => {});
    }
  } catch (error: any) {
    if (error.message?.includes('already exists')) {
      // Update existing item
      const tmpPath = path.join(tmpdir(), `wallet-manager-key-${Date.now()}.json`);
      const itemTemplate = {
        title: itemName,
        fields: [
          { label: 'private_key', value: privateKey }
        ]
      };
      
      await fs.writeFile(tmpPath, JSON.stringify(itemTemplate), { mode: 0o600 });
      
      try {
        execSync(
          `${OP_PATH} item edit "${itemName}" --vault "${Config.onePassword.vault}" "${tmpPath}"`,
          { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
        );
      } finally {
        await fs.unlink(tmpPath).catch(() => {});
      }
    } else {
      throw error;
    }
  }
}

export async function getPrivateKey(chain: string, address: string): Promise<string | null> {
  try {
    const itemName = `${Config.onePassword.itemPrefix}-${chain}-${address.substring(0, 10)}`;
    const result = execSync(
      `${OP_PATH} item get "${itemName}" --vault "${Config.onePassword.vault}" --fields label=private_key --reveal`,
      { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
    ).trim();
    return result || null;
  } catch {
    return null;
  }
}

export async function listWalletItems(): Promise<string[]> {
  try {
    const prefix = Config.onePassword.itemPrefix;
    const result = execSync(
      `${OP_PATH} item list --vault "${Config.onePassword.vault}" --format json`,
      { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
    );
    const items = JSON.parse(result) as { title: string }[];
    return items
      .filter(item => item.title.startsWith(prefix))
      .map(item => item.title);
  } catch {
    return [];
  }
}
