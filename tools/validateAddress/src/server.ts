import express from "express";
import { runTool } from "./handler";
import { validateAddressSchema } from "./schema";
import { ServerError } from "../lib/error";

const app = express();
app.use(express.json());

app.post("/run", async (req, res) => {
  try {
    const args = validateAddressSchema.parse(req.body);
    const result = await runTool(args);
    return res.json({ 
        ok: true,
        result
    });
  } catch (err) {
    const error = err as ServerError;
    console.log(error);
    return res.status(400).json({ 
        code: 500,
        error: error.message
    });
  }
});

app.listen(process.env.PORT ?? 3009, () => {
    console.log(`Validate Address Tool is running on port ${process.env.PORT ?? 3009}`);
});
