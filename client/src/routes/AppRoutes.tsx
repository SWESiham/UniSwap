import { Route, Routes } from "react-router-dom";

import { AddItem } from "../pages/listings/AddItem";
import { Login } from "../pages/auth/Login";
import { Register } from "../pages/auth/Register";
import { ForgotPassword } from "../pages/auth/ForgotPassword";
import { ResetPassword } from "../pages/auth/ResetPassword";
import { AdminLogin } from "../pages/auth/AdminLogin";

import { MainLayout } from "../layouts/MainLayout";
import { AdminLayout } from "../layouts/AdminLayout";
import { AdminRoute } from "./AdminRoute";
import { AccountRoute } from "./AccountRoute";
import { Profile } from "../pages/profile/Profile";
import { EditProfile } from "../pages/profile/EditProfile";
import { Settings } from "../pages/profile/Settings";
import { Dashboard } from "../pages/profile/Dashboard";

import Home from "../pages/marketplace/Home";
import About from "../pages/marketplace/About";
import Browse from "../pages/marketplace/Browse";
import ProductDetails from "../pages/listings/ProductDetails";
import { AdminDashboard } from "../pages/admin/AdminDashboard";
import { UsersManagement } from "../pages/admin/UsersManagement";
import { ListingsModeration } from "../pages/admin/ListingsModeration";
import { ReportsManagement } from "../pages/admin/ReportsManagement";
import { CategoriesManagement } from "../pages/admin/CategoriesManagement";
import { AdminActivity } from "../pages/admin/AdminActivity";
import RequestsBoard from "../pages/requests/RequestsBoard";
import RequestForm from "../pages/requests/RequestForm";
import RequestDetails from "../pages/requests/RequestDetails";
import MyRequests from "../pages/requests/MyRequests";
import MessagesList from "../pages/chat/MessagesList";
import ChatThread from "../pages/chat/ChatThread";

export const AppRoutes = () => {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        
        <Route element={<MainLayout />}>
          <Route element={<AccountRoute />}>
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/edit" element={<EditProfile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Route>
          <Route path="/" element={<Home />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/about" element={<About />} />
          <Route path="/add-item" element={<AddItem />} />
          <Route path="/edit-item/:id" element={<AddItem />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/requests" element={<RequestsBoard />} />
          <Route path="/requests/new" element={<RequestForm />} />
          <Route path="/requests/mine" element={<MyRequests />} />
          <Route path="/requests/:id/edit" element={<RequestForm />} />
          <Route path="/requests/:id" element={<RequestDetails />} />
          <Route path="/chat" element={<MessagesList />}>
            <Route path=":conversationId" element={<ChatThread />} />
          </Route>
        </Route>

        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<UsersManagement />} />
            <Route path="listings" element={<ListingsModeration />} />
            <Route path="reports" element={<ReportsManagement />} />
            <Route path="categories" element={<CategoriesManagement />} />
            <Route path="activity" element={<AdminActivity />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
};
