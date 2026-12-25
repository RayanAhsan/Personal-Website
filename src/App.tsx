import { useEffect } from 'react'
import { About } from './components/About'
import { AlsoBuilt } from './components/AlsoBuilt'
import { Backdrop } from './components/Backdrop'
import { Contact } from './components/Contact'
import { Cursor } from './components/Cursor'
import { Experience } from './components/Experience'
import { Header, visit } from './components/Header'
import { Hero } from './components/Hero'
import { Intro } from './components/Intro'
import { Tools } from './components/Tools'
import { Work } from './components/Work'
import { keepMeasured, startScrolling } from './lib/motion'

export default function App() {
  useEffect(() => {
    startScrolling()
    const stop = keepMeasured()
    const id = location.hash.slice(1)
    const go = id ? setTimeout(() => visit(id), 350) : 0
    return () => (clearTimeout(go), stop())
  }, [])

  return (
    <>
      <a className="skip" href="#work" onClick={(e) => (e.preventDefault(), visit('work'))}>
        Skip to selected work
      </a>
      <Backdrop />
      <Header />
      <Cursor />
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
