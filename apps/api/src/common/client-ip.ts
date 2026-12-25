import { BlockList, isIP } from 'node:net'
import type { Request } from 'express'

const CLOUDFLARE_RANGES = [
  '173.245.48.0/20',
  '103.21.244.0/22',
  '103.22.200.0/22',
  '103.31.4.0/22',
  '141.101.64.0/18',
  '108.162.192.0/18',
  '190.93.240.0/20',
  '188.114.96.0/20',
  '197.234.240.0/22',
  '198.41.128.0/17',
  '162.158.0.0/15',
  '104.16.0.0/13',
  '104.24.0.0/14',
  '172.64.0.0/13',
  '131.0.72.0/22',
  '2400:cb00::/32',
  '2606:4700::/32',
  '2803:f800::/32',
  '2405:b500::/32',
  '2405:8100::/32',
  '2a06:98c0::/29',
  '2c0f:f248::/32',
]

const PRIVATE_RANGES = [
  '127.0.0.0/8',
  '10.0.0.0/8',
  '172.16.0.0/12',
  '192.168.0.0/16',
  '169.254.0.0/16',
  '::1/128',
  'fc00::/7',
  'fe80::/10',
]

function family(ip: string): 'ipv4' | 'ipv6' {
  return isIP(ip) === 6 ? 'ipv6' : 'ipv4'
}

function blockListOf(ranges: string[]): BlockList {
  const list = new BlockList()
  for (const range of ranges) {
    const [network = '', prefix] = range.split('/')
    list.addSubnet(network, Number(prefix), family(network))
  }
  return list
}

const cloudflare = blockListOf(CLOUDFLARE_RANGES)
const privateNetworks = blockListOf(PRIVATE_RANGES)

function normalizeIp(value: string | undefined): string | null {
  const ip = (value ?? '')
    .trim()
    .replace(/^::ffff:(?=\d+\.)/i, '')
    .replace(/%.*$/, '')
  return isIP(ip) ? ip : null
}

function headerValue(req: Request, name: string): string {
  const value = req.headers[name]
  return Array.isArray(value) ? value.join(',') : (value ?? '')
}

function ipv6Network(ip: string): string {
  const [head = '', tail = ''] = ip.split('::')
  const start = head ? head.split(':') : []
  const end = tail ? tail.split(':') : []
  const missing = Math.max(0, 8 - start.length - end.length)
  const groups = [...start, ...Array<string>(missing).fill('0'), ...end]
  const network = groups
    .slice(0, 4)
    .map(group => parseInt(group, 16).toString(16))
  return `${network.join(':')}::/64`
}

export function clientIp(req: Request): string {
  const hops = [
    ...headerValue(req, 'x-forwarded-for').split(','),
    req.socket.remoteAddress,
  ]
    .map(normalizeIp)
    .reverse()

  let ip: string | null = null
  for (const hop of hops) {
    if (!hop) break
    ip = hop
    if (!privateNetworks.check(hop, family(hop))) break
  }
  if (!ip) return 'unknown'

  if (cloudflare.check(ip, family(ip))) {
    ip = normalizeIp(headerValue(req, 'cf-connecting-ip')) ?? ip
  }
  return family(ip) === 'ipv6' ? ipv6Network(ip) : ip
}
