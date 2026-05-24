import pkg from "pg";
import { z } from "zod";
import { updateServiceOrderSchema } from "./schema";
import { randomUUID } from 'node:crypto';

const { Pool } = pkg;

interface Service {
  service_name: string,
  service_description: string,
  urgency: number,
  skill_level: number,
  category: string
}

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

export async function runTool(data: z.infer<typeof updateServiceOrderSchema>) {
    const { service_order_id, ...dataValues } = data;
    const fields = [];
    const values = [];
    let index = 1;

    for (const [key, value] of Object.entries(dataValues)) {
      if (value !== undefined) {
        fields.push(`"${key}" = $${index}`);
        values.push(value);
        index++;
      }
    }

    if (fields.length === 0) {
      throw new Error("No fields to update");
    }

    const query = `
      UPDATE service_orders
      SET ${fields.join(", ")}
      WHERE id = $${index}
      RETURNING *;
    `;

    values.push(service_order_id);

    const result = await pool.query(query, values);
    return result.rows[0];
}
