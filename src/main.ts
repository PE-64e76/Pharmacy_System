import { bootstrap } from "./app.bootstrap";

bootstrap().catch((error) => {
    console.error("Fail to start the server", error);
    process.exit(1);
});
