import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const email = "team@gmail.com";
const password = "team1234";
const name = "UniSwap Team";

async function main() {
  await mongoose.connect(process.env.MONGO_URI!);
  const col = mongoose.connection.db!.collection("users");
  const hash = await bcrypt.hash(password, 12);
  const existing = await col.findOne({ email });

  if (existing) {
    await col.updateOne(
      { email },
      { $set: { role: "admin", password: hash, name, isBlocked: false } },
    );
    console.log("UPDATED existing user to admin");
  } else {
    await col.insertOne({
      name,
      email,
      password: hash,
      role: "admin",
      isBlocked: false,
      tokenVersion: 0,
      faculty: "Engineering",
      department: "CS",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log("CREATED new admin user");
  }

  const check = await col.findOne(
    { email },
    { projection: { email: 1, role: 1, name: 1 } },
  );
  console.log(check);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});