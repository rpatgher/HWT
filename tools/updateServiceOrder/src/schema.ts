import { z } from "zod";

export const updateServiceOrderSchema = z.object({
    service_order_id: z.string().optional().nullable(),
    staff_id: z.string().optional().nullable(),
    additional_staff_id: z.string().optional().nullable(),
    start_date: z.coerce.date().optional().nullable(),
    end_date: z.coerce.date().optional().nullable(),
    status: z.string().optional().nullable(),
    customer_full_name: z.string().optional().nullable(),
    customer_address: z.string().optional().nullable(),
    customer_phone_number: z.string().optional().nullable(),
    customer_email: z.string().email().optional().nullable(),
    pdf_url: z.string().optional().nullable()
});
