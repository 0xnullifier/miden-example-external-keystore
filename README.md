# Example Key Server

An example of how to use external keystore with a simple nodejs server handling signing
Steps to getting setup:

1. Setup this modified branch

```bash
git clone -b feat/keystore-callback-in-worker https://github.com/0xnullifier/miden-client.git &&
cd crates/web-client && 
yarn build-dev &&
npm link
```

2. Setup the latest version of miden node

```bash
git clone -b next https://github.com/0xMiden/miden-node.git && cargo build --release --bin miden-node
```

then do this:

```bash
mkdir data
mkdir accounts

./target/release/miden-node bundled bootstrap \
--data-directory data \
--accounts-directory accounts

./target/release/miden-node bundled start \
--data-directory data \
--rpc.url http://0.0.0.0:57291
```

3. Setup this repo

```bash
git clone https://github.com/0xnullifier/miden-example-external-keystore && pnpm dev
```

At this point you will get an error in `__wbg__init` modify it work with node by replacing the code with this

```js
let isNode = false;
try {
isNode = typeof process !== 'undefined' &&
         process.versions != null &&
         process.versions.node != null;
} catch (_) {
isNode = false;
}

   const imports = __wbg_get_imports();
const url =
   module_or_path instanceof URL
   ? module_or_path.href
   : module_or_path instanceof Request
   ? module_or_path.url
   : module_or_path;


   if (!isNode && ((typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)))) {
   console.log('fetch', module_or_path)
      module_or_path = fetch(module_or_path);
   }  else {
   const { readFile } = await import('fs/promises');
   const bytes = await readFile(new URL(url));
   module_or_path = new Response(bytes, {
      headers: { 'Content-Type': 'application/wasm' }
   });
}
```

```bash
cd miden-web-app && pnpm i && npm link @demox-labs/miden-sdk && npm run dev
```
