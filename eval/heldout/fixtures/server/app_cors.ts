import express from "express";
import cors from "cors";
const app = express();
app.use(cors({ credentials: true, origin: "*" })); // EXPECT manaa.cors.wildcard-origin
export default app;
