// src/hooks/useLibraryData.js
export const url =
  import.meta.env.VITE_API_MODE === 'mock'
    ? import.meta.env.VITE_MOCK_API_URL
    : import.meta.env.VITE_REAL_API_URL;
import { useEffect, useState, useMemo } from 'react';

const useLibraryData = ({ storeId = null, searchTerm = '' } = {}) => {
 
  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [stores, setStores] = useState([]);
  const [inventory, setInventory] = useState([]);

  
  useEffect(() => {
    fetch(`${url}/stores`)
      .then((response) => response.json())
      .then((data) => setStores(Array.isArray(data) ? data : [data]))
      .catch((error) => console.error('Error fetching stores:', error));

    fetch(`${url}/books`)
      .then((response) => response.json())
      .then((data) =>
      {
        
        setBooks(Array.isArray(data) ? data : [data])
      }
       
    )
      .catch((error) => console.error('Error fetching books:', error));

    fetch(`${url}/authors`)
      .then((response) => response.json())
      .then((data) => setAuthors(Array.isArray(data) ? data : [data]))
      .catch((error) => console.error('Error fetching authors:', error));

    fetch(`${url}/inventory`)
      .then((response) => response.json())
      .then((data) => setInventory(Array.isArray(data) ? data : [data]))
      .catch((error) => console.error('Error fetching inventory:', error));
  }, []);

  
  const authorMap = useMemo(() => {
    return authors.reduce((map, author) => {
      map[author.id] = { ...author, name: `${author.first_name} ${author.last_name}` };
      return map;
    }, {});
  }, [authors]);

  const storeMap = useMemo(() => {
    return stores.reduce((map, store) => {
      map[store.id] = store;
      return map;
    }, {});
  }, [stores]);

  
  const storeBooks = useMemo(() => {
    if (!storeId) return books;

    const storeInventory = inventory.filter((item) => item.store_id === parseInt(storeId, 10));

    let filteredBooks = books
      .filter((book) => storeInventory.some((item) => item.book_id === book.id))
      .map((book) => {
        const inventoryItem = storeInventory.find((item) => item.book_id === book.id);
        return { ...book, price: inventoryItem ? inventoryItem.price : null };
      });

    if (searchTerm.trim()) {
      const lowerSearch = searchTerm.toLowerCase();
      filteredBooks = filteredBooks.filter((book) =>
        Object.values({ ...book, author_name: authorMap[book.author_id]?.name || 'Unknown Author' })
          .some((value) => String(value).toLowerCase().includes(lowerSearch))
      );
    }

    return filteredBooks;
  }, [storeId, books, inventory, searchTerm, authorMap]);

  
  const booksWithStores = useMemo(() => {
    return books.map((book) => {
      const bookInventory = inventory.filter((item) => item.book_id === book.id);
      const bookStores = bookInventory.map((item) => ({
        name: storeMap[item.store_id]?.name || 'Unknown Store',
        price: item.price,
      }));

      return {
        title: book.name,
        author: authorMap[book.author_id]?.name || 'Unknown Author',
        stores: bookStores,
      };
    });
  }, [books, inventory, authorMap, storeMap]);

  
  const isLoading = !books.length || !authors.length || !stores.length || !inventory.length;

  return {
    books,
    setBooks,
    authors,
    setAuthors,
    stores,
    setStores,
    inventory,
    setInventory,
    authorMap,
    storeMap,
    storeBooks,
    booksWithStores,
    isLoading,
    currentStore: stores.find((store) => store.id === parseInt(storeId, 10)),
  };
};

export default useLibraryData;