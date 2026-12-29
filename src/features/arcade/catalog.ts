export interface StudyQuestion {
  prompt: string
  options: [string, string, string, string]
  answer: number
}

export interface StudyGame {
  id: string
  title: string
  category: 'mind' | 'card'
  icon: Icon3DName
  summary: string
  questions: StudyQuestion[]
  kind: 'block-puzzle' | 'duck-riding' | 'uno-match' | 'sky-hop' | 'fruit-catch' | 'quiz'
}

const q = (prompt: string, options: [string, string, string, string], answer: number): StudyQuestion => ({ prompt, options, answer })

export const studyGames: StudyGame[] = [
  { id: 'block-puzzle', kind: 'block-puzzle', title: 'Block Puzzle', category: 'mind', icon: 'focus', summary: 'Spot matching color blocks and score a tidy row.', questions: [q('Choose the matching block.', ['Coral', 'Teal', 'Gold', 'Violet'], 0), q('Choose the matching block.', ['Coral', 'Teal', 'Gold', 'Violet'], 0), q('Choose the matching block.', ['Coral', 'Teal', 'Gold', 'Violet'], 0), q('Choose the matching block.', ['Coral', 'Teal', 'Gold', 'Violet'], 0), q('Choose the matching block.', ['Coral', 'Teal', 'Gold', 'Violet'], 0)], },
  { id: 'duck-riding', kind: 'duck-riding', title: 'Duck Riding', category: 'mind', icon: 'duck', summary: 'Ride the three-lane course and dodge block obstacles.', questions: [q('Which lane is open?', ['Left', 'Middle', 'Right', 'Stay'], 0), q('Which lane is open?', ['Left', 'Middle', 'Right', 'Stay'], 0), q('Which lane is open?', ['Left', 'Middle', 'Right', 'Stay'], 0), q('Which lane is open?', ['Left', 'Middle', 'Right', 'Stay'], 0), q('Which lane is open?', ['Left', 'Middle', 'Right', 'Stay'], 0), q('Which lane is open?', ['Left', 'Middle', 'Right', 'Stay'], 0), q('Which lane is open?', ['Left', 'Middle', 'Right', 'Stay'], 0), q('Which lane is open?', ['Left', 'Middle', 'Right', 'Stay'], 0)], },
  { id: 'uno-match', kind: 'uno-match', title: 'UNO-Style Card Match', category: 'card', icon: 'notebook', summary: 'Match the color or number on the quick bot’s card.', questions: [q('Play a color or number match.', ['Coral 1', 'Teal 2', 'Gold 3', 'Violet 4'], 0), q('Play a color or number match.', ['Coral 1', 'Teal 2', 'Gold 3', 'Violet 4'], 0), q('Play a color or number match.', ['Coral 1', 'Teal 2', 'Gold 3', 'Violet 4'], 0), q('Play a color or number match.', ['Coral 1', 'Teal 2', 'Gold 3', 'Violet 4'], 0), q('Play a color or number match.', ['Coral 1', 'Teal 2', 'Gold 3', 'Violet 4'], 0)], },
  { id: 'sky-hop', kind: 'sky-hop', title: 'Sky Hop / Stack', category: 'mind', icon: 'sparkle', summary: 'Time a friendly jump when the platform lights up.', questions: [q('Tap on the jump cue.', ['Jump', 'Wait', 'Rest', 'Start'], 0), q('Tap on the jump cue.', ['Jump', 'Wait', 'Rest', 'Start'], 0), q('Tap on the jump cue.', ['Jump', 'Wait', 'Rest', 'Start'], 0), q('Tap on the jump cue.', ['Jump', 'Wait', 'Rest', 'Start'], 0), q('Tap on the jump cue.', ['Jump', 'Wait', 'Rest', 'Start'], 0)], },
  { id: 'fruit-catch', kind: 'fruit-catch', title: 'Fruit Catch / Memory Pop', category: 'card', icon: 'sparkle', summary: 'Keep the fruit target in mind and catch it each round.', questions: [q('Catch the named fruit.', ['Mango', 'Calamansi', 'Strawberry', 'Pineapple'], 0), q('Catch the named fruit.', ['Mango', 'Calamansi', 'Strawberry', 'Pineapple'], 0), q('Catch the named fruit.', ['Mango', 'Calamansi', 'Strawberry', 'Pineapple'], 0), q('Catch the named fruit.', ['Mango', 'Calamansi', 'Strawberry', 'Pineapple'], 0), q('Catch the named fruit.', ['Mango', 'Calamansi', 'Strawberry', 'Pineapple'], 0)], },
]

if (studyGames.length !== 5 || new Set(studyGames.map(game => game.id)).size !== 5) {
  throw new Error('The offline arcade requires exactly five unique mini-games.')
}

import type { Icon3DName } from '../../data/icon3d'

