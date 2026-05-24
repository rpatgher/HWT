import { z } from "zod";

export const validateAddressSchema = z.object({
    address: z.string()
});
