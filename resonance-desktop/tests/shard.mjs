// The browser suites in parts that run side by side: SHARD=2/4 registers every fourth test, from the
// second. Tests are independent, so any split is safe. Unset, the whole suite runs.
import {test as nodeTest} from 'node:test'
const [part,parts]=(process.env.SHARD??'1/1').split('/').map(Number)
if(!(part>=1&&part<=parts))throw new Error('SHARD must be part/parts, such as 2/4')
let n=0
export const test=(...args)=>{if(n++%parts===part-1)nodeTest(...args)}
