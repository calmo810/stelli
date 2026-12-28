/**
 * Small copies of creator photos, for places that show them small.
 *
 * Uploads are stored exactly as they come off the camera (up to 20 MB each) and
 * the image host cannot resize them. The photos listed here have light WebP
 * copies in public/creators, named by the id their stored file name starts with:
 *
 *   card   800 x 1000, cropped to the creator card
 *   large  up to 1120 x 1400, the same crop as the card, for the quick look
 *   face   240 x 240, for the round portrait
 *
 * A photo with no copy simply loads from its own address. New uploads do not
 * need one: they are shrunk before they are uploaded (src/lib/shrinkImage.js).
 */
const COPIES = {
  card: new Set([
    '23af4a479', '2d086b6c4', '466865605', '496548aee', '880c0cc11', '9a4b1bb1c',
    '9ddfc4098', 'cdf9b1681', 'f0cc51ce8',
  ]),
  large: new Set([
    '0a4e1002e', '102accf37', '125534e22', '1dbfe1200', '23af4a479', '2d086b6c4',
    '3c4c8e79a', '466865605', '496548aee', '7d58f7e1d', '880c0cc11', '92bf41464',
    '9a4b1bb1c', '9ddfc4098', 'b9c42256f', 'cdf9b1681', 'e28e5a4ee', 'f0cc51ce8',
  ]),
  face: new Set([
    '017059f44', '4933df2ef', '78d01e766',
  ]),
};

const photoId = (url) => (String(url || '').split('/').pop() || '').split('_')[0];

/** The lightest copy of a photo that fits where it is shown. */
export function photoSrc(url, size) {
  const id = photoId(url);
  return COPIES[size]?.has(id) ? `/creators/${id}-${size}.webp` : url;
}
