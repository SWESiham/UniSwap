import express from "express";
import cors from "cors";
import path from "path";
import aiRoutes from "./routes/ai.routes";
import categoryRoute from './routes/category.routes'
import { errorHandler } from "./middlewares/error.middleware.js";
import { routerMarketplaces } from "./routes/marketplace.routes.js";
import userRoutes from "./routes/user.routes";
import {routerFavorite} from "./routes/favorite.routes.js";
import listingRoutes from "./routes/listing.routes";
import authRoutes from './routes/auth.routes';
import adminRoutes from "./routes/admin.routes";
import reportRoutes from "./routes/report.routes";
import requestRoutes from "./routes/request.routes";
import offerRoutes from "./routes/offer.routes";
import conversationRoutes from "./routes/conversation.routes";
import { notFoundHandler } from "./middlewares/notFound.middleware";
const app = express();
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use("/uploads", express.static(path.join(__dirname, "./../uploads/")));
app.use('/api/users', userRoutes)
app.use('/api/auth', authRoutes);
app.use("/api/ai", aiRoutes);
app.use('/api/categories', categoryRoute);
app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/listings", routerMarketplaces);
app.use('/api/listings', listingRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/offers", offerRoutes);
app.use("/api/conversations", conversationRoutes);
app.use(["/favorites", "/api/favorites"], routerFavorite);
app.use("/api/admin", adminRoutes);
app.use("/admin", adminRoutes);
app.use("/api/reports", reportRoutes);
app.use("/reports", reportRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
