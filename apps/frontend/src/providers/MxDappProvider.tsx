import {renderChild as xaRender} from '../i18n/phraseRuntime'
import { useEffect, type ReactNode } from 'react'
import { bootstrapSendTx } from './bootstrapSendTx'
/** SDK v5 initializes only from an explicit wallet connection, not a guest visit. */
export function MxDappProvider({ children }: {children:ReactNode}) {
  useEffect(() => { bootstrapSendTx() }, [])
  return <>{xaRender(children)}</>
}
export default MxDappProvider
