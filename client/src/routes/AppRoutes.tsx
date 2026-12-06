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

import Home from "../pages/marketplace/Home";
import Browse from "../pages/marketplace/Browse";
import ProductDetails from "../pages/listings/ProductDetails";
import { AdminDashboard } from "../pages/admin/AdminDashboard";
import { UsersManagement } from "../pages/admin/UsersManagement";
import { ListingsModeration } from "../pages/admin/ListingsModeration";
import { ReportsManagement } from "../pages/admin/ReportsManagement";
import { CategoriesManagement } from "../pages/admin/CategoriesManagement";
import { AdminActivity } from "../pages/admin/AdminActivity";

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
          <Route path="/" element={<Home />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/add-item" element={<AddItem />} />
          <Route path="/edit-item/:id" element={<AddItem />} />
          <Route path="/product/:id" element={<ProductDetails />} />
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