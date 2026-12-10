import { useCallback } from 'react'
import { useAddChain, useSwitchChain, type UseAddChainArgs, type UseSwitchChainArgs } from '@starknet-start/react'

// wallet_switchStarknetChain / wallet_addStarknetChain, sent to the connected wallet
// (was: window.starknet.request, the legacy injected object)

export type SwitchStarknetChainParameters = UseSwitchChainArgs
export type AddStarknetChainParameters = UseAddChainArgs

export const useSwitchStarknetChain = (params: SwitchStarknetChainParameters) => {
  const { switchChainAsync } = useSwitchChain({ params })
  const switch_starknet_chain = useCallback(async (): Promise<boolean> => {
    console.log(`useSwitchStarknetChain()...`, params)
    try {
      return Boolean(await switchChainAsync(params))
    } catch (error) {
      console.warn(`useSwitchStarknetChain() error:`, error)
      return false
    }
  }, [params, switchChainAsync])
  return {
    switch_starknet_chain,
  }
}

export const useAddStarknetChain = (params: AddStarknetChainParameters) => {
  const { addChainAsync } = useAddChain({ params })
  const add_starknet_chain = useCallback(async (): Promise<boolean> => {
    console.log(`useAddStarknetChain()...`, params)
    try {
      return Boolean(await addChainAsync(params))
    } catch (error) {
      console.warn(`useAddStarknetChain() error:`, error)
      return false
    }
  }, [params, addChainAsync])
  return {
    add_starknet_chain,
  }
}
