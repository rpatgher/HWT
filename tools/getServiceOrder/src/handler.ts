import pkg from "pg";
import { z } from "zod";
import { getServiceOrderSchema } from "./schema";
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

export async function runTool(data: z.infer<typeof getServiceOrderSchema>) {
    const serviceOrder = await pool.query(`
      SELECT
        so.id,
        so.service_offer_id,
        so.staff_id,
        so.additional_staff_id,
        so.people_needed,
        so.problem_description,
        so.customer_full_name,
        so.customer_address,
        so.customer_phone_number,
        so.customer_email,
        so.status,
        so.start_date,
        so.end_date,
        so.pdf_url,
        so.created_at,
        sof.service_name,
        sof.service_description,
        sof.time_effort,
        sof.urgency_id as urgency,
        su.days_gap,
        sof.skill_level_id as skill_level,
        st.name_abr as staff_name,
        sta.name_abr as additional_staff_name,
        sc.description as category
      FROM service_orders so 
      INNER JOIN service_offer sof ON so.service_offer_id = sof.id
      INNER JOIN service_category sc ON sof.category_id = sc.id
      INNER JOIN service_urgency su ON su.id = sof.urgency_id
      LEFT JOIN staff st ON st.id = so.staff_id
      LEFT JOIN staff sta ON sta.id = so.additional_staff_id
      WHERE so.id = $1
    `, [data.service_order_id]);
    return serviceOrder.rows[0];
}
