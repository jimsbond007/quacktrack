import type { StreakPetId } from '../types'

export interface FruitPet {
  id: StreakPetId
  name: string
  color: string
  shade: string
  accent: string
  flame: string
  flameCore: string
}

export const fruitPets: FruitPet[] = [
  { id: 'strawberry', name: 'Strawberry', color: '#ff5475', shade: '#c92e58', accent: '#aaf080', flame: '#ff592f', flameCore: '#ffd65e' },
  { id: 'mango', name: 'Mango', color: '#ffb43c', shade: '#df7532', accent: '#83d96d', flame: '#ff6b35', flameCore: '#ffe06b' },
  { id: 'orange', name: 'Calamansi', color: '#b3d94b', shade: '#6f9e3f', accent: '#79d46b', flame: '#ff7138', flameCore: '#ffe373' },
  { id: 'blueberry', name: 'Dragonfruit', color: '#ef6db0', shade: '#a64791', accent: '#f8d7e8', flame: '#f44e6a', flameCore: '#ffd45c' },
  { id: 'watermelon', name: 'Pineapple', color: '#ffd34d', shade: '#dc982f', accent: '#7ddd74', flame: '#ff7031', flameCore: '#ffe36b' },
  { id: 'pineapple', name: 'Coconut', color: '#c89a66', shade: '#886443', accent: '#fff0c4', flame: '#ff6d36', flameCore: '#ffe177' },
]

if (fruitPets.length !== 6 || new Set(fruitPets.map(pet => pet.id)).size !== 6) {
  throw new Error('Exactly six unique fruit pets are required.')
}
