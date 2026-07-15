'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import styles from './auth.module.css'

interface SessionExpiredCardProps {
  onGoBack: () => void
}

export function SessionExpiredCard({ onGoBack }: SessionExpiredCardProps) {
  const t = useTranslations('sessionExpired')

  return (
    <Card className={cn(styles.cardEnter, 'gap-0 p-6 shadow-xl sm:p-8')}>
      <CardHeader className="gap-2 px-0">
        <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
          {t('title')}
        </CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>

      <CardContent className="px-0 pt-6">
        <Button
          type="button"
          onClick={onGoBack}
          className="h-11 w-full text-sm font-semibold"
        >
          {t('backButton')}
        </Button>
      </CardContent>
    </Card>
  )
}
