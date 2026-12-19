import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts', 'src/issuer.ts'],
  format: ['esm', 'cjs'],
  platform: 'node',
  fixedExtension: false,
  dts: true,
  clean: true,
  sourcemap: true,
  treeshake: true
})
