import React, { ReactNode, useEffect, useMemo, useRef } from 'react'
import { useConnect } from '@starknet-start/react'
import { useAccount, useDisconnect, useDojoSetup, getWalletId } from '@underware/pistols-sdk/dojo'
import { NetworkId, getNetworkConfig } from '@underware/pistols-sdk/pistols/config'
import { makeDojoAppConfig, makePistolsControllerConnector } from '@underware/pistols-sdk/pistols/dojo'
import { useEffectOnce } from '@underware/pistols-sdk/utils/hooks'
import { Dojo } from '@underware/pistols-sdk/dojo'
import App, { AppProps } from '/src/components/App'
import * as ENV from '/src/utils/env'

if (!getNetworkConfig(ENV.DEFAULT_NETWORK_ID, ENV)) {
  throw new Error(`Network config not found for DEFAULT_NETWORK_ID: [${ENV.DEFAULT_NETWORK_ID}]`)
}

const controllerConnector = makePistolsControllerConnector(ENV.DEFAULT_NETWORK_ID, ENV)

export type AppDojoProps = AppProps & {
  networkId?: NetworkId
  autoConnect?: boolean
}

export default function AppDojo({
  title,
  subtitle,
  backgroundImage,
  networkId,
  autoConnect,
  children,
}: AppDojoProps) {
  const { dojoAppConfig, isDefaultNetwork } = useMemo(() => {
    const _networkId = networkId || ENV.DEFAULT_NETWORK_ID;
    const isDefaultNetwork = (_networkId == ENV.DEFAULT_NETWORK_ID);
    const dojoAppConfig = makeDojoAppConfig(_networkId, isDefaultNetwork ? controllerConnector : undefined)
    return { dojoAppConfig, isDefaultNetwork }
  }, [networkId])
  const env = useMemo(() => (isDefaultNetwork ? ENV : {}), [isDefaultNetwork, ENV])
  return (
    <App title={title} subtitle={subtitle} backgroundImage={backgroundImage}>
      <Dojo dojoAppConfig={dojoAppConfig} env={env}>
        {autoConnect ? <AutoConnect /> : <AutoDisconnect />}
        {children}
      </Dojo>
    </App>
  )
}

function AutoConnect() {
  const { connect, connectors } = useConnect()
  const { isConnected } = useAccount()
  const { selectedNetworkConfig } = useDojoSetup()
  // wallets are discovered after mount: connect once the first supported one shows up
  const requested = useRef(false)
  useEffect(() => {
    if (requested.current || isConnected) return
    const connector = connectors.find(c => selectedNetworkConfig.connectorIds.includes(getWalletId(c)))
    if (connector) {
      requested.current = true
      connect({ connector })
    }
  }, [connectors, isConnected, selectedNetworkConfig])
  return <></>
}

function AutoDisconnect() {
  const { isConnected, connector } = useAccount()
  const { selectedNetworkConfig } = useDojoSetup()
  const { disconnect } = useDisconnect()
  useEffect(() => {
    // disconnect if not connected to a wallet supported on this network
    if (isConnected && connector && !selectedNetworkConfig.connectorIds.includes(getWalletId(connector))) {
      disconnect()
    }
  }, [isConnected, connector, selectedNetworkConfig])
  return <></>
}
