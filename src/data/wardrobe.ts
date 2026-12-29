import type { OutfitSlot, UnlockRule } from '../features/duck/outfits'

export type WardrobeSlot = 'headgear' | 'clothes' | 'accessories'

export interface WardrobeItem {
  id: string
  name: string
  description: string
  category: WardrobeSlot
  slot: OutfitSlot
  color: string
  accent: string
  price: number
  rarity: 'starter' | 'common' | 'uncommon' | 'rare' | 'epic'
  unlock: UnlockRule
}

type ItemSeed = readonly [id: string, name: string, color: string, accent: string]

const headgear: readonly ItemSeed[] = [
  ['sunrise-cap', 'Sunrise Snapback', '#ff805b', '#ffd662'],
  ['cloud-beret', 'Cloudberry Beret', '#c19aff', '#fff1c7'],
  ['star-student-band', 'Star Student Band', '#4bc8ce', '#ffd968'],
  ['mayon-scout-hat', 'Mayon Scout Hat', '#628d58', '#e9c66e'],
  ['violet-visor', 'Violet Study Visor', '#8d64e8', '#ffca76'],
  ['citrus-beanie', 'Citrus Knit Beanie', '#f4a23f', '#ffdf78'],
  ['pixel-crown', 'Pixel Crown', '#edbd4f', '#fff1a1'],
  ['rainy-day-hood', 'Rainy Day Hood', '#5d83b6', '#a8e7ed'],
  ['plum-wizard-hat', 'Plum Wizard Hat', '#704da4', '#a8e6d1'],
  ['tiny-flower-crown', 'Tiny Flower Crown', '#ef7a9c', '#ffe6ad'],
  ['jeepney-driver-cap', 'Jeepney Driver Cap', '#e45752', '#ffd15b'],
  ['sea-glass-headband', 'Sea Glass Headband', '#36aa9a', '#b9fff0'],
  ['library-librarian-hat', 'Library Keeper Hat', '#424b77', '#f2ce83'],
  ['comet-hair-clips', 'Comet Hair Clips', '#df78d1', '#fff0a0'],
  ['pineapple-crown', 'Pineapple Crown', '#eebd4c', '#70bd68'],
  ['dragon-scale-helm', 'Dragon Scale Helm', '#cb536f', '#72d6bb'],
  ['coconut-sunhat', 'Coconut Sun Hat', '#ae7d51', '#ffe3a2'],
  ['polangui-varsity-cap', 'Polangui Varsity Cap', '#375d9a', '#f0d254'],
  ['moonlight-earmuffs', 'Moonlight Earmuffs', '#667ac1', '#f3d9ff'],
  ['rainbow-tassel-cap', 'Rainbow Tassel Cap', '#cf5e89', '#6dd9ce'],
]

const clothes: readonly ItemSeed[] = [
  ['mint-campus-hoodie', 'Mint Campus Hoodie', '#4db9a3', '#d2ffce'],
  ['sunny-polo', 'Sunny Day Polo', '#f4c252', '#fff4bd'],
  ['lavender-overalls', 'Lavender Overalls', '#9c79d9', '#ebd6ff'],
  ['coral-raincoat', 'Coral Raincoat', '#f27668', '#ffdbb0'],
  ['mayon-hiker-vest', 'Mayon Hiker Vest', '#638a53', '#eacb7b'],
  ['blueberry-sweater', 'Blueberry Sweater', '#6576bb', '#c8d1ff'],
  ['coconut-knit-vest', 'Coconut Knit Vest', '#ad815a', '#f4ddbb'],
  ['dragonfruit-jacket', 'Dragonfruit Jacket', '#d95489', '#ffb9cf'],
  ['citrus-cardigan', 'Calamansi Cardigan', '#77b655', '#f4ee8f'],
  ['cloud-pajamas', 'Cloud Nap Pajamas', '#72b7df', '#f1d7ff'],
  ['pixel-knight-armor', 'Pixel Knight Armor', '#8291a8', '#f2c65f'],
  ['starry-lab-coat', 'Starry Lab Coat', '#e7edf7', '#75cfd2'],
  ['barong-bloom', 'Barong Bloom Shirt', '#eee2c6', '#b79156'],
  ['arcade-varsity', 'Arcade Varsity Jacket', '#5a4ec2', '#ff788f'],
  ['study-squad-apron', 'Study Squad Apron', '#e78a53', '#ffe7b0'],
  ['teal-tide-cape', 'Teal Tide Cape', '#348b89', '#aaf2da'],
  ['strawberry-overcoat', 'Strawberry Overcoat', '#ed6474', '#ffe5a7'],
  ['pineapple-sun-suit', 'Pineapple Sun Suit', '#edbd4b', '#70b968'],
  ['cobalt-coder-vest', 'Cobalt Coder Vest', '#3f6da9', '#6ce2dc'],
  ['cozy-study-robe', 'Cozy Study Robe', '#725a95', '#f5c8d9'],
]

const accessories: readonly ItemSeed[] = [
  ['little-red-pencil', 'Little Red Pencil', '#e85854', '#ffe47f'],
  ['campus-id-charm', 'Campus ID Charm', '#4aa9c3', '#fff2c2'],
  ['mini-book-stack', 'Mini Book Stack', '#8969c9', '#ffcf6f'],
  ['rainbow-keychain', 'Rainbow Keychain', '#e675a8', '#66d5d0'],
  ['coconut-side-bag', 'Coconut Side Bag', '#ae7b51', '#f5dcad'],
  ['tiny-camera', 'Tiny Camera', '#4f6178', '#ffd166'],
  ['sunshine-water-bottle', 'Sunshine Bottle', '#f1ae3f', '#fff0a2'],
  ['pixel-joystick', 'Pixel Joystick', '#6d56c9', '#ff7d93'],
  ['mayon-binoculars', 'Mayon Binoculars', '#6d874f', '#f3d27a'],
  ['cloud-plush', 'Cloud Pocket Plush', '#82bad6', '#fbf2ff'],
  ['strawberry-pin', 'Strawberry Pin', '#ed5b75', '#a8ed91'],
  ['dragonfruit-tail-charm', 'Dragonfruit Tail Charm', '#cb4e8d', '#a1e777'],
  ['calamansi-satchel', 'Calamansi Satchel', '#77b953', '#ffe689'],
  ['pineapple-lunchbox', 'Pineapple Lunchbox', '#e9b848', '#72bb69'],
  ['star-map-scroll', 'Star Map Scroll', '#5c4d97', '#ffc974'],
  ['teal-headphones', 'Teal Headphones', '#2da99d', '#c2fff1'],
  ['golden-library-key', 'Golden Library Key', '#dfa93d', '#fff0a1'],
  ['tiny-umbrella', 'Tiny Umbrella', '#579bd0', '#ed91b3'],
  ['polangui-tote', 'Polangui Study Tote', '#df8559', '#f5e1b5'],
  ['comet-spark-badge', 'Comet Spark Badge', '#aa6de2', '#ffe184'],
]

function createCategory(items: readonly ItemSeed[], category: WardrobeSlot, slot: OutfitSlot): WardrobeItem[] {
  return items.map(([id, name, color, accent], index) => {
    const price = index === 0 ? 0 : 25 + index * 6
    const unlock: UnlockRule = price === 0 ? { type: 'free' } : { type: 'coins', amount: price }
    return {
      id: `wardrobe-${id}`,
      name,
      description: `${name} is an original blocky ${category} piece, colored for your study companion.`,
      category,
      slot,
      color,
      accent,
      price,
      rarity: index === 0 ? 'starter' : index < 7 ? 'common' : index < 13 ? 'uncommon' : index < 18 ? 'rare' : 'epic',
      unlock,
    }
  })
}

export const wardrobeCatalog: WardrobeItem[] = [
  ...createCategory(headgear, 'headgear', 'head'),
  ...createCategory(clothes, 'clothes', 'body'),
  ...createCategory(accessories, 'accessories', 'prop'),
]

if (wardrobeCatalog.length !== 60
  || wardrobeCatalog.filter(item => item.category === 'headgear').length !== 20
  || wardrobeCatalog.filter(item => item.category === 'clothes').length !== 20
  || wardrobeCatalog.filter(item => item.category === 'accessories').length !== 20
  || new Set(wardrobeCatalog.map(item => item.id)).size !== 60) {
  throw new Error('The wardrobe requires 20 unique items in each gear category.')
}
