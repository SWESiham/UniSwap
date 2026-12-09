// HTTP integration smoke test for DEV 5 Admin & Moderation routes (in-memory Mongoose stubs).
require("dotenv").config({ quiet: true });
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

process.env.JWT_SECRET = process.env.JWT_SECRET || "dev5-local-test-secret";

const User = require("../src/models/User.ts").default;
const Listing = require("../src/models/Listing.ts").default;
const Category = require("../src/models/Category.ts").default;
const Report = require("../src/models/Report.ts").default;
const AdminActivity = require("../src/models/AdminActivity.ts").default;
const { createToken } = require("../src/utils/jwt.ts");
const app = require("../src/app.ts").default;

const adminId = new mongoose.Types.ObjectId().toString();
const secondAdminId = new mongoose.Types.ObjectId().toString();
const studentId = new mongoose.Types.ObjectId().toString();
const listingId = new mongoose.Types.ObjectId().toString();
const missingId = new mongoose.Types.ObjectId().toString();
const categoryId = new mongoose.Types.ObjectId().toString();
const reportId = new mongoose.Types.ObjectId().toString();

const adminUser = {
  _id: adminId,
  name: "Admin User",
  email: "admin@uniswap.edu",
  role: "admin",
  isBlocked: false,
  tokenVersion: 0,
};

const secondAdminUser = {
  _id: secondAdminId,
  name: "Second Admin",
  email: "admin2@uniswap.edu",
  role: "admin",
  isBlocked: false,
  tokenVersion: 0,
};

const studentUser = {
  _id: studentId,
  name: "Student User",
  email: "student@uniswap.edu",
  faculty: "Engineering",
  department: "Computer",
  role: "user",
  isBlocked: false,
  tokenVersion: 0,
  createdAt: new Date(),
};

const makeChain = (value) => ({
  select: () => makeChain(value),
  sort: () => makeChain(value),
  skip: () => makeChain(value),
  limit: () => makeChain(value),
  populate: () => makeChain(value),
  lean: async () => value,
  then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
});

User.findById = (id) =>
  makeChain(
    String(id) === adminId
      ? adminUser
      : String(id) === secondAdminId
        ? secondAdminUser
        : String(id) === studentId
          ? studentUser
          : null
  );

User.findByIdAndUpdate = (id, update) => ({
  select: async () => {
    if (String(id) !== studentId) return null;
    if (update?.$set?.isBlocked !== undefined) {
      studentUser.isBlocked = update.$set.isBlocked;
    }
    return { ...studentUser };
  },
});

User.countDocuments = async () => 2;
User.find = () => makeChain([{ ...studentUser }]);
User.aggregate = async () => [];

Listing.countDocuments = async () => 1;
Listing.find = () => makeChain([]);
Listing.findById = (id) => ({
  select: async () =>
    String(id) === listingId ? { _id: listingId, seller: adminId } : null,
});
Listing.aggregate = async () => [];
Listing.findByIdAndUpdate = (id, update) => {
  const doc =
    String(id) === listingId
      ? {
        _id: listingId,
        title: "Casio Calculator",
        price: 450,
        isApproved: update.$set.isApproved,
        approvalStatus: update.$set.approvalStatus,
        rejectionReason: update.$set.rejectionReason,
      }
      : null;
  return makeChain(doc);
};

Category.countDocuments = async () => 1;
Category.find = () =>
  makeChain([
    {
      _id: categoryId,
      name: "Books",
      description: "University textbooks",
      isActive: true,
    },
  ]);
Category.findOne = async () => null;
Category.create = async (data) => ({
  _id: categoryId,
  ...data,
  toObject() {
    return { _id: categoryId, ...data };
  },
});
Category.findByIdAndUpdate = (id, update) =>
  makeChain(
    String(id) === categoryId
      ? { _id: categoryId, name: "Books", description: "Updated", isActive: true, ...update.$set }
      : null
  );
Category.findByIdAndDelete = async (id) =>
  String(id) === categoryId ? { _id: categoryId, name: "Books" } : null;

Report.countDocuments = async () => 1;
Report.find = () => makeChain([]);
Report.findOne = async () => null;
Report.create = async (data) => ({ _id: reportId, ...data });
Report.aggregate = async () => [];
Report.findByIdAndUpdate = (id, update) =>
  makeChain(
    String(id) === reportId
      ? { _id: reportId, status: update.$set.status, resolutionNotes: update.$set.resolutionNotes }
      : null
  );

const loggedActions = [];
AdminActivity.create = async (data) => {
  const doc = { _id: new mongoose.Types.ObjectId().toString(), ...data, createdAt: new Date() };
  loggedActions.push(doc);
  return doc;
};
AdminActivity.find = () => makeChain(loggedActions);
AdminActivity.countDocuments = async () => loggedActions.length;

let server;
(async () => {
  try {
    server = app.listen(0, "127.0.0.1");
    await new Promise((r) => server.once("listening", r));
    const base = `http://127.0.0.1:${server.address().port}`;

    const req = async (path, method = "GET", body, token, expectedStatus = 200) => {
      const res = await fetch(`${base}${path}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
      const data = await res.json();
      assert.equal(
        res.status,
        expectedStatus,
        `${method} ${path} -> ${res.status}: ${JSON.stringify(data)}`
      );
      return data;
    };

    const adminToken = createToken(adminId, 0);
    const studentToken = createToken(studentId, 0);

    // 1. Unauthenticated -> 401
    await req("/api/admin/stats", "GET", undefined, undefined, 401);
    await req("/admin/stats", "GET", undefined, undefined, 401);
    await req("/api/reports", "POST", {}, undefined, 401);

    // 2. Non-admin -> 403
    await req("/api/admin/stats", "GET", undefined, studentToken, 403);
    await req(`/admin/users/${studentId}/block`, "PATCH", {}, studentToken, 403);

    // 3. Stats (/api/admin and /admin)
    const stats = await req("/api/admin/stats", "GET", undefined, adminToken, 200);
    assert.ok(stats.summary);
    assert.equal(stats.weeklyTrends.length, 7);
    assert.ok(Array.isArray(stats.recentActivity.adminActions));
    await req("/admin/stats", "GET", undefined, adminToken, 200);

    // 4. Users list + details + invalid/not-found IDs + self/admin-block guard + block/unblock + blocked token check
    const usersRes = await req("/api/admin/users", "GET", undefined, adminToken, 200);
    assert.equal(usersRes.users.length, 1);
    const detailsRes = await req(`/api/admin/users/${studentId}`, "GET", undefined, adminToken, 200);
    assert.equal(detailsRes.user.email, "student@uniswap.edu");
    await req("/api/admin/users/not-an-id", "GET", undefined, adminToken, 400);
    await req(`/api/admin/users/${missingId}`, "GET", undefined, adminToken, 404);
    await req(`/api/admin/users/${adminId}/block`, "PATCH", {}, adminToken, 400);
    await req(`/api/admin/users/${secondAdminId}/block`, "PATCH", {}, adminToken, 403);
    const blocked = await req(`/api/admin/users/${studentId}/block`, "PATCH", { reason: "Spam" }, adminToken, 200);
    assert.equal(blocked.user.isBlocked, true);
    // Blocked user is immediately rejected across protected routes (reports & listings)
    await req(
      "/api/reports",
      "POST",
      { targetType: "listing", target: listingId, reason: "spam_scam" },
      studentToken,
      403
    );
    await req("/api/listings", "POST", {}, studentToken, 403);
    const unblocked = await req(`/api/admin/users/${studentId}/unblock`, "PATCH", undefined, adminToken, 200);
    assert.equal(unblocked.user.isBlocked, false);

    // 5. Listings moderation
    await req("/api/admin/listings?approvalStatus=pending", "GET", undefined, adminToken, 200);
    await req("/api/admin/listings/bad-id/approve", "PATCH", undefined, adminToken, 400);
    await req(`/api/admin/listings/${missingId}/approve`, "PATCH", undefined, adminToken, 404);
    const approved = await req(`/api/admin/listings/${listingId}/approve`, "PATCH", undefined, adminToken, 200);
    assert.equal(approved.listing.isApproved, true);
    assert.equal(approved.listing.approvalStatus, "approved");

    await req(`/api/admin/listings/${listingId}/reject`, "PATCH", { reason: "x" }, adminToken, 400);
    const rejected = await req(
      `/api/admin/listings/${listingId}/reject`,
      "PATCH",
      { reason: "Blurry photo" },
      adminToken,
      200
    );
    assert.equal(rejected.listing.isApproved, false);
    assert.equal(rejected.listing.approvalStatus, "rejected");

    // 6. Reports (student submit + self-report + duplicate guard + admin search & resolve)
    await req(
      "/api/reports",
      "POST",
      { targetType: "user", target: studentId, reason: "fake_account" },
      studentToken,
      400
    );
    await req(
      "/api/reports",
      "POST",
      { targetType: "listing", target: listingId, reason: "spam_scam", details: "Duplicate spam" },
      studentToken,
      201
    );
    Report.findOne = async () => ({ _id: reportId });
    await req(
      "/api/reports",
      "POST",
      { targetType: "listing", target: listingId, reason: "spam_scam" },
      studentToken,
      409
    );
    Report.findOne = async () => null;
    await req("/api/admin/reports?search=spam", "GET", undefined, adminToken, 200);
    const resolved = await req(
      `/api/admin/reports/${reportId}`,
      "PATCH",
      { status: "action_taken", resolutionNotes: "Handled" },
      adminToken,
      200
    );
    assert.equal(resolved.report.status, "action_taken");
    const reopened = await req(
      `/api/admin/reports/${reportId}`,
      "PATCH",
      { status: "pending", resolutionNotes: "Reopened for review" },
      adminToken,
      200
    );
    assert.equal(reopened.report.status, "pending");

    // 7. Categories CRUD (duplicate 409, 400 when linked listings exist, 200 when unlinked)
    await req("/api/admin/categories", "GET", undefined, adminToken, 200);
    await req("/api/admin/categories", "POST", { name: "Calculators", description: "Scientific" }, adminToken, 201);
    Category.findOne = async () => ({ _id: categoryId, name: "Calculators" });
    await req("/api/admin/categories", "POST", { name: "Calculators", description: "Duplicate" }, adminToken, 409);
    Category.findOne = async () => null;
    await req(`/api/admin/categories/${categoryId}`, "PATCH", { isActive: false }, adminToken, 200);
    await req(`/api/admin/categories/${categoryId}`, "DELETE", undefined, adminToken, 400);
    Listing.countDocuments = async () => 0;
    await req(`/api/admin/categories/${categoryId}`, "DELETE", undefined, adminToken, 200);

    // 8. Activity audit log
    const activityRes = await req("/api/admin/activity", "GET", undefined, adminToken, 200);
    assert.ok(activityRes.activities.length >= 6);

    // 9. 404 handler
    await req("/api/admin/does-not-exist", "GET", undefined, adminToken, 404);

    console.log("PASS: DEV 5 admin auth, stats, activity log, users/details/block, listings moderation, reports search/resolve, categories CRUD, and 404 verified.");
  } finally {
    if (server) server.close();
  }
})();
