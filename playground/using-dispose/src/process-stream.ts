export async function processStream(stream: AsyncIterable<unknown>) {
  using _ = {
    [Symbol.dispose]: () => {
      console.log('disposed') // This should not be lost after vite build!
    },
  }

  for await (const item of stream) {
    console.log(item)
  }
}
