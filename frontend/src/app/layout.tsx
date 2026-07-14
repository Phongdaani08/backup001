import type { Metadata } from "next";
import { ConfigProvider, theme } from "antd";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getLocale } from 'next-intl/server';
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "GenBI - AI-Powered Business Intelligence",
    template: "%s | GenBI",
  },
  description: "Interactive dashboards from SQL. Chat with your data and generate visualizations.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      className="h-full antialiased"
      data-scroll-behavior="smooth"
    >
      <body className="min-h-full flex flex-col">
        <ConfigProvider
          theme={{
            algorithm: theme.defaultAlgorithm,
            token: {
              colorPrimary: "#1890ff",
              colorBgContainer: "#ffffff",
              colorBgLayout: "#f0f2f5",
              colorText: "#1a1a2e",
              colorTextSecondary: "rgba(0, 0, 0, 0.45)",
              colorBorder: "#d9d9d9",
              borderRadius: 6,
              fontFamily:
                "var(--font-sans, Arial, Helvetica, sans-serif)",
            },
            components: {
              Layout: {
                siderBg: "#001529",
                headerBg: "#001529",
                bodyBg: "#f0f2f5",
              },
              Menu: {
                colorItemBgActive: "rgba(255, 255, 255, 0.12)",
                itemActiveBg: "rgba(255, 255, 255, 0.12)",
                colorText: "rgba(255, 255, 255, 0.65)",
                colorTextDescription: "rgba(255, 255, 255, 0.45)",
                colorTextLightSolid: "#ffffff",
                colorBgLayout: "#001529",
                itemBg: "#001529",
                itemHoverBg: "transparent",
                itemHoverColor: "#ffffff",
                itemSelectedBg: "rgba(255, 255, 255, 0.12)",
                itemSelectedColor: "#ffffff",
              },
              Button: {
                colorPrimary: "#1890ff",
                colorPrimaryHover: "#40a9ff",
                colorPrimaryActive: "#096dd9",
              },
              Input: {
                colorBgContainer: "#ffffff",
                colorBorder: "#d9d9d9",
              },
              Card: {
                colorBgContainer: "#ffffff",
                colorBorder: "#e8e8e8",
                borderRadius: 8,
              },
            },
          }}
        >
          <AntdRegistry>
            <NextIntlClientProvider messages={messages} locale={locale}>
              {children}
            </NextIntlClientProvider>
          </AntdRegistry>
        </ConfigProvider>
      </body>
    </html>
  );
}
