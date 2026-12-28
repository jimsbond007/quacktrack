import iconManifest from './icon3dManifest.json'

export type Icon3DName = keyof typeof iconManifest
export const icon3dNames = Object.keys(iconManifest) as [Icon3DName, ...Icon3DName[]]
