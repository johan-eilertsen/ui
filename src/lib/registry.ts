import manifest from '../../registry.json'
import { version, devDependencies } from '../../package.json'

export const registry = {
  homepage: manifest.homepage,
  version,
  cli: devDependencies.shadcn,
}
