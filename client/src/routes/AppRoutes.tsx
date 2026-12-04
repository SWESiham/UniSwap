import { Route, Routes } from "react-router-dom";
import { AddItem } from "../pages/listings/AddItem";
import { Login } from "../pages/auth/Login";
import { Register } from "../pages/auth/Register";
import { ForgotPassword } from "../pages/auth/ForgotPassword";
import { ResetPassword } from "../pages/auth/ResetPassword";
import { MainLayout } from "../layouts/MainLayout";
import { Home } from "../pages/marketplace/Home";
import ProductDetails from "../pages/listings/ProductDetails";

export const AppRoutes = () => {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />}></Route>
          <Route path="/add-item" element={<AddItem />} />
          <Route path="/product/:id" element={<ProductDetails />} />
        </Route>
      </Routes>
    </>
  );
};
