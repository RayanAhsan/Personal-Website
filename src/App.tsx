import { useEffect } from 'react'
import { About } from './components/About'
import { AlsoBuilt } from './components/AlsoBuilt'
import { Backdrop } from './components/Backdrop'
import { Contact } from './components/Contact'
import { Experience } from './components/Experience'
import { Header, visit } from './components/Header'
import { Hero } from './components/Hero'
import { Intro } from './components/Intro'
import { Tools } from './components/Tools'
import { Work } from './components/Work'
import { startScrolling } from './lib/motion'

export default function App() {
  useEffect(() => {
    startScrolling()
    const id = location.hash.slice(1)
    if (id) requestAnimationFrame(() => visit(id))
  }, [])

  return (
    <>
      <a className="skip" href="#work" onClick={(e) => (e.preventDefault(), visit('work'))}>
        Skip to selected work
      </a>
      <Backdrop />
      <Header />
      <main>
        <Hero />
        <Intro />
        <Work />
        <AlsoBuilt />
        <Experience />
        <About />
        <Tools />
        <Contact />
      </main>
    </>
  )
}
