// src/pages/Inventory.jsx
import { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import Modal from '../components/Modal';
import Header from '../components/Header';
import BooksTable from '../components/BooksTable';
import Loading from './Loading';
import useLibraryData, { url } from '../hooks/useLibraryData';
import { useAuth } from '../context/AuthContext';

const Inventory = () => { 
  const { storeId } = useParams();
  const [searchParams] = useSearchParams();
  const searchTerm = searchParams.get('search') || '';
  const { books, authors, inventory, setInventory, storeBooks, isLoading, authorMap } = useLibraryData({ storeId, searchTerm });
  const { isAuthenticated } = useAuth();
  
  
  const [activeTab, setActiveTab] = useState('books');
  const [showModal, setShowModal] = useState(false);
  const [editingRowId, setEditingRowId] = useState(null);
  const [editPrice, setEditPrice] = useState('');
  
 
  const [selectedBookId, setSelectedBookId] = useState('');
  const [newBookPrice, setNewBookPrice] = useState('');
  const [bookSearchTerm, setBookSearchTerm] = useState('');

 
  const storeInventoryItems = useMemo(() => {
    if (!storeId) return [];
    return inventory.filter((item) => item.store_id === parseInt(storeId, 10));
  }, [inventory, storeId]);

  
  const enrichedStoreBooks = useMemo(() => {
    return storeBooks.map((book) => {
      const inventoryItem = storeInventoryItems.find((item) => item.book_id === book.id);
      return {
        ...book,
        inventory_id: inventoryItem?.id || null,
        price: inventoryItem?.price || null,
      };
    });
  }, [storeBooks, storeInventoryItems]);

 
  const view = 'books';
  useEffect(() => {
    if (view === 'authors' || view === 'books') {
      setActiveTab(view);
    }
  }, [view]);

 
  const availableBooks = useMemo(() => {
    if (!storeId) return [];
    const storeInventoryBookIds = storeInventoryItems.map(item => item.book_id);
    return books.filter(book => !storeInventoryBookIds.includes(book.id));
  }, [books, storeInventoryItems, storeId]);

  
  const filteredAvailableBooks = useMemo(() => {
    if (!bookSearchTerm.trim()) {
      return availableBooks.slice(0, 7);
    }
    const lowerSearch = bookSearchTerm.toLowerCase();
    return availableBooks.filter(book => 
      book.name.toLowerCase().includes(lowerSearch)
    );
  }, [availableBooks, bookSearchTerm]);

 
  const openModal = () => {
    if (!isAuthenticated) {
      alert('Please sign in to add books to inventory');
      return;
    }
    setShowModal(true);
    setSelectedBookId('');
    setNewBookPrice('');
    setBookSearchTerm('');
  };
  
  const closeModal = () => {
    setShowModal(false);
    setEditingRowId(null);
    setEditPrice('');
    setSelectedBookId('');
    setNewBookPrice('');
    setBookSearchTerm('');
  };

  
  const deleteInventoryItem = useCallback(async (inventoryId, bookName) => {
    if (!isAuthenticated) {
      alert('Please sign in to delete inventory items');
      return;
    }
    if (window.confirm(`Are you sure you want to remove "${bookName}" from this store's inventory?`)) {
      try {
        const response = await fetch(`${url}/inventory/${inventoryId}`, {
          method: 'DELETE',
        });
        if (response.ok) {
          setInventory((prevInventory) => prevInventory.filter((item) => item.id !== inventoryId));
          setEditingRowId(null);
          setEditPrice('');
        } else {
          alert('Failed to delete inventory item. Please try again.');
        }
      } catch (error) {
        console.error('Error deleting inventory item:', error);
        alert('Error deleting inventory item. Please try again.');
      }
    }
  }, [setInventory, isAuthenticated]);

  
  const handleEdit = useCallback((book) => {
    if (!isAuthenticated) {
      alert('Please sign in to edit inventory items');
      return;
    }
    setEditingRowId(book.inventory_id);
    setEditPrice(book.price?.toString() || '');
  }, [isAuthenticated]);

  
  const handleSavePrice = useCallback(async (inventoryId) => {
    const price = parseFloat(editPrice);
    if (isNaN(price) || price <= 0) {
      alert('Please enter a valid price');
      return;
    }

    const inventoryItem = storeInventoryItems.find((item) => item.id === inventoryId);
    if (!inventoryItem) return;

    const updatedItem = { ...inventoryItem, price };

    try {
      const response = await fetch(`${url}/inventory/${inventoryId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedItem),
      });

      if (response.ok) {
        const savedItem = await response.json();
        setInventory((prevInventory) =>
          prevInventory.map((item) => (item.id === inventoryId ? savedItem : item))
        );
        setEditingRowId(null);
        setEditPrice('');
      } else {
        alert('Failed to update inventory item. Please try again.');
      }
    } catch (error) {
      console.error('Error updating inventory item:', error);
      alert('Error updating inventory item. Please try again.');
    }
  }, [editPrice, storeInventoryItems, setInventory]);

  // Cancel editing
  const handleCancel = useCallback(() => {
    setEditingRowId(null);
    setEditPrice('');
  }, []);

  // Custom delete handler for BooksTable
  const handleDelete = useCallback((book) => {
    if (book.inventory_id) {
      deleteInventoryItem(book.inventory_id, book.name);
    }
  }, [deleteInventoryItem]);

  // Add new book to inventory
  const handleAddBook = useCallback(async () => {
    if (!selectedBookId || !newBookPrice) {
      alert('Please select a book and enter a price');
      return;
    }

    const price = parseFloat(newBookPrice);
    if (isNaN(price) || price <= 0) {
      alert('Please enter a valid price');
      return;
    }

    const newInventoryItem = {
      book_id: parseInt(selectedBookId, 10),
      store_id: parseInt(storeId, 10),
      price: price,
    };

    try {
      const response = await fetch(`${url}/inventory`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newInventoryItem),
      });

      if (response.ok) {
        const createdItem = await response.json();
        setInventory((prevInventory) => [...prevInventory, createdItem]);
        closeModal();
      } else {
        alert('Failed to add book to inventory. Please try again.');
      }
    } catch (error) {
      console.error('Error adding book to inventory:', error);
      alert('Error adding book to inventory. Please try again.');
    }
  }, [selectedBookId, newBookPrice, storeId, setInventory]);

  if (isLoading) {
    return <Loading />;
  }

  return (
    <div className="py-6">
      <div className="flex mb-4 w-full justify-center items-center">
        <button
          onClick={() => setActiveTab('books')}
          className={`px-4 border-b-2 py-2 ${activeTab === 'books' ? 'border-b-main' : 'border-b-transparent'}`}
        >
          Books
        </button>
        <button
          onClick={() => setActiveTab('authors')}
          className={`px-4 border-b-2 py-2 ${activeTab === 'authors' ? 'border-b-main' : 'border-b-transparent'}`}
        >  
          Authors
        </button>
      </div>

      <Header addNew={openModal} title={`Store Inventory`} buttonTitle="Add to inventory" />

      {activeTab === 'books' ? (
        enrichedStoreBooks.length > 0 ? (
          <BooksTable
            books={enrichedStoreBooks}
            authors={authors}
            editingRowId={editingRowId}
            setEditingRowId={setEditingRowId}
            editName={editPrice}
            setEditName={setEditPrice}
            setBooks={() => {}}
            deleteBook={handleDelete}
            columnsConfig={['id', 'name', 'pages', 'author', 'price', 'actions']}
            onEdit={handleEdit}
            onSave={handleSavePrice}
            onCancel={handleCancel}
            editField="price"
            editValueKey="inventory_id"
          />
        ) : (
          <p className="text-gray-600">No books found in this store.</p>
        )
      ) : (
        <p className="text-gray-600">No authors with books in this store.</p>
      )}

      <Modal
        title="Add Book to Store"
        save={handleAddBook}
        cancel={closeModal}
        show={showModal}
        setShow={setShowModal}
      >
        <div className="flex flex-col gap-4 w-full">
          <div>
            <label htmlFor="book_search" className="block text-gray-700 font-medium mb-1">
              Search and Select Book
            </label>
            <input
              id="book_search"
              type="text"
              value={bookSearchTerm}
              onChange={(e) => setBookSearchTerm(e.target.value)}
              className="border border-gray-300 rounded p-2 w-full mb-2"
              placeholder="Search by book title..."
            />
            <div className="border border-gray-300 rounded max-h-48 overflow-y-auto">
              <select
                id="book_select"
                value={selectedBookId}
                onChange={(e) => setSelectedBookId(e.target.value)}
                className="border-0 rounded p-2 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                size={Math.min(Math.max(filteredAvailableBooks.length, 1), 7)}
              >
                {filteredAvailableBooks.length > 0 ? (
                  filteredAvailableBooks.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.name} - {authorMap[book.author_id]?.name || 'Unknown Author'} ({book.page_count} pages)
                    </option>
                  ))
                ) : (
                  <option value="" disabled>
                    {bookSearchTerm ? 'No books found matching your search' : 'No books available to add'}
                  </option>
                )}
              </select>
            </div>
            {!bookSearchTerm && filteredAvailableBooks.length > 7 && (
              <p className="text-sm text-gray-500 mt-1">
                Showing first 7 of {availableBooks.length} available books. Use search above to find more.
              </p>
            )}
            {bookSearchTerm && filteredAvailableBooks.length > 0 && (
              <p className="text-sm text-gray-500 mt-1">
                Found {filteredAvailableBooks.length} book(s) matching "{bookSearchTerm}"
              </p>
            )}
          </div>

          <div>
            <label htmlFor="price" className="block text-gray-700 font-medium mb-1">
              Price
            </label>
            <input
              id="price"
              type="number"
              step="0.01"
              value={newBookPrice}
              onChange={(e) => setNewBookPrice(e.target.value)}
              className="border border-gray-300 rounded p-2 w-full"
              placeholder="Enter Price (e.g., 29.99)"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Inventory;