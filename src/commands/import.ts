import chalk from 'chalk';
import * as inquirer from 'inquirer';
import { validateMnemonic, deriveAllAddresses, importEthereumPrivateKey, importSolanaPrivateKey } from '../utils/wallet';
import { storeMasterSeed, storePrivateKey, is1PasswordAvailable, is1PasswordSignedIn } from '../utils/onepassword';
import { addWallet } from '../utils/database';
import Config from '../../config.json';

export async function importCommand(seed?: string): Promise<void> {
  console.log(chalk.blue.bold('\n📥 Import HD Wallet\n'));
  
  // Check 1Password
  if (!is1PasswordAvailable() || !is1PasswordSignedIn()) {
    console.log(chalk.red('❌ 1Password CLI is not available or not signed in.'));
    process.exit(1);
  }
  
  let mnemonic: string;
  
  if (seed) {
    if (!validateMnemonic(seed)) {
      console.log(chalk.red('❌ Invalid mnemonic provided.'));
      process.exit(1);
    }
    mnemonic = seed;
  } else {
    const { inputSeed } = await inquirer.prompt<{ inputSeed: string }>({
      type: 'input',
      name: 'inputSeed',
      message: 'Enter your mnemonic (12 or 24 words):',
      validate: (input: string) => {
        const words = input.trim().split(/\s+/);
        if (words.length !== 12 && words.length !== 24) {
          return 'Mnemonic must be 12 or 24 words';
        }
        if (!validateMnemonic(input.trim())) {
          return 'Invalid mnemonic';
        }
        return true;
      }
    });
    mnemonic = inputSeed.trim();
  }
  
  const { count } = await inquirer.prompt<{ count: number }>({
    type: 'number',
    name: 'count',
    message: 'How many addresses to derive per chain?',
    default: Config.defaultCount
  });
  
  console.log(chalk.blue('\n⏳ Importing wallet...\n'));
  
  try {
    await storeMasterSeed(mnemonic);
    console.log(chalk.green('✓ Master seed stored in 1Password'));
    
    const wallets = await deriveAllAddresses(mnemonic, count, 0);
    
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
    
    console.log(chalk.green(`\n✓ Imported ${wallets.length} addresses\n`));
    
  } catch (error: any) {
    console.error(chalk.red('❌ Error:'), error.message);
    process.exit(1);
  }
}

export async function importKeyCommand(privateKey?: string, label?: string): Promise<void> {
  console.log(chalk.blue.bold('\n🔑 Import Single Private Key\n'));
  
  // Check 1Password
  if (!is1PasswordAvailable() || !is1PasswordSignedIn()) {
    console.log(chalk.red('❌ 1Password CLI is not available or not signed in.'));
    process.exit(1);
  }
  
  const { chain } = await inquirer.prompt<{ chain: 'ethereum' | 'solana' }>({
    type: 'list',
    name: 'chain',
    message: 'Which chain is this key for?',
    choices: [
      { name: 'Ethereum / EVM', value: 'ethereum' },
      { name: 'Solana', value: 'solana' }
    ]
  });
  
  let key: string;
  if (privateKey) {
    key = privateKey;
  } else {
    const { inputKey } = await inquirer.prompt<{ inputKey: string }>({
      type: 'input',
      name: 'inputKey',
      message: 'Enter the private key:',
      validate: (input: string) => {
        if (chain === 'ethereum') {
          // Accept with or without 0x
          const cleanKey = input.startsWith('0x') ? input.slice(2) : input;
          if (!/^[0-9a-fA-F]{64}$/.test(cleanKey) && !/^[0-9a-fA-F]{66}$/.test(input)) {
            return 'Invalid Ethereum private key (expected 64 hex characters)';
          }
        } else {
          // Solana: accept hex or array format
          if (!input.startsWith('[') && !/^[0-9a-fA-F]+$/.test(input)) {
            return 'Invalid Solana private key';
          }
        }
        return true;
      }
    });
    key = inputKey;
  }
  
  let { inputLabel } = await inquirer.prompt<{ inputLabel?: string }>({
    type: 'input',
    name: 'inputLabel',
    message: 'Enter a label for this wallet (optional):',
    default: label || ''
  });
  
  try {
    let address: string;
    let cleanKey: string;
    
    if (chain === 'ethereum') {
      const result = importEthereumPrivateKey(key);
      address = result.address;
      cleanKey = result.privateKey;
    } else {
      const result = importSolanaPrivateKey(key);
      address = result.address;
      cleanKey = result.privateKey;
    }
    
    await storePrivateKey(chain, address, cleanKey, undefined, inputLabel);
    
    await addWallet(
      chain,
      address,
      null,
      null,
      inputLabel || null,
      'imported'
    );
    
    console.log(chalk.green(`\n✓ Key imported successfully!`));
    console.log(chalk.white(`  Chain: ${chain}`));
    console.log(chalk.white(`  Address: ${address}`));
    if (inputLabel) {
      console.log(chalk.white(`  Label: ${inputLabel}`));
    }
    console.log();
    
  } catch (error: any) {
    console.error(chalk.red('❌ Error importing key:'), error.message);
    process.exit(1);
  }
}
