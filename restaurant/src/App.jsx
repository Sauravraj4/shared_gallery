import React,{useState,useEffect} from 'react'
import Cmp1 from './cmp1'
import Cmp2 from './cmp2'
import Cmp3 from './cmp3';
const App = () => {
  const[data,setData]=useState([]);
  function dataUpdate(){
    fetch('https://shared-gallery-1.onrender.com')
    .then((res)=>res.json())
    .then((result)=>setData(result))
    .catch((err)=>console.error(err));
  }
  useEffect(()=>{
    dataUpdate();
  },[]);
  return (
    <>
    <div className='relative flex flex-col'>
      <div className='h-[55vh] sm:h-[75vh] lg:h-screen bg-black flex flex-col'>
        <h1 className='text-white text-center pt-5 pb-2 text-2xl sm:text-3xl font-bold'>Photo Gallery</h1>
        <div className='flex-1 min-h-0'>
          <Cmp1/>
        </div>
      </div>
      <div className='max-w-7xl mx-auto w-full px-4 sm:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-6'>
        <p className='text-lg sm:text-2xl font-bold text-center md:text-left max-w-3xl'>
          Welcome to the gallery.
          This space is built to let great visuals speak for themselves—no clutter, no distractions.
          Whether you're here for inspiration, moodboarding, or simply a good scroll,
          take your time exploring the collection.
        </p>
        <img
          src='Gemini_Generated_Image_393ea47929555d1f.png'
          alt='loaded logo...'
          className='w-40 sm:w-56 md:w-64 h-auto object-contain shrink-0'
        />
      </div>
      <div className='min-h-screen'><Cmp3 loadData={dataUpdate}/></div>
    </div>
    </>
  )
}

export default App