// 简单的 HTTP 请求来模拟合约调用
const https = require('https');

console.log('🔍 建议直接在 Sepolia Etherscan 测试:\n');
console.log('1. 访问: https://sepolia.etherscan.io/address/0x31B26e2DbD105478094b77EfbaE6BA2a9FFE2feF#writeContract');
console.log('2. 连接钱包');
console.log('3. 找到 mintExactShares 函数');
console.log('4. 输入以下参数:\n');
console.log('sharesToMint: 10000000000000000 (0.01 ETF)');
console.log('maxUsdcIn: 10000000 (10 USDC)');
console.log('swapPaths: ["0xff997667824d6cc05630d1f6ebab18b2324d6b14000bb89a416a6dc6264e834d2bc7919ceb933bac93611f","0x44c4e06ba9e7f8829dc38dd4458a9bb9f3d30465000bb89a416a6dc6264e834d2bc7919ceb933bac93611f","0xd42d824eca3731eedd12a31df7bf62b8e8b6d5d90001f49a416a6dc6264e834d2bc7919ceb933bac93611f"]');
console.log('maxUsdcPerSwap: [3333333,3333333,3333333]');
console.log('deadline:', Math.floor(Date.now() / 1000) + 1200);
console.log('\n5. 点击 "Write" 并查看错误信息');
