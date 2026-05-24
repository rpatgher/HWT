import express from "express";
import { runTool } from "./handler";
import { generatePDFSchema } from "./schema";
import { ServerError } from "../lib/error";
import * as path from 'path';

const app = express();
app.use(express.json());

app.use(
  '/',
  express.static(path.join(__dirname, '..', 'public'))
);

app.post("/run", async (req, res) => {
  try {
    const args = generatePDFSchema.parse(req.body);
    const result = await runTool(args);
    return res.json({ 
        ok: true,
        result
    });
  } catch (err) {
    const error = err as ServerError
    return res.status(400).json({ 
        code: 500,
        error: error.message
    });
  }
});

app.listen(process.env.PORT ?? 3006, () => {
    console.log(`Generate PDF Tool is running on port ${process.env.PORT ?? 3006}`);
});
