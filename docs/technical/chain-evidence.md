# Alloca chain verification evidence

Localnet and public Testnet are separate. Each section labels its actual chain. Localnet references require the same disposable validator to remain running; recreating its genesis invalidates the Localnet IDs and digests.

## Localnet — signed lifecycle passed

- Actual local HTTP API: `http://127.0.0.1:3001/api/v1/protocol`; Streamable HTTP MCP: `http://127.0.0.1:3001/api/mcp`. The SDK client connected and exercised the tools against this server.
- Localnet chain identifier: `CeedpXfmNkdeMyEsSYhZA2kMiSh3FAVKmbyk8oURaw3D`.
- Package: `0x46c23f4443424c9e4de629465e850ad01acb91e47b1c440cc617778dcad4a21a`.
- Registry: `0x1829f1571bf8e0b4856beddfb2f2a5e0df07df3f1ecaed688044456cc371699a`.
- Publication: `FtftXBqynD1Pf2TKn7DDrc52GccoDxdtdzKLEW5nU5n9`.
- Bytecode JSON SHA-256 (main protocol build): `c1863c9c94c0251f5a8db6bbf0589c0a9c023921c2ca2d82bf48044624e680ed`.

| Verified result | Localnet reference |
|---|---|
| Main fictional Yeti Flurry drop, 12 units, five-minute hold | `0xa3fac0f801beef15c6ba4110a08fdf3ba60c61c615613c5ebac1f36cd1d6469f` |
| Create / activate | `AnjMFxSyD9cPajcuXiqqjmNkmBfMSNoMS694H9ig17V8` / `9AXfWj77XvZP9nePJtNfoHQ38sjoemkC6bJ7pSpVth8M` |
| Scoped permit for winning reservation | `0xe7dfbda478a7324ef9051020bbcdfbd1c817fe2d374348de0932ce6b5229d94b` |
| Reservation 1, verified against its event | `Gef4cvG6oNazeBSKLYAuJev7QmoZEMjgpz68UcEK8tjg` |
| Competing agent for the same customer: `ACTIVE_RESERVATION_EXISTS` | `2e3ZpbVrWmL8R3M4prZbKY5UrwYEnth5ftdtb8rRSSz2` |
| Committed underpayment: `PAYMENT_INSUFFICIENT`; no change to inventory or purchase count | `9hjSVN2CTXptYwvRiGL9zPSB8eDsvSUX2cpcBibbHHwL` |
| Customer-signed purchase | `5LkmKMs1WPrW7mRn6bqnKdRyYhK4kXSVqFoAZCnCFNao` |
| Receipt linked to that purchase | `0x9bc22cfe76f26150d6e5a4ccd2957a4bda646f970a1429fad17a45508a21b419` |
| Merchant withdrawal to configured payout address | `7ZsoVRaodweTBqQ4y3T57ekreFj1fMdJgdUMv3TFz1UH` |
| Separate one-unit drop with a 45-second hold | `0x1ecde683e82bcf59a3178654d97a3b7cc40f151638ede9c586931bb852840da9` |
| Last-unit winning reservation / losing `DROP_SOLD_OUT` attempt | `AN4wxaetGWasWHLRPQyXroxFk6RtndjBiCFHHJJBbMZp` / `7dd84o6jpZ3yKpChrPfyDPvzUtFwswzmnXNVBRFAg8E2` |
| Permissionless expiry cleanup, after Clock reached expiry; availability 0 → 1 without restoring the permit use | `ChQjKrezqaMwtNbrE6PRsSzmR2yQh8nLurDfQXkWgM3v` |
| Duplicate cleanup: `RESERVATION_NOT_FOUND`, still exactly one unit available | `FjYetkh4vb8NwzxLtbAebFRdgGmfHFZ8grSm83Wi5Uzz` |

To inspect a committed outcome on the running Localnet, append its digest to `http://127.0.0.1:3001/api/v1/transactions/`. No public explorer links are generated for Localnet. GraphQL/indexed activity was not part of this run.

## Public Sui Testnet — publication and signed lifecycle confirmed

- Package: `0x5a33759870d94b6302aedf61d8315ca963cfed672feec3fc37571cf5925392ee`.
- Registry: `0xa65c734aab5142f9a1c6158afeeb99f0ad08d64f7a0c846c4c59332f6fc53e34`.
- Publication: [`6XKxZgVYwPznrKmp99rPgQiiTSK7WZJve7VaKW41iGBx`](https://suiscan.xyz/testnet/tx/6XKxZgVYwPznrKmp99rPgQiiTSK7WZJve7VaKW41iGBx).
- The verifier used free Testnet SUI and in-memory disposable signers only. It estimated the full budget and confirmed two grants to the **same** address before publication: `GdUSFR68aZK3FpY7YfNzzzimUXpi5v2vgiG4WLe3ett5` and `6sXKWWiQjD7zRXyqVET6wyMqiaavjWUninvfshuKdzeL`. An earlier standalone 1 SUI grant was too small and never produced a package transaction.

| Verified result | Testnet reference |
|---|---|
| Main fictional Yeti Flurry drop, 12 units, 5-minute hold | `0xeea773f417c769221b0b6d24d985e4cc1c8579b9ddd05027804b083ce550c225` |
| Create / activate | `GVjyY24BYQMnKvUPRm4enkeVa65qQEZYVqkr7EjhK2RH` / `9BXGG1imtCuY3ZJe9VvLp1vey2zEkWnZq4jt2KfgGdem` |
| Scoped permit for the winning hold | `0x14b0ff3262a6e49264179c73c24405b128b268e5d11823ae56c9df47c212e855` |
| Reservation 1, confirmed through MCP with exact event | `DXCUbp4ufTyfZFFzA2vs6NfpFvDGBMryfksXtc9bbB3Z` |
| Competing agent for the same customer: `ACTIVE_RESERVATION_EXISTS` | `EXKBZ3p662zvKQ6VASyaRNgMxvwcJftzXon9dHHtMYFz` |
| `PAYMENT_INSUFFICIENT`, with no event, inventory change or purchase count change | `8XSYw4Y9XYG4wukfkwe9H5ZquYxcnimJwUwzVL7PZQdY` |
| Customer-signed purchase | [`6rh6igVsHwp8ujM8EjAYoMAqCz6Ebn9XjUaYNNNYYLQD`](https://suiscan.xyz/testnet/tx/6rh6igVsHwp8ujM8EjAYoMAqCz6Ebn9XjUaYNNNYYLQD) |
| Receipt linked to that purchase | `0x50c2975e32d051cb078abc3739b82b671d247f6bb4ce56fc611dd3ca2ec51a46` |
| Merchant withdrawal to recorded payout address | `92joednBQ9NHM39NR7cuWAAtHsdBLVMMPncxAWCLKNbJ` |
| Separate one-unit drop with a 45-second hold | `0x28b843356f1e33e2e48fbcea1f4e2c73099bd5f5cbdf8ce79e9f2bf7a14c413a` |
| Create / activate | `37Mi5yD9vLkoaAfxUfwsYfgywirBfuvBEs3LyLMnZmSX` / `3rxgDT18n8hTsE4v5F1Ea9nrGShPr6AvyvY65eQPmhos` |
| Last-unit winning reservation / losing `DROP_SOLD_OUT` attempt | `XKF5PmW3DWsxxLT8gmWA163DCm9pBfsFYov5D2wvDD9` / `62vFRgHs6Nq3KeknLvSkdVhwPcci3k8ydEnYeoySQKKN` |
| Permissionless expiry cleanup, availability 0 → 1 without restoring the permit use | `8FZqBzzn2AteHtbDzj954BAUEXjBaayrtRP4WaVKbbKx` |
| Duplicate cleanup: `RESERVATION_NOT_FOUND`, availability unchanged | `FwNNz6rz4sAoP99QBhpYvY4da8qxJYYDsdYRwUs3XCiw` |

These calls prove the signed lifecycle on public Testnet. The first indexed check stopped at a GraphQL filter restriction; that did not invalidate the directly verified transactions above. After correcting the reader to match the Drop from the transaction's actual Move arguments, a separate read-only smoke check of [the running Testnet API](http://127.0.0.1:3000/api/v1/protocol) verified the indexed purchase and both scoped rejections at index checkpoint `416798468`, plus three discovered permits for the purchasing wallet. A real MCP client connected at `http://127.0.0.1:3000/api/mcp` and verified the reservation against the exact requested scope. No package or transaction was resubmitted to perform those read-backs.

The demo actors and package publisher were disposable. Use fresh signers for new actions rather than expecting their signing keys or the upgrade capability to be available. Public Testnet data remains live, but the local HTTP server is not a public hosted API.
