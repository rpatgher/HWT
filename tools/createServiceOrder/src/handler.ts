import pkg from "pg";
import { z } from "zod";
import { createServiceOrderSchema } from "./schema";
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

export async function runTool(data: z.infer<typeof createServiceOrderSchema>) {
  const serviceOrderId = randomUUID();
    await pool.query(`
      INSERT INTO service_orders ("id","service_offer_id", "staff_id", "additional_staff_id", "people_needed", "problem_description", "start_date", "end_date") VALUES
      ($1, $2, $3, $4, $5, $6, $7, $8);
    `, [
      serviceOrderId,
      data.service_offer_id,
      data.staff_id,
      data.additional_staff_id,
      data.people_needed,
      data.problem_description,
      data.start_date,
      data.end_date
    ]);
    return {
      service_order_id: serviceOrderId
    };
}
