import { z } from "zod";

export const getServiceOrderSchema = z.object({
    service_order_id: z.string(),
});
