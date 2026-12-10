import { describe, expect, test } from 'vitest'
import { mainnet } from '@starknet-start/chains'
import { NetworkId, getNetworkConfig } from 'src/games/pistols/config/networks'

const OUR_RPC = 'https://rpc.example.com/'
const OUR_TORII = 'https://torii.example.com'

describe('getNetworkConfig', () => {
  test('mainnet defaults are public, illustrative URLs', () => {
    const config = getNetworkConfig(NetworkId.MAINNET)
    expect(config.rpcUrl).toBe('https://api.cartridge.gg/x/starknet/mainnet/rpc/v0_10')
    expect(config.toriiUrl).toBe('https://api.cartridge.gg/x/pistols-mainnet-2/torii')
    expect(config.sqlUrl).toBe('https://api.cartridge.gg/x/pistols-mainnet-2/torii/sql')
    expect(config.graphqlUrl).toBe('https://api.cartridge.gg/x/pistols-mainnet-2/torii/graphql')
  })

  test('env RPC_URL and TORII_URL win, and sql/graphql follow TORII_URL', () => {
    const config = getNetworkConfig(NetworkId.MAINNET, { RPC_URL: OUR_RPC, TORII_URL: OUR_TORII })
    expect(config.rpcUrl).toBe(OUR_RPC)
    expect(config.chain.rpcUrls.default.http).toEqual([OUR_RPC])
    expect(config.toriiUrl).toBe(OUR_TORII)
    expect(config.sqlUrl).toBe(`${OUR_TORII}/sql`)
    expect(config.graphqlUrl).toBe(`${OUR_TORII}/graphql`)
  })

  test('a trailing slash on TORII_URL is ignored', () => {
    const config = getNetworkConfig(NetworkId.MAINNET, { TORII_URL: `${OUR_TORII}/` })
    expect(config.sqlUrl).toBe(`${OUR_TORII}/sql`)
  })

  test('explicit TORII_SQL_URL / TORII_GRAPHQL_URL override the derived ones', () => {
    const config = getNetworkConfig(NetworkId.MAINNET, {
      TORII_URL: OUR_TORII,
      TORII_SQL_URL: 'https://sql.example/sql',
      TORII_GRAPHQL_URL: 'https://gql.example/graphql',
    })
    expect(config.sqlUrl).toBe('https://sql.example/sql')
    expect(config.graphqlUrl).toBe('https://gql.example/graphql')
  })

  test('sepolia and katana derive sql/graphql from their Torii', () => {
    expect(getNetworkConfig(NetworkId.SEPOLIA).sqlUrl).toBe('https://api.cartridge.gg/x/pistols-sepolia/torii/sql')
    expect(getNetworkConfig(NetworkId.KATANA_LOCAL).sqlUrl).toBe('http://127.0.0.1:8080/sql')
    expect(getNetworkConfig(NetworkId.KATANA_LOCAL).graphqlUrl).toBe('http://127.0.0.1:8080/graphql')
  })

  test('never mutates the shared chain objects', () => {
    const before = [...mainnet.rpcUrls.default.http]
    getNetworkConfig(NetworkId.MAINNET, { RPC_URL: OUR_RPC })
    expect(mainnet.rpcUrls.default.http).toEqual(before)
    expect(getNetworkConfig(NetworkId.MAINNET).chain.rpcUrls.default.http).toEqual(['https://api.cartridge.gg/x/starknet/mainnet/rpc/v0_10'])
  })

  test('unknown network', () => {
    expect(getNetworkConfig('NOPE' as NetworkId)).toBeUndefined()
  })
})
