import mongoose from "mongoose";

// Every query made inside runInTransaction joins the transaction by itself, with no session to pass around.
mongoose.set("transactionAsyncLocalStorage", true);

// All writes in `work` are saved together or not at all, even if the server dies halfway.
// MongoDB re-runs `work` after a write conflict, so it must only touch the database, one query at a time.
export const runInTransaction = <T>(work: () => Promise<T>): Promise<T> => mongoose.connection.transaction(work) as Promise<T>;
