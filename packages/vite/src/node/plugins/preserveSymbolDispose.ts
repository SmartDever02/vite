import type { ResolvedConfig } from '../config'
import type { Plugin } from '../plugin'
import { isCSSRequest } from '../utils'
import { isHTMLRequest } from './html'

/**
 * Plugin to preserve Symbol.dispose properties in using declarations.
 * This prevents tree-shaking from removing [Symbol.dispose] properties
 * from object literals when propertyReadSideEffects is false.
 *
 * The issue: When treeshake.propertyReadSideEffects is false, rolldown
 * removes properties from object literals that it thinks aren't used.
 * However, [Symbol.dispose] is a special well-known symbol that is used
 * by the runtime to call dispose methods, so it must be preserved.
 */
export function preserveSymbolDisposePlugin(config: ResolvedConfig): Plugin {
  // Only needed for production builds where tree-shaking is active
  if (config.command !== 'build') {
    return {
      name: 'vite:preserve-symbol-dispose',
    }
  }

  return {
    name: 'vite:preserve-symbol-dispose',
    transform: {
      async handler(code, id) {
        // Skip non-JS files
        if (
          isHTMLRequest(id) ||
          isCSSRequest(id) ||
          !/\.(?:js|ts|jsx|tsx|mjs|cjs)$/.test(id)
        ) {
          return
        }

        // Check if the code contains Symbol.dispose
        // Pattern: [Symbol.dispose] in object literals or using declarations
        // This includes:
        // - using _ = { [Symbol.dispose]: ... }
        // - { [Symbol.dispose]: ... }
        // - Any computed property access with Symbol.dispose
        const symbolDisposePattern = /\[Symbol\.dispose\]/

        if (!symbolDisposePattern.test(code)) {
          return
        }

        // Mark this module as having side effects to prevent tree-shaking
        // from removing the Symbol.dispose property. This ensures that
        // properties using well-known symbols are preserved.
        return {
          code,
          moduleSideEffects: 'no-treeshake',
        }
      },
    },
  }
}
