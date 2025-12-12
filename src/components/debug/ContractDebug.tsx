import { useAccount } from 'wagmi'
import { CONTRACT_ADDRESSES } from '../../contracts/addresses'

/**
 * 合约配置调试组件
 * 用于检查合约地址配置是否正确
 */
export function ContractDebug() {
  const { address, chainId } = useAccount()

  return (
    <div className="fixed bottom-4 right-4 bg-gray-900 text-white p-4 rounded-lg text-xs max-w-md">
      <h3 className="font-bold mb-2">🔍 调试信息</h3>
      
      <div className="space-y-1 font-mono">
        <div>
          <span className="text-gray-400">钱包:</span>{' '}
          <span className="text-green-400">{address ? `${address.slice(0, 6)}...${address.slice(-4)}` : '未连接'}</span>
        </div>
        
        <div>
          <span className="text-gray-400">网络:</span>{' '}
          <span className={chainId === 11155111 ? 'text-green-400' : 'text-red-400'}>
            {chainId === 11155111 ? 'Sepolia ✓' : `${chainId} ✗`}
          </span>
        </div>

        <hr className="border-gray-700 my-2" />
        
        <div>
          <span className="text-gray-400">Vault:</span>{' '}
          <span className={CONTRACT_ADDRESSES.VAULT === '0x0000000000000000000000000000000000000000' ? 'text-red-400' : 'text-green-400'}>
            {CONTRACT_ADDRESSES.VAULT === '0x0000000000000000000000000000000000000000' 
              ? '❌ 未配置' 
              : `✓ ${CONTRACT_ADDRESSES.VAULT.slice(0, 6)}...`}
          </span>
        </div>
        
        <div>
          <span className="text-gray-400">Router:</span>{' '}
          <span className={CONTRACT_ADDRESSES.ROUTER === '0x0000000000000000000000000000000000000000' ? 'text-red-400' : 'text-green-400'}>
            {CONTRACT_ADDRESSES.ROUTER === '0x0000000000000000000000000000000000000000' 
              ? '❌ 未配置' 
              : `✓ ${CONTRACT_ADDRESSES.ROUTER.slice(0, 6)}...`}
          </span>
        </div>

        <hr className="border-gray-700 my-2" />

        <div className="text-gray-400 text-[10px] mt-2">
          按 F12 打开控制台查看详细日志
        </div>
      </div>
    </div>
  )
}
