const bearerAuth = [{ bearerAuth: [] }];

const okResponse = (description: string) => ({
  description,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/SuccessResponse" },
    },
  },
});

const errorResponse = (description: string) => ({
  description,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
});

export const swaggerSpec = {
  openapi: "3.0.0",
  info: {
    title: "Eventful API",
    version: "1.0.0",
    description:
      "Event creation, ticketing and attendance. Creators publish paid events; eventees pay through Paystack, receive a QR ticket, and are checked in with a single-use scan.",
  },
  servers: [
    {
      url: "https://eventful-api-4oxm.onrender.com",
      description: "Production",
    },
    { url: "http://localhost:3000", description: "Local" },
  ],
  tags: [
    { name: "Auth", description: "Registration and login" },
    { name: "Events", description: "Event creation and listing" },
    { name: "Payments", description: "Paystack checkout and verification" },
    { name: "Tickets", description: "QR issuance and gate verification" },
    { name: "Reminders", description: "Reminders set by creators and eventees" },
    { name: "Analytics", description: "Figures for creators" },
    { name: "Share", description: "Social share links" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      SuccessResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string" },
          data: { type: "object" },
        },
      },
      ErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string" },
        },
      },
      RegisterRequest: {
        type: "object",
        required: ["name", "email", "password", "role"],
        properties: {
          name: { type: "string", example: "Ada Obi" },
          email: { type: "string", example: "ada@example.com" },
          password: { type: "string", example: "password123" },
          role: {
            type: "string",
            enum: ["creator", "eventee"],
            example: "creator",
          },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", example: "ada@example.com" },
          password: { type: "string", example: "password123" },
        },
      },
      CreateEventRequest: {
        type: "object",
        required: ["title", "description", "venue", "startsAt", "price"],
        properties: {
          title: { type: "string", example: "Lagos Tech Summit" },
          description: {
            type: "string",
            example: "A one day gathering of backend engineers and founders.",
          },
          venue: { type: "string", example: "Eko Hotel, Victoria Island" },
          startsAt: {
            type: "string",
            format: "date-time",
            example: "2027-01-15T18:00:00Z",
          },
          price: {
            type: "number",
            example: 5000,
            description: "In naira. Zero is permitted.",
          },
          reminderOffsets: {
            type: "array",
            items: { type: "number" },
            example: [1440, 60],
            description:
              "Optional. Minutes before the event at which ticket holders are reminded.",
          },
        },
      },
      InitializePaymentRequest: {
        type: "object",
        required: ["eventId"],
        properties: {
          eventId: { type: "string", example: "6762f1a2b3c4d5e6f7a8b9c0" },
        },
      },
      VerifyTicketRequest: {
        type: "object",
        required: ["qrToken"],
        properties: {
          qrToken: {
            type: "string",
            example: "dc75b97e-e08d-4cc2-bb57-961e2c8ebad7",
          },
        },
      },
      CreateReminderRequest: {
        type: "object",
        required: ["eventId", "sendAt"],
        properties: {
          eventId: { type: "string", example: "6762f1a2b3c4d5e6f7a8b9c0" },
          sendAt: {
            type: "string",
            format: "date-time",
            example: "2027-01-15T09:00:00Z",
          },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Auth"],
        summary: "Service health check",
        security: [],
        responses: { 200: okResponse("Service is up") },
      },
    },

    "/api/v1/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Register as a creator or an eventee",
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RegisterRequest" },
            },
          },
        },
        responses: {
          201: okResponse("Account created, token returned"),
          400: errorResponse("Missing fields"),
          409: errorResponse("Email already in use"),
        },
      },
    },
    "/api/v1/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Log in",
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LoginRequest" },
            },
          },
        },
        responses: {
          200: okResponse("Token returned"),
          400: errorResponse("Missing fields"),
          401: errorResponse("Invalid credentials"),
        },
      },
    },

    "/api/v1/events": {
      post: {
        tags: ["Events"],
        summary: "Create an event",
        description: "Creator only. The creator is taken from the token, never the body.",
        security: bearerAuth,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateEventRequest" },
            },
          },
        },
        responses: {
          201: okResponse("Event created"),
          400: errorResponse("Validation failed"),
          401: errorResponse("Not authorised"),
          403: errorResponse("Not a creator"),
        },
      },
      get: {
        tags: ["Events"],
        summary: "List all events",
        description:
          "Soonest first. Cached for 60 seconds; the response carries a `cached` flag.",
        security: bearerAuth,
        responses: {
          200: okResponse("Events returned"),
          401: errorResponse("Not authorised"),
        },
      },
    },
    "/api/v1/events/my": {
      get: {
        tags: ["Events"],
        summary: "Events belonging to the caller",
        description: "Creator only.",
        security: bearerAuth,
        responses: {
          200: okResponse("Events returned"),
          401: errorResponse("Not authorised"),
          403: errorResponse("Not a creator"),
        },
      },
    },
    "/api/v1/events/{id}": {
      get: {
        tags: ["Events"],
        summary: "A single event",
        security: bearerAuth,
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: okResponse("Event returned"),
          401: errorResponse("Not authorised"),
          404: errorResponse("Event not found"),
        },
      },
    },

    "/api/v1/payments/initialize": {
      post: {
        tags: ["Payments"],
        summary: "Start a payment",
        description:
          "Eventee only. Writes a pending payment record, then returns a Paystack checkout URL and a reference.",
        security: bearerAuth,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/InitializePaymentRequest" },
            },
          },
        },
        responses: {
          200: okResponse("Checkout URL and reference returned"),
          400: errorResponse("Invalid or missing event id"),
          401: errorResponse("Not authorised"),
          403: errorResponse("Not an eventee"),
          404: errorResponse("Event or user not found"),
        },
      },
    },
    "/api/v1/payments/verify/{reference}": {
      get: {
        tags: ["Payments"],
        summary: "Verify a payment and issue a ticket",
        description:
          "Public by design: Paystack redirects the browser here after checkout and a redirect carries no Authorization header. The reference is a UUID. Idempotent — a second call returns the existing payment and ticket rather than issuing a duplicate.",
        security: [],
        parameters: [
          {
            name: "reference",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "evt-1a09a45c-a216-43f0-bd5d-60f46bd44472",
          },
        ],
        responses: {
          200: okResponse("Already verified — existing payment and ticket"),
          201: okResponse("Verified — payment, ticket and QR code"),
          400: errorResponse("Payment not successful, or amount mismatch"),
          404: errorResponse("Payment not found"),
        },
      },
    },

    "/api/v1/tickets/verify": {
      post: {
        tags: ["Tickets"],
        summary: "Scan a ticket at the gate",
        description:
          "Creator only, and only for an event the caller owns. Single use — a scanned ticket returns 409 thereafter.",
        security: bearerAuth,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/VerifyTicketRequest" },
            },
          },
        },
        responses: {
          200: okResponse("Ticket verified"),
          400: errorResponse("Missing token"),
          401: errorResponse("Not authorised"),
          403: errorResponse("Not a creator, or does not own this event"),
          404: errorResponse("Ticket not found"),
          409: errorResponse("Ticket already used"),
        },
      },
    },
    "/api/v1/tickets/my": {
      get: {
        tags: ["Tickets"],
        summary: "Tickets belonging to the caller",
        description: "Eventee only.",
        security: bearerAuth,
        responses: {
          200: okResponse("Tickets returned"),
          401: errorResponse("Not authorised"),
          403: errorResponse("Not an eventee"),
        },
      },
    },

    "/api/v1/reminders": {
      post: {
        tags: ["Reminders"],
        summary: "Set a reminder",
        description:
          "Eventee only, and only for an event the caller holds a ticket for. Creators set reminders by supplying `reminderOffsets` when creating the event.",
        security: bearerAuth,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateReminderRequest" },
            },
          },
        },
        responses: {
          201: okResponse("Reminder set"),
          400: errorResponse("Invalid id, invalid date, or date in the past"),
          401: errorResponse("Not authorised"),
          403: errorResponse("No ticket for this event"),
        },
      },
    },
    "/api/v1/reminders/my": {
      get: {
        tags: ["Reminders"],
        summary: "Reminders belonging to the caller",
        security: bearerAuth,
        responses: {
          200: okResponse("Reminders returned"),
          401: errorResponse("Not authorised"),
        },
      },
    },
    "/api/v1/reminders/{id}": {
      delete: {
        tags: ["Reminders"],
        summary: "Delete one of the caller's reminders",
        security: bearerAuth,
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: okResponse("Reminder deleted"),
          400: errorResponse("Invalid reminder id"),
          401: errorResponse("Not authorised"),
          403: errorResponse("Not the caller's reminder"),
          404: errorResponse("Reminder not found"),
        },
      },
    },

    "/api/v1/analytics/summary": {
      get: {
        tags: ["Analytics"],
        summary: "Totals across all of the caller's events",
        description:
          "Creator only. Total events, tickets sold, attendance, revenue and average attendance rate.",
        security: bearerAuth,
        responses: {
          200: okResponse("Summary returned"),
          401: errorResponse("Not authorised"),
          403: errorResponse("Not a creator"),
        },
      },
    },
    "/api/v1/analytics/{eventId}": {
      get: {
        tags: ["Analytics"],
        summary: "Figures for one event",
        description:
          "Creator only, and only for an event the caller owns. Cached for 60 seconds behind the ownership check.",
        security: bearerAuth,
        parameters: [
          {
            name: "eventId",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: okResponse("Analytics returned"),
          400: errorResponse("Invalid event id"),
          401: errorResponse("Not authorised"),
          403: errorResponse("Does not own this event"),
          404: errorResponse("Event not found"),
        },
      },
    },

    "/api/v1/share/{eventId}": {
      get: {
        tags: ["Share"],
        summary: "Share links for an event",
        description:
          "Public. Returns the event URL plus pre-built links for X, Facebook, WhatsApp and LinkedIn.",
        security: [],
        parameters: [
          {
            name: "eventId",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: okResponse("Share links returned"),
          400: errorResponse("Invalid event id"),
          404: errorResponse("Event not found"),
        },
      },
    },
  },
};

export default swaggerSpec;
