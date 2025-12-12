import { type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ConnectButton } from '@rainbow-me/rainbowkit'
import { useAccount, useChainId } from 'wagmi'
import { LayoutDashboard, Coins, ArrowDownUp, History, Settings, AlertTriangle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../lib/cn'
import { defaultChain } from '../wagmi.config'
import { PauseBanner } from './PauseBanner'
import { RPCErrorBanner } from './common/RPCStatus'
import { ConnectionInterruptAlert } from './common/ConnectionInterruptAlert'

interface LayoutProps {
  children: ReactNode
}

const navItems = [
  { path: '/', icon: LayoutDashboard, labelKey: 'nav.dashboard' },
  { path: '/mint', icon: Coins, labelKey: 'nav.mint' },
  { path: '/redeem', icon: ArrowDownUp, labelKey: 'nav.redeem' },
  { path: '/history', icon: History, labelKey: 'nav.history' },
  { path: '/settings', icon: Settings, labelKey: 'nav.settings' },
]

export function Layout({ children }: LayoutProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const { isConnected } = useAccount()
  const chainId = useChainId()
  
  const isWrongNetwork = isConnected && chainId !== defaultChain.id

  return (
    <div className="min-h-screen bg-background">
      {/* 测试网标识横幅 */}
      <div className="bg-yellow-500/10 border-b border-yellow-500/20 py-1 text-center text-sm text-yellow-600 dark:text-yellow-400">
        🧪 Sepolia {t('wallet.testnet')}
      </div>
      
      {/* 合约暂停横幅 */}
      <PauseBanner />
      
      {/* RPC 离线横幅 */}
      <RPCErrorBanner />

      {/* 连接中断提示 */}
      <ConnectionInterruptAlert />
      
      {/* 网络错误横幅 */}
      {isWrongNetwork && (
        <div className="bg-destructive/10 border-b border-destructive/20 py-2 text-center text-sm text-destructive flex items-center justify-center gap-2">
          <AlertTriangle className="h-4 w-4" />
          {t('wallet.wrongNetwork')}
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to="/" className="font-bold text-xl">
              OnChainETF
            </Link>
            
            {/* 导航 */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map(({ path, icon: Icon, labelKey }) => (
                <Link
                  key={path}
                  to={path}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                    location.pathname === path
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {t(labelKey)}
                </Link>
              ))}
            </nav>
          </div>

          {/* 钱包连接 */}
          <ConnectButton />
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-6 pb-20 md:pb-6">{children}</main>

      {/* Footer - 桌面端 */}
      <footer className="hidden md:block border-t">
        <div className="container flex h-14 items-center justify-center text-sm text-muted-foreground">
          OnChainETF © 2025
        </div>
      </footer>

      {/* 移动端底部导航栏 */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-center justify-around h-16">
          {navItems.map(({ path, icon: Icon, labelKey }) => (
            <Link
              key={path}
              to={path}
              className={cn(
                'flex flex-col items-center gap-1 px-3 py-2 rounded-md text-xs font-medium transition-colors min-w-[60px]',
                location.pathname === path
                  ? 'text-primary'
                  : 'text-muted-foreground'
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{t(labelKey)}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
