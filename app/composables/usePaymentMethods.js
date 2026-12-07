export const usePaymentMethods = () => {
  const paymentMethods = [
    { id: "credit_card", label: "Kartu Kredit", value: "credit_card", icon: "💳", description: "Visa, Mastercard, American Express" },
    { id: "bank_transfer", label: "Transfer Bank", value: "bank_transfer", icon: "🏦", description: "BCA, Mandiri, BNI, BRI" },
    { id: "gopay", label: "GoPay", value: "gopay", icon: "🟢", description: "Pembayaran via GoPay" },
    { id: "shopeepay", label: "ShopeePay", value: "shopeepay", icon: "🔴", description: "Pembayaran via ShopeePay" },
    { id: "qris", label: "QRIS", value: "other_qris", icon: "📱", description: "Scan QRIS dengan ponsel Anda" },
    { id: "alfamart", label: "Alfamart", value: "alfamart", icon: "🛒", description: "Bayar di toko Alfamart" },
    { id: "indomaret", label: "Indomaret", value: "indomaret", icon: "🏪", description: "Bayar di toko Indomaret" },
  ];

  const paymentLabel = (value) =>
    paymentMethods.find((m) => m.value === value)?.label ||
    (value === "midtrans" ? "Midtrans" : value);

  return { paymentMethods, paymentLabel, APP_FEE: 2000, OTHER_FEE: 1000 };
};
