import { z } from "zod";

export const sendEmailSchema = z.object({
    email: z.string().email(),
    subject: z.string(),
    customerName: z.string(),
    serviceName: z.string(),
    start_date: z.string(),
    problem: z.string(),
    location: z.string(),
    pdf_url: z.string()
});
