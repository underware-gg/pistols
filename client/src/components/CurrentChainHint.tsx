import React from 'react'
import { useAccount } from '@underware/pistols-sdk/dojo'
import { useDojoSetup, getWalletId } from '@underware/pistols-sdk/dojo'
import { useConfig } from '/src/stores/configStore'
import { PACKAGE_VERSION } from '/src/utils/constants'

export default function CurrentChainHint() {
  const { connector, isConnected } = useAccount()
  const { currentSeasonId } = useConfig()
  const { selectedNetworkConfig } = useDojoSetup()
  return (
    <>
      <div className='Code Disabled AbsoluteBottom Padded AlignLeft'>
        v{PACKAGE_VERSION}/S{currentSeasonId}
        <br />
        {selectedNetworkConfig.networkId}
        {'/'}
        {/* {selectedNetworkConfig.slotName} */}
        {_urlHost(selectedNetworkConfig.toriiUrl)}
        {'/'}
        {getWalletId(connector) ?? (isConnected ? 'predeployed' : 'disconnected')}
      </div>
    </>
  )
}

const _urlHost = (url: string): string => {
  try { return new URL(url).host } catch { return url }
}
