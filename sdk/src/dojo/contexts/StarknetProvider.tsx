import React, { ReactNode, createContext, useContext, useEffect, useMemo, useState } from 'react'
import { Account, AccountInterface, RpcProvider, Signer, WalletAccountV5 } from 'starknet'
import { Chain } from '@starknet-start/chains'
import { jsonRpcProvider } from '@starknet-start/providers'
import { StarknetConfig, useAccount as useStarknetStartAccount, useConnect, useProvider } from '@starknet-start/react'
import { createStore } from '@starknet-io/get-starknet-core'
import {
  StandardConnect,
  StarknetWalletApi,
  type WalletWithStarknetFeatures,
} from '@starknet-io/get-starknet-wallet-standard/features'
import { useQuery } from '@tanstack/react-query'
import { NetworkId, DojoNetworkConfig, getNetworkConfig, DojoNetworkEnv, PredeployedAccount, supportedConnetorIds } from 'src/games/pistols/config/networks'
import { DojoAppConfig } from 'src/dojo/contexts/Dojo'

//
// Wallet connection, on @starknet-start.
//
// - Wallets are wallet-standard objects discovered by get-starknet. There are no connectors:
//   constructing the Cartridge ControllerConnector (dojoAppConfig.controllerConnector)
//   registers the Controller as a wallet, discovered like any other.
// - @starknet-start's useAccount() exposes no AccountInterface, so this provider builds one
//   per connection (WalletAccountV5 over the connected wallet) and shares it through
//   ConnectedAccountContext. Read it with useAccount() from 'src/dojo/hooks/useAccount'.
// - @starknet-start does not reconnect on its own: AutoReconnect does, silently, to the
//   wallet the player left connected with.
// - Katana local has no wallet: its predeployed account is always connected.
//


interface StarknetContextType {
  selectedNetworkId: NetworkId
  selectedNetworkConfig: DojoNetworkConfig
  chains: Chain[]
}

export const StarknetContext = createContext<StarknetContextType>(null)


//-----------------------------------
// wallet discovery
//
// Injected wallets (window.starknet_*, including window.starknet_controller) are found by a
// scan when the store is created, so a wallet that appears later is never listed.
// Owning the store lets us scan again after mount, on window load and on a few timers.
//
const walletStore = createStore()

export const refreshInjectedWallets = (): void => {
  try {
    walletStore._refreshInjectedWallets()
  } catch { }
}

export const getWalletId = (wallet: WalletWithStarknetFeatures | undefined): string | undefined => (
  wallet?.features?.[StarknetWalletApi]?.id
)


//-----------------------------------
// connected account
//
type ConnectedAccountContextType = {
  // the connected wallet's account, or the predeployed account on Katana
  account: AccountInterface | undefined
  // set when the predeployed account is connected (Katana local)
  predeployedAccount: AccountInterface | undefined
}
export const ConnectedAccountContext = createContext<ConnectedAccountContextType>({
  account: undefined,
  predeployedAccount: undefined,
})


export const StarknetProvider = ({
  dojoAppConfig,
  children,
  env,
}: {
  dojoAppConfig: DojoAppConfig
  children: ReactNode
  env?: DojoNetworkEnv
}) => {
  const currentValue = useContext(StarknetContext)
  if (currentValue) throw new Error('StarknetProvider can only be used once')

  // Current chain
  const selectedNetworkId = useMemo(() => (dojoAppConfig.selectedNetworkId), [dojoAppConfig])
  const selectedNetworkConfig = useMemo(() => getNetworkConfig(selectedNetworkId, env), [selectedNetworkId, env])
  useEffect(() => console.log(`Selected network:`, selectedNetworkId, selectedNetworkConfig), [selectedNetworkId])

  const chains: Chain[] = useMemo(() => [selectedNetworkConfig.chain], [selectedNetworkConfig])
  const provider = useMemo(() => jsonRpcProvider({
    rpc: (chain: Chain) => ({ nodeUrl: chain.rpcUrls.default.http[0] }),
  }), [])

  // re-scan for wallets: the Controller registers when its connector is constructed,
  // browser extensions may inject late
  useEffect(() => {
    refreshInjectedWallets()
    const timers = [250, 1000, 3000].map(ms => setTimeout(refreshInjectedWallets, ms))
    window.addEventListener('load', refreshInjectedWallets)
    return () => {
      for (const timer of timers) clearTimeout(timer)
      window.removeEventListener('load', refreshInjectedWallets)
    }
  }, [])

  return (
    <StarknetContext.Provider
      value={{
        selectedNetworkId,
        selectedNetworkConfig,
        chains,
      }}
    >
      <StarknetConfig
        chains={chains}
        provider={provider}
        defaultChainId={selectedNetworkConfig.chain.id}
        store={walletStore}
      >
        <ConnectedAccountProvider networkConfig={selectedNetworkConfig}>
          <AutoReconnect />
          {children}
        </ConnectedAccountProvider>
      </StarknetConfig>
    </StarknetContext.Provider>
  )
}


//
// Builds the AccountInterface once per connection
//
function ConnectedAccountProvider({
  networkConfig,
  children,
}: {
  networkConfig: DojoNetworkConfig
  children: ReactNode
}) {
  const { connector, address, isConnected } = useStarknetStartAccount()
  const { provider } = useProvider()

  // Katana local: always connected to the active predeployed account
  const predeployedAccount = useMemo<AccountInterface | undefined>(() => {
    if (!networkConfig.connectorIds.includes(supportedConnetorIds.PREDEPLOYED)) return undefined
    const predeployed: PredeployedAccount = networkConfig.predeployedAccounts.find((e) => e.active === true)
    if (!predeployed) return undefined
    return new Account({
      provider: new RpcProvider({ nodeUrl: networkConfig.rpcUrl }),
      address: predeployed.address,
      signer: new Signer(predeployed.privateKey),
    })
  }, [networkConfig])

  const [walletAccount, setWalletAccount] = useState<WalletAccountV5 | undefined>(undefined)
  useEffect(() => {
    if (!isConnected || !connector || !address || !provider) {
      setWalletAccount(undefined)
      return
    }
    const account = new WalletAccountV5({ provider, walletProvider: connector, address })
    setWalletAccount(account)
    return () => {
      account.unsubscribeChange()
    }
  }, [isConnected, connector, address, provider])

  const value = useMemo<ConnectedAccountContextType>(() => ({
    account: predeployedAccount ?? walletAccount,
    predeployedAccount,
  }), [predeployedAccount, walletAccount])

  return (
    <ConnectedAccountContext.Provider value={value}>
      {children}
    </ConnectedAccountContext.Provider>
  )
}


//-----------------------------------
// reconnect
//
// Which wallet did this player leave connected with? Its wallet-standard id, set on connect
// and cleared on disconnect (get-starknet's own last-wallet key is never cleared).
// `lastUsedConnector` is the key @starknet-react used (it held 'controller', which is also
// the Controller's wallet id), read once so returning players stay connected after the upgrade.
//
const LAST_WALLET_KEY = 'pistols.lastWallet'
const LEGACY_LAST_WALLET_KEY = 'lastUsedConnector'

export const readLastWallet = (): string | null => {
  try {
    return localStorage.getItem(LAST_WALLET_KEY) ?? localStorage.getItem(LEGACY_LAST_WALLET_KEY)
  } catch {
    return null
  }
}
export const writeLastWallet = (walletId: string | null) => {
  try {
    localStorage.removeItem(LEGACY_LAST_WALLET_KEY)
    if (walletId) localStorage.setItem(LAST_WALLET_KEY, walletId)
    else localStorage.removeItem(LAST_WALLET_KEY)
  } catch { }
}

//
// Silent probe of the last wallet: `standard:connect` with `silent: true` returns the accounts
// it already authorized and never opens a prompt.
// true: about to reconnect / false: nothing to reconnect / undefined: not known yet
//
export const useReconnectProbe = () => {
  const { connectors } = useConnect()
  const lastWallet = (typeof window === 'undefined' ? null : readLastWallet())
  const wallet = lastWallet ? connectors.find(w => getWalletId(w) === lastWallet) : undefined
  const query = useQuery({
    queryKey: ['pistols_wallet_reconnecting', lastWallet, Boolean(wallet)],
    queryFn: async () => {
      if (!lastWallet || !wallet) return false
      const { accounts } = await wallet.features[StandardConnect].connect({ silent: true })
      return accounts.length > 0
    },
    enabled: !lastWallet || Boolean(wallet),
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  })
  return { ...query, wallet }
}

function AutoReconnect(): null {
  const { connector, isConnected } = useStarknetStartAccount()
  const { connectAsync } = useConnect()
  const { data: canReconnect, wallet } = useReconnectProbe()

  // remember the connected wallet
  useEffect(() => {
    if (isConnected && connector) writeLastWallet(getWalletId(connector))
  }, [isConnected, connector])

  // reconnect once the probe says the wallet still holds its session
  useEffect(() => {
    if (!canReconnect || !wallet || isConnected) return
    connectAsync({ connector: wallet }).catch(error =>
      console.warn(`AutoReconnect: [${wallet.name}] not reconnected`, error),
    )
  }, [canReconnect, wallet])

  return null
}


export const useStarknetContext = (): StarknetContextType => {
  const context = useContext(StarknetContext)
  if (!context) {
    throw new Error('The `useStarknetContext` hook must be used within a `StarknetProvider`')
  }
  return context
}
