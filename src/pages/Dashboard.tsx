import { useAccount } from 'wagmi'
import { NAVCard, AssetList, FeeInfo } from '../components/etf'
import { AccountInfo, NetworkSwitch } from '../components/wallet'

/**
 * T032: Dashboard 页面
 * 集成 ETF 信息组件
 */
export function Dashboard() {
  const { isConnected } = useAccount()

  return (
    <div className="space-y-6">
      {/* 网络切换提示 */}
      {isConnected && <NetworkSwitch />}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* NAV 卡片 */}
        <div className="lg:col-span-2">
          <NAVCard />
        </div>

        {/* 账户信息 */}
        {isConnected && (
          <div>
            <AccountInfo />
          </div>
        )}
      </div>

      {/* 资产列表 */}
      <AssetList />

      {/* 底部信息卡片 */}
      <FeeInfo />
    </div>
  )
}
