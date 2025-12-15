import React, { useEffect, useMemo, useState } from 'react';
import Header from '../components/Header';
import Loading from './Loading';
import Table from '../components/Table/Table';
import { useSearchParams } from 'react-router-dom';
import Modal from '../components/Modal';
import TableActions from '../components/ActionButton/TableActions';
import { useNavigate } from 'react-router-dom';
import useLibraryData, { url } from '../hooks/useLibraryData';
import { useAuth } from '../context/AuthContext';

const Stores = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  

  const handleViewStoreInventory = (storeId) => {
    navigate(`/store/${storeId}`);
  };  

  const { stores, setStores } = useLibraryData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [editingRowId, setEditingRowId] = useState(null);
  const [editName, setEditName] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newStore, setNewStore] = useState({
    name: '',
    address: '',
  });

  
  useEffect(() => {
    const search = searchParams.get('search') || '';
    setSearchTerm(search);
  }, [searchParams]);


  const filteredStores = useMemo(() => {
    const enrichedStores = stores.map((store) => ({
      ...store,
      full_address: `${store.address_1}${store.address_2 ? `, ${store.address_2}` : ''}, ${store.city}, ${store.state} ${store.zip}`,
    }));

    if (!searchTerm.trim()) return enrichedStores;

    const lowerSearch = searchTerm.toLowerCase();
    return enrichedStores.filter((store) =>
      Object.values(store).some((value) =>
        String(value).toLowerCase().includes(lowerSearch)
      )
    );
  }, [stores, searchTerm]);

  
  const columns = useMemo(
    () => [
      { header: 'Store Id', accessorKey: 'id' },
      {
        header: 'Name',
        accessorKey: 'name',
        cell: ({ row }) =>
          editingRowId === row.original.id ? (
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSave(row.original.id);
                if (e.key === 'Escape') handleCancel();
              }}
              className="border border-gray-300 rounded p-1 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
          ) : (
            row.original.name
          ),
      },
      { header: 'Address', accessorKey: 'full_address' },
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
              onDelete={() => deleteStore(row.original.id, row.original.name)}
            />
          );
        },
      },
    ],
    [editingRowId, editName, isAuthenticated]
  );

  // Handle store deletion
  const deleteStore = async (id, name) => {
    if (!isAuthenticated) {
      alert('Please sign in to delete stores');
      return;
    }
    if (window.confirm(`Are you sure you want to delete "${name}"?`)) {
      try {
        const response = await fetch(`${url}/stores/${id}`, {
          method: 'DELETE',
        });
        if (response.ok) {
          setStores((prevStores) => prevStores.filter((store) => store.id !== id));
          setEditingRowId(null);
          setEditName('');
        } else {
          alert('Failed to delete store. Please try again.');
        }
      } catch (error) {
        console.error('Error deleting store:', error);
        alert('Error deleting store. Please try again.');
      }
    }
  };

 
  const handleEdit = (store) => {
    if (!isAuthenticated) {
      alert('Please sign in to edit stores');
      return;
    }
    setEditingRowId(store.id);
    setEditName(store.name);
  };

  // Save edited name
  const handleSave = async (id) => {
    const storeToUpdate = stores.find((store) => store.id === id);
    if (!storeToUpdate) return;

    const updatedStore = { ...storeToUpdate, name: editName };

    try {
      const response = await fetch(`${url}/stores/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedStore),
      });

      if (response.ok) {
        const savedStore = await response.json();
        setStores(
          stores.map((store) => (store.id === id ? savedStore : store))
        );
        setEditingRowId(null);
        setEditName('');
      } else {
        alert('Failed to update store. Please try again.');
      }
    } catch (error) {
      console.error('Error updating store:', error);
      alert('Error updating store. Please try again.');
    }
  };

  
  const handleCancel = () => {
    setEditingRowId(null);
    setEditName('');
  };

  
  const openModal = () => {
    if (!isAuthenticated) {
      alert('Please sign in to add stores');
      return;
    }
    setShowModal(true);
  };
  const closeModal = () => {
    setShowModal(false);
    setNewStore({
      name: '',
      address: '',
    });
  };

  
  const parseAddress = (address) => {
    if (!address || address.trim() === '') {
      return { address_1: '', address_2: '', city: '', state: '', zip: '' };
    }

    
    const parts = address.split(',').map((part) => part.trim());


    if (parts.length < 3) {
      return { address_1: address, address_2: '', city: '', state: '', zip: '' };
    }

    
    const lastPart = parts[parts.length - 1].trim();
    const stateZipMatch = lastPart.match(/(\w+)\s+(\d{5})/);
    let state = '';
    let zip = '';
    if (stateZipMatch) {
      state = stateZipMatch[1];
      zip = stateZipMatch[2];
    } else {
      state = lastPart;
      zip = '';
    }

    const city = parts[parts.length - 2];

    const address_1 = parts[0];
    const address_2 = parts.length > 3 ? parts[1] : '';

    return { address_1, address_2, city, state, zip };
  };

  // Add new store
  const handleAddNew = async () => {
    if (newStore.name.trim() === '' || newStore.address.trim() === '') {
      alert('Store Name and Address are required');
      return;
    }

    // Parse the address to extract fields
    const { address_1, address_2, city, state, zip } = parseAddress(newStore.address);

    if (!city || !state || !zip) {
      alert('Address must include city, state, and zip (e.g., "123 Main St, Athens, GA 30605")');
      return;
    }

    const newStoreObject = {
      name: newStore.name,
      address_1,
      address_2,
      city,
      state,
      zip,
    };

    try {
      const response = await fetch(`${url}/stores`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newStoreObject),
      });

      if (response.ok) {
        const createdStore = await response.json();
        setStores((prevStores) => [...prevStores, createdStore]);
        setNewStore({
          name: '',
          address: '',
        });
        closeModal();
      } else {
        alert('Failed to create store. Please try again.');
      }
    } catch (error) {
      console.error('Error creating store:', error);
      alert('Error creating store. Please try again.');
    }
  };
  const onRowClick = (e, rw) => {
    handleViewStoreInventory(rw.id);
}
  return (
    <div className="py-6">
      <Header addNew={openModal} title="Stores List" />
      {stores.length > 0 ? (
        <Table data={filteredStores} columns={columns} onRowClick={onRowClick} />
      ) : (
        <Loading />
      )}
      <Modal
        title="New Store"
        save={handleAddNew}
        cancel={closeModal}
        show={showModal}
        setShow={setShowModal}
      >
        <div className="flex flex-col gap-4 w-full">
          <div>
            <label htmlFor="name" className="block text-gray-700 font-medium mb-1">
              Store Name
            </label>
            <input
              id="name"
              type="text"
              value={newStore.name}
              onChange={(e) => setNewStore({ ...newStore, name: e.target.value })}
              className="border border-gray-300 rounded p-2 w-full"
              placeholder="Enter Store Name"
              required
            />
          </div>
          <div>
            <label htmlFor="address" className="block text-gray-700 font-medium mb-1">
              Address
            </label>
            <input
              id="address"
              type="text"
              value={newStore.address}
              onChange={(e) => setNewStore({ ...newStore, address: e.target.value })}
              className="border border-gray-300 rounded p-2 w-full"
              placeholder="e.g., 123 Main St, 2nd Floor, Athens, GA 30605"
              required
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Stores;