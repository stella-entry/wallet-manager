import chalk from 'chalk';
import * as inquirer from 'inquirer';
import { generateMnemonic, validateMnemonic, deriveAllAddresses } from '../utils/wallet';
import { storeMasterSeed, is1PasswordAvailable, is1PasswordSignedIn, storePrivateKey } from '../utils/onepassword';
import { addWallet, getWalletCount } from '../utils/database';
import Config from '../../config.json';

export async function initCommand(): Promise<void> {
  console.log(chalk.blue.bold('\n🔐 Wallet Manager - Initialize\n'));
  
  // Check 1Password
  if (!is1PasswordAvailable()) {
    console.log(chalk.red('❌ 1Password CLI (op) is not installed or not in PATH.'));
    console.log(chalk.yellow('   Please install it from: https://1password.com/downloads/command-line/'));
    process.exit(1);
  }
  
  const status = is1PasswordSignedIn();
  if (!status.success) {
    console.log(chalk.red(`❌ ${status.message}`));
    console.log(chalk.yellow('   Please run: op signin'));
    process.exit(1);
  }
  
  console.log(chalk.green('✓ 1Password CLI is available and signed in.\n'));
  
  // Ask for seed source
  const { source } = await inquirer.prompt<{
    source: 'generate' | 'import';
  }>({
    type: 'list',
    name: 'source',
    message: 'Do you want to generate a new wallet or import an existing one?',
    choices: [
      { name: 'Generate new mnemonic (24 words)', value: 'generate' },
      { name: 'Import existing mnemonic', value: 'import' }
    ]
  });
  
  let mnemonic: string;
  
  if (source === 'generate') {
    mnemonic = generateMnemonic();
    console.log(chalk.yellow('\n📝 Your new mnemonic (24 words):'));
    console.log(chalk.white.bold('─'.repeat(60)));
    console.log(chalk.green.bold(mnemonic));
    console.log(chalk.white.bold('─'.repeat(60)));
    console.log(chalk.red.bold('\n⚠️  IMPORTANT: Write down this mnemonic and keep it safe!'));
    console.log(chalk.red('    This is the ONLY way to recover your wallets.\n'));
    
    const { confirmed } = await inquirer.prompt<{ confirmed: boolean }>({
      type: 'confirm',
      name: 'confirmed',
      message: 'I have written down the mnemonic. Continue?',
      default: false
    });
    
    if (!confirmed) {
      console.log(chalk.yellow('\nOperation cancelled.'));
      process.exit(0);
    }
  } else {
    const { importedMnemonic } = await inquirer.prompt<{ importedMnemonic: string }>({
      type: 'input',
      name: 'importedMnemonic',
      message: 'Enter your mnemonic (12 or 24 words):',
      validate: (input: string) => {
        const words = input.trim().split(/\s+/);
        if (words.length !== 12 && words.length !== 24) {
          return 'Mnemonic must be 12 or 24 words';
        }
        if (!validateMnemonic(input.trim())) {
          return 'Invalid mnemonic. Please check the words.';
        }
        return true;
      }
    });
    mnemonic = importedMnemonic.trim();
  }
  
  // Ask for derivation count
  const { count } = await inquirer.prompt<{ count: number }>({
    type: 'number',
    name: 'count',
    message: `How many addresses to derive per chain?`,
    default: Config.defaultCount,
    validate: (input: number) => input > 0 && input <= 1000 ? true : 'Enter a number between 1 and 1000'
  });
  
  console.log(chalk.blue('\n⏳ Deriving addresses and storing in 1Password...\n'));
  
  try {
    // Store master seed in 1Password
    await storeMasterSeed(mnemonic);
    console.log(chalk.green('✓ Master seed stored in 1Password'));
    
    // Derive addresses for all chains
    const wallets = await deriveAllAddresses(mnemonic, count, 0);
    
    // Store private keys in 1Password and addresses in local DB
    for (const wallet of wallets) {
      // Store in 1Password
      await storePrivateKey(
        wallet.chain,
        wallet.address,
        wallet.privateKey!,
        wallet.derivationPath
      );
      
      // Wait to avoid 1Password rate limit (1.1s)
      await new Promise(resolve => setTimeout(resolve, 1100));
      
      // Store address in local DB
      await addWallet(
        wallet.chain,
        wallet.address,
        wallet.derivationPath,
        wallet.index,
        null,
        'hd'
      );
    }
    
    console.log(chalk.green(`\n✓ Derived and stored ${wallets.length} addresses:`));
    console.log(chalk.white(`  - Ethereum: ${count} addresses`));
    console.log(chalk.white(`  - Solana: ${count} addresses`));
    
    console.log(chalk.blue('\n🎉 Wallet initialization complete!\n'));
    console.log(chalk.gray('Next steps:'));
    console.log(chalk.gray('  • Run `wallet-manager list` to see your addresses'));
    console.log(chalk.gray('  • Run `wallet-manager balance` to check balances (recommended after on-chain activity)'));
    console.log(chalk.gray('  • Export addresses with `wallet-manager export` for CSV backup'));
    console.log(chalk.gray('  • Private keys are stored securely in 1Password\n'));
    
  } catch (error: any) {
    console.error(chalk.red('\n❌ Error during initialization:'), error.message);
    process.exit(1);
  }
}
