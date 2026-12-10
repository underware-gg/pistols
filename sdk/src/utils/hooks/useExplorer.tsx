import { useMemo } from 'react'
import { BigNumberish } from 'starknet'
import { useNetwork } from '@starknet-start/react'
import { CartridgeExplorer, ViewblockExplorer, VoyagerExplorer } from '@starknet-start/explorers'
import { bigintToAddress } from '../misc/types'

export type ExplorerType = 'cartridge' | 'starkscan' | 'viewblock' | 'voyager'

export function useExplorerContractUrl(address: BigNumberish, explorerType: ExplorerType) {
  const { chain } = useNetwork()
  const url = useMemo(() => {
    const addr = bigintToAddress(address)
    switch (explorerType) {
      case 'cartridge':
        return new CartridgeExplorer(chain).contract(addr)
      case 'starkscan':
        // Starkscan shut down (no explorer in @starknet-start): use Voyager
        return new VoyagerExplorer(chain).contract(addr)
      case 'viewblock':
        return new ViewblockExplorer(chain).contract(addr)
      case 'voyager':
        return new VoyagerExplorer(chain).contract(addr)
    }
    return null
  }, [address, explorerType, chain])
  return url
}
