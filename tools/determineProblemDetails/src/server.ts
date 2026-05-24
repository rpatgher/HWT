import express from "express";
import { determineProblemDetailsSchema } from "./schema";
import { runTool } from "./handler";
import { ServerError } from "../lib/error";

const app = express();
app.use(express.json());

app.post("/run", async (req, res) => {
  try {
    const args = determineProblemDetailsSchema.parse(req.body);
    const { problemDescription, availableServices, user_language } = args
    const result = await runTool(problemDescription, availableServices, user_language);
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

app.listen(process.env.PORT ?? 3004, () => {
    console.log(`Determine Problem Details Tool is running on port ${process.env.PORT ?? 3004}`);
});
