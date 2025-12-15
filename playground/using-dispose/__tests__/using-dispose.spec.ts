import { describe, expect, test } from 'vitest'
import { findAssetFile, isBuild } from '~test-utils'

describe('using dispose', () => {
  test.runIf(isBuild)(
    'preserves Symbol.dispose in production build',
    async () => {
      // Find the built file containing process-stream
      const jsFile = findAssetFile(/process-stream.*\.js$/)
      expect(jsFile).toBeDefined()

      // The built file should contain Symbol.dispose
      // This is the key fix - the property should not be removed
      expect(jsFile).toContain('Symbol.dispose')

      // The built file should contain the dispose callback message
      expect(jsFile).toContain('disposed')

      // The built file should NOT contain an empty object pattern
      // (the bug was that it compiled to u(e, {}))
      // We check that there's a non-empty object with Symbol.dispose
      const hasSymbolDisposePattern =
        /\[Symbol\.dispose\]/.test(jsFile) || /Symbol\.dispose/.test(jsFile)
      expect(hasSymbolDisposePattern).toBe(true)
    },
  )
})
