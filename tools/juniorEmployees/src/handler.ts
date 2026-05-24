import pkg from "pg";
import { z } from "zod";
import { juniorEmployeesSchema } from "./schema"; 

const { Pool } = pkg;

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

export async function runTool(data: z.infer<typeof juniorEmployeesSchema>) {
  try {
    const result = await pool.query(`
      SELECT * FROM staff
      WHERE id != $1
      ORDER BY priority_id DESC, skills DESC
    `, [
      data.exclude_id
    ]);
    return result.rows;
  } catch (error: any) {
    console.log(error);
    throw Error(error);
  }
}
