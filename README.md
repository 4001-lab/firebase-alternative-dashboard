# Firebase Alternative Dashboard

A web-based dashboard application that provides an alternative interface for managing Firebase Firestore databases. This custom admin panel offers a user-friendly way to interact with your Firebase project without using the Firebase Console.

![Dashboard Preview](screenshots/firebase%20dashboard.png)

## Features

### Authentication
- Google login integration
- Guest access (continue without login)
- User profile management with logout

### Firestore Database Management
- **Path-based Navigation**: Browse collections and documents using paths like `users/name@gmail.com`
- **Document Operations**: View, edit, update, create, and delete documents
- **Collection Operations**: Browse collections, count documents, create new collections
- **JSON Support**: Copy/paste document data as JSON
- **Query System**: Filter collections by field name and value

### Safety Features
- **Document Protection**: Documents with `firebaseAltDashDoNotChangeMe: true` are protected from updates
- **Path Access Rules**: Configure blocked paths in `firebaseAltDashRules` collection
- **Alert System**: User feedback for operations and errors

## Project Structure

```
FirebaseAlternativeDashboard/
├── public/
│   ├── index.html          # Login/landing page
│   ├── dashboard.html      # Main dashboard interface
│   ├── script.js          # Main application logic
│   └── firebase-icon.webp # App icon
├── functions/             # Firebase Cloud Functions
├── firebase.json          # Firebase configuration
├── firestore.rules       # Firestore security rules
└── package.json          # Dependencies
```

## Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Firebase**
   - Copy `public/config.example.js` to `public/config.js`
   - Update `public/config.js` with your Firebase project credentials:
     ```javascript
     export const firebaseConfig = {
       apiKey: "YOUR_API_KEY",
       authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
       projectId: "YOUR_PROJECT_ID",
       storageBucket: "YOUR_PROJECT_ID.appspot.com",
       messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
       appId: "YOUR_APP_ID",
       measurementId: "YOUR_MEASUREMENT_ID"
     };
     ```
   - **Note:** `config.js` is gitignored and won't be pushed to GitHub

3. **Deploy to Firebase Hosting**
   ```bash
   firebase login
   firebase deploy
   ```

## Usage

### 1. Access the Application

![Login Screen](screenshots/firebase%20Login.png)

- Open the hosted URL or access the application
- Choose **"Google Login"** to authenticate with your Google account
- Or click **"Continue Without Login"** for guest access
- After login, you'll be redirected to the main dashboard

### 2. Navigate to Documents

![Document View](screenshots/firebase%20dashboard2.png)

- Enter a document path in the address bar (e.g., `user/sf`)
- Click the blue **"Go"** button to navigate
- The document's JSON data will be displayed in an editable textarea
- You can modify the JSON directly in the editor

**Available Actions for Documents:**
- **Save Changes** - Update the document with your edits
- **Copy Document as JSON** - Copy the document data to clipboard
- **Paste JSON to document** - Paste and update from clipboard
- **Delete Document** - Remove the document (red button on the right)

### 3. Browse Collections

![Collection View](screenshots/firebase%20dashboard.png)

- Enter a collection path (e.g., `user`)
- Click **"Go"** to view all documents in the collection
- Documents are listed with their IDs (e.g., `1 . . . . . sf`)
- Click on any document ID to navigate to it
- Supports lazy loading - scroll down to load more documents

**Available Actions for Collections:**
- **Count Collection's Documents** - Get the total number of documents
- **Query** - Filter documents by field name and value (see below)

### 4. Query Collections

![Query Feature](screenshots/firebase%20query.png)

- Click the orange **"Query"** button to reveal query fields
- Enter **Field Name** (e.g., `name`)
- Enter **Field Value** (e.g., `Smith`)
- Click **"Go"** to filter documents matching the criteria
- Only documents with the specified field/value will be displayed
- Works with strings, numbers, and boolean values

### 5. Create New Documents

![Create Document](screenshots/firebase%20create%20document.png)

- Navigate to a non-existent document path (e.g., `users/nkjnk`)
- The system will prompt: "This document does not exist, would you like to create it?"
- Click **"+Create this Document"**
- A JSON input area will appear
- Enter your document data in JSON format
- Click **"Create this New Doc"** to save

## Safety Configuration

### Document Protection
Add `firebaseAltDashDoNotChangeMe: true` to any document to prevent modifications.

### Path Access Rules
Create a document at `firebaseAltDashRules/rules` with:
```json
{
  "pathRulesArray": ["sensitive", "admin", "private"]
}
```
Any path containing these strings will be blocked from access.

## Technical Details

- **Frontend**: HTML, CSS, JavaScript (ES6 modules)
- **Backend**: Firebase (Firestore, Authentication, Hosting, Functions)
- **Authentication**: Firebase Auth with Google provider
- **Database**: Cloud Firestore
- **Hosting**: Firebase Hosting

## Development

The application uses Firebase SDK v10.8.0 and modern JavaScript features. The main logic is contained in `script.js` with UI management, Firestore operations, and safety checks.

## Security

- Firestore security rules are configured in `firestore.rules`
- Built-in protection mechanisms prevent accidental data modification
- Path-based access control for sensitive collections