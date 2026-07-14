"use client";

import React from "react";
import MainLayout from "@/layouts/MainLayout";
import { UserManagementPage } from "@/features/users/components/UserManagementPage";

export default function UserManagementRoute() {
  return (
    <MainLayout currentPath="/users">
      <UserManagementPage />
    </MainLayout>
  );
}
