interface BalanceButtonProps {
  amount: number;
  onAdd: (amount: number) => void;
  isPending?: boolean;
  disabled?: boolean;
}

export default function BalanceButton({ amount, onAdd, isPending = false, disabled = false }: BalanceButtonProps) {
  const formattedAmount = new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD",
  }).format(amount);

  return (
    <button type="button" disabled={disabled || isPending} aria-busy={isPending} onClick={() => onAdd(amount)}>
      {isPending ? "Adding…" : `Add ${formattedAmount}`}
    </button>
  );
}
