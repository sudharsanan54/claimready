const LONGEST_SIDE = 2400

/**
 * Makes a chosen file ready to send. Photos are drawn again as a new JPG, which
 * leaves out the place and device a phone writes into them, and makes them small.
 */
export async function prepare(file: File) {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))
    return { name: file.name, bytes: await file.arrayBuffer() }

  const picture = await createImageBitmap(file)
  const scale = Math.min(
    1,
    LONGEST_SIDE / Math.max(picture.width, picture.height),
  )
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  const paint = canvas.getContext('2d')!
  // JPG has no see-through parts. Without this they would turn black.
  paint.fillStyle = '#fff'
  paint.fillRect(0, 0, canvas.width, canvas.height)
  paint.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  const jpg = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, 'image/jpeg', 0.85),
  )
  if (!jpg) throw new Error('The browser could not redraw this photo')
  return {
    name: `${file.name.replace(/\.\w+$/, '')}.jpg`,
    bytes: await jpg.arrayBuffer(),
  }
}
