import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import AuthGate from "../../src/AuthGate.jsx";

const reply = (status) => new Response("{}", { status });
const app = <AuthGate><p>the app</p></AuthGate>;
const submit = (password) => {
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
};

afterEach(() => vi.unstubAllGlobals());

describe("AuthGate", () => {
  it("shows the app when the session is valid", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => reply(200)));
    render(app);
    expect(await screen.findByText("the app")).toBeInTheDocument();
  });

  it("shows the app when offline, so saved articles stay readable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    render(app);
    expect(await screen.findByText("the app")).toBeInTheDocument();
  });

  it("asks for a password instead of the app when signed out", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => reply(401)));
    render(app);
    expect(await screen.findByLabelText("Password")).toBeInTheDocument();
    expect(screen.queryByText("the app")).not.toBeInTheDocument();
  });

  it("opens the app after the right password", async () => {
    vi.stubGlobal("fetch", vi.fn(async (_url, opts) =>
      reply(opts?.method === "POST" && JSON.parse(opts.body).password === "right" ? 200 : 401)));
    render(app);
    await screen.findByLabelText("Password");
    submit("right");
    expect(await screen.findByText("the app")).toBeInTheDocument();
  });

  it("explains a wrong password and stays closed", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => reply(401)));
    render(app);
    await screen.findByLabelText("Password");
    submit("wrong");
    expect(await screen.findByRole("alert")).toHaveTextContent(/wrong password/i);
    expect(screen.queryByText("the app")).not.toBeInTheDocument();
  });

  it("names the missing setting when the server has no password", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => reply(503)));
    render(app);
    expect(await screen.findByRole("alert")).toHaveTextContent("APP_PASSWORD");
  });
});
