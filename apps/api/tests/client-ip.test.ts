import type { Request } from 'express'
import { clientIp } from '../src/common/client-ip'

function request(
  remoteAddress: string,
  headers: Record<string, string> = {}
): Request {
  return { headers, socket: { remoteAddress } } as unknown as Request
}

describe('clientIp', () => {
  test('uses the socket address without a proxy, whatever the headers say', () => {
    expect(
      clientIp(
        request('93.40.1.2', {
          'x-forwarded-for': '1.1.1.1',
          'cf-connecting-ip': '2.2.2.2',
        })
      )
    ).toBe('93.40.1.2')
  })

  test('reads the visitor behind Cloudflare and a local proxy', () => {
    expect(
      clientIp(
        request('::ffff:172.18.0.1', {
          'x-forwarded-for': '93.40.1.2, 162.158.1.1',
          'cf-connecting-ip': '93.40.1.2',
        })
      )
    ).toBe('93.40.1.2')
  })

  test('reads the visitor when the local proxy keeps only Cloudflare', () => {
    expect(
      clientIp(
        request('127.0.0.1', {
          'x-forwarded-for': '162.158.1.1',
          'cf-connecting-ip': '93.40.1.2',
        })
      )
    ).toBe('93.40.1.2')
  })

  test('ignores forged entries added before the real address', () => {
    expect(
      clientIp(
        request('127.0.0.1', {
          'x-forwarded-for': '9.9.9.9, 162.158.1.1, 93.40.1.2',
          'cf-connecting-ip': '8.8.8.8',
        })
      )
    ).toBe('93.40.1.2')
  })

  test('counts a whole IPv6 network as one visitor', () => {
    const first = clientIp(request('2001:db8:1:2::1'))
    expect(first).toBe('2001:db8:1:2::/64')
    expect(clientIp(request('2001:0db8:1:2:ffff:1:2:3'))).toBe(first)
    expect(clientIp(request('2001:db8:1:3::1'))).not.toBe(first)
  })
})
