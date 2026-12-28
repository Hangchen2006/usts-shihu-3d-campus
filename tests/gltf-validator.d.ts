declare module 'gltf-validator' {
  export function validateBytes(buffer: Uint8Array): Promise<{
    issues: { numErrors: number, numWarnings: number, messages: unknown[] }
    info: { totalTriangleCount: number }
  }>
}
