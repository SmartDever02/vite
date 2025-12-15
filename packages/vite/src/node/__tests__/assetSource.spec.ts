import { describe, expect, test } from 'vitest'
import { type DefaultTreeAdapterMap, parseFragment } from 'parse5'
import { getNodeAssetAttributes } from '../assetSource'

describe('getNodeAssetAttributes', () => {
  const getNode = (html: string) => {
    const ast = parseFragment(html, { sourceCodeLocationInfo: true })
    return ast.childNodes[0] as DefaultTreeAdapterMap['element']
  }

  test('handles img src', () => {
    const node = getNode('<img src="foo.jpg">')
    const attrs = getNodeAssetAttributes(node)
    expect(attrs).toHaveLength(1)
    expect(attrs[0]).toHaveProperty('type', 'src')
    expect(attrs[0]).toHaveProperty('key', 'src')
    expect(attrs[0]).toHaveProperty('value', 'foo.jpg')
    expect(attrs[0].attributes).toEqual({ src: 'foo.jpg' })
    expect(attrs[0].location).toHaveProperty('startOffset', 5)
    expect(attrs[0].location).toHaveProperty('endOffset', 18)
  })

  test('handles source srcset', () => {
    const node = getNode('<source srcset="foo.jpg 1x, bar.jpg 2x">')
    const attrs = getNodeAssetAttributes(node)
    expect(attrs).toHaveLength(1)
    expect(attrs[0]).toHaveProperty('type', 'srcset')
    expect(attrs[0]).toHaveProperty('key', 'srcset')
    expect(attrs[0]).toHaveProperty('value', 'foo.jpg 1x, bar.jpg 2x')
    expect(attrs[0].attributes).toEqual({ srcset: 'foo.jpg 1x, bar.jpg 2x' })
  })

  test('handles video src and poster', () => {
    const node = getNode('<video src="video.mp4" poster="poster.jpg">')
    const attrs = getNodeAssetAttributes(node)
    expect(attrs).toHaveLength(2)
    expect(attrs[0]).toHaveProperty('type', 'src')
    expect(attrs[0]).toHaveProperty('key', 'src')
    expect(attrs[0]).toHaveProperty('value', 'video.mp4')
    expect(attrs[0].attributes).toEqual({
      src: 'video.mp4',
      poster: 'poster.jpg',
    })
    expect(attrs[1]).toHaveProperty('type', 'src')
    expect(attrs[1]).toHaveProperty('key', 'poster')
    expect(attrs[1]).toHaveProperty('value', 'poster.jpg')
  })

  test('handles link with allowed rel', () => {
    const node = getNode('<link rel="stylesheet" href="style.css">')
    const attrs = getNodeAssetAttributes(node)
    expect(attrs).toHaveLength(1)
    expect(attrs[0]).toHaveProperty('type', 'src')
    expect(attrs[0]).toHaveProperty('key', 'href')
    expect(attrs[0]).toHaveProperty('value', 'style.css')
    expect(attrs[0].attributes).toEqual({
      rel: 'stylesheet',
      href: 'style.css',
    })
  })

  test('handles meta with allowed name', () => {
    const node = getNode('<meta name="twitter:image" content="image.jpg">')
    const attrs = getNodeAssetAttributes(node)
    expect(attrs).toHaveLength(1)
    expect(attrs[0]).toHaveProperty('type', 'src')
    expect(attrs[0]).toHaveProperty('key', 'content')
    expect(attrs[0]).toHaveProperty('value', 'image.jpg')
  })

  test('handles meta with allowed property', () => {
    const node = getNode('<meta property="og:image" content="image.jpg">')
    const attrs = getNodeAssetAttributes(node)
    expect(attrs).toHaveLength(1)
    expect(attrs[0]).toHaveProperty('type', 'src')
    expect(attrs[0]).toHaveProperty('key', 'content')
    expect(attrs[0]).toHaveProperty('value', 'image.jpg')
  })

  test('does not handle meta with unknown name', () => {
    const node = getNode('<meta name="unknown" content="image.jpg">')
    const attrs = getNodeAssetAttributes(node)
    expect(attrs).toHaveLength(0)
  })

  test('does not handle meta with unknown property', () => {
    const node = getNode('<meta property="unknown" content="image.jpg">')
    const attrs = getNodeAssetAttributes(node)
    expect(attrs).toHaveLength(0)
  })

  test('does not handle meta with no known properties', () => {
    const node = getNode('<meta foo="bar" content="image.jpg">')
    const attrs = getNodeAssetAttributes(node)
    expect(attrs).toHaveLength(0)
  })

  test('handles custom element with custom asset source', () => {
    const node = getNode('<html-import src="./some/other/file.html"></html-import>')
    const customAssetSources = {
      'html-import': {
        srcAttributes: ['src'],
      },
    }
    const attrs = getNodeAssetAttributes(node, customAssetSources)
    expect(attrs).toHaveLength(1)
    expect(attrs[0]).toHaveProperty('type', 'src')
    expect(attrs[0]).toHaveProperty('key', 'src')
    expect(attrs[0]).toHaveProperty('value', './some/other/file.html')
  })

  test('handles data-* attributes on img element', () => {
    const node = getNode(
      '<img src="/layout-default.png" data-src-dark="/layout-dark.png" data-src-light="/layout-light.png" alt="">',
    )
    const attrs = getNodeAssetAttributes(node)
    expect(attrs.length).toBeGreaterThanOrEqual(3)
    // Should include src
    const srcAttr = attrs.find((a) => a.key === 'src')
    expect(srcAttr).toBeDefined()
    expect(srcAttr?.value).toBe('/layout-default.png')
    // Should include data-src-dark
    const darkAttr = attrs.find((a) => a.key === 'data-src-dark')
    expect(darkAttr).toBeDefined()
    expect(darkAttr?.value).toBe('/layout-dark.png')
    // Should include data-src-light
    const lightAttr = attrs.find((a) => a.key === 'data-src-light')
    expect(lightAttr).toBeDefined()
    expect(lightAttr?.value).toBe('/layout-light.png')
  })

  test('handles data-* attributes on custom element', () => {
    const node = getNode(
      '<my-component data-background="/bg.jpg" data-icon="/icon.svg"></my-component>',
    )
    const attrs = getNodeAssetAttributes(node)
    expect(attrs).toHaveLength(2)
    const bgAttr = attrs.find((a) => a.key === 'data-background')
    expect(bgAttr).toBeDefined()
    expect(bgAttr?.value).toBe('/bg.jpg')
    const iconAttr = attrs.find((a) => a.key === 'data-icon')
    expect(iconAttr).toBeDefined()
    expect(iconAttr?.value).toBe('/icon.svg')
  })

  test('ignores data-* attributes with data: URLs', () => {
    const node = getNode(
      '<img data-src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==">',
    )
    const attrs = getNodeAssetAttributes(node)
    const dataSrcAttr = attrs.find((a) => a.key === 'data-src')
    expect(dataSrcAttr).toBeUndefined()
  })

  test('ignores data-* attributes with hash URLs', () => {
    const node = getNode('<div data-target="#section"></div>')
    const attrs = getNodeAssetAttributes(node)
    const targetAttr = attrs.find((a) => a.key === 'data-target')
    expect(targetAttr).toBeUndefined()
  })

  test('ignores data-* attributes with javascript: URLs', () => {
    const node = getNode('<div data-action="javascript:void(0)"></div>')
    const attrs = getNodeAssetAttributes(node)
    const actionAttr = attrs.find((a) => a.key === 'data-action')
    expect(actionAttr).toBeUndefined()
  })

  test('handles custom element with both custom attributes and data-* attributes', () => {
    const node = getNode(
      '<html-import src="./file.html" data-fallback="./fallback.html"></html-import>',
    )
    const customAssetSources = {
      'html-import': {
        srcAttributes: ['src'],
      },
    }
    const attrs = getNodeAssetAttributes(node, customAssetSources)
    expect(attrs.length).toBeGreaterThanOrEqual(2)
    const srcAttr = attrs.find((a) => a.key === 'src')
    expect(srcAttr).toBeDefined()
    expect(srcAttr?.value).toBe('./file.html')
    const fallbackAttr = attrs.find((a) => a.key === 'data-fallback')
    expect(fallbackAttr).toBeDefined()
    expect(fallbackAttr?.value).toBe('./fallback.html')
  })

  test('custom asset sources override default sources', () => {
    const node = getNode('<img src="default.jpg" data-custom="/custom.jpg">')
    const customAssetSources = {
      img: {
        srcAttributes: ['data-custom'], // Override to only use data-custom
      },
    }
    const attrs = getNodeAssetAttributes(node, customAssetSources)
    // Should only have data-custom (from custom config) and data-* attributes
    const srcAttr = attrs.find((a) => a.key === 'src')
    expect(srcAttr).toBeUndefined() // src should not be included
    const customAttr = attrs.find((a) => a.key === 'data-custom')
    expect(customAttr).toBeDefined()
  })
})
