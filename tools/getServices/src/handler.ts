import pkg from "pg";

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

export async function runTool() {
    const result = await pool.query(`
      SELECT
        so.id as id,
        so.service_name,
        so.service_description,
        so.time_effort,
        so.urgency_id as urgency,
        su.days_gap,
        so.skill_level_id as skill_level,
        sc.description as category
      FROM service_offer so
      INNER JOIN service_category sc on so.category_id = sc.id
      INNER JOIN service_urgency su on so.urgency_id = su.id
    `);
    const services = result.rows as Service[];
    return services;
}
