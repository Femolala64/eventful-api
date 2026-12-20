const PAYSTACK_BASE = "https://api.paystack.co";

type PaystackResponse = {
  status: boolean;
  message: string;
  data: {
    status: string;
    reference: string;
    amount: number;
    authorization_url?: string;
  };
};

export async function initializePayment(
  email: string,
  amountInNaira: number,
  reference: string,
) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    throw new Error("PAYSTACK_SECRET_KEY is not defined");
  }

  const res = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: amountInNaira * 100, // Paystack counts in kobo; we store naira.
      reference,
    }),
  });
  const json = (await res.json()) as PaystackResponse;
  if (!res.ok || !json.status) {
    throw new Error(json.message || "Failed to initialize payment");
  }

  return json.data.authorization_url as string;
}

export async function verifyPayment(reference: string) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    throw new Error("PAYSTACK_SECRET_KEY is not defined");
  }
  const res = await fetch(`${PAYSTACK_BASE}/transaction/verify/${reference}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${secret}`,
    },
  });
  const json = (await res.json()) as PaystackResponse;
  if (!res.ok || !json.status) {
    throw new Error(json.message || "Failed to verify payment");
  }
  return json.data;
}
