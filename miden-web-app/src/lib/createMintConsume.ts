import axios from "axios";
const BASE_URL = "http://localhost:3000";
const getKeyCb = async (publicKeyCommitment: Uint8Array) => {
  console.log('get called')
  try {
    const res = await axios.post(`${BASE_URL}/get_sk`, {
      publicKeyCommitment: Array.from(publicKeyCommitment),
    });
    console.log(res.data)
    return Uint8Array.from(res.data.sk);
  } catch (error) {
    console.error("Error in getKeyCb:", error);
    throw error;
  }
};
const insertKeyCb = async (
  publicKeyCommitment: Uint8Array,
  secretKey: Uint8Array
) => {
  try {
    const res = await axios.post(`${BASE_URL}/insert_key`, {
      pkc: Array.from(publicKeyCommitment),
      sk: Array.from(secretKey),
    });
    return res.data;
  } catch (error) {
    console.error("Error in insertKeyCb:", error);
    throw error;
  }
};
const signCb = async (
  publicKeyCommitment: Uint8Array,
  signingInputs: Uint8Array
) => {
  console.log('sign called')
  try {
    const res = await axios.post(`${BASE_URL}/sign`, {
      pkc: Array.from(publicKeyCommitment),
      signingInputs: Array.from(signingInputs),
    });
    console.log(res.data.sig);
    return Uint8Array.from(res.data.sig);
  } catch (error) {
    console.error("Error in signCb:", error);
    throw error;
  }
};

// lib/createMintConsume.ts
export async function createMintConsume(): Promise<void> {
  if (typeof window === "undefined") {
    console.warn("webClient() can only run in the browser");
    return;
  }

  const {
    WebClient,
    AccountStorageMode,
    NoteType,
    AccountId,
  } = await import("@demox-labs/miden-sdk");
  try {
    const nodeEndpoint = "http://localhost:57291";
    // const client = await WebClient.createClient(nodeEndpoint)
    const client = await WebClient.createClientWithExternalKeystore(
      nodeEndpoint,
      undefined,
      undefined,
      getKeyCb,
      insertKeyCb,
      signCb
    )
    // 1. Sync and log block
    const state = await client.syncState();
    console.log("Latest block number:", state.blockNum());

    // 2. Create Alice’s account
    console.log("Creating account for Alice…");
    const alice = await client.newWallet(AccountStorageMode.public(), true);
    console.log("Alice ID:", alice.id().toString());

    // 3. Deploy faucet
    console.log("Creating faucet…");
    const faucet = await client.newFaucet(
      AccountStorageMode.public(),
      false,
      "MID",
      8,
      BigInt(1_000_000_0000)
    );
    console.log("Faucet ID:", faucet.id().toString());

    await client.syncState();

    // 4. Mint tokens to Alice
    await client.syncState();

    let mintTxRequest = client.newMintTransactionRequest(
      alice.id(),
      faucet.id(),
      NoteType.Public,
      BigInt(1000)
    );

    const id = await client.submitNewTransaction(faucet.id(), mintTxRequest);
    console.log(id)
    console.log("Waiting 10 seconds for transaction confirmation...");
    await new Promise((resolve) => setTimeout(resolve, 10000));
    await client.syncState();

    // 5. Fetch minted notes
    const mintedNotes = await client.getConsumableNotes(alice.id());
    const mintedNoteIds = mintedNotes.map((n) =>
      n.inputNoteRecord().id().toString()
    );
    console.log("Minted note IDs:", mintedNoteIds);

    // 6. Consume minted notes
    console.log("Consuming minted notes...");
    let consumeTxRequest = client.newConsumeTransactionRequest(mintedNoteIds);

    await client.submitNewTransaction(alice.id(), consumeTxRequest);

    await client.syncState();
    console.log("Notes consumed.");

    // 7. Send tokens to Bob
    const bobAccountId = "0x599a54603f0cf9000000ed7a11e379";
    console.log("Sending tokens to Bob's account...");
    let sendTxRequest = client.newSendTransactionRequest(
      alice.id(),
      AccountId.fromHex(bobAccountId),
      faucet.id(),
      NoteType.Public,
      BigInt(100)
    );


    const id2 = await client.submitNewTransaction(alice.id(), sendTxRequest);
    console.log("Transaction done with ", id2)
  } catch (error) {
    console.log(error);
  }
}
