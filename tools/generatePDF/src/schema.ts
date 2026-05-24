import { z } from "zod";

export const generatePDFSchema = z.object({
    invoice_id: z.string(),
    customer_name: z.string(),
    scheduled_date: z.string(),
    customer_address: z.string(),
    customer_phone: z.string(),
    items: z.array(z.object({
        name: z.string(),
        service: z.string(),
        description: z.string(),
        unit_price: z.number()
    })).min(1)
});
