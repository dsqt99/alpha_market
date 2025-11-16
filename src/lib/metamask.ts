type EthereumProvider = {
  request: (args: { method: string; params?: any[] | any }) => Promise<any>
}

export async function connectWallet(): Promise<string | null> {
  const eth = (window as any).ethereum as EthereumProvider | undefined
  console.log('[metamask.ts] window.ethereum exists:', !!eth)
  if (!eth) return null
  try {
    const accounts = await eth.request({ method: 'eth_requestAccounts' })
    return accounts?.[0] ?? null
  } catch (e) {
    console.error('connectWallet error', e)
    return null
  }
}

export async function getChainId(): Promise<string | null> {
  const eth = (window as any).ethereum as EthereumProvider | undefined
  if (!eth) return null
  try {
    const chainId = await eth.request({ method: 'eth_chainId' })
    return chainId
  } catch (e) {
    console.error('getChainId error', e)
    return null
  }
}

export async function sendEthPayment(to: string, amountEth: string): Promise<string | null> {
  const eth = (window as any).ethereum as EthereumProvider | undefined
  if (!eth) return null
  try {
    const accounts = await eth.request({ method: 'eth_requestAccounts' })
    const from = accounts?.[0]
    if (!from) return null
    // Convert ETH string to hex Wei
    const wei = BigInt(Math.round(parseFloat(amountEth) * 1e18)).toString(16)
    const txHash = await eth.request({
      method: 'eth_sendTransaction',
      params: [
        {
          from,
          to,
          value: '0x' + wei,
        },
      ],
    })
    return txHash
  } catch (e) {
    console.error('sendEthPayment error', e)
    return null
  }
}