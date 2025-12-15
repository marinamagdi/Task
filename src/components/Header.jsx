import React from 'react'
import Searchbar from './Searchbar'
import { useAuth } from '../context/AuthContext'

const Header = ({addNew, title, buttonTitle, showAddButton = true}) => {
  const { isAuthenticated } = useAuth()

  return (
    <div className='flex justify-between items-center'>
    <div className='flex items-center gap-2 '>
      <h1 className='text-lg '>{title || 'Authors List'}</h1>
      <Searchbar />
    </div>
    {showAddButton && (
      <button 
        className={`rounded px-4 py-2 ${
          isAuthenticated 
            ? 'bg-main text-white hover:bg-main/90 cursor-pointer' 
            : 'bg-gray-300 text-gray-500 cursor-not-allowed opacity-50'
        }`}
        onClick={() => {
          if (isAuthenticated) {
            addNew()
          }
        }}
        disabled={!isAuthenticated}
      >
        {buttonTitle || `Add New ${title.split(" ")[0]}`}
      </button>
    )}
   </div>
  )
}

export default Header