export const groups = {
  grain: ['wheat', 'barley', 'oats'],
  pulse: ['chickpea', 'pea', 'lentil'],
  oilseed: ['mustard', 'linseed', 'safflower'],
  vegetable: [
    'potato',
    'tomato',
    'cabbage',
    'cauliflower',
    'carrot',
    'radish',
    'onion',
    'garlic',
    'spinach',
  ],
}
export const crops = Object.values(groups).flat()
export const featuredCrops = ['wheat', 'potato', 'mustard', 'chickpea', 'pea', 'tomato']

export function matchCrop(name, labels) {
  const query = name.trim().normalize('NFC').toLocaleLowerCase()
  return crops.find((crop) =>
    [crop, labels[crop]].some((value) => value.normalize('NFC').toLocaleLowerCase() === query),
  )
}
