# OnChainETF Frontend

OnChain ETF 去中心化指数基金前端应用 - 基于智能合约的链上指数基金管理平台。

## ✨ 功能特性

- 🔗 **钱包连接** - 支持 MetaMask、WalletConnect 等主流钱包
- 📊 **实时数据** - ETF NAV、资产组成、再平衡状态、历史记录
- 💰 **USDC 铸造** - 使用 USDC 便捷铸造 ETF 份额
- 🔄 **灵活赎回** - ETF 份额赎回为 USDC 或单个成分资产
- 📈 **价格预言机** - 集成 Chainlink 和 Uniswap 价格源
- 📜 **交易历史** - 完整的铸造/赎回记录追踪
- ⚙️ **用户设置** - 滑点容差、交易截止时间、主题、语言配置
- 🌓 **深色模式** - 支持浅色/深色主题无缝切换


## 🛠️ 技术栈

| 类别 | 技术 | 版本 |
|------|------|------|
| **框架** | React | 19.2.0 |
| **语言** | TypeScript | 5.9.3 |
| **构建工具** | Vite | 7.2.4 |
| **样式方案** | TailwindCSS | 4.1.17 |
| **状态管理** | Zustand | 5.0.8 |
| **Web3 核心** | wagmi | 2.19.5 |
| **Web3 工具** | viem | 2.40.3 |
| **钱包连接** | RainbowKit | 2.2.9 |
| **路由** | React Router | 7.9.6 |
| **国际化** | i18next | 25.6.3 |
| **图标库** | Lucide React | 0.555.0 |

## 🚀 快速开始

### 1. 克隆项目

```bash
git clone <repository-url>
cd OnChainETFV1-UI
```

### 2. 安装依赖

```bash
npm install
# 或
pnpm install
```

### 3. 配置环境变量

复制环境变量模板：

```bash
cp .env.example .env
```

编辑 `.env` 文件，填写以下**必填项**：

```env
# 1. Alchemy RPC URL (从 https://dashboard.alchemy.com 获取)
VITE_RPC_URL_PRIMARY=https://eth-sepolia.g.alchemy.com/v2/YOUR_ALCHEMY_KEY

# 2. WalletConnect Project ID (从 https://cloud.walletconnect.com 获取)
VITE_WALLETCONNECT_PROJECT_ID=YOUR_WALLETCONNECT_PROJECT_ID

# 3. 合约地址 (从部署记录获取)
VITE_VAULT_ADDRESS=0x337Cbae846cC6dE6f64E30DF36088905509356Df
VITE_ROUTER_ADDRESS=0x31B26e2DbD105478094b77EfbaE6BA2a9FFE2feF
VITE_PRICE_ORACLE_ADDRESS=0x2884bF99872240F9B8214c5698E7f935309F33b8
```

> 💡 **提示**: `.env.example` 中已预设 USDC、Uniswap 等合约地址，无需修改。

### 4. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:5173 开始开发 🎉

### 5. 构建生产版本

```bash
npm run build
```

构建产物将输出到 `dist/` 目录。

### 6. 预览生产构建

```bash
npm run preview
```

## 📁 项目结构

```
OnChainETFV1-UI/
├── src/
│   ├── components/          # UI 组件
│   │   ├── common/          # 通用组件 (Button, Card, Modal...)
│   │   ├── wallet/          # 钱包连接组件
│   │   ├── etf/             # ETF 信息展示组件
│   │   ├── mint/            # 铸造功能组件
│   │   ├── redeem/          # 赎回功能组件
│   │   ├── history/         # 历史记录组件
│   │   ├── debug/           # 调试工具组件
│   │   ├── Layout.tsx       # 应用布局
│   │   └── PauseBanner.tsx  # 暂停提示横幅
│   ├── hooks/               # 自定义 React Hooks
│   │   ├── useAccountData.ts        # 账户数据
│   │   ├── useETFData.ts            # ETF 数据
│   │   ├── useAssetPrices.ts        # 资产价格
│   │   ├── useMint.ts               # 铸造逻辑
│   │   ├── useRedeem.ts             # 赎回逻辑
│   │   ├── useApproval.ts           # 代币授权
│   │   ├── useTransactionHistory.ts # 交易历史
│   │   └── useConnectionInterrupt.ts # 连接中断处理
│   ├── pages/               # 页面组件
│   │   ├── Dashboard.tsx    # 仪表盘页面
│   │   ├── Mint.tsx         # 铸造页面
│   │   ├── Redeem.tsx       # 赎回页面
│   │   ├── History.tsx      # 历史记录页面
│   │   └── Settings.tsx     # 设置页面
│   ├── contracts/           # 合约 ABI 和配置
│   ├── store/               # Zustand 状态管理
│   ├── lib/                 # 工具函数和辅助方法
│   ├── i18n/                # 国际化文案 (中文/英文)
│   ├── styles/              # 全局样式
│   ├── wagmi.config.ts      # Wagmi 配置
│   ├── App.tsx              # 应用根组件
│   └── main.tsx             # 应用入口
├── public/                  # 静态资源
├── scripts/                 # 构建脚本
├── .env.example             # 环境变量模板
├── vite.config.ts           # Vite 配置
├── tailwind.config.js       # TailwindCSS 配置
├── tsconfig.json            # TypeScript 配置
└── package.json             # 项目依赖
```

## 🌐 支持网络

- **当前**: Sepolia 测试网
- **计划**: Ethereum 主网

## 📝 开发命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 构建生产版本 |
| `npm run preview` | 预览生产构建 |
| `npm run lint` | 运行 ESLint 检查 |

## 🔑 环境变量说明

| 变量名 | 必填 | 说明 |
|--------|------|------|
| `VITE_RPC_URL_PRIMARY` | ✅ | Alchemy Sepolia RPC URL |
| `VITE_WALLETCONNECT_PROJECT_ID` | ✅ | WalletConnect 项目 ID |
| `VITE_VAULT_ADDRESS` | ✅ | ETF Vault 合约地址 |
| `VITE_ROUTER_ADDRESS` | ✅ | ETF Router 合约地址 |
| `VITE_PRICE_ORACLE_ADDRESS` | ✅ | 价格预言机合约地址 |
| `VITE_USDC_ADDRESS` | ⚪ | USDC 代币地址（已预设） |
| `VITE_UNISWAP_QUOTER_ADDRESS` | ⚪ | Uniswap Quoter 地址（已预设） |
| `VITE_UNISWAP_ROUTER_ADDRESS` | ⚪ | Uniswap Router 地址（已预设） |
| `VITE_ENABLE_PROFESSIONAL_MODE` | ⚪ | 启用专业模式（默认 true） |
| `VITE_ENABLE_DARK_MODE` | ⚪ | 启用深色模式（默认 true） |

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件
