import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/get_sk", async (req, res) => {
  console.log("get sk called");
  const { Word } = await import("@demox-labs/miden-sdk");
  let { publicKeyCommitment: pkc } = req.body;
  try {
    pkc = Word.deserialize(Uint8Array.from(pkc)).toHex();
  } catch (error) {
    res.status(400).json({ error: "invalid pkc" });
  }
  console.log("get for pkc", pkc);
  try {
    const fs = await import("fs/promises");
    const path = (await import("path")).resolve(process.cwd(), "db.json");
    const raw = await fs.readFile(path, "utf8");
    const db: Record<string, number[]> = JSON.parse(raw);
    const entry = db[pkc];
    if (!entry) {
      res.status(404).json({ error: "pkc not found" });
      return;
    }

    if (!entry) {
      res.status(500).json({ error: "secretKey missing for pkc" });
      return;
    }

    res.json({ sk: entry });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "failed to read db.json" });
  }
});

app.post("/insert_key", async (req, res) => {
  const { Word, SecretKey } = await import("@demox-labs/miden-sdk");
  let { pkc, sk } = req.body;
  try {
    pkc = Word.deserialize(Uint8Array.from(pkc)).toHex();
  } catch (error) {
    res.status(400).json({ error: "invalid pkc" });
    return;
  }
  console.log("insert for pkc ", pkc);
  try {
    SecretKey.deserialize(Uint8Array.from(sk));
  } catch (error) {
    res.status(400).json({ error: "invalid sk" });
    return;
  }

  try {
    const fs = await import("fs/promises");
    const path = (await import("path")).resolve(process.cwd(), "db.json");
    let db: Record<string, number[]> = {};
    try {
      const raw = await fs.readFile(path, "utf8");
      db = JSON.parse(raw);
    } catch (e) {
      res.status(500).json({ error: "failed" });
    }
    db[pkc] = sk;
    await fs.writeFile(path, JSON.stringify(db, null, 2));
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "failed to write to db.json" });
  }
});

app.post("/sign", async (req, res) => {
  console.log("sign called");
  const { SigningInputs, SecretKey, Word } = await import(
    "@demox-labs/miden-sdk"
  );
  let { pkc, signingInputs } = req.body;
  try {
    pkc = Word.deserialize(Uint8Array.from(pkc)).toHex();
  } catch (err) {
    res.status(400).json({ error: "failed to deserialise" });
  }
  const fs = await import("fs/promises");
  const path = (await import("path")).resolve(process.cwd(), "db.json");
  const raw = await fs.readFile(path, "utf8");
  const db: Record<string, number[]> = JSON.parse(raw);

  const _sk = db[pkc];

  if (!_sk) {
    res.status(400).json({ error: "sk not found" });
    return;
  }

  const sI = SigningInputs.deserialize(Uint8Array.from(signingInputs));
  const sk = SecretKey.deserialize(Uint8Array.from(_sk));
  const sig = sk.signData(sI);
  console.log(sig.serialize());
  res.json({ sig: Array.from(sig.serialize()) });
});

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
