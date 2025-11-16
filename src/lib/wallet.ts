// Minimal MetaMask integration helpers for ETH and USDC payments
// Works with window.ethereum and Vite

export type ChainHex = string

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function getEthereum(): any {
  const eth = (window as any).ethereum
  if (!eth) throw new Error('MetaMask chưa được cài đặt')
  const providers = (eth as any).providers
  if (Array.isArray(providers) && providers.length > 0) {
    const mm = providers.find((p: any) => p && p.isMetaMask)
    return mm || providers[0]
  }
  return eth
}

export async function connectWallet(): Promise<string> {
  const eth = getEthereum()
  try {
    const accounts: string[] = await eth.request({ method: 'eth_requestAccounts' })
    if (!accounts?.length) throw new Error('Không lấy được tài khoản ví')
    return accounts[0]
  } catch (e: any) {
    const code = e?.code
    if (code === -32002) throw new Error('Yêu cầu kết nối đang chờ trong MetaMask. Mở extension để tiếp tục.')
    if (code === 4001) throw new Error('Bạn đã từ chối kết nối ví')
    throw new Error(e?.message || 'Kết nối MetaMask thất bại')
  }
}

export async function switchChain(targetChainIdHex: ChainHex): Promise<void> {
  const eth = getEthereum()
  await eth.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: targetChainIdHex }] })
}

export function toHexWeiFromEth(amountEth: number): string {
  const wei = BigInt(Math.floor(amountEth * 1e18))
  return '0x' + wei.toString(16)
}

export async function payETH(to: string, amountEth: number): Promise<string> {
  const eth = getEthereum()
  const from = (await eth.request({ method: 'eth_requestAccounts' }))[0]
  const txHash: string = await eth.request({
    method: 'eth_sendTransaction',
    params: [{ from, to, value: toHexWeiFromEth(amountEth) }],
  })
  return txHash
}

function pad32(hexNoPrefix: string): string {
  return hexNoPrefix.padStart(64, '0')
}

// ERC20 transfer(to, amount) = 0xa9059cbb + to(32) + amount(32)
export function encodeErc20Transfer(to: string, amountWei: bigint): string {
  const method = 'a9059cbb'
  const addr = to.toLowerCase().replace(/^0x/, '')
  const amount = amountWei.toString(16)
  return '0x' + method + pad32(addr) + pad32(amount)
}

export async function payUSDC(usdcContract: string, to: string, amountUSDC: number, decimals = 6): Promise<string> {
  const eth = getEthereum()
  const from = (await eth.request({ method: 'eth_requestAccounts' }))[0]
  const amountWei = BigInt(Math.floor(amountUSDC * 10 ** decimals))
  const data = encodeErc20Transfer(to, amountWei)
  const txHash: string = await eth.request({
    method: 'eth_sendTransaction',
    params: [{ from, to: usdcContract, data }],
  })
  return txHash
}

export async function waitReceipt(txHash: string, timeoutMs = 120000): Promise<any> {
  const eth = getEthereum()
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const receipt = await eth.request({ method: 'eth_getTransactionReceipt', params: [txHash] })
    if (receipt) return receipt
    await sleep(2000)
  }
  throw new Error('Timeout chờ xác nhận giao dịch')
}