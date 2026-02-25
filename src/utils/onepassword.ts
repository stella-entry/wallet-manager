import { execSync } from 'child_process';
import path from 'path';
import { homedir } from 'os';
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
    // Try to create the item
    execSync(
      `${OP_PATH} item create --vault "${Config.onePassword.vault}" ` +
      `--category password ` +
      `--title "${itemName}" ` +
      `seed="${seed}"`,
      { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
    );
  } catch (error: any) {
    // If item exists, update it
    if (error.message?.includes('already exists')) {
      execSync(
        `${OP_PATH} item edit "${itemName}" --vault "${Config.onePassword.vault}" ` +
        `seed="${seed}"`,
        { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
      );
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
    
    execSync(
      `${OP_PATH} item create --vault "${Config.onePassword.vault}" ` +
      `--category password ` +
      `--title "${itemName}" ` +
      `private_key="${privateKey}" ` +
      `notes_plain="${notes}" ` +
      `--tags Wallet,${chain}`,
      { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
    );
  } catch (error: any) {
    if (error.message?.includes('already exists')) {
      // Update existing item
      execSync(
        `${OP_PATH} item edit "${itemName}" --vault "${Config.onePassword.vault}" ` +
        `private_key="${privateKey}"`,
        { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
      );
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
