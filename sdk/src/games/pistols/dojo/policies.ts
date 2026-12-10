import type { SessionPolicies } from '@cartridge/controller'
import type { DojoAppConfig, ContractPolicyDescriptions, SignedMessagePolicyDescriptions } from 'src/dojo/contexts/Dojo'
import { makeControllerPolicies } from 'src/games/pistols/dojo/controller_connector'
import { makeStarknetDomain } from 'src/games/pistols/config/typed_data'
import { NetworkId } from 'src/games/pistols/config/networks'
import {
  NAMESPACE,
  getLordsAddress,
  getManifest,
  getVrfAddress,
} from 'src/games/pistols/config/config'
import {
  make_typed_data_CommitMoveMessage,
  make_typed_data_GeneralPurposeMessage,
  make_typed_data_PlayerOnline,
} from './signed_messages'
import type { ControllerConnector } from '@cartridge/connector'


//----------------------------------------
// policies
//
export const contractPolicyDescriptions_pistols: ContractPolicyDescriptions = {
  world: {
    name: 'Dojo world',
    description: 'Dojo world contract',
  },
  game: {
    name: 'Game',
    description: 'Game entry point',
    interfaces: ['IGame'],
  },
  game_loop: {
    name: 'Game loop',
    description: 'Game loop',
    // interfaces: ['IGameLoop'],
  },
  matchmaker: {
    name: 'Match Maker',
    description: 'Match Maker',
    interfaces: ['IMatchMakerPublic'],
  },
  community: {
    name: 'Community',
    description: 'Community interface',
    interfaces: ['ICommunity'],
  },
  tutorial: {
    name: 'Tutorial',
    description: 'Tutorial entry point',
    interfaces: ['ITutorial'],
  },
  bot_player: {
    name: 'Bot player',
    description: 'Bot player interface',
    // interfaces: ['IBotPlayer'],
  },
  bank: {
    name: 'Bank',
    description: 'Bank contract',
    interfaces: ['IBankPublic'],
  },
  admin: {
    name: 'Admin',
    description: 'Admin interface',
    // interfaces: ['IAdmin'],
  },
  //
  // ERC-721
  pack_token: {
    name: 'Pack token',
    description: 'Packs ERC721 contract',
    interfaces: ['IPackTokenPublic'],
  },
  duel_token: {
    name: 'Duel token',
    description: 'Duel ERC721 contract',
    interfaces: ['IDuelTokenPublic'],
  },
  duelist_token: {
    name: 'Duelist token',
    description: 'Duelist ERC721 contract',
    interfaces: ['IDuelistTokenPublic'],
  },
  ring_token: {
    name: 'Signet Ring token',
    description: 'Signet Ring ERC721 contract',
    interfaces: ['IRingTokenPublic'],
  },
  tournament_token: {
    name: 'Tournament token',
    description: 'Tournament ERC721 contract',
    interfaces: ['ITournamentTokenPublic'],
  },
  //
  // ERC-20
  fame_coin: {
    name: 'Fame coin',
    description: '$FAME ERC20 contract (Tokenbound to Duelists)',
  },
  fools_coin: {
    name: 'Fools coin',
    description: '$FOOLS ERC20 contract (Players rewards)',
    interfaces: ['IFoolsCoinPublic'],
  },
}
const contractPolicyDescriptions_mock: ContractPolicyDescriptions = {
  lords_mock: {
    name: 'Fake Lords',
    description: 'Fake Lords ERC20 contract',
    interfaces: [
      'ILordsMockPublic',
      // 'IERC20Allowance',
    ],
  },
}
const contractPolicyDescriptions_admin: ContractPolicyDescriptions = {
  admin: {
    name: 'Admin',
    description: 'Admin',
    interfaces: ['IAdmin'],
  },
}
const contractPolicyDescriptions_vrf = (networkId: NetworkId): ContractPolicyDescriptions => ({
  vrf: {
    name: 'VRF',
    description: 'Cartridge VRF Provider',
    contract_address: getVrfAddress(networkId),
    methods: [
      {
        entrypoint: 'request_random',
        description: 'Request a random number',
      },
    ]
  },
})
const contractPolicyDescriptions_lords = (networkId: NetworkId): ContractPolicyDescriptions => ({
  lords: {
    name: 'LORDS',
    description: 'Lords ERC20 contract',
    contract_address: getLordsAddress(networkId),
    methods: [
      {
        entrypoint: 'approve',
        description: 'Approve amount to spend',
      },
    ]
  },
})

export const makePistolsPolicies = (networkId: NetworkId, mock: boolean, admin: boolean): SessionPolicies => {
  const signedMessagePolicyDescriptions: SignedMessagePolicyDescriptions = [
    {
      description: 'Verify the identity of a player in a Duel',
      typedData: make_typed_data_CommitMoveMessage(makeStarknetDomain({ networkId }), {
        duelId: 0n,
        duelistId: 0n,
      }),
    },
    {
      description: 'General purpose authorization message',
      typedData: make_typed_data_GeneralPurposeMessage(makeStarknetDomain({ networkId }), {
        purpose: 'Purpose',
      }),
    },
    {
      description: 'Notify when a player is online',
      typedData: make_typed_data_PlayerOnline({
        networkId: networkId,
        identity: '0x0',
        timestamp: 0,
        available: false,
      }),
    },
  ]
  return makeControllerPolicies(
    NAMESPACE,
    getManifest({ networkId }),
    {
      ...contractPolicyDescriptions_pistols,
      ...(mock ? contractPolicyDescriptions_mock : {}),
      ...(admin ? contractPolicyDescriptions_admin : {}),
      ...contractPolicyDescriptions_vrf(networkId),
      // ...contractPolicyDescriptions_lords(networkId),
    },
    signedMessagePolicyDescriptions,
  );
};


export const makeDojoAppConfig = (networkId: NetworkId, controllerConnector: ControllerConnector | undefined): DojoAppConfig => {
  return {
    selectedNetworkId: networkId,
    namespace: NAMESPACE,
    starknetDomain: makeStarknetDomain({ networkId }),
    manifest: getManifest({ networkId }),
    mainContractName: Object.keys(contractPolicyDescriptions_pistols)[0],
    controllerConnector,
  }
}
