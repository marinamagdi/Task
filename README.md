
## Server Configuration

This project supports switching between two servers running on ports 3000 and 3001. The application uses environment variables to configure which server to connect to.

### Running the Server on Port 3000 and 3001

To run the JSON server on port 3000, and 3001 use the following command:

```bash
json-server --watch public/data/data.json --port 3000 --routes public/data/routes.json
json-server --watch MockData/MockData.json --port 3001 --routes MockData/routes.json
```

These commands will:
- Start a JSON server on port 3000 watching `public/data/data.json` with routes from `public/data/routes.json`
- Start a JSON server on port 3001 watching `MockData/MockData.json` with routes from `MockData/routes.json`
- Both servers include user accounts for authentication

**Note:** Make sure `json-server` is installed. If not, install it globally with:
```bash
npm install -g json-server
```

### How to Switch Between Servers

Create a `.env` file in the root directory (or modify an existing one) with the following variables:

**For Server on Port 3000:**
```env
VITE_API_MODE=mock
VITE_MOCK_API_URL=http://localhost:3000
VITE_REAL_API_URL=http://localhost:3001
```

**For Server on Port 3001:**
```env
VITE_API_MODE=real
VITE_MOCK_API_URL=http://localhost:3000
VITE_REAL_API_URL=http://localhost:3001
```
3. **After changing the `.env` file:**
   - Restart the development server for changes to take effect:
     ```bash
     npm run dev
     ```

**Note:** Make sure both servers are running on their respective ports before switching between them.

## Authentication

### User Accounts

Users have been added to both servers (port 3000 and port 3001) with the same credentials. You must sign in before you can edit, delete, or Add To inventory to the data.

### Login Credentials

**Email:** `marina@gmail.com`  
**Password:** `marinamagdy`

### Important Notes

- **Sign in is required** to perform any edit, delete, or modification operations
- You cannot delete or edit anything without signing in first
- The same user credentials work on both servers (port 3000 and port 3001)
- After signing in, you'll have full access to modify books, authors, stores, and inventory

All data operations (create, read, update, delete) are performed through the JSON server API. Changes are persisted in the JSON files and will be reflected across all users of the application.

## Store Details Page

Navigate to any store's details page by clicking on a store row in the Stores list.

### Books Tab Features

**Table Columns:** Book Id, Name, Pages, Author, Price, Actions

- **Delete**: Click "Delete" to remove a book from the store (requires sign-in)
- **Edit**: Click "Edit" to inline edit the book price. Press Enter to save, Escape to cancel (requires sign-in)
- **Add Book**: Click "Add to inventory" button
  - Book dropdown shows up to 7 books initially
  - Search field filters books by title
  - Enter price and save (requires sign-in)
- **Sort**: Click column header arrow to sort
- **Search**: Use the search bar to filter books by any field (ID, name, author, pages, price)

### Authors Tab

Displays authors who have books in the store's inventory.

"# Task-" 
