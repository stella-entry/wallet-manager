import chalk from 'chalk';
import { getWallets } from '../utils/database';
import { getEthereumBalance, getSolanaBalance } from '../utils/wallet';
import { Chain } from '../types';

export async function balanceCommand(chain?: Chain): Promise<void> {
  console.log(chalk.blue.bold('\n💰 Wallet Balances\n'));
  
  const wallets = await getWallets(chain);
  
  if (wallets.length === 0) {
    console.log(chalk.yellow('No wallets found.'));
    return;
  }
  
  // Limit to first 20 wallets per chain for balance checking (to avoid rate limits)
  const limitPerChain = 20;
  const ethWallets = wallets.filter(w => w.chain === 'ethereum').slice(0, limitPerChain);
  const solWallets = wallets.filter(w => w.chain === 'solana').slice(0, limitPerChain);
  
  let totalEth = 0;
  let totalSol = 0;
  
  if (ethWallets.length > 0 && (!chain || chain === 'ethereum')) {
    console.log(chalk.cyan.bold('📦 Ethereum / EVM'));
    console.log(chalk.gray('─'.repeat(80)));
    
    for (const wallet of ethWallets) {
      const balance = await getEthereumBalance(wallet.address);
      const balanceNum = parseFloat(balance);
      totalEth += balanceNum;
      
      if (balanceNum > 0) {
        console.log(`  ${wallet.address.substring(0, 10)}... ${chalk.green(balance + ' ETH')}`);
      }
    }
    
    console.log(chalk.gray(`\n  Total: ${totalEth.toFixed(6)} ETH`));
    if (ethWallets.length < wallets.filter(w => w.chain === 'ethereum').length) {
      console.log(chalk.gray(`  (Checked ${ethWallets.length} of ${wallets.filter(w => w.chain === 'ethereum').length} wallets)`));
    }
    console.log();
  }
  
  if (solWallets.length > 0 && (!chain || chain === 'solana')) {
    console.log(chalk.cyan.bold('☀️ Solana'));
    console.log(chalk.gray('─'.repeat(80)));
    
    for (const wallet of solWallets) {
      const balance = await getSolanaBalance(wallet.address);
      const balanceNum = parseFloat(balance);
      totalSol += balanceNum;
      
      if (balanceNum > 0) {
        console.log(`  ${wallet.address.substring(0, 10)}... ${chalk.green(balance + ' SOL')}`);
      }
    }
    
    console.log(chalk.gray(`\n  Total: ${totalSol.toFixed(6)} SOL`));
    if (solWallets.length < wallets.filter(w => w.chain === 'solana').length) {
      console.log(chalk.gray(`  (Checked ${solWallets.length} of ${wallets.filter(w => w.chain === 'solana').length} wallets)`));
    }
    console.log();
  }
  
  console.log(chalk.blue('─'.repeat(80)));
  console.log(chalk.white.bold(`  Grand Total: ${totalEth.toFixed(6)} ETH | ${totalSol.toFixed(6)} SOL\n`));
}
