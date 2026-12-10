import { useEffect, useMemo, useState } from 'react'
import { BigNumberish, RpcProvider, StarknetIdImpl, type StarkProfile } from 'starknet'
import { bigintToHex, isPositiveBigint } from 'src/utils/misc/types'

export const useAddressFromStarkName = (starkName: string, rpcUrl: string) => {
  const provider = useMemo(() => (rpcUrl ? new RpcProvider({ nodeUrl: rpcUrl }) : null), [rpcUrl])

  const [address, setAddress] = useState<string>()
  useEffect(() => {
    let _mounted = true
    const _fetch = async () => {
      try {
        // starknet.js built-in Starknet ID (was: starknetid.js)
        const result = await StarknetIdImpl.getAddressFromStarkName(provider, starkName);
        if (_mounted) {
          setAddress(isPositiveBigint(result) ? result : undefined)
        }
      } catch { }
    }
    setAddress(undefined)
    if (starkName && provider) {
      _fetch()
    }
    return () => { _mounted = false }
  }, [starkName, provider])

  return {
    address,
  }
}


export const useStarkName = (address: BigNumberish, rpcUrl: string) => {
  const provider = useMemo(() => (rpcUrl ? new RpcProvider({ nodeUrl: rpcUrl }) : null), [rpcUrl])

  const [starkName, setStarkName] = useState<string>()
  useEffect(() => {
    let _mounted = true
    const _fetch = async () => {
      try {
        // starknet.js built-in Starknet ID (was: starknetid.js)
        const result = await StarknetIdImpl.getStarkName(provider, bigintToHex(address ?? 0));
        if (_mounted) {
          setStarkName(result)
        }
      } catch { }
    }
    setStarkName(undefined)
    if (address && provider) {
      _fetch()
    }
    return () => { _mounted = false }
  }, [address, provider])

  return {
    starkName,
  }
}


export const useStarkProfile = (address: BigNumberish, rpcUrl: string): StarkProfile => {
  const provider = useMemo(() => (rpcUrl ? new RpcProvider({ nodeUrl: rpcUrl }) : null), [rpcUrl])

  const [starkProfile, setStarkProfile] = useState<StarkProfile>()
  useEffect(() => {
    let _mounted = true
    const _fetch = async () => {
      try {
        // starknet.js built-in Starknet ID (was: starknetid.js)
        const result = await StarknetIdImpl.getStarkProfile(provider, bigintToHex(address ?? 0));
        // console.log(`PROFILE:`, result)
        if (_mounted) {
          setStarkProfile(result)
        }
      } catch { }
    }
    setStarkProfile(undefined)
    if (address && provider) {
      _fetch()
    }
    return () => { _mounted = false }
  }, [address, provider])

  const { name, profilePicture, discord, twitter, github, proofOfPersonhood } = starkProfile ?? {}

  return {
    name,
    profilePicture,
    discord,
    twitter,
    github,
    proofOfPersonhood,
  }
}

