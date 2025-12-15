import { processStream } from './process-stream'

async function main() {
  const items = [1, 2, 3]
  const asyncIterable = {
    async *[Symbol.asyncIterator]() {
      for (const item of items) {
        yield item
      }
    },
  }

  await processStream(asyncIterable)
}

main().catch(console.error)
