#!/usr/bin/env node

/**
 * Simple verification script to check that Symbol.dispose is preserved in the build.
 * This can be run after building to verify the fix works.
 */

import { readFileSync } from 'node:fs'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const distDir = join(process.cwd(), 'dist')
const assetsDir = join(distDir, 'assets')

function findBuiltFile() {
  try {
    const files = readdirSync(assetsDir)
    // The code might be bundled into the main index file
    const file = files.find((f) => f.endsWith('.js') && !f.endsWith('.map'))
    if (file) {
      return join(assetsDir, file)
    }
  } catch (err) {
    console.error('Error reading dist directory:', err.message)
  }
  return null
}

function verifyFix() {
  const file = findBuiltFile()
  if (!file) {
    console.error('❌ Could not find built JS file in dist/assets')
    process.exit(1)
  }

  const content = readFileSync(file, 'utf-8')

  // Check that Symbol.dispose is present
  if (!content.includes('Symbol.dispose')) {
    console.error('❌ Symbol.dispose not found in built file')
    console.error('This indicates the fix is not working.')
    process.exit(1)
  }

  // Check that "disposed" message is present
  if (!content.includes('disposed')) {
    console.error('❌ "disposed" message not found in built file')
    console.error('This indicates the dispose callback was removed.')
    process.exit(1)
  }

  // Check that it's not an empty object pattern
  // The bug was that it compiled to something like u(e, {})
  if (content.match(/\([^,]+,\s*\{\s*\}\)/)) {
    console.warn(
      '⚠️  Found empty object pattern - this might indicate the bug still exists',
    )
  }

  // Additional check: verify the object is not empty
  // The bug was that it compiled to something like u(e, {})
  // We should see the actual Symbol.dispose property
  const hasEmptyObjectBug =
    content.match(/\([^,]+,\s*\{\s*\}\)/) &&
    !content.includes('[Symbol.dispose]')

  if (hasEmptyObjectBug) {
    console.error('❌ Found empty object pattern without Symbol.dispose')
    console.error('This indicates the bug still exists.')
    process.exit(1)
  }

  console.log('✅ Fix verified: Symbol.dispose is preserved in the build')
  console.log(`   File: ${file}`)
  console.log(`   ✓ Symbol.dispose found`)
  console.log(`   ✓ "disposed" message found`)
}

verifyFix()
