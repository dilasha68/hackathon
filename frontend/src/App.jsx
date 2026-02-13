import { useState } from 'react'
import './App.css'
import VoiceTextChat from './components/VoiceTextChat'
import AdminPanel from './components/AdminPanel'

const navLinks = [
  { label: 'नागरिक वडापत्र · Citizen Charter', href: '#citizen-charter' },
  { label: 'सूचना पाटी · Notice Board', href: '#notice-board' },
  { label: 'महत्त्वपूर्ण लिङ्क · Important Links', href: '#important-links' },
]

const heroStats = [
  { label: 'दैनिक राहदानी सोधपुछ · Daily Queries', value: '2,350+' },
  { label: 'दूतावास सहायतामा · Embassy Support', value: '123' },
  { label: 'सन्तुष्टि दर · Satisfaction', value: '94%' },
]

const charterItems = [
  'राहदानी, नागरिकता र PAN को एकीकृत दिशानिर्देश।',
  'DAO, विभाग र दूतावासमार्फत सेवा समयसीमा।',
  'आवश्यक कागजात, शुल्क र फर्म सम्बन्धी चरणबद्ध विवरण।',
]

const noticeItems = [
  { title: 'अत्यावश्यक राहदानी (Urgent) को ताजा मिति', date: '२०७८-११-१५' },
  { title: 'अनलाइन फारम अद्यावधिक - QR सहित', date: '२०७८-११-०५' },
  { title: 'दूतावास सेवामा परामर्श हेल्पडेस्क', date: '२०७८-१०-२८' },
]

const importantLinks = [
  { label: 'गृह मन्त्रालय · Ministry of Home Affairs', href: 'https://www.moha.gov.np/' },
  { label: 'परराष्ट्र मन्त्रालय · Ministry of Foreign Affairs', href: 'https://mofa.gov.np/' },
  { label: 'राहदानी विभाग · Department of Passports', href: 'https://www.nepalpassport.gov.np/' },
  { label: 'Citizen App · Citizen mobile application', href: 'https://moha.gov.np/page/citizen-app' },
]

const serviceHighlights = [
  {
    title: 'स्मार्ट खोज · Smart Retrieval',
    detail: 'स्थानीय ज्ञानभण्डार र OpenAI एकीकृत उत्तर।',
  },
  {
    title: 'स्वर + पाठ · Voice + Text',
    detail: 'नेपाली/अंग्रेजी आवाज र टाइप मार्फत संवाद।',
  },
  {
    title: 'दस्तावेज साझेदारी · Smart Files',
    detail: 'प्रश्नसँगै सम्बन्धित PDF/CSV स्वतः सिफारिस।',
  },
]

function App() {
  const [view, setView] = useState('chat')
  const [adminCode, setAdminCode] = useState('')
  const [inputCode, setInputCode] = useState('')
  const [codeError, setCodeError] = useState('')

  return (
    <div className="app-shell min-h-screen text-slate-900">
      <header className="gov-header border-b border-red-200">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="h-14 w-14 rounded-full bg-white flex items-center justify-center shadow-lg border border-red-100">
              <span className="text-xs font-semibold text-red-700">नेपाल</span>
            </div>
            <div>
              <p className="text-sm text-red-50 font-semibold tracking-wide">
                नेपाल सरकार | Government of Nepal
              </p>
              <h1 className="text-2xl font-bold text-white tracking-wide">
                सजिलो सेवा डिजिटल नागरिक प्लेटफर्म
              </h1>
              <p className="text-xs text-red-50 uppercase tracking-[0.35em]">
                Ministry of Home Affairs · Digital Governance
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 justify-end text-xs font-semibold">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="px-4 py-1.5 rounded-full border border-red-200/70 text-red-50 hover:bg-white/90 hover:text-red-700 transition"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </header>

      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-red-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3 text-sm font-medium">
          <button
            onClick={() => setView('chat')}
            className={`px-4 py-2 rounded-full border transition ${
              view === 'chat'
                ? 'border-red-500 text-red-700 bg-red-50'
                : 'border-transparent text-slate-500 hover:bg-slate-50'
            }`}
          >
            AI सहायक
          </button>
          <button
            onClick={() => setView('admin')}
            className={`px-4 py-2 rounded-full border transition ${
              view === 'admin'
                ? 'border-red-500 text-red-700 bg-red-50'
                : 'border-transparent text-slate-500 hover:bg-slate-50'
            }`}
          >
            Admin Console
          </button>
        </div>
      </nav>

      <section className="hero-section max-w-6xl mx-auto px-4 py-10 grid gap-6 lg:grid-cols-[2fr,1fr]">
        <div className="hero-card p-6 rounded-3xl bg-white/90 border border-red-100 shadow-xl relative overflow-hidden">
          <div className="flag-wave" />
          <p className="text-xs uppercase text-rose-500 tracking-[0.4em] relative z-10">
            नागरिकका लागि एकीकृत सहजीकरण
          </p>
          <h2 className="text-3xl font-semibold text-slate-900 relative z-10">
            पासपोर्ट, नागरिकता र PAN सेवामा AI-समर्थित मार्गदर्शन
          </h2>
          <p className="text-sm text-slate-600 mt-3 mb-6 relative z-10">
            प्रयोगकर्ता अनुकूल चरणहरू, शुल्क तुलना, आवश्यक कागजात तथा कार्यालय स्तरको सूचना एउटै प्लेटफर्ममा।
          </p>
          <div className="flex flex-wrap gap-4 relative z-10">
            {heroStats.map((stat) => (
              <div key={stat.label} className="px-4 py-3 rounded-2xl bg-red-50 border border-red-100 text-sm shadow-sm">
                <p className="text-xs uppercase tracking-wide text-red-500">{stat.label}</p>
                <p className="text-xl font-semibold text-red-700">{stat.value}</p>
              </div>
            ))}
          </div>
          <div className="hero-placeholder">
            Add hero photo here (drag a Nepal image into `frontend/src/assets/` and update CSS).
          </div>
        </div>

        <div className="gov-panel bg-white/95 border border-red-100 rounded-3xl p-6 shadow-xl space-y-5">
          <h3 className="text-sm font-semibold text-red-700 tracking-wide">
            डिजिटल राहदानी ड्यासबोर्ड
          </h3>
          <div className="flag-card rounded-2xl h-32" />
          <ul className="text-sm text-slate-600 space-y-2">
            {serviceHighlights.map((item) => (
              <li key={item.title} className="flex gap-2">
                <span className="text-red-500 mt-1">✦</span>
                <div>
                  <p className="font-semibold text-slate-800">{item.title}</p>
                  <p className="text-xs">{item.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 grid gap-6 lg:grid-cols-3 mb-10">
        <div id="citizen-charter" className="info-card">
          <p className="card-kicker">Citizen Charter</p>
          <h3 className="card-title">नागरिक वडापत्र</h3>
          <ul className="card-body">
            {charterItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div id="notice-board" className="info-card notice">
          <p className="card-kicker">Notice Board</p>
          <h3 className="card-title">सूचना पाटी</h3>
          <div className="card-body notices">
            {noticeItems.map((notice) => (
              <div key={notice.title}>
                <p className="notice-title">{notice.title}</p>
                <p className="notice-date">{notice.date}</p>
              </div>
            ))}
          </div>
        </div>
        <div id="important-links" className="info-card links">
          <p className="card-kicker">Important Links</p>
          <h3 className="card-title">महत्त्वपूर्ण लिङ्क</h3>
          <div className="card-body links-list">
            {importantLinks.map((link) => (
              <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </section>

      {view === 'chat' ? (
        <VoiceTextChat />
      ) : adminCode ? (
        <AdminPanel adminCode={adminCode} />
      ) : (
        <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center px-4 bg-gradient-to-br from-white to-slate-100">
          <div className="w-full max-w-md bg-white border border-red-100 rounded-3xl p-6 space-y-4 shadow-lg">
            <h2 className="text-xl font-semibold text-center text-red-700">Admin Access</h2>
            <p className="text-sm text-slate-500 text-center">
              Restricted console for dataset management. Provide the access code to continue.
            </p>
            <input
              type="password"
              value={inputCode}
              onChange={(e) => {
                setInputCode(e.target.value)
                setCodeError('')
              }}
              placeholder="Admin code"
              className="w-full rounded-2xl border border-slate-200 px-4 py-2 focus:outline-none focus:border-red-400"
            />
            {codeError && (
              <p className="text-sm text-red-500 text-center">{codeError}</p>
            )}
            <button
              onClick={() => {
                if (!inputCode.trim()) {
                  setCodeError('Code is required.')
                  return
                }
                setAdminCode(inputCode.trim())
                setInputCode('')
              }}
              className="w-full rounded-2xl bg-gradient-to-r from-red-600 to-red-500 text-white py-2 font-semibold tracking-wide shadow"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      <footer className="bg-slate-900 text-slate-200 text-xs py-3 text-center">
        © {new Date().getFullYear()} SajiloSewa · Government Service Companion
      </footer>
    </div>
  )
}

export default App
