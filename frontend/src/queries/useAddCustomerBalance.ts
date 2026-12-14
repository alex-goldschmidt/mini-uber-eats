import { mutationOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../api/client";
import { personSchema } from "../api/models";

interface AddCustomerBalance {
  customerId: number;
  amount: number;
}

export function addCustomerBalanceOptions() {
  return mutationOptions({
    mutationKey: ["customers", "addBalance"],
    mutationFn: ({ customerId, amount }: AddCustomerBalance) => apiRequest(
      `/customers/${customerId}/balance`, personSchema, { method: "POST", body: { amount } },
    ),
    retry: false,
  });
}

export function useAddCustomerBalance() {
  const client = useQueryClient();
  return useMutation({
    ...addCustomerBalanceOptions(),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["customers"] }),
        client.invalidateQueries({ queryKey: ["database"] }),
      ]);
    },
  });
}
