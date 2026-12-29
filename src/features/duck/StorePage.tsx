import { useMemo, useState } from 'react'
import { Apple, Check, Coins, Gamepad2, LockKeyhole, Search, ShoppingBag, UsersRound } from 'lucide-react'
import Duck from '../../Duck'
import { achievementCatalog } from '../../data/achievements'
import type { BackgroundDefinition } from '../../data/backgrounds'
import { outfitCatalog, type Outfit, type UnlockRule } from './outfits'

export interface StorePageProps {
  coins: number
  xp: number
  streak: number
  ownedIds: string[]
  equippedIds: string[]
  achievements: string[]
  onUnlock: (outfit: Outfit) => Promise<void>
  onEquip: (outfit: Outfit) => Promise<void>
  onUnequip: (outfit: Outfit) => Promise<void>
  onPreview: (outfit: Outfit) => void
  backgrounds: BackgroundDefinition[]
  ownedBackgroundIds: string[]
  activeBackgroundId: string
  onUnlockBackground: (background: BackgroundDefinition) => Promise<void>
  onEquipBackground: (backgroundId: string) => Promise<void>
  reducedMotion: boolean
  onShowCharacters: () => void
  onShowFruitPets: () => void
  onOpenGames: () => void
}

function ruleText(rule: UnlockRule): string {
  if (rule.type === 'free') return 'Starter item'
  if (rule.type === 'coins') return `${rule.amount} coins`
  if (rule.type === 'streak') return `${rule.days}-day streak`
  if (rule.type === 'achievement') return `${achievementCatalog.find(item => item.id === rule.achievementId)?.title ?? 'Achievement'} achievement`
  return `${rule.xp.toLocaleString()} XP prestige`
}

export default function StorePage({ coins, xp, streak, ownedIds, equippedIds, achievements, onUnlock, onEquip, onUnequip, onPreview, backgrounds, ownedBackgroundIds, activeBackgroundId, onUnlockBackground, onEquipBackground, reducedMotion, onShowCharacters, onShowFruitPets, onOpenGames }: StorePageProps) {
  const [storeMode, setStoreMode] = useState<'outfits' | 'backgrounds'>('outfits')
  const [previewId, setPreviewId] = useState('barely-hatched')
  const [backgroundPreviewId, setBackgroundPreviewId] = useState(activeBackgroundId)
  const [filter, setFilter] = useState<'all' | 'owned' | 'locked'>('all')
  const [slotFilter, setSlotFilter] = useState<Outfit['slot'] | 'all'>('all')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState('')
  const [backgroundBusyId, setBackgroundBusyId] = useState('')
  const [actionError, setActionError] = useState('')
  const preview = outfitCatalog.find(item => item.id === previewId) ?? outfitCatalog[0]
  const backgroundPreview = backgrounds.find(item => item.id === backgroundPreviewId) ?? backgrounds[0]
  const visible = useMemo(() => outfitCatalog.filter(item => {
    const owned = ownedIds.includes(item.id)
    return (filter === 'all' || (filter === 'owned' ? owned : !owned)) &&
      (slotFilter === 'all' || item.slot === slotFilter) &&
      `${item.name} ${item.description}`.toLowerCase().includes(search.toLowerCase())
  }), [filter, ownedIds, search, slotFilter])
  const visibleBackgrounds = useMemo(() => backgrounds.filter(item => {
    const owned = ownedBackgroundIds.includes(item.id)
    return (filter === 'all' || (filter === 'owned' ? owned : !owned)) &&
      item.name.toLowerCase().includes(search.toLowerCase())
  }), [backgrounds, filter, ownedBackgroundIds, search])

  const canUnlock = (item: Outfit): boolean => {
    const rule = item.unlock
    if (rule.type === 'free') return true
    if (rule.type === 'coins') return coins >= rule.amount
    if (rule.type === 'streak') return streak >= rule.days
    if (rule.type === 'achievement') return achievements.includes(rule.achievementId)
    return xp >= rule.xp
  }

  const choosePreview = (item: Outfit) => {
    setPreviewId(item.id)
    onPreview(item)
  }

  const backgroundRuleText = (item: BackgroundDefinition) => item.unlock.type === 'free' ? 'Starter scene' : `${item.unlock.amount} coins`
  const canUnlockBackground = (item: BackgroundDefinition) => item.unlock.type === 'free' || coins >= item.unlock.amount

  const action = async (item: Outfit) => {
    setBusyId(item.id)
    setActionError('')
    try {
      if (!ownedIds.includes(item.id)) await onUnlock(item)
      else if (equippedIds.includes(item.id)) await onUnequip(item)
      else await onEquip(item)
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Could not update this outfit.')
    } finally {
      setBusyId('')
    }
  }

  const backgroundAction = async (item: BackgroundDefinition) => {
    setBackgroundBusyId(item.id)
    setActionError('')
    try {
      if (ownedBackgroundIds.includes(item.id)) await onEquipBackground(item.id)
      else await onUnlockBackground(item)
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Could not update this background.')
    } finally {
      setBackgroundBusyId('')
    }
  }

  const previewOwned = ownedIds.includes(preview.id)
  const previewEquipped = equippedIds.includes(preview.id)
  const revertPreview = () => {
    const equippedInSlot = [...equippedIds].reverse().map(id => outfitCatalog.find(item => item.id === id)).find(item => item?.slot === preview.slot)
    setPreviewId(equippedInSlot?.id ?? outfitCatalog.find(item => item.unlock.type === 'free' && item.slot === preview.slot)?.id ?? 'barely-hatched')
  }
  const previewEligible = canUnlock(preview)

  return <div className="outfit-store">
    <header className="store-page-heading">
      <div><span className="eyebrow">YOUR LITTLE STYLE STUDIO</span><h1>{storeMode === 'outfits' ? 'Wardrobe' : 'Study backdrops'}</h1><p>Try a look on your duck before you wear it.</p></div>
      <div className="store-mode-tabs" role="tablist" aria-label="Store category">
        <button role="tab" aria-selected={storeMode === 'outfits'} className={storeMode === 'outfits' ? 'active' : ''} onClick={() => { setStoreMode('outfits'); setFilter('all'); setSearch('') }}>Wardrobe</button>
        <button role="tab" aria-selected={storeMode === 'backgrounds'} className={storeMode === 'backgrounds' ? 'active' : ''} onClick={() => { setStoreMode('backgrounds'); setFilter('all'); setSearch('') }}>Backdrops</button>
      </div>
    </header>
    {storeMode === 'outfits' ? <>
    <section className="wardrobe-workspace">
      <article className="wardrobe-preview-panel">
        <div className="wardrobe-preview-label"><span>LIVE TRY-ON</span><span className={`shop-rarity rarity-${preview.rarity}`}>{preview.rarity}</span></div>
        <div className="shop-preview-scene wardrobe-preview-scene" style={{ background: `radial-gradient(ellipse at 50% 44%, ${preview.color}78, transparent 57%), linear-gradient(145deg, #324e87, #182b59 58%, #352f75)` }}>
          <span className="shop-scene-orbit shop-orbit-one"/>
          <span className="shop-scene-orbit shop-orbit-two"/>
          <div className="preview-shadow"/>
          <Duck key={preview.id} equipped={equippedIds} previewItemId={preview.id} mood="idle" reducedMotion={reducedMotion}/>
          <span className="shop-stage-tag">{preview.slot} gear</span>
        </div>
        <div className="wardrobe-quick-slots" role="group" aria-label="Equipped gear slots">
          {([{ slot: 'head', label: 'Headgear' }, { slot: 'body', label: 'Clothes' }, { slot: 'prop', label: 'Accessories' }] as const).map(item => {
            const equippedItem = [...equippedIds].reverse().map(id => outfitCatalog.find(outfit => outfit.id === id)).find(outfit => outfit?.slot === item.slot)
            const slotPreview = preview.slot === item.slot
            return <button key={item.slot} className={slotPreview ? 'active' : ''} onClick={() => {
              setSlotFilter(item.slot)
              setFilter('all')
              setSearch('')
              setPreviewId(equippedItem?.id ?? outfitCatalog.find(outfit => outfit.slot === item.slot)?.id ?? preview.id)
            }} aria-label={`${item.label}: ${equippedItem?.name ?? 'empty slot'}`}>
              <small>{item.label}</small><b>{equippedItem?.name ?? 'Empty'}</b>
            </button>
          })}
          <button className="wardrobe-revert" onClick={revertPreview}>Revert</button>
        </div>
        <div className="shop-feature-copy wardrobe-feature-copy">
          <div className="shop-feature-kicker"><span>ON YOUR DUCK</span><span className={`shop-owned-state ${previewEquipped ? 'is-equipped' : ''}`}>{previewEquipped ? 'Equipped' : previewOwned ? 'Owned' : ruleText(preview.unlock)}</span></div>
          <h2>{preview.name}</h2>
          <p>{preview.description}</p>
          <div className="shop-feature-footer">
            <div className="store-wallet"><Coins size={17}/><b>{coins}</b><span>coins</span></div>
            <span className={`shop-owned-state ${previewEquipped ? 'is-equipped' : ''}`}>{previewEquipped ? 'On your duck' : previewOwned ? 'Ready to wear' : ruleText(preview.unlock)}</span>
          </div>
          <button className="shop-feature-action" disabled={busyId === preview.id || (!previewOwned && !previewEligible)} onClick={() => void action(preview)}>
            {busyId === preview.id ? 'Saving…' : previewEquipped ? 'UNEQUIP LOOK' : previewOwned ? 'WEAR THIS LOOK' : previewEligible && preview.unlock.type === 'coins' ? `BUY · ${preview.unlock.amount} COINS` : previewEligible ? 'UNLOCK LOOK' : `LOCKED · ${ruleText(preview.unlock)}`}
          </button>
        </div>
      </article>
      <section className="wardrobe-catalog-panel" aria-label="Outfit catalog">
        <div className="wardrobe-catalog-heading"><div><small>YOUR WARDROBE</small><h2>{visible.length} pieces <span>· mix, match, and preview</span></h2></div>
          <label className="store-search"><Search size={16}/><input aria-label="Search outfits" value={search} onChange={event => setSearch(event.target.value)} placeholder="Find a look"/></label>
        </div>
        <div className="wardrobe-category-tabs" role="tablist" aria-label="Clothing category">
          {([{ id: 'all', label: 'Everything' }, { id: 'head', label: 'Headgear' }, { id: 'body', label: 'Clothes' }, { id: 'prop', label: 'Accessories' }] as const).map(tab => <button key={tab.id} role="tab" aria-selected={slotFilter === tab.id} className={slotFilter === tab.id ? 'active' : ''} onClick={() => setSlotFilter(tab.id)}>{tab.label}</button>)}
        </div>
        <div className="store-filters">
          {(['all', 'owned', 'locked'] as const).map(value => <button key={value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{value === 'all' ? 'All pieces' : value === 'owned' ? 'My collection' : 'To unlock'}</button>)}
        </div>
        {actionError && <p className="store-action-error" role="alert">{actionError}</p>}
        <div className="shop-outfit-grid">
          {visible.map(item => {
            const owned = ownedIds.includes(item.id)
            const equipped = equippedIds.includes(item.id)
            return <button key={item.id} className={`shop-carousel-item ${previewId === item.id ? 'active' : ''} ${owned ? 'owned' : 'locked'}`} onClick={() => choosePreview(item)} aria-label={`Preview ${item.name}${equipped ? ', equipped' : owned ? ', owned' : `, unlock: ${ruleText(item.unlock)}`}`}>
              <span className="shop-carousel-art" style={{ background: `linear-gradient(145deg, ${item.color}, ${item.accent})` }}>
                <Duck compact equipped={equippedIds} previewItemId={item.id} reducedMotion={reducedMotion}/>
                <span className="shop-carousel-status">{equipped ? <Check size={13}/> : owned ? <Check size={13}/> : <LockKeyhole size={12}/>}</span>
              </span>
              <span className="shop-carousel-name">{item.name}</span>
              <span className="shop-carousel-meta">{equipped ? 'Equipped' : owned ? 'Owned' : ruleText(item.unlock)}</span>
            </button>
          })}
          {!visible.length && <p className="shop-no-outfits">No outfits match those filters.</p>}
        </div>
      </section>
    </section>
    </> : <>
      <section className="store-showcase background-showcase">
        <div className="shop-preview-scene background-preview-scene" style={{ background: `linear-gradient(180deg, ${backgroundPreview.palette[0]}, ${backgroundPreview.palette[1]})` }}>
          <div className={`background-art scene-${backgroundPreview.id}`} aria-hidden="true"><span className="scene-sun"/><span className="scene-back-hill"/><span className="scene-front-hill"/><span className="scene-desk"/><span className="scene-detail"/></div>
          <div className="preview-shadow"/>
          <Duck key={`${backgroundPreview.id}-${equippedIds.join('-')}`} equipped={equippedIds} mood="idle" reducedMotion={reducedMotion}/>
          <span className="shop-stage-tag">Study backdrop</span>
        </div>
        <div className="shop-feature-copy">
          <div className="shop-feature-kicker"><span>QUACKTRACK BACKGROUND SHOP</span><span className={`shop-rarity rarity-${backgroundPreview.rarity}`}>{backgroundPreview.rarity}</span></div>
          <h1>{backgroundPreview.name}</h1>
          <p>{backgroundPreview.description}</p>
          <div className="background-scene-legend"><span className="scene-legend-swatch"/><span>Illustrated locally · available offline</span></div>
          <div className="shop-feature-footer">
            <div className="store-wallet"><Coins size={17}/><b>{coins}</b><span>coins</span></div>
            <span className={`shop-owned-state ${activeBackgroundId === backgroundPreview.id ? 'is-equipped' : ''}`}>{activeBackgroundId === backgroundPreview.id ? 'Selected for your study corner' : ownedBackgroundIds.includes(backgroundPreview.id) ? 'In your collection' : backgroundRuleText(backgroundPreview)}</span>
          </div>
          <button className="shop-feature-action" disabled={backgroundBusyId === backgroundPreview.id || (!ownedBackgroundIds.includes(backgroundPreview.id) && !canUnlockBackground(backgroundPreview))} onClick={() => void backgroundAction(backgroundPreview)}>
            {backgroundBusyId === backgroundPreview.id ? 'Saving…' : activeBackgroundId === backgroundPreview.id ? 'SELECTED' : ownedBackgroundIds.includes(backgroundPreview.id) ? 'SELECT BACKGROUND' : canUnlockBackground(backgroundPreview) && backgroundPreview.unlock.type === 'coins' ? `BUY · ${backgroundPreview.unlock.amount} COINS` : 'LOCKED'}
          </button>
        </div>
      </section>
      <div className="store-toolbar"><div><small>YOUR BACKDROPS</small><h2>{visibleBackgrounds.length} scenes <span>· 2 free starters · 8 unlockables</span></h2></div>
        <label className="store-search"><Search size={16}/><input aria-label="Search backgrounds" value={search} onChange={event => setSearch(event.target.value)} placeholder="Find a background"/></label>
      </div>
      {actionError && <p className="store-action-error" role="alert">{actionError}</p>}
      <div className="store-filters">
        {(['all', 'owned', 'locked'] as const).map(value => <button key={value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{value === 'all' ? 'All scenes' : value === 'owned' ? 'My collection' : 'To unlock'}</button>)}
      </div>
      <div className="shop-outfit-carousel background-carousel" aria-label="Background selection">
        {visibleBackgrounds.map(item => {
          const owned = ownedBackgroundIds.includes(item.id)
          return <button key={item.id} className={`shop-carousel-item ${backgroundPreviewId === item.id ? 'active' : ''} ${owned ? 'owned' : 'locked'}`} onClick={() => setBackgroundPreviewId(item.id)} aria-label={`Preview ${item.name}${owned ? ', owned' : `, unlock: ${backgroundRuleText(item)}`}`}>
            <span className={`background-thumb-art scene-${item.id}`} style={{ backgroundColor: item.palette[0] }}><i/><b/><em/></span>
            <span className="shop-carousel-name">{item.name}</span>
            <span className="shop-carousel-meta">{activeBackgroundId === item.id ? 'Selected' : owned ? 'Owned' : backgroundRuleText(item)}</span>
          </button>
        })}
        {!visibleBackgrounds.length && <p className="shop-no-outfits">No backgrounds match those filters.</p>}
      </div>
    </>}
    <nav className="wardrobe-hud-rail" aria-label="Game shortcuts">
      <button className="active" aria-current="page"><span className="hud-square"><ShoppingBag size={16}/></span><small>Store</small></button>
      <button onClick={onShowCharacters}><span className="hud-square"><UsersRound size={16}/></span><small>Characters</small></button>
      <button onClick={onShowFruitPets}><span className="hud-square"><Apple size={16}/></span><small>Fruit Pets</small></button>
      <button onClick={onOpenGames}><span className="hud-square"><Gamepad2 size={16}/></span><small>Games</small></button>
    </nav>
  </div>
}
