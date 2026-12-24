import { mapImageWithStrip } from './export-image'

describe('mapImageWithStrip', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('adds the notice and map credit below the map without covering it', () => {
    const context = {
      drawImage: jest.fn(),
      fillRect: jest.fn(),
      fillText: jest.fn(),
    }
    jest
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(context as unknown as null)
    jest
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockReturnValue('data:image/png;base64,x')
    const source = document.createElement('canvas')
    source.width = 800
    source.height = 600

    const url = mapImageWithStrip(source, {
      notice: 'Versione di prova',
      credit: '© OpenStreetMap contributors',
      pixelRatio: 2,
      fontFamily: 'Geist',
    })

    expect(url).toBe('data:image/png;base64,x')
    expect(context.drawImage).toHaveBeenCalledWith(source, 0, 0)
    expect(context.fillRect).toHaveBeenCalledWith(0, 600, 800, 110)
    expect(context.fillText.mock.calls).toEqual([
      ['Versione di prova', 400, 624, 752],
      ['© OpenStreetMap contributors', 400, 664, 752],
    ])
  })
})
