import React, { useMemo } from 'react';
import Table from './Table/Table';
import TableActions from './ActionButton/TableActions';
import { url } from '../hooks/useLibraryData';
import { useAuth } from '../context/AuthContext';

const BooksTable = ({
  books,
  authors,
  editingRowId,
  setEditingRowId,
  editName,
  setEditName,
  setBooks,
  deleteBook,
  columnsConfig = ['id', 'name', 'pages', 'author', 'actions'], 
  onEdit, 
  onSave, 
  onCancel, 
  editField = 'name',
  editValueKey = 'id', 
}) => {
  const { isAuthenticated } = useAuth();
  const authorMap = useMemo(() => {
    return authors.reduce((map, author) => {
      map[author.id] = `${author.first_name} ${author.last_name}`;
      return map;
    }, {});
  }, [authors]);
  const enrichedBooks = useMemo(() => {
    return books.map((book) => ({
      ...book,
      author_name: authorMap[book.author_id] || 'Unknown Author',
    }));
  }, [books, authorMap]);

  
  const handleEdit = (book) => {
    const keyToMatch = editValueKey === 'inventory_id' ? book.inventory_id : book.id;
    setEditingRowId(keyToMatch);
    const valueToEdit = editField === 'price' ? (book.price?.toString() || '') : book.name;
    setEditName(valueToEdit);
  };

  
  const handleSave = async (id) => {
    if (onSave) {
     
      onSave(id);
      return;
    }

   
    const bookToUpdate = books.find((book) => book.id === id);
    if (!bookToUpdate) return;

    const updatedBook = { ...bookToUpdate, name: editName };

    try {
      const response = await fetch(`${url}/books/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedBook),
      });

      if (response.ok) {
        const savedBook = await response.json();
        setBooks(
          books.map((book) => (book.id === id ? savedBook : book))
        );
        setEditingRowId(null);
        setEditName('');
      } else {
        alert('Failed to update book. Please try again.');
      }
    } catch (error) {
      console.error('Error updating book:', error);
      alert('Error updating book. Please try again.');
    }
  };

 
  const handleCancel = () => {
    setEditingRowId(null);
    setEditName('');
  };

 
  const allColumns = useMemo(
    () => ({
      id: { header: 'Book Id', accessorKey: 'id' },
      name: {
        header: 'Name',
        accessorKey: 'name',
        cell: ({ row }) => {
          const isEditing = editingRowId === row.original[editValueKey];
          if (editField === 'name' && isEditing) {
            return (
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (onSave) {
                      onSave(row.original[editValueKey]);
                    } else {
                      handleSave(row.original.id);
                    }
                  }
                  if (e.key === 'Escape') {
                    if (onCancel) {
                      onCancel();
                    } else {
                      handleCancel();
                    }
                  }
                }}
                className="border border-gray-300 rounded p-1 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
            );
          }
          return row.original.name;
        },
      },
      pages: { header: 'Pages', accessorKey: 'page_count' },
      author: { header: 'Author', accessorKey: 'author_name' },
      price: {
        header: 'Price',
        accessorKey: 'price',
        cell: ({ row }) => {
          const isEditing = editingRowId === row.original[editValueKey];
          if (editField === 'price' && isEditing) {
            return (
              <input
                type="number"
                step="0.01"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && onSave) {
                    onSave(row.original[editValueKey]);
                  }
                  if (e.key === 'Escape' && onCancel) {
                    onCancel();
                  }
                }}
                className="border border-gray-300 rounded p-1 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
            );
          }
          return row.original.price ? `$${parseFloat(row.original.price).toFixed(2)}` : '-';
        },
      },
      actions: {
        header: 'Actions',
        id: 'actions',
        cell: ({ row }) => {
          if (!isAuthenticated) {
            return <span className="text-gray-400 text-sm">Sign in to edit/delete</span>;
          }
          
          const isEditing = editingRowId === row.original[editValueKey];
          const editHandler = onEdit || handleEdit;
          const cancelHandler = onCancel || handleCancel;
          const deleteHandler = () => {
            if (typeof deleteBook === 'function') {
              deleteBook(row.original);
            }
          };
          
          return (
            <TableActions
              row={row}
              onEdit={
                isEditing
                  ? cancelHandler
                  : () => editHandler(row.original)
              }
              onDelete={deleteHandler}
            />
          );
        },
      },
    }),
    [editingRowId, editName, editField, editValueKey, onSave, onCancel, handleSave, handleCancel, handleEdit, isAuthenticated]
  );
 const columns = useMemo(() => {
    return columnsConfig.map((colKey) => allColumns[colKey]).filter(Boolean);
  }, [columnsConfig, allColumns]);

  return <Table data={enrichedBooks} columns={columns} />;
};

export default BooksTable;