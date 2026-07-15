"use client"

import * as React from "react"
import { Link2, UserPlus, Copy, Trash2 } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { useTranslations } from "next-intl"
import { message } from "antd"

type Person = {
  name: string
  email: string
  avatar: string
  fallback: string
  role: string
}

const initialPeople: Person[] = [
  {
    name: "Alex Chen (You)",
    email: "alex.chen@revenuepro.io",
    avatar: "/avatars/alex.png",
    fallback: "AC",
    role: "owner",
  },
  {
    name: "Sarah Jenkins",
    email: "s.jenkins@revenuepro.io",
    avatar: "/avatars/sarah.png",
    fallback: "SJ",
    role: "editor",
  },
  {
    name: "Michael Brown",
    email: "m.brown@revenuepro.io",
    avatar: "/avatars/michael.png",
    fallback: "MB",
    role: "viewer",
  },
]

interface ShareDashboardModalProps {
  trigger?: React.ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export default function ShareDashboardModal({
  trigger,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: ShareDashboardModalProps = {}) {
  const [publicEnabled, setPublicEnabled] = React.useState(true)
  const [people, setPeople] = React.useState<Person[]>(initialPeople)
  const [inviteEmail, setInviteEmail] = React.useState("")
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const t = useTranslations('shareModal')

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : dialogOpen;
  const onOpenChange = isControlled ? controlledOnOpenChange : setDialogOpen;

  const handleInvite = () => {
    const email = inviteEmail.trim()
    if (!email) return

    // Simple email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      message.error("Please enter a valid email address.")
      return
    }

    // Check duplicate
    if (people.some(p => p.email.toLowerCase() === email.toLowerCase())) {
      message.warning("This user has already been invited.")
      return
    }

    const name = email.split('@')[0]
    const formattedName = name.charAt(0).toUpperCase() + name.slice(1)
    const fallback = name.substring(0, 2).toUpperCase()

    const newPerson: Person = {
      name: formattedName,
      email: email,
      avatar: "",
      fallback: fallback,
      role: "viewer"
    }

    setPeople([...people, newPerson])
    setInviteEmail("")
    message.success(`${email} has been invited as Viewer.`)
  }

  const handleRoleChange = (email: string, newRole: string) => {
    if (newRole === "remove") {
      setPeople(people.filter(p => p.email !== email))
      message.success("User access removed.")
    } else {
      setPeople(people.map(p => p.email === email ? { ...p, role: newRole } : p))
      message.success(`Updated role to ${newRole}.`)
    }
  }

  const handleCopyLink = (url: string) => {
    navigator.clipboard.writeText(url)
      .then(() => {
        message.success("Link copied to clipboard!")
      })
      .catch(() => {
        message.error("Failed to copy link.")
      })
  }

  const handleSaveChanges = () => {
    message.success("Permissions and dashboard settings saved successfully!")
    onOpenChange(false)
  }

  const handleRevokePublicLink = () => {
    setPublicEnabled(false)
    message.info("Public access link revoked successfully.")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        render={
          trigger ?? (
            <Button className="bg-[#091b39] text-white hover:bg-[#0d2a4f] h-8 gap-1.5 px-2.5">
              {(t('shareButton') as string) || 'Share'}
            </Button>
          )
        }
      />
      <DialogContent className="gap-0 p-0 sm:max-w-md">
        <div className="px-6 pt-5 pb-4">
          <DialogTitle className="text-lg font-semibold">
            {(t('title') as string)}
          </DialogTitle>
        </div>

        <Tabs defaultValue="internal" className="gap-0">
          <div className="border-b px-6">
            <TabsList variant="line" className="h-auto gap-6 p-0">
              <TabsTrigger
                value="internal"
                className="flex-none rounded-none px-0 pb-3 text-sm after:bottom-[-1px]"
              >
                {(t('internalTab') as string)}
              </TabsTrigger>
              <TabsTrigger
                value="public"
                className="flex-none rounded-none px-0 pb-3 text-sm after:bottom-[-1px]"
              >
                {(t('publicTab') as string)}
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Internal Access */}
          <TabsContent value="internal" className="px-6 pt-5">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <UserPlus className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder={(t('invitePlaceholder') as string)}
                  className="pl-9"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleInvite()
                  }}
                />
              </div>
              <Button onClick={handleInvite} className="bg-[#091b39] text-white hover:bg-[#0d2a4f]">
                {(t('inviteButton') as string)}
              </Button>
            </div>

            <p className="mt-6 mb-3 text-xs font-medium text-muted-foreground">
              {(t('sharedCount', { count: people.length }) as string)}
            </p>

            <div className="flex flex-col gap-4 max-h-[220px] overflow-y-auto pr-1">
              {people.map((person) => (
                <div
                  key={person.email}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="size-8">
                      {person.avatar && <AvatarImage src={person.avatar} alt={person.name} />}
                      <AvatarFallback className="bg-slate-100 text-slate-700 text-xs font-semibold">{person.fallback}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {person.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {person.email}
                      </p>
                    </div>
                  </div>

                  {person.role === "owner" ? (
                    <Select defaultValue="owner" disabled>
                      <SelectTrigger
                        size="sm"
                        className="border-transparent bg-muted text-muted-foreground w-[100px]"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="owner">{(t('roleOwner') as string) || 'Owner'}</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Select defaultValue={person.role} onValueChange={(val) => handleRoleChange(person.email, val || '')}>
                      <SelectTrigger size="sm" className="w-[100px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="editor">{(t('roleEditor') as string) || 'Editor'}</SelectItem>
                        <SelectItem value="viewer">{(t('roleViewer') as string) || 'Viewer'}</SelectItem>
                        <SelectItem value="remove" className="text-red-500">{(t('roleRemove') as string) || 'Remove'}</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-8 flex items-center justify-between pb-6">
              <button
                type="button"
                onClick={() => handleCopyLink("https://app.genbi.io/dashboard/revenue-growth")}
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
              >
                <Link2 className="size-3.5" />
                {(t('copyInternalLink') as string)}
              </button>
              <Button onClick={handleSaveChanges} className="bg-[#091b39] text-white hover:bg-[#0d2a4f]">
                {(t('saveChanges') as string)}
              </Button>
            </div>
          </TabsContent>

          {/* Public Link */}
          <TabsContent value="public" className="px-6 pt-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold">{(t('enablePublicLink') as string)}</h3>
                <p className="mt-1 max-w-[18rem] text-xs leading-relaxed text-muted-foreground">
                  {(t('enablePublicLinkDesc') as string)}
                </p>
              </div>
              <Switch
                checked={publicEnabled}
                onCheckedChange={setPublicEnabled}
                className="mt-0.5 data-checked:bg-emerald-500"
              />
            </div>

            {publicEnabled && (
              <div className="mt-5">
                <label className="text-xs font-medium">{(t('publicUrl') as string)}</label>
                <div className="mt-1.5 flex items-center gap-2">
                  <Input
                    readOnly
                    value="https://app.genbi.io/d/xyz789"
                    className="flex-1 text-muted-foreground bg-slate-50"
                  />
                  <Button
                    type="button"
                    onClick={() => handleCopyLink("https://app.genbi.io/d/xyz789")}
                    variant="outline"
                    className="gap-1.5 bg-[#091b39] text-white hover:bg-[#0d2a4f] hover:text-white"
                  >
                    <Copy className="size-4" />
                    {(t('copyButton') as string)}
                  </Button>
                </div>
              </div>
            )}

            <div className="mt-5 flex items-start gap-2.5">
              <Checkbox id="expiration" defaultChecked className="mt-0.5" />
              <div className="grid gap-0.5">
                <label
                  htmlFor="expiration"
                  className="text-sm font-medium leading-none"
                >
                  {(t('expiration') as string)}
                </label>
                <p className="text-xs text-muted-foreground">
                  {(t('expiresOn') as string)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRevokePublicLink}
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-destructive transition-opacity hover:opacity-80 cursor-pointer bg-transparent border-0"
            >
              <Trash2 className="size-4" />
              {(t('revokeButton') as string)}
            </button>

            <div className="mt-8 flex justify-end pb-6">
              <Button onClick={handleSaveChanges} className="bg-[#091b39] text-white hover:bg-[#0d2a4f]">
                {(t('saveChanges') as string)}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
