import chalk from 'chalk';
import { deriveAllAddresses } from '../utils/wallet';
import { getMasterSeed, storePrivateKey, is1PasswordAvailable, is1PasswordSignedIn } from '../utils/onepassword';
import { addWallet, getWalletCount } from '../utils/database';

export async function deriveCommand(count: number = 100): Promise<void> {
  console.log(chalk.blue.bold('\n🔑 Deriving Additional Addresses\n'));
  
  // Check 1Password
  if (!is1PasswordAvailable() || !is1PasswordSignedIn()) {
    console.log(chalk.red('❌ 1Password CLI is not available or not signed in.'));
    console.log(chalk.yellow('   Run: op signin'));
    process.exit(1);
  }
  
  // Get master seed from 1Password
  const mnemonic = await getMasterSeed();
  if (!mnemonic) {
    console.log(chalk.red('❌ No master seed found.'));
    console.log(chalk.yellow('   Run `wallet-manager init` first.'));
    process.exit(1);
  }
  
  // Get current count for each chain to determine starting index
  const ethCount = await getWalletCount('ethereum');
  const solCount = await getWalletCount('solana');
  const startIndex = Math.max(ethCount, solCount);
  
  console.log(chalk.gray(`Current addresses: ${ethCount} Ethereum, ${solCount} Solana`));
  console.log(chalk.gray(`Deriving ${count} new addresses starting from index ${startIndex}...\n`));
  
  try {
    const wallets = await deriveAllAddresses(mnemonic, count, startIndex);
    
    for (const wallet of wallets) {
      await storePrivateKey(
        wallet.chain,
        wallet.address,
        wallet.privateKey!,
        wallet.derivationPath
      );
      
      await addWallet(
        wallet.chain,
        wallet.address,
        wallet.derivationPath,
        wallet.index,
        null,
        'hd'
      );
    }
    
    console.log(chalk.green(`\n✓ Successfully derived ${wallets.length} new addresses:`));
    console.log(chalk.white(`  - Ethereum: ${count} addresses (index ${startIndex} - ${startIndex + count - 1})`));
    console.log(chalk.white(`  - Solana: ${count} addresses (index ${startIndex} - ${startIndex + count - 1})`));
    console.log(chalk.blue('\n🎉 Done!\n'));
    
  } catch (error: any) {
    console.error(chalk.red('❌ Error:'), error.message);
    process.exit(1);
  }
}
