# license-keygen-next

## 0.3.1

### Patch Changes

- 66866a8: Retire la dépendance `uid-safe`, déclarée mais inutilisée.

## 0.3.0

### Minor Changes

- 0af1d1d: Passe le paquet en TypeScript : sources `src/*.ts`, build `tsdown` en ESM et
  CommonJS avec déclarations de types générées (`dist/index.d.ts` et
  `dist/index.d.cts`) et suppression des fichiers CommonJS historiques. L'API
  publique `createLicense` et `validateLicense` reste inchangée.
