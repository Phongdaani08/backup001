'use client'

import { useState } from "react"
import { useSession } from "@/features/auth/components/SessionProvider"
import { useTranslations } from "next-intl"
import {
  Modal,
  Menu,
  Select,
  Input,
  InputNumber,
  Checkbox,
  Button,
  Typography,
  ConfigProvider,
} from "antd"
import {
  SettingOutlined,
  DesktopOutlined,
  BellOutlined,
  CalendarOutlined,
  DatabaseOutlined,
  SafetyOutlined,
  LockOutlined,
  UserOutlined,
  CloseOutlined,
  ReloadOutlined,
} from "@ant-design/icons"
import styles from "./SettingsModal.module.css"

const { Text } = Typography

type TabKey =
  | "general"
  | "display"
  | "notifications"
  | "schedule"
  | "storage"
  | "safety"
  | "security"
  | "account"

// menuItems is built inside the component with t() so language switches apply
const menuItemKeys = [
  { key: "general", icon: <SettingOutlined /> },
  { key: "display", icon: <DesktopOutlined /> },
  { key: "notifications", icon: <BellOutlined /> },
  { key: "schedule", icon: <CalendarOutlined /> },
  { key: "storage", icon: <DatabaseOutlined /> },
  { key: "safety", icon: <SafetyOutlined /> },
  { key: "security", icon: <LockOutlined /> },
  { key: "account", icon: <UserOutlined /> },
]

/** A checkbox row: bold label on top, muted description below. */
function CheckboxRow({
  label,
  description,
  defaultChecked,
}: {
  label: string
  description: string
  defaultChecked?: boolean
}) {
  return (
    <Checkbox
      defaultChecked={defaultChecked}
      className={styles.checkboxRow}
    >
      <div className={styles.checkboxContent}>
        <div className={styles.checkboxLabel}>
          {label}
        </div>
        <div className={styles.checkboxDescription}>
          {description}
        </div>
      </div>
    </Checkbox>
  )
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.fieldLabel}>
      {children}
    </div>
  )
}

function HelpText({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.helpText}>
      {children}
    </div>
  )
}

function GeneralPanel({ t }: { t: ReturnType<typeof useTranslations<'settings'>> }) {
  const g = (k: string) => t(`general.${k}` as Parameters<typeof t>[0]);
  return (
    <div>
      <h2 className={styles.panelTitle}>{g('title')}</h2>

      <div className={styles.formGroup}>
        <FieldLabel>{g('themeLabel')}</FieldLabel>
        <Select
          defaultValue="system"
          className={styles.fullWidth}
          options={[
            { value: "system", label: g('themeSystem') },
            { value: "light", label: g('themeLight') },
            { value: "dark", label: g('themeDark') },
          ]}
        />
        <HelpText>{g('themeHelp')}</HelpText>
      </div>

      <div className={styles.formGroup}>
        <FieldLabel>{g('apiKeyLabel')}</FieldLabel>
        <Input.Password placeholder={g('apiKeyPlaceholder')} defaultValue="secretapikey123" />
        <HelpText>{g('apiKeyHelp')}</HelpText>
      </div>

      <div className={styles.formGroup}>
        <FieldLabel>{g('systemMessageLabel')}</FieldLabel>
        <Input.TextArea rows={4} />
        <HelpText>{g('systemMessageHelp')}</HelpText>
      </div>

      <CheckboxRow label={g('showSystemMessage')} description={g('showSystemMessageDesc')} defaultChecked />

      <div className={styles.formGroup}>
        <FieldLabel>{g('pasteLengthLabel')}</FieldLabel>
        <InputNumber defaultValue={2500} min={0} className={styles.fullWidth} />
        <HelpText>{g('pasteLengthHelp')}</HelpText>
      </div>

      <CheckboxRow label={g('sendOnEnter')} description={g('sendOnEnterDesc')} defaultChecked />
      <CheckboxRow label={g('copyAsPlainText')} description={g('copyAsPlainTextDesc')} />
      <CheckboxRow label={g('enableContinue')} description={g('enableContinueDesc')} />
      <CheckboxRow label={g('forcePdf')} description={g('forcePdfDesc')} />
      <CheckboxRow label={g('confirmTitleChange')} description={g('confirmTitleChangeDesc')} />
    </div>
  )
}

function DisplayPanel({ t }: { t: ReturnType<typeof useTranslations<'settings'>> }) {
  const d = (k: string) => t(`display.${k}` as Parameters<typeof t>[0]);
  return (
    <div>
      <h2 className={styles.panelTitle}>{d('title')}</h2>
      <CheckboxRow label={d('showStats')} description={d('showStatsDesc')} defaultChecked />
      <CheckboxRow label={d('showThought')} description={d('showThoughtDesc')} defaultChecked />
      <CheckboxRow label={d('showToolCall')} description={d('showToolCallDesc')} />
      <CheckboxRow label={d('keepStats')} description={d('keepStatsDesc')} />
      <CheckboxRow label={d('renderUserMarkdown')} description={d('renderUserMarkdownDesc')} />
      <CheckboxRow label={d('renderThinkingMarkdown')} description={d('renderThinkingMarkdownDesc')} defaultChecked />
      <CheckboxRow label={d('fullHeightCode')} description={d('fullHeightCodeDesc')} />
      <CheckboxRow label={d('disableScroll')} description={d('disableScrollDesc')} />
      <CheckboxRow label={d('alwaysShowSidebar')} description={d('alwaysShowSidebarDesc')} />
      <CheckboxRow label={d('showRawModel')} description={d('showRawModelDesc')} />
      <CheckboxRow label={d('showQuantization')} description={d('showQuantizationDesc')} defaultChecked />
      <CheckboxRow label={d('showModelTags')} description={d('showModelTagsDesc')} defaultChecked />
      <CheckboxRow label={d('showAgenticTurns')} description={d('showAgenticTurnsDesc')} />
      <CheckboxRow label={d('showBuildVersion')} description={d('showBuildVersionDesc')} />
    </div>
  )
}

function PlaceholderPanel({ title, t }: { title: string; t: ReturnType<typeof useTranslations<'settings'>> }) {
  return (
    <div>
      <h2 className={styles.panelTitle}>{title}</h2>
      <Text type="secondary">{t('placeholder', { title })}</Text>
    </div>
  )
}

function AccountPanel({ t }: { t: ReturnType<typeof useTranslations<'settings'>> }) {
  const { user, logout } = useSession();
  const userName = user?.name || user?.email?.split('@')[0] || 'User';
  const userEmail = user?.email || '';

  return (
    <div>
      <h2 className={styles.panelTitle}>{t('account.title')}</h2>
      <div className={styles.formGroup}>
        <FieldLabel>{t('account.userProfile')}</FieldLabel>
        <div className={styles.accountProfile}>
          <div className={styles.accountAvatar}>
            {userName.substring(0, 2).toUpperCase()}
          </div>
          <div>
            <div className={styles.accountName}>{userName}</div>
            <div className={styles.accountEmail}>{userEmail}</div>
          </div>
        </div>
      </div>

      <div className={styles.signOutWrapper}>
        <Button
          danger
          type="primary"
          onClick={() => void logout()}
          className={styles.signOutButton}
        >
          {t('account.signOut')}
        </Button>
      </div>
    </div>
  )
}

export default function SettingsModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [active, setActive] = useState<TabKey>("general")
  const t = useTranslations('settings')

  const menuItems = menuItemKeys.map((item) => ({
    ...item,
    label: t(`menu.${item.key}` as Parameters<typeof t>[0]),
  }))

  const renderPanel = () => {
    switch (active) {
      case "general":
        return <GeneralPanel t={t} />
      case "display":
        return <DisplayPanel t={t} />
      case "notifications":
        return <PlaceholderPanel title={t('menu.notifications')} t={t} />
      case "schedule":
        return <PlaceholderPanel title={t('menu.schedule')} t={t} />
      case "storage":
        return <PlaceholderPanel title={t('menu.storage')} t={t} />
      case "safety":
        return <PlaceholderPanel title={t('menu.safety')} t={t} />
      case "security":
        return <PlaceholderPanel title={t('menu.security')} t={t} />
      case "account":
        return <AccountPanel t={t} />
    }
  }

  return (
    <ConfigProvider
      theme={{
        components: {
          Menu: {
            itemBg: "#ffffff",
            itemSelectedBg: "#e6f4ff",
            itemSelectedColor: "#1677ff",
            colorText: "rgba(0, 0, 0, 0.88)",
            itemHoverBg: "rgba(0, 0, 0, 0.04)",
            itemHoverColor: "rgba(0, 0, 0, 0.88)",
            colorItemBgActive: "#e6f4ff",
          },
        },
      }}
    >
      <Modal
        open={open}
        onCancel={onClose}
        footer={null}
        closable={false}
        width={720}
        centered
        styles={{
          wrapper: { padding: 0, overflow: "hidden", borderRadius: 12 },
          body: { padding: 0 },
        }}
      >
        {/* close button */}
        <Button
          type="text"
          icon={<CloseOutlined />}
          onClick={onClose}
          className={styles.closeButton}
        />

        <div className={styles.modalWrapper}>
          {/* Sidebar */}
          <div className={styles.modalSidebar}>
            <Menu
              mode="inline"
              selectedKeys={[active]}
              onClick={(e) => setActive(e.key as TabKey)}
              items={menuItems}
              className={styles.menuNoBorder}
            />
          </div>

          {/* Content */}
          <div className={styles.modalContentArea}>
            <div className={styles.modalBody}>
              {renderPanel()}
            </div>

            {/* Footer */}
            <div className={styles.modalFooter}>
              <Button icon={<ReloadOutlined />}>{t('resetDefault')}</Button>
              <Button
                type="primary"
                className={styles.saveButton}
                onClick={onClose}
              >
                {t('saveSettings')}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </ConfigProvider>
  )
}
