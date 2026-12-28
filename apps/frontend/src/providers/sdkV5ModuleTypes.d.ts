// The pinned official SDK ships .mjs files with companion .d.ts (not .d.mts).
// Re-export its actual declared signatures without resorting to any or skip gates.
declare module '@multiversx/sdk-dapp/out/methods/initApp/initApp.mjs' { export {initApp} from '@multiversx/sdk-dapp/out/methods/initApp/initApp' }
declare module '@multiversx/sdk-dapp/out/types/enums.types.mjs' { export {EnvironmentsEnum} from '@multiversx/sdk-dapp/out/types/enums.types' }
declare module '@multiversx/sdk-dapp/out/store/storage/inMemoryStorage.mjs' { export {InMemoryStorage} from '@multiversx/sdk-dapp/out/store/storage/inMemoryStorage' }
declare module '@multiversx/sdk-dapp/out/providers/ProviderFactory.mjs' { export {ProviderFactory} from '@multiversx/sdk-dapp/out/providers/ProviderFactory' }
declare module '@multiversx/sdk-dapp/out/managers/TransactionManager/TransactionManager.mjs' { export {TransactionManager} from '@multiversx/sdk-dapp/out/managers/TransactionManager/TransactionManager' }
