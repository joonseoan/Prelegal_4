import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError, signin } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

const jsonResponse = (status: number, body: unknown) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

describe("request() error handling", () => {
  it("surfaces a string `detail` from an HTTPException", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse(401, { detail: "invalid email or password" }),
      ),
    );

    await expect(signin("a@b.com", "nope")).rejects.toMatchObject({
      status: 401,
      message: "invalid email or password",
    });
  });

  it("surfaces the first message from a list-shaped 422 `detail`", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse(422, {
          detail: [
            {
              loc: ["body", "password"],
              msg: "Value error, password must be at least 8 characters",
              type: "value_error",
            },
          ],
        }),
      ),
    );

    await expect(signin("a@b.com", "short")).rejects.toMatchObject({
      status: 422,
      message: "password must be at least 8 characters",
    });
  });

  it("wraps a network failure as ApiError(0)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("dns")));

    const err = await signin("a@b.com", "whatever").catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(0);
  });
});
