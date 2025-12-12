import { getDefaultConfig } from '@rainbow-me/rainbowkit' // RainbowKit 的便捷配置函数，自动配置 wagmi + 钱包 UI
import { http } from 'wagmi' // HTTP transport，通过 JSON-RPC 与区块链节点通信
import { sepolia } from 'wagmi/chains' // Sepolia 测试网预定义配置（chainId: 11155111）
import { defineChain } from 'viem' // 用于定义自定义链配置

const RPC_URLS = { // RPC 端点配置对象
  primary: import.meta.env.VITE_RPC_URL_PRIMARY || 'https://eth-sepolia.g.alchemy.com/v2/demo', // 主节点（Alchemy），从环境变量读取
  fallback: import.meta.env.VITE_RPC_URL_FALLBACK || 'https://rpc.sepolia.org', // 备用节点（公共 RPC），主节点不可用时使用
}

// Tenderly Virtual TestNet 自定义链配置（用于测试和调试）
const virtualSepolia = defineChain({
  id: 108, // Virtual TestNet 的 Chain ID
  name: 'Tenderly Virtual Sepolia',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: {
    default: { http: [RPC_URLS.primary] },
  },
  blockExplorers: {
    default: {
      name: 'Tenderly Explorer',
      url: 'https://dashboard.tenderly.co/explorer/vnet/9427b3f8-7d4d-45bf-b42d-764bca771d38',
    },
  },
  testnet: true,
})

// 根据环境变量选择使用的链（生产环境用 Sepolia，调试用 Virtual TestNet）
const activeChain = import.meta.env.VITE_USE_VIRTUAL_TESTNET === 'true' ? virtualSepolia : sepolia

export const config = getDefaultConfig({ // 创建 wagmi 配置对象，传给 <WagmiProvider>
  appName: 'OnChainETF', // 应用名称，显示在钱包连接弹窗中
  projectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || 'demo-project-id', // WalletConnect Cloud 项目 ID，用于移动端扫码连接
  chains: [activeChain], // 支持的链数组，根据环境变量动态选择
  transports: { // 每条链的通信方式配置
    [sepolia.id]: http(RPC_URLS.primary, { // sepolia.id = 11155111，使用 HTTP transport
      batch: true, // 批量请求优化，多个请求合并成一个 HTTP 请求
      retryCount: 3, // 失败重试次数
      retryDelay: 1000, // 重试间隔（毫秒）
      timeout: 10000, // 请求超时时间（毫秒），超过 10 秒视为失败
    }),
    [virtualSepolia.id]: http(RPC_URLS.primary, { // virtualSepolia.id = 108，Virtual TestNet transport
      batch: true,
      retryCount: 3,
      retryDelay: 1000,
      timeout: 10000,
    }),
  },
  ssr: false, // 不支持服务端渲染，纯客户端应用
})

export const supportedChains = [activeChain] as const // 导出支持的链，as const 使类型更精确
export const defaultChain = activeChain // 默认链配置
