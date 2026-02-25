#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { initCommand } from './commands/init';
import { deriveCommand } from './commands/derive';
import { importCommand, importKeyCommand } from './commands/import';
import { listCommand } from './commands/list';
import { balanceCommand } from './commands/balance';
import { exportCommand } from './commands/export';
import { Chain } from './types';

const program = new Command();

program
  .name('wallet-manager')
  .description('Multi-chain HD wallet manager with 1Password integration')
  .version('1.0.0');

// Init command
program
  .command('init')
  .description('Initialize a new HD wallet (generate or import mnemonic)')
  .action(async () => {
    await initCommand();
  });

// Derive command
program
  .command('derive')
  .description('Derive additional addresses from existing seed')
  .option('-c, --count <number>', 'Number of addresses to derive per chain', '100')
  .action(async (options) => {
    const count = parseInt(options.count, 10);
    await deriveCommand(count);
  });

// Import HD wallet command
program
  .command('import [seed]')
  .description('Import an existing HD wallet from mnemonic')
  .action(async (seed?: string) => {
    await importCommand(seed);
  });

// Import single key command
program
  .command('import-key [privateKey]')
  .description('Import a single private key with label')
  .option('-l, --label <label>', 'Label for the imported wallet')
  .action(async (privateKey?: string, options?: { label?: string }) => {
    await importKeyCommand(privateKey, options?.label);
  });

// List command
program
  .command('list')
  .description('List all wallet addresses')
  .option('-c, --chain <chain>', 'Filter by chain (ethereum | solana)')
  .action(async (options: { chain?: Chain }) => {
    await listCommand(options.chain);
  });

// Balance command
program
  .command('balance')
  .description('Check balances for all wallets')
  .option('-c, --chain <chain>', 'Filter by chain (ethereum | solana)')
  .action(async (options: { chain?: Chain }) => {
    await balanceCommand(options.chain);
  });

// Export command
program
  .command('export')
  .description('Export wallet addresses to file')
  .option('-f, --format <format>', 'Export format (csv | json)', 'csv')
  .option('-c, --chain <chain>', 'Filter by chain (ethereum | solana)')
  .action(async (options: { format: 'csv' | 'json'; chain?: Chain }) => {
    await exportCommand(options.format, options.chain);
  });

program.parse();
