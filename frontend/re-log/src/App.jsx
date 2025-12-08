import { useState } from 'react'
import Homepage from './pages/Homepage';
import Header from './components/Header';
import Footer from './components/Footer';
import Signup from './pages/Authentication/Signup'
import Login from './pages/Authentication/Login';




const  App = () => {
  const [currentPage, SetCurrentPage] = useState('home')

  const HandleNavigate = (page) => {
    SetCurrentPage(page);
    if (page == 'home') {
        return
    }

    window.scrollTo(0, 0);
  }


  return (
    <>
      <div>
        <Header  currentPage={currentPage} onNavigate={HandleNavigate}/>
        <main>
          {currentPage === 'home' && (
            <Homepage onNavigate={HandleNavigate} />
          )}

          {currentPage === 'signup' && (
            <Signup onNavigate={HandleNavigate}/>
          )}
           {currentPage === 'login' && (
            <Login onNavigate={HandleNavigate}/>
          )}
        </main>
        {/* {currentPage == 'home'} */}
        <Footer
          currentPage={currentPage}
          onNavigate={HandleNavigate}

        />
      </div>
    </>
  )
}

export default App
