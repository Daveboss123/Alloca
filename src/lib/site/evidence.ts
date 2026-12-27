// Public evidence from the signed Testnet verification. Keep in sync with docs/technical/chain-evidence.md.
export const demo = {
  packageId: "0x5a33759870d94b6302aedf61d8315ca963cfed672feec3fc37571cf5925392ee",
  registryId: "0xa65c734aab5142f9a1c6158afeeb99f0ad08d64f7a0c846c4c59332f6fc53e34",
  publication: "6XKxZgVYwPznrKmp99rPgQiiTSK7WZJve7VaKW41iGBx",
  drop: "0xeea773f417c769221b0b6d24d985e4cc1c8579b9ddd05027804b083ce550c225",
  expiryDrop: "0x28b843356f1e33e2e48fbcea1f4e2c73099bd5f5cbdf8ce79e9f2bf7a14c413a",
  published: "GVjyY24BYQMnKvUPRm4enkeVa65qQEZYVqkr7EjhK2RH",
  permit: "0x14b0ff3262a6e49264179c73c24405b128b268e5d11823ae56c9df47c212e855",
  customer: "0x5821a3b28fbfd48e5ab4934ee4fd9648a2444c79bea01ccf2054ae26cfb1c269",
  agent: "0x8e0bed84e791666dd42ef454af27cb8f92895c1a358fbc187f94871b6a6de509",
  reserve: "DXCUbp4ufTyfZFFzA2vs6NfpFvDGBMryfksXtc9bbB3Z",
  duplicate: "EXKBZ3p662zvKQ6VASyaRNgMxvwcJftzXon9dHHtMYFz",
  cleanup: "8FZqBzzn2AteHtbDzj954BAUEXjBaayrtRP4WaVKbbKx",
  purchase: "6rh6igVsHwp8ujM8EjAYoMAqCz6Ebn9XjUaYNNNYYLQD",
  receipt: "0x50c2975e32d051cb078abc3739b82b671d247f6bb4ce56fc611dd3ca2ec51a46",
} as const;

export const clay = "https://hackathon.lofitheyeti.com/";
export const suiWalletGuide = "https://www.sui.io/get-started";
export const suiFaucet = "https://faucet.sui.io/";
export const scanTx = (id: string) => `https://suiscan.xyz/testnet/tx/${id}`;
export const trace = (id: string) => `/explorer?transaction=${encodeURIComponent(id)}`;
