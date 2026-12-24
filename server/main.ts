import { createApp } from "./api";
const app = await createApp();
await app.listen(3100, "127.0.0.1");
