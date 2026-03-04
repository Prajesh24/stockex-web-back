import z from "zod";

export const AddToWatchlistDTO = z.object({
  userId: z.string(),
  symbol: z.string().min(1),
});
