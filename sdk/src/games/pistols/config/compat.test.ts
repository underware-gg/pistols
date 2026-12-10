//
// Compatibility pins.
// Game clients sign these typed messages, the assets server derives salts from their hashes,
// and duels are committed on-chain with these move hashes. If any value here changes,
// committed moves can no longer be revealed and social links fail to verify.
//
// Values recorded on starknet 8.5.4 + pistols-sdk 1.3.12, and must hold on every upgrade.
// The same values are pinned in assets-server (tests/compat).
// Never update them casually: a diff means client/server/on-chain incompatibility.
//
import { describe, expect, test } from 'vitest'
import { ChainId, NetworkId } from 'src/games/pistols/config/networks'
import { makeStarknetDomain } from 'src/games/pistols/config/typed_data'
import { getBotPlayerAddress } from 'src/games/pistols/config/config'
import { createTypedMessage, getMessageHash } from 'src/starknet/starknet_sign'
import { poseidon } from 'src/starknet/starknet'
import { make_moves_hash, restore_moves_from_hash } from 'src/games/pistols/cairo/moves_hash'

const ADDRESS_A = '0x2d06499b3c2bbd7b40a2431bd90ca640ac3fdad6d919bf4d4f5417fedd0c458'
const ADDRESS_B = '0x76a3565794db7894484718be7f51ad5b2e76605e22722887c1260e2451ad945'
// a test key, the same one assets-server tests use (never a real key)
const SALT_PRIVATE_KEY = '0x123456789abcdef'

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
const DECK = [range(10), range(10), range(4), range(4)]

// assets-server generate_salt()
const serverSalt = (address: string, messageHash: string): bigint => poseidon([address, messageHash, SALT_PRIVATE_KEY])

const commitHash = (chainId: ChainId, address: string, duelId: bigint, duelistId: bigint): string => (
  getMessageHash(createTypedMessage({ starknetDomain: makeStarknetDomain({ chainId }), messages: { duelId, duelistId } }), address)
)
const linkHash = (chainId: ChainId, address: string): string => (
  getMessageHash(createTypedMessage({ starknetDomain: makeStarknetDomain({ chainId }), messages: { purpose: 'Link to Discord' } }), address)
)

describe('compatibility pins (clients, assets server, on-chain)', () => {
  test('starknet domains', () => {
    expect(makeStarknetDomain({ chainId: ChainId.SN_MAIN })).toEqual({ name: 'Underware_gg', version: '1.0.0', chainId: 'SN_MAIN', revision: '1' })
    expect(makeStarknetDomain({ chainId: ChainId.SN_SEPOLIA })).toEqual({ name: 'Underware_gg', version: '1.0.0', chainId: 'SN_SEPOLIA', revision: '1' })
  })

  test('CommitMoveMessage hashes', () => {
    expect(BigInt(commitHash(ChainId.SN_MAIN, ADDRESS_A, 1313n, 11n))).toBe(0x2a93b993e02c3103266d6b28d9cee6a99656e093316028612c05d98840218cen)
    expect(BigInt(commitHash(ChainId.SN_MAIN, ADDRESS_B, 1313n, 22n))).toBe(0x6493251c44ec221fa16a84873750392e0f025c6657219ae146ac09beef1a87cn)
    expect(BigInt(commitHash(ChainId.SN_SEPOLIA, ADDRESS_B, 1313n, 22n))).toBe(0x25d96bf0ec745c214079a5c1ea44f4592ee706d79bc3e016a836b3f980664f5n)
    expect(BigInt(commitHash(ChainId.SN_MAIN, ADDRESS_B, 2n ** 127n, 2n ** 120n))).toBe(0x5d253b6525b890672e74250bc4c882af5c2264b43bfacc08c17725826647901n)
  })

  test('Discord link message hashes', () => {
    expect(BigInt(linkHash(ChainId.SN_MAIN, ADDRESS_B))).toBe(0x4150ed9e026673db659e814fc091cb483601a74afc71ecd4643e4295c9d7331n)
    expect(BigInt(linkHash(ChainId.SN_SEPOLIA, ADDRESS_B))).toBe(0x3110f5e6b460ced6fa54163b04e8c4b7c6d43773a642410ec4b524df3550ee7n)
  })

  test('poseidon and server salts', () => {
    expect(poseidon([1n, 2n, 3n])).toBe(1330163329880897963929329415144033128916878238201091319571200413658610585730n)
    expect(serverSalt(ADDRESS_B, commitHash(ChainId.SN_MAIN, ADDRESS_B, 1313n, 22n))).toBe(2300520033156172475051022594234956858182353289087806907749743198826826253354n)
    expect(serverSalt(ADDRESS_B, linkHash(ChainId.SN_MAIN, ADDRESS_B))).toBe(1068768412911191709758363644562941658433452443788482844709174042851907855552n)
  })

  test('moves hashes and restore', () => {
    const salt = serverSalt(ADDRESS_B, commitHash(ChainId.SN_MAIN, ADDRESS_B, 1313n, 22n))
    expect(make_moves_hash(salt, [5, 3, 2, 1])).toBe(271912442173078334360197800979348580654n)
    expect(make_moves_hash(salt, [10, 1, 4, 4])).toBe(220271785266533421213653667099895276691n)
    expect(make_moves_hash(salt, [1, 2])).toBe(15451745454736606232n)
    expect(make_moves_hash(0xb07n, [3, 3, 1, 2])).toBe(262488887684151110264684188751590455570n)
    expect(restore_moves_from_hash(salt, 271912442173078334360197800979348580654n, DECK)).toEqual([5, 3, 2, 1])
  })

  test('bot player addresses', () => {
    expect(getBotPlayerAddress(NetworkId.MAINNET)).toBe('0x05d9c9168e6bf86f250a813d38ad5a95c67cb3ca42ab93411a184c9c731fa69a')
    expect(getBotPlayerAddress(NetworkId.SEPOLIA)).toBe('0x05d9c9168e6bf86f250a813d38ad5a95c67cb3ca42ab93411a184c9c731fa69a')
  })
})
