import QRCode from 'qrcode'
import { QR_NUMBER_PATTERN } from './qrCodes'

// Render the label into the PNG itself so it survives downloads and printing.
export async function qrPng(url, number) {
  if (!QR_NUMBER_PATTERN.test(number)) throw new Error('Invalid QR number')
  const qr = document.createElement('canvas')
  await QRCode.toCanvas(qr, url, { width: 600, margin: 4, errorCorrectionLevel: 'M' })
  const image = document.createElement('canvas')
  image.width = 600
  image.height = 680
  const context = image.getContext('2d')
  if (!context) throw new Error('Unable to create QR image')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, image.width, image.height)
  context.drawImage(qr, 0, 0)
  context.fillStyle = '#111827'
  context.font = 'bold 48px monospace'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(number, 300, 630)
  return image.toDataURL('image/png')
}
