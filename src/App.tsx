import { useEffect, Suspense, lazy } from 'react' // useEffect: 副作用钩子; Suspense: 懒加载容器; lazy: 动态导入
import { BrowserRouter, Routes, Route } from 'react-router-dom' // 路由组件：浏览器路由、路由集合、单个路由
import { WagmiProvider } from 'wagmi' // wagmi 的 React Context Provider，提供 Web3 能力
import { QueryClient, QueryClientProvider } from '@tanstack/react-query' // React Query 数据缓存和状态管理
import { RainbowKitProvider, darkTheme, lightTheme } from '@rainbow-me/rainbowkit' // 钱包连接 UI Provider 和主题
import '@rainbow-me/rainbowkit/styles.css' // RainbowKit 默认样式

import { config } from './wagmi.config' // wagmi 配置（RPC、链、钱包等）
import { Layout } from './components/Layout' // 页面布局组件（导航栏 + 内容区）
import { useSettingsStore } from './store/settings' // Zustand 状态管理（用户设置）
import { Spinner } from './components/common/Spinner' // 加载动画组件
import i18n from './i18n' // i18next 国际化实例
import './styles/globals.css' // 全局样式和 TailwindCSS

// 页面懒加载：首次访问时才加载对应页面 JS，减小首屏体积
const Dashboard = lazy(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard }))) // 首页
const Mint = lazy(() => import('./pages/Mint').then(m => ({ default: m.Mint }))) // 铸造页
const Redeem = lazy(() => import('./pages/Redeem').then(m => ({ default: m.Redeem }))) // 赎回页
const History = lazy(() => import('./pages/History').then(m => ({ default: m.History }))) // 历史记录页
const Settings = lazy(() => import('./pages/Settings').then(m => ({ default: m.Settings }))) // 设置页

// 页面懒加载时的占位符组件
function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[400px]"> {/* Flex 居中，最小高度 400px */}
      <Spinner className="h-8 w-8" /> {/* 8x8 的加载动画 */}
    </div>
  )
}

const queryClient = new QueryClient() // 创建 React Query 客户端实例，管理请求缓存

function App() {
  const theme = useSettingsStore((s) => s.theme) // 从 Zustand 读取主题设置（dark/light/system）
  const language = useSettingsStore((s) => s.language) // 从 Zustand 读取语言设置（zh/en）
  
  useEffect(() => { // 语言变化时同步到 i18n
    if (i18n.language !== language) {
      i18n.changeLanguage(language) // 切换 i18n 语言
    }
  }, [language]) // 依赖 language，变化时重新执行
  
  // 计算是否使用深色主题
  const isDark = theme === 'dark' || // 用户明确选择 dark
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches) // 或跟随系统

  if (typeof document !== 'undefined') { // 确保在浏览器环境
    document.documentElement.classList.toggle('dark', isDark) // 切换 html 的 dark class，触发 TailwindCSS 暗色模式
  }

  return (
    <WagmiProvider config={config}> {/* 最外层：提供 Web3 能力（读写合约、钱包状态等） */}
      <QueryClientProvider client={queryClient}> {/* 第二层：提供请求缓存能力 */}
        <RainbowKitProvider theme={isDark ? darkTheme() : lightTheme()}> {/* 第三层：提供钱包 UI（ConnectButton 等） */}
          <BrowserRouter> {/* 第四层：提供路由能力 */}
            <Layout> {/* 布局组件：包含导航栏和主内容区 */}
              <Suspense fallback={<PageLoader />}> {/* 懒加载容器：加载中显示 Spinner */}
                <Routes> {/* 路由表 */}
                  <Route path="/" element={<Dashboard />} /> {/* 首页路由 */}
                  <Route path="/mint" element={<Mint />} /> {/* 铸造页路由 */}
                  <Route path="/redeem" element={<Redeem />} /> {/* 赎回页路由 */}
                  <Route path="/history" element={<History />} /> {/* 历史页路由 */}
                  <Route path="/settings" element={<Settings />} /> {/* 设置页路由 */}
                </Routes>
              </Suspense>
            </Layout>
          </BrowserRouter>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}

export default App // 导出 App 组件，供 main.tsx 使用
