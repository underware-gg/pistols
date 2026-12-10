import { useCallback, useContext, useMemo } from 'react'
import { AccountInterface } from 'starknet'
import {
  useAccount as useStarknetStartAccount,
  useDisconnect as useStarknetStartDisconnect,
  useNetwork,
  type UseAccountResult,
} from '@starknet-start/react'
import { useQueryClient } from '@tanstack/react-query'
import { ConnectedAccountContext, writeLastWallet } from 'src/dojo/contexts/StarknetProvider'

//
// Connected account, with its AccountInterface.
//
// @starknet-start's useAccount() returns the address and connection status only.
// Pistols executes everything through Dojo, which needs an AccountInterface, so this hook
// adds `account`, built once per connection by StarknetProvider (ConnectedAccountContext).
// Same shape as @starknet-react's useAccount(): import this one instead.
//
export type UseConnectedAccountResult = UseAccountResult & {
  account: AccountInterface | undefined
}

export const useAccount = (): UseConnectedAccountResult => {
  const state = useStarknetStartAccount()
  const { account, predeployedAccount } = useContext(ConnectedAccountContext)
  const { chain } = useNetwork()

  return useMemo<UseConnectedAccountResult>(() => {
    // Katana local: the predeployed account is always connected
    if (predeployedAccount) {
      return {
        status: 'connected',
        address: predeployedAccount.address as UseAccountResult['address'],
        connector: undefined,
        chainId: chain?.id,
        isConnected: true,
        isConnecting: false,
        isReconnecting: false,
        isDisconnected: false,
        account: predeployedAccount,
      }
    }
    return {
      ...state,
      // only expose the account built for the current connection
      account: (state.isConnected && account?.address && state.address && BigInt(account.address) === BigInt(state.address)) ? account : undefined,
    }
  }, [state, account, predeployedAccount, chain])
}

//
// Disconnect, and forget the last wallet so it is not reconnected on the next visit
//
export const useDisconnect = () => {
  const result = useStarknetStartDisconnect()
  const queryClient = useQueryClient()
  const { disconnect: _disconnect, disconnectAsync: _disconnectAsync } = result
  const _forget = useCallback(() => {
    writeLastWallet(null)
    // the reconnect probe's cached `true` would otherwise reconnect on the next wallet scan
    queryClient.setQueriesData({ queryKey: ['pistols_wallet_reconnecting'] }, false)
  }, [queryClient])
  const disconnect = useCallback((...args: Parameters<typeof _disconnect>) => {
    _forget()
    return _disconnect(...args)
  }, [_disconnect, _forget])
  const disconnectAsync = useCallback((...args: Parameters<typeof _disconnectAsync>) => {
    _forget()
    return _disconnectAsync(...args)
  }, [_disconnectAsync, _forget])
  return {
    ...result,
    disconnect,
    disconnectAsync,
  }
}
