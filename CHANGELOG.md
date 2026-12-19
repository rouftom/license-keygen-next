# license-keygen-next

## 1.0.0

### Major Changes

- Remplacement complet du format de licence 0.3.x par des jetons
  `LK1.<payload>.<signature>` signés avec Ed25519 via `node:crypto`. Les anciens
  serials ne sont plus acceptés et doivent être réémis ; voir `MIGRATION.md`.
- Nouvelle API : `createLicense` est exporté par `license-keygen-next/issuer` et
  reçoit `{ privateKey }` ; `validateLicense` reçoit le jeton et
  `{ publicKey, info, productCode, ... }`. Suppression de `md5`, `moment`, du
  chiffrement maison et des dépendances runtime.
- Les erreurs deviennent des `LicenseError` typées avec un code string ; le
  payload validé est propre et horodaté en UTC.

## 0.3.1

### Patch Changes

- 66866a8: Retire la dépendance `uid-safe`, déclarée mais inutilisée.

## 0.3.0

### Minor Changes

- 0af1d1d: Passe le paquet en TypeScript : sources `src/*.ts`, build `tsdown` en ESM et
  CommonJS avec déclarations de types générées (`dist/index.d.ts` et
  `dist/index.d.cts`) et suppression des fichiers CommonJS historiques. L'API
  publique `createLicense` et `validateLicense` reste inchangée.
