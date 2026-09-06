import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { deleteDocument, fetchMe, listDocuments } from "@/lib/api";
import { AuthProvider } from "@/lib/auth";
import DocumentsPage from "./page";

const { push, replace } = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace, prefetch: vi.fn() }),
}));

vi.mock("@/lib/api", () => ({
  signin: vi.fn(),
  signup: vi.fn(),
  signout: vi.fn(),
  fetchMe: vi.fn(),
  listDocuments: vi.fn(),
  deleteDocument: vi.fn(),
}));

const renderPage = () =>
  render(
    <AuthProvider>
      <DocumentsPage />
    </AuthProvider>,
  );

const signedIn = () => {
  window.localStorage.setItem("prelegal.token", "tok");
  vi.mocked(fetchMe).mockResolvedValue({ id: 1, email: "casey@example.com" });
};

beforeEach(() => {
  window.localStorage.clear();
});

describe("documents page", () => {
  it("redirects to sign in when there is no session", async () => {
    renderPage();
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/signin?next=/documents"),
    );
  });

  it("lists saved documents with their type and date", async () => {
    signedIn();
    vi.mocked(listDocuments).mockResolvedValue([
      {
        id: 7,
        docId: "sla",
        title: "Acme / Globex SLA",
        createdAt: "2020-06-15 12:00:00",
        updatedAt: "2026-06-15 12:00:00",
      },
    ]);
    renderPage();

    expect(
      await screen.findByRole("button", { name: "Acme / Globex SLA" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Service Level Agreement")).toBeInTheDocument();
    // The row shows the last-updated date, not the creation date.
    expect(screen.getByText(/2026/)).toBeInTheDocument();
    expect(screen.queryByText(/2020/)).not.toBeInTheDocument();
  });

  it("shows an empty state with a path into the drafter", async () => {
    signedIn();
    vi.mocked(listDocuments).mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText(/no documents yet/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /start drafting/i }),
    ).toHaveAttribute("href", "/draft");
  });

  it("deletes a document and refreshes the list", async () => {
    signedIn();
    vi.mocked(listDocuments)
      .mockResolvedValueOnce([
        {
          id: 7,
          docId: "mutual-nda",
          title: "Acme NDA",
          createdAt: "2026-09-01 12:00:00",
          updatedAt: "2026-09-01 12:00:00",
        },
      ])
      .mockResolvedValueOnce([]);
    vi.mocked(deleteDocument).mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole("button", { name: "Acme NDA" });
    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(vi.mocked(deleteDocument)).toHaveBeenCalledWith("tok", 7);
    await waitFor(() =>
      expect(screen.getByText(/no documents yet/i)).toBeInTheDocument(),
    );
  });
});
