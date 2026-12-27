import { connect, connection } from "mongoose";
import { DB_URI } from "../config/config.service";

export const connectDB = async () => {
    await connect(DB_URI as string, {
        serverSelectionTimeoutMS: 30000
    });

    const { setName, msg } = await connection.db!.admin().command({ hello: 1 });
    if (!setName && msg !== "isdbgrid") {
        throw new Error("MongoDB must run as a replica set because sales use transactions, see \"MongoDB setup\" in README.md");
    }

    console.log(`DB connected successfully 📊`);
};
