import chalk from 'chalk';
import { getWallets, getWalletCount } from '../utils/database';
import { Chain } from '../types';

export async function listCommand(chain?: Chain): Promise<void> {
  console.log(chalk.blue.bold('\n📋 Wallet List\n'));
  
  const wallets = await getWallets(chain);
  
  if (wallets.length === 0) {
    console.log(chalk.yellow('No wallets found.'));
    console.log(chalk.gray('Run `wallet-manager init` to create wallets.\n'));
    return;
  }
  
  const ethCount = await getWalletCount('ethereum');
  const solCount = await getWalletCount('solana');
  
  console.log(chalk.gray(`Total: ${wallets.length} addresses (${ethCount} Ethereum, ${solCount} Solana)\n`));
  
  // Group by chain
  const ethWallets = wallets.filter(w => w.chain === 'ethereum');
  const solWallets = wallets.filter(w => w.chain === 'solana');
  
  if (ethWallets.length > 0 && (!chain || chain === 'ethereum')) {
    console.log(chalk.cyan.bold('📦 Ethereum / EVM'));
    console.log(chalk.gray('─'.repeat(80)));
    
    ethWallets.slice(0, 10).forEach((w, i) => {
      const label = w.label ? chalk.yellow(` [${w.label}]`) : '';
      const type = w.type === 'imported' ? chalk.magenta(' (imported)') : '';
      console.log(`  ${chalk.gray(`#${w.index ?? i}`)} ${chalk.green(w.address)}${label}${type}`);
    });
    
    if (ethWallets.length > 10) {
      console.log(chalk.gray(`  ... and ${ethWallets.length - 10} more`));
    }
    console.log();
  }
  
  if (solWallets.length > 0 && (!chain || chain === 'solana')) {
    console.log(chalk.cyan.bold('☀️ Solana'));
    console.log(chalk.gray('─'.repeat(80)));
    
    solWallets.slice(0, 10).forEach((w, i) => {
      const label = w.label ? chalk.yellow(` [${w.label}]`) : '';
      const type = w.type === 'imported' ? chalk.magenta(' (imported)') : '';
      console.log(`  ${chalk.gray(`#${w.index ?? i}`)} ${chalk.green(w.address)}${label}${type}`);
    });
    
    if (solWallets.length > 10) {
      console.log(chalk.gray(`  ... and ${solWallets.length - 10} more`));
    }
    console.log();
  }
  
  console.log(chalk.gray('Tip: Use `wallet-manager export` to export all addresses\n'));
}
