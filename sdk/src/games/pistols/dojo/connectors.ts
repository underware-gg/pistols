import type { WalletWithStarknetFeatures } from '@starknet-io/get-starknet-wallet-standard/features'

//
// Wallets are wallet-standard objects discovered by get-starknet (see StarknetProvider).
// Katana's predeployed account needs no wallet: it is always connected on Katana local.
//

// wallet-standard icons are data URLs
export const getConnectorIcon = (connector: WalletWithStarknetFeatures | undefined): string => {
  if (!connector) return null
  return connector.icon ?? null
}
