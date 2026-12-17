import {createContext,useContext,type ReactNode} from 'react'

const QuoteFree = createContext(false)
export const useSpatialQuoteFree = () => useContext(QuoteFree)

/** Nested services cannot opt back in while the enclosing surface is spatial. */
export function SpatialQuoteBoundary({active,children}:{active:boolean,children:ReactNode}){
 const inherited=useSpatialQuoteFree()
 return <QuoteFree.Provider value={inherited||active}>{children}</QuoteFree.Provider>
}
