// 检查 USDC 授权状态
const https = require('https');

const USDC = '0x9A416a6dC6264E834d2Bc7919cEb933BaC93611F';
const ROUTER = '0x31B26e2DbD105478094b77EfbaE6BA2a9FFE2feF';
const YOUR_ADDRESS = '0x7360BdFaa9416a9C57c317dEaac11b21E5B62867'; // 替换为你的地址

console.log('🔍 检查 USDC 授权状态...\n');
console.log('USDC:', USDC);
console.log('Router:', ROUTER);
console.log('你的地址:', YOUR_ADDRESS);
console.log('');

// 检查授权额度
const data = JSON.stringify({
  jsonrpc: '2.0',
  method: 'eth_call',
  params: [{
    to: USDC,
    data: '0xdd62ed3e' + 
          YOUR_ADDRESS.slice(2).padStart(64, '0') + 
          ROUTER.slice(2).padStart(64, '0')
  }, 'latest'],
  id: 1
});

const req = https.request({
  hostname: 'eth-sepolia.g.alchemy.com',
  port: 443,
  path: '/v2/LiJ05zySsA9oQi3MRQmVp',
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
}, res => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => {
    const result = JSON.parse(body);
    const allowance = parseInt(result.result, 16);
    
    console.log('✅ 查询成功！\n');
    console.log('当前授权额度:', allowance / 1e6, 'USDC');
    console.log('原始值:', allowance);
    console.log('');
    
    if (allowance === 0) {
      console.log('❌ 状态: 未授权');
      console.log('');
      console.log('📝 解决方案:');
      console.log('1. 访问: https://sepolia.etherscan.io/address/' + USDC + '#writeProxyContract');
      console.log('2. 连接钱包');
      console.log('3. 找到 approve 函数');
      console.log('4. 输入:');
      console.log('   - spender:', ROUTER);
      console.log('   - amount: 115792089237316195423570985008687907853269984665640564039457584007913129639935');
      console.log('5. 点击 Write 并确认交易');
      console.log('6. 等待交易确认');
      console.log('7. 回到前端重试');
    } else if (allowance < 100000000) {  // 小于 100 USDC
      console.log('⚠️  状态: 授权额度不足');
      console.log('需要重新授权更大的额度');
    } else {
      console.log('✅ 状态: 已授权');
      console.log('授权充足，可以铸造了！');
      console.log('');
      console.log('💡 如果铸造还是失败，可能的原因:');
      console.log('1. USDC 余额不足');
      console.log('2. 网络拥堵，交易 gas 不足');
      console.log('3. 合约暂停或有其他限制');
    }
  });
});

req.on('error', (e) => {
  console.error('❌ 查询失败:', e.message);
});

req.write(data);
req.end();
