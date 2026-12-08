import { vi } from "vitest";

type Listener = (event: { data?: string }) => void;

// A WebSocket that opens at once and answers each message it's sent with the events `reply` returns
export class FakeWebSocket {
  static sockets: FakeWebSocket[] = [];

  sent: Record<string, unknown>[] = [];
  closed = false;
  private listeners: Record<string, Listener[]> = {};

  constructor(
    public url: string,
    public protocols: string[],
    private reply: (message: Record<string, unknown>) => Record<string, unknown>[] | "close",
  ) {
    FakeWebSocket.sockets.push(this);
    setTimeout(() => this.emit("open", {}));
  }

  addEventListener(type: string, listener: Listener) {
    (this.listeners[type] ??= []).push(listener);
  }

  send(data: string) {
    const message = JSON.parse(data);
    this.sent.push(message);
    const answer = this.reply(message);
    setTimeout(() => {
      if (answer === "close") this.emit("close", {});
      else answer.forEach((event) => this.emit("message", { data: JSON.stringify(event) }));
    });
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    setTimeout(() => this.emit("close", {}));
  }

  private emit(type: string, event: { data?: string }) {
    if (this.closed && type !== "close") return;
    this.listeners[type]?.forEach((listener) => listener(event));
  }
}

export function stubWebSocket(reply: ConstructorParameters<typeof FakeWebSocket>[2]) {
  FakeWebSocket.sockets = [];
  vi.stubGlobal(
    "WebSocket",
    class extends FakeWebSocket {
      constructor(url: string, protocols: string[]) {
        super(url, protocols, reply);
      }
    },
  );
  return FakeWebSocket.sockets;
}
