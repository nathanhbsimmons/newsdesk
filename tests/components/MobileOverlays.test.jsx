import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { NoticeBar } from "../../src/MobileOverlays.jsx";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
const advance = (ms) => act(() => { vi.advanceTimersByTime(ms); });

describe("NoticeBar", () => {
  it("announces the message and has no Undo without an undo action", () => {
    render(<NoticeBar notice={{ id: 1, message: "Saved" }} onClose={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
    expect(screen.queryByText("Undo")).not.toBeInTheDocument();
  });

  it("undoes, then closes", () => {
    const order = [];
    render(<NoticeBar notice={{ id: 1, message: "Dismissed", onUndo: () => order.push("undo") }}
      onClose={() => order.push("close")} />);
    fireEvent.click(screen.getByText("Undo"));
    expect(order).toEqual(["undo", "close"]);
  });

  it("closes itself after 5 seconds", () => {
    const onClose = vi.fn();
    render(<NoticeBar notice={{ id: 1, message: "Dismissed" }} onClose={onClose} />);
    advance(4999);
    expect(onClose).not.toHaveBeenCalled();
    advance(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("restarts the countdown for a new notice", () => {
    const onClose = vi.fn();
    const { rerender } = render(<NoticeBar notice={{ id: 1, message: "Dismissed" }} onClose={onClose} />);
    advance(4000);
    rerender(<NoticeBar notice={{ id: 2, message: "Dismissed" }} onClose={onClose} />);
    advance(4000);
    expect(onClose).not.toHaveBeenCalled();
    advance(1000);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
