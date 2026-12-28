import { CalendarClock, CloudOff, Sparkles } from 'lucide-react'
import Duck from '../Duck'

export default function WelcomePage({ onStart, canInstall, onInstall }: { onStart: () => void; canInstall: boolean; onInstall: () => void }) {
  return <main className="welcome-page">
    <header className="welcome-top"><div className="loading-brand"><span className="brand-duck">Q</span><b>QuackTrack</b></div><span className="offline-badge"><CloudOff size={15}/>Offline-first · no account needed</span></header>
    <section className="welcome-hero">
      <div className="welcome-copy"><span className="eyebrow">YOUR LITTLE STUDY SIDEKICK</span><h1>A cozy place to<br/><em>get things done.</em></h1><p>Plan your schoolwork, find a gentle rhythm, and cheer on your duck. Your tasks stay on this device.</p><button className="primary big-button" onClick={onStart}>Start free offline <span>→</span></button>
        {canInstall ? <button className="install-link" onClick={onInstall}>Install app on this device</button> : <small className="install-hint">On Android, use Chrome’s menu → “Install app” after you open your hosted QuackTrack link.</small>}
      </div>
      <div className="welcome-mascot"><span className="welcome-sparkle sparkle-one">✦</span><span className="welcome-sparkle sparkle-two">✦</span><Duck mood="idle" equipped={['barely-hatched','campus-id']}/><span className="hello-bubble">Hi, friend!<small>Kumusta?</small></span></div>
    </section>
    <section className="welcome-features">
      <article><span className="feature-icon purple"><CalendarClock size={22}/></span><div><h2>Smart work chunks</h2><p>Turn a big assignment into a doable next step.</p></div></article>
      <article><span className="feature-icon teal"><CloudOff size={22}/></span><div><h2>Offline 3-day alerts</h2><p>Check upcoming deadlines whenever you open the app.</p></div></article>
      <article><span className="feature-icon gold"><Sparkles size={22}/></span><div><h2>Your evolving duck</h2><p>Earn little rewards for meaningful progress.</p></div></article>
    </section>
    <footer className="welcome-foot">Made for student life in Albay, one small win at a time.</footer>
  </main>
}
