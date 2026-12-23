/** Formats a record's money value, or returns `null` for a missing or non-numeric value. */
export function formatMoneyValue<TData>(
  value: unknown,
  data: TData,
  options?: {
    currency?: string | ((data: TData) => string);
    currencySign?: Intl.NumberFormatOptions["currencySign"];
    maxDecimals?: number;
    locale?: string;
  },
): string | null {
  if (value == null || value === "") return null;
  const number = Number(value);
  if (Number.isNaN(number)) return null;

  const currency =
    (typeof options?.currency === "function" ? options.currency(data) : options?.currency) || "USD";
  const format: Intl.NumberFormatOptions = {
    style: "currency",
    currency,
    currencySign: options?.currencySign,
  };
  // Raise the cap without lowering the currency's default minimum.
  if (options?.maxDecimals != null) format.maximumFractionDigits = options.maxDecimals;

  try {
    return new Intl.NumberFormat(options?.locale, format).format(number);
  } catch {
    return new Intl.NumberFormat(options?.locale, {
      style: "currency",
      currency: "USD",
      currencySign: options?.currencySign,
    }).format(number);
  }
}
