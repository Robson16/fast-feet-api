import { TransactionManager } from "@/core/repositories/transaction-manager";

export class InMemoryTransactionManager implements TransactionManager {
  async run<T>(callback: () => Promise<T>): Promise<T> {
    return callback();
  }
}
