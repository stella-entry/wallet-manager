export type Chain = 'solana' | 'ethereum';

export interface WalletEntry {
  id: number;
  chain: Chain;
  address: string;
  derivationPath?: string;
  index?: number;
  label?: string;
  type: 'hd' | 'imported';
  createdAt: string;
}

export interface Config {
  defaultCount: number;
  chains: Chain[];
  onePassword: {
    vault: string;
    itemPrefix: string;
  };
  rpcUrls: {
    solana: string;
    ethereum: string;
  };
}

export interface DerivedWallet {
  chain: Chain;
  address: string;
  derivationPath: string;
  index: number;
  privateKey?: string;
}
