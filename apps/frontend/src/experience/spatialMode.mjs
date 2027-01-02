/** A catalogue deep-link is not a request to enter a 3D world. */
export function isExplicitMarketplace3d(moduleId, params) {
  return moduleId === 'market'
    && params.get('world') !== 'page'
    && params.get('view') !== 'page'
    && (params.get('world') === '3d' || params.get('view') === 'immersive');
}

/** Explicit classic wins; only the marketplace changes its default. */
export function isClassicSpatialRoute(moduleId, params) {
  return params.get('world') === 'page' || params.get('view') === 'page'
    || (moduleId === 'market' && !isExplicitMarketplace3d(moduleId, params));
}
