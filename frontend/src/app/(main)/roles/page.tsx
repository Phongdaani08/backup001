"use client";

import React from "react";
import MainLayout from "@/layouts/MainLayout";
import { RoleConfigurationPage } from "@/features/roles/components/RoleConfigurationPage";

export default function RolesRoute() {
  return (
    <MainLayout currentPath="/roles">
      <RoleConfigurationPage />
    </MainLayout>
  );
}
