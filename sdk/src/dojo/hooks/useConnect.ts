import { useCallback, useEffect, useMemo, useState } from 'react'
import { useConnect, useNetwork } from '@starknet-start/react'
import type { WalletWithStarknetFeatures } from '@starknet-io/get-starknet-wallet-standard/features'
import { useAccount } from 'src/dojo/hooks/useAccount'
import { getWalletId } from 'src/dojo/contexts/StarknetProvider'
import { useSwitchStarknetChain, type SwitchStarknetChainParameters } from 'src/utils/hooks/useWalletRequest'
import { useDojoSetup } from 'src/dojo/contexts/DojoContext'
import { feltToString } from 'src/starknet/starknet'


export const useConnectToSelectedNetwork = (onConnect?: () => void) => {
  const { isConnected, isConnecting } = useAccount()
  const { connect, connectors } = useConnect()
  const { selectedNetworkConfig } = useDojoSetup()

  const [requestedConnect, setRequestedConnect] = useState(false)
  useEffect(() => {
    if (requestedConnect && isConnected) {
      onConnect?.()
    }
  }, [requestedConnect, isConnected])

  let _connect = useCallback(() => {
    if (isConnected) {
      onConnect?.()
    } else if (!isConnecting) {
      // get 1st supported wallet on this chain
      const connector = selectedNetworkConfig.connectorIds.reduce((acc, id) => {
        return acc ?? connectors.find((connector) => (getWalletId(connector) == id))
      }, undefined as WalletWithStarknetFeatures)
      if (connector) {
        console.log(`>> Connecting with [${getWalletId(connector)}]...`)
        setRequestedConnect(true)
        connect({ connector })
      } else {
        setRequestedConnect(false)
        console.warn(`NO CONNECTOR!`)
      }
    }
  }, [connectors, isConnected, isConnecting])

  return {
    connect: _connect,
    isConnected,
    isConnecting,
  }
}

export const useIsConnectedToSelectedNetwork = () => {
  const { isConnected, isConnecting } = useAccount()
  const { chain } = useNetwork()
  const { selectedNetworkConfig } = useDojoSetup()

  const isCorrectNetwork = useMemo(() => {
    if (!isConnected || !chain) return undefined
    const selectedChainId = selectedNetworkConfig.chainId
    const connectedChainId = feltToString(chain.id)
    const result = (connectedChainId == selectedChainId)
    if (isConnected && !result) {
      console.warn(`Connected to [${connectedChainId}], want [${selectedChainId}]`)
    }
    return result
  }, [isConnected, selectedNetworkConfig, chain])

  return {
    isConnected,
    isConnecting,
    isCorrectNetwork,
  }
}

//-----------------------------
// Chain switch callbacks
//
export const useChainSwitchCallbacks = () => {
  const { selectedNetworkConfig } = useDojoSetup()

  const switch_params = useMemo(() => {
    const params: SwitchStarknetChainParameters = {
      chainId: selectedNetworkConfig.chainId,
    }
    return params
  }, [selectedNetworkConfig])
  const { switch_starknet_chain } = useSwitchStarknetChain(switch_params)

  return {
    switch_starknet_chain,
  }
}


