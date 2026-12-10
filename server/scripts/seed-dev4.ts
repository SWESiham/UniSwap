/**
 * Dev 4 — dummy data for full-cycle testing (requests, offers, chat).
 * Idempotent: safe to run multiple times.
 *
 * Usage: cd server && npx tsx scripts/seed-dev4.ts
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Category from "../src/models/Category";
import User from "../src/models/User";
import Listing from "../src/models/Listing";
import Request from "../src/models/Request";

const PASSWORD = "Dev4Test123!";

const USERS = {
  requester: {
    name: "Dev4 Requester",
    email: "dev4-requester@test.local",
  },
  seller: {
    name: "Dev4 Seller",
    email: "dev4-seller@test.local",
  },
} as const;

const CATEGORIES = [
  {
    name: "Books & Textbooks",
    description: "Course books, notes, and study materials",
  },
  {
    name: "Calculators & Electronics",
    description: "Calculators, cables, and campus gadgets",
  },
  {
    name: "Lab & Engineering",
    description: "Tools and equipment for engineering students",
  },
] as const;

async function upsertUser(data: { name: string; email: string }) {
  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const existing = await User.findOne({ email: data.email });
  if (existing) {
    return existing;
  }
  return User.create({
    name: data.name,
    email: data.email,
    password: passwordHash,
    role: "user",
    isBlocked: false,
    faculty: "Engineering",
    department: "Computer Science",
  });
}

async function upsertCategory(data: { name: string; description: string }) {
  const existing = await Category.findOne({ name: data.name });
  if (existing) {
    if (!existing.isActive) {
      existing.isActive = true;
      await existing.save();
    }
    return existing;
  }
  return Category.create({ ...data, isActive: true });
}

async function upsertListing(params: {
  sellerId: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  price: number;
}) {
  const existing = await Listing.findOne({
    seller: params.sellerId,
    title: params.title,
  });
  if (existing) {
    existing.approvalStatus = "approved";
    existing.isApproved = true;
    existing.status = "active";
    existing.isSold = false;
    existing.category = params.categoryId;
    existing.price = params.price;
    await existing.save();
    return existing;
  }
  return Listing.create({
    seller: params.sellerId,
    title: params.title,
    description: params.description,
    category: params.categoryId,
    price: params.price,
    condition: "good",
    images: [],
    isApproved: true,
    approvalStatus: "approved",
    status: "active",
    type: "sell",
    isSold: false,
    faculty: "Engineering",
    pContact: "chat",
  });
}

async function upsertSampleRequest(params: {
  userId: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  budget: number;
}) {
  const existing = await Request.findOne({
    user: params.userId,
    title: params.title,
  });
  if (existing) {
    if (existing.status !== "open") {
      existing.status = "open";
      await existing.save();
    }
    return existing;
  }
  return Request.create({
    user: params.userId,
    category: params.categoryId,
    title: params.title,
    description: params.description,
    budget: params.budget,
    faculty: "Engineering",
    status: "open",
    offersCount: 0,
  });
}

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error("MONGO_URI missing in server/.env");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("Connected to:", mongoose.connection.db?.databaseName);

  const requester = await upsertUser(USERS.requester);
  const seller = await upsertUser(USERS.seller);

  const cats = [];
  for (const c of CATEGORIES) {
    cats.push(await upsertCategory(c));
  }
  const books = cats[0]!;
  const calc = cats[1]!;

  const listings = await Promise.all([
    upsertListing({
      sellerId: seller._id,
      categoryId: books._id,
      title: "Calculus Early Transcendentals (8th Ed.)",
      description: "Used calculus textbook. Clean pages, no missing chapters.",
      price: 180,
    }),
    upsertListing({
      sellerId: seller._id,
      categoryId: books._id,
      title: "Engineering Physics Volume 1",
      description: "Faculty course book, minor cover wear.",
      price: 120,
    }),
    upsertListing({
      sellerId: seller._id,
      categoryId: calc._id,
      title: "Casio fx-991ES Plus Calculator",
      description: "Approved model for exams. Works perfectly.",
      price: 350,
    }),
  ]);

  const sampleRequest = await upsertSampleRequest({
    userId: requester._id,
    categoryId: books._id,
    title: "Need Calculus textbook for Spring",
    description:
      "Looking for Calculus Early Transcendentals or similar. Prefer good condition, campus pickup.",
    budget: 200,
  });

  console.log("\n=== Dev 4 seed complete ===\n");
  console.log("Test accounts (password for both):", PASSWORD);
  console.log("");
  console.log("| Role      | Email                        | Use for                    |");
  console.log("|-----------|------------------------------|----------------------------|");
  console.log("| Requester | dev4-requester@test.local    | Post / accept offers       |");
  console.log("| Seller    | dev4-seller@test.local       | I have this + chat         |");
  console.log("");
  console.log("Categories:", cats.map((c) => c.name).join(", "));
  console.log("Listings (approved):", listings.length);
  console.log("Open sample request:", sampleRequest.title);
  console.log("");
  console.log("Quick test:");
  console.log("1. Login as seller → open request → I have this → pick a book listing → chat");
  console.log("2. Login as requester → accept offer → request becomes fulfilled");
  console.log("");

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});