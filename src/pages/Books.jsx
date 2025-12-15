import React, { useEffect, useState, useMemo, useCallback } from 'react';
import Header from '../components/Header';
import Loading from './Loading';
import BooksTable from '../components/BooksTable';
import { useSearchParams } from 'react-router-dom';
import Modal from '../components/Modal';
import useLibraryData, { url } from '../hooks/useLibraryData';
import { useAuth } from '../context/AuthContext';

const Books = () => {
  const { books, setBooks, authors, setAuthors } = useLibraryData();
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [editingRowId, setEditingRowId] = useState(null);
  const [editName, setEditName] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newBook, setNewBook] = useState({
    author_id: '',
    name: '',
    page_count: '',
  });

 
  useEffect(() => {
    const search = searchParams.get('search') || '';
    setSearchTerm(search);
  }, [searchParams]);

  
  const filteredBooks = useMemo(() => {
    if (!searchTerm.trim()) return books;
    const lowerSearch = searchTerm.toLowerCase();
    return books.filter((book) =>
      Object.values(book).some((value) =>
        String(value).toLowerCase().includes(lowerSearch)
      )
    );
  }, [books, searchTerm]);

 
  const deleteBook = useCallback(async (id, name) => {
    if (!isAuthenticated) {
      alert('Please sign in to delete books');
      return;
    }
    if (window.confirm(`Are you sure you want to delete "${name}"?`)) {
      try {
        const response = await fetch(`${url}/books/${id}`, {
          method: 'DELETE',
        });
        if (response.ok) {
          setBooks((prevBooks) => prevBooks.filter((book) => book.id !== id));
          setEditingRowId(null);
          setEditName('');
        } else {
          alert('Failed to delete book. Please try again.');
        }
      } catch (error) {
        console.error('Error deleting book:', error);
        alert('Error deleting book. Please try again.');
      }
    }
  }, [setBooks, isAuthenticated]);

 
  
  const handleAddNew = useCallback(async () => {
    if (!newBook.author_id || !newBook.name || !newBook.page_count) {
      alert('All fields are required');
      return;
    }

    const newBookObject = {
      author_id: parseInt(newBook.author_id),
      name: newBook.name,
      page_count: parseInt(newBook.page_count),
    };

    try {
      const response = await fetch(`${url}/books`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newBookObject),
      });

      if (response.ok) {
        const createdBook = await response.json();
        setBooks((prevBooks) => [...prevBooks, createdBook]);
        setNewBook({ author_id: '', name: '', page_count: '' });
        setShowModal(false);
      } else {
        alert('Failed to create book. Please try again.');
      }
    } catch (error) {
      console.error('Error creating book:', error);
      alert('Error creating book. Please try again.');
    }
  }, [newBook, setBooks]);

  
  const handleOpenModal = useCallback(() => {
    if (!isAuthenticated) {
      alert('Please sign in to add books');
      return;
    }
    setShowModal(true);
  }, [isAuthenticated]);
  const handleCloseModal = useCallback(() => setShowModal(false), []);

  return (
    <div className="py-6">
      <Header addNew={handleOpenModal} title="Books List" />
      {books.length > 0 ? (
        <BooksTable
          books={filteredBooks}
          authors={authors}
          editingRowId={editingRowId}
          setEditingRowId={setEditingRowId}
          editName={editName}
          setEditName={setEditName}
          setBooks={setBooks}
          deleteBook={deleteBook}
        />
      ) : (
        <Loading />
      )}
      <Modal
        title="New Book"
        save={handleAddNew}
        cancel={handleCloseModal}
        show={showModal}
        setShow={setShowModal}
      >
        <div className="flex flex-col gap-4 w-full">
          <div>
            <label htmlFor="name" className="block text-gray-700 font-medium mb-1">
              Book Name
            </label>
            <input
              id="name"
              type="text"
              value={newBook.name}
              onChange={(e) => setNewBook({ ...newBook, name: e.target.value })}
              className="border border-gray-300 rounded p-2 w-full"
              placeholder="Enter Book Name"
              required
            />
          </div>
          <div>
            <label htmlFor="page_count" className="block text-gray-700 font-medium mb-1">
              Number of Pages
            </label>
            <input
              id="page_count"
              type="number"
              value={newBook.page_count}
              onChange={(e) => setNewBook({ ...newBook, page_count: e.target.value })}
              className="border border-gray-300 rounded p-2 w-full"
              placeholder="Enter Page Count"
              required
            />
          </div>
          <div>
            <label htmlFor="author_id" className="block text-gray-700 font-medium mb-1">
              Author
            </label>
            <select
              id="author_id"
              value={newBook.author_id}
              onChange={(e) => setNewBook({ ...newBook, author_id: e.target.value })}
              className="border border-gray-300 rounded p-2 w-full"
              required
            >
              <option value="" disabled>Select an Author</option>
              {authors.map((author) => (
                <option key={author.id} value={author.id}>
                  {author.first_name} {author.last_name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Books;