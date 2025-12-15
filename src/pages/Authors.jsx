import React, { useEffect, useMemo, useState, useCallback } from 'react';
import Header from '../components/Header';
import Loading from './Loading';
import Table from '../components/Table/Table';
import { useSearchParams } from 'react-router-dom';

import Modal from '../components/Modal';
import TableActions from '../components/ActionButton/TableActions';
import useLibraryData, { url } from '../hooks/useLibraryData';
import { useAuth } from '../context/AuthContext';

const Authors = () => {
  const { authors, setAuthors } = useLibraryData();
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [editingRowId, setEditingRowId] = useState(null);
  const [editName, setEditName] = useState('');
  const [newName, setNewName] = useState('');
  const [showModal, setShowModal] = useState(false);

  
  useEffect(() => {
    const search = searchParams.get('search') || '';
    setSearchTerm(search);
  }, [searchParams]);

 
  const filteredAuthors = useMemo(() => {
    if (!searchTerm.trim()) return authors;
    const lowerSearch = searchTerm.toLowerCase();
    return authors.filter((author) =>
      Object.values(author).some((value) =>
        String(value).toLowerCase().includes(lowerSearch)
      )
    );
  }, [authors, searchTerm]);

  
  const deleteAuthor = useCallback(async (id, first_name, last_name) => {
    if (!isAuthenticated) {
      alert('Please sign in to delete authors');
      return;
    }
    if (window.confirm(`Are you sure you want to delete ${first_name} ${last_name}?`)) {
     
      setAuthors((prevAuthors) => prevAuthors.filter((author) => author.id !== id));
      setEditingRowId(null);
      setEditName('');
      setNewName('');

      
      try {
        const response = await fetch(`${url}/authors/${id}`, {
          method: 'DELETE',
        });
        if (!response.ok) {
          console.error('Failed to delete author on server');
          
        }
      } catch (error) {
        console.error('Error deleting author:', error);
        
      }
    }
  }, [setAuthors, isAuthenticated]);

  const handleEdit = useCallback((author) => {
    if (!isAuthenticated) {
      alert('Please sign in to edit authors');
      return;
    }
    setEditingRowId(author.id);
    setEditName(`${author.first_name} ${author.last_name}`);
  }, [setEditingRowId, setEditName, isAuthenticated]);

  const handleSave = useCallback(async (id) => {
    const [first_name, ...last_name_parts] = editName.trim().split(' ');
    const last_name = last_name_parts.join(' ');

    const authorToUpdate = authors.find((author) => author.id === id);
    if (!authorToUpdate) return;

    const updatedAuthor = {
      ...authorToUpdate,
      first_name,
      last_name: last_name || authorToUpdate.last_name,
    };

    try {
      const response = await fetch(`${url}/authors/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedAuthor),
      });

      if (response.ok) {
        const savedAuthor = await response.json();
        setAuthors(
          authors.map((author) => (author.id === id ? savedAuthor : author))
        );
        setEditingRowId(null);
        setEditName('');
      } else {
        alert('Failed to update author. Please try again.');
      }
    } catch (error) {
      console.error('Error updating author:', error);
      alert('Error updating author. Please try again.');
    }
  }, [authors, editName, setAuthors]);

  const handleCancel = useCallback(() => {
    setEditingRowId(null);
    setEditName('');
  }, [setEditingRowId, setEditName]);

  const openModal = useCallback(() => {
    if (!isAuthenticated) {
      alert('Please sign in to add authors');
      return;
    }
    setShowModal(true);
  }, [isAuthenticated]);
  const closeModal = useCallback(() => setShowModal(false), []);

  const handleAddNew = useCallback(async () => {
    if (newName.trim() === '') {
      return;
    }
    const [first_name, ...last_name_parts] = newName.trim().split(' ');
    const last_name = last_name_parts.join(' ');

    const newAuthor = {
      first_name,
      last_name: last_name || '',
    };

    try {
      const response = await fetch(`${url}/authors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newAuthor),
      });

      if (response.ok) {
        const createdAuthor = await response.json();
        setAuthors((prevAuthors) => [...prevAuthors, createdAuthor]);
        setNewName('');
        closeModal();
      } else {
        alert('Failed to create author. Please try again.');
      }
    } catch (error) {
      console.error('Error creating author:', error);
      alert('Error creating author. Please try again.');
    }
  }, [newName, setAuthors, closeModal]);

  // Memoize columns with all dependencies
  const columns = useMemo(
    () => [
      { header: 'ID', accessorKey: 'id' },
      {
        header: 'Name',
        accessorFn: (row) => `${row.first_name} ${row.last_name}`,
        id: 'name',
        cell: ({ row }) =>
          editingRowId === row.original.id ? (
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSave(row.original.id);
                } else if (e.key === 'Escape') {
                  handleCancel();
                }
              }}
              className="border border-gray-300 rounded p-1 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
              tooltip="Enter to save"
            />
          ) : (
            `${row.original.first_name} ${row.original.last_name}`
          ),
      },
      {
        header: 'Actions',
        id: 'actions',
        cell: ({ row }) => {
          if (!isAuthenticated) {
            return <span className="text-gray-400 text-sm">Sign in to edit/delete</span>;
          }
          return (
            <TableActions 
              row={row}
              onEdit={
                editingRowId === row.original.id
                  ? handleCancel
                  : () => handleEdit(row.original)
              }
              onDelete={() => deleteAuthor(row.original.id, row.original.first_name, row.original.last_name)}
            />
          );
        },
      },
    ],
    [editingRowId, editName, handleSave, handleCancel, handleEdit, deleteAuthor, isAuthenticated]
  );

  return (
    <div className='py-6'>
      <Header addNew={openModal} title="Authors List" />
      {authors.length > 0 ? (
        <Table
          data={filteredAuthors}
          columns={columns}
         
        />
      ) : (
        <Loading />
      )}
      <Modal
        title={' New Author'}
        save={handleAddNew}
        cancel={closeModal}
        show={showModal}
        setShow={setShowModal}
      >
        <div className="flex flex-col gap-2 w-full">
          <span>Author Name</span>
          <input
            type="text"
            placeholder="Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="border border-gray-300 rounded p-1 ps-3 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full"
          />
          <span className="hidden text-red-500">Please enter a name</span>
        </div>
      </Modal>
    </div>
  );
};

export default Authors;