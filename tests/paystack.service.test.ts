import {
  initializePayment,
  verifyPayment,
} from "../src/services/paystack.service";

const originalFetch = global.fetch;

const mockFetchOnce = (ok: boolean, body: unknown) => {
  const fn = jest.fn().mockResolvedValue({
    ok,
    json: async () => body,
  });
  global.fetch = fn as unknown as typeof fetch;
  return fn;
};

describe("paystack.service", () => {
  beforeEach(() => {
    process.env.PAYSTACK_SECRET_KEY = "sk_test_fake_key";
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  describe("initializePayment", () => {
    it("converts naira to kobo before sending the amount", async () => {
      const fetchMock = mockFetchOnce(true, {
        status: true,
        message: "Authorization URL created",
        data: { authorization_url: "https://checkout.paystack.com/abc123" },
      });

      await initializePayment("eventee@test.com", 5000, "evt-ref-1");

      const sentBody = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(sentBody.amount).toBe(500000);
      expect(sentBody.email).toBe("eventee@test.com");
      expect(sentBody.reference).toBe("evt-ref-1");
    });

    it("returns the authorization url", async () => {
      mockFetchOnce(true, {
        status: true,
        message: "ok",
        data: { authorization_url: "https://checkout.paystack.com/abc123" },
      });

      const url = await initializePayment("eventee@test.com", 1000, "evt-ref-2");

      expect(url).toBe("https://checkout.paystack.com/abc123");
    });

    it("sends the secret key as a bearer token", async () => {
      const fetchMock = mockFetchOnce(true, {
        status: true,
        message: "ok",
        data: { authorization_url: "https://checkout.paystack.com/abc123" },
      });

      await initializePayment("eventee@test.com", 1000, "evt-ref-3");

      const headers = fetchMock.mock.calls[0][1].headers;
      expect(headers.Authorization).toBe("Bearer sk_test_fake_key");
    });

    it("throws when Paystack reports failure", async () => {
      mockFetchOnce(false, { status: false, message: "Invalid key" });

      await expect(
        initializePayment("eventee@test.com", 1000, "evt-ref-4"),
      ).rejects.toThrow("Invalid key");
    });

    it("throws when the secret key is missing", async () => {
      delete process.env.PAYSTACK_SECRET_KEY;

      await expect(
        initializePayment("eventee@test.com", 1000, "evt-ref-5"),
      ).rejects.toThrow();
    });
  });

  describe("verifyPayment", () => {
    it("returns the transaction data", async () => {
      mockFetchOnce(true, {
        status: true,
        message: "Verification successful",
        data: { status: "success", reference: "evt-ref-6", amount: 500000 },
      });

      const data = await verifyPayment("evt-ref-6");

      expect(data.status).toBe("success");
      expect(data.amount).toBe(500000);
    });

    it("throws when the reference is unknown", async () => {
      mockFetchOnce(false, {
        status: false,
        message: "Transaction not found",
      });

      await expect(verifyPayment("does-not-exist")).rejects.toThrow(
        "Transaction not found",
      );
    });
  });
});
