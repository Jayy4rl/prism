import { afterEach, describe, expect, it, vi } from "vitest";
import { Account, Keypair, rpc, type Transaction } from "@stellar/stellar-sdk";
import { simulateInvocation } from "./soroban";

const CONTRACT_ID = "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM";

afterEach(() => {
  vi.restoreAllMocks();
});

/** Stops at the simulation call, keeping the transaction that was sent. */
function captureSimulation() {
  return vi
    .spyOn(rpc.Server.prototype, "simulateTransaction")
    .mockResolvedValue({ error: "stop here" } as never);
}

describe("simulateInvocation source account (#482)", () => {
  it("uses the chosen address and its sequence number as the source", async () => {
    const address = Keypair.random().publicKey();
    const getAccount = vi
      .spyOn(rpc.Server.prototype, "getAccount")
      .mockResolvedValue(new Account(address, "41"));
    const simulate = captureSimulation();

    await simulateInvocation(CONTRACT_ID, "hello", [], address);

    expect(getAccount).toHaveBeenCalledWith(address);
    const tx = simulate.mock.calls[0]![0] as Transaction;
    expect(tx.source).toBe(address);
    expect(tx.sequence).toBe("42");
  });

  it("uses a random account when none is chosen", async () => {
    const getAccount = vi.spyOn(rpc.Server.prototype, "getAccount");
    const simulate = captureSimulation();

    await simulateInvocation(CONTRACT_ID, "hello", []);

    expect(getAccount).not.toHaveBeenCalled();
    expect((simulate.mock.calls[0]![0] as Transaction).sequence).toBe("1");
  });

  it("rejects an address that is not an account", async () => {
    const simulate = captureSimulation();
    const result = await simulateInvocation(CONTRACT_ID, "hello", [], "nope");
    expect(result).toEqual({ success: false, error: "Invalid source account address" });
    expect(simulate).not.toHaveBeenCalled();
  });
});
