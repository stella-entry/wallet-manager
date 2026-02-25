import chalk from 'chalk';
import * as fs from 'fs';
import * as path from 'path';
import { getWallets, getWalletCount } from '../utils/database';
import { Chain, WalletEntry } from '../types';

export async function exportCommand(format: 'csv' | 'json' = 'csv', chain?: Chain): Promise<void> {
  console.log(chalk.blue.bold('\n📤 Export Wallets\n'));
  
  const wallets = await getWallets(chain);
  
  if (wallets.length === 0) {
    console.log(chalk.yellow('No wallets to export.'));
    return;
  }
  
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `wallets-${timestamp}.${format}`;
  const filepath = path.join(process.cwd(), filename);
  
  let content: string;
  
  if (format === 'json') {
    const exportData = {
      exportedAt: new Date().toISOString(),
      totalWallets: wallets.length,
      ethereumCount: await getWalletCount('ethereum'),
      solanaCount: await getWalletCount('solana'),
      wallets: wallets.map(w => ({
        chain: w.chain,
        address: w.address,
        derivationPath: w.derivationPath,
        index: w.index,
        label: w.label,
        type: w.type,
        createdAt: w.createdAt
      }))
    };
    content = JSON.stringify(exportData, null, 2);
  } else {
    // CSV format
    const headers = ['chain', 'address', 'derivation_path', 'index', 'label', 'type', 'created_at'];
    const rows = wallets.map(w => [
      w.chain,
      w.address,
      w.derivationPath || '',
      w.index?.toString() || '',
      w.label || '',
      w.type,
      w.createdAt
    ].map(field => `"${field}"`).join(','));
    
    content = [headers.join(','), ...rows].join('\n');
  }
  
  fs.writeFileSync(filepath, content, 'utf-8');
  
  console.log(chalk.green(`✓ Exported ${wallets.length} wallets to ${filename}`));
  console.log(chalk.gray(`  Path: ${filepath}`));
  console.log(chalk.gray(`  Format: ${format.toUpperCase()}\n`));
  
  // Show summary
  const ethCount = wallets.filter(w => w.chain === 'ethereum').length;
  const solCount = wallets.filter(w => w.chain === 'solana').length;
  console.log(chalk.gray(`Summary: ${ethCount} Ethereum, ${solCount} Solana addresses`));
  console.log(chalk.yellow('\n⚠️ Note: Private keys are NOT included in export.'));
  console.log(chalk.gray('Private keys are stored securely in 1Password.\n'));
}
