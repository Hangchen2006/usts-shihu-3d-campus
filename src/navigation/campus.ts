import data from '../../data/derived/mobility.json' with {type:'json'}
import { type Mobility, validateNetwork } from './network.ts'

export const mobility=data as unknown as Mobility
validateNetwork(mobility.network,mobility.terrain)
