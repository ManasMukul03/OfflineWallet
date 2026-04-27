import express from "express";
import cors from "cors";
import errorHandler from "./middlewares/error.middleware.js";
import userRoutes from "./routes/user.routes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("API Running");
});

// ✅ Register routes
app.use("/api/v1/users", userRoutes);

// ✅ Error handler should be LAST
app.use(errorHandler);

export default app;