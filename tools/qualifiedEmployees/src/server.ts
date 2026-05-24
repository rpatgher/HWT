import express from "express";
import { qualidiefEmployeesSchema } from "./schema";
import { runTool } from "./handler";
import { ServerError } from "../lib/error";

const app = express();
app.use(express.json());

app.post("/run", async (req, res) => {
  try {
    const args = qualidiefEmployeesSchema.parse(req.body);
    const { minimum_skill_level } = args;
    const result = await runTool(minimum_skill_level);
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

app.listen(process.env.PORT ?? 3001, () => {
    console.log(`Qualified Employees Tool is running on port ${process.env.PORT ?? 3001}`);
});
